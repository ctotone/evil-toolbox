import { closeSharedMedia } from "./close-media.mjs";
import { resetFog } from "./reset-fog.mjs";
import { openPrivateMessages } from "./private-messages.mjs";
import { pullPlayers } from "./pull-players.mjs";
import { openGMConsole } from "./console-mj.mjs";
import { playLightning } from "./lightning.mjs";
import { setVolumes } from "./volumes.mjs";
import { stopMusic } from "./stop-music.mjs";
import { playTickTock } from "./tick-tock.mjs";
import { openWeather } from "./weather.mjs";
import { openVisuals } from "./visuals.mjs";
import { openLightPicker } from "./light-picker.mjs";
import { openCharacterSheet } from "./character-sheet.mjs";

export const macroApi = Object.freeze({
  resetFog,
  openPrivateMessages,
  pullPlayers,
  openGMConsole,
  playLightning,
  setVolumes,
  stopMusic,
  playTickTock,
  openWeather,
  openVisuals,
  openLightPicker,
  openCharacterSheet,
  closeSharedMedia,
});

export function registerMacroApi(context = game) {
  const module = context.modules.get("evil-toolbox");
  if (!module) return;
  module.api = { ...(module.api ?? {}), ...macroApi };
}

if (globalThis.Hooks) Hooks.once("init", () => registerMacroApi());
