import test from 'node:test';
import assert from 'node:assert/strict';
import {CitySimulationBridge,sampleCitizenMotion} from '../js/city_sim_bridge.js?v=map-default-256-1';
import {queueMotion} from '../js/city_motion.js';
import {TILE_FLOOR,TILE_WATER} from '../js/world_gen.js';
import {setup} from './helpers/city.mjs';
import {packCitizenMotion} from '../js/citizen_motion.js';

const world={width:5,height:3,getTile(x){return x===1?TILE_WATER:TILE_FLOOR;}};
test('the compact motion stream advances the city clock without a full state snapshot',()=>{
 const city=setup({starter:true,population:1}),bridge=Object.create(CitySimulationBridge.prototype);
 Object.assign(bridge,{city,time:{paused:false},motionSamples:new Map(),motion:new Map(),interpolate(){},applyVehiclePositions(){}});
 bridge.receiveMotion({minute:1507,positions:new Float64Array(),tick:44,elapsed:11});
 assert.equal(city.minute,1507);assert.equal(city.world.clock.day,2);assert.equal(city.world.clock.hour,1);assert.equal(city.world.clock.minute,7);assert.equal(bridge.time.elapsed,11);
});
test('motion packets immediately synchronize visibility when a person enters and exits',()=>{
 const citizen={needs:{},entity:{x:.5,y:.5}},sample={id:4,citizen,entity:citizen.entity,from:{x:.5,y:.5},to:{x:.5,y:.5}},bridge=Object.create(CitySimulationBridge.prototype);
 Object.assign(bridge,{city:{world},time:{paused:false},motionSamples:new Map([[4,sample]]),motion:new Map(),interpolate(){},applyVehiclePositions(){}});
 bridge.receiveMotion({positions:new Float64Array([4,.5,.5]),indoors:new Uint8Array([1])});assert.equal(citizen._renderInside,true);
 bridge.receiveMotion({positions:new Float64Array([4,.5,.5]),indoors:new Uint8Array([0])});assert.equal(citizen._renderInside,false);
});
test('compact worker motion moves the entity onto its actual interior tile',()=>{
 const citizen={id:4,needs:{},entity:{x:.5,y:.5},indoorLocation:{buildingId:9,floor:0,position:{x:1,y:1,z:0}}};
 const sample={id:4,citizen,entity:citizen.entity,from:{x:.5,y:.5},to:{x:.5,y:.5}},bridge=Object.create(CitySimulationBridge.prototype);
 Object.assign(bridge,{city:{world,society:{citizen:id=>id===4?citizen:null}},time:{paused:false},motionSamples:new Map([[4,sample]]),motion:new Map(),interiorMotion:new Map(),vehicleMotion:new Map(),animalMotion:new Map(),interpolate(){},applyVehiclePositions(){}});
 bridge.receiveMotion({positions:new Float64Array([4,1,1]),inside:new Float64Array([4,1,1,0]),tick:1,elapsed:1});
 assert.equal(citizen.entity.x,1);assert.equal(citizen.entity.y,1);
 bridge.receiveMotion({positions:new Float64Array([4,2,1.5]),inside:new Float64Array([4,2,1.5,.9]),tick:2,elapsed:2});
 CitySimulationBridge.prototype.interpolate.call(bridge,performance.now()+700);
 assert.equal(citizen.entity.x,2);assert.equal(citizen.entity.y,1.5);assert.deepEqual(citizen._renderIndoorPosition,{x:2,y:1.5,z:.9});
 assert.equal(Object.keys(citizen).includes('_renderIndoorPosition'),false);
});

