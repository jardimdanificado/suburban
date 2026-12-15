import test from 'node:test';
import assert from 'node:assert/strict';
import {CitySimulationBridge,sampleCitizenMotion} from '../js/city_sim_bridge.js';
import {queueMotion,sampleRoundedMotion,MOTION_BUFFER_MS} from '../js/city_motion.js';
import {TILE_FLOOR} from '../js/world_gen.js';
import {packCitizenFrame} from '../js/citizen_motion.js';

function fixture(population=1){
 const citizens=Array.from({length:population},(_,i)=>({id:i+1,needs:{},path:[],entity:{x:10.5,y:10.5}}));
 const byId=new Map(citizens.map(c=>[c.id,c])),counts={collision:0,passes:0,lookups:0};
 const iterator=citizens[Symbol.iterator].bind(citizens);
 citizens[Symbol.iterator]=()=>{counts.passes++;return iterator();};
 const grid=new Uint8Array(32*32);
 const city={citizens,world:{width:32,height:32,revision:1,getTile:()=>TILE_FLOOR},occupied:new Set(),obstacleRevision:1,
  society:{citizen(id){counts.lookups++;return byId.get(id);}},vehicles:{units:new Map()},
  _ensureBlockedGrid(){counts.collision++;return grid;}};
 const bridge=new CitySimulationBridge({city,entities:citizens.map(c=>c.entity),nextId:population+1,time:{paused:false},changed(){},notice(){}});
 for(const c of citizens)bridge.motionSamples.set(c.id,{id:c.id,citizen:c,entity:c.entity,city,from:{...c.entity},to:{...c.entity}});
 const positions=new Float64Array(population*4);
 citizens.forEach((c,i)=>positions.set([c.id,c.entity.x,c.entity.y,0],i*4));
 return{city,bridge,counts,packet:{positions,tick:0,elapsed:0}};
}

test('overview control follows panels, indoor inspection and pause without duplicate requests',()=>{
 const {bridge,city}=fixture(),sent=[];
 bridge.worker={postMessage:msg=>sent.push(msg)};bridge.active=true;
 let overview=true;bridge.overview=()=>overview;
 bridge.control();bridge.control();overview=false;bridge.control();
 overview=true;city.detailedInteriorBuildingId=1;bridge.control();
 city.detailedInteriorBuildingId=null;bridge.control();bridge.time.paused=true;bridge.control();
 assert.deepEqual(sent.map(msg=>msg.overview),[true,false,false,true,false]);
});

test('stationary fauna leave the frame loop and wake for turns and departures',()=>{
 const {bridge,city}=fixture(),animal={id:7,x:1,y:1,entity:{x:1,y:1}};
 city.fauna={animals:new Map([[7,animal]])};
 const send=(t,x,angle)=>bridge.applyAnimalPositions(Float64Array.of(7,x,1,angle,0,0),t);
 for(let i=0;i<20;i++)send(i*100,1,0);
 assert.equal(bridge.movingAnimals.size,0);assert.equal(bridge.animalMotion.get(7).points.length,2);
 send(2000,1,1);assert.equal(bridge.movingAnimals.size,1);
 bridge.interpolate(1950+MOTION_BUFFER_MS);assert.equal(animal.angle,.5);
 bridge.interpolate(2000+MOTION_BUFFER_MS);assert.equal(bridge.movingAnimals.size,0);
 send(2300,2,1);bridge.interpolate(2150+MOTION_BUFFER_MS);assert(animal.x>1&&animal.x<2);
 bridge.interpolate(2300+MOTION_BUFFER_MS);assert.equal(animal.x,2);
 assert.equal(bridge.movingAnimals.size,0);
});

test('unchanged citizens retire from frame interpolation without querying collision grids',t=>{
 let now=1000;t.mock.method(performance,'now',()=>now);
 const {bridge,counts,packet}=fixture(1024);
 for(let i=0;i<30;i++){
  now+=100;bridge.receiveMotion(packet);bridge.interpolate(now+16);
  assert.equal(bridge.motion.size,0,'stationary people must not stay scheduled between packets');
 }
 assert.equal(counts.collision,0,'an unchanged position does not need a walkability search');
 for(const sample of bridge.motionSamples.values())assert.ok(sample.points.length<=2,'idle history stays bounded');
});

