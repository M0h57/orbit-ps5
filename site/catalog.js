// Shared by the browser and the scheduled job. Keep the output allowlist narrow.
const OrbitCatalog = (() => {
  const source = 'https://raw.githubusercontent.com/Pippo26442999/.exFAT/main/exFAT.json';
  const imageRoot = 'https://raw.githubusercontent.com/Pippo26442999/decode-encode/';
  function revision(record) {
    // An inexpensive change detector, including edits to fields we never publish.
    let n = 2166136261;
    const s = JSON.stringify(record, Object.keys(record).sort());
    for (let i = 0; i < s.length; i++) n = Math.imul(n ^ s.charCodeAt(i), 16777619);
    return (n >>> 0).toString(36);
  }
  function parse(data) {
    if (!Array.isArray(data) || !data.length || data.length > 50000) throw Error('Invalid catalog length');
    const keys = new Set();
    return data.map((r,i) => {
      if (!r || typeof r.title !== 'string' || !r.title.trim() || !Array.isArray(r.tags) ||
          !r.tags.every(t => typeof t === 'string')) throw Error('Unexpected record at '+i);
      const title = r.title.trim().slice(0,300), tags = r.tags.map(t => t.trim().slice(0,120)).filter(Boolean);
      const id = tags.find(t=>/^P[PC]SA\d+/i.test(t)) || '';
      let key = id+'|'+title;
      if (keys.has(key)) key += '|'+tags.join('|');
      if (keys.has(key)) throw Error('Duplicate catalog record at '+i);
      keys.add(key);
      const image = typeof r.image === 'string' && r.image.startsWith(imageRoot) && !/[?#]/.test(r.image) ? r.image : '';
      const size = typeof r.size === 'string' ? r.size.slice(0,32) : '';
      const pkgSize = typeof r.fpkg_size === 'string' ? r.fpkg_size.slice(0,32) : '';
      const pkg = !!pkgSize || Object.keys(r).some(k=>k.startsWith('fpkg_') && r[k]);
      const dlc = tags.some(t=>/dlc/i.test(t)) || Object.keys(r).some(k=>k.startsWith('dlc_') && r[k]);
      return {key,title,tags,id,size,pkgSize,image,pkg,dlc,rev:revision(r)};
    });
  }
  function merge(data, last, now=Date.now(), allowDrop=false) {
    const items = parse(data);
    if (!allowDrop && last && items.length < last.items.length * .75) throw Error('Unexpected drop in catalog size');
    const prior = new Map(last?.items.map(g=>[g.key,g]));
    let dirty = items.length !== prior.size;
    items.forEach((item,i)=>{
      const old=prior.get(item.key);
      if (!old || last.items[i]?.key!==item.key || item.rev!==old.rev) dirty=true;
      item.changed = old ? (item.rev===old.rev ? old.changed : now) : (last ? now : 0);
      item.event = old ? (item.rev===old.rev ? old.event : 'Updated') : (last ? 'New' : '');
    });
    return {updated:dirty ? now : last.updated,items};
  }
  // Keep each public, protected link intact. Never add links to the Git snapshot.
  function links(record) {
    const groups = [
      ['dump','Dump'],['standard','Standard'],['backport','Backport'],
      ['backport4xx','Backport 4.xx'],['backport7xx','Backport 7.xx'],
      ['fpkg','FPKG'],['fpkg_standard','FPKG · Standard'],['fpkg_backport','FPKG · Backport'],
      ['dlc','DLC'],['fix','Fix'],['','Other links']
    ];
    const result=[];
    // Recognize new host names in existing fields without accepting new destinations.
    const known=['akia','viki','data','filek','filed','vault','buzz'];
    const hostsSeen=new Set(known);
    for(const key of Object.keys(record)){
      const host=key.match(/^(?:dump|standard|backport(?:4xx|7xx)?|fpkg(?:_standard|_backport)?|dlc|fix)_([a-z0-9-]{1,20})$/)?.[1]
        ||key.match(/^([a-z0-9-]{1,20})_url$/)?.[1];
      if(host && host!=='size')hostsSeen.add(host);
    }
    for(const [type,label] of groups){
      const hosts=[];
      for(const host of hostsSeen){
        const href=record[type?type+'_'+host:host+'_url'];
        if(typeof href!=='string'||!/^https:\/\/pippo26442999\.github\.io\/(?:library-decrypt\/decrypt-public\.html|link-lock-pippo\/)#[^\s"<>]+$/.test(href))continue;
        hosts.push({host:host.toUpperCase(),href});
      }
      if(hosts.length)result.push({label,hosts});
    }
    if(result.length===1 && result[0].label==='Other links')result[0].label='Downloads';
    return result;
  }
  async function get(url=source) {
    const r=await fetch(url,{cache:'no-cache',signal:AbortSignal.timeout(25000),credentials:'omit',referrerPolicy:'no-referrer'});
    if (!r.ok) throw Error('HTTP '+r.status);
    return r.json();
  }
  return {get,merge,parse,source,imageRoot,links};
})();
if (typeof module!=='undefined') module.exports=OrbitCatalog;
