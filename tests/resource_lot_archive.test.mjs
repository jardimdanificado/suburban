import test from 'node:test';
import assert from 'node:assert/strict';
import {CityResourceCatalog} from '../js/city_resource_catalog.js';
import {CityStateGraph} from '../js/city_state.js';

function fixture(){
 const holder={id:1,accountId:'business:1',inventory:{sabao:0},incoming:{}};
 const city={minute:600,world:{map:new Uint8Array(1),revision:0},worldPort:{cityId:'archive-test'},citizens:[],buildings:[holder],events:[],ledger:[],currency:{price:n=>n},economy:{goods:{sabao:{label:'Sabão',price:300}},initialStock:{},produced:{},consumed:{},lost:{},recordGoods(){}}};
 city.resources=new CityResourceCatalog(city);city.resources.registerGood('sabao',{label:'Sabão',basePrice:300,derived:true});
 return {root:{city},city,holder};
}
const add=({city,holder},source={})=>{holder.inventory.sabao++;return city.resources.addLot(holder,'sabao',1,source);};
const sync=(source,mirror,root,revision,extra={})=>mirror.apply(structuredClone(source.encode(root,{stateRevision:revision,fieldTailPatches:true,...extra})));

test('resource provenance seals its own snapshot without freezing or sharing caller data',()=>{
 const f=fixture(),parents=[{lotId:'ancestor',quantity:1}],contamination=[{kind:'soil',amount:.2}];
 const lot=add(f,{parents,contamination});
 parents[0].quantity=9;contamination[0].amount=.9;
 assert.equal(lot.parents[0].quantity,1);assert.equal(lot.contamination[0].amount,.2);
 assert(Object.isFrozen(lot));assert(Object.isFrozen(lot.parents));assert(Object.isFrozen(lot.parents[0]));
 assert.throws(()=>{lot.parents[0].quantity=8;},TypeError);
});

test('changing transactions do not rediscover consumed immutable lot history',()=>{
 const f=fixture();for(let i=0;i<512;i++){add(f,{sourceId:i,contamination:[{kind:'soil',amount:.1}]});f.city.resources.consume(f.holder,'sabao',1);}
 const source=new CityStateGraph(),mirror=new CityStateGraph();sync(source,mirror,f.root,1);
 const retained=source.objects.size,packet=source.encode(f.root,{stateRevision:2,fieldTailPatches:true});mirror.apply(structuredClone(packet));
 assert.equal(packet.nodes.length,0);assert.equal(packet.removed.length,0);assert.equal(source.objects.size,retained);
 assert(source.lastEncodeVisited<60,`visited ${source.lastEncodeVisited} nodes in unchanged history`);
 assert.equal(Object.keys(mirror.objects.get(packet.rootId).city.resources.lots).length,512);
});

test('appends preserve IDs, nested aliases, genealogy and old packet contents',()=>{
 const f=fixture(),parent=add(f,{sourceId:'@source',contamination:[{kind:'soil',amount:.2}]}),child=add(f,{parents:[{lotId:parent.id,quantity:1}]});
 // Aliases precede the catalog in traversal, including a nested record.
 const root={alias:child,nestedAlias:child.parents[0],...f.root};
 const source=new CityStateGraph(),mirror=new CityStateGraph(),first=structuredClone(source.encode(root,{stateRevision:1,fieldTailPatches:true})),savedFirst=structuredClone(first);
 const view=mirror.apply(structuredClone(first)),copyParent=view.city.resources.lots[parent.id];
 assert.equal(view.alias,view.city.resources.lots[child.id]);assert.equal(view.nestedAlias,view.alias.parents[0]);
 const last=add(f,{parents:[{lotId:child.id,quantity:1}]});
 for(let revision=2;revision<6;revision++)sync(source,mirror,root,revision);
 assert.equal(view.city.resources.lots[parent.id],copyParent);assert.equal(view.alias,view.city.resources.lots[child.id]);assert.equal(view.nestedAlias,view.alias.parents[0]);
 assert.equal(view.city.resources.lots[last.id].parents[0].lotId,child.id);
 assert.deepEqual(first,savedFirst);assert.equal(copyParent.sourceId,'@source');
 assert.equal(source.objects.size,mirror.objects.size);
});

