import test from 'node:test';
import assert from 'node:assert/strict';
import {syncCityWatercraft} from '../js/city_watercraft_renderer.js';

const drawing=new Error('local boat model requested');
const THREE={Group:class{constructor(){throw drawing;}}};
function setup(ids=[1],vessels=ids.map(id=>({id:`world:${id}`,homeCityId:'own',localVehicleId:id,status:'at-sea'}))){
 const city={id:'own',worldPort:{id:'port',cityId:'own',active:false,door:{x:1,y:1},berth:{x:1,y:2}},buildings:[],citizens:[],vehicles:{units:new Map(ids.map(id=>[id,{id,boatClass:'canoe',x:2,y:3}]))}},
  coordinator={vessels:new Map(vessels.map((v,i)=>[i,v])),transfers:new Map(),routes:new Map(),ports:new Map()},
  renderer={worldCoordinator:coordinator};
 return {city,coordinator,renderer,world:{}};
}
const sync=({renderer,city,world})=>syncCityWatercraft(renderer,THREE,city,world);

test('local boat lookup traverses the global vessel map twice per frame regardless of local fleet size',()=>{
 const state=setup([1,2,3,4,5,6]),map=state.coordinator.vessels,values=map.values;let calls=0,visits=0;
 map.values=function*(){calls++;for(const value of values.call(this)){visits++;yield value;}};
 sync(state);assert.equal(calls,2);assert.equal(visits,map.size*2);
});

test('duplicate representations preserve the first matching vessel in map order',()=>{
 const first={id:'first',homeCityId:'own',localVehicleId:1,status:'at-sea'},second={id:'second',homeCityId:'own',localVehicleId:1,status:'idle'};
 assert.doesNotThrow(()=>sync(setup([1],[first,second])));
 assert.throws(()=>sync(setup([1],[second,first])),error=>error===drawing);
});

test('local vessel indexing observes additions, removals and mutable vessel fields on the next frame',()=>{
 const state=setup();sync(state);
 const representation=state.coordinator.vessels.get(0);
 representation.status='idle';assert.throws(()=>sync(state),error=>error===drawing);
 representation.status='at-sea';assert.doesNotThrow(()=>sync(state));
 state.coordinator.vessels.delete(0);assert.throws(()=>sync(state),error=>error===drawing);
 state.coordinator.vessels.set(1,representation);assert.doesNotThrow(()=>sync(state));
 representation.localVehicleId=2;assert.throws(()=>sync(state),error=>error===drawing);
 representation.localVehicleId=1;representation.homeCityId='foreign';assert.throws(()=>sync(state),error=>error===drawing);
});

test('missing port city id falls back to the city id and foreign boats never hide local boats',()=>{
 const state=setup();state.city.worldPort.cityId=null;assert.doesNotThrow(()=>sync(state));
 state.coordinator.vessels.get(0).homeCityId='foreign';assert.throws(()=>sync(state),error=>error===drawing);
});

test('NaN vehicle ids retain strict equality lookup semantics',()=>{
 assert.throws(()=>sync(setup([NaN])),error=>error===drawing);
});
