const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'docs');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const write=(f,s)=>fs.writeFileSync(path.join(out,f),s);
fs.mkdirSync(out,{recursive:true});
let html=read('index.html').replace('href="/style.css"','href="./style.css"')
 .replace('<script src="/app.js" defer></script>','<script src="./reports.js" defer></script>\n <script src="./demo-api.js" defer></script>\n <script src="./app.js" defer></script>')
 .replace('<body>','<body>\n <aside class="demo-banner">Portföy demosu · Personel şifresi tableflow-demo · Veriler bu tarayıcıda tutulur. <button id="resetDemo">Demoyu sıfırla</button></aside>');
write('index.html',html);
let app=read('app.js').replaceAll('href="/"','href="./"').replaceAll('href="/?','href="./?')
 .replaceAll('href="/qr?table=','href="./qr.html?table=')
 .replace('new URL(qrInfo.publicUrl).origin',"qrInfo.publicUrl.replace(/\\/$/,'')")
 .replace('Geri yüklemek için uygulama klasöründeki GeriYukle.cmd dosyasını açın. Yükleme yeni bir klasöre yapılır.','Bu çevrimiçi demoda kayıtlar yalnızca bu tarayıcıda tutulur.');
write('app.js',app);
for(const f of ['style.css','menu.json'])fs.copyFileSync(path.join(root,f),path.join(out,f));
fs.appendFileSync(path.join(out,'style.css'),'\n.demo-banner{padding:8px 16px;background:#30221b;color:#fff4df;font-size:12px;text-align:center}.demo-banner button{border:1px solid #dfb77c;border-radius:8px;background:transparent;color:inherit;padding:3px 8px;margin-left:6px}\n');
for(const f of ['demo-api.js','qr-view.js','qr.html'])fs.copyFileSync(path.join(root,'demo',f),path.join(out,f));
write('reports.js','(()=>{const module={exports:{}};\n'+read('reports.cjs')+'\nwindow.DemoReports=module.exports;})();\n');
const qr=read('qr.cjs').replace("Buffer.from(value, 'utf8')",'new TextEncoder().encode(value)');
write('qr-browser.js','(()=>{const module={exports:{}};\n'+qr+'\nwindow.makeQr=module.exports.makeQr;})();\n');
write('.nojekyll','');
console.log('GitHub Pages demo hazır.');
