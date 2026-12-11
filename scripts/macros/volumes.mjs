// Evilbram Toolbox — Régler les volumes. Source: Macro.zlFn7u7Xzgsjy00Y.
export async function setVolumes() {
// ============================================================
// RÉGLAGE AUDIO CONSEILLÉ
// Foundry VTT v14
// ============================================================

// Les pourcentages correspondent aux curseurs de l'interface, pas au gain audio.
// Utiliser la conversion native de Foundry V14 pour les trois canaux.
const volumes = {
  playlist: foundry.audio.AudioHelper.inputToVolume(0.15),   // Musique : 15 %
  ambient: foundry.audio.AudioHelper.inputToVolume(0.60),    // Environnement : 60 %
  interface: foundry.audio.AudioHelper.inputToVolume(0.60)   // Interface : 60 %
};

await Promise.all([
  game.settings.set("core", "globalPlaylistVolume", volumes.playlist),
  game.settings.set("core", "globalAmbientVolume", volumes.ambient),
  game.settings.set("core", "globalInterfaceVolume", volumes.interface)
]);

ui.notifications.info(
  "Volumes réglés : Musique 15 % • Environnement 60 % • Interface 60 %"
);
}
