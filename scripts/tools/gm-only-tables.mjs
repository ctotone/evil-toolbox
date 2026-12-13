// Compatible with GM Only Tables 1.1.1 (Kergalli, MIT). See THIRD_PARTY_NOTICES.md.
const SCOPE = "gm-only-tables";
const PREFIX = "EVIL_TOOLBOX.Tables";
// getFlag/setFlag reject inactive module scopes. Keep the original data path
// so switching back to the standalone module also preserves explicit false.
const restricted = table => Boolean(table?.flags?.[SCOPE]?.gmOnly);

export async function savePrivacy(table, checked) {
  await table.update({ ["flags." + SCOPE + ".gmOnly"]: checked }, { render: false });
  if (restricted(table) !== checked) throw new Error("Table privacy update was not applied");
}

export function renderPrivacy(app, html) {
  const table = app.document;
  const root = html?.querySelector ? html : html?.[0];
  if (!game.user.isGM || table?.documentName !== "RollTable" || !root
    || root.querySelector("[data-evil-table-privacy], #gm-only-checkbox")) return;
  const anchor = root.querySelector('[name="displayRoll"]')?.closest(".form-group");
  const tab = root.querySelector('.tab[data-tab="summary"], .tab[data-tab="description"]');
  const fallback = root.querySelector('input[name="name"]')?.closest(".form-group");
  if (!anchor && !tab && !fallback) return;

  const doc = root.ownerDocument;
  const group = doc.createElement("div");
  group.className = "form-group";
  group.dataset.evilTablePrivacy = "";
  const label = doc.createElement("label");
  label.textContent = game.i18n.localize(PREFIX + ".GMOnly");
  const box = doc.createElement("input");
  box.type = "checkbox";
  box.id = app.id + "-evil-table-privacy";
  label.htmlFor = box.id;
  box.checked = restricted(table);
  box.disabled = !app.isEditable || !table.isOwner || Boolean(table.compendium?.locked);
  box.addEventListener("change", async event => {
    event.stopPropagation();
    if (box.disabled) return;
    box.disabled = true;
    try {
      await savePrivacy(table, box.checked);
    } catch (error) {
      console.error("evil-toolbox | Table privacy", error);
      ui.notifications.error(game.i18n.localize(PREFIX + ".SaveError"));
    } finally {
      box.checked = restricted(table);
      box.disabled = false;
    }
  });
  group.append(label, box);
  if (anchor) anchor.after(group);
  else if (tab) tab.append(group);
  else fallback.after(group);
}

export function protectDraw(message, data, options) {
  const id = message.flags?.core?.RollTable ?? data.flags?.core?.RollTable ?? data.flags?.["core.RollTable"];
  if (!id) return;
  try {
    if (!restricted(game.tables.get(id))) return;
    const whisper = game.users.filter(user => user.isGM).map(user => user.id);
    // An empty recipient list means public in Foundry.
    if (!whisper.length) throw new Error("No GM recipient");
    message.updateSource({ whisper, blind: true });
    if (options) options.chatBubble = false;
  } catch (error) {
    console.error("evil-toolbox | Table message blocked", error);
    ui.notifications.error(game.i18n.localize(PREFIX + ".Blocked"));
    return false;
  }
}

export function registerTablePrivacy() {
  if (game.modules.get(SCOPE)?.active) return;
  Hooks.on("renderRollTableSheet", renderPrivacy);
  Hooks.on("renderRollTableSheet5e", renderPrivacy);
  Hooks.on("preCreateChatMessage", protectDraw);
}

Hooks.once("init", registerTablePrivacy);
