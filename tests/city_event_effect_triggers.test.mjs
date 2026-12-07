import test from 'node:test';
import assert from 'node:assert/strict';
import {dynamicEventCues,CityEventDynamicObserver} from '../js/city_event_effect_triggers.js';
import {TILE_WATER,TILE_FLOOR,TILE_ROAD_GRASS} from '../js/world_gen.js';
import {setup,ensureBusiness,putAtWorkCell} from './helpers/city.mjs';

function fixture(){
  const tiles=new Map(),world={width:100,height:100,roadCondition:new Map(),getTile(x,y){return tiles.get(`${x},${y}`)??TILE_FLOOR;}};
  const buildings=[{id:1,type:'market',entity:{x:10,y:10,destroyed:false},door:{x:11,y:13},width:3,depth:3,floors:2,units:[]},
    {id:2,type:'kitchen',entity:{x:20,y:20,destroyed:false},door:{x:21,y:23},width:3,depth:3,floors:1,
      units:[{id:'2:1:1:0',x:1,y:1,z:0,roomType:'workspace'}]}];
  const citizens=[{id:1,entity:{x:4,y:4,destroyed:false},path:[],skybridgeZ:0},
    {id:2,entity:{x:5,y:4,destroyed:false},path:[],skybridgeZ:0}];
  const city={minute:100,world,buildings,citizens,vehicles:{units:new Map()},development:{projects:[]},justice:{cases:[],art:[]},
    building(id){return buildings.find(building=>building.id===id);},
    walkable(x,y){return world.getTile(x,y)!==TILE_WATER;}};
  city.society={citizensById:new Map(citizens.map(person=>[person.id,person]))};
  return {city,tiles,world,buildings,citizens};
}
const event=(action,data={},extras={})=>({id:7,minute:100,kind:'activity',citizenIds:[],data:{action,...data},...extras});
const visible=(scene,point)=>({x:point.x,y:point.y,height:point.z??scene.position?.z??0});
function snapshot(city){
  const seen=new WeakSet();
  return JSON.stringify(city,(key,value)=>{
    if(value&&typeof value==='object'){if(seen.has(value))return '[Circular]';seen.add(value);}
    return value instanceof Map?[...value]:value;
  });
}

test('all eighteen explicit event contracts preserve location, direction, and stable seed',()=>{
  const {city}=fixture();
  const contracts={
    'vehicle-breakdown':'breakdown','hard-braking':'braking','pothole-hit':'pothole','pipe-burst':'pipe-burst',
    'electrical-fault':'electrical-fault','construction-completed':'construction','demolition-completed':'demolition',
    'machine-jammed':'machine-jam','food-burnt':'burnt-food','pressure-cooker-release':'pressure-cooker',
    'citizen-sneezed':'sneeze','citizen-frightened':'fright','citizen-slipped':'slip','citizen-dizzy':'dizzy',
    'water-exited':'water-exit','object-broken':'breakage','heated-argument':'argument','sports-goal':'goal',
  };
  for(const [action,kind]of Object.entries(contracts)){
    const rows=dynamicEventCues(city,event(action,{position:{x:5,y:6,height:1.8},direction:{x:3,y:4}}));
    assert.equal(rows.length,1,action);assert.equal(rows[0].kind,kind);assert.equal(rows[0].seed,7);
    assert.equal(rows[0].x,5);assert.equal(rows[0].y,6);assert.equal(rows[0].height,1.8);
    assert.deepEqual(rows[0].direction,{x:.6,y:.8});
  }
});

test('unrelated production and bad source data never manufacture an incident',()=>{
  const {city}=fixture();
  assert.equal(dynamicEventCues(city,event('recipe-input',{good:'feijao',quantity:2})),null);
  for(const action of ['vehicle-breakdown','pipe-burst','machine-jammed','sports-goal']){
    assert.deepEqual(dynamicEventCues(city,event(action)),[]);
    assert.deepEqual(dynamicEventCues(city,event(action,{position:{x:NaN,y:2}})),[]);
    assert.deepEqual(dynamicEventCues(city,event(action,{position:{x:1,y:2},buildingId:999})),[]);
  }
});

test('explicit indoor events obey visibility and cannot fall back to an outdoor vehicle',()=>{
  const {city,buildings}=fixture();
  city.vehicles.units.set(1,{id:1,x:4,y:5,active:true});
  const e=event('machine-jammed',{position:{x:11,y:11,z:1.8},scene:{buildingId:1,floor:1},vehicleId:1});
  assert.deepEqual(dynamicEventCues(city,e,()=>null),[]);
  assert.equal(dynamicEventCues(city,e,visible)[0].height,1.8);
  buildings[0].entity.destroyed=true;assert.deepEqual(dynamicEventCues(city,e,visible),[]);
});

