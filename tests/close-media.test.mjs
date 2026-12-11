import {test, afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {closeSharedMedia} from '../scripts/macros/close-media.mjs';
const key = 'share-media.closeFullscreen';
const saved = new Map();
function setGlobal(k,v) { if(!saved.has(k)) saved.set(k,Object.getOwnPropertyDescriptor(globalThis,k)); Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true}); }
afterEach(()=>{ for(const [k,d] of saved) {if(d) Object.defineProperty(globalThis,k,d); else delete globalThis[k];} saved.clear(); });
const warnings=[];
function fixture({isGM=true,active=true,handler=true,fail=false}={}) {
  warnings.length=0;
  const calls=[];
  const users=['gm','player','OBS','offline'].map(id=>({id,active:id!=='offline',query:async q=>{calls.push([id,q]); if(fail&&id==='player')throw Error('Disconnected');}}));
  setGlobal('game',{user:{isGM},users,modules:new Map([['share-media',{active}]])});
  setGlobal('CONFIG',{queries:handler?{[key]:()=>{}}:{}});
  setGlobal('ui',{notifications:{warn:message=>warnings.push(message)}});
  return calls;
}
test('native query goes to all active users including local GM and OBS, not offline users',async()=>{
  const calls=fixture();assert.deepEqual(await closeSharedMedia(),{requested:3,failed:0});assert.deepEqual(calls,['gm','player','OBS'].map(id=>[id,key]));
});
test('player and inactive module produce no queries',async()=>{
  assert.equal(await closeSharedMediaWith({isGM:false}),0);assert.deepEqual(warnings,[]);
  assert.equal(await closeSharedMediaWith({active:false}),0);assert.deepEqual(warnings,["Share Media n'est pas actif."]);
});
async function closeSharedMediaWith(opts){const calls=fixture(opts);await closeSharedMedia();return calls.length;}
test('missing registered query does not invoke users',async()=>{
  assert.equal(await closeSharedMediaWith({handler:false}),0);
});
test('a rejected query does not prevent other clients from receiving the request',async()=>{
  const calls=fixture({fail:true});assert.deepEqual(await closeSharedMedia(),{requested:3,failed:1});assert.equal(calls.length,3);
});
