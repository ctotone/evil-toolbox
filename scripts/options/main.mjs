import { PACKAGE_ID, AUTO_OWNER_SETTING, resolveObsAccount } from "../obs-utils/config.mjs";
import { registerPortraitsProfile, initializePortraitsClient } from "./portraits.mjs";
import { smallTimeProfile, onWorldProfilesReady } from "./world-profiles.mjs";
import { registerSceneDefaults } from "./scene-prototype.mjs";
import { installTokenRuler, registerTokenRuler, RULER_KEY } from "../tools/token-ruler.mjs";

import { confirmGlobalOwner } from "../obs-utils/permissions.mjs";

import { registerProfileSettings, registerProfileLifecycle, confirmApplyProfile, confirmSaveProfile } from "../obs-utils/profile.mjs";

import { registerBootstrapSettings, registerBootstrapLifecycle } from "../obs-utils/bootstrap.mjs";
import { OBS_NOTIFICATION_SETTINGS, OBS_CUSTOM_CSS_SETTINGS, registerAppearanceSettings, applyObsAppearance } from "../obs-utils/appearance.mjs";

const PREFIX = "EVIL_TOOLBOX.Options";
const categories = [
  { id: "tokens", title: "EVIL_TOOLBOX.Ruler.Section", settings: [RULER_KEY] },
  { id: "obs", title: `${PREFIX}.ObsSection`, settings: [AUTO_OWNER_SETTING] },
  { id: "obs-notifications", title: "EVIL_TOOLBOX.OBSAppearance.Notifications", settings: OBS_NOTIFICATION_SETTINGS },
  { id: "obs-css", title: "EVIL_TOOLBOX.OBSAppearance.CustomCss", settings: OBS_CUSTOM_CSS_SETTINGS }
];

// Move the native form groups, never recreate the inputs: Foundry retains
// its normal save, reset and permission handling for the registered settings.
export function groupToolboxSettings(root, context = globalThis.game) {
  if (!context?.user?.isGM || !root?.querySelector) return;
  for (const category of categories) {
    const groups = category.settings.map(key =>
      root.querySelector(`[name="${PACKAGE_ID}.${key}"]`)?.closest(".form-group")
    ).filter(Boolean);
    if (!groups.length) continue;
    const first = groups[0];
    const parent = first.parentElement;
    if (!parent || !groups.every(group => group.parentElement === parent)) continue;
    // The render hook can run repeatedly against the same DOM.
    if (parent.dataset.evilToolboxCategory === category.id) continue;
    const doc = first.ownerDocument;
    const fieldset = doc.createElement("fieldset");
    fieldset.className = "evilbram-toolbox-settings-category";
    fieldset.dataset.evilToolboxCategory = category.id;
    const legend = doc.createElement("legend");
    legend.textContent = context.i18n.localize(category.title);
    fieldset.append(legend);
    parent.insertBefore(fieldset, first);
    if (category.id === "obs") {
      const { source } = resolveObsAccount(context);
      const labels = { exact: "SourceExact", missing: "SourceMissing", invalid: "SourceInvalid" };
      const status = doc.createElement("p");
      status.className = "hint evilbram-toolbox-settings-status";
      status.textContent = context.i18n.localize(`${PREFIX}.${labels[source]}`);
      fieldset.append(status);
    }
    fieldset.append(...groups);
    if (category.id === "obs") {
      const action = doc.createElement("div");
      action.className = "form-group evilbram-toolbox-obs-action";
      const button = doc.createElement("button");
      button.type = "button";
      button.textContent = context.i18n.localize("EVIL_TOOLBOX.OBS.GlobalTitle");
      button.addEventListener("click", async event => {
        event.preventDefault();
        button.disabled = true;
        try { await confirmGlobalOwner(); }
        finally { button.disabled = false; }
      });
      const hint = doc.createElement("p");
      hint.className = "hint";
      hint.textContent = context.i18n.localize("EVIL_TOOLBOX.OBS.GlobalHint");
      action.append(button, hint);
      fieldset.append(action);
      const profile = doc.createElement("fieldset");
      profile.className = "evilbram-toolbox-settings-category";
      profile.dataset.evilToolboxCategory = "obs-profile";
      const title = doc.createElement("legend");
      title.textContent = context.i18n.localize("EVIL_TOOLBOX.OBSProfile.Section");
      profile.append(title);
      const description = doc.createElement("p");
      description.className = "hint";
      description.textContent = context.i18n.localize("EVIL_TOOLBOX.OBSProfile.Hint");
      profile.append(description);
      for (const [key, callback] of [["Apply", confirmApplyProfile], ["Save", confirmSaveProfile]]) {
        const row = doc.createElement("div");
        row.className = "form-group evilbram-toolbox-obs-action";
        const btn = doc.createElement("button");
        btn.type = "button";
        btn.textContent = context.i18n.localize(`EVIL_TOOLBOX.OBSProfile.${key}`);
        btn.addEventListener("click", async event => {
          event.preventDefault(); btn.disabled = true;
          try { await callback(); } finally { btn.disabled = false; }
        });
        row.append(btn); profile.append(row);
      }
      parent.append(profile);
    }
  }
}

Hooks.once("init", () => {
  game.settings.register(PACKAGE_ID, AUTO_OWNER_SETTING, {
    name: `${PREFIX}.AutoOwner`,
    hint: `${PREFIX}.AutoOwnerHint`,
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });
  registerProfileSettings();
  registerBootstrapSettings();
  registerAppearanceSettings();
  registerPortraitsProfile();
  registerSceneDefaults();
  registerTokenRuler();
  game.settings.register(PACKAGE_ID, smallTimeProfile.state, {
    scope: "world", config: false, type: String, default: ""
  });
});

Hooks.once("setup", () => {
  installTokenRuler();
  void initializePortraitsClient().catch(error => console.error("evil-toolbox | Ginzzzu client preferences", error));
});
Hooks.once("ready", onWorldProfilesReady);
registerBootstrapLifecycle();
registerProfileLifecycle();
Hooks.once("ready", applyObsAppearance);
Hooks.on("renderSettingsConfig", (_app, root) => groupToolboxSettings(root));
