const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=__dirname, dataFile=process.env.DATA_FILE||path.join(root,'data.json');
const {businessDate,validDate,dailyReport,round}=require('./reports.cjs');
const {makeBackup}=require('./backup.cjs');
const {privateAddresses,tableUrl}=require('./table-links.cjs');
const configFile=process.env.MENU_CONFIG_FILE||path.join(root,'menu-config.json');
const catalog=JSON.parse(fs.readFileSync(path.join(root,'menu.json'),'utf8'));
const read=(file,fallback)=>fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):fallback;
const write=(file,value)=>{fs.writeFileSync(file+'.tmp',JSON.stringify(value,null,2),{mode:0o600});fs.renameSync(file+'.tmp',file);};
const config=read(configFile,{items:{},published:false});
config.items ||= {};
config.custom ||= [];
const menu=[...catalog,...config.custom].map((p,id)=>({...p,...(config.items[id]||{}),id}));
const settings=read(path.join(root,'isletme-ayarlari.json'),{});
const tableCount=Math.max(2,Math.min(99,Math.floor(Number(process.env.TABLE_COUNT||settings.tableCount)||12)));
const validTable=id=>/^[1-9]\d?$/.test(String(id))&&Number(id)<=tableCount;
const tables=Object.fromEntries(Array.from({length:tableCount},(_,i)=>[i+1,{items:[],call:false,billRequested:false}]));
const saved=read(dataFile,{}), history=Array.isArray(saved._history)?saved._history:[];
const events=Array.isArray(saved._events)?saved._events:[];
const closings=Array.isArray(saved._closings)?saved._closings:[];
const requests=Array.isArray(saved._requests)?saved._requests:[];
const requestIndex=new Map(requests.map(r=>[r.id,r.fingerprint]));
for(const [id,t] of Object.entries(saved)){
 if(['_history','_events','_closings','_requests'].includes(id))continue;
 if(!validTable(id)){if(t?.items?.length)throw Error('Kayıtlı masa TABLE_COUNT dışında: '+id);continue;}
 if(!Array.isArray(t.items)||!t.items.every(i=>Number.isInteger(i)&&menu[i]))throw Error('Geçersiz masa kaydı');
 tables[id]={items:t.items,call:t.call===true,billRequested:t.billRequested===true,
  payments:Array.isArray(t.payments)?t.payments.filter(p=>Number.isFinite(p.amount)&&p.amount>0&&['Nakit','Kart','Diğer'].includes(p.method)):[]};
}
const save=()=>write(dataFile,{...tables,_history:history,_events:events,_closings:closings,_requests:requests});
const report=date=>dailyReport(history,tables,menu,date,closings);
const totalOf=t=>Math.round(t.items.reduce((s,i)=>s+(menu[i].price||0),0)*100)/100;
const paidOf=t=>Math.round((t.payments||[]).reduce((s,p)=>s+p.amount,0)*100)/100;
const audit=(action,details)=>events.push({at:new Date().toISOString(),action,...details});
function closeTable(t,id){
 if(t.items.length)history.push({id:crypto.randomUUID(),table:Number(id),closedAt:new Date().toISOString(),items:t.items.map(i=>({name:menu[i].name,price:menu[i].price})),total:totalOf(t),payments:t.payments||[]});
 t.items=[];t.payments=[];t.call=false;t.billRequested=false;
}
const saveConfig=()=>write(configFile,config);
const visible=p=>!p.legacy&&p.visible!==false&&(!config.published||(p.confirmed&&Number.isFinite(p.price)));
const publicMenu=()=>menu.map(p=>({id:p.id,name:p.name,baseName:p.baseName,size:p.size,category:p.category,price:p.price,image:p.image,legacy:!!p.legacy,visible:visible(p),confirmed:!!p.confirmed}));
const password=process.env.STAFF_PASSWORD||'tableflow-demo';
const hash=s=>crypto.createHash('sha256').update(s).digest(), passHash=hash(password);
const sessions=new Map(), attempts=new Map(), calls=new Map(), ttl=8*60*60*1000;
function session(req){
 const token=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('staff_session='))?.slice(14);
 return token&&sessions.get(token)>Date.now()?token:null;
}
function limited(map,key,max,window){
 const now=Date.now(),v=map.get(key);
 if(!v||v.until<now){map.set(key,{count:1,until:now+window});return false;}
 return ++v.count>max;
}
setInterval(()=>{
 const now=Date.now();for(const [k,v] of sessions)if(v<now)sessions.delete(k);
 for(const map of [attempts,calls])for(const [k,v] of map)if(v.until<now)map.delete(k);
},60000).unref();
const contentTypes={'.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
http.createServer(async(req,res)=>{
 const send=(status,data)=>{
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.end(JSON.stringify(data));
 };
 try{
  const url=new URL(req.url,'http://localhost'), route=url.pathname, staff=!!session(req);
  if(req.method==='GET'&&route==='/'){
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
   return res.end(fs.readFileSync(path.join(root,'index.html')));
  }
  if(req.method==='GET'&&['/app.js','/style.css'].includes(route)){
   const type=route.endsWith('.js')?'text/javascript':'text/css';
   res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
   return fs.createReadStream(path.join(root,route.slice(1))).pipe(res);
  }
  if(req.method==='GET'&&/^\/assets\/[a-zA-Z0-9_-]+\.(webp|png|jpg|svg)$/.test(route)){
   const file=path.join(root,route.slice(1));
   if(!fs.existsSync(file))return send(404,{error:'Görsel bulunamadı'});
   res.writeHead(200,{'Content-Type':contentTypes[path.extname(file)],'Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff'});
   return fs.createReadStream(file).pipe(res);
  }
  if(req.method==='GET'&&route==='/session')return send(200,{staff});
  if(req.method==='GET'&&route==='/lan-info'){
   if(!staff)return send(401,{error:'Personel girişi gerekli'});
   const lan=process.env.LAN_MODE==='1'||process.env.HOST==='0.0.0.0';
   return send(200,{enabled:lan||!!process.env.PUBLIC_URL,addresses:lan?privateAddresses():[],port:Number(process.env.PORT||3000),publicUrl:process.env.PUBLIC_URL||''});
  }
  if(req.method==='GET'&&route==='/qr'){
   const id=url.searchParams.get('table');if(!validTable(id))return send(400,{error:'Geçersiz masa'});
   let target,svg;
   try{
    target=tableUrl({id,port:Number(process.env.PORT||3000),lan:process.env.LAN_MODE==='1'||process.env.HOST==='0.0.0.0',publicUrl:process.env.PUBLIC_URL,address:url.searchParams.get('address'),host:req.headers.host});
    svg=require('./qr.cjs').makeQr(target);
   }catch(e){return send(400,{error:e.message});}
   res.writeHead(200,{'Content-Type':'image/svg+xml; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(svg);
  }
  if(req.method==='GET'&&route==='/api'){
   if(url.searchParams.get('staff')==='1'){
    if(!staff)return send(401,{error:'Personel girişi gerekli'});
    return send(200,{menu,tables,published:!!config.published,tableCount});
   }
   const id=url.searchParams.get('table')||'1';if(!validTable(id))return send(400,{error:'Geçersiz masa'});
   return send(200,{menu:publicMenu(),tables:{[id]:tables[id]},published:!!config.published});
  }
  if(req.method==='GET'&&route==='/history'){
   if(!staff)return send(401,{error:'Personel girişi gerekli'});
   return send(200,{history:history.slice(-100).reverse(),events:events.slice(-100).reverse()});
  }
  if(req.method==='GET'&&route==='/report'){
   if(!staff)return send(401,{error:'Personel girişi gerekli'});
   const date=url.searchParams.get('date')||businessDate();
   if(!validDate(date))return send(400,{error:'Geçersiz tarih'});
   return send(200,report(date));
  }
  if(req.method==='GET'&&route==='/backup'){
   if(!staff)return send(401,{error:'Personel girişi gerekli'});
   const backup=makeBackup(root,config,{...tables,_history:history,_events:events,_closings:closings,_requests:requests},tableCount);
   res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Content-Disposition':'attachment; filename="tableflow-yedek-'+businessDate()+'.json"','Cache-Control':'no-store'});
   return res.end(JSON.stringify(backup,null,2));
  }
  if(req.method!=='POST'||!['/api','/login','/logout','/menu','/menu-create','/publish','/day-close'].includes(route))return send(404,{error:'Bulunamadı'});
  if(req.headers.origin&&!['http://'+req.headers.host,'https://'+req.headers.host].includes(req.headers.origin))return send(403,{error:'İzin yok'});
  if(!req.headers['content-type']?.startsWith('application/json'))return send(415,{error:'JSON gerekli'});
  const chunks=[];let size=0;for await(const chunk of req){chunks.push(chunk);size+=chunk.length;if(size>(route==='/menu'?3000000:4096))return send(413,{error:'Dosya çok büyük'});}
  const body=Buffer.concat(chunks).toString('utf8');
  let d;try{d=JSON.parse(body||'{}');}catch{return send(400,{error:'Geçersiz JSON'});}
  if(!d||typeof d!=='object')return send(400,{error:'Geçersiz istek'});
  if(route==='/login'){
   if(limited(attempts,req.socket.remoteAddress,10,60000))return send(429,{error:'Bir dakika sonra tekrar deneyin'});
   if(typeof d.password!=='string'||!crypto.timingSafeEqual(hash(d.password),passHash))return send(401,{error:'Şifre yanlış'});
   const token=crypto.randomBytes(32).toString('hex');sessions.set(token,Date.now()+ttl);
   res.setHeader('Set-Cookie','staff_session='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800'+(process.env.COOKIE_SECURE==='1'?'; Secure':''));
   return send(200,{staff:true});
  }
  if(route==='/logout'){
   const token=session(req);if(token)sessions.delete(token);
   res.setHeader('Set-Cookie','staff_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');return send(200,{staff:false});
  }
  if(route==='/day-close'){
   if(!staff)return send(401,{error:'Personel girişi gerekli'});
   const date=businessDate(),r=report(date);
   if(r.openTables)return send(409,{error:'Gün sonu için açık hesapları tamamlayın.'});
   if(!r.paymentCount)return send(400,{error:'Bugün kaydedilmiş ödeme bulunamadı.'});
   const counted=d.counted;
   if(!counted||!['Nakit','Kart','Diğer'].every(k=>Number.isFinite(counted[k])&&counted[k]>=0&&counted[k]<=100000000&&Math.abs(counted[k]*100-Math.round(counted[k]*100))<0.00001))return send(400,{error:'Sayılan tutarları kontrol edin.'});
   const previous=closings.findLast(c=>c.date===date);
   if(previous&&previous.paymentCount===r.paymentCount&&JSON.stringify(previous.counted)===JSON.stringify(counted))return send(409,{error:'Bu kayıt zaten oluşturulmuş.'});
   const difference=Object.fromEntries(Object.keys(r.methods).map(k=>[k,round(counted[k]-r.methods[k])]));
   closings.push({id:crypto.randomUUID(),date,at:new Date().toISOString(),paymentCount:r.paymentCount,expected:r.methods,counted,difference});
   save();return send(200,{ok:true});
  }
  if(route==='/menu-create'){
   if(!staff)return send(401,{error:'Personel girişi gerekli'});
   const name=typeof d.name==='string'?d.name.trim():'',category=typeof d.category==='string'?d.category.trim():'';
   const size=typeof d.size==='string'?d.size.trim():'';
   if(!name||name.length>90||!category||category.length>50||size.length>30)return send(400,{error:'Ürün bilgilerini kontrol edin'});
   if(menu.some(p=>!p.legacy&&p.baseName===name&&(p.size||'')===size))return send(409,{error:'Bu ürün ve boy zaten mevcut'});
   const product={name:name+(size?' ('+size+')':''),baseName:name,size,category,price:null,image:null,confirmed:false,visible:true};
   config.custom.push(product);menu.push({...product,id:menu.length});saveConfig();return send(200,{id:menu.length-1});
  }
  if(route==='/menu'||route==='/publish'){
   if(!staff)return send(401,{error:'Personel girişi gerekli'});
   if(route==='/publish'){
    if(typeof d.published!=='boolean')return send(400,{error:'Geçersiz durum'});
    if(d.published&&!menu.some(p=>!p.legacy&&p.confirmed&&p.visible!==false&&Number.isFinite(p.price)))return send(400,{error:'Önce en az bir ürünün fiyatını onaylayın'});
    config.published=d.published;saveConfig();return send(200,{ok:true});
   }
   const id=d.id,p=menu[id];
   if(!Number.isInteger(id)||!p||p.legacy)return send(400,{error:'Geçersiz ürün'});
   if(d.price!==null&&(!Number.isFinite(d.price)||d.price<0||d.price>100000))return send(400,{error:'Geçersiz fiyat'});
   const changesPrice=d.price!==p.price;
   if(changesPrice&&Object.values(tables).some(t=>t.items.includes(id)))return send(409,{error:'Bu ürün açık adisyonda. Fiyatı hesap kapandıktan sonra değiştirin.'});
   let image=p.image;
   if(d.imageData){
    const m=typeof d.imageData==='string'&&d.imageData.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
    if(!m)return send(400,{error:'JPG, PNG veya WebP seçin'});
    const buf=Buffer.from(m[2],'base64');if(buf.length>2100000)return send(413,{error:'Görsel en fazla 2 MB olabilir'});
    const valid=m[1]==='jpeg'?buf[0]===255&&buf[1]===216&&buf[2]===255:m[1]==='png'?buf.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):buf.toString('ascii',0,4)==='RIFF'&&buf.toString('ascii',8,12)==='WEBP';
    if(!valid)return send(400,{error:'Görsel biçimi geçersiz'});
    const ext=m[1]==='jpeg'?'jpg':m[1],name='custom-'+crypto.createHash('sha256').update(buf).digest('hex').slice(0,24)+'.'+ext;
    fs.writeFileSync(path.join(root,'assets',name),buf);image='/assets/'+name;
   }
   const ids=d.groupImage&&d.imageData?menu.filter(q=>!q.legacy&&q.baseName===p.baseName).map(q=>q.id):[id];
   for(const k of ids){
    const old=config.items[k]||{};
    const patch=k===id?{price:d.price,visible:d.visible!==false,confirmed:d.confirmed===true&&Number.isFinite(d.price),image}:{image};
    config.items[k]={...old,...patch};Object.assign(menu[k],patch);
   }
   saveConfig();return send(200,{ok:true});
  }
  const id=String(d.table);if(!validTable(id))return send(400,{error:'Geçersiz masa'});
  const t=tables[id],action=d.action;
  if(!['call','requestBill'].includes(action)&&!staff)return send(401,{error:'Personel girişi gerekli'});
  if(d.requestId!==undefined&&(typeof d.requestId!=='string'||!/^[a-zA-Z0-9_-]{16,80}$/.test(d.requestId)))return send(400,{error:'Geçersiz işlem numarası.'});
  const fingerprint=JSON.stringify({...d,requestId:undefined});
  if(d.requestId&&requestIndex.has(d.requestId)){
   if(requestIndex.get(d.requestId)!==fingerprint)return send(409,{error:'İşlem numarası başka bir kayıtla eşleşiyor.'});
   return send(200,{ok:true,repeated:true});
  }
  if(action==='call'||action==='requestBill'){
   if(limited(calls,req.socket.remoteAddress+':'+id,8,60000))return send(429,{error:'Biraz sonra tekrar deneyin'});
   if(action==='call')t.call=true;else t.billRequested=true;
  }else{
   if(!staff)return send(401,{error:'Personel girişi gerekli'});
   if(action==='add'&&Number.isInteger(d.index)&&menu[d.index]&&visible(menu[d.index])&&Number.isFinite(menu[d.index].price)&&t.items.length<500)t.items.push(d.index);
   else if(action==='remove'&&Number.isInteger(d.index)&&d.index>=0&&d.index<t.items.length){
    if(paidOf(t)>0)return send(409,{error:'Ödeme alınmış hesapta ürün çıkarılamaz.'});
    const reason=typeof d.reason==='string'?d.reason.trim().slice(0,120):'';
    if(!reason)return send(400,{error:'Çıkarma nedeni gerekli.'});
    const [item]=t.items.splice(d.index,1);audit('remove',{table:Number(id),item:menu[item].name,price:menu[item].price,reason});
   }
   else if(action==='move'||action==='merge'){
    const target=String(d.target),other=tables[target];
    if(!validTable(target)||target===id||!other)return send(400,{error:'Geçersiz hedef masa.'});
    if(paidOf(t)||paidOf(other))return send(409,{error:'Ödeme alınmış masalar taşınamaz veya birleştirilemez.'});
    if(action==='move'&&other.items.length)return send(409,{error:'Hedef masa dolu. Birleştirme işlemini seçin.'});
    if(!t.items.length&&!t.call&&!t.billRequested)return send(400,{error:'Kaynak masa boş.'});
    if(other.items.length+t.items.length>500)return send(400,{error:'Hesap ürün sınırını aşıyor.'});
    other.items.push(...t.items);other.call ||= t.call;other.billRequested ||= t.billRequested;
    t.items=[];t.call=false;t.billRequested=false;t.payments=[];
    audit(action,{table:Number(id),target:Number(target)});
   }
   else if(action==='pay'){
    const amount=d.amount,method=d.method,remaining=Math.round((totalOf(t)-paidOf(t))*100)/100;
    if(!t.items.length||!Number.isFinite(amount)||amount<=0||Math.abs(Math.round(amount*100)-amount*100)>0.000001||amount>remaining||!['Nakit','Kart','Diğer'].includes(method))return send(400,{error:'Ödeme tutarını ve yöntemini kontrol edin.'});
    t.payments ||= [];t.payments.push({amount,method,at:new Date().toISOString()});
    if(Math.round((totalOf(t)-paidOf(t))*100)===0)closeTable(t,id);
   }
   else if(action==='resolve'){t.call=false;t.billRequested=false;}
   else if(action==='close'){
    if(paidOf(t)>0)return send(409,{error:'Kalan tutarı ödeme kaydıyla kapatın.'});
    if(t.items.length)t.payments=[{amount:totalOf(t),method:'Nakit',at:new Date().toISOString()}];
    closeTable(t,id);
   }else return send(400,{error:'Geçersiz işlem'});
  }
  if(d.requestId){
   requests.push({id:d.requestId,fingerprint});requestIndex.set(d.requestId,fingerprint);
   while(requests.length>5000){const old=requests.shift();requestIndex.delete(old.id);}
  }
  save();return send(200,{ok:true});
 }catch(err){console.error(err);if(!res.headersSent)send(500,{error:'Sunucu hatası'});}
}).listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1',()=>{
 console.log('TableFlow: http://127.0.0.1:'+(process.env.PORT||3000));
 console.log('Kasa: /?staff=1 · Masa sayısı: '+tableCount);
 if(!process.env.STAFF_PASSWORD)console.log('Yerel personel şifresi: tableflow-demo');
});