test('archive replacement, detachment and unversioned checkpoints collect only unreachable records',()=>{
 const f=fixture(),kept=add(f,{parents:[{lotId:'root',quantity:1}]}),dropped=add(f,{parents:[{lotId:'other',quantity:1}]});
 f.root.alias=kept;
 const source=new CityStateGraph(),mirror=new CityStateGraph();const view=sync(source,mirror,f.root,1),droppedId=source.ids.get(dropped),keptId=source.ids.get(kept);
 f.city.resources.lots={};sync(source,mirror,f.root,2);
 assert.equal(source.objects.has(droppedId),false);assert.equal(mirror.objects.has(droppedId),false);
 assert.equal(source.objects.get(keptId),kept);assert.equal(view.alias.parents[0].lotId,'root');
 f.city.resources.lots={[kept.id]:kept};sync(source,mirror,f.root,3);
 mirror.apply(structuredClone(source.encode(f.root)));
 const checkpoint=structuredClone(new CityStateGraph().encode(f.root));
 const restored=new CityStateGraph().apply(checkpoint);
 assert.equal(restored.alias,restored.city.resources.lots[kept.id]);assert.deepEqual(restored.city.resources.lots,f.city.resources.lots);
 delete f.root.alias;delete f.city.resources;
 sync(source,mirror,f.root,4);assert.equal(source.objects.has(keptId),false);assert.equal(mirror.objects.has(keptId),false);
});

test('reconciliation detects same-key replacement and untracked dictionary additions',()=>{
 const f=fixture(),lot=add(f,{sourceId:7}),source=new CityStateGraph(),mirror=new CityStateGraph();const view=sync(source,mirror,f.root,1);
 f.city.resources.lots[lot.id]={...structuredClone(lot),sourceId:8};
 f.city.resources.lots.legacy={id:'legacy',good:'sabao',quantity:1,parents:[],contamination:[]};
 sync(source,mirror,f.root,2,{reconcile:true});
 assert.equal(view.city.resources.lots[lot.id].sourceId,8);assert.equal(view.city.resources.lots.legacy.quantity,1);
 const packet=source.encode(f.root,{stateRevision:3,fieldTailPatches:true});mirror.apply(structuredClone(packet));assert.equal(packet.removed.length,0);
});

test('legacy checkpoints and imported ancestors enter the archive and survive later appends',()=>{
 const a=fixture(),parent=add(a,{sourceId:7}),child=add(a,{parents:[{lotId:parent.id,quantity:1}]});
 const manifest=a.city.resources.exportHolder(a.holder),b=fixture();b.city.worldPort.cityId='other';b.holder.inventory.sabao=2;
 assert(b.city.resources.importHolder(b.holder,manifest,'transfer:1'));
 const legacy=new CityStateGraph().encode(b.root),source=new CityStateGraph(),restored=source.apply(structuredClone(legacy)),mirror=new CityStateGraph();mirror.apply(structuredClone(legacy));
 restored.city.resources.sealProvenance();
 sync(source,mirror,restored,1);const packet=source.encode(restored,{stateRevision:2});mirror.apply(structuredClone(packet));
 assert.equal(packet.removed.length,0);assert(source.lastEncodeVisited<60);
 const catalog=restored.city.resources,holder=restored.city.buildings[0];holder.inventory.sabao++;
 const next=catalog.addLot(holder,'sabao',1,{parents:[{lotId:child.id,quantity:1}]});
 const view=sync(source,mirror,restored,3);
 assert.equal(view.city.resources.lots[next.id].parents[0].lotId,child.id);assert.equal(view.city.resources.lots[child.id].parents[0].lotId,parent.id);
 assert.equal(Object.keys(view.city.resources.lots).length,3);
});

test('a legacy mirror can encode locally and still receive mutations through shared aliases',()=>{
 const f=fixture(),parents=[{lotId:'parent',quantity:1}];
 f.city.resources.lots.legacy={id:'legacy',good:'sabao',quantity:2,parents,contamination:[]};f.root.sharedParents=parents;
 const upstream=new CityStateGraph(),local=new CityStateGraph();
 const view=local.apply(structuredClone(upstream.encode(f.root)));
 local.encode(view,{stateRevision:1});
 assert.equal(Object.isFrozen(view.sharedParents),false);assert.equal(Object.isFrozen(view.sharedParents[0]),false);
 parents[0].quantity=2;
 local.apply(structuredClone(upstream.encode(f.root)));
 assert.equal(view.sharedParents[0].quantity,2);assert.equal(view.sharedParents,view.city.resources.lots.legacy.parents);
});
