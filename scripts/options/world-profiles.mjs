import { PACKAGE_ID } from "../obs-utils/config.mjs";
import { BOOTSTRAP_KEY } from "../obs-utils/bootstrap.mjs";
import { portraitsProfile } from "./portraits.mjs";

export const smallTimeProfile = {
  id: "smalltime",
  version: "2.0.5",
  state: "smallTimeProfileState",
  prefix: "EVIL_TOOLBOX.SmallTime",
  // SmallTime writes these during play, even in an unconfigured World.
  runtimeKeys: ["smalltime.current-date", "smalltime.moon-phase"],
  values: {
    "time-format": 24,
    "date-format": 5,
    "sunrise-start": 240,
    "sunrise-end": 480,
    "sunset-start": 960,
    "sunset-end": 1200,
    "darkness-default": true,
    "moon-darkness": true,
    "moon-tint": true
  }
};

async function confirmProfile(PREFIX) {
  return foundry.applications.api.DialogV2.confirm({
    window: { title: game.i18n.localize(`${PREFIX}.Title`) },
    content: `<p>${game.i18n.localize(`${PREFIX}.Confirm`)}</p>`,
    modal: true,
    rejectClose: false
  });
}

const busy = new Set();

export async function initializeWorldProfile(config, existingWorld, g = globalThis.game, confirm = confirmProfile) {
  const { id: MODULE, state: STATE, version, values: profile, prefix } = config;
  const mod = g.modules.get(MODULE);
  if (!g.user?.isActiveGM || !mod?.active || mod.version !== version || busy.has(MODULE)) return;
  const settings = g.settings;
  if (settings.get(PACKAGE_ID, STATE)) return;
  const storage = settings.storage.get("world");
  const configured = () => storage.some(setting => setting.key.startsWith(`${MODULE}.`)
    && !config.runtimeKeys?.includes(setting.key));
  const mark = value => settings.set(PACKAGE_ID, STATE, value);
  busy.add(MODULE);
  const applied = [];
  try {
    if (configured()) return await mark("preserved");
    // Existing content or a previous Toolbox startup makes World age ambiguous.
    if (existingWorld) {
      const accepted = await confirm(prefix);
      if (!g.user.isActiveGM || settings.get(PACKAGE_ID, STATE)) return;
      if (!accepted || configured()) return await mark("preserved");
    }

    const changes = [];
    for (const [key, value] of Object.entries(profile)) {
      const field = settings.settings.get(`${MODULE}.${key}`);
      if (field?.scope !== "world" || typeof field.default !== typeof value) {
        throw new Error(`Unexpected ${MODULE} setting: ${key}`);
      }
      if (settings.get(MODULE, key) !== value) changes.push([key, value]);
    }
    await mark("applying");
    try {
      for (const [key, value] of changes) {
        if (!g.user.isActiveGM) throw new Error("Active GM changed");
        if (storage.getSetting(`${MODULE}.${key}`)) continue;
        await settings.set(MODULE, key, value);
        applied.push([key, value]);
      }
      await mark("applied");
    } catch (error) {
      // Only remove values created by this run that have not since been edited.
      for (const [key, value] of applied.reverse()) {
        if (settings.get(MODULE, key) !== value) continue;
        const document = storage.getSetting(`${MODULE}.${key}`);
        if (document) await document.delete().catch(console.error);
      }
      await mark("failed");
      throw error;
    }
    return "applied";
  } finally {
    busy.delete(MODULE);
  }
}

export async function onWorldProfilesReady() {
  if (!game.user?.isActiveGM) return;
  // Capture before the OBS bootstrap creates its camera Actor.
  const existingWorld = Boolean(game.settings.get(PACKAGE_ID, BOOTSTRAP_KEY) || game.scenes.size || game.actors.size);
  for (const config of [portraitsProfile, smallTimeProfile]) {
    try {
      if (await initializeWorldProfile(config, existingWorld) === "applied") {
        ui.notifications.info(game.i18n.localize(`${config.prefix}.Applied`), { permanent: true });
      }
    } catch (error) {
      console.error("evil-toolbox | World profile", config.id, error);
      ui.notifications.error(game.i18n.localize(`${config.prefix}.Error`));
    }
  }
}
