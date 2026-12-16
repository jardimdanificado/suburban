import test from 'node:test';
import assert from 'node:assert/strict';
import {groundDirtAt,updateEnvironmentalDirt} from '../js/city_environment_dirt.js';
import {soilDirt,washDirt,dirtVisual,DIRT_COLORS} from '../js/city_dirt.js';
import {CitySanitation} from '../js/city_sanitation.js';
import {CityVehicles} from '../js/city_vehicles.js';
import {CityStateGraph} from '../js/city_state.js';
import {TILE_FLOOR,TILE_ROAD_GRASS_STONE as TILE_ROAD,TILE_ROAD_GRASS,TILE_SAND,TILE_WATER} from '../js/world_gen.js';

function fixture(tile=TILE_ROAD_GRASS){
  const city={minute:0,citizens:[],buildings:[],fauna:{animals:new Map()},vehicles:{units:new Map()},furniture:{benches:[]},playerGroundItems:[],justice:{art:[]},world:{width:32,height:32,getTile:()=>tile,map:new Uint8Array(1024).fill(tile)}};
  city.sanitation=new CitySanitation(city);city.setTile=value=>{tile=value;city.world.map.fill(value);};
  city.pollution=[];city.water={polluteAt:(...args)=>city.pollution.push(args)};
  const animal={id:1,species:'capivara',x:8,y:8,entity:{x:8,y:8,properties:{},destroyed:false},angle:0};
  const vehicle={id:2,good:'carrinho',x:5,y:5,entity:{x:5,y:5,properties:{},destroyed:false},angle:0,active:true};
  city.fauna.animals.set(animal.id,animal);city.vehicles.units.set(vehicle.id,vehicle);
  const move=(subject,dx,dy,dt=.1)=>{subject.entity.x+=dx;subject.entity.y+=dy;subject.x=subject.entity.x;subject.y=subject.entity.y;updateEnvironmentalDirt(city,dt);};
  return {city,animal,vehicle,move};
}
function person(id,x,y,extra={}){return {id,entity:{x,y,properties:{},destroyed:false},needs:{hygiene:100},wardrobe:[{dirt:0}],wearingIndex:0,...extra};}

test('animal paws and wheels accumulate persistent dirt, then water removes it and receives the load',()=>{
  const {city,animal,vehicle,move}=fixture();updateEnvironmentalDirt(city,.1);
  move(animal,0,.8);move(vehicle,0,.5);
  assert(animal.dirtSources.barro>0);assert(vehicle.dirtSources.barro>0);assert(vehicle.dirtContactLoads['wheel:0'].remaining>0);
  city.setTile(TILE_WATER);move(animal,0,1);move(vehicle,0,1);
  assert.equal(dirtVisual(animal).level,0);assert.equal(dirtVisual(vehicle).level,0);assert(city.pollution.some(p=>p[2]>0));
});

test('ground source selects feces, blood and paint over natural soil and clean paving has no emission',()=>{
  const {city}=fixture(TILE_ROAD);assert.equal(groundDirtAt(city,5,5),null);
  city.setTile(TILE_FLOOR);assert(groundDirtAt(city,5,5).amount<.1);
  city.setTile(TILE_SAND);assert.equal(groundDirtAt(city,5,5).kind,'areia');
  city.sanitation.addStain({kind:'blood',scope:'street',x:5,y:5,amount:2});assert.equal(groundDirtAt(city,5,5).kind,'sangue');
  city.sanitation.streetFeces.set('5,5',{amount:2});assert.equal(groundDirtAt(city,5.3,5.3).kind,'bosta');
  city.sanitation.streetFeces.clear();city.sanitation.stains.clear();city.justice.art.push({id:1,entity:{x:5,y:5},support:{kind:'street-graffiti',surface:'ground',position:{x:5,y:5},width:1,height:1},color:0x123456});
  assert.deepEqual(groundDirtAt(city,5,5),{kind:'tinta',color:0x123456,amount:.04});
});

