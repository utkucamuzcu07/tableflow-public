// Browser-local simulation for the public portfolio demo.
(() => {
 const nativeFetch=window.fetch.bind(window);
 const key='tableflow-public-demo-v1', session='tableflow-public-staff';
 const methods=['Nakit','Kart','Diğer'];
 const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
 const fail=(error,status=400)=>reply({error},status);
 const round=n=>Math.round((n+Number.EPSILON)*100)/100;
 const ready=nativeFetch('./menu.json').then(r=>r.json());
 async function read(){
  const catalog=await ready;
  let saved;try{saved=JSON.parse(localStorage.getItem(key)||'null');}catch{}
  if(saved)return saved;
  const menu=catalog.map((p,id)=>({...p,id}));
  const tables=Object.fromEntries(Array.from({length:12},(_,i)=>[i+1,{items:[],call:false,billRequested:false,payments:[]}]));
  const latte=menu.find(p=>p.baseName==='Caffe Latte')?.id??0;
  const caramel=menu.find(p=>p.baseName==='Caramel Latte')?.id??0;
  tables[1].items=[latte,caramel];tables[2].items=[latte];tables[2].call=true;
  return {menu,tables,history:[],events:[],closings:[],requests:{},published:false};
 }
 function save(data){
  try{localStorage.setItem(key,JSON.stringify(data));}
  catch{throw Error('Tarayıcı depolama alanı dolu. Daha küçük bir görsel seçin.');}
 }
 const visible=(s,p)=>!p.legacy&&p.visible!==false&&(!s.published||(p.confirmed&&Number.isFinite(p.price)));
 const total=(s,t)=>round(t.items.reduce((n,i)=>n+(s.menu[i]?.price||0),0));
 const paid=t=>round((t.payments||[]).reduce((n,p)=>n+p.amount,0));
 const close=(s,t,id)=>{
  s.history.push({id:crypto.randomUUID(),table:Number(id),closedAt:new Date().toISOString(),
   items:t.items.map(i=>({name:s.menu[i].name,price:s.menu[i].price})),total:total(s,t),payments:t.payments});
  Object.assign(t,{items:[],payments:[],call:false,billRequested:false});
 };
 window.fetch=async(input,options={})=>{
  if(typeof input!=='string'||!input.startsWith('/'))return nativeFetch(input,options);
  const u=new URL(input,location.origin),route=u.pathname;
  const routes=['/session','/api','/login','/logout','/menu','/menu-create','/publish','/history','/report','/day-close','/lan-info'];
  if(!routes.includes(route))return nativeFetch(input,options);
  try{
   const s=await read(),staff=sessionStorage.getItem(session)==='yes';
   const d=options.body?JSON.parse(options.body):{};
   if(route==='/session')return reply({staff});
   if(route==='/login'){
    if(d.password!=='tableflow-demo')return fail('Şifre yanlış.',401);
    sessionStorage.setItem(session,'yes');return reply({staff:true});
   }
   if(route==='/logout'){sessionStorage.removeItem(session);return reply({staff:false});}
   if(route==='/api'&&!options.body){
    if(u.searchParams.has('staff')){
     if(!staff)return fail('Personel girişi gerekli.',401);
     return reply({menu:s.menu,tables:s.tables,published:s.published,tableCount:12});
    }
    const id=u.searchParams.get('table')||'1';if(!s.tables[id])return fail('Geçersiz masa.');
    return reply({menu:s.menu.map(p=>({...p,visible:visible(s,p)})),tables:{[id]:s.tables[id]},published:s.published});
   }
   if(route==='/api'){
    const t=s.tables[d.table];if(!t)return fail('Geçersiz masa.');
    if(!['call','requestBill'].includes(d.action)&&!staff)return fail('Personel girişi gerekli.',401);
    if(d.requestId&&s.requests[d.requestId])return reply({ok:true,repeated:true});
    if(d.action==='call')t.call=true;
    else if(d.action==='requestBill')t.billRequested=true;
    else if(d.action==='add'&&s.menu[d.index]&&visible(s,s.menu[d.index])&&Number.isFinite(s.menu[d.index].price))t.items.push(d.index);
    else if(d.action==='remove'&&Number.isInteger(d.index)&&d.index>=0&&d.index<t.items.length){
     if(paid(t))return fail('Ödeme alınmış hesapta ürün çıkarılamaz.',409);
     if(!d.reason)return fail('Çıkarma nedeni gerekli.');
     const [i]=t.items.splice(d.index,1);s.events.push({at:new Date().toISOString(),action:'remove',table:Number(d.table),item:s.menu[i].name,reason:d.reason});
    }else if(d.action==='resolve'){t.call=false;t.billRequested=false;}
    else if(d.action==='move'||d.action==='merge'){
     const other=s.tables[d.target];
     if(!other||String(d.table)===String(d.target)||paid(t)||paid(other))return fail('Masa işlemi yapılamadı.');
     if(d.action==='move'&&other.items.length)return fail('Hedef masa dolu.');
     other.items.push(...t.items);other.call ||= t.call;other.billRequested ||= t.billRequested;
     Object.assign(t,{items:[],payments:[],call:false,billRequested:false});
     s.events.push({at:new Date().toISOString(),action:d.action,table:Number(d.table),target:Number(d.target)});
    }else if(d.action==='pay'){
     const left=round(total(s,t)-paid(t));
     if(!t.items.length||!Number.isFinite(d.amount)||d.amount<=0||d.amount>left||!methods.includes(d.method))return fail('Ödeme tutarını kontrol edin.');
     t.payments.push({amount:d.amount,method:d.method,at:new Date().toISOString()});
     if(round(total(s,t)-paid(t))===0)close(s,t,d.table);
    }else return fail('Geçersiz işlem.');
    if(d.requestId){s.requests[d.requestId]=true;const ids=Object.keys(s.requests);if(ids.length>5000)delete s.requests[ids[0]];}
    save(s);return reply({ok:true});
   }
   if(!staff)return fail('Personel girişi gerekli.',401);
   if(route==='/history')return reply({history:s.history.slice().reverse(),events:s.events.slice().reverse()});
   if(route==='/report'){
    const date=u.searchParams.get('date')||DemoReports.businessDate();
    if(!DemoReports.validDate(date))return fail('Geçersiz tarih.');
    return reply(DemoReports.dailyReport(s.history,s.tables,s.menu,date,s.closings));
   }
   if(route==='/day-close'){
    const r=DemoReports.dailyReport(s.history,s.tables,s.menu,DemoReports.businessDate(),s.closings);
    if(r.openTables||!r.paymentCount)return fail('Önce açık hesapları tamamlayın.');
    if(!d.counted||!methods.every(k=>Number.isFinite(d.counted[k])&&d.counted[k]>=0))return fail('Tutarları kontrol edin.');
    const difference=Object.fromEntries(methods.map(k=>[k,round(d.counted[k]-r.methods[k])]));
    s.closings.push({date:r.date,at:new Date().toISOString(),expected:r.methods,counted:d.counted,difference,paymentCount:r.paymentCount});
    save(s);return reply({ok:true});
   }
   if(route==='/menu-create'){
    if(!d.name?.trim()||!d.category?.trim())return fail('Ürün bilgilerini kontrol edin.');
    const size=d.size||'',id=s.menu.length;
    s.menu.push({id,name:d.name+(size?' ('+size+')':''),baseName:d.name,size,category:d.category,price:null,image:null,visible:true,confirmed:false});
    save(s);return reply({id});
   }
   if(route==='/menu'){
    const p=s.menu[d.id];if(!p)return fail('Geçersiz ürün.');
    if(d.price!==p.price&&Object.values(s.tables).some(t=>t.items.includes(d.id)))return fail('Ürün açık adisyonda.',409);
    if(d.price!==null&&(!Number.isFinite(d.price)||d.price<0))return fail('Geçersiz fiyat.');
    Object.assign(p,{price:d.price,confirmed:d.confirmed===true&&Number.isFinite(d.price),visible:d.visible!==false});
    if(d.imageData){
     p.image=d.imageData;
     if(d.groupImage)for(const other of s.menu)if(other.baseName===p.baseName)other.image=d.imageData;
    }
    save(s);return reply({ok:true});
   }
   if(route==='/publish'){
    if(d.published&&!s.menu.some(p=>p.confirmed&&p.visible!==false&&Number.isFinite(p.price)))return fail('Önce bir fiyatı onaylayın.');
    s.published=!!d.published;save(s);return reply({ok:true});
   }
   if(route==='/lan-info')return reply({enabled:true,addresses:[],port:443,publicUrl:new URL('./',location.href).href});
   return fail('İşlem bulunamadı.',404);
  }catch(e){return fail(e.message||'Demo işlemi tamamlanamadı.');}
 };
 document.addEventListener('click',async e=>{
  const link=e.target.closest('a[href="/backup"]');if(!link)return;
  e.preventDefault();const data=await read();
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='tableflow-demo.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 },true);
 document.addEventListener('click',e=>{
  if(!e.target.closest('#resetDemo'))return;
  if(confirm('Bu tarayıcıdaki demo kayıtları sıfırlansın mı?')){localStorage.removeItem(key);sessionStorage.removeItem(session);location.reload();}
 });
})();
