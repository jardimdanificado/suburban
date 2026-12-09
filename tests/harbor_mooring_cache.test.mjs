import test from 'node:test';
import assert from 'node:assert/strict';
import {mooringPosition} from '../js/harbor_berths.js';
import {syncCityWatercraft} from '../js/city_watercraft_renderer.js';
import {TILE_WATER,TILE_SAND,TILE_STONE,TILE_VOID} from '../js/world_gen.js';

function harbor(shore=true){
 const world={width:3,height:10,revision:1,topologyRevision:1,waterTopologyRevision:1,reads:0,map:new Uint8Array(30).fill(TILE_STONE),
  getTile(x,y){this.reads++;return x<0||y<0||x>=this.width||y>=this.height?TILE_VOID:this.map[y*this.width+x];}};
 for(let y=1;y<=8;y++)world.map[y*world.width+1]=TILE_WATER;
 if(shore)world.map[8*world.width]=TILE_SAND;
 return world;
}
const berth=()=>({x:1,y:1}),slot={x:1.5,y:8.5};

test('unchanged failed mooring searches skip terrain reads without caching successful searches',()=>{
 const world=harbor(),cache={},occupied=[{...slot,radius:1}];
 assert.equal(mooringPosition(world,berth(),occupied,1,cache),null);assert(world.reads>0);
 world.reads=0;assert.equal(mooringPosition(world,berth(),occupied,1,cache),null);assert.equal(world.reads,0);
 occupied.pop();assert.deepEqual(mooringPosition(world,berth(),occupied,1,cache),slot);assert(world.reads>0);
 world.reads=0;assert.deepEqual(mooringPosition(world,berth(),occupied,1,cache),slot);assert(world.reads>0);
});

test('moving an existing blocker or changing its radius frees a cached failed mooring',()=>{
 for(const change of [other=>other.x=100,other=>other.y=100,other=>other.radius=.25]){
  const world=harbor(),cache={},occupied=[{x:4.5,y:8.5,radius:3}];
  assert.equal(mooringPosition(world,berth(),occupied,1,cache),null);
  change(occupied[0]);assert.deepEqual(mooringPosition(world,berth(),occupied,1,cache),slot);
 }
});

test('changing the requested radius or mutating the berth retries a failed mooring',()=>{
 const world=harbor(),cache={},origin=berth();
 assert.equal(mooringPosition(world,origin,[],6,cache),null);
 assert.deepEqual(mooringPosition(world,origin,[],1,cache),slot);
 origin.y=8;assert.equal(mooringPosition(world,origin,[],1,cache),null);
 origin.y=1;assert.deepEqual(mooringPosition(world,origin,[],1,cache),slot);
 origin.x=8;assert.equal(mooringPosition(world,origin,[],1,cache),null);
 origin.x=1;assert.deepEqual(mooringPosition(world,origin,[],1,cache),slot);
});

test('shoreline changes retry even when water topology is unchanged',()=>{
 const world=harbor(false),cache={};
 assert.equal(mooringPosition(world,berth(),[],1,cache),null);
 world.map[8*world.width]=TILE_SAND;world.revision++;
 assert.equal(world.waterTopologyRevision,1);
 assert.deepEqual(mooringPosition(world,berth(),[],1,cache),slot);
});

test('world, map, tile reader, dimensions and revision changes invalidate failed searches',()=>{
 const changes=[world=>({...world}),world=>{world.map=world.map.slice();return world;},world=>{const read=world.getTile;world.getTile=function(...args){return read.apply(this,args);};return world;},
  world=>{world.width++;return world;},world=>{world.height++;return world;},world=>{world.revision++;return world;},world=>{world.topologyRevision++;return world;},world=>{world.waterTopologyRevision++;return world;}];
 for(const change of changes){
  let world=harbor(false);const cache={};assert.equal(mooringPosition(world,berth(),[],1,cache),null);
  world=change(world);world.reads=0;
  const point=mooringPosition(world,berth(),[],1,cache);assert(world.reads>0);
  assert.deepEqual(point,mooringPosition(world,berth(),[],1));
 }
});

test('unversioned worlds and four argument calls always perform fresh searches',()=>{
 for(const revision of [undefined,NaN,Infinity]){
  const world=harbor(false),cache={};world.revision=revision;
  assert.equal(mooringPosition(world,berth(),[],1,cache),null);world.reads=0;
  assert.equal(mooringPosition(world,berth(),[],1,cache),null);assert(world.reads>0);
 }
 const world=harbor(false);assert.equal(mooringPosition(world,berth(),[],1),null);world.reads=0;
 assert.equal(mooringPosition(world,berth(),[],1),null);assert(world.reads>0);
});

test('bypassing an unversioned world discards its earlier failed search',()=>{
 const world=harbor(false),cache={};assert.equal(mooringPosition(world,berth(),[],1,cache),null);
 delete world.revision;assert.equal(mooringPosition(world,berth(),[],1,cache),null);
 world.map[8*world.width]=TILE_SAND;world.revision=1;
 assert.deepEqual(mooringPosition(world,berth(),[],1,cache),slot);
});

test('watercraft without a valid mooring never construct a boat model',()=>{
 const world=harbor(false),vessel={id:'guest',classId:'cargo',homeCityId:'remote',currentPortId:'own:port',status:'idle'},
  city={id:'own',worldPort:{id:'port',cityId:'own',active:false,door:{x:0,y:1},berth:berth()},vehicles:{units:new Map()},buildings:[],citizens:[]},
  renderer={worldCoordinator:{vessels:new Map([[vessel.id,vessel]]),transfers:new Map(),routes:new Map(),ports:new Map()}},
  THREE={get Group(){assert.fail('a boat model must wait for a valid mooring');}};
 assert.doesNotThrow(()=>syncCityWatercraft(renderer,THREE,city,world));assert(world.reads>0);
 world.reads=0;assert.doesNotThrow(()=>syncCityWatercraft(renderer,THREE,city,world));assert.equal(world.reads,0);
 assert.equal(renderer.portVesselVisuals.size,0);
});
