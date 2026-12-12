// OBS Utils 5.3.2 bridge. Native settings drive the active view.
import { PACKAGE_ID } from "./config.mjs";

const NS = "obs-utils";
const SCENE_TRACKING = "obsSceneTracking";
const DEFAULT_MODE = "trackall";
export const VERIFIED_VERSION = "5.3.2";
export const DIRECTOR_KEYS = new Set(["clampCanvas", "pauseCameraTracking", "trackedUser", "defaultInCombat", "defaultOutOfCombat", "levelPins", "obsModeUser"]);
const modes = {
  trackall: ["fa-solid fa-users", "trackAll"],
  trackone: ["fa-solid fa-user", "trackOne"],
  trackPlayerOwned: ["fa-solid fa-people-group", "trackPlayerOwned"],
  trackToken: ["fa-solid fa-crosshairs", "trackToken"],
  cloneDM: ["fa-solid fa-dice-d20", "cloneDM"],
  birdseye: ["fa-solid fa-expand", "birdseye"]
};
export const IC = ["trackall", "trackone", "trackPlayerOwned", "cloneDM", "birdseye"];
export const OOC = ["trackall", "trackToken", "cloneDM", "birdseye"];
const local = (g, key) => g.i18n.localize(`EVIL_TOOLBOX.Director.${key}`);
const read = (g, key) => g.settings.get(NS, key);
const write = (g, key, value) => g.settings.set(NS, key, value);
export function availability(g = globalThis.game) {
  if (!g?.user?.isGM) return "GMOnly";
  const mod = g.modules?.get(NS);
  if (!mod?.active) return "Inactive";
  if (mod.version !== VERIFIED_VERSION) return "Unsupported";
  if (!mod.api || ["getDirectorState", "setTrackingMode", "playPreset"].some(k => typeof mod.api[k] !== "function")) return "Unavailable";
  if ([...DIRECTOR_KEYS].some(key => !g.settings?.settings?.has(`${NS}.${key}`))) return "Unavailable";
  return null;
}
export function readPresets(scene) {
  // OBS Utils cameraPresets.ts: versioned JSON string on the current scene.
  try {
    const parsed = JSON.parse(scene?.getFlag?.(NS, "cameraPresets") ?? "null");
    if (parsed?.version !== 1 || !Array.isArray(parsed.presets)) return [];
    return parsed.presets.filter(p => p && typeof p.id === "string" && (
      (typeof p.x === "number" && typeof p.y === "number" && typeof p.scale === "number") ||
      (Array.isArray(p.keyframes) && p.keyframes.length > 0)
    ));
  } catch { return []; }
}
export function directorContext(g = globalThis.game, c = globalThis.canvas) {
  const unavailable = availability(g);
  if (unavailable) return { available: false, message: local(g, unavailable) };
  const state = g.modules.get(NS).api.getDirectorState();
  const combat = !!state.isInCombat;
  const trackedUser = read(g, "trackedUser");
  const players = Array.from(g.users ?? []).filter(u => !u.isGM).map(u => ({ id: u.id, name: u.name, selected: u.id === trackedUser }));
  const scene = c?.scene;
  const pin = read(g, "levelPins")?.[scene?.id]?.trackedToken;
  return {
    available: true, combat, clamp: !!read(g, "clampCanvas"), paused: !!read(g, "pauseCameraTracking"),
    players, hasTrackedUser: players.some(p => p.selected),
    modes: (combat ? IC : OOC).map(id => ({ id, icon: modes[id][0], label: g.i18n.localize(`obs-utils.strings.${modes[id][1]}`), selected: state.activeTrackingMode === id })),
    pinnedName: state.activeTrackingMode === "trackToken" ? scene?.tokens?.get(pin)?.name : null,
    presets: readPresets(scene).map(p => ({ id: p.id, name: p.name ?? p.id, animated: !!p.keyframes?.length })), sceneName: scene?.name
  };
}
function fail(g, key) { throw new Error(local(g, key)); }
function playerToken(scene, player) {
  const actorId = player?.character?.id;
  if (!actorId || !scene?.tokens) return;
  return Array.from(scene.tokens.values()).find(token => token.actorId === actorId);
}
async function pinToken(g, sceneId, tokenId) {
  // Same merge as OBS Utils setScenePin: retain other scenes and floor pins.
  const all = { ...(read(g, "levelPins") ?? {}) };
  all[sceneId] = { ...(all[sceneId] ?? {}), trackedToken: tokenId };
  await write(g, "levelPins", all);
}
async function saveSceneTracking(scene, changes) {
  if (!scene) return;
  const saved = scene.getFlag(PACKAGE_ID, SCENE_TRACKING);
  await scene.setFlag(PACKAGE_ID, SCENE_TRACKING, { ...saved, ...changes });
}