test('settled packets refresh needs and anchors until a departure, entry or floor change',t=>{
 let now=1000;t.mock.method(performance,'now',()=>now);
 const {bridge,packet,city}=fixture(),c=city.citizens[0],sample=bridge.motionSamples.get(1);
 packet.inside=Float64Array.of(1,NaN,NaN,NaN);packet.needs=new Float64Array(12);
 function send(){now+=100;packet.needs[0]++;bridge.receiveMotion(packet);bridge.interpolate(now+MOTION_BUFFER_MS);}
 send();send();send();const anchor=sample.points[0];send();
 assert.equal(sample.points[0],anchor);assert.equal(anchor.at,now-100);assert.equal(sample.points[1].at,now);
 assert.equal(c.needs.food,4);assert.equal(c._renderInside,false);
 packet.positions[1]=11;packet.positions[3]=1;send();assert.equal(c.entity.x,11);assert(c._renderPathActive);
 packet.positions[3]=0;packet.inside.set([1,11,10.5,0]);send();send();send();
 assert(c._renderInside);assert.equal(c._renderIndoorPosition.z,0);
 const indoor=sample.points[0];send();assert.equal(sample.points[0],indoor);
 packet.inside[3]=2;send();send();assert.equal(c._renderIndoorPosition.z,2);
 packet.inside.fill(NaN,1);send();send();assert.equal(c._renderInside,false);
});

test('idle retirement preserves buffered departures, corners, stops and restarts',t=>{
 let now=1000;t.mock.method(performance,'now',()=>now);
 const {bridge,packet,city}=fixture(),entity=city.citizens[0].entity;
 const reference={entity:{...entity},to:{...entity}};
 for(let tick=0;tick<100;tick++){
  const x=tick<30?10.5:tick<40?10.5+(tick-29)*.1:tick<70?11.5:11.5+(tick-69)*.1;
  const y=tick<35?10.5:tick<45?10.5+(tick-34)*.1:11.5;
  now=1000+tick*100;packet.positions.set([1,x,y,Number(tick>=30&&tick<45||tick>=70)]);
  bridge.receiveMotion(packet);queueMotion(reference,x,y,now);
  for(let frame=0;frame<100;frame+=10){
   bridge.interpolate(now+frame);sampleRoundedMotion(reference,now+frame);
   assert.ok(Math.abs(entity.x-reference.entity.x)<1e-12,`x differs at ${tick}:${frame}`);
   assert.ok(Math.abs(entity.y-reference.entity.y)<1e-12,`y differs at ${tick}:${frame}`);
  }
 }
 bridge.interpolate(now+1000);sampleRoundedMotion(reference,now+1000);
 assert.deepEqual(entity,reference.entity);
});

test('compact packets apply citizen poses once before sampling the new movement',()=>{
 const {bridge,counts,packet,city}=fixture(12);
 packet.boatRiders=Float64Array.from(city.citizens.flatMap(c=>[c.id,0,0]));
 packet.boatTows=new Float64Array();packet.fishing=new Float64Array();packet.benchSeats=[];
 counts.passes=0;counts.lookups=0;bridge.receiveMotion(packet);
 assert.equal(counts.passes,3,'tow, fishing and bench cleanup each need only one population pass');
 assert.equal(counts.lookups,12,'boat membership must be applied only once');
});

test('inactive pose streams stop scanning residents after the final clearing packet',()=>{
 const {bridge,counts,city}=fixture(12),people=structuredClone([...city.citizens]),previous={};
 const send=(graph=false)=>bridge.receiveMotion(packCitizenFrame(people,previous,graph));
 send(true);counts.passes=counts.lookups=0;send();send();
 assert.equal(counts.passes,0);assert.equal(counts.lookups,0);
 people[0].boatClass='launch';people[0].boatVehicleId=8;
 people[1].fishingPose={water:{x:1,y:2}};people[2].localBoatTrip={};
 Object.assign(people[3],{seatId:'1:0',seated:true,furnitureUse:{type:'bench',id:'bench:1:0'}});
 send();const [rider,angler,tow,seated]=city.citizens;
 assert.equal(rider.boatVehicleId,8);assert(angler.fishingPose);assert(tow._boatTowMotion);assert(seated.seated);
 people[0].boatClass=people[0].boatVehicleId=people[1].fishingPose=people[2].localBoatTrip=people[3].seatId=null;
 send();assert.equal(rider.boatVehicleId,null);assert(!angler.fishingPose);assert(!tow._boatTowMotion);assert(!seated.seated);
 counts.passes=counts.lookups=0;send();assert.equal(counts.passes,0);assert.equal(counts.lookups,0);
 send(true);assert.equal(counts.passes,3);assert.equal(counts.lookups,12);
});

