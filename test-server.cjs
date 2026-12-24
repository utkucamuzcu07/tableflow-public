const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {businessDate,validDate,dailyReport}=require('./reports.cjs');
const {tableUrl}=require('./table-links.cjs');
const addresses=[{name:'Wi-Fi',address:'10.1.5.174'}];
assert.equal(tableUrl({id:12,port:3000,lan:true,host:'127.0.0.1:3000',addresses}),'http://10.1.5.174:3000/?table=12');
assert.throws(()=>tableUrl({id:1,port:3000,lan:false,addresses}));
assert.throws(()=>tableUrl({id:1,port:3000,lan:true,address:'127.0.0.1',addresses}));
assert.equal(businessDate('2026-12-23T22:30:00Z'),'2026-12-24');
assert.equal(validDate('2026-02-30'),false);
const sample=dailyReport([{closedAt:'2026-12-24T12:00:00Z',total:100,payments:[{amount:60,method:'Kart',at:'2026-12-24T12:00:00Z'},{amount:40,method:'Nakit',at:'2026-12-23T20:00:00Z'}]}],{},[],'2026-12-24');
assert.equal(sample.collected,60);assert.equal(sample.closedTotal,100);assert.equal(sample.methods.Nakit,0);
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tableflow-test-')),port=34567;
 const child=spawn(process.execPath,[path.join(__dirname,'server.cjs')],{env:{...process.env,PORT:String(port),PUBLIC_URL:'http://192.168.1.10:34567',STAFF_PASSWORD:'test-password',DATA_FILE:path.join(dir,'data.json'),MENU_CONFIG_FILE:path.join(dir,'menu.json')},stdio:'ignore',windowsHide:true});
 const base='http://127.0.0.1:'+port;
 try{
  for(let i=0;i<60;i++){try{await fetch(base+'/session');break;}catch{await new Promise(r=>setTimeout(r,100));}}
  const post=(url,data,cookie)=>fetch(base+url,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(data)});
  const initial=await (await fetch(base+'/api?table=1')).json();
  const product=initial.menu.find(p=>p.visible&&Number.isFinite(p.price));
  assert(product);assert.equal(initial.tables[2],undefined);
  assert.equal((await post('/api',{table:1,action:'add',index:product.id})).status,401);
  assert.equal((await post('/login',{password:'wrong'})).status,401);
  const login=await post('/login',{password:'test-password'});assert.equal(login.status,200);
  const cookie=login.headers.get('set-cookie').split(';')[0];
  assert.equal((await post('/api',{table:1,action:'add',index:product.id},cookie)).status,200);
  assert.equal((await post('/api',{table:1,action:'call'})).status,200);
  assert.equal((await post('/api',{table:1,action:'requestBill'})).status,200);
  assert.equal((await post('/menu',{id:product.id,price:product.price+1,confirmed:true,visible:true},cookie)).status,409);
  assert.equal((await post('/api',{table:1,action:'close'},cookie)).status,200);
  assert.equal((await post('/api',{table:2,action:'add',index:product.id},cookie)).status,200);
  assert.equal((await post('/api',{table:2,action:'move',target:3},cookie)).status,200);
  assert.equal((await post('/api',{table:3,action:'add',index:product.id},cookie)).status,200);
  assert.equal((await post('/api',{table:3,action:'merge',target:4},cookie)).status,200);
  assert.equal((await post('/api',{table:4,action:'remove',index:0,reason:'İkram'},cookie)).status,200);
  assert.equal((await post('/api',{table:4,action:'pay',amount:product.price/2,method:'Nakit'},cookie)).status,200);
  assert.equal((await post('/api',{table:4,action:'move',target:5},cookie)).status,409);
  assert.equal((await post('/api',{table:4,action:'pay',amount:product.price/2,method:'Kart'},cookie)).status,200);
  const hist=await (await fetch(base+'/history',{headers:{Cookie:cookie}})).json();
  assert.equal(hist.history[0].total,product.price);
  assert.equal(hist.history[0].payments.length,2);
  assert.equal(hist.events.length,3);
  assert.equal((await fetch(base+'/report')).status,401);
  assert.equal((await fetch(base+'/backup')).status,401);
  const backup=await (await fetch(base+'/backup',{headers:{Cookie:cookie}})).json();
  assert.equal(backup.schema,1);assert.equal(backup.data._history.length,2);
  assert.equal((await fetch(base+'/report?date=2026-02-30',{headers:{Cookie:cookie}})).status,400);
  const report=await (await fetch(base+'/report',{headers:{Cookie:cookie}})).json();
  assert.equal(report.closedCount,2);assert.equal(report.collected,product.price*2);
  const counted={...report.methods};
  assert.equal((await post('/day-close',{counted},cookie)).status,200);
  assert.equal((await post('/day-close',{counted},cookie)).status,409);
  const closedReport=await (await fetch(base+'/report',{headers:{Cookie:cookie}})).json();
  assert.equal(closedReport.closings.length,1);assert.equal(closedReport.closings[0].difference.Nakit,0);
  assert.equal((await post('/menu',{id:product.id,price:product.price+1,confirmed:true,visible:true},cookie)).status,200);
  assert.equal((await post('/publish',{published:true},cookie)).status,200);
  const published=await (await fetch(base+'/api?table=1')).json();
  assert.equal(published.menu.filter(p=>p.visible).length,1);
  const qr=await fetch(base+'/qr?table=12');assert.equal(qr.status,200);assert.match(await qr.text(),/<svg/);
  assert.equal((await fetch(base+'/qr?table=99')).status,400);
  for(const p of ['/','/app.js','/style.css'])assert.equal((await fetch(base+p)).status,200);
  assert.equal((await post('/logout',{},cookie)).status,200);
  assert.equal((await fetch(base+'/api?staff=1',{headers:{Cookie:cookie}})).status,401);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir,'data.json'),'utf8'))._history.length,2);
  console.log('API, fiyat onayı, adisyon geçmişi, oturum ve QR testleri başarılı.');
 }finally{
  if(child.exitCode===null){child.kill();await new Promise(r=>child.once('exit',r));}
  for(const name of ['data.json','menu.json']){const file=path.join(dir,name);if(fs.existsSync(file))fs.unlinkSync(file);}
  fs.rmdirSync(dir);
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