function doorwayFixture(){
 const c={id:1,path:[],needs:{},indoorLocation:null,entity:{x:9.5,y:10.5}};
 const city={citizens:[c],structureRevision:1,world:{width:32,height:32,revision:1,getTile:()=>TILE_FLOOR},occupied:new Set(['10,10','11,10']),obstacleRevision:1,society:{citizen:id=>id===1?c:null},vehicles:{units:new Map()}};
 const bridge=new CitySimulationBridge({city,entities:[c.entity],nextId:2,time:{paused:false},changed(){},notice(){}});
 bridge.motionSamples.set(1,{id:1,citizen:c,entity:c.entity,city,from:{...c.entity},to:{...c.entity}});
 return{c,bridge,source:{id:1,path:[],needs:{},entity:{...c.entity}}};
}
const displayed=c=>({x:c._renderIndoorPosition?.x??c.entity.x,y:c._renderIndoorPosition?.y??c.entity.y,z:c._renderIndoorPosition?.z??0});

test('discrete movement leaves an occupied indoor tile without collision recovery',t=>{
 let now=1000;t.mock.method(performance,'now',()=>now);
 const {c,bridge,source}=doorwayFixture();bridge.motionOptions={smoothMovement:false};
 const move=(x,inside)=>{
  now+=100;source.entity.x=x;source.indoorLocation=inside?{buildingId:2,position:{x,y:10.5,z:0},path:[{x:9.5,y:10.5,z:0}]}:null;
  bridge.receiveMotion({...packCitizenMotion([source],false),tick:now,elapsed:now/1000});
 };
 move(9.5,false);move(10.5,true);
 assert.equal(c.entity.x,10.5);assert.equal(bridge.motionSamples.get(1).points.length,0,'discrete movement consumes its indoor samples');
 move(9.5,false);
 assert.equal(c.entity.x,9.5,'the previous indoor pose allows the exit without a 600 ms recovery');
 assert.equal(c._renderInside,false);assert.equal(c._renderIndoorPosition,null);assert.equal(bridge.motion.size,0);
});

test('ground-floor entry and stair exit share one continuous pose before the next graph',t=>{
 let now=1000;t.mock.method(performance,'now',()=>now);
 const {c,bridge,source}=doorwayFixture();let previous=displayed(c),sawGroundEntry=false,sawStairs=false;
 for(now=1000;now<=3400;now+=10){
  bridge.interpolate(now);
  if(now%100===0){
   const tick=(now-1000)/100,x=tick<=8?9.5+tick*.2:tick<=10?11.1:Math.max(9.5,11.1-(tick-10)*.2);
   const inside=tick>=2&&tick<18,z=inside?Math.max(0,Math.min(tick-5,16-tick))*.1:0;
   source.entity.x=x;source.path=!inside&&tick<18?[{x:9.5,y:10.5}]:[];source.indoorLocation=inside?{buildingId:2,position:{x,y:10.5,z},path:[{x:9.5,y:10.5,z:0}]}:null;
   if(tick===6)c.indoorLocation={buildingId:2,position:{x,y:10.5,z},path:[]};
   const before=displayed(c),packet=packCitizenMotion([source],false);
   bridge.receiveMotion({...packet,tick,elapsed:tick/10});
   assert.deepEqual(displayed(c),before,'receiving a pose must not change its displayed timestamp');
   assert.equal(bridge.motionSamples.get(1).pathActive,tick<18,'the compact path bit includes the actual indoor route');
   if(tick===18)assert.equal(c._renderPathActive,true,'arrival keeps its walking pose until the displayed movement reaches the door');
  }
  bridge.interpolate(now);const current=displayed(c);
  assert(Math.hypot(current.x-previous.x,current.y-previous.y,current.z-previous.z)<=.023,'every frame follows the doorway and stairs at walking speed');
  if(c._renderInside&&current.z===0&&!c.indoorLocation)sawGroundEntry=true;
  if(current.z>.1)sawStairs=true;
  assert((bridge.motionSamples.get(1).points?.length||0)<=4,'the shared movement history stays bounded');
  previous=current;
 }
 assert(sawGroundEntry,'the compact stream recognizes a ground-floor entry before the graph');
 assert(sawStairs);assert.equal(c._renderInside,false);assert.equal(c._renderIndoorPosition,null);
 assert(c.indoorLocation,'the old graph may still claim that the person is indoors');
 assert.equal(c.entity.x,9.5,'the displayed person reaches the exterior door without collision recovery');
});

