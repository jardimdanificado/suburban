import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceCitizenInterior,syncCitizenInterior,timeInteriorJourney} from '../js/city_interiors.js';
import {interiorRoute,interiorUsePoint} from '../js/city_interior_layout.js';
import {CityStateGraph} from '../js/city_state.js';
import {bodyMovementSpeedFactor} from '../js/city_body_metrics.js?v=body-morph-4';
import {injuryMovementFactor} from '../js/city_injury_effects.js';
import {CityVoting} from '../js/city_voting.js';
import {setup} from './helpers/city.mjs';

test('ordinary interior access moves along every segment without jumping through the corner',()=>{
 const c={entity:{x:0,y:0},indoorLocation:{position:{x:0,y:0,z:0},path:[{x:3,y:0,z:0},{x:3,y:4,z:0}],targetUnitId:'desk'}};
 timeInteriorJourney(c.indoorLocation);assert.equal(c.indoorLocation.path.length,2);
 const minute=1/(bodyMovementSpeedFactor(c)*injuryMovementFactor(c));
 for(let i=1;i<=7;i++){
  advanceCitizenInterior({minute:i},c,minute);
  assert.ok(Math.abs(c.entity.x-Math.min(i,3))<1e-5);assert.ok(Math.abs(c.entity.y-Math.max(0,i-3))<1e-5);
  if(i<7)assert.equal(c.indoorLocation.unitId,undefined);
 }
 assert.equal(c.indoorLocation.unitId,'desk');
});
function electionFixture(){
 const c={id:1,entity:{x:.5,y:.5},task:null,path:[],needs:{food:90,water:90,energy:80,toilet:90,hygiene:90,health:90},sleep:{active:false,minutes:395}};
 const hall={id:2,door:{x:100.5,y:.5},entity:{destroyed:false}},city={minute:480,world:{getTile:()=>0},society:{citizen:()=>c},building:()=>hall,urgentNeed:()=>null,findPath:()=>[{...hall.door}]};
 const e={id:1,pollingBuildingId:2,voteAt:480},row={citizenId:1,plannedAt:600};return {c,city,e,row,voting:new CityVoting(city)};
}
test('awake voters with unfinished sleep can leave, while active sleep and hygiene recovery remain protected',()=>{
 const f=electionFixture();f.row.plannedAt=480;f.voting.route(f.e,f.row);assert.equal(f.c.task,'vote');
 for(const task of ['energy','hygiene']){const g=electionFixture();g.c.task=task;if(task==='energy')g.c.sleep.active=true;else g.c.needs.hygiene=20;
  assert.equal(g.voting.route(g.e,g.row),false);assert.equal(g.c.task,task);
 }
});
test('voting departs ahead of planned arrival using the actual route, with a bounded planning pass',()=>{
 const f=electionFixture();f.row.plannedAt=720;assert.equal(f.voting.route(f.e,f.row),true);assert.ok(f.row.departureAt<f.row.plannedAt-50);assert.equal(f.c.task,null);
 f.city.minute=f.row.departureAt;assert.equal(f.voting.route(f.e,f.row),true);assert.equal(f.c.task,'vote');
});
test('urgent health and hygiene interrupt active sleep before terminal health, preserving remaining sleep',()=>{
 for(const need of ['health','hygiene']){
  const city=setup({starter:true,population:8}),c=city.citizens.find(c=>city.society.isAdult(c));
  for(const key in c.needs)c.needs[key]=90;c.needs[need]=need==='health'?19:5;c.needs.energy=10;
  c.task='energy';c.path=[];c.indoorLocation=null;c.deliveryId=null;c.cleaningJobId=null;c.workMeal=null;c.sleep={active:true,minutes:200,lastMinute:city.minute,lastWakeAt:0,completed:0};
  const selected=[];city.chooseTask=(person,urgent)=>{if(person===c){selected.push(urgent);person.task=urgent;person.path=[];}};city.performTask=()=>{};
  city.stepMinute();assert.ok(selected.includes(need));assert.equal(c.sleep.active,false);assert.ok(c.sleep.minutes>=200&&c.sleep.minutes<480);
 }
});

