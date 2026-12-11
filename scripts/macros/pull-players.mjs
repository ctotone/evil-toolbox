// Evilbram Toolbox — Amener ici. Source: Macro.gsgYvGSxjg3eM8Da.
export async function pullPlayers() {
/**
 * CHROMATOPSIE — Déplacement multi-joueurs
 * Foundry VTT V14 — Niveaux natifs
 * Réservé au MJ
 */

return (async () => {

  if (!game.user.isGM) {
    return ui.notifications.warn("Réservé au MJ.");
  }

  const scene = canvas.scene;

  if (!scene) {
    return ui.notifications.warn("Aucune scène affichée.");
  }

  // Joueurs connectés hors MJ
  const joueurs = game.users
    .filter(u => u.active && !u.isGM)
    .sort((a, b) => a.name.localeCompare(b.name));

  // Niveaux de la scène
  const niveaux = [...scene.levels]
    .sort((a, b) => a.sort - b.sort);

  if (!joueurs.length) {
    return ui.notifications.warn("Aucun joueur connecté.");
  }

  if (!niveaux.length) {
    return ui.notifications.warn("Aucun niveau disponible.");
  }

  const escape = foundry.utils.escapeHTML;

  const listeJoueurs = joueurs.map(u => `
    <label style="
      display:flex;
      align-items:center;
      gap:10px;
      padding:7px 9px;
      cursor:pointer;
    ">
      <input type="checkbox"
             name="joueurs"
             value="${u.id}">
      <span>${escape(u.name)}</span>
    </label>
  `).join("");

  const listeNiveaux = niveaux.map(n => `
    <option value="${n.id}">
      ${escape(n.name)}
    </option>
  `).join("");

  const content = `
    <div style="min-width:300px;">

      <p>
        Scène :
        <strong>${escape(scene.name)}</strong>
      </p>

      <div class="form-group stacked">
        <label><strong>Joueurs à déplacer</strong></label>

        <div style="
          max-height:230px;
          overflow-y:auto;
          border:1px solid var(--color-border-light-2);
          border-radius:5px;
          padding:5px;
        ">
          ${listeJoueurs}
        </div>
      </div>

      <div class="form-group stacked">
        <label><strong>Niveau de destination</strong></label>

        <select name="niveau">
          ${listeNiveaux}
        </select>
      </div>

    </div>
  `;

  const choix = await foundry.applications.api.DialogV2.wait({
    window: {
      title: "Chromatopsie — Déplacer les joueurs"
    },
    content,
    buttons: [
      {
        action: "annuler",
        label: "Annuler"
      },
      {
        action: "envoyer",
        label: "Envoyer les joueurs",
        icon: "fa-solid fa-arrow-right",
        default: true,
        callback: (event, button) => {
          const form = button.form;

          const ids = [...form.querySelectorAll(
            'input[name="joueurs"]:checked'
          )].map(input => input.value);

          const niveauId = form.querySelector(
            '[name="niveau"]'
          )?.value;

          return { ids, niveauId };
        }
      }
    ],
    rejectClose: false
  });

  if (!choix || !choix.ids) return;

  if (!choix.ids.length) {
    return ui.notifications.warn(
      "Sélectionne au moins un joueur."
    );
  }

  const niveau = scene.levels.get(choix.niveauId);

  if (!niveau) {
    return ui.notifications.error(
      "Niveau de destination introuvable."
    );
  }

  const destinataires = choix.ids
    .map(id => game.users.get(id))
    .filter(u => u?.active && !u.isGM);

  if (!destinataires.length) {
    return ui.notifications.warn(
      "Aucun joueur sélectionné n'est connecté."
    );
  }

  // Déplacement groupé vers le niveau sélectionné
  scene.pullUsers(destinataires, {
    level: niveau.id
  });

  ui.notifications.info(
    `${destinataires.length} joueur(s) envoyé(s) vers ${niveau.name}.`
  );

})();
}