test('a finished indoor route remains active until the displayed person reaches its furniture',t=>{
 let now=1000;t.mock.method(performance,'now',()=>now);
 const {c,bridge,source}=doorwayFixture();
 for(let tick=0;tick<=10;tick++){
  now=1000+tick*100;const x=9.5+tick*.1;
  source.entity.x=x;source.indoorLocation={buildingId:2,position:{x,y:10.5,z:0},path:tick<10?[{x:10.5,y:10.5,z:0}]:[]};
  bridge.receiveMotion({...packCitizenMotion([source],false),tick,elapsed:tick/10});
 }
 assert.equal(bridge.motionSamples.get(1).pathActive,false,'the worker has reached the furniture');
 assert.equal(c._renderPathActive,true);assert(c.entity.x<10.5,'the displayed arrival is still in progress');
 bridge.interpolate(now+179);assert.equal(c._renderPathActive,true);
 bridge.interpolate(now+180);assert.equal(c._renderPathActive,false);assert.equal(c.entity.x,10.5);
});

test('the last exterior packet clears the delayed interior pose without another message',t=>{
 let now=1000;t.mock.method(performance,'now',()=>now);
 const {c,bridge,source}=doorwayFixture();
 source.entity.x=9.9;source.indoorLocation={buildingId:2,position:{x:9.9,y:10.5,z:.1},path:[{}]};
 bridge.receiveMotion({...packCitizenMotion([source],false),tick:1,elapsed:.1});
 now+=100;source.entity.x=9.5;source.indoorLocation=null;
 bridge.receiveMotion({...packCitizenMotion([source],false),tick:2,elapsed:.2});
 assert.equal(c._renderInside,true,'the previous interior segment is still displayed');
 bridge.interpolate(now+1000);
 assert.deepEqual(c.entity,{x:9.5,y:10.5});assert.equal(c._renderInside,false);assert.equal(c._renderIndoorPosition,null);
 assert.equal(bridge.interiorMotion.size,0,'the terminal exterior segment retires its indoor pose');
});

test('a stationary route stop clears its displayed path without another packet',t=>{
 let now=1000;t.mock.method(performance,'now',()=>now);
 const {c,bridge,source}=doorwayFixture();source.path=[{x:9.5,y:10.5}];
 bridge.receiveMotion({...packCitizenMotion([source],false),tick:1,elapsed:.1});
 now+=100;source.path=[];bridge.receiveMotion({...packCitizenMotion([source],false),tick:2,elapsed:.2});
 assert.equal(c._renderPathActive,true,'the previous route is still in the observation buffer');
 assert(bridge.motion.has(1),'a pending path-state transition must remain scheduled');
 bridge.interpolate(now+1000);assert.equal(c._renderPathActive,false);assert.equal(bridge.motion.size,0);
});

