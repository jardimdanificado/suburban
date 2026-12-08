import test from 'node:test';
import assert from 'node:assert/strict';
import {CityResourceCatalog,resourceGood} from '../js/city_resource_catalog.js';
import {CityResourceExtraction} from '../js/city_resource_extraction.js';
import {CityNature} from '../js/city_nature.js';
import {CityFauna} from '../js/city_fauna.js';
import {NATURAL_PLANTS} from '../js/plant_catalog.js';
import {setup,ensureBusiness,finishShipment,totalMoney} from './helpers/city.mjs';
import {CityStateGraph,bindCityState} from '../js/city_state.js';
import {productionPlan} from '../js/city_production_planner.js';

function fixture(){
 let next=1;const city={minute:600,id:'test',worldPort:{cityId:'world:test-city'},world:{width:128,height:128,seed:17,revision:1,getTile:()=>0,hasSidewalk:()=>false},citizens:[],buildings:[],accounts:new Map(),occupied:new Set(),development:{plots:[],projects:[]},lighting:{sites:new Map()},furniture:{benches:[]},politics:{policy:{},officeHolder:()=>false},justice:{policies:{penalCode:{unlicensedTreeFelling:{criminal:false}}}},currency:{price:n=>Math.round(n)},history:{},structureRevision:0};
 city.log=()=>({id:next++});city.createEntity=data=>({id:next++,destroyed:false,...data});city.building=id=>city.buildings.find(b=>b.id===id);city.walkable=()=>true;city.findPath=(from,to)=>[{x:to.x,y:to.y}];city.society={citizen:id=>city.citizens.find(c=>c.id===id)};
 city.economy={goods:{madeira:{label:'Madeira',price:180},sementes:{label:'Sementes',price:10},ervas:{label:'Ervas',price:200},resina:{label:'Látex',price:200},milho:{label:'Milho',price:100}},initialStock:{sementes:10},produced:{madeira:0},consumed:{sementes:0,milho:0},lost:{sementes:0},demands:[],businesses:city.buildings,recordGoods:()=>({id:next++}),buySeeds:()=>{},transferGoods:()=>false};city.logistics={shipments:[],capacity:()=>24,transportLimit:()=>24};
 city.nature=new CityNature(city);city.fauna=new CityFauna(city);city.resources=new CityResourceCatalog(city);city.extraction=new CityResourceExtraction(city);return city;
}
function firm(city,type,x=10,y=10){const b={id:100+city.buildings.length,type,active:true,door:{x,y},entity:{destroyed:false,properties:{name:type}},inventory:{madeira:0,sementes:0,ervas:0,resina:0,milho:20},incoming:{},inventoryCapacity:200,workers:[],wage:1,balance:100000,seedStock:4,accountId:`business:${city.buildings.length}`};city.buildings.push(b);return b;}
function worker(city,b){const c={id:1000+city.citizens.length,entity:{x:b.door.x,y:b.door.y,destroyed:false,properties:{name:'Coletor'}},inventory:{},inventoryCapacity:24,incoming:{},skills:{agriculture:100,care:100,medicine:100},jobId:b.id,targetId:b.id,task:'work',path:[],needs:{energy:100},businessIds:[]};city.citizens.push(c);b.workers.push(c.id);return c;}
function step(city,b,c){city.minute++;city.extraction.work(b,c);if(c.path.length){const target=c.path.at(-1);c.entity.x=target.x;c.entity.y=target.y;c.path=[];}}
function collect(city,b,c,good,quantity=1){const buyer=firm(city,'bakery',20,20),order=city.extraction.request({buildingId:buyer.id,good,quantity});city.minute=Math.ceil(city.minute/10)*10;city.extraction.minute();for(let i=0;i<100&&!(b.inventory[good]>0);i++)step(city,b,c);return order;}

test('material identity is stable, catalog discovery is lazy, and legacy fallback is not a source',()=>{
 const city=fixture();city.nature.spawn(12,12,'mango',{mature:true});const legacy={id:999,species:'invalid',entity:{properties:{name:'Árvore antiga'}},x:25,y:25};city.nature.normalizePlantSpecies(legacy);assert.equal(legacy.speciesVerified,false);city.nature.plants.set(999,{...legacy,stage:'mature'});
 const before=Object.keys(city.economy.goods).length,available=city.resources.availableMaterials();assert(available.some(m=>m.species==='mango'&&m.part==='wood'));assert(!available.some(m=>m.species==='tropical_almond'));assert.equal(Object.keys(city.economy.goods).length,before);
 const id=city.resources.material('plant','mango','wood');assert.equal(id,resourceGood('plant','mango','wood'));assert.notEqual(id,city.resources.material('plant','guava','wood'));assert.equal(city.resources.material('animal','vaca','eggs'),null);
});

