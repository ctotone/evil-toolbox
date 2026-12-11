// Evilbram Toolbox — PROD - Reset brouillard. Source: Macro.mZckVWqQsnJ2hwFk.
export async function resetFog() {
if (!game.user.isGM) {
    return ui.notifications.warn("Macro réservée au MJ.");
}

if (!canvas.ready) {
    return ui.notifications.warn("Aucune scène chargée.");
}

await canvas.fog.reset();

ui.notifications.info(
    `Brouillard de guerre réinitialisé : ${canvas.scene.name}`
);
}
