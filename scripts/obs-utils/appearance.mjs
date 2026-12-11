import { PACKAGE_ID, resolveObsAccount } from "./config.mjs";
import { OBS_MODULE } from "./profile.mjs";

const PREFIX = "EVIL_TOOLBOX.OBSAppearance";
const NOTIFICATIONS = {
  obsNotificationsEnabled: true,
  obsNotificationVisible: 8,
  obsNotificationFade: 3,
  obsNotificationTail: 1,
  obsNotificationX: 0,
  obsNotificationY: 0
};
const CUSTOM_CSS = {
  obsCustomCssEnabled: true,
  obsCustomCss: `#smalltime-app .window-content { display: none; }
.editor-content { display: none; }
.split-button.vertical { display: none; }
.prosemirror .editor-container,
prose-mirror .editor-container { display: none; }`
};

export const OBS_NOTIFICATION_SETTINGS = Object.keys(NOTIFICATIONS);
export const OBS_CUSTOM_CSS_SETTINGS = Object.keys(CUSTOM_CSS);

export function registerAppearanceSettings() {
  const { NumberField, StringField } = foundry.data.fields;
  for (const [key, value] of Object.entries({ ...NOTIFICATIONS, ...CUSTOM_CSS })) {
    let type = Boolean;
    let input;
    if (typeof value === "number") {
      const offset = key === "obsNotificationX" || key === "obsNotificationY";
      type = new NumberField(offset ? { nullable: false, integer: true, step: 1 }
        : { nullable: false, min: 0, step: 0.001 });
    } else if (typeof value === "string") {
      type = new StringField({ nullable: false, blank: true, trim: false });
      input = (_field, config) =>
        foundry.applications.fields.createTextareaInput({ ...config, rows: 8 });
    }

    game.settings.register(PACKAGE_ID, key, {
      name: `${PREFIX}.${key}`,
      hint: `${PREFIX}.${key}Hint`,
      scope: "world",
      config: true,
      type,
      input,
      default: value
    });
  }
}

function appendStyle(id, css) {
  document.getElementById(id)?.remove();
  const style = document.createElement("style");
  style.id = id;
  style.textContent = css;
  document.head.append(style);
}

function applyNotifications(read) {
  const durationKeys = ["obsNotificationVisible", "obsNotificationFade", "obsNotificationTail"];
  const durations = durationKeys.map(key => read(key));
  const [visible, fade, tail] = durations;
  const total = Math.round((visible + fade + tail) * 1000);
  if (!durations.every(value => Number.isFinite(value) && value >= 0)
    || !Number.isSafeInteger(total) || total <= 0) {
    console.warn("Evil Toolbox | Invalid OBS notification durations; using Foundry defaults.");
    return;
  }

  const chatLog = globalThis.foundry?.applications?.sidebar?.tabs?.ChatLog;
  if (!Object.getOwnPropertyDescriptor(chatLog ?? {}, "NOTIFY_DURATION")?.writable
    || !Number.isFinite(chatLog.NOTIFY_DURATION)) return;

  const rawX = read("obsNotificationX");
  const rawY = read("obsNotificationY");
  const x = Number.isSafeInteger(rawX) ? rawX : 0;
  const y = Number.isSafeInteger(rawY) ? rawY : 0;
  // The native panel is relatively positioned. Move it without transforming
  // the panel or changing its place in either OBS Utils column.
  const horizontalOffset = x ? `left: ${x}px !important;` : "";
  const verticalOffset = y ? `top: ${y}px !important;` : "";
  const timing = fade === 0 ? "step-end" : "ease-in-out";

  chatLog.NOTIFY_DURATION = total;
  appendStyle("evil-toolbox-obs-notifications", `
    #chat-notifications {
      opacity: 1 !important;
      transition: none !important;
      ${horizontalOffset}
      ${verticalOffset}
    }
    #chat-notifications .chat-message {
      transition: none !important;
      animation: evilToolboxObsChatFade ${fade}s ${timing} ${visible}s both !important;
    }
    @keyframes evilToolboxObsChatFade {
      from { opacity: 1; }
      to { opacity: 0; }
    }
  `);
}

// Run once in the OBS game client. Reloading starts with Foundry's native timer
// and keeps settings changes from affecting notifications already displayed.
export function applyObsAppearance() {
  if (!/(?:^|\/)game\/?$/.test(globalThis.location?.pathname ?? "")
    || !game.modules?.get(OBS_MODULE)?.active) return;
  const { user } = resolveObsAccount();
  if (!user || user.id !== game.user?.id) return;

  const read = key => game.settings.get(PACKAGE_ID, key);
  const nativeNotifications = "showChatNotificationsOnCanvas";
  if (read("obsNotificationsEnabled") === true
    && game.settings.settings.has(`${OBS_MODULE}.${nativeNotifications}`)
    && game.settings.get(OBS_MODULE, nativeNotifications) === true) {
    applyNotifications(read);
  }

  if (read("obsCustomCssEnabled") === true) {
    const css = read("obsCustomCss");
    if (typeof css === "string" && css.trim()) appendStyle("evil-toolbox-obs-custom-css", css);
  }
}
