const fs=require('node:fs'),readline=require('node:readline/promises');
const {restoreProject}=require('./backup.cjs');
const clean=s=>s.trim().replace(/^"(.*)"$/,'$1');
(async()=>{
 let file=process.argv[2],target=process.argv[3];
 if(!file||!target){
  const rl=readline.createInterface({input:process.stdin,output:process.stdout});
  try{
   file=clean(await rl.question('Yedek JSON dosyasının tam yolu: '));
   target=clean(await rl.question('Oluşturulacak yeni klasörün tam yolu: '));
  }finally{rl.close();}
 }
 if(!file||!target)throw Error('Dosya ve hedef klasör gerekli.');
 const b=JSON.parse(fs.readFileSync(file,'utf8'));
 console.log('Geri yükleme tamamlandı:',restoreProject(b,__dirname,target));
})().catch(err=>{console.error('Geri yükleme yapılamadı:',err.message);process.exitCode=1;});