test('paint soils less than earth and sand, and bikes riding over ground graffiti do not splash bystanders',()=>{
  const paintCity=fixture(TILE_ROAD);
  paintCity.city.justice.art.push({id:1,entity:{x:5,y:5.5},support:{kind:'street-graffiti',surface:'ground',position:{x:5,y:5.5},width:1,height:1},color:0xff2080});
  const bystander=person(10,5.6,5.5),wall={id:7,entity:{x:6,y:5,properties:{}},width:1,depth:1,cleanliness:100};
  paintCity.city.citizens.push(bystander);paintCity.city.buildings.push(wall);
  paintCity.vehicle.good='bicicleta';
  updateEnvironmentalDirt(paintCity.city,.1);
  paintCity.move(paintCity.vehicle,0,.5,.2);
  const paintOnWheel=paintCity.vehicle.dirtSources?.tinta||0;
  assert.equal(bystander.dirtSources,undefined,'bystander next to graffiti is not splashed with paint');
  assert.equal(wall.dirtSources,undefined,'adjacent wall is not splashed with paint');
  assert.equal(paintCity.city.citizens[0].dirtTintColor,undefined);

  const earthCity=fixture(TILE_FLOOR);earthCity.vehicle.good='bicicleta';
  updateEnvironmentalDirt(earthCity.city,.1);earthCity.move(earthCity.vehicle,0,.5,.2);
  const earthOnWheel=earthCity.vehicle.dirtSources?.terra||0;
  const sandCity=fixture(TILE_SAND);sandCity.vehicle.good='bicicleta';
  updateEnvironmentalDirt(sandCity.city,.1);sandCity.move(sandCity.vehicle,0,.5,.2);
  const sandOnWheel=sandCity.vehicle.dirtSources?.areia||0;
  assert.ok(paintOnWheel>0&&paintOnWheel<earthOnWheel&&paintOnWheel<sandOnWheel,`paint=${paintOnWheel} should be < terra=${earthOnWheel} and < sand=${sandOnWheel}`);
});

test('commercial ground advertisements do not transfer paint to shoes or wheels',()=>{
  for(const commercial of [false,true]){
    const {city,vehicle,move}=fixture(TILE_ROAD),citizen=person(10,5,5);
    city.citizens.push(citizen);
    city.justice.art.push({id:1,commercial,entity:{x:5,y:5.5},support:{kind:'street-graffiti',surface:'ground',position:{x:5,y:5.5},width:2,height:2},color:0xff2080});
    assert.equal(groundDirtAt(city,5,5.5)?.kind,commercial?undefined:'tinta');
    updateEnvironmentalDirt(city,.1);move(citizen,0,.5);move(vehicle,0,.5);
    for(const subject of [citizen,vehicle]){
      if(commercial){
        assert.equal(subject.dirtSources,undefined);
        assert.equal(subject.dirtContactLoads,undefined);
      }else assert(subject.dirtSources.tinta>0,'ordinary graffiti still transfers paint');
    }
  }
});

test('graffiti over a commercial ground advertisement remains a transferable paint source',()=>{
  const {city}=fixture(TILE_ROAD),layer={id:1,kind:'graffiti',color:0x0987ab},piece={id:1,commercial:true,wearProgress:1,groundSmudges:[{strength:1}],
    entity:{x:5,y:5.5},support:{kind:'street-graffiti',surface:'ground',position:{x:5,y:5.5},width:1,height:1},layers:[layer]};
  city.justice.art.push(piece);
  assert.equal(groundDirtAt(city,5,5.5).kind,'tinta');
  assert.equal(groundDirtAt(city,5,5.5).color,layer.color);
  piece.layers.pop();city.justice.artRevision=(city.justice.artRevision||0)+1;
  assert.equal(groundDirtAt(city,5,5.5),null,'the uncovered commercial base has no loose pigment');
  assert.equal(piece.wearProgress,1,'legacy base state stays saved without affecting source selection');
});

test('source contact transfers each contaminant and retains paint color',()=>{
  for(const [kind,source]of [['areia','sand'],['sangue','blood'],['tinta','paint'],['bosta','feces']]){
    const {city,animal,move}=fixture(source==='sand'?TILE_SAND:TILE_ROAD);
    animal.x=animal.entity.x=8.5;
    if(source==='blood'||source==='paint')city.sanitation.addStain({kind:source,scope:'street',x:8,y:8.5,radius:.85,amount:3,color:0x182736});
    if(source==='feces')city.sanitation.streetFeces.set('8,8',{amount:3});
    updateEnvironmentalDirt(city,.1);move(animal,0,.7);
    assert(animal.dirtSources?.[kind]>0,kind);if(kind==='tinta')assert.equal(animal.dirtTintColor,0x182736);
  }
});

