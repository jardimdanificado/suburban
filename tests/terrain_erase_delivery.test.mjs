import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';
import {CityStateGraph} from '../js/city_state.js';
import {CitySimulationBridge} from '../js/city_sim_bridge.js';
import {TerrainTracks} from '../js/terrain_tracks.js';
import {setup} from './helpers/city.mjs';

const effect=i=>({x:i,y:2,radius:.3,kind:'blood'});

test('negotiated effects append once while ordinary graphs and saves keep their array format',()=>{
  const city={world:{map:new Uint8Array(4),revision:0},citizens:[],sanitation:{pendingTerrainErases:[effect(1)]}},sender=new CityStateGraph(),receiver=new CityStateGraph();
  const root={city},mirror=receiver.apply(structuredClone(sender.encode(root,{omitTerrainErases:true})));
  assert.deepEqual(mirror.city.sanitation.pendingTerrainErases,[]);
  mirror.city.sanitation.pendingTerrainErases.push(effect(1));
  city.sanitation.pendingTerrainErases.splice(0,1);city.sanitation.pendingTerrainErases.push(effect(2));
  receiver.apply(structuredClone(sender.encode(root,{omitTerrainErases:true})));
  assert.deepEqual(mirror.city.sanitation.pendingTerrainErases,[effect(1)],'graph does not overwrite the consumer backlog');
  const restored=new CityStateGraph().apply(structuredClone(new CityStateGraph().encode(root)));
  assert.deepEqual(restored.city.sanitation.pendingTerrainErases,[effect(2)],'complete saves preserve pending legacy effects');
  receiver.apply(structuredClone(sender.encode(root)));
  assert.deepEqual(mirror.city.sanitation.pendingTerrainErases,[effect(2)],'legacy transport remains available');
});

test('bridge appends effect batches after graph apply and acknowledges their acceptance',()=>{
  const oldWorker=globalThis.Worker,messages=[];let bridge;
  globalThis.Worker=class{postMessage(data){messages.push(data);}terminate(){}};
  try{
    const city=setup({starter:true,population:2});
    bridge=new CitySimulationBridge({city,entities:city.citizens.map(c=>c.entity),nextId:9999,time:{paused:true,speed:1,observeProgress(){}},changed(){},notice(){}});
    assert.equal(messages[0].stateFeatures.terrainEraseBatches,true);
    const state=batch=>({type:'state',packet:bridge.graph.encode(bridge.state,{omitTerrainErases:true}),terrainErases:batch,positions:new Float64Array(0),inside:new Float64Array(0),vehicles:new Float64Array(0),tick:0,elapsed:0});
    bridge.receive(state([effect(1)]));bridge.receive(state([effect(2)]));
    bridge.receive({type:'terrain-erases',erases:[effect(3)]});
    bridge.observed=false;bridge.receive({...state([effect(4)]),encodedWhileObserved:false});
    assert.deepEqual(city.sanitation.pendingTerrainErases,[effect(1),effect(2),effect(3),effect(4)]);
    assert.equal(messages.filter(m=>m.type==='terrain-erases-ack').length,1);
    assert.equal(messages.filter(m=>m.type==='ack').length,3);
  }finally{
    for(const restore of bridge?.restores||[])restore();
    if(oldWorker===undefined)delete globalThis.Worker;else globalThis.Worker=oldWorker;
  }
});

test('renderer drains erases while paused and discards them harmlessly when no paint atlas exists',()=>{
  const tracker=Object.create(TerrainTracks.prototype),city={sanitation:{pendingTerrainErases:Array.from({length:130},(_,i)=>effect(i))}},received=[];
  Object.assign(tracker,{time:0,uniforms:{terrainTrackTime:{value:0}},ensureWorld(){},erasePaint(_renderer,batch){received.push(...batch);}});
  for(let i=0;i<3;i++)tracker.update({}, {}, [],0,null,null,null,city);
  assert.equal(tracker.time,0);assert.equal(received.length,130);assert.equal(city.sanitation.pendingTerrainErases.length,0);
  delete tracker.erasePaint;city.sanitation.pendingTerrainErases.push(effect(1));
  tracker.flushErases({},city);
  assert.equal(city.sanitation.pendingTerrainErases.length,0);
});

