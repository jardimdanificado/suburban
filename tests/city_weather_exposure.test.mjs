import test from 'node:test';
import assert from 'node:assert/strict';
import {rainExposed,rainSurfaceHeight} from '../js/city_weather_exposure.js';
import {TILE_FLOOR} from '../js/world_gen.js';

function fixture(){
  const city={structureRevision:1,buildings:[],world:{width:16,height:16,revision:0,map:new Uint8Array(256).fill(TILE_FLOOR),getTile(x,y){return this.map[y*this.width+x];}}};
  city.building=id=>city.buildings.find(building=>building.id===id);
  return city;
}

test('roof blocks rain below its eaves and exposes the roof surface itself',()=>{
  const city=fixture();city.buildings.push({id:1,entity:{x:3,y:4,destroyed:false},floors:2,width:3,depth:2,terrain:{base:1.1},units:[]});
  assert.equal(rainExposed(city,4,5,1.1),false);
  const roof=rainSurfaceHeight(city,4,5);assert(roof>4);
  assert.equal(rainExposed(city,4,5,roof),true);
  assert.equal(rainExposed(city,7,5,1.1),true);
});

test('elevated footbridges shelter ground while leaving nearby street exposed',()=>{
  const city=fixture();city.buildings.push({id:1,entity:{x:0,y:0,destroyed:false},floors:2,width:2,depth:2,terrain:{base:1.1},units:[]});
  city.skybridgeLinksForRevision=()=>[{aId:1,axis:'x',start:{x:2,y:2.5},end:{x:8,y:2.5},height:1.8}];
  assert.equal(rainExposed(city,5,2.5,1.1),false);
  assert.equal(rainExposed(city,5,3.2,1.1),true);
  assert(rainSurfaceHeight(city,5,2.5)>2.5);
});

test('removed buildings stop sheltering the same location after structural revision',()=>{
  const city=fixture(),building={id:1,entity:{x:3,y:4,destroyed:false},floors:2,width:3,depth:2,terrain:{base:1.1},units:[]};city.buildings.push(building);
  assert.equal(rainExposed(city,4,5,1.1),false);
  building.entity.destroyed=true;city.structureRevision++;
  assert.equal(rainExposed(city,4,5,1.1),true);
});
