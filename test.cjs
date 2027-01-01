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