test('wheel splash reaches targets in every direction, benches, loose objects and a reachable facade',()=>{
  const {city,vehicle,move}=fixture();const people=[[4.2,5.3],[5.8,5.3],[5,4.3],[5,6.3]].map(([x,y],i)=>person(i+10,x,y));city.citizens.push(...people);
  vehicle.good='skate'; // Front and rear wheels reach both ends of the test area.
  const animal={id:5,species:'coelho',entity:{x:4.4,y:5.1,properties:{}}};city.fauna.animals.set(5,animal);
  const other={id:6,good:'bicicleta',entity:{x:5.7,y:5.4,properties:{}}};city.vehicles.units.set(6,other);
  const bench={id:3,x:4.5,y:5.4,cleanliness:100};city.furniture.benches.push(bench);
  const loose={id:4,x:5.4,y:5.8,properties:{item:{quantity:1}}};city.playerGroundItems.push(loose);
  const building={id:7,entity:{x:6,y:5,properties:{}},width:1,depth:1,cleanliness:100};city.buildings.push(building);
  updateEnvironmentalDirt(city,.1);move(vehicle,0,.5);
  for(const subject of [...people,animal,other,bench,loose,building])assert(subject.dirtSources?.barro>0,`target ${subject.id}`);
  assert(bench.cleanliness<100);assert(building.frontageCleanliness<100);assert.equal(building.cleanliness,100);
});

test('splash excludes indoor, elevated and screened targets',()=>{
  const {city,vehicle,move}=fixture();const indoor=person(1,4.5,5.2,{indoorLocation:{buildingId:5}}),elevated=person(2,4.7,5.2);elevated.entity.altitude=5;
  const screened=person(3,5.85,5.4);city.citizens.push(indoor,elevated,screened);
  city.buildings.push({id:5,entity:{x:5.45,y:4.7},width:.2,depth:1.5});
  updateEnvironmentalDirt(city,.1);move(vehicle,0,.5);
  for(const subject of [indoor,elevated,screened])assert.equal(subject.dirtSources,undefined);
});

test('splash observes absolute and relative target heights again on the next update',()=>{
  const {city,vehicle,move}=fixture();
  const citizen=person(10,4.5,5.5),animal={id:11,species:'coelho',entity:{x:5.6,y:5.5},altitude:0};
  citizen.entity.altitude=5;city.citizens.push(citizen);city.fauna.animals.set(animal.id,animal);
  updateEnvironmentalDirt(city,.1);move(vehicle,0,.3);
  assert.equal(citizen.dirtSources,undefined);assert(animal.dirtSources.barro>0);
  const animalDirt=animal.dirtSources.barro;
  delete citizen.entity.altitude;animal.altitude=-2;move(vehicle,0,.3);
  assert(citizen.dirtSources.barro>0);assert.equal(animal.dirtSources.barro,animalDirt);
});

test('each wheel retains its own material for a short distance after leaving the source',()=>{
  const {city,vehicle,move}=fixture(TILE_ROAD);city.world.getTile=x=>x===4?TILE_SAND:TILE_ROAD;
  vehicle.good='skate'; // Only the wheels on the left touch sand.
  updateEnvironmentalDirt(city,.1);move(vehicle,0,.3);
  assert.equal(vehicle.dirtContactLoads['wheel:0'].kind,'areia');assert.equal(vehicle.dirtContactLoads['wheel:1'],undefined);
  const before=vehicle.dirtSources.areia;city.world.getTile=()=>TILE_ROAD;move(vehicle,0,.3);assert(vehicle.dirtSources.areia>before);
  move(vehicle,0,1);const shed=vehicle.dirtSources.areia;move(vehicle,0,.3);assert.equal(vehicle.dirtSources.areia,shed);
});

test('environmental accumulation follows distance across update sizes and never dirties stationary subjects',()=>{
  const run=steps=>{const f=fixture();updateEnvironmentalDirt(f.city,.1);for(let i=0;i<steps;i++)f.move(f.vehicle,0,1/steps,1/steps);return f.vehicle.dirtSources.barro;};
  assert(Math.abs(run(4)-run(60))<1e-9);
  const {city,vehicle}=fixture();for(let i=0;i<10;i++)updateEnvironmentalDirt(city,.1);assert.equal(vehicle.dirtSources,undefined);
});

