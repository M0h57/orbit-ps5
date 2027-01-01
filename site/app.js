'use strict';
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const icons={
 layers:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
 clock:'M3 12a9 9 0 1 0 9-9 9 9 0 0 0-9 9M12 7v5l3 2',
 heart:'M20.8 5.6a5.6 5.6 0 0 0-8 0L12 6.5l-.9-.9a5.6 5.6 0 0 0-8 8L12 22l8.8-8.4a5.6 5.6 0 0 0 0-8Z',
 refresh:'M20 10a8 8 0 0 0-14-3l-3 3M3 5v5h5M4 14a8 8 0 0 0 14 3l3-3M21 19v-5h-5',
 search:'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0M15 15l6 6',
 shuffle:'M3 5h3c5 0 7 14 12 14h3m-3-3 3 3-3 3M3 19h3c2 0 3-2 4-4m4-6c1-2 2-4 4-4h3m-3-3 3 3-3 3',
 sort:'M7 4v16l-4-4M12 5h10m-10 6h7m-7 6h4',down:'M5 9l7 7 7-7',
 filter:'M3 7h3m4 0h11M3 17h11m4 0h3M6 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 grid:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
 list:'M4 5h1m4 0h12M4 12h1m4 0h12M4 19h1m4 0h12',out:'M5 19 19 5M6 5h13v13',x:'M6 6l12 12m0-12L6 18'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[k]+'"/></svg>';
$$('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('orbit:'+k))??f}catch{return f}};
function write(k,v){try{localStorage.setItem('orbit:'+k,JSON.stringify(v))}catch{toast('Storage unavailable. Changes only last this session.')}}
let tab='all',view=read('view','grid'),saved=new Set(read('saved',[])),limit=36,results=[],games=[],snapshot,reading=false,toastId,lastCheck=0;
const filterIds=['region','fw','type','size'];
function toast(t){clearTimeout(toastId);$('#toast').textContent=t;$('#toast').hidden=false;toastId=setTimeout(()=>$('#toast').hidden=true,3200)}
function toGB(str){const m=str.replace(',','.').match(/([.\d]+)\s*([KMGT])B/i);return m?Number(m[1])*({K:1e-6,M:.001,G:1,T:1000}[m[2].toUpperCase()]):0}
function enrich(g,i){
 const all=g.tags.join(' ');
 return {...g,i,region:all.match(/\b(USA|EUR|JPN|ASIA|KOR|CHN)\b/i)?.[0].toUpperCase()||'Other',
 fw:[...new Set(all.match(/\b\d{1,2}\.xx/ig)?.map(x=>x.toLowerCase())||[])],
 ver:g.tags.find(x=>/^v\d/i.test(x))||'',gb:toGB(g.size),bp:/backpor[tk]/i.test(all),
 search:(g.title+' '+all).toLowerCase()};
}
function accept(data){
 snapshot=data;games=data.items.map(enrich);
 for(const name of ['region','fw']){
   const el=$('#'+name),prior=el.value;
   el.options.length=1;
   const values=[...new Set(games.flatMap(g=>g[name]))].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
   for(const val of values)el.add(new Option(val,val));
   if(values.includes(prior))el.value=prior;
 }
 render(false);
}
function art(g){
 const img=g.image.startsWith(OrbitCatalog.imageRoot)?'<img loading="lazy" decoding="async" src="'+esc(g.image)+'" alt="">':'';
 return '<span class="art">'+esc(g.title.slice(0,2).toUpperCase())+img+(g.changed && (tab==='changes'||Date.now()-g.changed<7*86400000)?'<span class="badge">'+esc(g.event)+'</span>':'')+'</span>';
}
document.addEventListener('error',e=>{if(e.target.matches?.('.art img'))e.target.remove()},true);
function card(g){
 return '<article class="game"><button class="open" data-open="'+g.i+'" title="'+esc(g.title)+'">'+art(g)+'<span class="text"><span class="name">'+esc(g.title)+'</span><span class="meta"><b>'+esc(g.region)+'</b>'+esc(g.ver)+'<em>'+esc(g.size)+'</em></span></span></button><button class="mark" data-save="'+g.i+'" aria-label="Save '+esc(g.title)+'">'+icon('heart')+'</button></article>';
}
function refreshHearts(){
 $('#nSaved').textContent=games.filter(g=>saved.has(g.key)).length;
 $$('[data-save]').forEach(b=>{
  const like=saved.has(games[b.dataset.save]?.key);
  b.classList.toggle('liked',like);b.setAttribute('aria-pressed',like);
  if(b.lastElementChild?.tagName==='SPAN')b.lastElementChild.textContent=like?'Saved':'Save';
 });
}
function toggleView(v){
 view=v;$('#games').className=v;
 $$('[data-view]').forEach(b=>{const on=b.dataset.view===v;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)});
}
function render(reset=true){
 if(reset)limit=36;
 const [region,fw,type,size]=filterIds.map(x=>$('#'+x).value),q=$('#q').value.toLowerCase().trim().split(/\s+/);
 const nf=[region,fw,type,size].filter(Boolean).length;
 $('#nf').textContent=nf||'';
 results=games.filter(g=>(tab==='all'||(tab==='saved'?saved.has(g.key):g.changed))&&
 (!region||g.region===region)&&(!fw||g.fw.includes(fw))&&(!type||g[type])&&
 (!size||(g.gb>0&&(size==='1'?g.gb<10:size==='2'?g.gb>=10&&g.gb<=50:g.gb>50)))&&q.every(term=>g.search.includes(term)));
 const cmp={az:(a,b)=>a.title.localeCompare(b.title),za:(a,b)=>b.title.localeCompare(a.title),large:(a,b)=>b.gb-a.gb,small:(a,b)=>(a.gb||Infinity)-(b.gb||Infinity),recent:(a,b)=>b.changed-a.changed};
 if(cmp[$('#order').value])results.sort(cmp[$('#order').value]);
 $('#heading').textContent={all:'All games',changes:'Updates',saved:'Saved games'}[tab];
 $('#total').textContent=results.length.toLocaleString('en');
 $('#games').innerHTML=results.slice(0,limit).map(card).join('');
 $('#more').hidden=results.length<=limit;
 $('#random').disabled=!results.length;
 $('#notice').hidden=!nf&&tab!=='changes';
 $('#notice').textContent=nf?'Filters active. Firmware matches the source tags exactly.': 'Changes since Orbit’s first snapshot. Open a game to see when it changed.';
 $('#empty').hidden=!!results.length;
 const empty=!games.length?['Loading the catalog…','']:nf||q[0]?['No games match','Try a different title, ID or filter.']:tab==='saved'?['No saved games yet','Tap the heart on a game to save it on this device.']:['No changes yet','New and updated games will appear here after the next catalog change.'];
 $('#empty h3').textContent=empty[0];$('#empty p').textContent=empty[1];
 refreshHearts();
}
let liveLinks=null;
function showLinks(g){
 const target=$('#releaseLinks');
 if(!target)return;
 const groups=liveLinks?.get(g.key);
 if(!groups){
   target.innerHTML=reading?'<p>Loading links…</p>':'<p>Live links unavailable. The saved catalog still works.</p><button id="retry">Retry links</button>';
   if(!reading)$('#retry').onclick=()=>check(false,true);
   return;
 }
 if(!groups.length){target.innerHTML='<p>No supported links for this release.</p>';return}
 target.innerHTML=groups.map(({label,hosts})=>'<section><h3>'+esc(label)+'</h3><div class="mirrors">'+
    hosts.map(({host,href})=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(href)+'" aria-label="'+esc(label+' · '+host)+'">'+esc(host)+icon('out')+'</a>').join('')+
    '</div></section>').join('')+'<p>Each host opens Pippo’s protected link in a new tab.</p>';
}
function show(i){
 const g=games[i];if(!g)return;
 $('#body').innerHTML=art(g)+'<h2 id="title">'+esc(g.title)+'</h2><div class="facts">'+g.tags.map(t=>'<span>'+esc(t)+'</span>').join('')+'</div>'+
 '<p>'+esc([g.size&&'Size '+g.size,g.pkgSize&&'FPKG '+g.pkgSize,g.dlc&&'DLC listed'].filter(Boolean).join('  ·  '))+'</p>'+
 (g.changed?'<p>'+esc(g.event)+' in Orbit on '+new Date(g.changed).toLocaleString()+'</p>':'')+
 '<div id="releaseLinks" aria-live="polite"></div><div class="actions"><button id="copy">Copy '+(g.id?'ID':'title')+'</button><button data-save="'+g.i+'">'+icon('heart')+'<span></span></button></div>';
 showLinks(g);$('#details').dataset.index=g.i;
 $('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(g.id||g.title);$('#copy').textContent='Copied'}catch{$('#copy').textContent=g.id||g.title}};
 refreshHearts();$('#details').setAttribute('aria-labelledby','title');if(!$('#details').open)$('#details').showModal();$('#details').scrollTop=0;
}
function clearFilters(){for(const id of filterIds)$('#'+id).value=''}
function switchTab(t){
 tab=t;$('#order').value=t==='changes'?'recent':'source';$('#q').value='';clearFilters();
 $$('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===t);b.setAttribute('aria-pressed',b.dataset.tab===t)});
 render();
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.view){toggleView(d.view);write('view',view)}
 if(d.tab)switchTab(d.tab);
 if(d.open)show(d.open);
 if(d.save){
  const k=games[d.save].key;saved.has(k)?saved.delete(k):saved.add(k);
  write('saved',[...saved]);if(tab==='saved')render(false);else refreshHearts();
 }
});
$('#filter').onclick=()=>{$('#tray').hidden=!$('#tray').hidden;$('#filter').setAttribute('aria-expanded',!$('#tray').hidden)};
$('#reset').onclick=()=>{clearFilters();render()};
$('#empty button').onclick=()=>switchTab('all');
$('#random').onclick=()=>{if(results.length)show(results[Math.floor(Math.random()*results.length)].i)};
$('#close').onclick=()=>$('#details').close();
$('#details').onclick=e=>{if(e.target===$('#details'))$('#details').close()};
$('#more').onclick=()=>{const start=limit;limit+=36;$('#games').insertAdjacentHTML('beforeend',results.slice(start,limit).map(card).join(''));$('#more').hidden=results.length<=limit;refreshHearts()};
$('#q').oninput=()=>render();
$$('select').forEach(el=>el.onchange=()=>render());
document.onkeydown=e=>{if(e.key==='/'&&!$('#details').open&&!['INPUT','SELECT'].includes(e.target.tagName)){e.preventDefault();$('#q').focus()}};
async function check(manual=false,retry=false){
 if(reading||($('#details').open&&!retry))return;
 reading=true;lastCheck=Date.now();$('#sync').disabled=true;$('#status').textContent='Checking…';
 if(retry)showLinks(games[$('#details').dataset.index]);
 try{
  const data=await OrbitCatalog.get();
  const next=OrbitCatalog.merge(data,snapshot);
  const changed=next.updated!==snapshot?.updated;
  liveLinks=new Map(next.items.map((g,i)=>[g.key,OrbitCatalog.links(data[i])]));
  if(changed){
   const dialog=$('#details');
   const key=dialog.open?games[dialog.dataset.index]?.key:null;
   accept(next);
   if(key){
    const index=games.findIndex(g=>g.key===key);
    if(index>=0) show(index);else dialog.close();
   }
  }
  $('#led').className='ok';$('#status').textContent='Up to date';
  $('#sync').title='Last checked '+new Date().toLocaleString()+' · Check again';
  if(manual)toast(changed?'Catalog updated':'No new changes');
 }catch{
  $('#led').className='';$('#status').textContent=snapshot?'Snapshot':'Retry sync';
  $('#sync').title=snapshot?'Live check failed. Showing catalog from '+new Date(snapshot.updated).toLocaleString():'Retry loading the catalog';
  if(!snapshot){$('#empty').hidden=false;$('#empty h3').textContent='Catalog unavailable';$('#empty p').textContent='Check your connection and retry sync.'}
  if(manual)toast($('#sync').title);
 }finally{
  reading=false;$('#sync').disabled=false;
  if($('#details').open)showLinks(games[$('#details').dataset.index]);
 }
}
$('#sync').onclick=()=>check(true);
function auto(){if(!document.hidden&&Date.now()-lastCheck>=600000)check()}
setInterval(auto,30000);document.addEventListener('visibilitychange',auto);
(async()=>{
 toggleView(view);switchTab('all');
 try{accept(await OrbitCatalog.get('./catalog.json'))}catch{}
 await check();
})();
