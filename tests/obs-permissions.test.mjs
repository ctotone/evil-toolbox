import test from 'node:test';
import assert from 'node:assert/strict';
const hooks = new Map();
globalThis.Hooks = { on: (name, fn) => hooks.set(name, fn) };
globalThis.CONST = { DOCUMENT_OWNERSHIP_LEVELS: { INHERIT: -1, NONE: 0, LIMITED: 1, OBSERVER: 2, OWNER: 3 } };
const { isWorldActor, permissionUpdate, grantObsPermission, handleActorCreated, planGlobalOwner, grantGlobalOwner, addActorContextOption, confirmGlobalOwner } = await import('../scripts/obs-utils/permissions.mjs');
const OBS = {id:'obs-id',name:'OBS',isGM:false};
function actor(id='a', ownership={default:0, player:3}, flags={}) {
  return {id, ownership:{...ownership}, changes:[], ...flags, async update(delta) {
    this.changes.push(delta);
    for (const [k,v] of Object.entries(delta)) { assert.match(k,/^ownership\./); this.ownership[k.slice(10)] = v; }
    return this;
  }};
}
function ctx({actors=[actor()], users=[OBS], auto=true, gm=true, active=true}={}) {
  const map=new Map(actors.map(a=>[a.id,a]));
  return {user:{isGM:gm,isActiveGM:active}, actors:{contents:actors,get:id=>map.get(id)}, users:{contents:users}, settings:{get:()=>auto}, i18n:{localize:k=>k,format:(k,v)=>({k,...v})}};
}
const OWN=3, OBSERVE=2;
test('create hook registered; active GM grants Observer only to OBS and preserves others', async()=>{
  const c=ctx(); const a=c.actors.contents[0]; assert.ok(hooks.has('createActor'));
  assert.equal((await handleActorCreated(a,c)).status,'updated');
  assert.deepEqual(a.ownership,{default:0,player:3,'obs-id':2});
  assert.deepEqual(a.changes,[{'ownership.obs-id':2}]);
});
test('auto OFF, player, secondary GM and missing OBS do not mutate', async()=>{
  for(const options of [{auto:false},{gm:false},{active:false},{users:[{...OBS,name:'OBS1'}]},{users:[{...OBS,name:'obs'}]},{users:[OBS,{...OBS,id:'other'}]},{users:[{...OBS,isGM:true}]}]) {
    const c=ctx(options), a=c.actors.contents[0]; await handleActorCreated(a,c); assert.equal(a.changes.length,0);
  }
});
test('new imports and duplicates carrying Owner are set to Observer; existing actors are untouched',async()=>{
  const actors=[actor('pj'),actor('pnj'),actor('import',{default:0,'obs-id':3,other:3}),actor('existing',{default:0,'obs-id':3})];const c=ctx({actors});
  await Promise.all(actors.slice(0,3).map(a=>handleActorCreated(a,c)));
  assert.deepEqual(actors.map(a=>a.changes.length),[1,1,1,0]);
  assert.deepEqual(actors.map(a=>a.ownership['obs-id']),[2,2,2,3]);
  assert.deepEqual(actors[2].ownership,{default:0,'obs-id':2,other:3});
});
test('excludes packs, embedded, synthetic, invalid and non-World documents',async()=>{
  const actors=[actor('pack',{}, {pack:'test.pack'}), actor('compendium',{}, {inCompendium:true}), actor('parent',{}, {parent:{}}), actor('embedded',{}, {isEmbedded:true}),actor('token',{}, {isToken:true})];const c=ctx({actors});
  for(const a of [...actors,actor('other'),null]) {assert.equal(isWorldActor(a,c),false);await handleActorCreated(a,c);}
  assert.equal(actors.flatMap(a=>a.changes).length,0);
});
test('duplicate hook while update is in flight does not double write',async()=>{
  const c=ctx(),a=c.actors.contents[0];let release;const wait=new Promise(r=>release=r);const orig=a.update.bind(a);a.update=async d=>{await wait;return orig(d)};
  const first=handleActorCreated(a,c);const second=handleActorCreated(a,c);release();await Promise.all([first,second]);assert.equal(a.changes.length,1);
});
test('observer action works with automatic setting disabled and does not demote owners',async()=>{
  const c=ctx({auto:false}),a=c.actors.contents[0];await grantObsPermission(a,OBSERVE,c);assert.equal(a.ownership['obs-id'],2);
  a.ownership['obs-id']=3;assert.equal((await grantObsPermission(a,OBSERVE,c)).status,'unchanged');assert.equal(a.changes.length,1);
  for(const ownership of [{default:3},{default:3,'obs-id':-1},{default:2},{default:0,'obs-id':2}]) assert.equal(permissionUpdate(actor('x',ownership),OBS,OBSERVE),null);
  assert.deepEqual(permissionUpdate(actor('x',{default:3,'obs-id':0}),OBS,OBSERVE),{_id:'x','ownership.obs-id':2});
});
test('explicit owner even if owner inherited from default',()=>assert.deepEqual(permissionUpdate(actor('x',{default:3}),OBS,OWN),{_id:'x','ownership.obs-id':3}));
test('manual single action guards role, missing account, pack',async()=>{
  for(const options of [{gm:false},{users:[]},{actors:[actor('a',{}, {pack:'x'})]}]) {const c=ctx(options);await grantObsPermission(c.actors.contents[0],OBSERVE,c);assert.equal(c.actors.contents[0].changes.length,0);}
});
test('bulk action updates only actors needing explicit owner and preserves other entries',async()=>{
  const actors=[actor('a'),actor('b',{default:0,'obs-id':2,other:1}),actor('c',{default:3,'obs-id':3}),actor('p',{}, {pack:'x'})];const c=ctx({actors,auto:false});
  let calls=0;globalThis.Actor={implementation:{updateDocuments:async updates=>{calls++;return Promise.all(updates.map(({_id,...delta})=>c.actors.get(_id).update(delta)));}}};
  const result=await grantGlobalOwner(c);assert.equal(result.updated,2);assert.equal(result.total,3);assert.equal(calls,1);assert.deepEqual(actors[1].ownership,{default:0,'obs-id':3,other:1});
  assert.equal((await grantGlobalOwner(c)).status,'unchanged');assert.equal(calls,1);
});
test('bulk refuses missing account, non-GM or changed target',async()=>{
  globalThis.Actor={implementation:{updateDocuments:()=>{throw Error('unexpected update')}}};
  assert.equal((await grantGlobalOwner(ctx({users:[]}))).status,'missing');assert.equal((await grantGlobalOwner(ctx({gm:false}))).status,'ignored');assert.equal((await grantGlobalOwner(ctx(),'other')).status,'changedTarget');
});
test('V14 context menu registered on World actor directory only and invokes action on targeted entry',async()=>{
  const c=ctx({auto:false});globalThis.game=c;globalThis.ui={notifications:{info:()=>{},warn:()=>{},error:()=>{throw Error('unexpected error')}}};
  const items=[];assert.ok(hooks.has('getActorContextOptions'));addActorContextOption({collection:c.actors},items,c);addActorContextOption({collection:c.actors},items,c);assert.equal(items.length,1);
  const target={closest:()=>({dataset:{entryId:'a'}})};assert.equal(items[0].visible(target),true);await items[0].onClick({},target);assert.equal(c.actors.get('a').ownership['obs-id'],2);
  assert.equal(items[0].visible({closest:()=>null}),false);const other=[];addActorContextOption({collection:{}},other,c);assert.equal(other.length,0);
  const nongm=[];addActorContextOption({collection:c.actors},nongm,{...c,user:{isGM:false}});assert.equal(nongm.length,0);
});
test('bulk confirmation cancel does not write; confirm updates and reports',async()=>{
  const c=ctx();globalThis.game=c;let messages=[];globalThis.ui={notifications:{info:v=>messages.push(v),warn:v=>messages.push(v),error:v=>messages.push(v)}};
  let accept=false;globalThis.foundry={applications:{api:{DialogV2:{confirm:async()=>accept}}}};let writes=0;globalThis.Actor={implementation:{updateDocuments:async updates=>{writes++;return updates.map(u=>c.actors.get(u._id));}}};
  await confirmGlobalOwner();assert.equal(writes,0);accept=true;await confirmGlobalOwner();assert.equal(writes,1);assert.equal(messages.at(-1).updated,1);
});

