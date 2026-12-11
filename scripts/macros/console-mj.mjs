// Evilbram Toolbox — Console MJ. Source: Macro.fUfxE3bYeki0Ah3N.
export async function openGMConsole() {
if (!game.user.isGM) return;

return (async () => {
  const DialogV2 = foundry?.applications?.api?.DialogV2;

  if (!DialogV2) {
    ui.notifications.error("Cette console nécessite DialogV2.");
    return;
  }

  const CATEGORIES = [
    {
      key: "prod",
      title: "PROD",
      subtitle: "Outils de régie",
      events: [
        {
          key: "light",
          label: "Éclairage",
          description: "Préréglages de lumière pour les tokens sélectionnés.",
          apiAction: "openLightPicker",
          img: "icons/svg/light.svg"
        },
        {
          key: "lighting-toolkit",
          label: "Lighting Toolkit",
          description: "Ouvre les outils avancés d’éclairage intégrés à Evil Toolbox.",
          toolboxApi: "lighting",
          img: "icons/svg/light.svg"
        },
        {
          key: "pull-players",
          label: "Amener ici",
          description: "Amène les joueurs sélectionnés sur la scène et le niveau choisis par le MJ.",
          apiAction: "pullPlayers",
          img: "icons/svg/direction.svg"
        },
        {
          key: "stop-music",
          label: "Stop musiques",
          description: "Arrête immédiatement toutes les playlists en cours.",
          apiAction: "stopMusic",
          img: "icons/svg/sound-off.svg"
        },
        {
          key: "reset-fog",
          label: "Reset brouillard",
          description: "Réinitialise l'exploration du brouillard de la scène active.",
          apiAction: "resetFog",
          img: "icons/svg/acid.svg"
        },
        {
          key: "close-media",
          label: "Fermer visuels",
          description: "Ferme les visuels Share Media en plein écran sur tous les clients connectés.",
          apiAction: "closeSharedMedia",
          img: "icons/svg/cancel.svg",
          requires: "share-media"
        }
      ]
    },
    {
      key: "fx",
      title: "FX",
      subtitle: "Effets visuels et sonores",
      events: [
        {
          key: "weather",
          label: "Météo",
          description: "Applique ou retire un effet météo sur la scène active.",
          apiAction: "openWeather",
          img: "icons/svg/sun.svg"
        },
        {
          key: "lightning",
          label: "Éclair",
          description: "Flashs lumineux sur la scène active + tonnerre aléatoire.",
          apiAction: "playLightning",
          img: "icons/svg/lightning.svg"
        },
        {
          key: "tick-tock",
          label: "Tic Tac",
          description: "Lance immédiatement le bruitage de tic-tac.",
          apiAction: "playTickTock",
          img: "icons/tools/navigation/hourglass-yellow.webp"
        }
      ]
    },
    {
      key: "game",
      title: "JEU",
      subtitle: "Aides et règles — à personnaliser localement",
      events: []
    }
  ];

  const escapeHtml = (value) => String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

  function getAllEvents() {
    return CATEGORIES.flatMap(category => category.events);
  }

  function findEvent(eventKey) {
    return getAllEvents().find(eventData => eventData.key === eventKey);
  }

  async function resolveMacro(eventData) {
    if (eventData?.macroUuid) {
      try {
        const macro = await fromUuid(eventData.macroUuid);
        if (macro) return macro;
      } catch (err) {
        console.error(err);
      }
    }

    if (eventData?.macroName) {
      return game.macros.getName(eventData.macroName) ?? null;
    }

    return null;
  }

  function resolveToolboxAction(eventData) {
    if (eventData?.requires && !game.modules.get(eventData.requires)?.active) return null;
    if (eventData?.apiAction) {
      const api = game.modules.get("evil-toolbox")?.api;
      const action = api?.[eventData.apiAction];
      return typeof action === "function" ? action.bind(api) : null;
    }
    if (!eventData?.toolboxApi) return null;
    const api = game.evilbramToolbox?.[eventData.toolboxApi];
    return typeof api?.open === "function" ? api.open.bind(api) : null;
  }

  async function runEvent(eventKey, button) {
    const eventData = findEvent(eventKey);
    if (!eventData) return;

    if (button?.disabled) return;

    button.disabled = true;
    button.classList.add("running");

    try {
      if (eventData.toolboxApi || eventData.apiAction) {
        const openTool = resolveToolboxAction(eventData);

        if (!openTool) {
          ui.notifications.error(
            `Outil Evil Toolbox indisponible : ${eventData.label}`
          );
          button.classList.add("missing");
          button.setAttribute("disabled", "");
          return;
        }

        await openTool();
        return;
      }

      const macro = await resolveMacro(eventData);

      if (!macro) {
        ui.notifications.error(
          `Macro introuvable : ${eventData.label} (${eventData.macroUuid ?? eventData.macroName ?? "identifiant inconnu"})`
        );
        button.classList.add("missing");
        button.setAttribute("disabled", "");
        return;
      }

      await macro.execute();
    } catch (err) {
      console.error(err);
      ui.notifications.error(
        err?.message ?? `Erreur pendant l'exécution de : ${eventData.label}`
      );
    } finally {
      if (!button.classList.contains("missing")) {
        button.disabled = false;
      }
      button.classList.remove("running");
    }
  }

  function renderEvent(eventData) {
    return `
      <div class="event-card">
        <button
          type="button"
          class="event-run"
          data-event-key="${escapeHtml(eventData.key)}"
          title="${escapeHtml(eventData.description)}"
        >
          <img src="${escapeHtml(eventData.img)}" alt="">
          <span class="event-text">
            <span class="event-label">${escapeHtml(eventData.label)}</span>
            <span class="event-desc">${escapeHtml(eventData.description)}</span>
          </span>
        </button>
      </div>
    `;
  }

  const content = document.createElement("div");
  content.innerHTML = `
    <div class="evil-console-mj evilbram-console">
      <style>
        .evilbram-console {
          --event-button-height: 68px;
          min-width: 840px;
          color: #e8e0dc;
        }

        .evilbram-console .console-intro {
          margin: 0 0 10px;
          padding: 8px 10px;
          border: 1px solid rgba(151, 91, 49, .42);
          border-radius: 7px;
          background: rgba(97, 54, 30, .14);
          color: #d8c9bc;
          font-size: 11.5px;
          line-height: 1.3;
        }

        .evilbram-console .console-columns {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
          align-items: start;
        }

        .evilbram-console .console-category {
          border-radius: 8px;
          padding: 9px;
          min-height: 145px;
          background:
            linear-gradient(
              180deg,
              rgba(71, 42, 29, .42),
              rgba(32, 24, 20, .52)
            );
          border: 1px solid rgba(159, 97, 54, .48);
        }

        /* JEU légèrement plus sombre/rouge pour distinguer
           les outils spécifiques au world. */
        .evilbram-console .category-game {
          background:
            linear-gradient(
              180deg,
              rgba(61, 33, 38, .46),
              rgba(31, 20, 24, .55)
            );
          border-color: rgba(159, 69, 78, .50);
        }

        .evilbram-console .category-header {
          margin-bottom: 8px;
          padding-bottom: 7px;
          border-bottom: 1px solid rgba(176, 111, 66, .35);
        }

        .evilbram-console .category-game .category-header {
          border-bottom-color: rgba(173, 78, 86, .36);
        }

        .evilbram-console .category-header h2 {
          margin: 0;
          font-size: 14px;
          letter-spacing: .5px;
          color: #f3dfc2;
        }

        .evilbram-console .category-game .category-header h2 {
          color: #f0d2d5;
        }

        .evilbram-console .category-header p {
          margin: 2px 0 0;
          font-size: 10.5px;
          color: #bfae9f;
          line-height: 12px;
        }

        .evilbram-console .category-events {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 7px;
          align-items: stretch;
        }

        .evilbram-console .event-card {
          min-width: 0;
          height: var(--event-button-height);
        }

        .evilbram-console .event-run {
          width: 100%;
          height: 100%;
          min-width: 0;
          padding: 6px 8px;
          border-radius: 7px;
          border: 1px solid #72513d;
          background: linear-gradient(180deg, #393633, #272421);
          color: #f2e8df;
          text-align: left;
          white-space: normal;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 8px;
          overflow: hidden;
          box-sizing: border-box;
        }

        .evilbram-console .event-run img {
          width: 30px;
          height: 30px;
          object-fit: contain;
          flex: 0 0 30px;
          border: 0;
          filter: drop-shadow(0 1px 2px rgba(0,0,0,.45));
        }

        .evilbram-console .event-text {
          min-width: 0;
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 3px;
        }

        .evilbram-console .event-label {
          display: block;
          font-size: 12px;
          font-weight: 700;
          line-height: 14px;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .evilbram-console .event-desc {
          display: -webkit-box;
          font-size: 9.5px;
          line-height: 11px;
          color: #cbbdb2;
          overflow: hidden;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
        }

        .evilbram-console .category-prod .event-run:hover,
        .evilbram-console .category-fx .event-run:hover {
          background: linear-gradient(180deg, #65442e, #3d2c21);
          border-color: #b57847;
          box-shadow: 0 0 7px rgba(198, 127, 69, .45);
        }

        .evilbram-console .category-game .event-run:hover {
          background: linear-gradient(180deg, #63353b, #3d2429);
          border-color: #b85d68;
          box-shadow: 0 0 7px rgba(190, 77, 89, .45);
        }

        .evilbram-console .event-run.running {
          opacity: .65;
          cursor: wait;
        }

        .evilbram-console .event-run.missing {
          opacity: .38;
          filter: grayscale(1);
          cursor: not-allowed;
        }

        /* Double-clic sur la barre de titre : replie / déplie la console. */
        .evil-console-collapsed .window-content {
          display: none !important;
        }

        .evil-console-collapsed {
          min-height: 0 !important;
        }

        @media (max-width: 900px) {
          .evilbram-console {
            min-width: 0;
          }

          .evilbram-console .console-columns {
            grid-template-columns: 1fr;
          }
        }
      </style>

      <div class="console-intro">
        <b>Console MJ</b><br>
        Accès rapide aux outils de régie, effets et utilitaires communs. La console reste ouverte pendant la partie.
      </div>

      <div class="console-columns">
        ${CATEGORIES.map(category => `
          <section class="console-category category-${escapeHtml(category.key)}">
            <div class="category-header">
              <h2>${escapeHtml(category.title)}</h2>
              <p>${escapeHtml(category.subtitle)}</p>
            </div>
            <div class="category-events">
              ${category.events.map(renderEvent).join("")}
            </div>
          </section>
        `).join("")}
      </div>
    </div>
  `;

  const dialog = new DialogV2({
    window: {
      title: "Console MJ",
      resizable: true
    },
    position: {
      width: 900
    },
    content,
    buttons: [
      {
        action: "close",
        label: "Fermer",
        icon: "fa-solid fa-xmark",
        default: true
      }
    ]
  });

  await dialog.render({ force: true });

  // Double-clic sur la barre de titre : replie / déplie la console.
  // Les boutons natifs de la barre de titre restent exclus du geste.
  const consoleWindow = dialog.element;
  const titleBar = consoleWindow.querySelector(".window-header");

  if (titleBar) {
    let expandedHeight = null;

    titleBar.title = "Double-cliquez ici pour replier ou déplier la console";

    titleBar.addEventListener("dblclick", event => {
      if (event.target.closest("button")) return;

      event.preventDefault();
      event.stopPropagation();

      const willCollapse =
        !consoleWindow.classList.contains("evil-console-collapsed");

      if (willCollapse) {
        expandedHeight =
          consoleWindow.style.height ||
          `${consoleWindow.getBoundingClientRect().height}px`;

        consoleWindow.classList.add("evil-console-collapsed");
        consoleWindow.style.height = "auto";
      } else {
        consoleWindow.classList.remove("evil-console-collapsed");

        if (expandedHeight) {
          consoleWindow.style.height = expandedHeight;
        }
      }
    });
  }

  // Désactive immédiatement les boutons dont la dépendance n'est pas disponible.
  for (const button of dialog.element.querySelectorAll("[data-event-key]")) {
    const eventData = findEvent(button.dataset.eventKey);
    if (!eventData) continue;

    if (eventData.toolboxApi || eventData.apiAction) {
      const openTool = resolveToolboxAction(eventData);

      if (!openTool) {
        button.classList.add("missing");
        button.setAttribute("disabled", "");
        button.title = `Outil Evil Toolbox indisponible : ${eventData.label}`;
      }

      continue;
    }

    const macro = await resolveMacro(eventData);

    if (!macro) {
      button.classList.add("missing");
      button.setAttribute("disabled", "");
      button.title = `Macro introuvable : ${eventData.macroUuid ?? eventData.macroName ?? "identifiant inconnu"}`;
    }
  }

  dialog.element.addEventListener("click", async event => {
    const button = event.target.closest("[data-event-key]");
    if (!button || !dialog.element.contains(button)) return;

    event.preventDefault();
    event.stopPropagation();

    await runEvent(button.dataset.eventKey, button);
  });
})();
}