test('specific wood demand routes a paid worker, cuts once, replants and carries before unload',()=>{
 const city=fixture(),b=firm(city,'forestry'),c=worker(city,b),tree=city.nature.spawn(14,14,'mango',{mature:true}),good=city.resources.material('plant','mango','wood'),wood=NATURAL_PLANTS.mango.wood;
 const order=collect(city,b,c,good,1);assert(tree.entity.destroyed);assert.equal(city.nature.plants.has(tree.id),false);assert.equal(b.inventory[good],wood);assert.equal(b.inventory.madeira,0);assert.equal(city.economy.produced[good],wood);assert.equal(city.economy.produced.madeira,0);assert.equal(city.economy.consumed.sementes,1);assert(city.nature.seeds.some(s=>s.species==='mango'));
 assert.equal(c.inventory[good],0);assert.equal(order.sourceIds[0],tree.id);assert.equal(b.resourceLots[good][0].quantity,wood);assert.equal(city.resources.lots[b.resourceLots[good][0].lotId].sourceId,tree.id);
 assert(city.resources.convert(b,good,'madeira',wood));assert.equal(b.inventory[good],0);assert.equal(b.inventory.madeira,wood);assert.equal(city.resources.convert(b,good,'madeira',1),false);
});

test('concurrent botanical workers cannot claim one source and renewable stock has a cooldown',()=>{
 const city=fixture(),b=firm(city,'herb_farm'),c=worker(city,b),d=worker(city,b),tree=city.nature.spawn(14,14,'mango',{mature:true}),good=city.resources.material('plant','mango','leaf'),buyer=firm(city,'bakery',20,20);
 city.extraction.request({buildingId:buyer.id,good,quantity:8});city.extraction.minute();city.extraction.work(b,c);city.extraction.work(b,d);assert.equal(c.resourceJob.sourceId,tree.id);assert.notEqual(d.resourceJob?.sourceId,tree.id);
 for(let i=0;i<40&&!(b.inventory[good]>0);i++)step(city,b,c);assert.equal(b.inventory[good],4);assert.equal(city.extraction.stock(city.resources.definitions[good],tree),0);assert(!tree.entity.destroyed);city.minute+=Math.max(360,NATURAL_PLANTS.mango.grow/3);assert.equal(city.extraction.stock(city.resources.definitions[good],tree),4);
});

test('animal fat shares a finite carcass budget with meat, hides and scavengers',()=>{
 const city=fixture(),a=city.fauna.spawn(14,14,'vaca',{force:true,livestock:true});city.fauna.markDead(a);const maximum=a.carcassFood;
 assert.equal(city.fauna.takeCarcassPart(a,'fat',1),1);assert(a.carcassFood<maximum);const after=a.carcassFood;city.fauna.markDead(a);assert.equal(a.carcassFood,after);
 const eater={hunger:10};while(a.carcassFood>0)city.fauna.feedOnCarcass(eater,a);assert.equal(city.fauna.takeCarcassPart(a,'meat',100),0);assert.equal(city.fauna.takeCarcassPart(a,'fat',100),0);
});

test('recurring animal products do not kill animals or produce meat and cannot repeat every work tick',()=>{
 const city=fixture(),b=firm(city,'livestock_ranch'),c=worker(city,b),animal=city.fauna.spawn(14,14,'vaca',{force:true,livestock:true,buildingId:b.id}),good=city.resources.material('animal','vaca','milk');animal.hunger=100;animal.health=100;
 collect(city,b,c,good,4);assert.equal(b.inventory[good],4);assert(!animal.dead);assert.equal(city.extraction.stock(city.resources.definitions[good],animal),0);assert.equal(animal.extractedParts,undefined);city.minute+=1440;assert.equal(city.extraction.stock(city.resources.definitions[good],animal),4);
});

test('processing consumes actual input and preserves parent lots',()=>{
 const city=fixture(),b=firm(city,'botanical_processor'),c=worker(city,b),good=city.resources.material('animal','vaca','rendered_fat'),m=city.resources.definitions[good];b.inventory[m.inputGood]=1;const raw=city.resources.addLot(b,m.inputGood,1,{sourceKind:'animal',sourceId:'vaca:1'}),order={id:'process-test',harvested:0};
 for(let i=0;i<20;i++){city.minute++;city.extraction.process(b,c,order,m);if(b.inventory[good]>0)break;}
 assert.equal(b.inventory[m.inputGood],0);assert.equal(b.inventory[good],2);const lot=city.resources.lots[b.resourceLots[good][0].lotId];assert.deepEqual(lot.parents,[{lotId:raw.id,quantity:1}]);assert.equal(city.resources.consume(b,m.inputGood,1),false);
});

