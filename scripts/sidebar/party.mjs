// Evilbram Toolbox — sidebar shortcuts. Business logic stays in the public macro API.
export const PARTY_ACTIONS = Object.freeze([
  Object.freeze({id: "pullPlayers", img: "icons/svg/direction.svg", label: "EVIL_TOOLBOX.Party.PullPlayers"}),
  Object.freeze({id: "stopMusic", img: "icons/svg/sound-off.svg", label: "EVIL_TOOLBOX.Party.StopMusic"}),
  Object.freeze({id: "resetFog", img: "icons/svg/acid.svg", label: "EVIL_TOOLBOX.Party.ResetFog"}),
  Object.freeze({id: "playLightning", img: "icons/svg/lightning.svg", label: "EVIL_TOOLBOX.Party.Lightning"}),
  Object.freeze({id: "playTickTock", img: "icons/tools/navigation/hourglass.webp", label: "EVIL_TOOLBOX.Party.TickTock"}),
  Object.freeze({id: "closeSharedMedia", img: "icons/svg/cancel.svg", label: "EVIL_TOOLBOX.Party.CloseMedia", requires: "share-media"}),
]);

const pending = new Set();
const getApi = context => context?.modules?.get("evil-toolbox")?.api;
const available = (action, context) => !action.requires || context?.modules?.get(action.requires)?.active === true;

export function partyContext(context = globalThis.game) {
  const api = getApi(context);
  return context?.user?.isGM ? PARTY_ACTIONS.map(action => ({
    ...action,
    disabled: pending.has(action.id) || !available(action, context) || typeof api?.[action.id] !== "function",
  })) : [];
}

// Ignore unknown/unavailable actions and repeated clicks; do not modify OBS settings.
export async function executePartyAction(id, context = globalThis.game) {
  const action = PARTY_ACTIONS.find(action => action.id === id);
  if (!context?.user?.isGM || !action || !available(action, context) || pending.has(id)) return;
  const api = getApi(context);
  if (typeof api?.[id] !== "function") return;
  pending.add(id);
  try { return await api[id](); }
  finally { pending.delete(id); }
}
