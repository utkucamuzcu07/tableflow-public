const os=require('node:os');
function privateAddresses(interfaces=os.networkInterfaces()){
 const out=[],seen=new Set();
 for(const [name,list] of Object.entries(interfaces))for(const ip of list||[]){
  if(ip.internal||ip.family!=='IPv4'||!/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip.address)||seen.has(ip.address))continue;
  seen.add(ip.address);out.push({name,address:ip.address});
 }
 const rank=n=>/wi.?fi|wlan|wireless/i.test(n)?0:/ethernet/i.test(n)?1:2;
 return out.sort((a,b)=>rank(a.name)-rank(b.name));
}
function tableUrl({id,port,lan,publicUrl,address,host,addresses=privateAddresses()}){
 let base;
 if(publicUrl){
  base=new URL(publicUrl);
  if(!['http:','https:'].includes(base.protocol)||base.username||base.password)throw Error('Yayın adresi geçersiz.');
 }else{
  if(!lan)throw Error('Telefon için sunucuyu Baslat-LAN.cmd ile açın.');
  if(!addresses.length)throw Error('Bilgisayarın yerel ağ adresi bulunamadı.');
  let hostIp='';try{hostIp=new URL('http://'+(host||'localhost')).hostname;}catch{}
  const selected=address||addresses.find(a=>a.address===hostIp)?.address||addresses[0].address;
  if(!addresses.some(a=>a.address===selected))throw Error('Seçilen ağ adresi bulunamadı.');
  base=new URL('http://'+selected+':'+port);
 }
 const url=new URL('/',base);url.searchParams.set('table',String(id));return url.href;
}
module.exports={privateAddresses,tableUrl};
