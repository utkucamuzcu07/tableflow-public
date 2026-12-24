const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),source=path.join(root,'site','public'),out=path.join(root,'docs');
fs.mkdirSync(out,{recursive:true});
for(const entry of fs.readdirSync(source,{withFileTypes:true})){
 if(entry.isFile())fs.copyFileSync(path.join(source,entry.name),path.join(out,entry.name));
}
const menu=execFileSync(process.execPath,[path.join(root,'site','db.cjs'),'seed-menu'],{encoding:'utf8'});
JSON.parse(menu);
fs.writeFileSync(path.join(out,'menu.json'),menu);
fs.writeFileSync(path.join(out,'.nojekyll'),'');
console.log('TableFlow web sitesi docs/ klasörüne hazırlandı.');