test('construction and completed demolition use the actual site, including destroyed buildings',()=>{
  const {city,buildings}=fixture(),building=buildings[0];
  const [build]=dynamicEventCues(city,event('project-completed',{buildingId:1}));
  assert.equal(build.kind,'construction');assert.equal(build.x,11.5);assert.equal(build.y,11.5);
  assert.deepEqual([build.width,build.depth,build.roofHeight],[3,3,3.6]);
  const [direct]=dynamicEventCues(city,event('construction',{buildingId:1}));
  assert.deepEqual([direct.x,direct.y,direct.width,direct.depth],[11.5,11.5,3,3]);
  const project={id:'project:1',service:'demolition',status:'working',buildingId:1,door:{...building.door}};
  city.development.projects.push(project);
  const e=event('service-completed',{projectId:project.id,service:'demolition'});
  assert.deepEqual(dynamicEventCues(city,e),[]);
  project.status='completed';building.entity.destroyed=true;
  const [dem]=dynamicEventCues(city,e);assert.equal(dem.kind,'demolition');assert.deepEqual([dem.x,dem.y],[11.5,11.5]);
  assert.equal(dem.key,'demolition:building:1');
  assert.equal(dynamicEventCues(city,event('demolition',{buildingId:1}))[0].key,dem.key);
  assert.deepEqual(dynamicEventCues(city,event('project-completed',{buildingId:1})),[]);
  buildings.splice(0,1);
  assert.deepEqual(dynamicEventCues(city,e).map(({x,y,key})=>({x,y,key})),[{x:11,y:13,key:'demolition:building:1'}]);
});

test('canonical demolition retains its preserved position and footprint after source removal',()=>{
  const {city}=fixture();
  const [cue]=dynamicEventCues(city,event('demolition',{buildingId:99,position:{x:31,y:42},width:8,depth:4,roofHeight:5.4}));
  assert.deepEqual({kind:cue.kind,x:cue.x,y:cue.y,width:cue.width,depth:cue.depth,roofHeight:cue.roofHeight,key:cue.key},
    {kind:'demolition',x:31,y:42,width:8,depth:4,roofHeight:5.4,key:'demolition:building:99'});
});

test('explicit motion options preserve valid values and clamp numerical bounds',()=>{
  const {city}=fixture();
  const source=(options)=>dynamicEventCues(city,event('pressure-cooker',{position:{x:3,y:4},...options}))[0];
  assert.deepEqual({...source({sourceHeight:1.2,showProp:false,footprint:1.4})},
    {kind:'pressure-cooker',x:3,y:4,height:0,key:'pressure-cooker:point:3:4',seed:7,sourceHeight:1.2,showProp:false,footprint:1.4});
  assert.equal(source({sourceHeight:20}).sourceHeight,8);assert.equal(source({sourceHeight:-2}).sourceHeight,0);
  assert.equal(source({footprint:20}).footprint,3);assert.equal(source({footprint:-2}).footprint,.4);
  const invalid=source({sourceHeight:NaN,footprint:Infinity,showProp:'false'});
  for(const key of ['sourceHeight','footprint','showProp'])assert.equal(Object.hasOwn(invalid,key),false);
});

test('falls land at ground level and only living citizens receive dizziness',()=>{
  const {city,citizens}=fixture();
  const e=event('graffiti-fall',{damage:12,height:10.8},{citizenIds:[1]});
  let cues=dynamicEventCues(city,e);
  assert.deepEqual(cues.map(c=>c.kind),['slip','dizzy']);assert(cues.every(c=>c.height===0));
  citizens[0].dead=true;cues=dynamicEventCues(city,e);assert.deepEqual(cues.map(c=>c.kind),['slip']);
  citizens[0].entity.destroyed=true;assert.deepEqual(dynamicEventCues(city,e),[]);
});

test('fright selects the threatened person, not the aggressor',()=>{
  const {city}=fixture();city.justice.cases.push({id:9,victimId:2});
  for(const action of ['combat-flee-started','combat-surrender']){
    const [cue]=dynamicEventCues(city,event(action,{caseId:9},{citizenIds:[1,2]}));
    assert.equal(cue.kind,'fright');assert.equal(cue.x,5);
  }
});