test('long detours advance voting departure more than a short direct route',()=>{
 const direct=electionFixture(),detour=electionFixture();direct.row.plannedAt=detour.row.plannedAt=1000;
 detour.city.findPath=()=>[{x:.5,y:100.5},{x:100.5,y:100.5},{x:100.5,y:.5}];
 direct.voting.route(direct.e,direct.row);detour.voting.route(detour.e,detour.row);
 assert.ok(detour.row.departureAt<direct.row.departureAt-100);
});

test('a legacy timed interior save rebuilds a real route without jumping to the destination',async()=>{
 const {interiorUsePoint}=await import('../js/city_interior_layout.js');
 const b={id:'b',entity:{x:10,y:20},width:1,depth:4,floors:3,rotation:0,layoutRevision:1,circulation:[],units:[]};
 for(let z=0;z<3;z++)for(let y=0;y<4;y++)b.units.push({id:`${z}:${y}`,x:0,y,z,roomType:'circulation'});
 const target=interiorUsePoint(b,b.units.at(-1),'bathroom'),position={x:10.5,y:20.5,z:0};
 const c={id:4,entity:{x:position.x,y:position.y},indoorLocation:{buildingId:'b',position:{...position},path:[target],travelRemaining:.01,targetUnitId:'desk'}};
 advanceCitizenInterior({minute:1,building:id=>id==='b'?b:undefined},c,.01);
 assert.equal(c.indoorLocation.travelRemaining,undefined);assert.ok(c.indoorLocation.path.length>1);
 assert.ok(Math.hypot(c.entity.x-position.x,c.entity.y-position.y,c.indoorLocation.position.z)<.02);assert.equal(c.indoorLocation.unitId,undefined);
});

function disconnectedLegacyJourney(){
 const city=setup({starter:true,population:8}),building=city.townhall(),room=building.units.find(u=>u.x===1&&u.y===0&&u.z===1);
 const door={...building.door,z:0},target=interiorUsePoint(building,room,'workspace'),itinerary=interiorRoute(building,door,target);
 assert(itinerary?.length,'the saved destination has a validated entrance itinerary');
 const position={x:building.entity.x+.16601957715883,y:building.entity.y+2.44466014094705,z:0};
 assert.equal(interiorRoute(building,position,target),null,'the saved point selects a disconnected walk component');
 assert.equal(interiorRoute(building,target,door),null,'the furniture use point also needs its walked entrance itinerary to exit');
 let previous=door,onItinerary=false;
 for(const next of itinerary){
  const dx=next.x-previous.x,dy=next.y-previous.y,dz=next.z-previous.z,length=dx*dx+dy*dy+dz*dz;
  const t=length?Math.max(0,Math.min(1,((position.x-previous.x)*dx+(position.y-previous.y)*dy+(position.z-previous.z)*dz)/length)):0;
  if(Math.hypot(position.x-previous.x-dx*t,position.y-previous.y-dy*t,position.z-previous.z-dz*t)<1e-8)onItinerary=true;
  previous=next;
 }
 assert(onItinerary,'the saved position lies on the validated original route');
 const c={id:9999,entity:{x:position.x,y:position.y},task:'work',targetId:building.id,path:[],indoorLocation:{buildingId:building.id,position:{...position},path:[target],travelRemaining:1,targetUnitId:room.id,targetRoomType:'workspace',roomType:'circulation',phase:'walking'}};
 return {city,building,room,door,target,position,c};
}
function walkLegacyJourney(city,c,finished){
 const minutes=.05/(bodyMovementSpeedFactor(c)*injuryMovementFactor(c));let steps=0;
 while(!finished()&&steps++<2000){
  const before={...c.indoorLocation.position};advanceCitizenInterior(city,c,minutes);
  const after=c.indoorLocation?.position||{x:c.entity.x,y:c.entity.y,z:0};
  assert(Math.hypot(after.x-before.x,after.y-before.y,after.z-before.z)<=.050001,'restored movement stays within walking speed');
 }
 assert(finished(),'the restored itinerary finishes without remaining stuck');
}
test('a legacy arrival resumes from its validated segment and retains a usable exit itinerary',()=>{
 const {city,building,room,door,target,position,c:saved}=disconnectedLegacyJourney();
 const {c}=new CityStateGraph().apply(new CityStateGraph().encode({city,c:saved}));
 assert.equal(c.indoorLocation.travelRemaining,1,'the graph snapshot preserves the legacy timer before recovery');
 assert.notEqual(c.indoorLocation,saved.indoorLocation);
 advanceCitizenInterior(city,c,.01);
 assert.equal(c.indoorLocation.travelRemaining,undefined,'a disconnected nearest node must not retain the old timer forever');
 assert(Math.hypot(c.entity.x-position.x,c.entity.y-position.y,c.indoorLocation.position.z)<=.02,'restoring does not jump to a graph node');
 assert.notEqual(c.indoorLocation.unitId,room.id);
 walkLegacyJourney(city,c,()=>c.indoorLocation?.unitId===room.id);
 assert.deepEqual(c.indoorLocation.position,target);
 c.task='walk';c.targetId=null;c.path=[{x:door.x+1,y:door.y}];
 assert.equal(syncCitizenInterior(city,c),false);assert(c.indoorLocation.exiting);
 walkLegacyJourney(city,c,()=>!c.indoorLocation);
 assert(Math.hypot(c.entity.x-building.door.x,c.entity.y-building.door.y)<1e-8,'the resident reaches the real exterior door');
});
test('a legacy exit without a saved trail retraces the validated entrance itinerary',()=>{
 const {city,building,door,target,c}=disconnectedLegacyJourney();
 Object.assign(c.entity,{x:target.x,y:target.y});
 Object.assign(c.indoorLocation,{position:{...target},path:[door],exiting:true,phase:'leaving',targetUnitId:null,targetRoomType:null});
 assert.equal(c.indoorLocation.trail,undefined);
 advanceCitizenInterior(city,c,.01);
 assert.equal(c.indoorLocation.travelRemaining,undefined,'an old exit recovers even when direct route reconstruction fails');
 assert(Math.hypot(c.entity.x-target.x,c.entity.y-target.y,c.indoorLocation.position.z-target.z)<=.02,'exit recovery does not teleport');
 walkLegacyJourney(city,c,()=>!c.indoorLocation);
 assert(Math.hypot(c.entity.x-building.door.x,c.entity.y-building.door.y)<1e-8,'the old exit ends at the physical doorway');
});

