const fs=require('node:fs');
const {seal}=require('./gate/box.js');
const read=file=>fs.readFileSync(file,'utf8');
async function pack(catalog,info=JSON.parse(read('gate/envelope.json')),out='dist'){
 const html=read('site/index.html').split('<body>')[1].split('</body>')[0];
 const code=['design.js','pages.js','catalog.js','app.js'].map(f=>read('site/'+f)).join('\n;\n');
 const sealed=await seal({code,html,catalog},info);
 fs.mkdirSync(out,{recursive:true});
 for(const path of ['gate/index.html','gate/lock.css','gate/box.js','gate/unlock.js','site/style.css','site/sleeve.css','site/orbit.svg','site/dusk.svg','site/disc.svg']){
   fs.copyFileSync(path,out+'/'+path.split('/')[1]);
 }
 fs.writeFileSync(out+'/orbit.json',JSON.stringify(sealed));
 return sealed;
}
module.exports=pack;
