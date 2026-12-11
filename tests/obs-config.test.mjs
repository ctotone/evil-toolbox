import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveObsAccount, isObsAutoOwnerEnabled } from '../scripts/obs-utils/config.mjs';
const obs = { id: 'b', name: 'OBS', isGM: false };
const obs1 = { id: 'a', name: 'OBS1', isGM: false };
const custom = { id: 'c', name: 'Stream', isGM: false };
const gm = { id: 'd', name: 'GM', isGM: true };
function context({ users = [obs1, obs, custom, gm], auto = true } = {}) {
  return { users: { contents: users }, settings: { get: (namespace, key) => {
    assert.equal(namespace, 'evil-toolbox'); assert.equal(key, 'obsAutoOwner'); return auto;
  } } };
}
test('exact OBS match wins over all other names', () => assert.deepEqual(resolveObsAccount(context()), { user: obs, source: 'exact' }));
test('OBS Utils designation is never consulted', () => {
  const ctx = context();
  Object.defineProperty(ctx, 'modules', {get() { throw new Error('No external lookup expected'); }});
  Object.defineProperty(ctx, 'settings', {get() { throw new Error('No external lookup expected'); }});
  assert.equal(resolveObsAccount(ctx).user, obs);
});
test('no alias, no case-insensitive or partial match', () => {
  assert.deepEqual(resolveObsAccount(context({users:[obs1,custom,{...obs,name:'obs'},{...obs,name:'OBS '},{...obs,name:'OBS2'}]})), {user:null,source:'missing'});
});
test('no users collection or account', () => {assert.equal(resolveObsAccount({}).source,'missing');assert.equal(resolveObsAccount(context({users:[]})).source,'missing');});
test('duplicate exact names do not select an arbitrary account', () => assert.deepEqual(resolveObsAccount(context({users:[obs,{...obs,id:'x'}]})), {user:null,source:'invalid'}));
test('GM with exact name not selected', () => assert.deepEqual(resolveObsAccount(context({users:[{...gm,name:'OBS'},obs1]})), {user:null,source:'invalid'}));
test('World boolean read', () => {assert.equal(isObsAutoOwnerEnabled(context()),true);assert.equal(isObsAutoOwnerEnabled(context({auto:false})),false);});
