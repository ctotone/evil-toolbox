import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { macroApi, registerMacroApi } from "../scripts/macros/main.mjs";
import { planMacroPack, readMacroSources, syncMacroPack } from "../scripts/macros/sync-pack.mjs";
const read = async file => JSON.parse(await readFile(new URL(`../sources/macros/${file}`, import.meta.url), "utf8"));
const records = await readMacroSources(read);
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const oldGlobals = {};
function globals(values) {
  for (const [k,v] of Object.entries(values)) {
    if (!(k in oldGlobals)) oldGlobals[k] = Object.getOwnPropertyDescriptor(globalThis,k);
    Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true});
  }
}
afterEach(() => { for (const k of Object.keys(oldGlobals)) { const d=oldGlobals[k]; if(d) Object.defineProperty(globalThis,k,d); else delete globalThis[k]; delete oldGlobals[k]; } });

test("13 sources, 13 public functions, stable identifiers and valid wrapper syntax", async () => {
  const index=await read("index.json");
  assert.equal(records.length,13); assert.equal(Object.keys(macroApi).length,13);
  assert.equal(new Set(records.map(r=>r._id)).size,13);
  for(const entry of index) {
    assert.equal(typeof macroApi[entry.api],"function");
    const row=records.find(r=>r._id===entry.id);
    assert.ok(row.command.includes(`api.${entry.api}(`));
    assert.doesNotThrow(()=>new AsyncFunction("token",row.command));
    assert.ok(row.command.length<400);
    assert.equal(row.ownership.default,["setVolumes","openCharacterSheet"].includes(entry.api)?2:0);
  }
});
test("API registration preserves unrelated API entries",()=>{
  const mod={api:{existing:()=>1}};
  registerMacroApi({modules:new Map([["evil-toolbox",mod]])});
  assert.equal(mod.api.existing(),1); assert.equal(mod.api.openGMConsole,macroApi.openGMConsole);
});
test("wrapper delegates to API and handles missing API",async()=>{
  const record=records.find(r=>r.name==="PROD - Lumière"); const errors=[];const token={id:"sample"};let seen;
  globals({game:{modules:new Map([["evil-toolbox",{api:{openLightPicker:ctx=>{seen=ctx.token;return 5;}}}]])},ui:{notifications:{error:m=>errors.push(m)}}});
  const run=new AsyncFunction("token",record.command);assert.equal(await run(token),5);assert.equal(seen,token);
  game.modules.clear();await run(token);assert.equal(errors.length,1);
});
test("GM guard prevents all privileged macro actions for normal players",async()=>{
  globals({game:{user:{isGM:false}},ui:{notifications:{warn:()=>{},error:()=>{}}}});
  for(const [key,fn] of Object.entries(macroApi)) if(!["setVolumes","openCharacterSheet"].includes(key)) await fn();
});
test("stop music stops playing playlists only",async()=>{
  let playing=0,stopped=0;globals({game:{user:{isGM:true},playlists:[{playing:true,stopAll:async()=>playing++},{playing:false,stopAll:async()=>stopped++}]},ui:{notifications:{info:()=>{}}}});
  await macroApi.stopMusic();assert.equal(playing,1);assert.equal(stopped,0);
});
test("reset fog uses current scene, no reset when canvas unready",async()=>{
  let n=0;globals({game:{user:{isGM:true}},canvas:{ready:false,scene:{name:"A"},fog:{reset:async()=>n++}},ui:{notifications:{warn:()=>{},info:()=>{}}}});
  await macroApi.resetFog();assert.equal(n,0);canvas.ready=true;await macroApi.resetFog();assert.equal(n,1);
});
test("volume preset accessible to player and uses native conversion for all three slider values",async()=>{
  const calls=[], inputs=[];
  // Double de test : vérifier la délégation à AudioHelper, sans supposer son implémentation.
  const converted=new Map([[.15,.058],[.6,.465]]);
  globals({foundry:{audio:{AudioHelper:{inputToVolume:input=>{inputs.push(input);return converted.get(input);}}}},game:{user:{isGM:false},settings:{set:async(...a)=>calls.push(a)}},ui:{notifications:{info:()=>{}}}});
  await macroApi.setVolumes();
  assert.deepEqual(inputs,[.15,.6,.6]);
  assert.deepEqual(calls,[["core","globalPlaylistVolume",converted.get(.15)],["core","globalAmbientVolume",converted.get(.6)],["core","globalInterfaceVolume",converted.get(.6)]]);
});
test("character sheet follows assigned character (including string id)",async()=>{
  let n=0;const actor={sheet:{render:()=>n++}};globals({game:{user:{character:actor},actors:new Map([["abc",actor]])}});
  await macroApi.openCharacterSheet();game.user.character="abc";await macroApi.openCharacterSheet();assert.equal(n,2);
});
test("existing private message and visual services remain callable",async()=>{
  const calls=[];globals({game:{user:{isGM:true},evilbramToolbox:{privateMessages:{open:async()=>calls.push("mp")},visuals:{open:async()=>calls.push("visuals")}}}});
  await macroApi.openPrivateMessages();await macroApi.openVisuals();assert.deepEqual(calls,["mp","visuals"]);
});
test("console keeps existing styling, uses direct API and updated cards",async()=>{
  const s=await readFile(new URL("../scripts/macros/console-mj.mjs",import.meta.url),"utf8");
  assert.doesNotMatch(s,/key: "(?:visuals|private-messages)"/);assert.match(s,/apiAction: "pullPlayers"/);
  assert.match(s,/toolboxApi: "lighting"/);assert.match(s,/resolveMacro\(eventData\)/);
  for (const key of ["openLightPicker","stopMusic","resetFog","playLightning","openWeather","playTickTock","closeSharedMedia"]) assert.ok(s.includes(`apiAction: "${key}"`));
});
test("pack plan keeps existing metadata and unknown records; Amener ici added with fixed ID",()=>{
  const existing=records.filter(r=>! ["Amener ici","PROD - Fermer visuels"].includes(r.name)).map(r=>({...r,id:r._id,command:"old",folder:"unchanged"}));existing.push({id:"other",name:"Other",command:"old"});
  const plan=planMacroPack(records,existing);assert.equal(plan.update.length,11);assert.equal(plan.create.length,2);assert.equal(plan.create[0]._id,"gsgYvGSxjg3eM8Da");assert.equal(plan.create[1]._id,"SmCloseMedia7xQ2");assert.ok(plan.update.every(r=>Object.keys(r).length===2));
  assert.ok(!plan.update.some(r=>r._id==="other"));
});
test("pack conflict aborts before any write",()=>{
  assert.throws(()=>planMacroPack(records,[{id:"another",name:"Amener ici"}]),/Conflit/);
  assert.throws(()=>planMacroPack(records,[{id:records[0]._id,name:"Renamed"}]),/Conflit/);
});
function fakePack({fail=false}={}) {
  const docs=records.filter(r=>! ["Amener ici","PROD - Fermer visuels"].includes(r.name)).map(r=>({...r,id:r._id,command:"old"}));const calls=[];
  const pack={locked:true,documentName:"Macro",getDocuments:async()=>docs,configure:async({locked})=>{calls.push(["lock",locked]);pack.locked=locked;},documentClass:{updateDocuments:async(rows,opts)=>{calls.push(["update",rows,opts]);if(fail)throw Error("write error");for(const row of rows)Object.assign(docs.find(d=>d.id===row._id),row);},createDocuments:async(rows,opts)=>{calls.push(["create",rows,opts]);docs.push(...rows.map(r=>({...r,id:r._id})));}}};
  return {pack,calls,context:{user:{isGM:true},packs:new Map([["evil-toolbox.macros",pack]])}};
}
test("pack sync preview is read only, actual operation locks again and is idempotent",async()=>{
  const {pack,calls,context}=fakePack();const preview=await syncMacroPack({context,read});assert.deepEqual(preview,{updates:11,creations:2,unchanged:0,applied:false});assert.equal(calls.length,0);
  const report=await syncMacroPack({context,read,apply:true});assert.equal(report.applied,true);assert.equal(calls[2][2].keepId,true);assert.equal(pack.locked,true);
  const after=await syncMacroPack({context,read,apply:true});assert.equal(after.unchanged,13);assert.equal(calls.length,4);
});
test("pack sync restores lock after failure; normal player cannot apply",async()=>{
  const {pack,calls,context}=fakePack({fail:true});await assert.rejects(syncMacroPack({context,read,apply:true}),/write error/);assert.equal(pack.locked,true);assert.deepEqual(calls.at(-1),["lock",true]);
  context.user.isGM=false;await assert.rejects(syncMacroPack({context,read,apply:true}),/Réservé/);
});

test("adding Fermer visuels to an already synchronized pack creates just the thirteenth macro",()=>{
  const existing=records.filter(r=>r._id!=="SmCloseMedia7xQ2").map(r=>({...r,id:r._id}));
  const plan=planMacroPack(records,existing);
  assert.equal(plan.update.length,0); assert.equal(plan.unchanged.length,12);
  assert.equal(plan.create.length,1); assert.equal(plan.create[0].name,"PROD - Fermer visuels");
});
