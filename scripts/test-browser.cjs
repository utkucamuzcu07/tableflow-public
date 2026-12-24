const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');
const { createServer } = require('../site/server.cjs');
const { openDatabase } = require('../site/db.cjs');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'tableflow-browser-'));
const chromePath = process.env.CHROME_PATH || (process.platform === 'win32'
  ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' : 'google-chrome');
const chrome = spawn(chromePath, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=0', '--user-data-dir=' + path.join(profile, 'chrome'), 'about:blank'
], { windowsHide: true, stdio: 'ignore' });
chrome.on('error', error => console.error('Chrome başlatılamadı:', error.message));
const delay = ms => new Promise(r => setTimeout(r, ms));
async function wait(fn) {
  for (let i = 0; i < 100; i++) { try { const v = await fn(); if (v) return v; } catch {} await delay(200); }
  throw Error('Bekleme süresi doldu');
}
(async () => {
  let ws, server;
  const dbPath = path.join(profile, 'test.sqlite');
  try {
    let base = process.env.TABLEFLOW_URL;
    if (!base) {
      server = createServer({ dbPath });
      await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
      base = 'http://127.0.0.1:' + server.address().port + '/';
    }
    const port = await wait(async () => {
      const file = path.join(profile, 'chrome', 'DevToolsActivePort');
      return fs.existsSync(file) && Number(fs.readFileSync(file, 'utf8').split('\n')[0]);
    });
    const debugUrl = 'http://127.0.0.1:' + port;
    console.log('Tarayıcı hazır');
    const tab = await (await fetch(debugUrl + '/json/new?about:blank', { method: 'PUT' })).json();
    ws = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise((r,j) => { ws.onopen = r; ws.onerror = j; });
    console.log('Sekme bağlı');
    let seq = 0; const pending = new Map(), exceptions = [];
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.method === 'Runtime.exceptionThrown') exceptions.push(m.params.exceptionDetails.text);
      if (m.id && pending.has(m.id)) {
        const [r,j] = pending.get(m.id); pending.delete(m.id);
        m.error ? j(Error(m.error.message)) : r(m.result);
      }
    };
    const cmd = (method, params = {}) => new Promise((r,j) => {
      const id = ++seq;
      const timer = setTimeout(() => { pending.delete(id); j(Error('Zaman aşımı: ' + method)); }, 10000);
      pending.set(id,[(v) => { clearTimeout(timer); r(v); },(e) => { clearTimeout(timer); j(e); }]);
      ws.send(JSON.stringify({id,method,params}));
    });
    const ev = async expression => {
      const r = await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw Error(r.exceptionDetails.text);
      return r.result.value;
    };
    await cmd('Page.enable'); await cmd('Runtime.enable');
    console.log('Tarayıcı testleri başlıyor');
    for (const [width,height,mobile] of [[1365,900,false],[390,844,true],[320,700,true]]) {
      await cmd('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1});
      await cmd('Page.navigate',{url:base});
      await wait(() => ev('!!document.querySelector(".product") && !!document.querySelector("#email-link[href^=mailto]")'));
      assert.equal(await ev('document.documentElement.scrollWidth <= window.innerWidth'), true, 'Yatay taşma ' + width);
      assert.ok(await ev('document.querySelectorAll(".category").length') > 1);
      const category = await ev('(() => { const b = document.querySelectorAll(".category")[1]; b.click(); return b.getAttribute("aria-pressed"); })()');
      assert.equal(category,'true');
      assert.ok(await ev('document.querySelectorAll(".product").length') > 0);
      await ev('document.querySelector(".category").click(); var s = document.querySelector("#search"); s.value="Latte"; s.dispatchEvent(new Event("input",{bubbles:true}));');
      assert.ok(await ev('document.querySelectorAll(".product").length') > 0);
      assert.ok(await ev('Array.from(document.querySelectorAll(".product h3")).every(x=>x.textContent.toLowerCase().includes("latte"))'));
      const changed = await ev('(() => {const b=document.querySelector(".product .size:nth-child(2)"); if(!b)return null;const p=b.closest(".product").querySelector(".product-price");const old=p.textContent;b.click();return {old,now:p.textContent,pressed:b.getAttribute("aria-pressed")};})()');
      if(changed) { assert.equal(changed.pressed,'true'); assert.notEqual(changed.old,changed.now); }
      await ev('s.value="zzzzzzzzzz";s.dispatchEvent(new Event("input",{bubbles:true}));');
      assert.equal(await ev('document.querySelectorAll(".product").length'),0);
      assert.equal(await ev('document.querySelector("#menu-state").hidden'),false);
      await ev('document.querySelector("#clear-filters").click()');
      assert.ok(await ev('document.querySelectorAll(".product").length') > 0);
      assert.equal(await ev('document.querySelector("#search").value'), '');
      assert.equal(await ev('document.querySelector("#contact-form").checkValidity()'),false);
      assert.match(await ev('document.querySelector("#contact-mode").textContent'),/doğrudan/);
      console.log('Tarayıcı akışları başarılı',width);
    }
    if (!process.env.TABLEFLOW_URL) {
      await ev('var f=document.querySelector("#contact-form"); f.elements.name.value="Tarayıcı Testi"; f.elements.email.value="test@example.com"; f.elements.message.value="Geçici iletişim testi."; f.requestSubmit();');
      await wait(() => ev('document.querySelector("#form-status").dataset.kind === "success"'));
      const db = openDatabase(dbPath);
      try { assert.equal(db.contacts().length, 1); }
      finally { db.close(); }
      console.log('Form ve geçici SQLite kaydı doğrulandı.');
      for (const [stub, expected] of [
        ['() => Promise.reject(new TypeError("Failed to fetch"))', /Bağlantı kurulamadı/],
        ['() => Promise.resolve(new Response("<html>", { status: 502 }))', /gönderilemedi/]
      ]) {
        await ev('window.fetch=' + stub + ';f.elements.name.value="Test";f.elements.email.value="test@example.com";f.elements.message.value="Geçici iletişim testi.";f.requestSubmit();');
        await wait(() => ev('document.querySelector("#form-status").dataset.kind === "error"'));
        assert.match(await ev('document.querySelector("#form-status").textContent'), expected);
        await ev('document.querySelector("#form-status").dataset.kind=""');
      }
    }
    assert.deepEqual(exceptions,[]);
    ws.close();
  } finally {
    ws?.close(); chrome.kill();
    if (server) await new Promise(resolve => server.close(resolve));
    await delay(700);
    if(path.dirname(profile) !== os.tmpdir().replace(/[\\/]$/,'') || !path.basename(profile).startsWith('tableflow-browser-')) throw Error('Geçici klasör doğrulanamadı');
    fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
