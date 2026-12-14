import test from 'node:test';
import assert from 'node:assert/strict';
import { initializePortraitsClient } from '../scripts/options/portraits.mjs';
const hooks = new Map();
globalThis.Hooks = {once: (name, fn) => hooks.set(name, fn), on: (name, fn) => hooks.set(name, fn)};
const { groupToolboxSettings } = await import('../scripts/options/main.mjs');
const registrations = [];

test('native world setting keeps its existing key, default and scope, no popup', () => {
  globalThis.game = {settings: {register: (...args) => registrations.push(args), registerMenu() {}}};
  class Field {
    constructor(options) { this.options = options; }
  }
  globalThis.foundry = {data: {fields: {NumberField: Field, StringField: Field}}, applications: {sheets: {SceneConfig: class {}}}};
  hooks.get('init')();
  assert.equal(registrations.length, 17);
  const ruler = registrations.find(([,key]) => key === "tokenRulerVisibility")[2];
  assert.equal(ruler.scope, "world");
  assert.equal(ruler.default, "personal");
  assert.deepEqual(Object.keys(ruler.choices), ["off", "personal", "native"]);
  assert.deepEqual(registrations.slice(1, 4).map(r=>[r[1],r[2].scope,r[2].config]), [["obsProfileState","world",false],["obsProfileBackup","world",false],["obsEnvironmentInitialized","world",false]]);
  const [namespace, key, config] = registrations[0];
  assert.equal(namespace, 'evil-toolbox'); assert.equal(key, 'obsAutoOwner');
  assert.equal(config.scope, 'world'); assert.equal(config.default, true);
  assert.equal(config.type, Boolean); assert.equal(config.config, true);
  assert.equal(typeof hooks.get('renderSettingsConfig'), 'function');
});

test('Ginzzzu initializes missing browser preferences once and preserves explicit defaults', async () => {
  const moduleId = 'ginzzzu-portraits';
  const font = moduleId + '.portraitNameFontSize';
  const dock = moduleId + '.npcDockCollapsed';
  const fields = new Map([
    [font, {scope: 'client', default: 25}],
    [dock, {scope: 'client', default: false}]
  ]);
  const values = new Map();
  const g = {
    user: {isGM: false},
    modules: new Map([[moduleId, {active: true, version: '2.4.0'}]]),
    settings: {
      settings: fields,
      storage: new Map([['client', {getItem: key => values.get(key) ?? null}]]),
      get: (namespace, key) => values.get(namespace + '.' + key),
      set: async (namespace, key, value) => values.set(namespace + '.' + key, value)
    }
  };
  await initializePortraitsClient(g);
  assert.equal(values.get(font), 10);
  assert.equal(values.get(dock), true);
  values.set(font, 18);
  values.set(dock, false);
  await initializePortraitsClient(g);
  assert.equal(values.get(font), 18);
  assert.equal(values.get(dock), false);
  values.clear();
  values.set(dock, false);
  await initializePortraitsClient(g);
  assert.equal(values.get(font), 10);
  assert.equal(values.get(dock), false);
});

function appearanceClient({
  path = '/foundry/game', account = 'obs', active = true, nativeNotifications = true,
  changes = {}
} = {}) {
  const styles = new Map();
  class ChatLog {
    static NOTIFY_DURATION = 5000;
  }
  const settings = new Map(registrations.map(([, key, config]) => [key, config.default]));
  for (const [key, value] of Object.entries(changes)) settings.set(key, value);

  globalThis.location = {pathname: path};
  globalThis.foundry = {applications: {sidebar: {tabs: {ChatLog}}}};
  globalThis.document = {
    getElementById: id => styles.get(id),
    createElement: () => ({remove() { styles.delete(this.id); }}),
    head: {append: style => styles.set(style.id, style)}
  };
  globalThis.game = {
    user: {id: account},
    users: {contents: [{id: 'obs', name: 'OBS', isGM: false}]},
    modules: new Map([['obs-utils', {active}]]),
    settings: {
      settings: new Map([['obs-utils.showChatNotificationsOnCanvas', {}]]),
      get: (namespace, key) => namespace === 'obs-utils' ? nativeNotifications : settings.get(key)
    }
  };
  hooks.get('ready')();
  return {styles, ChatLog};
}

test('OBS game applies the 8/3/1 timing with no offset by default', () => {
  const {styles, ChatLog} = appearanceClient();
  assert.equal(ChatLog.NOTIFY_DURATION, 12000);
  assert.deepEqual([...styles.keys()], ['evil-toolbox-obs-notifications', 'evil-toolbox-obs-custom-css']);
  const css = styles.get('evil-toolbox-obs-notifications').textContent;
  assert.match(css, /3s ease-in-out 8s both/);
  assert.doesNotMatch(css, /(?:left|top):/);
});

