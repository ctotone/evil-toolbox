// Evilbram Toolbox — PROD - Visuels MJ. Source: Macro.TWrzZDmQOAwdEvr3.
export async function openVisuals() {
if (!game.user.isGM) {
  return ui.notifications.warn("Cette macro est réservée au MJ.");
}

const visuals = game.evilbramToolbox?.visuals;

if (!visuals?.open) {
  return ui.notifications.error(
    "Evil Toolbox — Visuels MJ n'est pas disponible. Vérifie que le module est actif."
  );
}

await visuals.open();
}
