// Evilbram Toolbox — PROD - Lumière. Source: Macro.bORVFuQrRJmlzi1T.
export async function openLightPicker({ token } = {}) {
if (!game.user.isGM) return;


/* =====================================================
 * CONFIGURATION CONSOLE MJ
 * ===================================================== */

const CONSOLE_META = {
  category: "prod",
  key: "eclairage-tokens",
  label: "Éclairage des tokens",
  description: "Applique rapidement un préréglage de lumière aux tokens sélectionnés.",

  // UUID de cette macro Foundry à compléter
  macroUuid: null,

  // Cette macro ne possède pas de trigger
  hasTrigger: false,
  flagScope: null,
  flagKey: null,

  // La macro agit sur les tokens de la scène active,
  // sans dépendre d'une scène précise
  sceneUuids: [],

  // Aucun élément audio utilisé
  playlistUuids: [],
  soundUuids: [],

  // Aucun UUID fixe de lumière :
  // la lumière intégrée aux tokens sélectionnés est modifiée
  lightUuids: [],

  // Aucune porte utilisée
  doorUuids: [],

  // Notes pratiques pour la régie
  notes: "Outil de préparation manuel. Permet d'appliquer les préréglages Aucune, Torche, Lanterne ou Bougie à un ou plusieurs tokens sélectionnés. Un second clic sur le préréglage actif coupe la lumière."
};


/* =====================================================
 * CIBLE
 * ===================================================== */

// Applique l'effet à tous les tokens sélectionnés.
// Si aucun token n'est sélectionné, essaie d'utiliser le token courant.
const selectedTokens = canvas.tokens.controlled.length
  ? canvas.tokens.controlled
  : (typeof token !== "undefined" && token ? [token] : []);

if (!selectedTokens.length) {
  ui.notifications.warn("Sélectionne au moins un token.");
  return;
}


/* =====================================================
 * CONFIGURATION DES LUMIÈRES
 * ===================================================== */

const LIGHT_PRESETS = [
  {
    key: "none",
    label: "Aucune",
    description: "Éteint la lumière du token",
    light: {
      dim: 0,
      bright: 0,
      color: "#000000",
      alpha: 0,
      angle: 360,
      animation: {
        type: "none",
        speed: 5,
        intensity: 5
      }
    }
  },
  {
    key: "torch",
    label: "Torche",
    description: "Lumière chaude directionnelle",
    light: {
      dim: 50,
      bright: 5,
      color: "#ff9f3a",
      alpha: 0.3,
      angle: 60,
      attenuation: 0.75,
      animation: {
        type: "torch",
        speed: 3,
        intensity: 3
      }
    }
  },
  {
    key: "lantern",
    label: "Lanterne",
    description: "Lumière chaude circulaire",
    light: {
      dim: 10,
      bright: 3,
      color: "#ffa200",
      alpha: 0.5,
      angle: 360,
      animation: {
        type: "torch",
        speed: 3,
        intensity: 3
      }
    }
  },
  {
    key: "candle",
    label: "Bougie",
    description: "Faible lumière vacillante",
    light: {
      dim: 3,
      bright: 0,
      color: "#ffa200",
      alpha: 0.5,
      angle: 360,
      animation: {
        type: "torch",
        speed: 3,
        intensity: 3
      }
    }
  }
];


/* =====================================================
 * OUTILS
 * ===================================================== */

function normalizeColor(color) {
  return String(color ?? "").toLowerCase();
}

function isSameLightConfig(currentLight, presetLight) {
  if (!currentLight || !presetLight) return false;

  return Number(currentLight.dim ?? 0) === Number(presetLight.dim ?? 0)
    && Number(currentLight.bright ?? 0) === Number(presetLight.bright ?? 0)
    && normalizeColor(currentLight.color) === normalizeColor(presetLight.color)
    && Number(currentLight.alpha ?? 0) === Number(presetLight.alpha ?? 0)
    && Number(currentLight.angle ?? 360) === Number(presetLight.angle ?? 360)
    && String(currentLight.animation?.type ?? "none") === String(presetLight.animation?.type ?? "none")
    && Number(currentLight.animation?.speed ?? 0) === Number(presetLight.animation?.speed ?? 0)
    && Number(currentLight.animation?.intensity ?? 0) === Number(presetLight.animation?.intensity ?? 0);
}

function getActivePresetKey() {
  const firstToken = selectedTokens[0];
  const currentLight = firstToken.document.light;

  const activePreset = LIGHT_PRESETS.find(preset =>
    isSameLightConfig(currentLight, preset.light)
  );

  return activePreset?.key ?? "";
}

function getPresetByKey(key) {
  return LIGHT_PRESETS.find(preset => preset.key === key);
}

async function applyLightPreset(preset) {
  for (const selectedToken of selectedTokens) {
    await selectedToken.document.update({
      light: foundry.utils.deepClone(preset.light)
    });
  }

  const tokenLabel = selectedTokens.length > 1
    ? `${selectedTokens.length} tokens`
    : selectedTokens[0].name;

  ui.notifications.info(
    `Lumière appliquée : ${preset.label} — ${tokenLabel}`
  );
}


/* =====================================================
 * BOUTONS
 * ===================================================== */

const activePresetKey = getActivePresetKey();

const buttonsHtml = LIGHT_PRESETS.map(preset => {
  const isActive = activePresetKey === preset.key;

  return `
    <button
      type="button"
      class="light-choice ${isActive ? "active" : ""}"
      data-light="${preset.key}"
      title="${preset.description}"
    >
      <span class="light-label">${preset.label}</span>
      <span class="light-desc">${preset.description}</span>
    </button>
  `;
}).join("");


/* =====================================================
 * DIALOGUE
 * ===================================================== */

const targetLabel = selectedTokens.length > 1
  ? `${selectedTokens.length} tokens sélectionnés`
  : selectedTokens[0].name;

const content = `
<style>
  .evil-light-picker .window-header {
    background: linear-gradient(90deg, #2b1114, #3a171b);
    color: #f1e6e6;
    border-bottom: 1px solid #6b252d;
  }

  .evil-light-picker .window-content {
    background: linear-gradient(180deg, #242424, #181818);
    color: #e8e0dc;
    padding: 14px;
  }

  .evil-light-picker .light-panel {
    background: rgba(60, 25, 30, 0.35);
    border: 1px solid rgba(150, 55, 65, 0.45);
    border-radius: 8px;
    padding: 12px;
  }

  .evil-light-picker .light-title {
    margin: 0 0 6px 0;
    font-size: 15px;
    font-weight: bold;
    color: #f0d6d6;
  }

  .evil-light-picker .light-target {
    margin: 0 0 12px 0;
    font-size: 13px;
    color: #cfc3be;
  }

  .evil-light-picker .light-grid {
    display: grid;
    grid-template-columns: repeat(2, 180px);
    gap: 10px;
    justify-content: center;
  }

  .evil-light-picker .light-choice {
    width: 180px;
    height: 68px;
    padding: 6px 8px;
    border-radius: 6px;
    border: 1px solid #7b3038;
    background: linear-gradient(180deg, #3a3a3a, #252525);
    color: #f2e8e8;
    text-align: center;
    white-space: normal;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 4px;
  }

  .evil-light-picker .light-choice:hover {
    background: linear-gradient(180deg, #54242b, #35181d);
    border-color: #b44754;
    box-shadow: 0 0 6px rgba(180, 60, 70, 0.45);
  }

  .evil-light-picker .light-choice.active {
    background: linear-gradient(180deg, #7a2631, #491820);
    border-color: #d85c68;
    color: #ffffff;
    box-shadow: 0 0 8px rgba(216, 92, 104, 0.55);
  }

  .evil-light-picker .light-label {
    font-size: 14px;
    font-weight: bold;
    line-height: 16px;
  }

  .evil-light-picker .light-desc {
    font-size: 11px;
    line-height: 13px;
    color: #cfc3be;
  }

  .evil-light-picker .light-choice.active .light-desc {
    color: #f1d1d1;
  }

  .evil-light-picker .light-help {
    margin: 12px 0 0 0;
    font-size: 12px;
    color: #bdaaaa;
    text-align: center;
    font-style: italic;
  }

  .evil-light-picker .dialog-buttons {
    background: #181818;
    border-top: 1px solid #4a1f25;
    padding-top: 8px;
  }

  .evil-light-picker .dialog-button {
    background: linear-gradient(180deg, #3a3a3a, #252525);
    color: #f2e8e8;
    border: 1px solid #7b3038;
    border-radius: 6px;
  }

  .evil-light-picker .dialog-button:hover {
    background: linear-gradient(180deg, #54242b, #35181d);
    border-color: #b44754;
  }
</style>

<div class="light-panel">
  <p class="light-title">Choisis un effet lumineux</p>
  <p class="light-target"><strong>Cible :</strong> ${targetLabel}</p>

  <div class="light-grid">
    ${buttonsHtml}
  </div>

  <p class="light-help">
    Clique à nouveau sur l’effet actif pour le désactiver.
  </p>
</div>
`;

let dialogEditor = new Dialog(
  {
    title: "LightPicker",
    content,
    buttons: {
      close: {
        icon: "<i class='fas fa-check'></i>",
        label: "Sortir"
      }
    },
    default: "close",
    render: html => {
      html.find(".light-choice").on("click", async event => {
        const button = event.currentTarget;
        const lightKey = button.dataset.light;

        const preset = getPresetByKey(lightKey);
        const nonePreset = getPresetByKey("none");

        if (!preset || !nonePreset) {
          ui.notifications.error(
            `Preset lumineux introuvable : ${lightKey}`
          );

          return;
        }

        const currentActiveKey = getActivePresetKey();
        const isAlreadyActive = currentActiveKey === lightKey;

        // Si on reclique sur un effet actif, on coupe la lumière.
        // Exception : si on reclique sur "Aucune",
        // on reste simplement sur "Aucune".
        if (isAlreadyActive && lightKey !== "none") {
          await applyLightPreset(nonePreset);

          html.find(".light-choice").removeClass("active");
          html.find(
            '.light-choice[data-light="none"]'
          ).addClass("active");

          return;
        }

        // Sinon, on applique le preset choisi.
        await applyLightPreset(preset);

        html.find(".light-choice").removeClass("active");
        button.classList.add("active");
      });
    },
    close: () => {}
  },
  {
    width: 460,
    height: "auto",
    resizable: false,
    classes: ["evil-light-picker"]
  }
);

dialogEditor.render(true);
}
