// Evilbram Toolbox — PROD - Couper musique. Source: Macro.zjm6sZoVCVCLBoa4.
export async function stopMusic() {
if (!game.user.isGM) return;


/* =====================================================
 * CONFIGURATION CONSOLE MJ
 * ===================================================== */

const CONSOLE_META = {
  category: "manual",
  key: "stop-musiques",
  label: "Stop musiques",
  description: "Arrête immédiatement toutes les playlists actuellement en lecture.",

  // UUID de cette macro Foundry
  macroUuid: null,

  // Cette macro ne possède aucun trigger
  hasTrigger: false,
  flagScope: null,
  flagKey: null,

  // La macro agit globalement, sans scène précise
  sceneUuids: [],

  // Toutes les playlists en cours sont concernées dynamiquement.
  // Aucun UUID précis n'est utilisé.
  playlistUuids: [],

  // Aucun son précis n'est directement ciblé
  soundUuids: [],

  // Aucun élément lumineux n'est utilisé
  lightUuids: [],

  // Aucune porte n'est utilisée
  doorUuids: [],

  // Notes pratiques pour la régie
  notes: "Commande manuelle d'urgence. Arrête toutes les playlists actuellement en lecture dans le monde, quel que soit leur dossier ou leur UUID."
};


/* =====================================================
 * ARRÊT DE TOUTES LES MUSIQUES
 * ===================================================== */

for (const playlist of game.playlists.filter(
  playlist => playlist.playing
)) {
  await playlist.stopAll();
}


/* =====================================================
 * CONFIRMATION
 * ===================================================== */

ui.notifications.info(
  "Toutes les musiques en cours ont été stoppées."
);
}
