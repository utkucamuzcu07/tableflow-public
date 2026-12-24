const crypto=require('node:crypto');
const {privateAddresses}=require('./table-links.cjs');
function configureLan(){
 process.env.HOST='0.0.0.0';
 process.env.LAN_MODE='1';
 process.env.STAFF_PASSWORD ||= crypto.randomBytes(12).toString('base64url');
 console.log('Yalnızca güvendiğiniz yerel ağda çalıştırın.');
 console.log('Personel şifresi:',process.env.STAFF_PASSWORD);
 const port=process.env.PORT||3000;
 for(const ip of privateAddresses()){
  console.log(ip.name+' · Müşteri: http://'+ip.address+':'+port+'/?table=1');
  console.log(ip.name+' · Kasa: http://'+ip.address+':'+port+'/?staff=1');
 }
}
module.exports={configureLan};
if(require.main===module){configureLan();require('./server.cjs');}
