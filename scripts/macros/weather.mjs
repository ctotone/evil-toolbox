// Evilbram Toolbox — FX - Météo. Source: Macro.Dc9qysmn6xDbGIPZ.
export async function openWeather() {
if (!game.user.isGM) return;

return (async () => {
  const DialogV2 = foundry?.applications?.api?.DialogV2;

  if (!DialogV2) {
    ui.notifications.error("Cette macro nécessite DialogV2.");
    return;
  }

  const scene = canvas.scene;

  if (!scene) {
    ui.notifications.error("Aucune scène active trouvée.");
    return;
  }

  function getWeatherLabel(key, config) {
    const label =
      config?.label ??
      config?.name ??
      key;

    return game.i18n.localize(label);
  }

  async function setSceneWeather(weatherKey) {
    await scene.update({
      weather: weatherKey
    });

    const label = weatherKey
      ? getWeatherLabel(
          weatherKey,
          CONFIG.weatherEffects?.[weatherKey]
        )
      : "Aucune météo";

    ui.notifications.info(
      `Météo appliquée : ${label}`
    );
  }

  const weatherButtons = Object.entries(
    CONFIG.weatherEffects ?? {}
  ).map(([key, config]) => ({
    key,
    label: getWeatherLabel(key, config)
  }));

  const currentWeather = scene.weather ?? "";

  const content = document.createElement("div");
  content.innerHTML = `
    <div class="deadlands-weather-picker">
      <style>
        .deadlands-weather-picker {
          min-width: 430px;
          color: #e8e0dc;
        }

        .deadlands-weather-picker .weather-panel {
          background:
            linear-gradient(
              180deg,
              rgba(65, 36, 28, .45),
              rgba(28, 21, 18, .58)
            );
          border: 1px solid rgba(160, 92, 55, .5);
          border-radius: 8px;
          padding: 12px;
        }

        .deadlands-weather-picker .weather-title {
          margin: 0 0 5px;
          font-size: 15px;
          font-weight: 700;
          color: #f2dfc6;
        }

        .deadlands-weather-picker .weather-scene {
          margin: 0 0 12px;
          font-size: 12px;
          color: #cdbeb2;
        }

        .deadlands-weather-picker .weather-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 8px;
        }

        .deadlands-weather-picker .weather-choice {
          min-height: 42px;
          padding: 7px 9px;
          border-radius: 6px;
          border: 1px solid #765037;
          background:
            linear-gradient(
              180deg,
              #3b3936,
              #282522
            );
          color: #f2e8df;
          font-weight: 700;
          cursor: pointer;
          white-space: normal;
        }

        .deadlands-weather-picker .weather-choice:hover {
          background:
            linear-gradient(
              180deg,
              #62462f,
              #3a2b20
            );
          border-color: #b77a48;
          box-shadow: 0 0 7px rgba(205, 139, 76, .42);
        }

        .deadlands-weather-picker .weather-choice.active {
          background:
            linear-gradient(
              180deg,
              #7a4b27,
              #4b2d1a
            );
          border-color: #d49354;
          color: #fff7e8;
          box-shadow: 0 0 8px rgba(220, 154, 82, .48);
        }

        .deadlands-weather-picker .weather-help {
          margin: 10px 0 0;
          text-align: center;
          font-size: 11px;
          color: #b9aaa0;
          font-style: italic;
        }
      </style>

      <div class="weather-panel">
        <p class="weather-title">Météo de la scène</p>
        <p class="weather-scene"><b>Scène :</b> ${scene.name}</p>

        <div class="weather-grid">
          <button
            type="button"
            class="weather-choice ${currentWeather ? "" : "active"}"
            data-weather=""
          >
            Aucune météo
          </button>

          ${weatherButtons.map(weather => `
            <button
              type="button"
              class="weather-choice ${currentWeather === weather.key ? "active" : ""}"
              data-weather="${weather.key}"
            >
              ${weather.label}
            </button>
          `).join("")}
        </div>

        <p class="weather-help">
          Un clic applique immédiatement l'effet à la scène active.
          Reclique sur « Aucune météo » pour tout retirer.
        </p>
      </div>
    </div>
  `;

  const dialog = new DialogV2({
    window: {
      title: "Deadlands — Météo",
      resizable: false
    },
    position: {
      width: 470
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

  dialog.element.addEventListener("click", async event => {
    const button = event.target.closest("[data-weather]");
    if (!button || !dialog.element.contains(button)) return;

    event.preventDefault();
    event.stopPropagation();

    const weatherKey = button.dataset.weather ?? "";

    try {
      await setSceneWeather(weatherKey);

      for (const otherButton of dialog.element.querySelectorAll("[data-weather]")) {
        otherButton.classList.toggle(
          "active",
          (otherButton.dataset.weather ?? "") === weatherKey
        );
      }
    } catch (err) {
      console.error(err);
      ui.notifications.error(
        err?.message ?? "Erreur pendant le changement de météo."
      );
    }
  });
})();
}
