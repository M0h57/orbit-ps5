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
