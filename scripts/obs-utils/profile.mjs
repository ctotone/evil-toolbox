import { PACKAGE_ID } from "./config.mjs";

export const OBS_MODULE = "obs-utils";
export const PROFILE_VERSION = "5.3.2";
export const STATE_KEY = "obsProfileState";
export const BACKUP_KEY = "obsProfileBackup";
const P = "EVIL_TOOLBOX.OBSProfile";
const bool = v => typeof v === "boolean";
const number = (min = -Infinity, max = Infinity) => v => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const oneOf = (...values) => v => values.includes(v);
// Allowlist based on OBS Utils 5.3.2. Modes requiring a local target are not portable.
const schema = Object.freeze({
  frameMargin: number(0,20), closestView: number(2,200), widestView: number(2,200), clampCanvas: bool,
  defaultOutOfCombat: oneOf("trackall","trackmanual","trackPlayerOwned","cloneDM","birdseye"),
  defaultInCombat: oneOf("trackall","trackone","trackPlayerOwned","cloneDM","birdseye","cloneTurnPlayer"),
  cameraTrackingMode: oneOf("raw","smooth","dragRelease"), cameraSmoothing: number(0,1500),
  cameraEasing: oneOf("direct","linear","easeOutCircle","easeInOutCircle","easeOutCosine","easeInOutCosine"),
  trackObserverTokens: bool, popupCloseDelay: number(0,300), showTrackerInCombat: bool, showAV: bool,
  showUserConfig: bool, fixedPopups: bool, fixedPopupX: number(), fixedPopupY: number(),
  fixedPopupWidth: number(1), fixedPopupHeight: number(1), forceStreamPageOBSMode: bool,
  showChatNotificationsOnCanvas: bool, leftAlignChatNotifications: bool, showDirectorInOBSMode: bool,
  diceSoNice: bool, diceSoNiceOverlayWidth: number(1), diceSoNiceOverlayHeight: number(1)
});
export const PROFILE_KEYS = Object.freeze(Object.keys(schema));
const diceKeys = new Set(["diceSoNice","diceSoNiceOverlayWidth","diceSoNiceOverlayHeight"]);
const embeddedURL = new URL("../../presets/obs-utils/default.json", import.meta.url);
const personalURL = new URL("../../storage/obs-utils/default.json", import.meta.url);
const hasOwn = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
let busy = false;

export function validateProfile(profile) {
  if (!profile || profile.version !== 1 || profile.obsUtilsVersion !== PROFILE_VERSION ||
      !profile.settings || typeof profile.settings !== "object" || Array.isArray(profile.settings)) throw new Error("Unsupported OBS profile format/version");
  const settings = {};
  for (const [key,value] of Object.entries(profile.settings)) {
    if (!hasOwn(schema,key) || !schema[key](value)) throw new Error(`Invalid/non-portable OBS setting: ${key}`);
    settings[key] = value;
  }
  if (!PROFILE_KEYS.filter(k => !diceKeys.has(k)).every(k => hasOwn(settings,k))) throw new Error("Incomplete OBS profile");
  if (settings.closestView > settings.widestView) throw new Error("Invalid camera zoom limits");
  return {version:1, obsUtilsVersion:PROFILE_VERSION, settings};
}

export function compatible(context = globalThis.game) {
  const mod = context?.modules?.get(OBS_MODULE);
  return mod?.active && mod.version === PROFILE_VERSION;
}

export async function loadProfile(fetcher = globalThis.fetch) {
  // Only a missing personal file falls back to the embedded profile.
  // Invalid/corrupt personal data must not silently overwrite a World.
  const personal = await fetcher(personalURL.href, {cache:"no-store"});
  if (personal.ok) return {profile:validateProfile(await personal.json()), source:"personal"};
  if (personal.status !== 404) throw new Error(`Personal profile HTTP ${personal.status}`);
  const embedded = await fetcher(embeddedURL.href, {cache:"no-store"});
  if (!embedded.ok) throw new Error(`Embedded profile HTTP ${embedded.status}`);
  return {profile:validateProfile(await embedded.json()), source:"embedded"};
}

function eligible(key, context) {
  if (diceKeys.has(key) && !context.modules.get("dice-so-nice")?.active) return false;
  const config = context.settings.settings.get(`${OBS_MODULE}.${key}`);
  if (!config || config.scope !== "world") throw new Error(`OBS setting missing or not World-scoped: ${key}`);
  return true;
}

export function captureProfile(context = globalThis.game) {
  if (!context?.user?.isGM || !compatible(context)) throw new Error("Unsupported OBS Utils version or permission");
  const settings = {};
  for (const key of PROFILE_KEYS) if (eligible(key,context)) settings[key] = context.settings.get(OBS_MODULE,key);
  return validateProfile({version:1,obsUtilsVersion:PROFILE_VERSION,settings});
}

export function hasExistingConfig(context = globalThis.game) {
  const storage = context.settings.storage.get("world");
  if (typeof storage?.getSetting !== "function") throw new Error("World setting storage unavailable");
  // A pre-existing saved preference (even one equal to its default) protects
  // the whole World. Also protect explicit OBS-user assignment and Remote.
  return [...PROFILE_KEYS,"obsModeUser","obsRemote"].some(k => !!storage.getSetting(`${OBS_MODULE}.${k}`));
}

