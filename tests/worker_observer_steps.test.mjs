import test from 'node:test';
import assert from 'node:assert/strict';
import {World} from '../js/world.js';
import {CitySimulation} from '../js/city_simulation.js';
import {CityStateGraph} from '../js/city_state.js?v=upper-wall-advertising-1';

test('worker keeps the animation clock, detailed control and single steps in sync',async t=>{
  let now=0,callback,nextId=1;
  const entities=[],city=new CitySimulation({world:new World(1,1337,128),population:128,createEntity(data){
    const entity={id:nextId++,destroyed:false,...data};entities.push(entity);return entity;
  }});
  city.initialize();
  const packet=new CityStateGraph().encode({city,entities,nextId});
  const messages=[];
  for(const key of ['self','postMessage']){
    const descriptor=Object.getOwnPropertyDescriptor(globalThis,key);
    t.after(()=>{if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];});
  }
  globalThis.self={};globalThis.postMessage=message=>messages.push(message);
  t.mock.method(performance,'now',()=>now);
  t.mock.method(globalThis,'setInterval',fn=>{callback=fn;return 1;});
  t.mock.method(globalThis,'setTimeout',()=>1);
  await import('../js/city_sim_worker.js?test=observer-steps');
  const send=data=>self.onmessage({data});
  const advance=ms=>{now+=ms;callback();};
  function readState(){
    const state=messages.at(-1);
    assert.equal(state.type,'state',state.message);send({type:'ack'});return state;
  }
  send({type:'init',packet,stateFeatures:{motionAck:true}});readState();
  send({type:'control',paused:false,speed:1});
  advance(64);send({type:'checkpoint'});
  let state=readState();assert.equal(state.elapsed,1/16);assert.equal(state.tick,3);
  advance(90);advance(100);
  assert.equal(messages.at(-1).minute,city.minute+1);
  send({type:'motion-ack'});
  send({type:'checkpoint'});state=readState();
  assert.equal(state.elapsed,.25);assert.equal(state.tick,15);
  send({type:'control',paused:false,speed:1,detailedMovement:true});
  advance(17);send({type:'checkpoint'});state=readState();
  assert.equal(state.elapsed,.25+1/60);assert.equal(state.tick,16);
  const encode=CityStateGraph.prototype.encode;
  t.mock.method(CityStateGraph.prototype,'encode',function(...args){
    const result=encode.apply(this,args);now+=140;return result;
  });
  send({type:'control',paused:true,speed:1});advance(100);send({type:'step'});
  state=readState();assert.equal(state.elapsed,.25+2/60);assert.equal(state.tick,17);
  send({type:'control',paused:false,speed:1});
  // The previous encode was slow. Approach the 1500 ms graph deadline with
  // a recent, acknowledged packet so a regular motion send is not due yet.
  for(let i=0;i<16;i++){advance(90);send({type:'motion-ack'});}
  const before=messages.length;advance(60);
  assert.deepEqual(messages.slice(before).map(m=>m.type),['motion','state']);
  assert.equal(messages.at(-2).tick,messages.at(-1).tick);
  send({type:'ack'});
  const overview={type:'control',paused:false,speed:1,overview:true};
  send(overview);
  const advanceOverview=steps=>{for(let i=0;i<steps;i++){advance(100);send({type:'motion-ack'});}};
  const start=messages.length;
  advanceOverview(20);
  assert(messages.slice(start).some(m=>m.type==='motion'));
  assert(!messages.slice(start).some(m=>m.type==='state'));
  send({...overview,overview:false});
  assert.equal(messages.at(-1).type,'state');assert.equal(messages.at(-1).sync,true);
  const detailTick=messages.at(-1).tick;
  send(overview);advanceOverview(4);
  send({...overview,paused:true});
  assert.equal(messages.at(-1).type,'motion','a pending graph must be acknowledged first');
  send({type:'ack'});state=readState();
  assert(state.sync&&state.tick>detailTick);
  send(overview);advanceOverview(61);
  assert(messages.some(m=>m.type==='state'&&m.tick>state.tick),'overview has bounded periodic refreshes');
  // Pause immediately after a periodic map update, with its ACK in flight.
  const lastMap=messages.findLast(m=>m.type==='state');
  send({...overview,paused:true});send({type:'ack'});
  const paused=readState();assert.equal(paused.sync,true);assert(paused.tick>=lastMap.tick);
  send(overview);
  const startAt=messages.length;
  for(let i=0;i<75&&(messages.length===startAt||messages.at(-1).type!=='state');i++)advanceOverview(1);
  const map=readState();assert(!map.sync);
  send({...overview,overview:false});
  const detail=readState();assert.equal(detail.sync,true);assert.equal(detail.tick,map.tick);
  send({...overview,speed:32});
  // Jump past the periodic deadline. The next callback sends only the graph,
  // and the following one consumes both accumulated intervals.
  send({type:'motion-ack'});advance(11000);
  const motion=messages.at(-1);assert.equal(motion.type,'motion');
  send({type:'motion-ack'});advance(70);
  const refresh=readState();assert.equal(refresh.sync,false);assert.equal(refresh.tick,motion.tick);
  advance(16);send({type:'checkpoint'});
  // Each callback caps elapsed time at 100 ms, including the 140 ms encode.
  assert.equal(readState().tick-refresh.tick,Math.floor(32*(.1+.07+.1)/.25)-Math.floor(32*.1/.25));
  assert.deepEqual(messages.filter(m=>m.type==='failure'),[]);
});
