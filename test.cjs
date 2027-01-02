const test=require('node:test'), assert=require('node:assert/strict');
const {merge}=require('./site/catalog.js');
const a={title:'A',tags:['PPSA12345','USA','4.xx'],dump_data:'private-url',image:'https://invalid.test/1'};
const b={...a,title:'B'};
test('baseline, safe output, duplicate IDs and unchanged refresh',()=>{
  const s=merge([a,b],null,1);
  assert.equal(s.items[0].changed,0);
  assert.equal(s.items[0].image,'');
  assert(!JSON.stringify(s).includes('private-url'));
  assert.deepEqual(merge([a,b],s,2),s);
});
test('detect additions, source-only edits, reordering and removals',()=>{
  const old=merge([a],null,1);
  const s=merge([b,{...a,dump_data:'changed'}],old,2);
  assert.deepEqual(s.items.map(g=>g.event),['New','Updated']);
  assert.equal(merge([{...a,dump_data:'changed'},b],s,3).items[1].changed,2);
  assert.throws(()=>merge([b],s,4));
  assert.equal(merge([b],s,4,true).items.length,1);
});
test('reject malformed data',()=>{
  for(const data of [[],[{}],null,[a,a,a],[{title:'A',tags:[null]}]]) assert.throws(()=>merge(data));
});
const {links}=require('./site/catalog.js');
test('preserve original protected links, separate formats and reject unexpected URLs',()=>{
  const href='https://pippo26442999.github.io/library-decrypt/decrypt-public.html#example';
  const legacy='https://pippo26442999.github.io/link-lock-pippo/#test';
  const record={...a,dump_data:href,fpkg_viki:legacy,dlc_filek:href,backport4xx_data:href,
    dump_viki:'https://elsewhere.invalid/#example',dump_buzz:'javascript:alert(0)',fix_vault:href.replace('.io/','.io.invalid/')};
  const groups=links(record);
  assert.deepEqual(groups.map(x=>x.label),['Dump','Backport 4.xx','FPKG','DLC']);
  assert.deepEqual(groups.flatMap(x=>x.hosts.map(h=>h.href)),[href,href,legacy,href]);
  assert.deepEqual(links({akia_url:legacy}),[{label:'Downloads',hosts:[{host:'AKIA',href:legacy}]}]);
  assert(!JSON.stringify(merge([record])).includes(href));
});
const {range,size}=require('./site/pages.js');
test('25 titles per page, boundaries and filtering down to fewer matches',()=>{
  assert.equal(size,25);
  for(const total of [0,1,24,25,26,50,51,173,200,1049,1050,1051]){
    const pages=range(total,1).pages;
    let seen=0;
    for(let n=1;n<=pages;n++){
      const r=range(total,n);
      assert.equal(r.start,seen);
      assert(r.end-r.start<=25 && r.numbers.includes(n) && r.numbers.length<=7);
      assert.equal(r.numbers.at(-1),pages);
      assert.equal(r.numbers[0],1);
      seen=r.end;
    }
    assert.equal(seen,total);
  }
  assert.equal(range(1049,42).start,1025);
  assert.equal(range(1049,42).end,1049);
  assert.equal(range(11,42).page,1);
  for(const value of [-1,0,NaN,'invalid'])assert.equal(range(1049,value).page,1);
});
test('an added host on an existing game updates it without changing its key',()=>{
  const first=merge([a],null,100);
  const newUrl='https://pippo26442999.github.io/link-lock-pippo/#example';
  const changed={...a,dump_viki:newUrl};
  const second=merge([changed],first,200);
  assert.equal(second.items[0].key,first.items[0].key);
  assert.equal(second.items[0].event,'Updated');
  assert.equal(links(changed)[0].hosts[0].href,newUrl);
  assert(!JSON.stringify(second).includes(newUrl));
});
test('new host names follow the same catalog pattern and retain source restrictions',()=>{
  const href='https://pippo26442999.github.io/library-decrypt/decrypt-public.html#sample';
  const result=links({dump_example:href,fpkg_example:href,example_url:href,dlc_external:'https://different.example/'});
  assert.deepEqual(result.map(g=>g.label),['Dump','FPKG','Other links']);
  assert(result.every(g=>g.hosts.length===1 && g.hosts[0].host==='EXAMPLE' && g.hosts[0].href===href));
});
const {stateOf,update}=require('./sync.cjs');
test('sync state keeps update events across reorders, never publishes listing fields',()=>{
 const first=merge([a,b],null,10),state=stateOf(first);
 assert.deepEqual(update([a,b],state,11),first);
 assert.equal(update([b,a],state,12).items[0].changed,0);
 assert.equal(update([{...a,dump_data:'new'},b],state,13).items[0].event,'Updated');
 assert.equal(update([a,b,{...a,title:'C'}],state,14).items[2].event,'New');
 assert.throws(()=>update([b],state,15));
 assert(!JSON.stringify(state).includes('PPSA12345'));
});
test('an encrypted build rejects incorrect passwords and accepts the same stored key across updates',async t=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
 const box=require('./gate/box.js'),pack=require('./pack.cjs');
 const target=fs.mkdtempSync(path.join(os.tmpdir(),'orbit-check-'));
 t.after(()=>fs.rmSync(target,{recursive:true,force:true}));
 const temp=crypto.randomUUID();
 const info=await box.create(temp);
 const first=await pack(merge([a],null),info,target);
 await assert.rejects(()=>box.unlock('invalid',info));
 const key=await box.unlock(temp,info);
 assert(!key.extractable);
 const app=await box.open(first,key);
 assert.equal(app.catalog.items.length,1);
 assert(app.html.includes('id="lock"'));
 new (require('node:vm').Script)(app.code);
 const second=await pack(merge([a,b],null),info,target);
 assert.equal((await box.open(second,structuredClone(key))).catalog.items.length,2);
 const files=fs.readdirSync(target);
 for(const name of ['catalog.json','app.js','catalog.js','pages.js','design.js'])assert(!files.includes(name));
 for(const name of files){
   const text=fs.readFileSync(path.join(target,name),'utf8');
   assert(!text.includes(temp)&&!text.includes('PPSA12345')&&!text.includes('id="games"'));
 }
});
const {archiveEntries,historyFor,sizes}=require('./site/catalog.js');
test('archive keeps separate same-version formats and same-date variants, sorted by date',()=>{
 const href='https://pippo26442999.github.io/link-lock-pippo/#example';
 const row={version:'v01.000',size:'120GB - Dump',date:'2026-10-01',data_url:href};
 const raw={' A ':[{...row,date:'2026-01-01'},row,{...row,size:'77GB - FPKG',data_url:href+'2'}]};
 const live=historyFor('A',new Map(archiveEntries(raw,true))).rows;
 assert.deepEqual(live.map(x=>x.size),['120GB - Dump','77GB - FPKG','120GB - Dump']);
 assert.equal(live[0].groups[0].hosts[0].href,href);
 assert.equal(live[1].groups[0].hosts[0].href,href+'2');
 assert.equal(live[2].date,'2026-01-01');
 assert(!JSON.stringify(archiveEntries(raw)).includes('https://'));
 assert.notDeepEqual(archiveEntries(raw),archiveEntries({A:raw[' A '].map(r=>({...r,data_url:href+'3'}))}));
 assert.equal(historyFor('A2',new Map(archiveEntries(raw))).rows.length,0);
 for(const bad of [{},[],null,{A:[null]},{A:'broken'}])assert.throws(()=>archiveEntries(bad));
});
test('old title fallback yields to an exact title',()=>{
 const index=new Map([['Marvels Wolverine',[1]]]);
 assert.deepEqual(historyFor('Marvels Wolverine Deluxe Edition',index).rows,[1]);
 index.set('Marvels Wolverine Deluxe Edition',[2]);
 assert.deepEqual(historyFor('Marvels Wolverine Deluxe Edition',index).rows,[2]);
});
test('cards distinguish dump and FPKG sizes and avoid inventing missing sizes',()=>{
 assert.deepEqual(sizes({size:'125GB',pkgSize:'75GB'}),[['Dump','125GB'],['FPKG','75GB']]);
 assert.deepEqual(sizes({size:'4MB'}),[['Dump','4MB']]);
 assert.deepEqual(sizes({size:'7GB',pkg:true}),[['Dump','7GB'],['FPKG','—']]);
});