test('arguments require nearby living people on the same exposed level',()=>{
  const {city,citizens}=fixture(),e=event('insult',{actorId:1,targetId:2});
  const [cue]=dynamicEventCues(city,e);assert.equal(cue.kind,'argument');assert.equal(cue.x,4.5);
  assert.deepEqual(cue.direction,{x:1,y:0});
  citizens[1].skybridgeZ=1.8;assert.deepEqual(dynamicEventCues(city,e),[]);
  citizens[0].skybridgeZ=1.8;citizens[1].entity.x=15;assert.deepEqual(dynamicEventCues(city,e),[]);
  citizens[1].entity.x=5;
  citizens[0].indoorLocation={buildingId:1,position:{x:11,y:11,z:1.8}};
  assert.deepEqual(dynamicEventCues(city,e,visible),[]);
  citizens[1].indoorLocation={buildingId:1,position:{x:12,y:11,z:1.8}};
  assert.equal(dynamicEventCues(city,e,visible)[0].height,1.8);
  assert.deepEqual(dynamicEventCues(city,e,()=>null),[]);
});

test('actual artwork damage survives destroyed-entity lookup but obeys its building visibility',()=>{
  const {city,buildings}=fixture();
  const piece={id:3,entity:{x:11,y:11,destroyed:true},scene:{buildingId:1,height:1.8},support:{position:{x:11,y:11,z:1.8}}};
  city.justice.art.push(piece);
  const e=event('art-destroyed',{artId:3,damage:100});
  assert.deepEqual(dynamicEventCues(city,e,()=>null),[]);
  assert.equal(dynamicEventCues(city,e,visible)[0].kind,'breakage');
  assert.equal(dynamicEventCues(city,e,visible)[0].height,1.8);
  buildings[0].entity.destroyed=true;assert.deepEqual(dynamicEventCues(city,e,visible),[]);
});

test('roof terrace breakage resolves the support height with outdoor roof visibility semantics',()=>{
  const {city}=fixture(),scene={buildingId:1,floor:1,roomType:'workspace'};
  city.justice.art.push({id:4,entity:{x:11,y:11,destroyed:true},scene,
    support:{kind:'roof-terrace',position:{x:12,y:12,z:3.6}}});
  const roofOnly=(location,point)=>location.roomType==='roof_terrace'&&point.z===3.6?visible(location,point):null;
  const [cue]=dynamicEventCues(city,event('art-destroyed',{artId:4,damage:100}),roofOnly);
  assert.deepEqual([cue.kind,cue.x,cue.y,cue.height],['breakage',12,12,3.6]);
  assert.equal(scene.roomType,'workspace','visibility adaptation must not mutate the stored art scene');
});

test('cooking steam requires a positive meal batch and an exposed physical stove',()=>{
  const {city}=fixture(),e=event('production',{toBuildingId:2,good:'marmita',quantity:3},{kind:'production'}),before=snapshot(city);
  assert.deepEqual(dynamicEventCues(city,e),[]);
  assert.deepEqual(dynamicEventCues(city,e,()=>null),[]);
  const [cue]=dynamicEventCues(city,e,visible);assert.equal(cue.kind,'pressure-cooker');
  assert(cue.x>20&&cue.x<23&&cue.y>20&&cue.y<23);assert.equal(cue.height,.55);
  assert.deepEqual(dynamicEventCues(city,event('production',{toBuildingId:2,good:'marmita',quantity:0},{kind:'production'}),visible),[]);
  assert.equal(snapshot(city),before);
});

function vehicleFixture(){
  const f=fixture(),vehicle={id:9,x:4.5,y:4.5,active:true,condition:16,driverId:1,angle:Math.PI/2,entity:{destroyed:false}};
  f.city.vehicles.units.set(9,vehicle);f.citizens[0].ridingVehicleId=9;f.citizens[0].path=[{x:5.5,y:4.5}];
  return {...f,vehicle};
}

test('mechanical breakdown observes the real wear threshold once, without exhaust or simulation mutation',()=>{
  const {city,vehicle}=vehicleFixture(),observer=new CityEventDynamicObserver();
  assert.deepEqual(observer.collect(city,.05),[]);vehicle.condition=15;city.minute++;
  const before=snapshot(city),[cue]=observer.collect(city,.05);
  assert.equal(cue.kind,'breakdown');assert.equal(cue.motorized,false);
  assert(Math.abs(cue.direction.x-1)<1e-8);assert.equal(snapshot(city),before);
  assert.deepEqual(observer.collect(city,.05),[]);
});

