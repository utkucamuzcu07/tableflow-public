const id=new URLSearchParams(location.search).get('table');
if(!/^(?:[1-9]|1[0-2])$/.test(id||'')){
 document.getElementById('code').textContent='Geçersiz masa.';
}else{
 const url=new URL('./',location.href);url.searchParams.set('table',id);
 document.getElementById('title').textContent='Masa '+id;
 try{document.getElementById('code').innerHTML=makeQr(url.href);}
 catch(e){document.getElementById('code').textContent=e.message;}
 const a=document.createElement('a');a.href=url.href;a.textContent='Menüyü aç';
 document.getElementById('link').append(a);
}
document.getElementById('print').addEventListener('click',()=>window.print());