export async function applyProfile(profile, context = globalThis.game, {automatic = false} = {}) {
  if (!context?.user?.isGM || (automatic && !context.user.isActiveGM) || !compatible(context)) return {status:"unavailable"};
  if (busy) return {status:"busy"};
  busy = true;
  let started = false;
  const attempted = [];
  let before = {};
  try {
    const clean = validateProfile(profile);
    const state = context.settings.get(PACKAGE_ID,STATE_KEY);
    if (automatic && state) return {status:"already"};
    if (automatic && hasExistingConfig(context)) {
      await context.settings.set(PACKAGE_ID,STATE_KEY,"preserved");
      return {status:"preserved"};
    }
    const entries = Object.entries(clean.settings).filter(([key]) => eligible(key,context));
    before = Object.fromEntries(entries.map(([key]) => [key,context.settings.get(OBS_MODULE,key)]));
    const changes = entries.filter(([key,value]) => !Object.is(before[key],value));
    // Persist the guard before any OBS setting write. A crash or failed rollback
    // must not cause an automatic retry that overwrites edits on next launch.
    await context.settings.set(PACKAGE_ID,BACKUP_KEY,{version:1,obsUtilsVersion:PROFILE_VERSION,settings:before});
    await context.settings.set(PACKAGE_ID,STATE_KEY,"applying");
    started = true;
    for (const [key,value] of changes) {
      attempted.push(key);
      await context.settings.set(OBS_MODULE,key,value);
    }
    await context.settings.set(PACKAGE_ID,STATE_KEY,"applied");
    return {status:"applied",changed:changes.length,skipped:Object.keys(clean.settings).length-entries.length};
  } catch (error) {
    if (!started) throw error;
    const rollbackErrors = [];
    for (const key of attempted.reverse()) {
      try { await context.settings.set(OBS_MODULE,key,before[key]); } catch (e) { rollbackErrors.push(key); }
    }
    try { await context.settings.set(PACKAGE_ID,STATE_KEY,"failed"); } catch (e) { rollbackErrors.push(STATE_KEY); }
    throw new Error(`OBS profile application failed; rollback errors: ${rollbackErrors.join(", ") || "none"}`, {cause:error});
  } finally { busy = false; }
}

export async function initializeProfile(context = globalThis.game, loader = loadProfile) {
  if (!context?.user?.isGM || !context.user.isActiveGM || !compatible(context)) return {status:"unavailable"};
  if (context.settings.get(PACKAGE_ID,STATE_KEY)) return {status:"already"};
  if (hasExistingConfig(context)) {
    await context.settings.set(PACKAGE_ID,STATE_KEY,"preserved");
    return {status:"preserved"};
  }
  const {profile} = await loader();
  return applyProfile(profile,context,{automatic:true});
}

export async function savePersonalProfile(context = globalThis.game, picker = globalThis.foundry?.applications?.apps?.FilePicker, loader = loadProfile) {
  const profile = captureProfile(context);
  const file = new File([JSON.stringify(profile,null,2)+"\n"],"default.json",{type:"application/json"});
  if (typeof picker?.uploadPersistent !== "function") throw new Error("Persistent storage API unavailable");
  const result = await picker.uploadPersistent(PACKAGE_ID,"obs-utils",file,{}, {notify:false});
  if (!result?.path) throw new Error("Profile upload not confirmed");
  // Re-read the known shared URL, rather than assuming an upload response is enough.
  const loaded = await loader();
  if (loaded.source !== "personal" || JSON.stringify(loaded.profile.settings) !== JSON.stringify(profile.settings)) throw new Error("Saved profile could not be verified");
  return profile;
}

function errorNotice(error) {
  console.error("Evilbram Toolbox | OBS profile",error);
  ui.notifications.error(game.i18n.localize(`${P}.Error`));
}
function report(result) {
  if (result.status === "applied") ui.notifications.info(game.i18n.format(`${P}.Applied`,{changed:result.changed,skipped:result.skipped}));
  else if (result.status === "unavailable") ui.notifications.warn(game.i18n.localize(`${P}.Unavailable`));
}
async function confirm(title, text) {
  return (await foundry.applications.api.DialogV2.confirm({window:{title:game.i18n.localize(`${P}.${title}`)},content:`<p>${game.i18n.localize(`${P}.${text}`)}</p>`,modal:true,rejectClose:false})) === true;
}
let actionBusy = false;
export async function confirmApplyProfile() {
  if (!game.user.isGM || actionBusy) return;
  actionBusy = true;
  try {
    if (!compatible()) return report({status:"unavailable"});
    if (!await confirm("Apply","ApplyConfirm")) return;
    const {profile} = await loadProfile();
    report(await applyProfile(profile));
  } catch (e) { errorNotice(e); }
  finally { actionBusy = false; }
}
export async function confirmSaveProfile() {
  if (!game.user.isGM || actionBusy) return;
  actionBusy = true;
  try {
    if (!compatible()) return report({status:"unavailable"});
    if (!await confirm("Save","SaveConfirm")) return;
    await savePersonalProfile();
    ui.notifications.info(game.i18n.localize(`${P}.Saved`));
  } catch(e) { errorNotice(e); }
  finally { actionBusy = false; }
}
export function registerProfileSettings(context = globalThis.game) {
  context.settings.register(PACKAGE_ID,STATE_KEY,{scope:"world",config:false,type:String,default:""});
  context.settings.register(PACKAGE_ID,BACKUP_KEY,{scope:"world",config:false,type:Object,default:{}});
}
// Do not run until all modules have finished init and the World is ready.
export function registerProfileLifecycle() {
  Hooks.once("ready",() => { void initializeProfile().then(result => { if (result.status === "applied") report(result); }).catch(errorNotice); });
}
