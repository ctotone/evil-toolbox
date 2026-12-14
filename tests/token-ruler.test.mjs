import test from "node:test";
import assert from "node:assert/strict";
import {installTokenRuler, registerTokenRuler} from "../scripts/tools/token-ruler.mjs";

class Native {
  constructor(token) { this.token = token; }
  get isVisible() { return this.token.allowed; }
  refresh(data) { return data; }
}

function setup(external=false) {
  const token = {allowed:true, document:{isOwner:false}, animationContexts:new Set(), movementAnimationName:"move"};
  const user = {id:"a", name:"Alice", isGM:false};
  const manual = class {};
  globalThis.CONFIG = {Token:{rulerClass:Native}, Canvas:{rulerClass:manual}};
  let setting;
  globalThis.game = {user, modules:new Map([["ghorin-no-token-dragruler",{active:external}]]),
    settings:{register:(_,key,config)=>{setting=config;}, get:()=>game.mode}};
  registerTokenRuler();
  game.mode = setting.default;
  installTokenRuler();
  return {token,user,manual,setting,ruler:new CONFIG.Token.rulerClass(token)};
}

test("only the moving player and GMs see a plan, including on a shared actor",()=>{
  const {token,user,ruler}=setup();
  token.document.isOwner=true;
  token.showRuler=true;
  token._plannedMovement={b:{}};
  assert.equal(ruler.isVisible,false);
  user.isGM=true;
  assert.equal(ruler.isVisible,true);
  user.isGM=false;
  token._plannedMovement.a={};
  assert.equal(ruler.isVisible,true);
  const data={plannedMovement:token._plannedMovement,passedWaypoints:[],pendingWaypoints:[]};
  assert.deepEqual(Object.keys(ruler.refresh(data).plannedMovement),["a"]);
  assert.deepEqual(Object.keys(data.plannedMovement),["b","a"]);
  token.allowed=false;
  assert.equal(ruler.isVisible,false);
});

test("GM moving a player's token stays hidden through animation, then owner history returns",()=>{
  const {token,ruler}=setup();
  token.document.isOwner=true;
  token.document.movement={state:"pending",showRuler:true,user:{id:"gm"}};
  assert.equal(ruler.isVisible,false);
  token.document.movement.user.id="a";
  assert.equal(ruler.isVisible,true);
  token.document.movement.user.id="gm";
  token.document.movement.state="completed";
  token.animationContexts.add("move");
  assert.equal(ruler.isVisible,false);
  token.animationContexts.clear();
  assert.equal(ruler.isVisible,true);
});

test("hover history is limited to owners and GMs, excluding OBS even with owner rights",()=>{
  const {token,user,ruler}=setup();
  const data={passedWaypoints:[1],pendingWaypoints:[],plannedMovement:{}};
  assert.equal(ruler.isVisible,false);
  assert.deepEqual(ruler.refresh(data).passedWaypoints,[]);
  token.document.isOwner=true;
  assert.equal(ruler.isVisible,true);
  user.name="OBS";
  assert.equal(ruler.isVisible,false);
  user.isGM=true;
  assert.equal(ruler.isVisible,true);
  assert.equal(ruler.refresh(data),data);
});

test("off includes GMs, native respects visibility, manual ruler stays intact",()=>{
  const {user,token,manual,ruler,setting}=setup();
  user.isGM=true;
  game.mode="off";
  assert.equal(ruler.isVisible,false);
  game.mode="native";
  user.isGM=false;
  assert.equal(ruler.isVisible,true);
  token.allowed=false;
  assert.equal(ruler.isVisible,false);
  let flags;
  globalThis.canvas={ready:true,tokens:{setAllRenderFlags:value=>{flags=value;}}};
  setting.onChange();
  assert.deepEqual(flags,{refreshState:true,refreshRuler:true});
  assert.equal(CONFIG.Canvas.rulerClass,manual);
});

test("standalone module takes precedence and an absent token ruler stays absent",()=>{
  const {setting}=setup(true);
  assert.equal(setting.config,false);
  assert.equal(CONFIG.Token.rulerClass,Native);
  game.modules.clear();
  CONFIG.Token.rulerClass=null;
  installTokenRuler();
  assert.equal(CONFIG.Token.rulerClass,null);
});
