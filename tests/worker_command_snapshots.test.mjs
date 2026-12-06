import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';
import {once} from 'node:events';
import {World} from '../js/world.js';
import {CitySimulation} from '../js/city_simulation.js';
import {CityStateGraph,bindCityState} from '../js/city_state.js';

async function fixture(t){
  let nextId=1;
  const entities=[],city=new CitySimulation({world:new World(1,1337,128),population:24,startFoundingWorks:false,createEntity:data=>{const entity={id:nextId++,destroyed:false,...data};entities.push(entity);return entity;}});
  city.initialize();
  const building=city.buildings.find(b=>b.type==='townhall'),port=city.worldPort;
  port.inventory.pao=2;
  port.reservations={
    waiting:{buildingId:building.id,good:'pao',quantity:1,status:'loading',localShipmentId:'pending'},
    partial:{buildingId:building.id,good:'pao',quantity:3,status:'loading',localShipmentId:'arrived'},
    ready:{buildingId:building.id,good:'pao',quantity:1,status:'reserved'},
    finished:{buildingId:building.id,good:'pao',quantity:1,status:'delivered'},
  };
  city.logistics.shipments.push({id:'pending',status:'in-transit'},{id:'arrived',status:'delivered'});
  const packet=new CityStateGraph().encode({city,entities,nextId});
  const worker=new Worker(new URL('./helpers/ff_worker.mjs',import.meta.url));
  t.after(()=>worker.terminate());
  const messages=[],waiters=new Map(),mirror=new CityStateGraph();let sequence=0,acknowledge=true,mirrorState;
  mirrorState=mirror.apply(structuredClone(packet));
  worker.on('message',message=>{
    messages.push(message);
    if(message.type==='state'){
      mirrorState=mirror.apply(message.packet);
      if(acknowledge)worker.postMessage({type:'ack'});
    }
    if(message.type==='export-state'){
      const resolve=waiters.get(message.id);waiters.delete(message.id);resolve(message);
    }
  });
  await once(worker,'message');
  worker.postMessage({type:'control',paused:true,speed:1,observed:true});
  worker.postMessage({type:'init',packet});
  async function fence(){
    const id=++sequence;
    const reply=new Promise(resolve=>waiters.set(id,resolve));
    worker.postMessage({type:'export-state',id});
    const message=await reply,state=new CityStateGraph().apply(message.packet);bindCityState(state.city);
    assert.equal(messages.some(m=>m.type==='failure'),false);
    return state;
  }
  await fence();
  return {worker,messages,mirror,building,fence,get state(){return mirrorState;},setAcknowledge(value){acknowledge=value;},async command(path,args){
    const start=messages.length,id=++sequence;
    worker.postMessage({type:'command',id,path,args});
    const state=await fence(),batch=messages.slice(start),result=batch.find(m=>m.type==='result'&&m.id===id);
    assert.ok(result,'command must answer before the export fence');
    return {state,result,states:batch.filter(m=>m.type==='state'),batch};
  }};
}

test('worker queries and export waits do not walk or transfer the city graph',{timeout:20000},async t=>{
  const f=await fixture(t);
  for(const [path,args,ok] of [
    ['worldExportReservationInfo',['waiting'],true],
    ['worldExportReservationInfo',['absent'],false],
    ['departWorldExport',['waiting'],false],
    ['departWorldExport',['absent'],false],
    ['departWorldExport',['finished'],true],
    ['completeWorldExport',['finished'],true],
    ['completeWorldExport',['waiting'],false],
    ['completeWorldExport',['absent'],false],
  ]){
    const r=await f.command(path,args);
    assert.equal(r.result.ok,ok,`${path}/${args[0]} result`);
    assert.equal(r.states.length,0,`${path}/${args[0]} must not force a redundant graph`);
  }
});

test('worker preserves mutation snapshots, including an export that changes state then returns false',{timeout:20000},async t=>{
  const f=await fixture(t);
  const partial=await f.command('departWorldExport',['partial']);
  assert.equal(partial.result.ok,false);
  assert.equal(partial.states.length,1,'loading -> reserved changes state despite insufficient port inventory');
  assert.equal(partial.state.city.worldPort.reservations.partial.status,'reserved');
  assert.equal(f.state.city.worldPort.reservations.partial.status,'reserved');
  assert.ok(partial.batch.indexOf(partial.result)<partial.batch.indexOf(partial.states[0]),'result must still precede the state');
  const departure=await f.command('departWorldExport',['ready']);
  assert.equal(departure.result.ok,true);assert.equal(departure.states.length,1);
  assert.equal(departure.state.city.worldPort.inventory.pao,1);
  assert.equal(departure.state.city.worldPort.reservations.ready.status,'in-transit');
  const finish=await f.command('completeWorldExport',['ready']);
  assert.equal(finish.states.length,1);assert.equal(finish.state.city.worldPort.reservations.ready.status,'delivered');
  const repeat=await f.command('completeWorldExport',['ready']);assert.equal(repeat.states.length,0);
  const rejected=await f.command('bank.deposit',[null,'absent',1]);
  assert.equal(rejected.result.ok,false);assert.equal(rejected.states.length,1,'other failed commands keep their existing snapshot policy');
});

test('a query preserves an in-flight mutation and explicit checkpoint demand',{timeout:20000},async t=>{
  const f=await fixture(t);f.setAcknowledge(false);
  await f.command('departWorldExport',['ready']);
  const queued=await f.command('completeWorldExport',['ready']);
  assert.equal(queued.states.length,0,'state waits for the previous acknowledgment');
  const query=await f.command('worldExportReservationInfo',['ready']);assert.equal(query.states.length,0);
  const at=f.messages.length;
  f.worker.postMessage({type:'checkpoint',id:77});
  f.worker.postMessage({type:'ack'});
  await f.fence();
  const states=f.messages.slice(at).filter(m=>m.type==='state');
  assert.equal(states.length,1);assert.equal(states[0].sync,true);assert.deepEqual(states[0].checkpointIds,[77]);
  assert.equal(f.state.city.worldPort.reservations.ready.status,'delivered');
});