test('fast forward reuses dry stationary contacts only while the ground is unchanged',()=>{
  const {city}=fixture(),c=person(10,7,7);
  city.fastForward=true;city.world.revision=1;city.citizens.push(c);
  city.fauna.animals.clear();city.vehicles.units.clear();
  const tile=city.world.getTile;let reads=0;
  city.world.getTile=()=>{reads++;return tile();};
  const step=()=>{city.minute++;updateEnvironmentalDirt(city,.25,[]);};
  step();step();reads=0;step();assert.equal(reads,0);
  soilDirt(c,'barro',20);city.setTile(TILE_WATER);city.world.revision++;
  step();const wet=c.dirtSources.barro;assert(wet<20);
  step();assert(c.dirtSources.barro<wet);
  city.setTile(TILE_ROAD_GRASS);city.world.revision++;step();
  c.entity.x+=.6;step();assert(c.dirtContactLoads.left||c.dirtContactLoads.right);
});

test('active citizen updates keep stationary bathers in the wash set',()=>{
  const {city}=fixture(TILE_WATER),bather=person(10,7,7);city.citizens.push(bather);soilDirt(bather,'barro',20);
  updateEnvironmentalDirt(city,.1,[bather]);
  soilDirt(bather,'barro',20);updateEnvironmentalDirt(city,.1,[]);
  assert(dirtVisual(bather).level<40);
});

test('moving and stationary bathers rinse once in order, and the next audit drops absent citizens',()=>{
  const {city}=fixture(TILE_WATER),still=person(10,7,7),moving=person(11,8,7);
  city.citizens.push(still,moving);
  updateEnvironmentalDirt(city,.1,[]);
  for(const c of city.citizens)c.dirtContactLoads={left:{amount:1,remaining:2}};
  moving.entity.y+=.25;
  updateEnvironmentalDirt(city,.1,[moving]);
  const movingDose=.25*1.2+.1*.3,stillDose=.1*.3;
  assert.deepEqual(city.pollution,[[8,7.25,movingDose],[7,7,stillDose]]);
  assert.equal(moving.dirtContactLoads.left.amount,1-movingDose);
  assert.equal(still.dirtContactLoads.left.amount,1-stillDose);
  city.citizens.shift();city.minute++;
  updateEnvironmentalDirt(city,.1,[]);
  updateEnvironmentalDirt(city,.1,[]);
  assert.deepEqual(city.pollution.map(([x])=>x),[8,7,8,8]);
});

test('citizens leaving water are removed from the wash set before the stationary fast path',()=>{
  const {city}=fixture(TILE_WATER),bather=person(11,7,7);city.citizens.push(bather);
  updateEnvironmentalDirt(city,.1,[bather]);
  city.setTile(TILE_ROAD_GRASS);updateEnvironmentalDirt(city,.1,[]);
  bather.entity.y+=.5;updateEnvironmentalDirt(city,.1,[]);
  assert.equal(bather.dirtSources,undefined);
});

test('dirty boats wash in the water and large authoritative timesteps still sample ground contact',()=>{
  const {city,vehicle,move}=fixture();updateEnvironmentalDirt(city,.1);move(vehicle,0,1,2);assert(vehicle.dirtSources.barro>0);
  const boat={id:5,good:'canoe',boatClass:'canoe',entity:{x:10,y:10,properties:{}},active:true};city.vehicles.units.set(5,boat);soilDirt(boat,'barro',20);city.setTile(TILE_WATER);
  updateEnvironmentalDirt(city,1);assert.equal(dirtVisual(boat).level,0);assert(city.pollution.length>0);
});

test('a long ground movement samples the same strides as its subdivisions',()=>{
  function travel(steps){
    const {city}=fixture(TILE_SAND),walker=person(12,5,5);
    city.citizens.push(walker);updateEnvironmentalDirt(city,.1);
    for(let i=0;i<steps;i++){
      walker.entity.y+=4/steps;
      updateEnvironmentalDirt(city,1/steps,[walker]);
    }
    return [walker.dirtSources,walker.dirtContactLoads,walker.dirtZones];
  }
  const [sources,loads,zones]=travel(1);
  assert(sources.areia>0);
  assert.deepEqual([sources,loads,zones],travel(16));
});

test('carried mud leaves authoritative ground stains once per location rather than once per wheel stamp',()=>{
  const {city,vehicle,move}=fixture();updateEnvironmentalDirt(city,.1);move(vehicle,0,.4);city.setTile(TILE_ROAD);move(vehicle,0,.6);
  const stains=[...city.sanitation.stains.values()];assert(stains.some(s=>s.kind==='mud'&&s.scope==='street'));assert(stains.length<=2);
});

