import { resolveObsAccount, isObsAutoOwnerEnabled } from "./config.mjs";
import { isCameraActor } from "./bootstrap.mjs";

const PREFIX = "EVIL_TOOLBOX.OBS";
const inFlight = new Set();
const levels = () => CONST.DOCUMENT_OWNERSHIP_LEVELS;

export function isWorldActor(actor, context = globalThis.game) {
  return !!actor?.id && !actor.pack && !actor.inCompendium && !actor.parent && !actor.isToken
    && !actor.isEmbedded && context?.actors?.get(actor.id) === actor;
}

// A differential update changes only the spectator's entry, never the default
// or another user's permission. Manual Owner is explicit; manual Observer never demotes.
export function permissionUpdate(actor, user, level) {
  const { OWNER, OBSERVER, INHERIT, NONE } = levels();
  const explicit = actor.ownership?.[user.id];
  const effective = explicit == null || explicit === INHERIT ? (actor.ownership?.default ?? NONE) : explicit;
  if (level === OWNER && explicit === OWNER) return null;
  if (level === OBSERVER && effective >= OBSERVER) return null;
  return { _id: actor.id, [`ownership.${user.id}`]: level };
}

export async function grantObsPermission(actor, level, context = globalThis.game) {
  if (!context?.user?.isGM || !isWorldActor(actor, context)) return { status: "ignored" };
  const { user, source } = resolveObsAccount(context);
  if (!user) return { status: source };
  const update = permissionUpdate(actor, user, level);
  if (!update) return { status: "unchanged", user };
  const { _id, ...changes } = update;
  await actor.update(changes);
  return { status: "updated", user };
}

export async function handleActorCreated(actor, context = globalThis.game) {
  if (!context?.user?.isGM || !context.user.isActiveGM || !isWorldActor(actor, context)) return;
  if (!isObsAutoOwnerEnabled(context) || isCameraActor(actor) || inFlight.has(actor.id)) return;
  inFlight.add(actor.id);
  try {
    // New World Actors only: set an explicit Observer entry even when an
    // imported/duplicated Actor carries Owner or inherits it from default.
    // Existing Actors and the dedicated camera are not modified by this hook.
    const { user, source } = resolveObsAccount(context);
    if (!user) return { status: source };
    const observer = levels().OBSERVER;
    if (actor.ownership?.[user.id] === observer) return { status: "unchanged", user };
    await actor.update({ [`ownership.${user.id}`]: observer });
    return { status: "updated", user };
  } finally { inFlight.delete(actor.id); }
}

export function planGlobalOwner(context = globalThis.game) {
  if (!context?.user?.isGM) return { status: "ignored", updates: [], total: 0 };
  const { user, source } = resolveObsAccount(context);
  if (!user) return { status: source, updates: [], total: 0 };
  const actors = context.actors.contents.filter(actor => isWorldActor(actor, context));
  return { status: "ready", user, total: actors.length,
    updates: actors.map(actor => permissionUpdate(actor, user, levels().OWNER)).filter(Boolean) };
}

export async function grantGlobalOwner(context = globalThis.game, expectedUserId) {
  const plan = planGlobalOwner(context);
  if (plan.status !== "ready") return plan;
  if (expectedUserId !== undefined && plan.user.id !== expectedUserId) return { ...plan, status: "changedTarget", updates: [] };
  if (!plan.updates.length) return { ...plan, status: "unchanged", updated: 0 };
  const updated = await Actor.implementation.updateDocuments(plan.updates);
  return { ...plan, status: "updated", updated: updated.length };
}

function reportUnavailable(status) {
  if (status === "missing" || status === "invalid" || status === "changedTarget")
    ui.notifications.warn(game.i18n.localize(`${PREFIX}.${status === "missing" ? "Missing" : status === "invalid" ? "Invalid" : "ChangedTarget"}`));
}

let bulkBusy = false;
export async function confirmGlobalOwner() {
  if (!game.user.isGM || bulkBusy) return;
  bulkBusy = true;
  try {
    const plan = planGlobalOwner();
    if (plan.status !== "ready") return reportUnavailable(plan.status);
    if (!plan.updates.length) return ui.notifications.info(game.i18n.format(`${PREFIX}.GlobalResult`, { updated: 0, total: plan.total }));
    const confirmed = await foundry.applications.api.DialogV2.confirm({
      window: { title: game.i18n.localize(`${PREFIX}.GlobalTitle`) },
      content: `<p>${game.i18n.format(`${PREFIX}.GlobalConfirm`, { count: plan.updates.length })}</p>`,
      modal: true, rejectClose: false
    });
    if (confirmed !== true) return;
    const result = await grantGlobalOwner(game, plan.user.id);
    if (result.status === "updated" || result.status === "unchanged") {
      ui.notifications.info(game.i18n.format(`${PREFIX}.GlobalResult`, { updated: result.updated, total: result.total }));
    } else reportUnavailable(result.status);
  } catch (error) { reportFailure(error); }
  finally { bulkBusy = false; }
}

function reportFailure(error) {
  console.error("Evilbram Toolbox | OBS permissions", error);
  ui.notifications.error(game.i18n.localize(`${PREFIX}.Error`));
}

function actorFromEntry(target, context = globalThis.game) {
  const entry = target?.closest?.("[data-entry-id]");
  const actor = context?.actors?.get(entry?.dataset.entryId);
  return isWorldActor(actor, context) ? actor : null;
}

export function addActorContextOption(app, items, context = globalThis.game) {
  if (!context?.user?.isGM || app?.collection !== context.actors) return;
  const label = `${PREFIX}.Observer`;
  if (items.some(item => item.label === label)) return;
  items.push({
    label, icon: "fa-solid fa-eye",
    visible: target => !!actorFromEntry(target, context),
    onClick: async (_event, target) => {
      try {
        const result = await grantObsPermission(actorFromEntry(target, context), levels().OBSERVER, context);
        if (result.status === "updated" || result.status === "unchanged") {
          ui.notifications.info(context.i18n.localize(`${PREFIX}.${result.status === "updated" ? "ObserverGranted" : "ObserverAlready"}`));
        } else reportUnavailable(result.status);
      } catch (error) { reportFailure(error); }
    }
  });
}

Hooks.on("createActor", actor => { void handleActorCreated(actor).catch(reportFailure); });
Hooks.on("getActorContextOptions", (app, items) => addActorContextOption(app, items));
