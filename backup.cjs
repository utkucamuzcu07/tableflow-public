const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const customName=/^custom-[a-f0-9]{24}\.(jpg|png|webp)$/;
const digest=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
function makeBackup(root,config,data,tableCount){
 const assets={};
 for(const p of [...Object.values(config.items||{}),...(config.custom||[])]){
  const name=typeof p.image==='string'&&p.image.startsWith('/assets/')?p.image.slice(8):'';
  if(customName.test(name)&&!assets[name])assets[name]=fs.readFileSync(path.join(root,'assets',name)).toString('base64');
 }
 return {schema:1,createdAt:new Date().toISOString(),catalogHash:digest(path.join(root,'menu.json')),tableCount,config,data,assets};
}
function validateBackup(b,root){
 if(!b||b.schema!==1||b.catalogHash!==digest(path.join(root,'menu.json')))throw Error('Yedek sürümü veya katalog uyuşmuyor.');
 if(!Number.isInteger(b.tableCount)||b.tableCount<2||b.tableCount>99||!b.config||!b.data||!b.assets)throw Error('Yedek yapısı geçersiz.');
 if(!b.config.items||!Array.isArray(b.config.custom)||typeof b.data!=='object')throw Error('Menü veya masa kayıtları eksik.');
 const catalog=JSON.parse(fs.readFileSync(path.join(root,'menu.json'),'utf8')),length=catalog.length+b.config.custom.length;
 for(const [id,t] of Object.entries(b.data)){
  if(['_history','_events','_closings','_requests'].includes(id)){if(!Array.isArray(t))throw Error('Geçmiş kaydı geçersiz.');continue;}
  if(!/^[1-9]\d?$/.test(id)||Number(id)>b.tableCount||!Array.isArray(t.items)||!t.items.every(i=>Number.isInteger(i)&&i>=0&&i<length))throw Error('Masa kaydı geçersiz.');
 }
 for(const [name,content] of Object.entries(b.assets)){
  if(!customName.test(name)||typeof content!=='string'||!content.length)throw Error('Görsel kaydı geçersiz.');
 }
 for(const p of [...Object.values(b.config.items),...b.config.custom]){
  const name=typeof p.image==='string'&&p.image.startsWith('/assets/')?p.image.slice(8):'';
  if(customName.test(name)&&!Object.hasOwn(b.assets,name))throw Error('Yedek görseli eksik: '+name);
 }
 return true;
}
function restoreProject(b,root,target){
 validateBackup(b,root);
 target=path.resolve(target);
 if(fs.existsSync(target))throw Error('Hedef klasör zaten var. Yeni bir klasör adı seçin.');
 fs.mkdirSync(target);
 const files=['index.html','app.js','style.css','server.cjs','reports.cjs','backup.cjs','restore.cjs','menu.json','qr.cjs','lan.cjs','table-links.cjs','Baslat.cmd','Baslat-LAN.cmd','Sunum.cmd','sunum.cjs','Sunum-LAN.cmd','sunum-lan.cjs','GeriYukle.cmd','test-server.cjs','test-recovery.cjs','README.md','KAYNAKLAR.md','SUNUM-REHBERI.md','ISLETME-PLANI.md'];
 for(const file of files)fs.copyFileSync(path.join(root,file),path.join(target,file));
 for(const file of ['package.json','.gitignore','.gitattributes'])if(fs.existsSync(path.join(root,file)))fs.copyFileSync(path.join(root,file),path.join(target,file));
 if(fs.existsSync(path.join(root,'runtime')))fs.cpSync(path.join(root,'runtime'),path.join(target,'runtime'),{recursive:true});
 fs.mkdirSync(path.join(target,'assets'));
 for(const entry of fs.readdirSync(path.join(root,'assets'),{withFileTypes:true})){
  if(entry.isFile()&&!customName.test(entry.name))fs.copyFileSync(path.join(root,'assets',entry.name),path.join(target,'assets',entry.name));
 }
 for(const [name,content] of Object.entries(b.assets))fs.writeFileSync(path.join(target,'assets',name),Buffer.from(content,'base64'));
 for(const [name,value] of [['data.json',b.data],['menu-config.json',b.config],['isletme-ayarlari.json',{tableCount:b.tableCount}]]){
  fs.writeFileSync(path.join(target,name),JSON.stringify(value,null,2));
 }
 return target;
}
module.exports={makeBackup,validateBackup,restoreProject};
