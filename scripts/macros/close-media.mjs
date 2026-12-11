// Evilbram Toolbox — native Share Media fullscreen dismissal (2.13.14).
const QUERY = "share-media.closeFullscreen";

export async function closeSharedMedia() {
  if (!game.user?.isGM) return;
  if (!game.modules.get("share-media")?.active) {
    return ui.notifications.warn("Share Media n'est pas actif.");
  }
  if (typeof globalThis.CONFIG?.queries?.[QUERY] !== "function") {
    console.warn("evil-toolbox | Share Media fullscreen query unavailable");
    return;
  }
  const users = game.users.filter(user => user.active);
  const results = await Promise.allSettled(users.map(async user => user.query(QUERY)));
  const failures = results.flatMap((result, index) => result.status === "rejected"
    ? [{ userId: users[index].id, error: result.reason }] : []);
  if (failures.length) console.warn("evil-toolbox | Share Media closeFullscreen failures", failures);
  return { requested: users.length, failed: failures.length };
}
