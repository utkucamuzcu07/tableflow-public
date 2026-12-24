'use strict';
const root=document.getElementById('root'),dialog=document.getElementById('productDialog');
let reportData=null,reportDate='';
let qrInfo=null,qrAddress='';
let pickerGroup='Sıcak içecekler',pickerCategory='Tümü',pickerQuery='',editCategory='Tümü';
const params=new URLSearchParams(location.search),staff= params.has('staff');
const table=/^[1-9]\d?$/.test(params.get('table')||'')?Number(params.get('table')):1;
let state=null,logged=false,view=staff?'cash':'menu',category='Sıcak Kahveler',query='',selectedTable=1,editId=null,editQuery='',last='',history=[],events=[],pending=false,toastTimer;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s??'').toLocaleLowerCase('tr').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
const money=n=>Number(n).toLocaleString('tr-TR',{style:'currency',currency:'TRY',maximumFractionDigits:2,minimumFractionDigits:Number.isInteger(Number(n))?0:2});
const icons={
 search:'<circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 4.5 4.5"/>',
 bill:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
 bell:'<path d="M18 9a6 6 0 0 0-12 0c0 5-2 6-3 8h18c-1-2-3-3-3-8zM10 20h4"/>',
 pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.5"/>',
 split:'<path d="M12 3v7m0 0-7 7m7-7 7 7M3 13v6h6m12-6v6h-6"/>',
 menu:'<path d="M4 7h16M4 12h16M4 17h16"/>'
};
const ico=k=>'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">'+icons[k]+'</svg>';
function toast(s){const el=document.getElementById('toast');el.textContent=s;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3500);}
async function request(url,body){
 const r=await fetch(url,body===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const data=await r.json();if(!r.ok){const error=Error(data.error||'İşlem yapılamadı.');error.status=r.status;throw error;}return data;
}
function operationId(){
 const bytes=new Uint8Array(16);
 if(globalThis.crypto?.getRandomValues)crypto.getRandomValues(bytes);
 else for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(Math.random()*256);
 return [...bytes].map(n=>n.toString(16).padStart(2,'0')).join('');
}
async function perform(url,data,message){
 if(pending)return;pending=true;
 const key=url==='/api'?'tableflow-pending:'+JSON.stringify(data):null;
 let id;
 if(key){try{id=sessionStorage.getItem(key);}catch{}id ||= operationId();try{sessionStorage.setItem(key,id);}catch{}}
 try{
  await request(url,key?{...data,requestId:id}:data);
  if(key)try{sessionStorage.removeItem(key);}catch{}
  await refresh(true);if(message)toast(message);
 }catch(e){
  if(key&&e.status&&e.status<500)try{sessionStorage.removeItem(key);}catch{}
  toast(key&&(!e.status||e.status>=500)?'Bağlantı kesildi. Hesabı kontrol edin. Aynı işlemi tekrar denerseniz işlem numarası korunur.':e.message);
 }finally{pending=false;}
}
async function refresh(force=false){
 try{
  if(staff){logged=(await request('/session')).staff;if(!logged){state=null;if(force||!document.getElementById('loginForm'))render();return;}}
  const data=await request('/api?'+(staff?'staff=1':'table='+table));
  const sig=JSON.stringify(data);state=data;
  if(force||sig!==last){last=sig;if(staff&&view==='edit'&&!force&&document.getElementById('editForm'))return;if(force)render();else renderKeepingInput();}
 }catch(e){if(force||!state){root.innerHTML='<main class="shell"><div class="panel"><h2>Bağlantı kurulamadı</h2><p>'+esc(e.message)+'</p><button class="btn" data-action="retry">Tekrar dene</button></div></main>';}}
}
function header(){
 return '<header class="top"><div class="shell top-inner"><a class="brand" href="/"><span class="brand-name">TableFlow</span><span class="brand-sep"></span><span class="location">Örnek Şube</span></a><div class="top-actions">'+
  (staff?'<a class="btn outline small" href="/?table=1">Müşteri menüsü</a>':'<button class="btn outline small" data-action="bill">'+ico('bill')+' Masa '+table+'</button><a class="btn outline small staff-link" href="/?staff=1">Personel</a>')+'</div></div></header>';
}
// Original category illustrations are used only when a matching product photo is unavailable.
function art(p){
 const c=p.category||'',id='g'+p.id,food=/Yiyecek|Pizza/.test(c),cake=/Tatlı/.test(c),cold=/Soğuk|Frozen|Frappe|Cream|Limonata/.test(c),tea=/Çay/.test(c);
 const colors=cake?['#d5a078','#a45a43','#f1d0a0']:food?['#d7a35f','#9b6035','#f4d09b']:cold?['#b67c60','#7a4735','#e7b991']:tea?['#a96b42','#693820','#e7b97e']:['#c39168','#75482e','#edc79b'];
 const defs='<defs><linearGradient id="'+id+'a" x2="1" y2="1"><stop stop-color="'+colors[2]+'"/><stop offset="1" stop-color="'+colors[0]+'"/></linearGradient><linearGradient id="'+id+'b" x2=".8" y2="1"><stop stop-color="#fff6e4"/><stop offset="1" stop-color="#bf9472"/></linearGradient></defs>';
 let shape='';
 if(cake)shape='<ellipse cx="150" cy="204" rx="102" ry="19" fill="#6b453b" opacity=".2"/><path d="M63 155 205 112 233 145 106 199 63 182z" fill="#8d4d37"/><path d="m63 153 142-45 28 34-127 48-43-19z" fill="#f0c99f"/><path d="m63 154 43 24 127-44v14l-127 48-43-22z" fill="#a55e42"/><path d="m63 153 142-45 28 26-127 44z" fill="#edc69e"/><path d="m63 153 142-45 28 26-127 44z" fill="none" stroke="#a96a4d" stroke-width="2"/>';
 else if(food)shape='<ellipse cx="150" cy="203" rx="106" ry="19" fill="#674124" opacity=".2"/><path d="m54 158 90-48 104 38-92 52z" fill="#9b6035"/><path d="m54 150 90-48 104 38-92 52z" fill="#d9a55d"/><path d="m54 144 90-48 104 38-92 52z" fill="#8d7941"/><path d="m54 137 90-48 104 38-92 52z" fill="#e9b86d"/><path d="m75 139 73-37m-50 49 73-38m-48 48 73-38" stroke="#a56e37" stroke-width="4" stroke-linecap="round"/>';
 else if(cold)shape='<ellipse cx="150" cy="211" rx="66" ry="13" fill="#71472e" opacity=".22"/><path d="m102 71 13 129q35 17 70 0l13-129z" fill="url(#'+id+'b)" stroke="#9d7455" stroke-width="2"/><path d="m107 112 10 86q33 15 66 0l10-86z" fill="'+colors[1]+'" opacity=".75"/><path d="m108 127 9 70q33 15 66 0l8-70q-43 22-83 0z" fill="#f5dfbc" opacity=".85"/><ellipse cx="150" cy="72" rx="48" ry="12" fill="#f9e8cd" stroke="#a67b5e" stroke-width="2"/><g fill="#fff5df" opacity=".8"><rect x="116" y="76" width="22" height="16" rx="4" transform="rotate(-13 127 84)"/><rect x="147" y="77" width="22" height="16" rx="4" transform="rotate(12 158 85)"/><rect x="169" y="74" width="17" height="13" rx="3"/></g><path d="m172 72 13-39" stroke="#764a32" stroke-width="5" stroke-linecap="round"/>';
 else if(tea)shape='<ellipse cx="146" cy="200" rx="97" ry="17" fill="#775136" opacity=".22"/><path d="M91 92h110l-14 91q-39 25-82 0z" fill="url(#'+id+'b)" stroke="#a67451" stroke-width="2"/><ellipse cx="146" cy="92" rx="55" ry="13" fill="#8b4b25"/><path d="M120 65q-12-13 0-24m27 21q-12-13 0-24m27 27q-12-13 0-24" fill="none" stroke="#f6e2be" stroke-width="4" stroke-linecap="round"/>';
 else shape='<ellipse cx="144" cy="194" rx="103" ry="20" fill="#65462e" opacity=".18"/><ellipse cx="144" cy="189" rx="93" ry="16" fill="#f6e4c9" stroke="#b99572" stroke-width="2"/><path d="M195 115q38-10 36 15t-35 27" fill="none" stroke="#f5dfc3" stroke-width="12"/><path d="M87 106h112l-10 58q-8 25-45 26t-48-26z" fill="url(#'+id+'b)" stroke="#ad825e" stroke-width="2"/><ellipse cx="143" cy="106" rx="56" ry="17" fill="#f8e6c9" stroke="#ad825e" stroke-width="2"/><ellipse cx="143" cy="106" rx="48" ry="12" fill="#a7653c"/><path d="M112 106q15-11 31 0 16-11 31 0-15 11-31 7-16 4-31-7z" fill="#f1d8aa"/><path d="M126 78q-10-12 0-22m19 18q-10-12 0-22m18 26q-10-12 0-22" fill="none" stroke="#f9e8ca" stroke-width="4" stroke-linecap="round"/>';
 return '<svg viewBox="0 0 300 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+defs+'<rect width="300" height="240" fill="url(#'+id+'a)"/><circle cx="245" cy="25" r="72" fill="#fff1d4" opacity=".14"/><path d="M0 190q80-40 160 5t140-8v53H0z" fill="#6f4328" opacity=".12"/>'+shape+'</svg>';
}
function photo(p){return '<div class="photo">'+(p.image?'<img src="'+esc(p.image)+'" alt="'+esc(p.baseName)+'" loading="lazy">':art(p)+'<span class="art-label">Temsili çizim</span>')+'</div>';}
function visibleMenu(){return state.menu.filter(p=>p.visible&&!p.legacy);}
function groups(){
 const map=new Map();
 for(const p of visibleMenu()){
  const key=p.category+'|'+norm(p.baseName);
  if(!map.has(key))map.set(key,[]);map.get(key).push(p);
 }
 const priority=['latte','americano','cappuccino','flat white','mocha','biscoff latte','oreo latte'];
 const rank=p=>{const n=norm(p.baseName).replace(/^caff[e]?\s+|^cafe\s+/,'');const i=priority.indexOf(n);return (p.image?0:100)+(i<0?50:i);};
 return [...map.values()].sort((a,b)=>rank(a[0])-rank(b[0]));
}
function priceLabel(items){
 const prices=items.map(p=>p.price).filter(n=>Number.isFinite(n));
 if(!prices.length)return 'Fiyat bekleniyor';
 return money(Math.min(...prices));
}
const sizeOrder=p=>Number((p.size||'').match(/\d+(?:[.,]\d+)?/)?.[0]?.replace(',','.'))||0;
const tableTotal=t=>(t.items||[]).reduce((s,i)=>s+(Number(state.menu[i]?.price)||0),0);
const paid=t=>(t.payments||[]).reduce((s,p)=>s+p.amount,0);
const remaining=t=>Math.max(0,Math.round((tableTotal(t)-paid(t))*100)/100);
function billItems(){return state?.tables?.[table]?.items||[];}
function total(items){return items.reduce((sum,i)=>sum+(Number(state.menu[i]?.price)||0),0);}
function renderCatalog(){
 const dest=document.getElementById('catalogView');if(!dest)return;
 const all=groups().filter(g=>(category==='Tümü'||g[0].category===category)&&norm(g[0].baseName).includes(norm(query)));
 const cats=[...new Set(all.map(g=>g[0].category))];
 dest.innerHTML=cats.length?cats.map(c=>'<section class="menu-section"><h2>'+esc(c)+'</h2><div class="cards">'+all.filter(g=>g[0].category===c).map(g=>{
  const p=g[0],ids=g.map(x=>x.id);
  return '<button class="product" data-action="product" data-id="'+p.id+'">'+photo(p)+'<div class="card-body"><span class="card-name">'+esc(p.baseName)+'</span>'+
   (g.some(x=>x.size)?'<span class="size">'+g.length+' boy seçeneği · Boyları gör</span>':'')+'<span class="price">'+esc(priceLabel(g))+'</span></div></button>';
 }).join('')+'</div></section>').join(''):'<div class="empty">Aramanıza uygun ürün bulunamadı.</div>';
}
function customer(){
 if(view==='menu'){
  const cats=[...new Set(visibleMenu().map(p=>p.category))];
  if(category!=='Tümü'&&!cats.includes(category))category=cats[0]||'Tümü';
  return '<main class="shell"><section class="hero"><div><div class="eyebrow">TableFlow</div><h1>Menü</h1><p>Örnek Şube · Masanızdaki lezzetler</p><span class="hero-tag">Kahve &amp; daha fazlası</span></div></section>'+
   (!state.published?'<div class="notice">Menü önizlemesi · Fiyatlar Örnek Şube şubesi tarafından onaylanacaktır.</div>':'')+
   '<div class="toolbar"><h2 class="section-title">Ürünler</h2><label class="search">'+ico('search')+'<span class="sr-only">Menüde ara</span><input id="search" placeholder="Ürün ara" value="'+esc(query)+'"></label></div>'+
   '<div class="category-bar"><nav class="category-scroll" aria-label="Kategoriler">'+['Tümü',...cats].map(c=>'<button class="chip '+(category===c?'active':'')+'" data-action="category" data-value="'+esc(c)+'">'+esc(c)+'</button>').join('')+'</nav></div>'+
   '<div id="catalogView"></div>'+actions()+'<footer>TableFlow · Örnek Şube</footer></main>';
 }
 const items=billItems(),sum=total(items);
 if(view==='split'){
  const count=Math.max(1,Math.min(20,Number(window.splitCount)||2));
  return '<main class="shell"><div class="page-head"><h1>Hesabı böl</h1><button class="btn outline" data-action="bill">Hesaba dön</button></div>'+
   '<section class="panel"><label class="field">Kişi sayısı<input id="splitCount" type="number" min="1" max="20" value="'+count+'"></label><div class="total"><span>Kişi başı</span><span>'+money(sum/count)+'</span></div></section>'+
   '<section class="panel"><h3>Ürünlere göre böl</h3><p class="subtle">Her ürünü ödeyecek kişiyi seçin.</p>'+items.map((i,k)=>'<div class="line"><span>'+esc(state.menu[i]?.name)+'</span><select data-assign="'+k+'"><option value="">Seçin</option>'+Array.from({length:count},(_,p)=>'<option value="'+p+'" '+(window.assignments?.[k]===String(p)?'selected':'')+'>Kişi '+(p+1)+'</option>').join('')+'</select></div>').join('')+
   Array.from({length:count},(_,p)=>'<div class="line"><b>Kişi '+(p+1)+'</b><b>'+money(total(items.filter((_,k)=>window.assignments?.[k]===String(p))))+'</b></div>').join('')+'</section>'+actions()+'</main>';
 }
 return '<main class="shell"><div class="page-head"><h1>Masa '+table+' · Hesabım</h1><button class="btn outline" data-action="menu">Menüye dön</button></div><section class="panel">'+
  (items.length?items.map(i=>'<div class="line"><span>'+esc(state.menu[i]?.name)+'</span><b>'+money(state.menu[i]?.price||0)+'</b></div>').join(''):'<p class="subtle">Henüz adisyonunuza ürün eklenmedi.</p>')+
  '<div class="total"><span>Toplam</span><span>'+money(sum)+'</span></div>'+
  (paid(state.tables[table]||{})?'<div class="line"><span>Ödenen</span><b>'+money(paid(state.tables[table]))+'</b></div><div class="line"><span>Kalan</span><b>'+money(remaining(state.tables[table]))+'</b></div>':'')+
  '<p class="subtle">Ödeme kasada yapılır.</p><button class="btn light" data-action="split">'+ico('split')+' Hesabı böl</button> <button class="btn outline" data-action="requestBill">Hesap iste</button></section>'+actions()+'</main>';
}
function actions(){
 const t=state.tables[table]||{};
 return '<div class="bottom-actions"><button class="btn light" data-action="'+(view==='menu'?'bill':'menu')+'">'+ico(view==='menu'?'bill':'menu')+' '+(view==='menu'?'Hesabım · '+money(total(billItems())):'Menü')+'</button>'+
  '<button class="btn accent" data-action="call" '+(t.call?'disabled':'')+'>'+ico('bell')+' '+(t.call?'Çağrı gönderildi':'Garson çağır')+'</button></div>';
}
function login(){
 return '<main class="shell"><form class="panel" id="loginForm" style="max-width:440px;margin:32px auto"><h1>Personel girişi</h1><label class="field">Şifre<input type="password" name="password" required autocomplete="current-password"></label><button class="btn" type="submit">Giriş yap</button></form></main>';
}
function staffNav(){
 return '<div class="staff-nav">'+[['cash','Kasa'],['floor','Garson ekranı'],['report','Gün sonu'],['backup','Yedekleme'],['edit','Menü düzenle'],['qr','Masa QR'],['history','Hesap geçmişi']].map(([v,n])=>'<button class="btn outline small '+(view===v?'active':'')+'" data-action="staffView" data-value="'+v+'">'+n+'</button>').join('')+'<button class="btn light small" data-action="logout">Çıkış</button></div>';
}
const productGroups=['Tümü','Sıcak içecekler','Soğuk içecekler','Tatlılar','Yiyecekler','Diğer'];
const cashVisible=p=>!p.legacy&&p.visible!==false&&(!state.published||p.confirmed)&&Number.isFinite(p.price);
function productGroup(category){
 if(/Sıcak|Çay/i.test(category))return 'Sıcak içecekler';
 if(/Soğuk|Frapp|Frozen|Cream|Limonata/i.test(category))return 'Soğuk içecekler';
 if(/Tatlı/i.test(category))return 'Tatlılar';
 if(/Yiyecek|Pizza/i.test(category))return 'Yiyecekler';
 return 'Diğer';
}
function pickerGroups(){
 const map=new Map();
 for(const p of state.menu.filter(cashVisible)){
  const key=p.category+'|'+norm(p.baseName);
  if(!map.has(key))map.set(key,[]);map.get(key).push(p);
 }
 return [...map.values()].map(g=>g.sort((a,b)=>sizeOrder(a)-sizeOrder(b)))
  .sort((a,b)=>a[0].baseName.localeCompare(b[0].baseName,'tr'));
}
function pickerCards(){
 const el=document.getElementById('pickerCards');if(!el)return;
 const list=pickerGroups().filter(g=>{
  const p=g[0];return (pickerGroup==='Tümü'||productGroup(p.category)===pickerGroup)&&
   (pickerCategory==='Tümü'||p.category===pickerCategory)&&norm(p.baseName+' '+p.category).includes(norm(pickerQuery));
 });
 el.innerHTML=list.length?list.map(g=>{
  const p=g[0];return '<button class="picker-card" data-action="pickProduct" data-id="'+p.id+'">'+photo(p)+
   '<span class="picker-card-body"><b>'+esc(p.baseName)+'</b><span>'+esc(g.length>1?g.length+' boy · '+priceLabel(g):money(p.price))+'</span></span><span class="picker-plus">+</span></button>';
 }).join(''):'<p class="empty">Bu kategoride uygun ürün bulunamadı.</p>';
}
function picker(){
 const cats=[...new Set(state.menu.filter(p=>cashVisible(p)&&(pickerGroup==='Tümü'||productGroup(p.category)===pickerGroup)).map(p=>p.category))];
 if(pickerCategory!=='Tümü'&&!cats.includes(pickerCategory))pickerCategory='Tümü';
 return '<section class="panel picker-panel"><div class="picker-heading"><div><h2>Ürün ekle</h2><p class="subtle">Masa '+selectedTable+' hesabına eklemek için ürüne dokun.</p></div>'+
 '<button class="btn light small" data-action="showBill">Adisyon · '+money(tableTotal(state.tables[selectedTable]||{items:[]}))+'</button>'+
 '<label class="search">'+ico('search')+'<span class="sr-only">Ürün ara</span><input id="pickerSearch" placeholder="İsteğe bağlı ara" value="'+esc(pickerQuery)+'"></label></div>'+
 '<div class="picker-tabs">'+productGroups.map(c=>'<button class="chip '+(c===pickerGroup?'active':'')+'" data-action="pickerGroup" data-value="'+esc(c)+'">'+esc(c)+'</button>').join('')+'</div>'+
 '<div class="picker-tabs secondary">'+['Tümü',...cats].map(c=>'<button class="chip '+(c===pickerCategory?'active':'')+'" data-action="pickerCategory" data-value="'+esc(c)+'">'+esc(c)+'</button>').join('')+'</div>'+
 '<div class="picker-cards" id="pickerCards"></div></section>';
}
function cash(){
 const t=state.tables[selectedTable]||{items:[]},items=t.items;
 return '<div class="metrics"><div><span>Açık masa</span><b>'+Object.values(state.tables).filter(v=>v.items.length).length+'</b></div><div><span>Bekleyen çağrı</span><b>'+Object.values(state.tables).filter(v=>v.call||v.billRequested).length+'</b></div><div><span>Kalan toplam</span><b>'+money(Object.values(state.tables).reduce((s,v)=>s+remaining(v),0))+'</b></div></div>'+
 '<section class="panel table-panel"><h3>Masa seç</h3><div class="table-strip">'+Object.entries(state.tables).map(([n,v])=>'<button class="table-tile '+(Number(n)===selectedTable?'selected':'')+'" data-action="selectTable" data-id="'+n+'"><b>Masa '+n+'</b><span>'+(v.call||v.billRequested?'Çağrı':v.items.length?money(tableTotal(v)):'Boş')+'</span></button>').join('')+'</div></section>'+
 '<div class="cash-workspace">'+picker()+'<section class="panel bill-panel" id="cashBill"><h2>Masa '+selectedTable+' · Adisyon</h2>'+(t.call?'<p class="notice">Garson çağrısı var.</p>':'')+(t.billRequested?'<p class="notice">Hesap istendi.</p>':'')+
  (items.length?items.map((i,k)=>'<div class="line"><span>'+esc(state.menu[i]?.name)+'</span><span>'+money(state.menu[i]?.price||0)+' <button class="btn outline small" data-action="remove" data-id="'+k+'">Çıkar</button></span></div>').join(''):'<p class="subtle">Henüz ürün eklenmedi.</p>')+
  '<div class="total"><span>Toplam</span><span>'+money(tableTotal(t))+'</span></div>'+
  (paid(t)?'<div class="line"><span>Alınan ödeme</span><b>'+money(paid(t))+'</b></div><div class="line"><span>Kalan</span><b>'+money(remaining(t))+'</b></div>':'')+
  '<div class="actions"><button class="btn light" data-action="resolve">Çağrıyı kapat</button></div>'+
  (items.length?'<form id="paymentForm" class="subpanel"><h3>Kasada ödeme kaydı</h3><div class="form-row"><label class="field">Tutar (₺)<input name="amount" type="number" step="0.01" min="0.01" max="'+remaining(t)+'" value="'+remaining(t)+'" required></label><label class="field">Yöntem<select name="method"><option>Nakit</option><option>Kart</option><option>Diğer</option></select></label></div><button class="btn accent" type="submit">Ödemeyi kaydet</button><p class="subtle">Kalan tutar sıfırlandığında hesap kapanır.</p></form>':'')+
  '<details class="subpanel"><summary>Masa taşı / birleştir</summary><form id="moveForm"><label class="field">Hedef masa<select name="target">'+Object.keys(state.tables).filter(n=>Number(n)!==selectedTable).map(n=>'<option value="'+n+'">Masa '+n+'</option>').join('')+'</select></label><label class="field">İşlem<select name="mode"><option value="move">Hesabı boş masaya taşı</option><option value="merge">Hesapları birleştir</option></select></label><button class="btn light" type="submit">Uygula</button></form></details></section></div>';
}
async function loadReport(date=reportDate){
 try{
  const data=await request('/report'+(date?'?date='+encodeURIComponent(date):''));
  reportData=data;reportDate=data.date;if(view==='report')render();
 }catch(e){toast(e.message);}
}
function reportPage(){
 const r=reportData;
 if(!r)return '<section class="panel">Gün sonu raporu yükleniyor…</section>';
 const methods=['Nakit','Kart','Diğer'];
 return '<section class="panel"><h2>Gün sonu raporu</h2><div class="form-row"><label class="field">İş günü<input id="reportDate" type="date" value="'+esc(r.date)+'"></label><div class="actions"><button class="btn light" data-action="reloadReport">Yenile</button><button class="btn outline" data-action="exportReport">CSV indir</button></div></div>'+
 '<div class="metrics"><div><span>Kaydedilen tahsilat</span><b>'+money(r.collected)+'</b></div><div><span>Kapanan hesap</span><b>'+r.closedCount+'</b></div><div><span>Kapanan hesap toplamı</span><b>'+money(r.closedTotal)+'</b></div></div>'+
 methods.map(k=>'<div class="line"><span>'+k+'</span><b>'+money(r.methods[k])+'</b></div>').join('')+
 '<p class="subtle">Açık hesaplar şu an '+r.openTables+' masa · Kalan '+money(r.outstanding)+'. Tahsilat, ödeme kaydının tarihine göre hesaplanır.</p>'+
 (r.unrecordedClosed||r.undatedPayments?'<p class="notice">Bazı eski kayıtlarda ödeme bilgisi veya tarihi eksik. Rapor bu nedenle eksik olabilir.</p>':'')+'</section>'+
 (r.date===r.today?'<form class="panel" id="dayCloseForm"><h2>Gün sonu mutabakatı</h2><p class="subtle">Kasadaki ve kart terminalindeki tutarları girin. Açık hesaplar tamamlandıktan sonra kayıt alınabilir.</p>'+
 methods.map(k=>'<label class="field">'+k+' sayılan (₺)<input type="number" name="'+k+'" min="0" step="0.01" value="'+r.methods[k]+'" required></label>').join('')+
 '<button class="btn accent" type="submit">Mutabakatı kaydet</button></form>':'')+
 '<section class="panel"><h3>Mutabakat kayıtları</h3>'+(r.closings.length?r.closings.map(c=>'<div class="history-entry"><b>'+esc(new Date(c.at).toLocaleString('tr-TR'))+'</b>'+methods.map(k=>'<div class="line"><span>'+k+' farkı</span><b>'+money(c.difference[k])+'</b></div>').join('')+'</div>').join(''):'<p class="subtle">Bu gün için kayıt yok.</p>')+'</section>';
}
function exportReport(){
 if(!reportData)return;
 const r=reportData,rows=[['İş günü',r.date],['Tahsilat',r.collected],['Kapanan hesap',r.closedCount],['Kapanan hesap toplamı',r.closedTotal],...Object.entries(r.methods)];
 for(const c of r.closings)for(const k of Object.keys(r.methods))rows.push(['Mutabakat',c.at,k,'Beklenen',c.expected[k],'Sayılan',c.counted[k],'Fark',c.difference[k]]);
 const csv='\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(';')).join('\r\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');
 a.href=url;a.download='gun-sonu-'+r.date+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function floor(){
 const rows=Object.entries(state.tables).filter(([,t])=>t.call||t.billRequested||t.items.length);
 return '<section class="panel"><h2>Servis takibi</h2><p class="subtle">Çağrılar ve açık masalar otomatik güncellenir.</p>'+
 (rows.length?rows.map(([n,t])=>'<div class="service-row"><div><h3>Masa '+n+'</h3><p>'+esc([t.call?'Garson çağrısı':'',t.billRequested?'Hesap istendi':''].filter(Boolean).join(' · ')||'Açık hesap')+'</p><b>'+money(tableTotal(t))+'</b></div><div class="actions">'+
 (t.call||t.billRequested?'<button class="btn light" data-action="resolveTable" data-id="'+n+'">Çağrıyı tamamla</button>':'')+'<button class="btn outline" data-action="openCash" data-id="'+n+'">Hesabı aç</button></div></div>').join(''):'<p class="empty">Bekleyen çağrı veya açık hesap yok.</p>')+'</section>';
}
function editList(){
 const el=document.getElementById('editList');if(!el)return;
 el.innerHTML=state.menu.filter(p=>!p.legacy&&(editCategory==='Tümü'||p.category===editCategory)&&norm(p.name).includes(norm(editQuery))).map(p=>
  '<button class="'+(p.id===editId?'active':'')+'" data-action="editItem" data-id="'+p.id+'"><span class="edit-thumb">'+(p.image?'<img src="'+esc(p.image)+'" alt="" loading="lazy">':art(p))+'</span><span>'+esc(p.name)+(p.confirmed?' ✓':'')+'<small>'+esc(p.category)+'</small></span></button>').join('')||'<p class="subtle">Ürün bulunamadı.</p>';
}
function editor(){
 const p=state.menu[editId]||state.menu.find(x=>!x.legacy);if(!p)return '';editId=p.id;
 const categories=[...new Set(state.menu.filter(x=>!x.legacy).map(x=>x.category))];
 const categoryOptions='<option value="Tümü">Tüm kategoriler</option>'+productGroups.slice(1).map(g=>{
  const list=categories.filter(c=>productGroup(c)===g);
  return list.length?'<optgroup label="'+esc(g)+'">'+list.map(c=>'<option value="'+esc(c)+'" '+(editCategory===c?'selected':'')+'>'+esc(c)+'</option>').join('')+'</optgroup>':'';
 }).join('');
 return '<section class="panel"><div class="line"><span>Yayın durumu</span><span class="status">'+(state.published?'Onaylı menü açık':'Önizleme açık')+'</span></div><p class="subtle">Yayınlandığında yalnızca fiyatı onaylanmış ve görünür ürünler müşteriye açılır.</p><button class="btn light" data-action="publish">'+(state.published?'Önizlemeye dön':'Onaylı menüyü yayımla')+'</button></section>'+
  '<details class="panel"><summary>Yeni ürün ekle</summary><form id="newProductForm"><label class="field">Ürün adı<input name="name" required maxlength="90"></label>'+
  '<label class="field">Kategori<input name="category" list="categoryNames" required maxlength="50"><datalist id="categoryNames">'+[...new Set(state.menu.filter(x=>!x.legacy).map(x=>x.category))].map(c=>'<option value="'+esc(c)+'"></option>').join('')+'</datalist></label>'+
  '<label class="field">Boy (isteğe bağlı)<input name="size" maxlength="30"></label><button class="btn" type="submit">Ürünü oluştur</button></form></details>'+
  '<div class="admin-grid"><section class="panel"><label class="field">Görsel ve ürün kategorisi<select id="editCategory">'+categoryOptions+'</select></label><label class="field">Ürün ara<input id="editSearch" value="'+esc(editQuery)+'" placeholder="Ürün adı"></label><div class="product-list" id="editList"></div></section>'+
  '<form class="panel" id="editForm"><h2>'+esc(p.name)+'</h2><p class="subtle">'+esc(p.category)+'</p>'+photo(p)+
  '<label class="field">Fiyat (₺)<input name="price" type="number" min="0" max="100000" step="0.01" value="'+(p.price??'')+'"></label>'+
  '<label class="field"><span><input type="checkbox" name="confirmed" '+(p.confirmed?'checked':'')+'> Şube fiyatını doğruladım</span></label>'+
  '<label class="field"><span><input type="checkbox" name="visible" '+(p.visible!==false?'checked':'')+'> Menüde göster</span></label>'+
  '<label class="field">Ürün görselini değiştir<input name="image" type="file" accept="image/jpeg,image/png,image/webp"></label>'+
  '<label class="field"><span><input type="checkbox" name="groupImage" checked> Görseli diğer boylara da uygula</span></label>'+
  (p.priceSource?'<p class="subtle"><a href="'+esc(p.priceSource)+'" target="_blank" rel="noopener noreferrer">Referans fiyat kaynağı</a></p>':'')+
  (p.imageSource?'<p class="subtle"><a href="'+esc(p.imageSource)+'" target="_blank" rel="noopener noreferrer">Görsel kaynağı</a></p>':'')+
  '<button class="btn" type="submit">Değişiklikleri kaydet</button></form></div>';
}
async function loadQrInfo(){
 try{
  qrInfo=await request('/lan-info');
  if(!qrInfo.addresses.some(a=>a.address===qrAddress))qrAddress=qrInfo.addresses[0]?.address||'';
  if(view==='qr')render();
 }catch(e){toast(e.message);}
}
function qrPage(){
 if(!qrInfo)return '<section class="panel">Ağ adresi yükleniyor…</section>';
 if(!qrInfo.enabled||(!qrInfo.publicUrl&&!qrAddress))return '<section class="panel"><h2>Masa QR kodları</h2><p>Telefon için eski sunucuyu kapatın ve Baslat-LAN.cmd dosyasını açın. Bilgisayarın Wi-Fi bağlantısını kontrol edin.</p></section>';
 let base;
 try{base=qrInfo.publicUrl?new URL(qrInfo.publicUrl).origin:'http://'+qrAddress+':'+qrInfo.port;}catch{return '<section class="panel">Yayın adresi geçersiz.</section>';}
 const query=qrAddress?'&address='+encodeURIComponent(qrAddress):'';
 return '<section class="panel"><h2>Masa QR kodları</h2><p>Önce telefonunuzdan Masa 1 test bağlantısını açın. Ardından yeni QR kodlarını yazdırın.</p>'+
 (!qrInfo.publicUrl?'<label class="field">Telefonla aynı ağdaki bağlantı<select id="qrAddress">'+qrInfo.addresses.map(a=>'<option value="'+esc(a.address)+'" '+(a.address===qrAddress?'selected':'')+'>'+esc(a.name+' · '+a.address)+'</option>').join('')+'</select></label>':'')+
 '<p class="subtle">QR adresi · '+esc(base)+'</p><div class="staff-grid">'+Object.keys(state.tables).map(n=>'<div class="panel"><h3>Masa '+n+'</h3><p><a class="qr-link" href="/qr?table='+n+query+'" target="_blank" rel="noopener">QR kodunu aç ↗</a></p>'+
 '<a class="qr-link" href="'+esc(base+'/?table='+n)+'" target="_blank" rel="noopener">Telefon test bağlantısı ↗</a></div>').join('')+'</div></section>';
}
function staffPage(){
 if(!logged)return login();
 let content='';
 if(view==='cash')content=cash();
 if(view==='floor')content=floor();
 if(view==='report')content=reportPage();
 if(view==='backup')content='<section class="panel"><h2>İşletme yedeği</h2><p>Adisyonları, geçmişi, menü ayarlarını ve yüklenen ürün görsellerini JSON dosyası olarak indirin.</p><a class="btn accent" href="/backup" download>Yedeği indir</a><p class="subtle">Geri yüklemek için uygulama klasöründeki GeriYukle.cmd dosyasını açın. Yükleme yeni bir klasöre yapılır.</p></section>';
 if(view==='edit')content=editor();
 if(view==='qr')content=qrPage();
 if(view==='history')content='<section class="panel"><h2>Kapanan hesaplar</h2>'+(history.length?history.map(h=>'<div class="history-entry"><div class="line"><span>Masa '+h.table+' · '+esc(new Date(h.closedAt).toLocaleString('tr-TR'))+'</span><b>'+money(h.total)+'</b></div><p class="subtle">'+esc((h.payments||[]).map(p=>p.method+' '+money(p.amount)).join(' · '))+'</p></div>').join(''):'<p class="subtle">Henüz kapanan hesap yok.</p>')+'</section>'+
 '<section class="panel"><h2>Masa işlem geçmişi</h2>'+(events.length?events.map(v=>'<div class="line"><span>Masa '+v.table+' · '+esc({move:'Taşındı',merge:'Birleştirildi',remove:'Ürün çıkarıldı'}[v.action]||v.action)+' '+esc(v.target?'→ '+v.target:v.item||'')+'</span><span class="subtle">'+esc(v.reason||'')+'</span></div>').join(''):'<p class="subtle">Henüz masa işlemi yok.</p>')+'</section>';
 return '<main class="shell"><div class="page-head"><h1>Personel paneli</h1></div>'+staffNav()+content+'</main>';
}
// Automatic refreshes must not discard what someone is typing, choosing or has opened.
const fieldKey=el=>el.id||(el.form?.id&&el.name?el.form.id+':'+el.name:'');
const isDirty=el=>el.tagName==='SELECT'?[...el.options].some((o,i)=>o.selected!==(el.querySelector('option[selected]')?o.defaultSelected:i===0)):el.value!==el.defaultValue;
function renderKeepingInput(){
 const fields=[...root.querySelectorAll('input:not([type=file]):not([type=checkbox]),select')].filter(fieldKey);
 const dirty=new Map(fields.filter(el=>el.form&&isDirty(el)).map(el=>[fieldKey(el),el.value]));
 const active=root.contains(document.activeElement)?document.activeElement:null,activeKey=active?fieldKey(active):'';
 let range=null;try{if(active?.selectionStart!=null)range=[active.selectionStart,active.selectionEnd];}catch{}
 const open=[...root.querySelectorAll('details')].map(el=>el.open);
 render();
 root.querySelectorAll('details').forEach((el,i)=>{el.open=!!open[i];});
 for(const el of root.querySelectorAll('input:not([type=file]):not([type=checkbox]),select')){
  const key=fieldKey(el);if(!key)continue;
  if(dirty.has(key))el.value=dirty.get(key);
  if(key===activeKey){el.focus({preventScroll:true});if(range)try{el.setSelectionRange(...range);}catch{}}
 }
}
function render(){
 const scroll=document.getElementById('pickerCards')?.scrollTop||0;
 const stripScroll=document.querySelector('.table-strip')?.scrollLeft||0;
 const tabScroll=[...document.querySelectorAll('.picker-tabs')].map(el=>el.scrollLeft);
 root.innerHTML=header()+(staff?staffPage():state?customer():'<main class="shell"><p>Yükleniyor…</p></main>');
 const strip=document.querySelector('.table-strip');if(strip)strip.scrollLeft=stripScroll;
 document.querySelectorAll('.picker-tabs').forEach((el,i)=>el.scrollLeft=tabScroll[i]||0);
 if(!staff&&state&&view==='menu')renderCatalog();
 if(staff&&logged&&view==='cash'){pickerCards();const el=document.getElementById('pickerCards');if(el)el.scrollTop=scroll;}
 if(staff&&logged&&view==='edit')editList();
}
function pickProduct(id){
 const g=pickerGroups().find(group=>group.some(p=>p.id===id));if(!g||pending)return;
 if(g.length===1){addPicked(g[0].id);return;}
 const p=g[0];
 document.getElementById('dialogContent').innerHTML=photo(p)+'<button class="dialog-close" data-action="dismiss" aria-label="Kapat">×</button><div class="dialog-body"><h2>'+esc(p.baseName)+'</h2><p class="subtle">Masa '+selectedTable+' için boy seç.</p>'+
  '<div class="size-buttons">'+g.map(x=>'<button class="btn outline" data-action="cashAdd" data-id="'+x.id+'"><span>'+esc(x.size||'Standart')+'</span><b>'+money(x.price)+' · Ekle</b></button>').join('')+'</div></div>';
 dialog.showModal();
}
function addPicked(id){
 if(pending)return;
 const p=state.menu[id];if(!p)return;
 if(dialog.open)dialog.close();
 perform('/api',{table:selectedTable,action:'add',index:id},p.name+' · Masa '+selectedTable+' hesabına eklendi.');
}
function showProduct(id){
 const g=groups().find(a=>a.some(p=>p.id===id));if(!g)return;
 const p=g[0],sizes=[...g].sort((a,b)=>sizeOrder(a)-sizeOrder(b));
 document.getElementById('dialogContent').innerHTML=photo(p)+'<button class="dialog-close" data-action="dismiss" aria-label="Kapat">×</button><div class="dialog-body"><h2>'+esc(p.baseName)+'</h2><p class="subtle">'+esc(p.category)+'</p>'+
  sizes.map(x=>'<div class="line"><span>'+esc(x.size||'Standart')+'</span><b>'+(Number.isFinite(x.price)?money(x.price):'Fiyat bekleniyor')+'</b></div>').join('')+'</div>';
 dialog.showModal();
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-action]');if(!b)return;
 const a=b.dataset.action,id=Number(b.dataset.id);
 if(a==='dismiss'){dialog.close();return;}
 if(a==='product'){showProduct(id);return;}
 if(a==='pickProduct'){pickProduct(id);return;}
 if(a==='cashAdd'){addPicked(id);return;}
 if(a==='showBill'){document.getElementById('cashBill')?.scrollIntoView({behavior:'smooth',block:'start'});return;}
 if(a==='pickerGroup'||a==='pickerCategory'){
  if(a==='pickerGroup'){pickerGroup=b.dataset.value;pickerCategory='Tümü';}
  else pickerCategory=b.dataset.value;
  pickerQuery='';render();return;
 }
 if(a==='retry'){refresh(true);return;}
 if(a==='category'){category=b.dataset.value;document.querySelectorAll('.chip').forEach(x=>x.classList.toggle('active',x.dataset.value===category));renderCatalog();return;}
 if(['menu','bill','split'].includes(a)&&!staff){view=a;render();window.scrollTo(0,0);return;}
 if(a==='call'||a==='requestBill'){perform('/api',{table,action:a},a==='call'?'Garson çağrısı gönderildi.':'Hesap isteği gönderildi.');return;}
 if(a==='logout'){await perform('/logout',{},'Çıkış yapıldı.');view='cash';render();return;}
 if(a==='staffView'){
  view=b.dataset.value;
  if(view==='history'){try{const result=await request('/history');history=result.history;events=result.events||[];}catch(e){toast(e.message);}}
  if(view==='report'){reportData=null;render();loadReport();return;}
  if(view==='qr'){qrInfo=null;render();loadQrInfo();return;}
  render();return;
 }
 if(a==='reloadReport'){loadReport();return;}
 if(a==='exportReport'){exportReport();return;}
 if(a==='selectTable'){selectedTable=id;render();return;}
 if(a==='openCash'){selectedTable=id;view='cash';render();return;}
 if(a==='resolveTable'){perform('/api',{table:id,action:'resolve'},'Çağrı tamamlandı.');return;}
 if(a==='editItem'){editId=id;render();return;}
 if(a==='publish'){
  if(confirm(state.published?'Önizlemeye dönülsün mü?':'Yalnızca onaylı ürünler müşteriye gösterilsin mi?'))perform('/publish',{published:!state.published},'Yayın durumu güncellendi.');
  return;
 }
 if(['add','remove','resolve','close'].includes(a)&&staff){
  if(a==='close'&&!confirm('Hesap kapatılıp geçmişe kaydedilsin mi?'))return;
  if(a==='remove'){
   const reason=prompt('Ürünü çıkarma nedeni (ör. ikram, yanlış giriş):');
   if(!reason?.trim())return;
   perform('/api',{table:selectedTable,action:a,index:id,reason},'Ürün çıkarıldı.');return;
  }
  const index=a==='add'?Number(document.getElementById('addProduct')?.value):id;
  perform('/api',{table:selectedTable,action:a,index},a==='close'?'Hesap kapatıldı.':'Güncellendi.');return;
 }
});
document.addEventListener('input',e=>{
 if(e.target.id==='search'){
  query=e.target.value;
  if(query){category='Tümü';document.querySelectorAll('.chip').forEach(x=>x.classList.toggle('active',x.dataset.value===category));}
  renderCatalog();
 }
 if(e.target.id==='editSearch'){editQuery=e.target.value;editList();}
 if(e.target.id==='pickerSearch'){pickerQuery=e.target.value;pickerCards();const el=document.getElementById('pickerCards');if(el)el.scrollTop=0;}
});
document.addEventListener('change',e=>{
 if(e.target.id==='editCategory'){
  editCategory=e.target.value;editQuery='';
  const first=state.menu.find(p=>!p.legacy&&(editCategory==='Tümü'||p.category===editCategory));
  if(first)editId=first.id;render();return;
 }
 if(e.target.id==='qrAddress'){qrAddress=e.target.value;render();return;}
 if(e.target.id==='reportDate'&&e.target.value){loadReport(e.target.value);return;}
 if(e.target.id==='splitCount'){window.splitCount=Math.max(1,Math.min(20,Math.floor(Number(e.target.value)||1)));window.assignments={};render();}
 if(e.target.dataset.assign!==undefined){window.assignments ||= {};window.assignments[e.target.dataset.assign]=e.target.value;render();}
});
const readFile=file=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);});
document.addEventListener('submit',async e=>{
 if(e.target.id==='dayCloseForm'){
  e.preventDefault();const f=new FormData(e.target),counted=Object.fromEntries(['Nakit','Kart','Diğer'].map(k=>[k,Number(f.get(k))]));
  if(!confirm('Gün sonu mutabakatı kaydedilsin mi?'))return;
  try{await request('/day-close',{counted});await loadReport();toast('Mutabakat kaydedildi.');}catch(err){toast(err.message);}
  return;
 }
 if(e.target.id==='paymentForm'||e.target.id==='moveForm'){
  e.preventDefault();const f=new FormData(e.target);
  if(e.target.id==='paymentForm'){
   if(confirm('Kasada alınan ödeme kaydedilsin mi?'))await perform('/api',{table:selectedTable,action:'pay',amount:Number(f.get('amount')),method:f.get('method')},'Ödeme kaydedildi.');
  }else if(confirm('Masa işlemi uygulansın mı?'))await perform('/api',{table:selectedTable,action:f.get('mode'),target:Number(f.get('target'))},'Masa işlemi tamamlandı.');
  return;
 }
 if(e.target.id==='loginForm'){
  e.preventDefault();const password=new FormData(e.target).get('password');await perform('/login',{password},'Giriş yapıldı.');return;
 }
 if(e.target.id==='editForm'){
  e.preventDefault();const f=new FormData(e.target),file=f.get('image');
  if(file?.size>2100000){toast('Görsel en fazla 2 MB olabilir.');return;}
  try{
   const price=f.get('price')===''?null:Number(f.get('price'));
   const imageData=file?.size?await readFile(file):null;
   await perform('/menu',{id:editId,price,confirmed:f.has('confirmed'),visible:f.has('visible'),imageData,groupImage:f.has('groupImage')},'Ürün kaydedildi.');
  }catch(err){toast(err.message||'Görsel okunamadı.');}
 }
 if(e.target.id==='newProductForm'){
  e.preventDefault();const f=new FormData(e.target);
  try{
   const result=await request('/menu-create',{name:f.get('name'),category:f.get('category'),size:f.get('size')});
   editId=result.id;editQuery='';await refresh(true);toast('Ürün oluşturuldu. Fiyatını ve görselini ekleyin.');
  }catch(err){toast(err.message);}
 }
});
refresh(true);setInterval(()=>refresh(),5000);
