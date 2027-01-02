const fs=require('node:fs');
const crypto=require('node:crypto');
const {get,merge,archiveEntries,historySource}=require('./site/catalog.js');
const pack=require('./pack.cjs');
const target='site/catalog.json';
const idOf=key=>crypto.createHash('sha256').update(key).digest('hex');
function stateOf(catalog){
 return {version:2,updated:catalog.updated,entries:catalog.items.map(g=>[idOf(g.key),g.rev,g.changed,g.event])};
}
function update(source,state,now=Date.now(),allowDrop=false){
 const prior=state?.version===2?state:(state?stateOf(state):null);
 const catalog=merge(source,null,now);
 const entries=prior?.entries||[];
 if(!allowDrop&&catalog.items.length<entries.length*.75)throw Error('Unexpected drop in catalog size');
 const byId=new Map(entries.map(e=>[e[0],e]));
 let changed=entries.length!==catalog.items.length;
 catalog.items.forEach((item,i)=>{
   const id=idOf(item.key),old=byId.get(id);
   if(entries[i]?.[0]!==id||old?.[1]!==item.rev)changed=true;
   if(old){
     item.changed=old[1]===item.rev?old[2]:now;
     item.event=old[1]===item.rev?old[3]:'Updated';
   }else if(prior){item.changed=now;item.event='New'}
 });
 if(!changed&&prior)catalog.updated=prior.updated;
 return catalog;
}
async function sync(){
 const last=fs.existsSync(target)?JSON.parse(fs.readFileSync(target,'utf8')):null;
 const [source,archive]=await Promise.all([get(),get(historySource)]);
 const catalog=update(source,last,Date.now(),process.env.ALLOW_LARGE_REMOVAL==='true');
 catalog.archive=archiveEntries(archive);
 await pack(catalog);
 const state=stateOf(catalog);
 const archiveRevision=idOf(JSON.stringify(catalog.archive));
 const output='{"version":2,"archiveRevision":"'+archiveRevision+'","updated":'+state.updated+',"entries":[\n'+state.entries.map(e=>JSON.stringify(e)).join(',\n')+'\n]}\n';
 if(!last||fs.readFileSync(target,'utf8')!==output){
   fs.writeFileSync(target+'.tmp',output);
   fs.renameSync(target+'.tmp',target);
   console.log('Updated sync state for',catalog.items.length,'entries');
 }else console.log('No changes');
}
module.exports={stateOf,update};
if(require.main===module)sync().catch(()=>{console.error('Could not build protected catalog. Check source availability, schema and record count.');process.exitCode=1});