test('a boat is a splash target near ground level, and swimming keeps the existing human wash cadence',()=>{
  const {city,vehicle,move}=fixture();const boat={id:5,good:'canoe',boatClass:'canoe',entity:{x:5.8,y:5.3,properties:{}}};city.vehicles.units.set(5,boat);
  updateEnvironmentalDirt(city,.1);move(vehicle,0,.4);assert(boat.dirtSources?.barro>0);
  const swimmer=person(10,7,7,{swimming:true});soilDirt(swimmer,'barro',10);swimmer.dirtContactLoads={left:{amount:.5,remaining:2}};city.citizens.push(swimmer);city.setTile(TILE_WATER);
  const before=swimmer.dirtSources.barro,hygiene=swimmer.needs.hygiene;updateEnvironmentalDirt(city,.1);assert.equal(swimmer.dirtSources.barro,before);assert.equal(swimmer.needs.hygiene,hygiene);assert.equal(swimmer.dirtContactLoads.left.remaining,0);
});

test('real vehicle migration methods retain dirt sources, zones, tint and individual wheel loads',()=>{
  const {city}=fixture();city.createEntity=properties=>({id:50,...properties});city.world.spawnCenter={x:12,y:12};const vehicles=new CityVehicles(city);city.vehicles=vehicles;
  const bicycle={id:1,good:'bicicleta',active:true,scrapped:false,ownerAccountId:'person:1',condition:90,distance:12,entity:{x:5,y:5}};soilDirt(bicycle,'tinta',20,0x334455,'feet');soilDirt(bicycle,'tinta',10,0xaa2244,'feet');bicycle.dirtContactLoads={'wheel:0':{kind:'tinta',color:0x334455,amount:.9,remaining:.3}};vehicles.units.set(1,bicycle);vehicles.activeCount=1;
  const preview=vehicles.personalMobilityAssets('person:1')[0];assert.deepEqual(preview.dirtSources,bicycle.dirtSources);assert.notEqual(preview.dirtSources,bicycle.dirtSources);
  assert(vehicles.reserveWorldMigrationAssets('move:1','person:1'));const assets=vehicles.departWorldMigrationAssets('move:1','person:1');assert.equal(vehicles.units.size,0);
  assert(vehicles.receiveWorldMigrationAssets('person:2',assets,'move:1'));const received=[...vehicles.units.values()][0];for(const field of ['dirtSources','dirtZones','dirtTints','dirtTintColor','dirtContactLoads'])assert.deepEqual(received[field],bicycle[field],field);
  assert.notEqual(received.dirtContactLoads,assets[0].dirtContactLoads);
});

test('ordinary graph snapshots retain animal/vehicle/object dirt and wheel charge without runtime caches',()=>{
  const {city,animal,vehicle,move}=fixture();const bench={id:3,x:5.5,y:5.4};city.furniture.benches.push(bench);updateEnvironmentalDirt(city,.1);move(vehicle,0,.4);move(animal,0,.6);
  const sender=new CityStateGraph(),receiver=new CityStateGraph(),copy=receiver.apply(structuredClone(sender.encode({city}))).city;
  assert.deepEqual(copy.fauna.animals.get(1).dirtSources,animal.dirtSources);assert.deepEqual(copy.vehicles.units.get(2).dirtContactLoads,vehicle.dirtContactLoads);assert.deepEqual(copy.furniture.benches[0].dirtSources,bench.dirtSources);
  assert.equal(Object.keys(city).some(k=>/dirt.*cache|environment.*motion/i.test(k)),false);
  soilDirt(vehicle,'tinta',20,0x223344,'side');soilDirt(vehicle,'tinta',10,0xdd4422,'side');receiver.apply(structuredClone(sender.encode({city})));assert.deepEqual(copy.vehicles.units.get(2).dirtTints,vehicle.dirtTints);
});