test('automatic Observer is exact for new actors except the dedicated camera',async()=>{
  const actors=[actor('camera',{default:0,'obs-id':3},{flags:{'evil-toolbox':{obsCamera:true}}}),actor('pc',{default:0,'obs-id':3}),actor('observed',{default:0,'obs-id':2}),actor('npc',{default:0})];
  const c=ctx({actors});
  for(const a of actors) await handleActorCreated(a,c);
  assert.deepEqual(actors.map(a=>a.ownership['obs-id']),[3,2,2,2]);
  assert.deepEqual(actors.map(a=>a.changes.length),[0,1,0,1]);
});


test('new actors with inherited permissions receive explicit Observer without changing default', async()=>{
  const actors=[actor('owner-default',{default:3,other:1}),actor('inherit',{default:3,'obs-id':-1}),actor('observer-default',{default:2})];
  const c=ctx({actors});
  for(const a of actors) await handleActorCreated(a,c);
  assert.deepEqual(actors.map(a=>a.ownership),[{default:3,other:1,'obs-id':2},{default:3,'obs-id':2},{default:2,'obs-id':2}]);
});
test('manual Owner assigned after creation is not changed by ready or updateActor hooks',async()=>{
  const c=ctx(),a=c.actors.contents[0];
  await handleActorCreated(a,c);
  await a.update({'ownership.obs-id':3});
  assert.equal(hooks.has('ready'),false);
  assert.equal(hooks.has('updateActor'),false);
  assert.equal(a.ownership['obs-id'],3);
});
