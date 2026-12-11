import test from 'node:test';
import assert from 'node:assert/strict';
const hooks = new Map();
globalThis.Hooks = {once: (name, fn) => hooks.set(name, fn), on: (name, fn) => hooks.set(name, fn)};
const { groupToolboxSettings } = await import('../scripts/options/main.mjs');

test('native world setting keeps its existing key, default and scope, no popup', () => {
  const registrations = [];
  globalThis.game = {settings: {register: (...args) => registrations.push(args)}};
  hooks.get('init')();
  assert.equal(registrations.length, 4);
  assert.deepEqual(registrations.slice(1).map(r=>[r[1],r[2].scope,r[2].config]), [["obsProfileState","world",false],["obsProfileBackup","world",false],["obsEnvironmentInitialized","world",false]]);
  const [namespace, key, config] = registrations[0];
  assert.equal(namespace, 'evil-toolbox'); assert.equal(key, 'obsAutoOwner');
  assert.equal(config.scope, 'world'); assert.equal(config.default, true);
  assert.equal(config.type, Boolean); assert.equal(config.config, true);
  assert.equal(typeof hooks.get('renderSettingsConfig'), 'function');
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
