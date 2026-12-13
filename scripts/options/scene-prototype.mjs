import { PACKAGE_ID } from "../obs-utils/config.mjs";

const KEY = "sceneDefaults";
const PREFIX = "EVIL_TOOLBOX.SceneDefaults";

// Portable fields from the Chromatopsie prototype. Keep scene IDs, media,
// permissions, document links and embedded contents out of the profile.
const defaults = {
  navigation: false, width: 4000, height: 3000, padding: 0, shiftX: 0, shiftY: 0,
  grid: { type: 0, size: 100, distance: 5, units: "ft", style: "solidLines", thickness: 1, color: "#000000", alpha: 0.2 },
  tokenVision: true, fog: { mode: 1, colors: { explored: null, unexplored: null } },
  environment: { darknessLevel: 0, darknessLock: false, cycle: true, globalLight: { enabled: false } },
  transition: { type: "wind", duration: 1500, activeOnly: false }, weather: ""
};
const baseLevel = { elevation: { bottom: 0, top: 20 }, background: { color: "#000000", tint: "#ffffff" } };

export function sceneProfile(source) {
  const profile = {};
  for (const key of Object.keys(defaults)) profile[key] = source[key] ?? defaults[key];
  const level = source.levels?.[0] ?? baseLevel;
  profile.level = {
    elevation: level.elevation,
    background: { color: level.background.color, tint: level.background.tint }
  };
  return profile;
}

export function applySceneDefaults(scene, data, options, g = globalThis.game) {
  if (!g.user?.isGM || scene.pack || options?.pack || options?.isUndo
    || data._stats?.compendiumSource || data._stats?.duplicateSource || data._stats?.exportSource
    || data.flags?.["scene-defaults"]?.prototype) return;
  const { level, ...profile } = g.settings.get(PACKAGE_ID, KEY);
  const changes = {};
  for (const key of Object.keys(defaults)) {
    if (!(key in data) && key in profile) changes[key] = structuredClone(profile[key]);
  }
  if (Object.keys(changes).length) scene.updateSource(changes);
  if (!level || !scene.firstLevel || data.levels?.length) return;
  const levelChanges = {};
  if (!data.backgroundColor && !data.background?.color) levelChanges.background = { color: level.background.color };
  if (!data.background?.tint) {
    levelChanges.background ??= {};
    levelChanges.background.tint = level.background.tint;
  }
  if (data.foregroundElevation === undefined) levelChanges.elevation = structuredClone(level.elevation);
  if (Object.keys(levelChanges).length) scene.firstLevel.updateSource(levelChanges);
}

export function registerSceneDefaults() {
  game.settings.register(PACKAGE_ID, KEY, {
    scope: "world", config: false, type: Object, default: sceneProfile(defaults)
  });

  class SceneDefaultsConfig extends foundry.applications.sheets.SceneConfig {
    constructor(options = {}) {
      const { level, ...profile } = structuredClone(game.settings.get(PACKAGE_ID, KEY));
      const id = Scene.metadata.defaultLevelId;
      const document = new Scene({
        ...profile, name: game.i18n.localize(`${PREFIX}.Title`), active: false,
        initialLevel: id, levels: [{ ...level, _id: id, name: game.i18n.localize("DOCUMENT.Level") }]
      });
      super({ ...options, document });
    }

    async _processSubmitData(event, form, data) {
      this.document.updateSource(data);
      await game.settings.set(PACKAGE_ID, KEY, sceneProfile(this.document.toObject()));
      ui.notifications.info(game.i18n.localize(`${PREFIX}.Saved`));
    }
  }

  game.settings.registerMenu(PACKAGE_ID, "sceneDefaultsMenu", {
    name: `${PREFIX}.Title`, label: `${PREFIX}.Open`, hint: `${PREFIX}.Hint`,
    icon: "fa-solid fa-map", type: SceneDefaultsConfig, restricted: true
  });
  Hooks.on("preCreateScene", (scene, data, options) => applySceneDefaults(scene, data, options));
}
