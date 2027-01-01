'use strict';
// Web Crypto only. The stored browser key is non-exportable.
const OrbitBox=(()=>{
  const un64=s=>Uint8Array.from(atob(s),v=>v.charCodeAt(0));
  const as64=b=>{
    const bytes=new Uint8Array(b);
    let str='';
    for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(str);
  };
  const bytes=s=>new TextEncoder().encode(s);
  const suite={name:'RSA-OAEP',hash:'SHA-256'};
  const aes={name:'AES-GCM',length:256};
  const random=n=>crypto.getRandomValues(new Uint8Array(n));
  async function derive(password,info){
    const base=await crypto.subtle.importKey('raw',bytes(password),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:info.rounds,salt:un64(info.salt)},base,aes,false,['wrapKey','unwrapKey']);
  }
  async function create(password){
    if(!password)throw Error('Password required');
    const pair=await crypto.subtle.generateKey({...suite,modulusLength:3072,publicExponent:new Uint8Array([1,0,1])},true,['wrapKey','unwrapKey']);
    const info={version:1,rounds:1200000,salt:as64(random(24)),iv:as64(random(12)),public:as64(await crypto.subtle.exportKey('spki',pair.publicKey))};
    const key=await derive(password,info);
    info.locked=as64(await crypto.subtle.wrapKey('pkcs8',pair.privateKey,key,{...aes,iv:un64(info.iv)}));
    return info;
  }
  async function unlock(password,info){
    const key=await derive(password,info);
    return crypto.subtle.unwrapKey('pkcs8',un64(info.locked),key,{...aes,iv:un64(info.iv)},suite,false,['unwrapKey']);
  }
  async function seal(content,info){
    const pub=await crypto.subtle.importKey('spki',un64(info.public),suite,false,['wrapKey']);
    const key=await crypto.subtle.generateKey(aes,true,['encrypt']);
    const iv=random(12);
    const wrapped=await crypto.subtle.wrapKey('raw',key,pub,suite);
    const payload=await crypto.subtle.encrypt({...aes,iv},key,bytes(JSON.stringify(content)));
    return {info,iv:as64(iv),wrapped:as64(wrapped),payload:as64(payload)};
  }
  async function open(box,privateKey){
    const key=await crypto.subtle.unwrapKey('raw',un64(box.wrapped),privateKey,suite,aes,false,['decrypt']);
    const buf=await crypto.subtle.decrypt({...aes,iv:un64(box.iv)},key,un64(box.payload));
    return JSON.parse(new TextDecoder().decode(buf));
  }
  return {create,unlock,seal,open};
})();
if(typeof module!=='undefined')module.exports=OrbitBox;
