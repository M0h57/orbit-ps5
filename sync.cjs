const fs = require('node:fs');
const {get,merge} = require('./site/catalog.js');
const target='site/catalog.json';
async function sync(){
  const last=fs.existsSync(target)?JSON.parse(fs.readFileSync(target,'utf8')):null;
  const source=await get();
  const result=merge(source,last,Date.now(),process.env.ALLOW_LARGE_REMOVAL==='true');
  const serialized='{"updated":'+result.updated+',"items":[\n'+result.items.map(g=>JSON.stringify(g)).join(',\n')+'\n]}\n';
  if (!last || fs.readFileSync(target,'utf8')!==serialized) {
    fs.writeFileSync(target+'.tmp',serialized);
    fs.renameSync(target+'.tmp',target);
    console.log('Updated snapshot with',result.items.length,'entries');
  } else console.log('No changes');
}
sync().catch(e=>{console.error('Catalog sync failed:',e.message.slice(0,120));process.exitCode=1});
