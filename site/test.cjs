'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const zlib = require('node:zlib');
const { createServer } = require('./server.cjs');
const { openDatabase } = require('./db.cjs');

const listen = server => new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => resolve('http://127.0.0.1:' + server.address().port));
});
const close = server => new Promise(resolve => server.close(resolve));

test('menu, contact validation and persistence', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tableflow-test-'));
  const dbPath = path.join(dir, 'test.sqlite');
  fs.writeFileSync(path.join(dir, 'index.html'), '<h1>TableFlow</h1>');
  let server = createServer({ dbPath, publicDir: dir, basePath: '/tableflow' });
  try {
    const base = await listen(server);
    assert.equal((await fetch(base + '/tableflow/')).status, 200);
    const menu = await (await fetch(base + '/tableflow/api/menu')).json();
    assert.equal(menu.currency, 'TRY');
    assert.ok(menu.categories.length > 0);
    assert.ok(menu.categories.every(category => category.products.length > 0));
    const post = data => fetch(base + '/tableflow/api/contact', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
    });
    assert.equal((await post({ name: 'Test User', email: 'invalid', message: 'Test message.' })).status, 400);
    assert.equal((await post({ name: 'Test User', email: 'test@example.com', message: 'Test message.' })).status, 201);
    await close(server);
    server = createServer({ dbPath, publicDir: dir });
    await listen(server);
    const db = openDatabase(dbPath);
    try { assert.equal(db.contacts().length, 1); }
    finally { db.close(); }
  } finally {
    await close(server);
    for (const name of ['test.sqlite', 'index.html']) {
      const file = path.join(dir, name);
      if (fs.existsSync(file)) fs.unlinkSync(file);
    }
    fs.rmdirSync(dir);
  }
});

test('menu import validates before replacing and preserves contacts', () => {
  const db = openDatabase(':memory:');
  try {
    const previous = db.menu();
    assert.throws(() => db.replaceMenu({ categories: [{ name: 'Coffee', products: [{ name: 'Latte', price: -1 }] }] }));
    assert.deepEqual(db.menu(), previous);
    db.saveContact({ name: 'Test', email: 'test@example.com', message: 'Test message.' });
    db.replaceMenu({ currency: 'TRY', categories: [{ name: 'Coffee', products: [
      { name: 'Latte', size: 'Cup', price: 12.34, description: 'Demo', featured: true }
    ] }] });
    assert.equal(db.menu().categories[0].products[0].price, 12.34);
    assert.equal(db.contacts().length, 1);
  } finally { db.close(); }
});

test('odd addresses, methods, caching and compression', async () => {
  const server = createServer({ dbPath: ':memory:' });
  try {
    const base = await listen(server);
    const raw = (target, options = {}) => new Promise((resolve, reject) => {
      const { port } = server.address();
      http.request({ host: '127.0.0.1', port, path: target, ...options }, res => {
        const chunks = [];
        res.on('data', chunk => chunks.push(chunk));
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
      }).on('error', reject).end();
    });
    assert.equal((await raw('//')).status, 404);
    assert.equal((await raw('/%00')).status, 400);
    assert.equal((await raw('/%zz')).status, 400);
    assert.equal((await raw('/..%2fserver.cjs')).status, 404);
    assert.equal((await raw('/?utm=1')).status, 200);
    assert.equal((await raw('/favicon.svg')).status, 200);
    for (const target of ['/health', '/api/menu', '/']) {
      const head = await raw(target, { method: 'HEAD' });
      assert.equal(head.status, 200, target);
      assert.equal(head.body.length, 0);
    }
    assert.equal((await raw('/api/contact')).status, 405);
    assert.equal((await raw('/api/menu', { method: 'POST' })).status, 405);
    const page = await raw('/yok', { headers: { Accept: 'text/html' } });
    assert.equal(page.status, 404);
    assert.match(page.headers['content-type'], /text\/html/);
    const plain = await raw('/app.js'), zipped = await raw('/app.js', { headers: { 'Accept-Encoding': 'gzip, br' } });
    assert.equal(plain.headers['content-encoding'], undefined);
    assert.equal(zipped.headers['content-encoding'], 'gzip');
    assert.deepEqual(zlib.gunzipSync(zipped.body), plain.body);
    assert.equal(plain.headers['x-content-type-options'], 'nosniff');
    assert.equal((await raw('/app.js', { headers: { 'If-None-Match': plain.headers.etag } })).status, 304);
    assert.equal((await fetch(base + '/api/menu')).status, 200);
  } finally { await close(server); }
});

test('contact form is limited per visitor', async () => {
  const send = (base, ip, message = 'Test message.') => fetch(base + '/api/contact', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Real-IP': ip },
    body: JSON.stringify({ name: 'Test User', email: 'test@example.com', message })
  }).then(response => response.status);
  for (const trustProxy of [true, false]) {
    const server = createServer({ dbPath: ':memory:', contactLimit: 2, trustProxy });
    try {
      const base = await listen(server);
      assert.equal(await send(base, '192.0.2.1', 'kısa'), 400);
      assert.equal(await send(base, '192.0.2.1'), 201);
      assert.equal(await send(base, '192.0.2.1'), 201);
      assert.equal(await send(base, '192.0.2.1'), 429);
      // Without a trusted proxy the header is ignored, so it cannot bypass the limit.
      assert.equal(await send(base, '192.0.2.2'), trustProxy ? 201 : 429);
    } finally { await close(server); }
  }
});
