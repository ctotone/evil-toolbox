// Evilbram Toolbox — Afficher fiche personnage. Source: Macro.iACsTcQidqxmqzUa.
export async function openCharacterSheet() {
// Ma fiche — Foundry VTT v14
// Macro universelle destinée aux joueurs.
// Aucun UUID ou nom de personnage à configurer.

return (async () => {
  const user = game.user;

  // 1. Priorité au personnage associé au compte utilisateur.
  let actor = user.character;

  // Sécurité selon la représentation retournée par Foundry.
  if (typeof actor === "string") {
    actor = game.actors.get(actor);
  }

  if (actor) {
    return actor.sheet.render(true);
  }

  // 2. Sinon, recherche des Actors dont ce joueur est propriétaire.
  const ownedActors = game.actors.filter(actor =>
    actor.testUserPermission(user, "OWNER")
  );

  // Aucun personnage trouvé.
  if (!ownedActors.length) {
    ui.notifications.warn(
      "Aucun personnage dont vous êtes propriétaire n'a été trouvé."
    );
    return;
  }

  // Un seul personnage : ouverture directe.
  if (ownedActors.length === 1) {
    return ownedActors[0].sheet.render(true);
  }

  // Plusieurs personnages : impossible de déterminer automatiquement lequel est le PJ.
  const DialogV2 = foundry.applications.api.DialogV2;

  const content = `
    <div style="display:flex; flex-direction:column; gap:6px;">
      <p>Vous contrôlez plusieurs personnages. Lequel souhaitez-vous ouvrir ?</p>

      ${ownedActors.map(actor => `
        <button
          type="button"
          data-actor-id="${actor.id}"
          style="text-align:left; padding:6px;"
        >
          <img
            src="${actor.img}"
            style="width:32px; height:32px; vertical-align:middle; margin-right:8px;"
          >
          ${actor.name}
        </button>
      `).join("")}
    </div>
  `;

  const dialog = new DialogV2({
    window: {
      title: "Ma fiche"
    },
    content,
    buttons: [
      {
        action: "close",
        label: "Fermer"
      }
    ]
  });

  await dialog.render({ force: true });

  dialog.element.addEventListener("click", event => {
    const button = event.target.closest("[data-actor-id]");
    if (!button) return;

    const selectedActor = game.actors.get(button.dataset.actorId);
    if (!selectedActor) return;

    selectedActor.sheet.render(true);
    dialog.close();
  });
})();
}
