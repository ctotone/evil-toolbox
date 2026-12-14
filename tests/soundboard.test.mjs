import test from "node:test";
import assert from "node:assert/strict";
import {boardContext, receiveFX, registerBoard, triggerFX, playlistContext, controlPlaylist} from "../scripts/sidebar/soundboard.mjs";

function setup() {
  const calls = [], sounds = [];
  const flags = {soundboardFavorites:["p/s"]};
  const user = {id:"gm",isGM:true,active:true,getFlag:(_,key)=>flags[key],setFlag:async (_,key,list)=>{flags[key]=list;}};
  globalThis.CONST={PLAYLIST_MODES:{DISABLED:-1,SEQUENTIAL:0,SHUFFLE:1,SIMULTANEOUS:2}};
  const playlist = {name:"FX",sounds:new Map()};
  playlist.sounds.set("s",{name:"Orage",path:"fx.ogg",volume:0.4,parent:playlist});
  const users = [user,...["player","OBS","offline"].map(id=>({
    id,active:id!=="offline",query:async (_,data)=>{calls.push([id,data.action]);return true;}
  }))];
  globalThis.game = {user,users,playlists:new Map([["p",playlist]]),i18n:{localize:k=>k},
    audio:{interface:{},create(options){
      const sound=Object.assign(new EventTarget(),{options,loaded:true,load:async()=>{},
        play:async data=>{sound.data=data;},stop:async()=>{sound.stopped=true;}});
      sounds.push(sound);
      return sound;
    }}};
  return {user,calls,sounds,playlist};
}

test("native star toggles the user favorite and resolves the live track name",async()=>{
  const {playlist}=setup();
  const hooks={};
  globalThis.CONFIG={queries:{}};
  globalThis.Hooks={on:(name,fn)=>{hooks[name]=fn;}};
  registerBoard(()=>{});
  const button={dataset:{},isConnected:true,classList:{toggle(){}},setAttribute(){},
    addEventListener:(name,fn)=>{button[name]=fn;}};
  const row={dataset:{playlistId:"p",soundId:"s"},querySelector:()=>({replaceWith(){}})};
  hooks.renderPlaylistDirectory({}, {querySelectorAll:()=>[row],ownerDocument:{createElement:()=>button}});
  const click=async()=>{button.click({preventDefault(){},stopPropagation(){}});await new Promise(setImmediate);};
  await click();
  assert.deepEqual(boardContext(),[]);
  await click();
  playlist.sounds.get("s").name="Vent";
  assert.equal(boardContext()[0].name,"Vent");
  playlist.sounds.clear();
  assert.deepEqual(boardContext(),[]);
  button.isConnected=false;
});

test("preview stays local and uses an independent one-shot sound",async()=>{
  const {calls,sounds}=setup();
  await triggerFX("preview","p/s");
  assert.deepEqual(calls,[]);
  assert.deepEqual(sounds[0].options,{src:"fx.ogg",context:game.audio.interface,singleton:false});
  assert.deepEqual(sounds[0].data,{volume:0.4,loop:false});
  sounds[0].dispatchEvent(new Event("end"));
});

test("play and stop reach active player and OBS only once, without touching playlist playback",async()=>{
  const {calls,sounds,playlist}=setup();
  playlist.playing=true;
  await triggerFX("play","p/s");
  await triggerFX("stop");
  assert.deepEqual(calls,[["player","play"],["OBS","play"],["player","stop"],["OBS","stop"]]);
  assert.equal(sounds[0].stopped,true);
  assert.equal(playlist.playing,true);
});

test("players cannot send commands, see favorites or impersonate the GM in query data",async()=>{
  const {user,sounds,calls}=setup();
  user.isGM=false;
  await triggerFX("play","p/s");
  assert.equal(await receiveFX({action:"play",src:"x",isGM:true},{user}),false);
  assert.deepEqual([boardContext(),sounds,calls],[[],[],[]]);
});

