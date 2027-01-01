'use strict';
(()=>{
 const el=id=>document.getElementById(id);
 const path='orbit-ps5:'+location.pathname.replace(/index\.html$/,'');
 const tell=s=>{el('message').textContent=s};
 const form=el('access'),field=el('password'),submit=el('submit'),remember=el('remember');
 const controls=active=>{submit.disabled=!active;field.disabled=!active;remember.disabled=!active;submit.textContent=active?'Unlock':'Opening…'};
 const channel=typeof BroadcastChannel==='function'?new BroadcastChannel(path):null;
 let opened=false,box=null,busy=false;
 function storage(action,value){
   return new Promise((resolve,reject)=>{
     const request=indexedDB.open(path,1);
     request.onupgradeneeded=()=>request.result.createObjectStore('device');
     request.onerror=request.onblocked=()=>reject(Error('Storage unavailable'));
     request.onsuccess=()=>{
       const db=request.result;
       try{
         const tx=db.transaction('device',action==='read'?'readonly':'readwrite');
         const store=tx.objectStore('device');
         const op=action==='read'?store.get('key'):action==='save'?store.put(value,'key'):store.delete('key');
         tx.oncomplete=()=>{db.close();resolve(op.result)};
         tx.onabort=()=>{db.close();reject(Error('Storage error'))};
       }catch(e){db.close();reject(e)}
     };
   });
 }
 async function lock(){
   try{await storage('remove')}catch{
     if(remember.checked){el('lock').textContent='Retry lock';el('lock').title='Please clear site data if this continues.';return}
   }
   channel?.postMessage('lock');
   location.replace(location.pathname+'?locked=1');
 }
 if(channel)channel.onmessage=e=>{if(e.data==='lock'&&opened)location.replace(location.pathname+'?locked=1')};
 window.addEventListener('pageshow',e=>{if(e.persisted&&opened)location.reload()});
 async function fetchBox(){
   const response=await fetch('orbit.json',{cache:'no-store',credentials:'omit'});
   if(!response.ok)throw Error('Snapshot unavailable');
   return response.json();
 }
 async function mount(app,persisted){
   const styles=['style.css','sleeve.css'].map(file=>new Promise((resolve,reject)=>{
     const link=document.createElement('link');
     link.rel='stylesheet';link.href=file+'?v=5';link.onload=resolve;link.onerror=reject;document.head.append(link);
   }));
   await Promise.all(styles);
   field.value='';
   el('lockStyle').remove();
   document.title='Orbit · PS5 game library';
   document.documentElement.dataset.design='sleeve';
   document.body.innerHTML=app.html;
   const script=document.createElement('script');
   script.src=URL.createObjectURL(new Blob([app.code],{type:'text/javascript'}));
   script.onload=()=>URL.revokeObjectURL(script.src);
   script.onerror=()=>{document.body.textContent='Unable to start Orbit. Please reload.'};
   window.orbitInitial=app.catalog;
   el('lock').addEventListener('click',lock);
   opened=true;box=null;
   document.head.append(script);
   if(!persisted){
     const toast=el('toast');
     toast.hidden=false;toast.textContent='Device storage blocked. Unlocked for this visit only.';
     setTimeout(()=>toast.hidden=true,5000);
   }
 }
 async function enter(automatic){
   if(busy||opened)return;
   busy=true;
   const password=field.value;
   controls(false);tell('');
   let message='Cannot load Orbit. Check your connection and retry.';
   try{
     if(!crypto.subtle){message='Open Orbit in a secure browser with Web Crypto enabled.';return tell(message)}
     box??=await fetchBox();
     let key;
     if(automatic){
       const previous=await storage('read').catch(()=>null);
       if(!previous||previous.id!==box.info.salt){field.focus();return}
       key=previous.key;
     }else{
       message='Incorrect password. Try again.';
       key=await OrbitBox.unlock(password,box.info);
     }
     message='The library could not be opened. Reload to try again.';
     const app=await OrbitBox.open(box,key);
     let persisted=true;
     if(!automatic){
       if(remember.checked){
         try{await storage('save',{key,id:box.info.salt})}catch{persisted=false;remember.checked=false}
       }else await storage('remove').catch(()=>{});
     }
     await mount(app,persisted);
   }catch{
     if(!opened){
       if(automatic&&box){await storage('remove').catch(()=>{});tell('Enter your password to unlock this browser again.')}
       else tell(message);
       field.value='';
     }
   }finally{
     busy=false;
     if(!opened){controls(true);if(!automatic)field.focus()}
   }
 }
 el('reveal').onclick=()=>{
   const hide=field.type==='text';field.type=hide?'password':'text';
   el('reveal').textContent=hide?'Show':'Hide';
   el('reveal').setAttribute('aria-label',hide?'Show password':'Hide password');
 };
 form.onsubmit=e=>{e.preventDefault();enter(false)};
 if(location.search==='?locked=1')history.replaceState(null,'',location.pathname);
 else enter(true);
})();