test('lot transfer manifests validate physical stock and replay without duplicating holdings',()=>{
 const a=fixture(),b=fixture();b.worldPort.cityId='world:another-city';const source=firm(a,'forestry'),destination=firm(b,'bakery'),good=a.resources.material('plant','mango','bark');source.inventory[good]=3;const lot=a.resources.addLot(source,good,3,{sourceId:22,species:'mango'}),manifest=a.resources.exportHolder(source);destination.inventory[good]=3;
 assert(b.resources.importHolder(destination,manifest,'transfer:1'));assert(b.resources.importHolder(destination,manifest,'transfer:1'));assert.deepEqual(destination.resourceLots[good],[{lotId:lot.id,quantity:3}]);assert.equal(destination.inventory[good],3);
 const next=b.resources.addLot(destination,good,1,{sourceId:23});assert.notEqual(next.id,lot.id);const forged=structuredClone(manifest);forged.holdings[good][0].quantity=4;assert.equal(b.resources.importHolder(destination,forged,'transfer:2'),false);
});

test('procedural goods use actual freight escrow, cancellation, save reload and planner demand',()=>{
 const city=setup({starter:true,population:12,privateBanks:false}),supplier=ensureBusiness(city,'forestry',{worker:false}),buyer=ensureBusiness(city,'bakery',{worker:false}),good=city.resources.material('plant','mango','bark');supplier.inventory[good]=4;city.economy.produced[good]+=4;const lot=city.resources.addLot(supplier,good,4,{sourceId:44,species:'mango'}),money=totalMoney(city);
 const shipment=city.economy.transferGoods(supplier,buyer,good,2,city.economy.goods[good].price);assert(shipment);assert.equal(supplier.inventory[good],2);assert.deepEqual(shipment.resourceLots[good],[{lotId:lot.id,quantity:2}]);city.logistics.cancel(shipment);assert.equal(supplier.inventory[good],4);assert.equal(totalMoney(city),money);assert.equal(supplier.resourceLots[good].reduce((n,r)=>n+r.quantity,0),4);
 const order=city.extraction.request({buildingId:buyer.id,good:city.resources.material('animal','vaca','fat'),quantity:2});assert(productionPlan(city.economy).some(row=>row.type==='livestock_ranch'));
 const mirror=new CityStateGraph().apply(new CityStateGraph().encode({city})).city;bindCityState(mirror);assert.equal(mirror.resources.material('plant','mango','bark'),good);assert.equal(mirror.building(supplier.id).inventory[good],4);assert.equal(mirror.resources.lots[lot.id].sourceId,44);assert.equal(mirror.extraction.orders.find(o=>o.id===order.id).quantity,2);assert.equal(mirror.economy.goods[good].price,city.economy.goods[good].price);
 const load=city.economy.transferGoods(supplier,buyer,good,2,city.economy.goods[good].price);assert(load);city.logistics.splitLoad(load,1);const split=city.logistics.shipments.filter(s=>s.good===good&&!['delivered','cancelled'].includes(s.status));assert.equal(split.length,2);assert.equal(split.reduce((n,s)=>n+s.resourceLots[good].reduce((n,r)=>n+r.quantity,0),0),2);
 const restored=new CityStateGraph().apply(new CityStateGraph().encode({city})).city;restored.world=city.world;bindCityState(restored);for(const s of split)finishShipment(restored,restored.logistics.shipments.find(r=>r.id===s.id));const received=restored.building(buyer.id);assert.equal(received.inventory[good],2);assert.equal(received.resourceLots[good].reduce((n,r)=>n+r.quantity,0),2);assert.equal(restored.building(supplier.id).inventory[good],2);assert.equal(totalMoney(restored),money);
});

test('herd growth consumes feed, records real parents and cannot repeat a birth after replay',()=>{
 const city=fixture(),b=firm(city,'livestock_ranch');for(let i=0;i<2;i++){const a=city.fauna.spawn(14+i,14,'vaca',{force:true,livestock:true,buildingId:b.id});a.hunger=100;a.health=100;}
 city.minute=1440;const feed=b.inventory.milho;city.extraction.husbandryMinute();assert.equal(city.fauna.animals.size,3);assert.equal(b.inventory.milho,feed-2);const baby=[...city.fauna.animals.values()].find(a=>a.husbandryBornAt===1440);assert.equal(baby.parents.length,2);assert.equal(city.extraction.stock({kind:'animal',part:'milk',renewable:true},baby),0);city.extraction.husbandryMinute();assert.equal(city.fauna.animals.size,3);
 const other=fixture(),farm=firm(other,'livestock_ranch');for(let i=0;i<2;i++){const a=other.fauna.spawn(14+i,14,'vaca',{force:true,livestock:true,buildingId:farm.id});a.hunger=100;a.health=100;}farm.inventory.milho=0;other.minute=1440;other.extraction.husbandryMinute();assert.equal(other.fauna.animals.size,2);
});

