const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const {makeBackup,validateBackup,restoreProject}=require('./backup.cjs');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'tableflow-recovery-'));
const target=path.join(temp,'restored'),port=34689,base='http://127.0.0.1:'+port;
let child;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function start(){
 child=spawn(process.execPath,[path.join(target,'server.cjs')],{env:{...process.env,PORT:String(port),HOST:'127.0.0.1',STAFF_PASSWORD:'test-password',DATA_FILE:path.join(target,'data.json'),MENU_CONFIG_FILE:path.join(target,'menu-config.json')},stdio:'ignore',windowsHide:true});
 for(let i=0;i<100;i++){if(child.exitCode!==null)throw Error('Sunucu başlatılamadı');try{if((await fetch(base+'/session')).ok)return;}catch{}await sleep(100);}
 throw Error('Başlatma zaman aşımı');
}
async function stop(){if(child&&child.exitCode===null){child.kill();await new Promise(r=>child.once('exit',r));}child=null;}
async function post(route,data,cookie){return fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(data)});}
async function login(){const r=await post('/login',{password:'test-password'});assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0];}
(async()=>{
 try{
  const catalog=JSON.parse(fs.readFileSync(path.join(__dirname,'menu.json'),'utf8'));
  const id=catalog.findIndex(p=>!p.legacy&&Number.isFinite(p.price));
  const data={'1':{items:[id],call:true,billRequested:false},_history:[],_events:[],_closings:[]};
  const b=makeBackup(__dirname,{items:{},custom:[],published:false},data,12);
  const imageName='custom-0123456789abcdef01234567.png';
  b.config.items[id]={image:'/assets/'+imageName};
  b.assets[imageName]='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aWQAAAAASUVORK5CYII=';
  assert.throws(()=>validateBackup({...b,catalogHash:'different'},__dirname));
  restoreProject(b,__dirname,target);
  assert.throws(()=>restoreProject(b,__dirname,target));
  await start();let cookie=await login();
  const restored=await (await fetch(base+'/api?table=1')).json();
  assert.equal(restored.tables[1].call,true);assert.deepEqual(restored.tables[1].items,[id]);
  const results=await Promise.all(Array.from({length:11},(_,i)=>post('/api',{table:i+2,action:'add',index:id},cookie)));
  assert(results.every(r=>r.status===200));
  const operation={table:2,action:'add',index:id,requestId:'0123456789abcdef0123456789abcdef'};
  assert.equal((await post('/api',operation,cookie)).status,200);
  assert.equal((await (await post('/api',operation,cookie)).json()).repeated,true);
  await stop();await start();cookie=await login();
  assert.equal((await (await post('/api',operation,cookie)).json()).repeated,true);
  const state=await (await fetch(base+'/api?staff=1',{headers:{Cookie:cookie}})).json();
  assert.equal(Object.values(state.tables).filter(t=>t.items.length).length,12);
  assert.equal(state.tables[2].items.length,2);
  const newBackup=await (await fetch(base+'/backup',{headers:{Cookie:cookie}})).json();
  assert.equal(newBackup.assets[imageName],b.assets[imageName]);
  assert.equal((await post('/api',{table:1,action:'pay',amount:catalog[id].price,method:'Nakit'},cookie)).status,200);
  console.log('Yedekten ayrı klasöre dönüş, 12 eşzamanlı masa ve yeniden başlatma testleri başarılı.');
 }finally{
  await stop();
  const real=fs.realpathSync(temp),parent=fs.realpathSync(os.tmpdir());
  if(path.dirname(real)!==parent||!path.basename(real).startsWith('tableflow-recovery-'))throw Error('Geçici klasör doğrulanamadı');
  fs.rmSync(real,{recursive:true,force:true});
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
