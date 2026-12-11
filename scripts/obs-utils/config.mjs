export const PACKAGE_ID = "evil-toolbox";
export const AUTO_OWNER_SETTING = "obsAutoOwner";
export const OBS_ACCOUNT_NAME = "OBS";

// The project uses one exact account name in every World. Never infer a target
// from OBS Utils settings, aliases, or partial/case-insensitive matches.
export function resolveObsAccount(context = globalThis.game) {
  const matches = (context?.users?.contents ?? []).filter(user => user.name === OBS_ACCOUNT_NAME);
  if (!matches.length) return { user: null, source: "missing" };
  if (matches.length !== 1 || matches[0].isGM) return { user: null, source: "invalid" };
  return { user: matches[0], source: "exact" };
}

export function isObsAutoOwnerEnabled(context = globalThis.game) {
  return context.settings.get(PACKAGE_ID, AUTO_OWNER_SETTING) === true;
}