test('unfinished sleep does not cancel an awake, rested voter on the next simulation minute',()=>{
 const city=setup({starter:true,population:8}),c=city.citizens.find(c=>city.society.isAdult(c));
 for(const key in c.needs)c.needs[key]=90;
 c.task='vote';c.path=[{x:100.5,y:100.5}];c.indoorLocation=null;c.deliveryId=null;c.cleaningJobId=null;c.workMeal=null;c.conversation=null;
 c.sleep={active:false,minutes:395,lastMinute:city.minute-1,lastWakeAt:0,completed:0};
 city.stepMinute();assert.equal(c.task,'vote');assert.equal(c.sleep.active,false);assert.equal(c.sleep.minutes,395);
});

test('early voting estimates keep the existing two-route-per-minute budget',()=>{
 const f=electionFixture();let searches=0;f.city.findPath=()=>{searches++;return [{x:100.5,y:.5}];};
 Object.assign(f.e,{status:'voting',closesAt:1080,queue:[],stations:[],routingCursor:0,electorate:Array.from({length:8},()=>({citizenId:1,status:'pending',plannedAt:1000,nextAttemptAt:480}))});f.e.roll=new Map();f.city.politics={active:f.e};
 f.voting.updateMinute();assert.equal(searches,2);assert.equal(f.e.electorate.filter(row=>row.departureAt!=null).length,2);
});

test('voting waits for an existing vehicle journey instead of replacing its destination',()=>{
 for(const journey of [{localBoatTrip:{}},{sharedBoatRide:{state:'aboard'}},{mobilityTrip:{stage:'riding'},ridingVehicleId:9}]){
  const f=electionFixture();Object.assign(f.c,journey);f.c.task='work';f.voting.route(f.e,f.row);
  assert.equal(f.c.task,'work');assert.equal(f.c.voting,undefined);
 }
});