test('a saved CSS opt-out overrides the default', () => {
  const {styles} = appearanceClient({changes: {obsCustomCssEnabled: false}});
  assert.deepEqual([...styles.keys()], ['evil-toolbox-obs-notifications']);
});

test('instant fade, signed offsets and custom CSS use separate styles in order', () => {
  const changes = {
    obsNotificationFade: 0, obsNotificationX: -20, obsNotificationY: 15,
    obsCustomCssEnabled: true
  };
  const {styles, ChatLog} = appearanceClient({changes});
  assert.equal(ChatLog.NOTIFY_DURATION, 9000);
  assert.deepEqual([...styles.keys()], ['evil-toolbox-obs-notifications', 'evil-toolbox-obs-custom-css']);
  const css = styles.get('evil-toolbox-obs-notifications').textContent;
  assert.match(css, /0s step-end 8s both/);
  assert.match(css, /left: -20px !important/);
  assert.match(css, /top: 15px !important/);
  assert.match(styles.get('evil-toolbox-obs-custom-css').textContent, /#smalltime-app/);
  hooks.get('ready')();
  assert.equal(styles.size, 2);
});

test('a negative Y moves the native panel up without changing X', () => {
  const {styles} = appearanceClient({changes: {obsNotificationY: -80}});
  const css = styles.get('evil-toolbox-obs-notifications').textContent;
  assert.match(css, /top: -80px !important/);
  assert.doesNotMatch(css, /left:/);
});

test('CSS remains independent of native notifications and the Toolbox switch', () => {
  const cases = [
    {nativeNotifications: false},
    {changes: {obsNotificationsEnabled: false}},
    {changes: {obsNotificationVisible: 0, obsNotificationFade: 0, obsNotificationTail: 0}}
  ];
  for (const config of cases) {
    const changes = {...config.changes, obsCustomCssEnabled: true};
    const {styles, ChatLog} = appearanceClient({...config, changes});
    assert.equal(ChatLog.NOTIFY_DURATION, 5000);
    assert.deepEqual([...styles.keys()], ['evil-toolbox-obs-custom-css']);
  }
});

test('no timing or CSS changes on stream, other users or without OBS Utils', () => {
  for (const config of [{path: '/foundry/stream'}, {account: 'player'}, {account: 'gm'}, {active: false}]) {
    const {styles, ChatLog} = appearanceClient({...config, changes: {obsCustomCssEnabled: true}});
    assert.equal(ChatLog.NOTIFY_DURATION, 5000);
    assert.equal(styles.size, 0);
  }
});

// Minimal DOM fixture to verify moving the original field, not replacing it.
function fixture() {
  const doc = {createElement: tag => new Element(tag)};
  class Element {
    constructor(tag) { this.tag = tag; this.children = []; this.parentElement = null; this.dataset = {}; this.ownerDocument = doc; }
    detach(node) { if (node.parentElement) node.parentElement.children.splice(node.parentElement.children.indexOf(node), 1); }
    append(...nodes) { for (const n of nodes) { this.detach(n); n.parentElement = this; this.children.push(n); } }
    insertBefore(node, anchor) { this.detach(node); this.children.splice(this.children.indexOf(anchor), 0, node); node.parentElement = this; }
    addEventListener(name, fn) { this[name] = fn; }
    closest(selector) { return selector === '.form-group' ? this.parentElement : null; }
  }
  const parent = new Element('section'); const group = new Element('div'); const input = new Element('input');
  input.checked = false; group.append(input); parent.append(group);
  const root = {querySelector: selector => selector === '[name="evil-toolbox.obsAutoOwner"]' ? input : null};
  return {root, parent, group, input};
}
const gm = {user:{isGM:true}, users:{contents:[{name:'OBS',isGM:false}]}, i18n:{localize:k=>k}};
test('fieldset groups the original native control and repeated render does not nest it', () => {
  const {root, parent, group, input} = fixture();
  groupToolboxSettings(root, gm);
  const fieldset = parent.children[0];
  assert.equal(fieldset.tag, 'fieldset'); assert.equal(fieldset.dataset.evilToolboxCategory, 'obs');
  assert.equal(fieldset.children[0].tag, 'legend'); assert.equal(fieldset.children[2], group);
  assert.equal(group.children[0], input); assert.equal(input.checked,false);
  groupToolboxSettings(root, gm); assert.equal(parent.children.length,2); assert.equal(fieldset.children.length,4);
  const profile = parent.children[1]; assert.equal(profile.dataset.evilToolboxCategory,"obs-profile");
  assert.deepEqual(profile.children.slice(2).map(row=>row.children[0].type),["button","button"]);
});
test('no grouping for non-GM or absent native field', () => {
  const {root,parent,group} = fixture(); groupToolboxSettings(root,{...gm,user:{isGM:false}});
  assert.equal(parent.children[0],group); groupToolboxSettings({querySelector:()=>null},gm);
});
