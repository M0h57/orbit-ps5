'use strict';
const OrbitPages=(()=>{
  const size=25;
  function range(total,requested){
    const pages=Math.max(1,Math.ceil(total/size));
    const page=Math.min(pages,Math.max(1,Math.trunc(Number(requested))||1));
    const start=(page-1)*size;
    const end=Math.min(total,start+size);
    const numbers=[];
    const center=Math.max(3,Math.min(page,pages-2));
    for(let i=1;i<=pages;i++){
      if(pages<=7||i===1||i===pages||Math.abs(i-center)<=1) numbers.push(i);
      else if(numbers.at(-1)!==null) numbers.push(null);
    }
    return {page,pages,start,end,numbers};
  }
  return {range,size};
})();
if(typeof module!=='undefined')module.exports=OrbitPages;
