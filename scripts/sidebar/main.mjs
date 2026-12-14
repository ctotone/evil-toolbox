import { DIRECTOR_KEYS, directorContext, executeDirector, restoreSceneTracking } from "../obs-utils/director.mjs";
import { bindBoard, boardContext, playlistContext, registerBoard } from "./soundboard.mjs";
import { partyContext, executePartyAction } from "./party.mjs";
const TAB = "evil-toolbox";
const instances = new Set();
let scheduled = false;
let directorQueue = Promise.resolve();
let lastSceneId;

function queueDirectorAction(sceneId, action) {
  const run = directorQueue.then(() => {
    if (globalThis.canvas?.scene?.id === sceneId) return action();
  });
  directorQueue = run.catch(() => {});
  return run;
}

function refresh() {
  if (scheduled) return;
  scheduled = true;
  queueMicrotask(() => {
    scheduled = false;
    for (const app of instances) {
      if (app.rendered && (app.active || app.isPopout)) void app.render({force: false}).catch(err => console.error("evil-toolbox | Sidebar render", err));
    }
  });
}
// Register before core constructs ui and the Sidebar. Keep all existing tabs and order.
export function insertTab(tabs, key, descriptor, after = "actors") {
  const entries = Object.entries(tabs).filter(([id]) => id !== key);
  const index = entries.findIndex(([id]) => id === after);
  entries.splice(index === -1 ? entries.length : index + 1, 0, [key, descriptor]);
  return Object.fromEntries(entries);
}
Hooks.once("init", () => {
  registerBoard(refresh);
  const { AbstractSidebarTab } = foundry.applications.sidebar;
  const { HandlebarsApplicationMixin } = foundry.applications.api;
  class ToolboxSidebar extends HandlebarsApplicationMixin(AbstractSidebarTab) {
    static tabName = TAB;
    static DEFAULT_OPTIONS = { classes: ["evil-toolbox-sidebar"], window: { title: "EVIL_TOOLBOX.Director.Tab" } };
    static PARTS = { director: { template: "modules/evil-toolbox/templates/sidebar/toolbox.hbs", scrollable: [".evil-toolbox-sidebar-content"] } };
    async _prepareContext(options) {
      return { ...(await super._prepareContext(options)), ...directorContext(), partyActions: partyContext(),
        collapsed: this.collapsedSections, fx: boardContext(), favoriteLists: playlistContext() };
    }
    async _onRender(context, options) {
      await super._onRender(context, options);
      instances.add(this);
      const root = this.element.querySelector(".evil-toolbox-sidebar-content");
      if (!root || root.dataset.bound) return;
      root.dataset.bound = "true";
      this.collapsedSections ??= {};
      for (const section of root.querySelectorAll("details[data-section]")) {
        section.addEventListener("toggle", () => {
          if (section.isConnected) this.collapsedSections[section.dataset.section] = !section.open;
        });
      }
      bindBoard(root);
      const run = async (control, action, value) => {
        if (control.disabled || this._directorBusy) return;
        this._directorBusy = true;
        control.disabled = true;
        try {
          await queueDirectorAction(globalThis.canvas?.scene?.id, () => executeDirector(action, value));
        }
        catch (error) { ui.notifications.warn(error.message); console.warn("evil-toolbox | Director action", error); }
        finally { this._directorBusy = false; control.disabled = false; refresh(); }
      };
      root.addEventListener("click", e => {
        const btn = e.target.closest("button[data-director]");
        if (!btn || !root.contains(btn)) return;
        e.preventDefault();
        void run(btn, btn.dataset.director, btn.dataset.value);
      });
      root.addEventListener("click", e => {
        const btn = e.target.closest("button[data-party-action]");
        if (!btn || !root.contains(btn) || btn.disabled) return;
        e.preventDefault();
        btn.disabled = true;
        void executePartyAction(btn.dataset.partyAction).catch(error => {
          console.warn("evil-toolbox | Party action", error);
          ui.notifications.error(error?.message ?? game.i18n.localize("EVIL_TOOLBOX.Party.Error"));
        }).finally(() => { btn.disabled = false; refresh(); });
      });
      root.addEventListener("change", e => {
        if (e.target.matches("select[data-director='player']")) void run(e.target, "player", e.target.value);
      });
    }
    _onActivate() { super._onActivate(); refresh(); }
    _onClose(options) { instances.delete(this); super._onClose(options); }
  }
  if (!CONFIG.ui.sidebar?.TABS || CONFIG.ui[TAB]) {
    console.error("evil-toolbox | Native sidebar registration unavailable or duplicate");
    return;
  }
  // The CONFIG.ui ordering is significant: build our child before the Sidebar.
  CONFIG.ui = insertTab(CONFIG.ui, TAB, ToolboxSidebar);
  CONFIG.ui.sidebar.TABS = insertTab(CONFIG.ui.sidebar.TABS, TAB, { gmOnly: true, icon: "fa-solid fa-screwdriver-wrench", tooltip: "EVIL_TOOLBOX.Director.Tab" });
});
Hooks.once("ready", refresh);
Hooks.on("canvasReady", canvas => {
  const sceneId = canvas.scene?.id;
  if (!game.user?.isActiveGM || !sceneId || sceneId === lastSceneId) return;
  lastSceneId = sceneId;
  void queueDirectorAction(sceneId, () => restoreSceneTracking())
    .catch(error => console.warn("evil-toolbox | Scene tracking restore", error));
});
Hooks.on("obs-utils.director.stateChanged", refresh);
Hooks.on("updateSetting", setting => {
  if (typeof setting?.key === "string" && setting.key.startsWith("obs-utils.") && DIRECTOR_KEYS.has(setting.key.slice(10))) refresh();
});
for (const hook of ["canvasReady", "canvasTearDown", "combatStart", "createCombat", "updateCombat", "deleteCombat", "createUser", "updateUser", "deleteUser"]) Hooks.on(hook, refresh);
Hooks.on("updateScene", scene => { if (scene.id === globalThis.canvas?.scene?.id) refresh(); });
for (const hook of ["createToken", "deleteToken"]) Hooks.on(hook, token => { if (token.parent?.id === globalThis.canvas?.scene?.id) refresh(); });
Hooks.on("updateToken", (token, changes) => { if ("name" in changes && token.parent?.id === globalThis.canvas?.scene?.id) refresh(); });
