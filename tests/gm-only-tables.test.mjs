import test from "node:test";
import assert from "node:assert/strict";

const hooks = new Map();
globalThis.Hooks = {
  once(name, fn) { hooks.set(name, fn); },
  on(name, fn) { hooks.set(name, fn); }
};
const { protectDraw, savePrivacy, renderPrivacy } = await import("../scripts/tools/gm-only-tables.mjs");
const scope = "gm-only-tables";
const table = { flags: { [scope]: { gmOnly: true } }, documentName: "RollTable", isOwner: true };
globalThis.game = {
  modules: new Map(), user: {isGM:false}, tables: new Map([["t", table]]),
  users: [{id:"p"}, {id:"a",isGM:true}, {id:"b",isGM:true}],
  i18n: {localize: key => key}
};
const data = {flags:{core:{RollTable:"t"}}};

test("standalone module takes precedence, otherwise both sheets and chat are registered", () => {
  game.modules.set(scope,{active:true});
  hooks.get("init")();
  assert.equal(hooks.size,1);
  game.modules.get(scope).active = false;
  hooks.get("init")();
  assert.equal(hooks.get("renderRollTableSheet"),renderPrivacy);
  assert.equal(hooks.get("renderRollTableSheet5e"),renderPrivacy);
  assert.equal(hooks.get("preCreateChatMessage"),protectDraw);
});

test("legacy flag protects player and GM draws, replacing any previous recipients", () => {
  for (const isGM of [true,false]) {
    game.user.isGM = isGM;
    for (const source of [data,{flags:{"core.RollTable":"t"}}]) {
      const options = {chatBubble:true};
      const message = { whisper:["p"], blind:false, updateSource(change){Object.assign(this,change);} };
      protectDraw(message,source,options);
      assert.deepEqual(message.whisper,["a","b"]);
      assert.equal(message.blind,true);
      assert.equal(options.chatBubble,false);
    }
  }
});

test("ordinary tables and unrelated chat retain native visibility", () => {
  game.tables.set("ordinary",{flags:{}});
  game.tables.set("off",{flags:{[scope]:{gmOnly:false}}});
  for (const id of ["ordinary","off",undefined]) {
    let changes = 0;
    protectDraw({updateSource(){changes++;}}, {flags:{core:{RollTable:id}}});
    assert.equal(changes,0);
  }
});

test("no GM or failed update cancels creation", t => {
  t.mock.method(console,"error",()=>{});
  globalThis.ui = {notifications:{error(){}}};
  const users = game.users;
  try {
    game.users = [];
    assert.equal(protectDraw({updateSource(){}},data),false);
    game.users = users;
    assert.equal(protectDraw({updateSource(){throw Error();}},data),false);
  } finally { game.users = users; }
});

test("toggle writes only the historical boolean, including false", async () => {
  const copy = {flags:{[scope]:{gmOnly:true}}, async update(change,opts) {
    assert.deepEqual(Object.keys(change),["flags.gm-only-tables.gmOnly"]);
    assert.equal(opts.render,false);
    this.flags[scope].gmOnly = Object.values(change)[0];
  }};
  for (const value of [false,true]) {
    await savePrivacy(copy,value);
    assert.equal(copy.flags[scope].gmOnly,value);
  }
  await assert.rejects(savePrivacy({update:async()=>{}},true));
});

test("only GM gets one prechecked control across both sheet hooks", () => {
  const groups = [];
  const anchor = {after:group=>groups.push(group)};
  const root = {
    ownerDocument:{createElement:()=>({dataset:{},addEventListener(){},append(...children){this.children=children;}})},
    querySelector(selector){
      if (selector.includes("evil-table-privacy")) return groups[0];
      if (selector.includes("displayRoll")) return {closest:()=>anchor};
    }
  };
  const app = {document:table,id:"sheet",isEditable:true};
  game.user.isGM = false;
  renderPrivacy(app,root);
  assert.equal(groups.length,0);
  game.user.isGM = true;
  renderPrivacy(app,root);
  renderPrivacy(app,root);
  assert.equal(groups.length,1);
  assert.equal(groups[0].children[1].checked,true);
  assert.equal(groups[0].children[1].disabled,false);
});
