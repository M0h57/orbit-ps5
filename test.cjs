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
