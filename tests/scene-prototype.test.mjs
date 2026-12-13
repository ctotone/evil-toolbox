import test from "node:test";
import assert from "node:assert/strict";
import { applySceneDefaults, sceneProfile, registerSceneDefaults } from "../scripts/options/scene-prototype.mjs";

test("scene settings use a temporary document and apply saved values to future scenes", async () => {
  let menu, profile;
  globalThis.game = {
    user: {isGM: true},
    i18n: {localize: key => key},
    settings: {
      register(ns, key, config) { profile = config.default; },
      registerMenu(ns, key, config) { menu = config; },
      get: () => profile,
      set: async (ns, key, value) => { profile = value; }
    }
  };
  globalThis.Hooks = { on() {} };
  globalThis.ui = { notifications: { info() {} } };
  globalThis.Scene = class {
    static metadata = {defaultLevelId: "defaultLevel0000"};
    constructor(data) { this.data = data; }
    updateSource(data) { Object.assign(this.data, data); }
    toObject() { return this.data; }
  };
  globalThis.foundry = {applications: {sheets: {SceneConfig: class {
    constructor({document}) { this.document = document; }
  }}}};
  registerSceneDefaults();
  assert.equal(menu.restricted, true);
  assert.equal(profile.padding, 0);
  assert.equal(profile.transition.type, "wind");
  assert.equal(profile.tokenVision, true);
  const sheet = new menu.type();
  await sheet._processSubmitData(null, null, {padding: 0.1, name: "ignore", playlist: "ignore"});
  assert.equal(new menu.type().document.data.padding, 0.1);
  assert.equal(profile.name, undefined);
  assert.equal(profile.playlist, undefined);
  const scene = new Scene({});
  scene.firstLevel = new Scene({});
  applySceneDefaults(scene, {width: 2000, navigation: true}, {});
  assert.equal(scene.data.width, undefined);
  assert.equal(scene.data.navigation, undefined);
  assert.equal(scene.data.padding, 0.1);
  assert.equal(scene.firstLevel.data.background.color, "#000000");
});

test("imports, copies, compendiums and players are skipped", () => {
  const scene = {updateSource: assert.fail};
  const gm = {user: {isGM: true}};
  for (const key of ["exportSource", "duplicateSource", "compendiumSource"]) {
    applySceneDefaults(scene, {_stats: {[key]: "source"}}, {}, gm);
  }
  applySceneDefaults(scene, {}, {pack: "pack"}, gm);
  applySceneDefaults(scene, {}, {}, {user: {isGM: false}});
  assert.equal(sceneProfile({flags: {private: true}}).flags, undefined);
});
