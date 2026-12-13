import { PACKAGE_ID } from "../obs-utils/config.mjs";

const MODULE = "ginzzzu-portraits";
const STATE = "portraitsProfileState";
const CLIENT_STATE = "portraitsClientInitialized";

// Chromatopsie: only World preferences differing from Ginzzzu 2.4.0 defaults.
const profile = {
  gmPortraitHeight: 0.6,
  portraitNameVertical: 51,
  portraitNamesAlwaysVisible: "none",
  visualNovelMode: false,
  portraitToneStrength: 0.75,
  portraitFocusHighlightStrength: 0.75,
  portraitShadowDimStrength: 0.75,
  portraitDragAccess: "gm",
  emotionPanelVisibility: "none",
  portraitUIToggleVisibility: "gm",
  playerPortraitToolbarButton: false,
  portraitBlurStrength: 10,
  portraitFocusBlurEnabled: false,
  portraitFocusBlurStrength: 10,
  portraitFocusPortraitBlurEnabled: true,
  portraitFocusPortraitBlurStrength: 6
};

export function registerPortraitsProfile() {
  game.settings.register(PACKAGE_ID, STATE, {
    scope: "world", config: false, type: String, default: ""
  });
  game.settings.register(PACKAGE_ID, CLIENT_STATE, {
    scope: "client", config: false, type: Boolean, default: false
  });
}

// Ginzzzu registers both preferences at init and builds the dock at ready.
export async function initializePortraitsClient(g = globalThis.game) {
  const mod = g.modules.get(MODULE);
  if (!mod?.active || mod.version !== "2.4.0") return;
  const settings = g.settings;
  if (settings.get(PACKAGE_ID, CLIENT_STATE)) return;
  const storage = settings.storage.get("client");
  const preferences = { portraitNameFontSize: 10, npcDockCollapsed: true };
  for (const [key, value] of Object.entries(preferences)) {
    const id = `${MODULE}.${key}`;
    const field = settings.settings.get(id);
    if (field?.scope !== "client" || typeof field.default !== typeof value) return;
    // An explicit choice equal to the module default is still a user preference.
    if (storage.getItem(id) === null) await settings.set(MODULE, key, value);
  }
  await settings.set(PACKAGE_ID, CLIENT_STATE, true);
}

export const portraitsProfile = {
  id: MODULE, version: "2.4.0", state: STATE, prefix: "EVIL_TOOLBOX.Portraits", values: profile
};
