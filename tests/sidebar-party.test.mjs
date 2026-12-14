import test from "node:test";
import assert from "node:assert/strict";
import { PARTY_ACTIONS, partyContext, executePartyAction } from "../scripts/sidebar/party.mjs";
import { macroApi } from "../scripts/macros/main.mjs";
import { readFileSync } from "node:fs";

const ids = ["pullPlayers", "stopMusic", "resetFog", "playLightning", "playTickTock", "closeSharedMedia"];
function fixture() {
  const calls = [];
  const api = Object.fromEntries(ids.map(id => [id, async () => { calls.push(id); return id; }]));
  const game = {user:{isGM:true}, modules:new Map([["evil-toolbox", {api}], ["share-media", {active:true}]])};
  return {game, api, calls};
}
test("party controls use six public macro functions in requested order", async () => {
  const {game, calls} = fixture();
  assert.deepEqual(PARTY_ACTIONS.map(a => a.id), ids);
  assert.deepEqual(partyContext(game).map(a => a.disabled), ids.map(() => false));
  for (const id of ids) {
    assert.equal(typeof macroApi[id], "function");
    assert.equal(await executePartyAction(id, game), id);
  }
  assert.deepEqual(calls, ids);
});
test("party actions are unavailable for players and unknown API methods", async () => {
  const {game, api, calls} = fixture();
  api.openGMConsole = () => calls.push("wrong");
  await executePartyAction("openGMConsole", game);
  await executePartyAction("constructor", game);
  game.user.isGM = false;
  assert.deepEqual(partyContext(game), []);
  await executePartyAction("resetFog", game);
  assert.deepEqual(calls, []);
});
test("missing API disables corresponding control without affecting other actions", async () => {
  const {game, api, calls} = fixture();
  delete api.playTickTock;
  assert.deepEqual(partyContext(game).filter(a => a.disabled).map(a => a.id), ["playTickTock"]);
  await executePartyAction("playTickTock", game);
  await executePartyAction("stopMusic", game);
  assert.deepEqual(calls, ["stopMusic"]);
});
test("same action cannot run twice concurrently, independent buttons still work", async () => {
  const {game, api, calls} = fixture();
  let finish;
  api.pullPlayers = () => { calls.push("pullPlayers"); return new Promise(resolve => {finish = resolve;}); };
  const first = executePartyAction("pullPlayers", game);
  assert.equal(partyContext(game)[0].disabled, true);
  await executePartyAction("pullPlayers", game);
  await executePartyAction("stopMusic", game);
  assert.deepEqual(calls, ["pullPlayers", "stopMusic"]);
  finish(); await first;
  assert.equal(partyContext(game)[0].disabled, false);
});
test("error releases pending action for another attempt", async () => {
  const {game, api} = fixture();
  api.resetFog = async () => { throw new Error("test"); };
  await assert.rejects(executePartyAction("resetFog", game), /test/);
  assert.equal(partyContext(game).find(a => a.id === "resetFog").disabled, false);
});
test("template, localization and styles include compact three-column party block", () => {
  const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
  const template = read("../templates/sidebar/toolbox.hbs");
  assert.ok(template.indexOf("evil-toolbox-director-block") < template.indexOf("evil-toolbox-party-block"));
  assert.deepEqual([...template.matchAll(/<details [^>]*data-section="(\w+)"/g)].map(m=>m[1]), ["obs","party","lists","fx"]);
  assert.equal(template.match(/<summary>/g).length,4);
  assert.match(template, /data-party-action="{{id}}"/);
  assert.match(template, /<\/button>\s*<span class="evil-toolbox-party-label"/);
  const css = read("../styles/tools/sidebar.css");
  assert.match(css, /evil-toolbox-party-grid[^}]*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/);
  assert.match(css, /evil-toolbox-party-button[^}]*aspect-ratio: 1 \/ 1/);
  for (const lang of ["fr", "en"]) {
    const translations = JSON.parse(read(`../lang/${lang}.json`));
    for (const a of PARTY_ACTIONS) assert.ok(translations[a.label]);
    assert.ok(translations["EVIL_TOOLBOX.Party.Title"]);
  }
});

test("party button artwork matches the exact macro sources", () => {
  const files = ["pull-players", "stop-music", "reset-fog", "lightning", "tick-tock", "close-media"];
  const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
  assert.deepEqual(PARTY_ACTIONS.map(a => a.img), files.map(f => JSON.parse(read(`../sources/macros/${f}.json`)).img));
  assert.match(read("../templates/sidebar/toolbox.hbs"), /<img src="{{img}}" alt="" aria-hidden="true">/);
});

 test("Share Media unavailable disables only its shortcut", async () => {
  const {game, calls} = fixture();
  game.modules.delete("share-media");
  assert.deepEqual(partyContext(game).filter(a => a.disabled).map(a => a.id), ["closeSharedMedia"]);
  await executePartyAction("closeSharedMedia", game);
  await executePartyAction("stopMusic", game);
  assert.deepEqual(calls, ["stopMusic"]);
});