test('full-state refreshes preserve the movement timeline at both sides of a doorway',t=>{
 let now=1000;t.mock.method(performance,'now',()=>now);
 const {c,bridge,source}=doorwayFixture();bridge.active=true;bridge.worker={postMessage(){}};
 bridge.graph={ids:new Map(),apply(){c.entity.x=source.entity.x;c.entity.y=source.entity.y;c.indoorLocation=structuredClone(source.indoorLocation);}};
 let previous=displayed(c);
 for(let tick=0;tick<25;tick++){
  now=1000+tick*100;bridge.interpolate(now);
  const inside=tick>=2&&tick<18,x=tick<=10?9.5+tick*.1:10.5-(tick-10)*.1,z=inside?Math.max(0,Math.min(tick-5,16-tick))*.1:0;
  source.entity.x=x;source.indoorLocation=inside?{buildingId:2,position:{x,y:10.5,z},path:[{x:9.5,y:10.5,z:0}]}:null;
  const before=displayed(c),packet=packCitizenMotion([source],false),sample=bridge.motionSamples.get(1),points=sample.points;
  if(tick===4||tick===8||tick===18||tick===21){
   bridge.receive({type:'state',cityId:bridge.cityId,packet:{nodes:[],histories:[]},...packet,tick,elapsed:tick/10});
   assert.equal(sample.points,points,'a graph refresh retains the same movement queue');
  }else bridge.receiveMotion({...packet,tick,elapsed:tick/10});
  assert.deepEqual(displayed(c),before,'a graph and a compact packet display the same delayed pose');
  const current=displayed(c);assert(Math.hypot(current.x-previous.x,current.z-previous.z)<=.142,'refreshes preserve the actual walking speed');previous=current;
 }
 bridge.interpolate(now+1000);assert.equal(c._renderInside,false);assert.equal(c._renderIndoorPosition,null);
});

test('paused and player-controlled interior poses still use their authoritative position',t=>{
 let now=1000;t.mock.method(performance,'now',()=>now);
 const {c,bridge,source}=doorwayFixture();
 for(const mode of ['paused','player']){
  bridge.time.paused=mode==='paused';c.playerControlled=mode==='player';now+=100;
  const x=mode==='paused'?10.3:10.4,z=mode==='paused'?.2:.3;
  source.entity.x=x;source.indoorLocation={buildingId:2,position:{x,y:10.5,z},path:[{}]};
  bridge.receiveMotion({...packCitizenMotion([source],false),tick:now,elapsed:now/1000});
  assert.deepEqual(c.entity,{x,y:10.5});assert.deepEqual(c._renderIndoorPosition,{x,y:10.5,z});
 }
});
test('motion recovers at the authoritative land position after a blocked interpolation',()=>{
 const entity={x:.5,y:.5},sample={entity,from:{x:.5,y:.5},to:{x:.5,y:.5}};
 queueMotion(sample,.5,.5,1000,{reset:true});queueMotion(sample,2.5,.5,1100);
 assert.equal(sampleCitizenMotion(world,sample,1600),false);assert.equal(entity.x,.5);
 assert.equal(sampleCitizenMotion(world,sample,2200),true);assert.equal(entity.x,2.5);
});

test('compact motion shows and clears a bench seat between full snapshots',async()=>{
 const {citizenAnimation}=await import('../js/city_citizen_models.js');
 const c={id:4,task:'walk',path:[],needs:{},entity:{x:2.5,y:3.5}},sample={id:4,citizen:c,entity:c.entity,from:{x:2.5,y:3.5},to:{x:2.5,y:3.5}};
 const city={world:{width:8,height:8,getTile:()=>TILE_FLOOR},citizens:[c],society:{citizen:id=>id===4?c:null}},bridge=Object.create(CitySimulationBridge.prototype);
 Object.assign(bridge,{city,time:{paused:false},motionSamples:new Map([[4,sample]]),motion:new Map(),interpolate(){},applyVehiclePositions(){}});
 const use={id:'bench:9:0',type:'bench',seated:true,posePoint:{x:2.5,y:2.78,z:.1}};
 bridge.receiveMotion({positions:new Float64Array([4,2.5,3.5,0]),benchSeats:[{id:4,use,facing:{x:2.5,y:4.5}}]});
 assert.equal(citizenAnimation(c,false),'sentado_no_banco');assert.deepEqual(c.furnitureUse.posePoint,use.posePoint);
 c.task='sit';
 bridge.receiveMotion({positions:new Float64Array([4,2.5,3.5,0]),benchSeats:[]});
 assert.equal(citizenAnimation(c,false),'idle','the stale task from the last full snapshot must not keep a departed person seated');
 assert.equal(c.seated,false);assert.equal(c.furnitureUse,null);
});
