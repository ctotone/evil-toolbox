// Evilbram Toolbox — FX - Éclair. Source: Macro.LD2NW8dH1bXhpGx7.
export async function playLightning() {
// FX Éclair — Foundry VTT v14
// Effet visuel générique + tonnerre choisi dans le compendium
// "Audio - Soundboard / Bruitages" du module Evilbram Toolbox.

if (!game.user.isGM) return;

const MODULE_PACK_ID = "evil-toolbox.soundboard-sfx";
const THUNDER_PLAYLIST_NAME = "Bruitages";

const MIN_FLASHES = 1;
const MAX_FLASHES = 4;
const MIN_FLASH_DURATION = 90;
const MAX_FLASH_DURATION = 220;
const MIN_PAUSE_BETWEEN_FLASHES = 50;
const MAX_PAUSE_BETWEEN_FLASHES = 170;
const MIN_THUNDER_DELAY = 100;
const MAX_THUNDER_DELAY = 700;
const LOCK_KEY = "evilbram_lightning_running";

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFrom(array) {
  return array[Math.floor(Math.random() * array.length)];
}

function normalizeLabel(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

async function getThunderSounds() {
  const pack = game.packs.get(MODULE_PACK_ID);

  if (!pack) {
    throw new Error(
      `Compendium audio introuvable : ${MODULE_PACK_ID}`
    );
  }

  const playlists = await pack.getDocuments();
  const playlist = playlists.find(
    p => normalizeLabel(p.name) === normalizeLabel(THUNDER_PLAYLIST_NAME)
  );

  if (!playlist) {
    throw new Error(
      `Playlist introuvable dans le compendium : ${THUNDER_PLAYLIST_NAME}`
    );
  }

  const matches = (playlist.sounds ?? []).filter(sound => {
    const name = normalizeLabel(sound.name);

    const hasFx = name.includes("fx");
    const hasCoup = name.includes("coup");
    const hasThunderWord =
      name.includes("tonerre") ||
      name.includes("tonnerre");
    const hasNumber = /(?:^| )(1|2|3|4)(?: |$)/.test(name);

    return hasFx && hasCoup && hasThunderWord && hasNumber;
  });

  if (matches.length !== 4) {
    const diagnostic = (playlist.sounds ?? [])
      .filter(sound => {
        const name = normalizeLabel(sound.name);
        return name.includes("coup") || name.includes("tonerre") || name.includes("tonnerre");
      })
      .map(sound => sound.name)
      .join(" | ");

    throw new Error(
      `Attendu 4 coups de tonnerre dans "${playlist.name}", trouvé ${matches.length}. ` +
      `Candidats détectés : ${diagnostic || "aucun"}`
    );
  }

  return matches;
}

async function playRandomThunder() {
  const sounds = await getThunderSounds();
  const sound = randomFrom(sounds);

  if (!sound?.path) {
    throw new Error("Le son de tonnerre sélectionné ne possède aucun chemin audio.");
  }

  console.info("Evilbram Toolbox | Coup de tonnerre sélectionné", {
    playlist: sound.parent?.name,
    sound: sound.name,
    path: sound.path,
    volume: sound.volume,
    channel: sound.channel
  });

  await game.audio.play(
    sound.path,
    {
      context: game.audio.interface
    }
  );
}

async function setLightningState(scene) {
  await scene.update({
    "environment.globalLight.enabled": 1,
    "environment.globalLight.bright": true,
    "environment.globalLight.color": "#dcecff",
    "environment.globalLight.alpha": 0.95,
    "environment.globalLight.luminosity": 1,
    "environment.globalLight.saturation": -1,
    "environment.globalLight.contrast": 0.15,
    "environment.darknessLevel": 0
  });
}

async function restoreEnvironment(scene, originalEnvironment) {
  await scene.update({ environment: originalEnvironment });
}

async function playLightningEffect(scene) {
  const originalEnvironment = foundry.utils.deepClone(
    scene.toObject().environment
  );

  const flashCount = randomInt(MIN_FLASHES, MAX_FLASHES);
  const thunderDelay = randomInt(MIN_THUNDER_DELAY, MAX_THUNDER_DELAY);

  const thunderPromise = (async () => {
    await wait(thunderDelay);
    await playRandomThunder();
  })();

  try {
    for (let i = 0; i < flashCount; i++) {
      const flashDuration = randomInt(
        MIN_FLASH_DURATION,
        MAX_FLASH_DURATION
      );

      const pauseDuration = randomInt(
        MIN_PAUSE_BETWEEN_FLASHES,
        MAX_PAUSE_BETWEEN_FLASHES
      );

      await setLightningState(scene);
      await wait(flashDuration);
      await restoreEnvironment(scene, originalEnvironment);

      if (i < flashCount - 1) {
        await wait(pauseDuration);
      }
    }

    await thunderPromise;
  } finally {
    await restoreEnvironment(scene, originalEnvironment);
  }
}

const scene = canvas.scene;

if (!scene) {
  ui.notifications.error("Aucune scène active trouvée.");
  return;
}

if (globalThis[LOCK_KEY]) return;
globalThis[LOCK_KEY] = true;

try {
  await playLightningEffect(scene);
} catch (err) {
  console.error(err);
  ui.notifications.error(
    err?.message ?? "Erreur pendant l'effet d'éclair."
  );
} finally {
  globalThis[LOCK_KEY] = false;
}
}
