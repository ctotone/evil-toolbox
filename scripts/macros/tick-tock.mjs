// Evilbram Toolbox — FX - Tic Tac. Source: Macro.iPtgG54WkDWIrGVA.
export async function playTickTock() {
if (!game.user.isGM) return;


/* =====================================================
 * CONFIGURATION CONSOLE MJ
 * ===================================================== */

const CONSOLE_META = {
  category: "fx",
  key: "son-tic-tac",
  label: "Tic Tac",
  description: "Lance le tic-tac.",

  // UUID de cette macro Foundry à compléter
  macroUuid: null,

  // Cette macro ne possède aucun trigger
  hasTrigger: false,
  flagScope: null,
  flagKey: null,

  // Aucune restriction de scène
  sceneUuids: [],

  // Playlist contenant le son
  playlistUuids: [
    "Playlist.22GRsT8M8UoVc5CS"
  ],

  // Son joué par la macro
  soundUuids: [
    "Playlist.22GRsT8M8UoVc5CS.PlaylistSound.0cHsPS1EErZOnTw6"
  ],

  // Aucun élément lumineux utilisé
  lightUuids: [],

  // Aucune porte utilisée
  doorUuids: [],

  // Notes pratiques pour la régie
  notes: "FX audio manuel. Joue immédiatement le son de tic-tac sans couper les autres playlists en cours."
};


/* =====================================================
 * CONFIGURATION AUDIO
 * ===================================================== */

const TICKING_SOUND_UUID =
  "Playlist.22GRsT8M8UoVc5CS.PlaylistSound.0cHsPS1EErZOnTw6";


/* =====================================================
 * ACTION PRINCIPALE
 * ===================================================== */

try {
  const tickingSound = await fromUuid(
    TICKING_SOUND_UUID
  );

  if (!tickingSound) {
    throw new Error(
      `Son de tic-tac introuvable : ${TICKING_SOUND_UUID}`
    );
  }

  const tickingPlaylist = tickingSound.parent;

  if (!tickingPlaylist) {
    throw new Error(
      `Playlist parente introuvable pour le son : ${tickingSound.name}`
    );
  }

  await tickingPlaylist.playSound(
    tickingSound
  );

  ui.notifications.info(
    `Son lancé : ${tickingSound.name}`
  );

} catch (err) {
  console.error(err);

  ui.notifications.error(
    err.message ??
    "Erreur pendant le lancement du son de tic-tac."
  );
}
}