test('combined position and interior packets sample a moving citizen once per delivery',t=>{
 let now=1000;t.mock.method(performance,'now',()=>now);
 const {bridge,packet,counts}=fixture();
 packet.inside=Float64Array.of(1,NaN,NaN,NaN);
 bridge.receiveMotion(packet);
 for(let i=1;i<=6;i++){
  now+=100;packet.positions.set([1,10.5+i*.1,10.5,1]);
  counts.collision=0;bridge.receiveMotion(packet);
  assert.equal(counts.collision,1);
 }
 assert.equal(counts.lookups,0,'the paired pose reuses the citizen already bound to the sample');
});

test('frames reuse the current curve until an obstacle changes or the next segment starts',t=>{
 let now=1000;t.mock.method(performance,'now',()=>now);
 const {bridge,city,packet,counts}=fixture(),person=city.citizens[0];
 const grid=city._ensureBlockedGrid();
 bridge.receiveMotion(packet);
 now+=100;packet.positions.set([1,11.5,10.5,1]);bridge.receiveMotion(packet);
 now+=100;packet.positions.set([1,12.5,10.5,1]);bridge.receiveMotion(packet);
 const checks=counts.collision;
 for(let i=0;i<10;i++)bridge.interpolate(now+i);
 assert.equal(counts.collision,checks);
 assert.equal(person.entity.x,10.79);
 const before=person.entity.x;
 grid[10*32+11]=1;city.obstacleRevision++;
 bridge.interpolate(now+10);assert.equal(person.entity.x,before);
 grid[10*32+11]=0;city.obstacleRevision++;
 bridge.interpolate(now+11);assert.equal(person.entity.x,10.81);
 bridge.interpolate(now+90);assert.equal(person.entity.x,11.6);
 assert.equal(counts.collision,checks+3);
});

test('indoor packets consume one bounded movement queue for position and height',t=>{
 let now=1000;t.mock.method(performance,'now',()=>now);
 const {bridge,packet,city}=fixture(),c=city.citizens[0];
 c.indoorLocation={buildingId:2,position:{x:10.5,y:10.5,z:0}};
 for(let tick=0;tick<1000;tick++){
  now+=100;const x=10.5+tick*.01,z=tick*.001;
  packet.positions.set([1,x,10.5,0]);packet.inside=Float64Array.of(1,x,10.5,z);
  bridge.receiveMotion(packet);bridge.interpolate(now+16);
  assert.equal(c._renderIndoorPosition.x,c.entity.x);assert.equal(c._renderIndoorPosition.y,c.entity.y);
  assert(c._renderIndoorPosition.x<=x&&c._renderIndoorPosition.x>=x-.02,'indoor movement uses the same short observation buffer');
  assert(c._renderIndoorPosition.z<=z&&c._renderIndoorPosition.z>=z-.002,'height follows the position buffer');
  assert.equal(bridge.interiorMotion.get(1),bridge.motionSamples.get(1),'interior and exterior consume the same queue');
  assert.ok(bridge.motionSamples.get(1).points.length<=4,'consumed indoor samples do not accumulate until the next graph');
 }
 bridge.interpolate(now+1000);assert.deepEqual(c._renderIndoorPosition,{x:10.5+999*.01,y:10.5,z:999*.001});
 assert(bridge.motionSamples.get(1).points.length<=2);
});