test('contact history resets across interiors, raised poses and teleports before ground contact resumes',()=>{
  for(const transition of ['indoor','height','teleport']){
    const {city}=fixture();city.fauna.animals.clear();city.vehicles.units.clear();
    const citizen=person(1,5,5);city.citizens.push(citizen);updateEnvironmentalDirt(city,.1);
    citizen.entity.y+=.5;updateEnvironmentalDirt(city,.1);assert(citizen.dirtSources.barro>0);
    const before=citizen.dirtSources.barro;
    if(transition==='indoor')citizen.indoorLocation={buildingId:1};
    if(transition==='height')citizen.entity.altitude=10;
    citizen.entity.y+=transition==='teleport'?10:.5;updateEnvironmentalDirt(city,.1);
    assert.equal(citizen.dirtSources.barro,before,transition);
    delete citizen.indoorLocation;delete citizen.entity.altitude;
    citizen.entity.y+=.5;updateEnvironmentalDirt(city,.1);
    if(transition!=='teleport')assert.equal(citizen.dirtSources.barro,before,'return to ground starts new history');
    citizen.entity.y+=.5;updateEnvironmentalDirt(city,.1);assert(citizen.dirtSources.barro>before,transition);
  }
});

test('relative fauna height and absolute citizen height retain the surface contact cutoff',()=>{
  const {city,animal,move}=fixture();city.vehicles.units.clear();
  animal.altitude=-1;updateEnvironmentalDirt(city,.1);move(animal,0,.5);assert.equal(animal.dirtSources,undefined);
  animal.altitude=0;move(animal,0,.5);assert.equal(animal.dirtSources,undefined);move(animal,0,.5);assert(animal.dirtSources.barro>0);
  const citizen=person(1,5,5);citizen.altitude=10;city.citizens.push(citizen);updateEnvironmentalDirt(city,.1);
  citizen.entity.y+=.5;updateEnvironmentalDirt(city,.1);assert.equal(citizen.dirtSources,undefined);
  delete citizen.altitude;citizen.entity.y+=.5;updateEnvironmentalDirt(city,.1);assert.equal(citizen.dirtSources,undefined);
  citizen.entity.y+=.5;updateEnvironmentalDirt(city,.1);assert(citizen.dirtSources.barro>0);
});

test('shared wash clears existing cleanliness and preserves the established human zone/wardrobe effects',()=>{
  const c=person(1,0,0);soilDirt(c,'sangue',12,null,'braço');assert(Math.abs(c.dirtZones.arms-15.6)<1e-10);assert.equal(c.needs.hygiene,97);assert(Math.abs(c.wardrobe[0].dirt-4.2)<1e-10);
  const object={cleanliness:100};soilDirt(object,'barro',20);assert.equal(object.cleanliness,80);washDirt(object,.5);assert.equal(object.cleanliness,90);assert.equal(object.dirtSources.barro,10);assert.equal(dirtVisual({dirtSources:{areia:50}}).hex,DIRT_COLORS.areia);
});

test('washing zero and nonzero dirt preserves rounding, tint removal and pollution dose',()=>{
  const subject={dirtSources:{barro:1.23,tinta:0,terra:-0},dirtZones:{feet:2.35,legs:0,arms:-0},dirtTintColor:0x123456,wardrobe:[{dirt:3.45}],wearingIndex:0,cleanliness:80};
  assert(Math.abs(washDirt(subject,.3)-1.4)<1e-12);
  assert.deepEqual(subject,{dirtSources:{barro:.86,tinta:0,terra:0},dirtZones:{feet:1.65,legs:0,arms:0},wardrobe:[{dirt:2.42}],wearingIndex:0,cleanliness:86});
  const invalid={dirtSources:{terra:0},dirtZones:{feet:0}};
  washDirt(invalid,NaN);assert(Number.isNaN(invalid.dirtSources.terra));assert(Number.isNaN(invalid.dirtZones.feet));
});

test('washing counts a garment worn in several slots once and leaves the spare dry',()=>{
  const c={wardrobe:[{dirt:4},{dirt:8},{dirt:16}],wearingIndex:0,lowerWearIndex:0,footwearIndex:1,headwearIndex:-1,handwearIndex:1};
  assert.equal(washDirt(c,.5),6);
  assert.deepEqual(c.wardrobe,[{dirt:2},{dirt:4},{dirt:16}]);
});

test('frontage cleaning removes facade dirt while preserving interior cleanliness',async()=>{
  const {CityGigs}=await import('../js/city_gigs.js');
  const city={sanitation:{streetFeces:new Map()},economy:{}},building={id:1,door:{x:4,y:4},cleanliness:80,frontageCleanliness:30};
  soilDirt(building,'tinta',70,0x217da5,'side');building.cleanliness=80;
  const gigs=new CityGigs(city);
  gigs.clean({scope:'frontage'},building);
  assert.equal(building.frontageCleanliness,65);assert.equal(building.dirtSources.tinta,35);assert.equal(building.cleanliness,80);
  gigs.clean({scope:'frontage'},building);
  assert.equal(building.frontageCleanliness,100);assert.equal(dirtVisual(building).level,0);assert.equal(building.dirtTintColor,undefined);assert.equal(building.cleanliness,80);
});