test('ranch demand physically domesticates existing animals, then preserves a mature breeding pair',()=>{
 const city=fixture(),b=firm(city,'livestock_ranch'),c=worker(city,b),buyer=firm(city,'bakery',20,20),good=city.resources.material('animal','vaca','fat');for(let i=0;i<5;i++){const a=city.fauna.spawn(14+i,14,'vaca',{force:true});a.hunger=100;a.health=100;}
 city.extraction.request({buildingId:buyer.id,good,quantity:1});city.extraction.minute();for(let i=0;i<100&&[...city.fauna.animals.values()].filter(a=>a.buildingId===b.id).length<2;i++)step(city,b,c);
 const herd=[...city.fauna.animals.values()].filter(a=>a.buildingId===b.id);assert.equal(herd.length,2);assert(herd.every(a=>a.husbandryOrigin?.workerId===c.id));assert.equal(city.fauna.animals.size,5);assert.equal(city.extraction.source(city.resources.definitions[good],b,c),undefined);
 const spare=city.fauna.spawn(14,15,'vaca',{force:true,livestock:true,buildingId:b.id});assert.equal(city.extraction.breedingReserve(spare),3);for(let i=0;i<70&&!(b.inventory[good]>0);i++)step(city,b,c);assert.equal([...city.fauna.animals.values()].filter(a=>a.buildingId===b.id&&!a.dead).length,2);assert.equal(b.inventory[good],1);
});

test('interrupted extraction releases stale reservations and keeps carried material at its real location',()=>{
 const city=fixture(),b=firm(city,'herb_farm'),c=worker(city,b),tree=city.nature.spawn(14,14,'mango',{mature:true}),good=city.resources.material('plant','mango','leaf'),buyer=firm(city,'bakery',20,20);city.extraction.request({buildingId:buyer.id,good,quantity:4});city.extraction.minute();city.extraction.work(b,c);assert.equal(c.resourceJob.sourceId,tree.id);
 c.task='water';c.targetId=99;city.extraction.minute();city.minute+=61;city.extraction.minute();assert.equal(c.resourceJob,null);assert(!tree.entity.destroyed);
 c.task='work';c.targetId=b.id;for(let i=0;i<30&&c.resourceJob?.stage!=='return';i++)step(city,b,c);assert.equal(c.resourceJob.stage,'return');const position={x:c.entity.x,y:c.entity.y},quantity=c.resourceJob.quantity;city.extraction.release(c,'test-dismissal',{recoverCargo:true});assert.equal(c.inventory[good],0);assert.equal(city.extraction.recoveries.length,1);assert.deepEqual(city.extraction.recoveries[0].door,position);assert.equal(city.extraction.recoveries[0].inventory[good],quantity);assert.equal(city.extraction.recoveries[0].resourceLots[good].reduce((n,r)=>n+r.quantity,0),quantity);assert.equal(c.resourceJob,null);
});

test('intercity resource manifests contain the actual split lot, preserve genealogy and reject replay conflicts',()=>{
 const city=fixture(),other=fixture(),b=firm(city,'forestry'),receiver=firm(other,'bakery'),good=city.resources.material('plant','mango','wood');other.worldPort.cityId='world:receiver';b.inventory[good]=6;const lot=city.resources.addLot(b,good,6,{sourceId:22,species:'mango'}),manifest=city.resources.exportManifest(b,good,2,'shipment:bio:1');assert.equal(manifest.quantity,2);assert.deepEqual(manifest.holdings[good],[{lotId:lot.id,quantity:2}]);assert.equal(city.resources.exportManifest(b,good,3,'shipment:bio:1'),null);
 assert(other.resources.importManifest(manifest,'shipment:bio:1'));assert.equal(receiver.inventory[good],0);receiver.inventory[good]=2;assert(other.resources.attachImportedLots(receiver,manifest,'shipment:bio:1'));assert(other.resources.attachImportedLots(receiver,manifest,'shipment:bio:1'));assert.equal(receiver.resourceLots[good][0].quantity,2);assert.equal(other.resources.lots[lot.id].sourceId,22);
 const wrong=structuredClone(manifest);wrong.lots[lot.id].species='guava';assert.equal(other.resources.importManifest(wrong,'shipment:bio:1'),false);
});