test('loading, rewinding, pausing, and offscreen transitions consume state without replay',()=>{
  for(const mode of ['load','rewind','paused','offscreen','budget']){
    const {city,vehicle}=vehicleFixture(),observer=new CityEventDynamicObserver();
    if(mode==='load')vehicle.condition=15;
    observer.collect(city,.05);vehicle.condition=14;
    if(mode==='rewind')city.minute--;
    const cues=observer.collect(city,mode==='paused'?0:.05,()=>mode!=='offscreen',undefined,mode==='budget'?0:2);
    assert.deepEqual(cues,[],mode);assert.deepEqual(observer.collect(city,.05),[],`${mode} replay`);
  }
});

test('only crossing a genuinely degraded road cell gives a dry road jolt',()=>{
  const {city,tiles,world,vehicle}=vehicleFixture(),observer=new CityEventDynamicObserver();
  observer.collect(city,.05);tiles.set('5,4',TILE_ROAD_GRASS);world.roadCondition.set('5,4',0);vehicle.x=5.5;
  const [cue]=observer.collect(city,.05);assert.equal(cue.kind,'pothole');assert.deepEqual(cue.direction,{x:1,y:0});assert.notEqual(cue.wet,true);
  assert.deepEqual(observer.collect(city,.05),[]);
  vehicle.x=6.5;tiles.set('6,4',TILE_ROAD_GRASS);assert.deepEqual(observer.collect(city,.05),[],'ordinary dirt road is not a damaged road');
});

test('ordinary arrival does not skid but a demonstrably blocked route does',()=>{
  for(const blocked of [false,true]){
    const {city,tiles,vehicle,citizens}=vehicleFixture(),observer=new CityEventDynamicObserver();
    observer.collect(city,.05);
    if(blocked)tiles.set('5,4',TILE_WATER);
    vehicle.driverId=null;citizens[0].ridingVehicleId=null;citizens[0].path=[];
    assert.deepEqual(observer.collect(city,.05).map(c=>c.kind),blocked?['braking']:[]);
  }
});

test('water exit requires a real water-to-land movement without boat, bridge, or teleport',()=>{
  for(const mode of ['valid','boat','bridge','teleport','in-place']){
    const {city,tiles,citizens}=fixture(),observer=new CityEventDynamicObserver(),person=citizens[0];
    person.entity.x=4.5;person.entity.y=4.5;person.swimming=true;tiles.set('4,4',TILE_WATER);
    if(mode==='boat')person.boatClass='canoe';
    observer.collect(city,.05);person.swimming=false;
    if(mode!=='in-place')person.entity.x=mode==='teleport'?40.5:5.1;
    if(mode==='bridge')person.skybridgeZ=1.8;
    const cues=observer.collect(city,.05);assert.deepEqual(cues.map(c=>c.kind),mode==='valid'?['water-exit']:[],mode);
    if(mode==='valid')assert.deepEqual(cues[0].direction,{x:1,y:0});
    assert.deepEqual(observer.collect(city,.05),[]);
  }
});

test('entity sampling stays bounded and newly encountered broken vehicles do not replay',()=>{
  const {city}=fixture();let personReads=0;
  city.citizens=Array.from({length:1000},(_,id)=>({id:id+1,entity:{x:4,y:4,destroyed:false},path:[]}));
  const source=city.citizens;city.citizens=new Proxy(source,{get(target,key){if(/^\d+$/.test(String(key)))personReads++;return target[key];}});
  for(let id=0;id<1000;id++)city.vehicles.units.set(id,{id,x:4,y:4,active:true,condition:10,entity:{destroyed:false}});
  const observer=new CityEventDynamicObserver();assert.deepEqual(observer.collect(city,.05),[]);
  assert.equal(personReads,64);assert.equal(observer.people.size+observer.vehicles.size,128);
  assert.deepEqual(observer.collect(city,.05),[]);assert.equal(personReads,128);
});