test('motion application exposes its own cost independently of the frame profiler',t=>{
 let now=1000;t.mock.method(performance,'now',()=>now);
 const {bridge,packet,city}=fixture();city.profileDiagnostics=true;
 t.mock.method(bridge,'applyAnimalPositions',()=>{now+=7;});
 bridge.receiveMotion(packet);
 assert.equal(bridge.metrics?.motionApplyMs,7);
 assert.equal(bridge.metrics?.maxMotionApplyMs,7);
 assert.equal(bridge.metrics?.motionPackets,1);
 t.mock.method(bridge,'applyAnimalPositions',()=>{now+=2;});
 bridge.receiveMotion(packet);
 assert.equal(bridge.metrics.motionApplyMs,2);assert.equal(bridge.metrics.maxMotionApplyMs,7);
 assert.equal(bridge.metrics.motionPackets,2);
});

test('one pose application preserves boarding, seating, fishing and their cleanup',t=>{
 let now=1000;t.mock.method(performance,'now',()=>now);
 const {bridge,packet,city}=fixture(3),[rider,seated,fisher]=city.citizens;
 const boat={id:7,boatClass:'launch',entity:{x:10.5,y:10.5},passengerIds:[]};
 city.vehicles.units.set(7,boat);
 seated.indoorLocation={buildingId:2,position:{x:10.5,y:10.5,z:0}};
 packet.boatRiders=Float64Array.of(1,7,2,2,0,0,3,0,0);
 packet.boatTows=new Float64Array();packet.fishing=Float64Array.of(3,1,0,12,13,1,0,19);
 packet.benchSeats=[{id:2,use:{id:'bench:9:0',type:'bench',posePoint:{x:10.5,y:10.5,z:.1}},facing:{x:11,y:10.5}}];
 packet.vehicles=Float64Array.of(7,15,16,0,0);
 bridge.receiveMotion(packet);bridge.interpolate(now+16);
 assert.equal(rider.boatVehicleId,7);assert.deepEqual(rider.entity,boat.entity);
 assert.equal(seated.seated,true);assert.equal(seated.indoorLocation,null);assert.equal(seated.furnitureUse.id,'bench:9:0');
 assert.deepEqual(fisher.fishingPose,{chair:true,boat:false,water:{x:12,y:13},salinity:'salt',zone:'shore'});
 now+=100;packet.boatRiders=Float64Array.of(1,0,0,2,0,0,3,0,0);packet.benchSeats=[];packet.fishing=new Float64Array();packet.vehicles=Float64Array.of(7,30,30,0,0);
 bridge.receiveMotion(packet);bridge.interpolate(now+1000);
 assert.equal(rider.boatVehicleId,null);assert.notDeepEqual(rider.entity,boat.entity);
 assert.equal(seated.seated,false);assert.equal(seated.furnitureUse,null);assert.equal(fisher.fishingPose,null);
});

test('paused snapshots, teleports and player input still snap to the authoritative point',t=>{
 let now=1000;t.mock.method(performance,'now',()=>now);
 const {bridge,packet,city}=fixture(),c=city.citizens[0];
 bridge.receiveMotion(packet);
 for(const mode of ['paused','teleport','player']){
  bridge.time.paused=mode==='paused';c.playerControlled=mode==='player';now+=100;
  const x=mode==='teleport'?28.5:mode==='player'?28.6:20.5;packet.positions.set([1,x,10.5,1]);
  bridge.receiveMotion(packet);
  assert.deepEqual(c.entity,{x,y:10.5});assert.equal(bridge.motion.size,0);
 }
});

test('stationary early exit never discards pending travel or blocked recovery',()=>{
 const world={revision:1,getTile:()=>TILE_FLOOR},sample={entity:{x:10.5,y:10.5},to:{}};
 queueMotion(sample,10.5,10.5,1000);queueMotion(sample,11.5,10.5,1100);queueMotion(sample,10.5,10.5,1200);
 assert.equal(sampleCitizenMotion(world,sample,1050+MOTION_BUFFER_MS),false);
 assert.equal(sample.entity.x,11);
 sample.entity.x=9.5;sample.points=[{x:10.5,y:10.5,at:1000},{x:10.5,y:10.5,at:1100}];
 assert.equal(sampleCitizenMotion(world,sample,1500),true);assert.equal(sample.entity.x,10.5);
});