export async function restoreSceneTracking(g = globalThis.game, c = globalThis.canvas) {
  if (!g?.user?.isActiveGM || availability(g)) return;
  const scene = c?.scene;
  if (!scene) return;
  const saved = scene.getFlag(PACKAGE_ID, SCENE_TRACKING) ?? {};
  const api = g.modules.get(NS).api;
  const player = Array.from(g.users ?? []).find(user => !user.isGM && user.id === saved.trackedUser);
  const trackedUser = player?.id ?? "";
  if (read(g, "trackedUser") !== trackedUser) await write(g, "trackedUser", trackedUser);
  if (c.scene?.id !== scene.id) return;

  const pin = read(g, "levelPins")?.[scene.id]?.trackedToken;
  const outOfCombat = OOC.includes(saved.outOfCombat)
    && (saved.outOfCombat !== "trackToken" || scene.tokens?.has(pin)) ? saved.outOfCombat : DEFAULT_MODE;
  const inCombat = IC.includes(saved.inCombat) ? saved.inCombat : DEFAULT_MODE;
  if (read(g, "defaultOutOfCombat") !== outOfCombat) await api.setTrackingMode("outOfCombat", outOfCombat);
  if (c.scene?.id !== scene.id) return;
  if (read(g, "defaultInCombat") !== inCombat) await api.setTrackingMode("inCombat", inCombat);
}

export async function executeDirector(action, value, g = globalThis.game, c = globalThis.canvas) {
  const unavailable = availability(g);
  if (unavailable) fail(g, unavailable);
  const api = g.modules.get(NS).api;
  switch (action) {
    case "clamp": return write(g, "clampCanvas", !read(g, "clampCanvas"));
    case "pause": return write(g, "pauseCameraTracking", !read(g, "pauseCameraTracking"));
    case "player": {
      const player = Array.from(g.users).find(u => !u.isGM && u.id === value);
      if (!player) fail(g, "InvalidPlayer");
      const scene = c?.scene;
      const before = api.getDirectorState();
      await write(g, "trackedUser", value);
      // A dropdown change explicitly targets that player, not the canvas selection.
      // Preserve the existing pin if the player has no token on this scene.
      const state = api.getDirectorState();
      if (!scene || c?.scene?.id !== scene.id || read(g, "trackedUser") !== value) return;
      if (!before.isInCombat && before.activeTrackingMode === "trackToken"
        && !state.isInCombat && state.activeTrackingMode === "trackToken") {
        const target = playerToken(scene, player);
        if (target?.id) await pinToken(g, scene.id, target.id);
      }
      await saveSceneTracking(scene, { trackedUser: value });
      return;
    }
    case "mode": {
      const scene = c?.scene;
      const combat = !!api.getDirectorState().isInCombat;
      if (!(combat ? IC : OOC).includes(value)) fail(g, "InvalidMode");
      if (value === "trackToken") {
        if (!scene?.id || !scene.tokens) return;
        // A controlled token takes precedence, even if several are selected.
        let target = (c.tokens?.controlled ?? [])
          .map(token => scene.tokens.get(token?.id))
          .find(Boolean);
        if (!target) {
          const userId = read(g, "trackedUser");
          const player = Array.from(g.users ?? []).find(u => !u.isGM && u.id === userId);
          target = playerToken(scene, player);
        }
        // No target: leave both the pin and current tracking mode untouched.
        if (!target?.id) return;
        const sceneId = scene.id;
        await pinToken(g, sceneId, target.id);
        if (c.scene?.id !== sceneId || api.getDirectorState().isInCombat) return;
      }
      const slot = combat ? "inCombat" : "outOfCombat";
      await api.setTrackingMode(slot, value);
      await saveSceneTracking(scene, { [slot]: value, trackedUser: read(g, "trackedUser") });
      return;
    }
    case "preset": {
      const p = readPresets(c?.scene).find(p => p.id === value);
      if (!p) fail(g, "MissingPreset");
      return api.playPreset(p);
    }
    default: fail(g, "InvalidMode");
  }
}