test('native kitchen, social, and breakage producers reach their effects through real CityHistory data',()=>{
  const city=setup({starter:true,population:16}),kitchen=ensureBusiness(city,'kitchen');
  const worker=city.society.citizen(kitchen.workers[0]);
  for(const [good,amount]of Object.entries({feijao:2,arroz:2,alface:1,tomate:1}))kitchen.inventory[good]=amount;
  kitchen.cookingLabor=18;putAtWorkCell(city,worker,kitchen);
  assert.equal(city.economy.productionWork(kitchen,worker),true);
  assert.equal(kitchen.inventory.marmita,3);
  const meal=city.history.entries.findLast(entry=>entry.data.action==='production'&&entry.data.good==='marmita');
  assert(meal);assert.equal(meal.data.toBuildingId,kitchen.id);
  const beforeCooking=snapshot(city),[steam]=dynamicEventCues(city,meal,visible);
  assert.equal(steam.kind,'pressure-cooker');assert.equal(steam.seed,meal.id);
  assert(steam.x>kitchen.entity.x&&steam.x<kitchen.entity.x+kitchen.width);
  assert.equal(snapshot(city),beforeCooking);

  const [actor,target]=city.citizens.slice(0,2);
  for(const [person,x]of [[actor,4.5],[target,5.5]]){person.indoorLocation=null;person.skybridgeZ=0;person.entity.x=x;person.entity.y=4.5;}
  const fact=city.relationships.fact('insult',actor,target,'Discussão de teste.');
  const social=city.history.get(fact.eventId),beforeSocial=snapshot(city);
  assert.equal(social.data.actorId,actor.id);assert.equal(social.data.targetId,target.id);
  assert.equal(dynamicEventCues(city,social)[0].kind,'argument');assert.equal(snapshot(city),beforeSocial);

  const piece=city.justice.createArtwork({kind:'statue',message:'Estátua de teste',creatorId:actor.id,x:4.5,y:4.5});
  assert(piece);assert.equal(city.justice.damageArtwork(piece.id,100),true);
  const broken=city.history.entries.at(-1),beforeBroken=snapshot(city);
  assert.equal(broken.data.action,'art-destroyed');assert.equal(piece.entity.destroyed,true);
  assert.equal(dynamicEventCues(city,broken)[0].kind,'breakage');assert.equal(snapshot(city),beforeBroken);
});

test('real vehicle movement journals a blocked stop and never labels normal arrival as hard braking',()=>{
  for(const blocked of [false,true]){
    const city=setup({starter:true,population:16}),system=city.vehicles,driver=city.citizens[0];
    const hall=city.buildings.find(building=>building.type==='townhall'),id=system.nextId;
    system.registerUnits(hall,'bicicleta',1,null);
    const vehicle=system.units.get(id);system.activate(vehicle,driver.accountId,hall);
    const goal={x:6.5,y:5.5};
    vehicle.x=5.5;vehicle.y=5.5;vehicle.entity.x=5.5;vehicle.entity.y=5.5;
    vehicle.angle=Math.PI/2;vehicle.driverId=driver.id;vehicle.condition=100;
    driver.entity.x=5.5;driver.entity.y=5.5;driver.indoorLocation=null;
    driver.path=[goal];driver.ridingVehicleId=vehicle.id;driver.ridingVehicleKind='bicicleta';
    driver.mobilityTrip={kind:'cycle',vehicleId:vehicle.id,goal,stage:'riding'};
    city.world.setTile(6,5,blocked?TILE_WATER:TILE_FLOOR);
    const first=city.history.entries.length;
    system.update(1);
    const brakes=city.history.entries.slice(first).filter(entry=>entry.data.action==='hard-braking');
    assert.equal(brakes.length,blocked?1:0,blocked?'blocked route':'ordinary arrival');
    assert.equal(driver.ridingVehicleId,null);
    if(blocked){
      assert.equal(brakes[0].data.vehicleId,vehicle.id);
      const [cue]=dynamicEventCues(city,brakes[0]);
      assert.deepEqual([cue.kind,cue.x,cue.y],['braking',5.5,5.5]);
      assert(Math.abs(cue.direction.x-1)<1e-8);
    }else assert.deepEqual({x:vehicle.x,y:vehicle.y},goal);
  }
});

test('real demolition reconciliation preserves effect position and dimensions after removing the building',()=>{
  const city=setup({starter:true,population:16}),building=ensureBusiness(city,'kitchen',{worker:false});
  const expected={x:building.entity.x+building.width/2,y:building.entity.y+building.depth/2,
    width:building.width,depth:building.depth,roofHeight:Math.max(1,building.floors||1)*1.8};
  building.entity.destroyed=true;city.reconcile();
  assert.equal(city.building(building.id),undefined);
  assert.equal(city.buildings.some(item=>item.id===building.id),false);
  const event=city.history.entries.findLast(entry=>entry.data.action==='demolition'&&entry.data.buildingId===building.id);
  assert(event,'reconcile must journal the demolition before discarding the source');
  assert.deepEqual(event.data.position,{x:expected.x,y:expected.y});
  const [cue]=dynamicEventCues(city,event);
  assert.equal(cue.kind,'demolition');assert.equal(cue.key,`demolition:building:${building.id}`);
  for(const property of ['x','y','width','depth','roofHeight'])assert.equal(cue[property],expected[property],property);
});
