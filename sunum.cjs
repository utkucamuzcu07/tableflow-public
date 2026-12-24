const fs=require('node:fs'),path=require('node:path');
process.env.PORT ||= '3100';
process.env.DATA_FILE ||= path.join(__dirname,'sunum-data.json');
process.env.MENU_CONFIG_FILE ||= path.join(__dirname,'sunum-menu-config.json');
if(!fs.existsSync(process.env.DATA_FILE)){
 const menu=JSON.parse(fs.readFileSync(path.join(__dirname,'menu.json'),'utf8'));
 const find=name=>menu.findIndex(p=>!p.legacy&&p.baseName===name&&Number.isFinite(p.price));
 const latte=find('Caffe Latte'),caramel=find('Caramel Latte'),oreo=find('Vanilla Latte');
 const valid=[latte,caramel,oreo].filter(i=>i>=0);
 if(valid.length){
  const a=valid[0],b=valid[1]??a,c=valid[2]??a;
  const data={'1':{items:[a,b],call:false,billRequested:false},'2':{items:[c],call:true,billRequested:true},'3':{items:[b,a],call:false,billRequested:false}};
  fs.writeFileSync(process.env.DATA_FILE,JSON.stringify(data,null,2),{flag:'wx'});
 }
}
console.log('Sunum ortamı ayrı kayıt dosyaları kullanır.');
console.log('Müşteri: http://127.0.0.1:'+process.env.PORT+'/?table=1');
console.log('Personel: http://127.0.0.1:'+process.env.PORT+'/?staff=1');
require('./server.cjs');
