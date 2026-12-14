import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { presetFromAmbientLight } from "../scripts/lighting-toolkit/presets.mjs";
import {
  activatePresetForDrawing, bindToolkitAmbientLightToViewedLevel as bind, placePresetAtCoordinates
} from "../scripts/lighting-toolkit/export-import.mjs";

const preset = JSON.parse(readFileSync(new URL("../presets/lights/campfire-draft.json", import.meta.url)));
preset.ambientLight.levels = ["old"];
globalThis.foundry = {
  utils: {deepClone: structuredClone},
  applications: {sheets: {palette: {AmbientLightPalette: {SETTING_KEY: "light"}}}}
};
globalThis.ui = {};
let palette;
globalThis.game = {user:{isGM:true},settings:{set:async (_,key,data) => {palette=data;}}};
const levels = new Map([["upper",{id:"upper", clampElevation:e => Math.max(20,e)}]]);
const scene = {levels, createEmbeddedDocuments:async (_, [light]) => light};
globalThis.canvas = {scene};
const flags = {"evil-light-toolkit": {presetId:"campfire-draft"}};

test("palette binds at creation, even when the user changes floor after selecting a preset", async () => {
  game.user.viewedLevel = "ground";
  await activatePresetForDrawing(preset);
  assert.equal(palette.levels, undefined);
  game.user.viewedLevel = "upper";
  let update;
  bind({...palette, parent:scene, levels:new Set(), elevation:0, updateSource:v=>{update=v;}});
  assert.deepEqual(update,{levels:["upper"],elevation:20});
});

test("drop and export remove stale levels without changing the preset", async () => {
  const light = await placePresetAtCoordinates(preset,{x:10,y:15});
  assert.equal(light.levels,undefined);
  assert.equal(light.flags["evil-light-toolkit"].presetId,preset.id);
  assert.equal(presetFromAmbientLight(preset.ambientLight).ambientLight.levels,undefined);
  assert.deepEqual(preset.ambientLight.levels,["old"]);
});

test("native lights, assigned levels and other scenes remain untouched", () => {
  game.user.viewedLevel = "upper";
  for (const extra of [{flags:{}},{levels:["old"]},{levels:new Set(["old"])},{parent:{levels}}]) {
    bind({flags,parent:scene,updateSource:assert.fail,...extra});
  }
});

test("use the viewed level fallback only when available", () => {
  game.user.viewedLevel = null;
  bind({flags,parent:scene,updateSource:assert.fail});
  levels.find = fn => [{id:"ground",isView:true}].find(fn);
  let change;
  bind({flags,parent:scene,updateSource:v=>{change=v;}});
  assert.deepEqual(change,{levels:["ground"]});
});
