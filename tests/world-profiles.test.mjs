import test from "node:test";
import assert from "node:assert/strict";
import { initializeWorldProfile, smallTimeProfile } from "../scripts/options/world-profiles.mjs";
import { portraitsProfile } from "../scripts/options/portraits.mjs";

function fixture(profile) {
  const docs = new Map();
  const fields = new Map();
  for (const [key, value] of Object.entries(profile.values)) {
    const initial = typeof value === "boolean" ? !value : typeof value === "number" ? -1 : "";
    fields.set(profile.id + "." + key, { scope: "world", default: initial });
  }
  const storage = {
    some: predicate => [...docs.values()].some(predicate),
    getSetting: key => docs.get(key)
  };
  const settings = {
    settings: fields,
    storage: new Map([["world", storage]]),
    get(ns, key) {
      const id = ns + "." + key;
      return docs.get(id)?.value ?? fields.get(id)?.default;
    },
    async set(ns, key, value) {
      const id = ns + "." + key;
      docs.set(id, {key: id, value, delete: async () => docs.delete(id)});
    }
  };
  return {
    user: {isActiveGM: true}, settings,
    modules: new Map([[profile.id, {active: true, version: profile.version}]])
  };
}

for (const profile of [smallTimeProfile, portraitsProfile]) {
  test(profile.id + " applies once and preserves later edits", async () => {
    const g = fixture(profile);
    await g.settings.set("smalltime", "current-date", "local date");
    await g.settings.set("smalltime", "moon-phase", 3);
    assert.equal(await initializeWorldProfile(profile, false, g), "applied");
    for (const [key, value] of Object.entries(profile.values)) {
      assert.equal(g.settings.get(profile.id, key), value);
    }
    assert.equal(g.settings.get("smalltime", "current-date"), "local date");
    assert.equal(g.settings.get("smalltime", "moon-phase"), 3);
    const key = Object.keys(profile.values)[0];
    await g.settings.set(profile.id, key, 12);
    await initializeWorldProfile(profile, false, g);
    assert.equal(g.settings.get(profile.id, key), 12);
  });
}

test("SmallTime protects existing preferences and respects a declined prompt", async () => {
  const g = fixture(smallTimeProfile);
  await g.settings.set("smalltime", "show-seconds", true);
  await initializeWorldProfile(smallTimeProfile, false, g);
  assert.equal(g.settings.get("evil-toolbox", smallTimeProfile.state), "preserved");
  const other = fixture(smallTimeProfile);
  await initializeWorldProfile(smallTimeProfile, true, other, async () => false);
  await initializeWorldProfile(smallTimeProfile, false, other);
  assert.equal(other.settings.get("smalltime", "time-format"), -1);
});