test('worker retains unacknowledged batches, releases delivered effects, and keeps legacy peers compatible',{timeout:20000},async t=>{
  for(const negotiated of [true,false]){
    const city=setup({starter:true,population:2}),entities=city.citizens.map(c=>c.entity),count=600;
    city.sanitation.pendingTerrainErases=Array.from({length:count},(_,i)=>effect(i));
    const graph=new CityStateGraph(),packet=graph.encode({city,entities,nextId:9999}),worker=new Worker(new URL('./helpers/ff_worker.mjs',import.meta.url));t.after(()=>worker.terminate());
    const messages=[],waiters=[];
    worker.on('message',message=>{messages.push(message);for(const waiter of [...waiters])if(waiter.predicate(message)){waiters.splice(waiters.indexOf(waiter),1);waiter.resolve(message);}});
    const wait=predicate=>{const found=messages.find(predicate);return found?Promise.resolve(found):new Promise(resolve=>waiters.push({predicate,resolve}));};
    await wait(m=>m.type==='ready');
    worker.postMessage({type:'control',paused:true,speed:1,observed:true});
    worker.postMessage({type:'init',packet,stateFeatures:{terrainEraseBatches:negotiated}});
    const initial=await wait(m=>m.type==='state');
    assert.equal(initial.terrainErases?.length,negotiated?256:undefined);
    worker.postMessage({type:'export-state',id:1});
    const before=new CityStateGraph().apply((await wait(m=>m.type==='export-state'&&m.id===1)).packet);
    assert.equal(before.city.sanitation.pendingTerrainErases.length,count,'effects remain exportable until accepted');
    const accepted=[],seen=new Set();let current=initial;
    if(negotiated){
      while(current){
        if(current.type==='state')graph.apply(current.packet);
        accepted.push(...(current.terrainErases||current.erases));seen.add(current);
        worker.postMessage({type:current.type==='state'?'ack':'terrain-erases-ack'});
        if(accepted.length<count)current=await wait(m=>(m.type==='terrain-erases'||m.type==='state')&&!seen.has(m));
        else current=null;
      }
      assert.deepEqual(accepted,Array.from({length:count},(_,i)=>effect(i)));
      assert.equal(messages.filter(m=>m.type==='state').length,1,'remaining batches do not re-encode the city graph');
    }else worker.postMessage({type:'ack'});
    worker.postMessage({type:'export-state',id:2});
    const after=new CityStateGraph().apply((await wait(m=>m.type==='export-state'&&m.id===2)).packet);
    assert.equal(after.city.sanitation.pendingTerrainErases.length,negotiated?0:count);
    await worker.terminate();
  }
});

test('background checkpoints and exports preserve effects until their batch is acknowledged',{timeout:20000},async t=>{
  const city=setup({starter:true,population:2}),queue=city.sanitation.pendingTerrainErases;
  queue.push(...Array.from({length:600},(_,i)=>effect(i)));
  const graph=new CityStateGraph(),worker=new Worker(new URL('./helpers/ff_worker.mjs',import.meta.url));t.after(()=>worker.terminate());
  const messages=[],waiters=[];
  worker.on('message',message=>{messages.push(message);for(const w of [...waiters])if(w.predicate(message)){waiters.splice(waiters.indexOf(w),1);w.resolve(message);}});
  const wait=predicate=>{const found=messages.find(predicate);return found?Promise.resolve(found):new Promise(resolve=>waiters.push({predicate,resolve}));};
  const exported=async id=>{worker.postMessage({type:'export-state',id});return new CityStateGraph().apply((await wait(m=>m.type==='export-state'&&m.id===id)).packet).city.sanitation.pendingTerrainErases;};
  await wait(m=>m.type==='ready');
  worker.postMessage({type:'control',paused:true,speed:1,observed:true});
  worker.postMessage({type:'init',packet:graph.encode({city,entities:city.citizens.map(c=>c.entity),nextId:9999}),stateFeatures:{terrainEraseBatches:true}});
  const first=await wait(m=>m.type==='state');assert.equal(first.terrainErases.length,256);
  worker.postMessage({type:'control',paused:true,speed:1,observed:false});worker.postMessage({type:'ack'});
  assert.equal((await exported(1)).length,344,'unobserved effects stay pending for the existing atlas');
  worker.postMessage({type:'checkpoint',id:9});
  const checkpoint=await wait(m=>m.type==='state'&&m.checkpointIds?.includes(9));
  assert.deepEqual(checkpoint.terrainErases,queue.slice(256,512));
  assert.equal((await exported(2)).length,344,'checkpoint transmission alone does not consume a batch');
  worker.postMessage({type:'ack'});
  assert.deepEqual(await exported(3),queue.slice(512));
  worker.postMessage({type:'control',paused:true,speed:1,observed:true});
  const final=await wait(m=>m.type==='terrain-erases');
  assert.deepEqual(final.erases,queue.slice(512));
  worker.postMessage({type:'terrain-erases-ack'});
  assert.deepEqual(await exported(4),[]);
});
