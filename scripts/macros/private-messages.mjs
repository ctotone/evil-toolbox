// Evilbram Toolbox — PROD - Gestion MP. Source: Macro.Sejk5ElXWsPAWIRR.
export async function openPrivateMessages() {
if (!game.user.isGM) {
  return ui.notifications.warn("Cette macro est réservée au MJ.");
}

const privateMessages = game.evilbramToolbox?.privateMessages;

if (!privateMessages?.open) {
  return ui.notifications.error(
    "Evil Toolbox — MP MJ n'est pas disponible. Vérifie que le module est actif."
  );
}

await privateMessages.open();
}