test("second clicks independently stop preview and broadcast while other favorites continue",async()=>{
  const {user,playlist,sounds,calls}=setup();
  playlist.sounds.set("b",playlist.sounds.get("s"));
  await user.setFlag(null,"soundboardFavorites",["p/s","p/b"]);
  await triggerFX("play","p/s");
  await triggerFX("play","p/b");
  await triggerFX("preview","p/s");
  await triggerFX("preview","p/s");
  assert.deepEqual(sounds.map(s=>!!s.stopped),[false,false,true]);
  assert.equal(calls.length,4);
  await triggerFX("play","p/s");
  assert.deepEqual(sounds.map(s=>!!s.stopped),[true,false,true]);
  assert.deepEqual(calls.slice(4),[["player","stopOne"],["OBS","stopOne"]]);
  sounds[1].dispatchEvent(new Event("end"));
});

test("quick preview toggle cancels loading and a late end cannot clear a replay",async()=>{
  const {sounds,calls}=setup();
  const click=()=>triggerFX("preview","p/s");
  await Promise.all([click(),click(),click()]);
  assert.equal(sounds[0].data,undefined);
  sounds[0].dispatchEvent(new Event("end"));
  await click();
  assert.equal(sounds[1].stopped,true);
  await click();
  sounds[2].dispatchEvent(new Event("end"));
  await click();
  assert.equal(sounds.length,4);
  await click();
  assert.deepEqual(calls,[]);
});

test("playlist star is unique and independent of sound favorites",async()=>{
  const {playlist}=setup();
  playlist.id="p";
  const hooks={};
  globalThis.CONFIG={queries:{}};
  globalThis.Hooks={on:(name,fn)=>{hooks[name]=fn;}};
  registerBoard(()=>{});
  const buttons=[];
  const controls={querySelector:()=>buttons[0],closest:()=>({dataset:{entryId:"p"}}),prepend:b=>buttons.push(b)};
  const root={querySelectorAll:s=>s.includes("playlist-controls")?[controls]:[],
    ownerDocument:{createElement:()=>({dataset:{},isConnected:true,classList:{toggle(){}},setAttribute(){},
      addEventListener(event,fn){this[event]=fn;}})}};
  hooks.renderPlaylistDirectory({},root);
  hooks.renderPlaylistDirectory({},root);
  assert.equal(buttons.length,1);
  for (const count of [1,0]) {
    buttons[0].click({preventDefault(){},stopPropagation(){}});
    await new Promise(setImmediate);
    assert.equal(playlistContext().length,count);
    assert.equal(boardContext().length,1);
  }
  buttons[0].isConnected=false;
});

test("playlist shortcuts use only native methods and respect mode, ownership and GM role",async()=>{
  const {user,playlist,sounds,calls}=setup();
  await user.setFlag(null,"playlistFavorites",["p","missing"]);
  const events=[];
  Object.assign(playlist,{id:"p",isOwner:true,mode:0,playing:false,
    playAll(){events.push("play");this.playing=true;},
    stopAll(){events.push("stop");this.playing=false;},
    playNext(id,options){events.push([id,options]);}});
  const run=action=>controlPlaylist(action,"p");
  await run("next");
  await run("toggle");
  assert.equal(playlistContext()[0].canSkip,true);
  await run("next");
  playlist.mode=1;
  await run("next");
  playlist.mode=2;
  assert.equal(playlistContext()[0].skip,false);
  await run("next");
  await run("toggle");
  playlist.mode=-1;
  await run("toggle");
  playlist.mode=0;
  playlist.isOwner=false;
  await run("toggle");
  playlist.isOwner=true;
  user.isGM=false;
  await run("toggle");
  assert.deepEqual(playlistContext(),[]);
  assert.deepEqual(events,["play",[null,{direction:1}],[null,{direction:1}],"stop"]);
  assert.deepEqual([sounds,calls],[[],[]]);
});

test("stop during loading prevents delayed playback",async()=>{
  const {user,sounds}=setup();
  const pending=receiveFX({action:"play",src:"fx.ogg"},{user});
  await receiveFX({action:"stop"},{user});
  await pending;
  assert.equal(sounds[0].data,undefined);
});
