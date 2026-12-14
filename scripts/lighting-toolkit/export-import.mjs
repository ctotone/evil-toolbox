import { FEATURE_ID } from "./constants.mjs";
import { presetFromAmbientLight, ambientLightDataForPlacement } from "./presets.mjs";

export async function exportControlledAmbientLight() {
  if (!game.user?.isGM) return ui.notifications.warn(game.i18n.localize("EVIL_LIGHT_TOOLKIT.GmOnly"));
  const controlled = canvas?.lighting?.controlled ?? [];
  if (controlled.length !== 1) return ui.notifications.warn(game.i18n.localize("EVIL_LIGHT_TOOLKIT.SelectOneLight"));

  const document = controlled[0].document;
  const preset = presetFromAmbientLight(document);
  const filename = `${preset.id}.json`;

  foundry.utils.saveDataToFile(
    JSON.stringify(preset, null, 2),
    "application/json",
    filename
  );

  ui.notifications.info(game.i18n.localize("EVIL_LIGHT_TOOLKIT.ExportReady"));
  return preset;
}

export async function activatePresetForDrawing(preset) {
  if (!game.user?.isGM) return ui.notifications.warn(game.i18n.localize("EVIL_LIGHT_TOOLKIT.GmOnly"));

  const Palette = foundry.applications.sheets.palette.AmbientLightPalette;
  const createData = ambientLightDataForPlacement(preset);

  delete createData._id;
  delete createData.x;
  delete createData.y;
  delete createData.name;

  await game.settings.set("core", Palette.SETTING_KEY, createData);
  ui.controls?.render({ parts: ["tools"] });
  ui.placeablesPalette?.render({ preset: createData, preservePlacement: true });
  return createData;
}

export function bindToolkitAmbientLightToViewedLevel(document) {
  const presetId = document?.flags?.[FEATURE_ID]?.presetId;
  if (!presetId) return;

  // Respect an explicit level assignment, for example when duplicating an
  // already-bound toolkit light. Empty/unset levels are placement context.
  const assignedLevels = document.levels;
  if (assignedLevels instanceof Set && assignedLevels.size) return;
  if (Array.isArray(assignedLevels) && assignedLevels.length) return;

  const scene = document.parent ?? globalThis.canvas?.scene;
  if (!scene || (globalThis.canvas?.scene && scene !== globalThis.canvas.scene)) return;

  const viewedLevelId = game.user?.viewedLevel ?? null;
  const viewedLevel = (viewedLevelId ? scene.levels?.get?.(viewedLevelId) : null)
    ?? scene.levels?.find?.(level => level.isView)
    ?? null;

  if (!viewedLevel?.id) return;

  const update = { levels: [viewedLevel.id] };

  // Presets currently use elevation 0. Clamp it into the viewed level's
  // elevation band so a light on an upper/lower floor also has a coherent
  // physical elevation.
  const elevation = Number(document.elevation);
  if (Number.isFinite(elevation) && typeof viewedLevel.clampElevation === "function") {
    update.elevation = viewedLevel.clampElevation(elevation);
  }

  document.updateSource(update);
}

export async function placePresetAtCoordinates(preset, { x, y } = {}) {
  if (!game.user?.isGM) return ui.notifications.warn(game.i18n.localize("EVIL_LIGHT_TOOLKIT.GmOnly"));

  const scene = canvas?.scene;
  if (!scene) return ui.notifications.warn(game.i18n.localize("EVIL_LIGHT_TOOLKIT.NoScene"));
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error("Invalid canvas coordinates.");

  const data = ambientLightDataForPlacement(preset, { x, y });
  return scene.createEmbeddedDocuments("AmbientLight", [data]);
}
