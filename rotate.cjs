// Run locally with a password read from a hidden terminal prompt over stdin only.
const fs=require('node:fs');
const box=require('./gate/box.js');
(async()=>{
 if(process.env.CI||process.stdin.isTTY)throw Error('Pipe a password from a local hidden prompt');
 const pass=fs.readFileSync(0,'utf8').replace(/\r?\n$/,'');
 const envelope=await box.create(pass);
 const key=await box.unlock(pass,envelope);
 const proof=await box.open(await box.seal({ok:true},envelope),key);
 if(!proof.ok||key.extractable)throw Error('Key check failed');
 fs.writeFileSync('gate/envelope.json',JSON.stringify(envelope)+'\n');
 console.log('Envelope created. Round-trip check passed.');
})().catch(()=>{console.error('Key setup failed');process.exitCode=1});
