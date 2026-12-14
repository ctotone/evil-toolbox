import { PACKAGE_ID, OBS_ACCOUNT_NAME } from "../obs-utils/config.mjs";

export const RULER_KEY = "tokenRulerVisibility";
const standalone = "ghorin-no-token-dragruler";
const mode = () => game.settings.get(PACKAGE_ID, RULER_KEY);

export function registerTokenRuler() {
  const external = game.modules?.get(standalone)?.active;
  game.settings.register(PACKAGE_ID, RULER_KEY, {
    name: "EVIL_TOOLBOX.Ruler.Name",
    hint: "EVIL_TOOLBOX.Ruler.Hint",
    scope: "world", config: !external, type: String, default: "personal",
    choices: {
      off: "EVIL_TOOLBOX.Ruler.Off",
      personal: "EVIL_TOOLBOX.Ruler.Personal",
      native: "EVIL_TOOLBOX.Ruler.Native"
    },
    onChange: () => {
      if (globalThis.canvas?.ready) canvas.tokens.setAllRenderFlags({refreshState:true, refreshRuler:true});
    }
  });
}

// Match the animated/committed portion of Token._refreshRuler in Foundry V14.
function activeMovement(token) {
  const movement = token.document.movement;
  if (!movement?.showRuler) return null;
  if (["completed", "stopped"].includes(movement.state)
    && !token.animationContexts?.has(token.movementAnimationName)) return null;
  return movement;
}

export function installTokenRuler() {
  const Base = CONFIG.Token.rulerClass;
  if (!Base || game.modules.get(standalone)?.active) return;
  CONFIG.Token.rulerClass = class ToolboxTokenRuler extends Base {
    get isVisible() {
      const setting = mode();
      if (setting === "off" || !super.isVisible) return false;
      const user = game.user;
      if (setting === "native" || user.isGM) return true;
      if (user.name === OBS_ACCOUNT_NAME) return false;
      const token = this.token;
      if (token.isDragged || token._plannedMovement?.[user.id]) return true;
      const movement = activeMovement(token);
      if (movement) return movement.user?.id === user.id;
      // A shared owner hovering during someone else's drag must not see their preview.
      return !token.showRuler && token.document.isOwner;
    }

    refresh(data) {
      const user = game.user;
      if (mode() !== "personal" || user.isGM) return super.refresh(data);
      // Multiple users may plan for the same token. Keep only the local plan.
      const own = data.plannedMovement?.[user.id];
      const movement = activeMovement(this.token);
      const allowPath = movement ? movement.user?.id === user.id : this.token.document.isOwner;
      return super.refresh({
        ...data,
        passedWaypoints: allowPath ? data.passedWaypoints : [],
        pendingWaypoints: allowPath ? data.pendingWaypoints : [],
        plannedMovement: own ? {[user.id]:own} : {}
      });
    }
  };
}