test('multi-color dirt keeps previous paint, exposes secondary/mixed colors, and avoids residual blue snap',async()=>{
  const {blendWeightedColors}=await import('../js/city_dirt.js');
  const bike={};
  soilDirt(bike,'tinta',40,0xff0000);
  // A tiny drop of purple must never overwrite accumulated red dirt
  soilDirt(bike,'tinta',.04,0x8800cc);
  const afterDrop=dirtVisual(bike);
  assert.equal(afterDrop.hex,0xff0000,'dominant red stays primary after minor purple contact');
  assert.equal(afterDrop.secondaryHex,0x8800cc);
  assert.ok(afterDrop.secondaryRatio>0&&afterDrop.secondaryRatio<.01);
  assert.equal(afterDrop.layers.length,2);

  // Equal heavy amounts + mud coexist cleanly and mix physically
  const mixedBike={};
  soilDirt(mixedBike,'tinta',22,0xff0000);
  soilDirt(mixedBike,'tinta',18,0x0000ff);
  soilDirt(mixedBike,'barro',15);
  const vis=dirtVisual(mixedBike);
  assert.equal(vis.layers.length,3);
  assert.equal(vis.hex,0xff0000);
  assert.ok(vis.layers.some(l=>l.hex===0x0000ff)&&vis.layers.some(l=>l.kind==='barro'));
  assert(vis.secondaryRatio>.5);
  const purpleMix=blendWeightedColors([{hex:0xff0000,amount:10},{hex:0x0000ff,amount:10}]);
  assert((purpleMix>>16&255)>150&&(purpleMix&255)>150&&(purpleMix>>8&255)===0,'red + blue mix yields vibrant purple');
  const equalBike={};soilDirt(equalBike,'tinta',20,0xff0000);soilDirt(equalBike,'tinta',20,0x0000ff);
  assert.equal(dirtVisual(equalBike).mixHex,purpleMix);
  assert.equal(equalBike.dirtTintColor,purpleMix);

  // Adding more than 6 distinct paint colors folds nearest colors instead of dropping or overwriting
  const rainbow={};
  for(const c of [0xff0000,0x00ff00,0x0000ff,0xffff00,0xff00ff,0x00ffff,0xfe0202])soilDirt(rainbow,'tinta',5,c);
  assert.ok(Object.keys(rainbow.dirtTints).length<=6);
  assert.equal(rainbow.dirtSources.tinta,35);

  // Washing down below 1 retains custom tint color instead of snapping to default blue (0x3b78b8)
  const faded={};
  soilDirt(faded,'tinta',40,0xff0000);
  soilDirt(faded,'tinta',20,0x00ff00);
  washDirt(faded,.99);
  assert(faded.dirtSources.tinta>0&&faded.dirtSources.tinta<=1);
  assert.equal(dirtVisual(faded).hex,0xff0000,'residual tint below 1 stays red rather than blue fallback');
  assert.equal(dirtVisual(faded).secondaryHex,0x00ff00);
  assert(Math.abs(dirtVisual(faded).secondaryRatio-1/3)<.02);
  washDirt(faded,1);
  assert.equal(faded.dirtTintColor,undefined);
  assert.equal(faded.dirtTints,undefined);
});

test('walking citizens on dry dirt roads accumulate bounded foot dirt without dropping street mud stains',()=>{
  const {city,move}=fixture(TILE_ROAD_GRASS);
  city.fauna.animals.clear();city.vehicles.units.clear();
  const walker=person(20,5,5);city.citizens.push(walker);
  updateEnvironmentalDirt(city,.1);
  for(let i=0;i<40;i++)move(walker,0,.25,.1);
  assert(walker.dirtSources.barro>0&&walker.dirtSources.barro<1.5,`10 tiles walked gave barro=${walker.dirtSources.barro}`);
  assert.equal(walker.dirtZones.legs,0);
  assert.equal(walker.dirtZones.torso,0);
  city.setTile(TILE_ROAD);move(walker,0,.5,.1);
  assert.equal(city.sanitation.stains.size,0);
});
