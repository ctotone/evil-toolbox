import { PACKAGE_ID, OBS_ACCOUNT_NAME, resolveObsAccount } from "./config.mjs";

export const BOOTSTRAP_KEY = "obsEnvironmentInitialized";
export const CAMERA_FLAG = "obsCamera";
export const CAMERA_NAME = "* Caméra OBS";
export const CAMERA_IMAGE = "modules/evil-toolbox/assets/OBS_camera.webp";
const P = "EVIL_TOOLBOX.OBSBootstrap";
let busy = false;

export function chooseActorType(context = globalThis.game) {
  const types = (context?.documentTypes?.Actor ?? []).filter(t => typeof t === "string" && t && !t.includes("."));
  // Use only registered native types. Prefer an ordinary character, never a
  // module-defined subtype, and leave the system's own model to supply data.
  return ["character", "pc", "player", "investigator", "npc", "base"].find(t => types.includes(t)) ?? types[0] ?? null;
}
export function isCameraActor(actor) {
  return actor?.flags?.[PACKAGE_ID]?.[CAMERA_FLAG] === true;
}

export function findCamera(context = globalThis.game) {
  const actors = (context?.actors?.contents ?? []).filter(a => !a.pack && !a.inCompendium && !a.parent && !a.isToken);
  const marked = actors.filter(isCameraActor);
  const named = actors.filter(a => a.name === CAMERA_NAME);
  if (marked.length > 1 || named.length > 1 || (marked.length && named.some(a => a.id !== marked[0].id))) return {status:"conflict"};
  if (marked.length === 1) return {status:"existing", actor:marked[0]};
  if (!named.length) return {status:"missing"};
  // Adopt only the exact existing camera, not an arbitrary actor with its name.
  const actor = named[0];
  if (actor.img !== CAMERA_IMAGE && actor.prototypeToken?.texture?.src !== CAMERA_IMAGE) return {status:"conflict"};
  return {status:"adopt",actor};
}

export function cameraData(type, user) {
  return {
    name: CAMERA_NAME, type, img: CAMERA_IMAGE,
    ownership: {default: CONST.DOCUMENT_OWNERSHIP_LEVELS.NONE, [user.id]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER},
    flags: {[PACKAGE_ID]: {[CAMERA_FLAG]: true}},
    prototypeToken: {
      name: CAMERA_NAME, displayName: CONST.TOKEN_DISPLAY_MODES.NONE, actorLink: true, width: 1.5, height: 1.5, depth: 1,
      texture: {src: CAMERA_IMAGE, anchorX: 0.5, anchorY: 0.5, fit: "contain", scaleX: 2, scaleY: 2, tint: "#ffffff", alphaThreshold: 0.75},
      lockRotation: true, rotation: 0, alpha: 1, disposition: 0, displayBars: CONST.TOKEN_DISPLAY_MODES.NONE,
      bar1: {attribute: null}, bar2: {attribute: null},
      light: {bright: 0, dim: 0, angle: 360, negative: false, color: null},
      sight: {enabled: true, range: 0, angle: 360, visionMode: "basic", color: null, attenuation: 0.1, brightness: 0, saturation: 0, contrast: 0},
      detectionModes: {}, occludable: {radius: 0}, ring: {enabled: false},
      randomImg: false, appendNumber: false, prependAdjective: false, hidden: true
    }
  };
}

export async function initializeEnvironment(context = globalThis.game, factories = {}) {
  if (!context?.user?.isGM || !context.user.isActiveGM) return {status:"unavailable"};
  if (context.settings.get(PACKAGE_ID,BOOTSTRAP_KEY)) return {status:"already"};
  if (busy) return {status:"busy"};
  busy = true;
  try {
    const camera = findCamera(context);
    if (camera.status === "conflict") return {status:"conflict"};
    const type = camera.status === "missing" ? chooseActorType(context) : null;
    if (camera.status === "missing" && !type) return {status:"noType"};
    let {user,source} = resolveObsAccount(context);
    if (source === "invalid") return {status:"invalid"};
    let userCreated = false, actorCreated = false;
    if (!user) {
      const createUser = factories.createUser ?? (data => foundry.documents.User.implementation.create(data));
      // Do not set or copy credentials. The account uses Foundry's default
      // password configuration; the GM can set a password independently.
      const created = await createUser({name:OBS_ACCOUNT_NAME,role:CONST.USER_ROLES.TRUSTED});
      ({user,source} = resolveObsAccount(context));
      if (!user || user.id !== created?.id) throw new Error("OBS account creation could not be verified");
      userCreated = true;
    }
    if (camera.status === "missing") {
      // Explicit ownership is essential for the dedicated camera and is
      // independent from the option for ordinary newly created actors.
      const createActor = factories.createActor ?? (data => foundry.documents.Actor.implementation.create(data));
      const created = await createActor(cameraData(type,user));
      if (!created?.id || !isCameraActor(created)) throw new Error("OBS camera creation could not be verified");
      actorCreated = true;
    } else {
      // Existing camera: do not replace its custom prototype or system data.
      // Adopt its marker, initial visibility/display settings and OBS's own permission.
      const actor = camera.actor;
      const changes = {};
      if (!isCameraActor(actor)) changes[`flags.${PACKAGE_ID}.${CAMERA_FLAG}`] = true;
      if (actor.prototypeToken?.hidden !== true) changes["prototypeToken.hidden"] = true;
      if (actor.prototypeToken?.displayName !== CONST.TOKEN_DISPLAY_MODES.NONE) changes["prototypeToken.displayName"] = CONST.TOKEN_DISPLAY_MODES.NONE;
      if (actor.prototypeToken?.displayBars !== CONST.TOKEN_DISPLAY_MODES.NONE) changes["prototypeToken.displayBars"] = CONST.TOKEN_DISPLAY_MODES.NONE;
      if (actor.ownership?.[user.id] !== CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER) changes[`ownership.${user.id}`] = CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER;
      if (Object.keys(changes).length) await actor.update(changes);
    }
    // Set only after the two steps succeed. Partial failures are safe to retry:
    // exact existing account/camera are recognized and never duplicated.
    await context.settings.set(PACKAGE_ID,BOOTSTRAP_KEY,true);
    return {status:"initialized",userCreated,actorCreated};
  } finally {busy = false;}
}

export function hideNewCameraToken(document, data, context = globalThis.game) {
  if (!context?.user?.isGM) return;
  const actor = context.actors?.get(document?.actorId ?? data?.actorId);
  if (isCameraActor(actor)) document.updateSource({hidden:true, displayName:CONST.TOKEN_DISPLAY_MODES.NONE, displayBars:CONST.TOKEN_DISPLAY_MODES.NONE});
}

export function registerBootstrapSettings(context = globalThis.game) {
  context.settings.register(PACKAGE_ID,BOOTSTRAP_KEY,{scope:"world",config:false,type:Boolean,default:false});
}
export function registerBootstrapLifecycle() {
  Hooks.on("preCreateToken",(document,data) => hideNewCameraToken(document,data));
  Hooks.once("ready", async () => {
    try {
      const result = await initializeEnvironment();
      if (result.status === "initialized") ui.notifications.info(game.i18n.localize(`${P}.Ready`));
      if (["conflict","invalid","noType"].includes(result.status)) ui.notifications.warn(game.i18n.localize(`${P}.${result.status}`));
    } catch (error) {
      console.error("Evilbram Toolbox | OBS environment",error);
      ui.notifications.error(game.i18n.localize(`${P}.Error`));
    }
  });
}
