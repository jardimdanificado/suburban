// Runs the real worker handlers with a deterministic 16 ms clock and immediate
// acknowledgments. SUBURBAN_BENCH_BRIDGE=1 also applies packets and interpolates
// the mirror. Neither mode includes rendering or real thread scheduling.
// Planner deadlines remain fixed within each callback. Catalogue warmup timers
// are disabled. Compare equal wall-clock windows, checking endMinute and elapsed.
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {performance as clock} from 'node:perf_hooks';
import {createHash} from 'node:crypto';
import {deepStrictEqual} from 'node:assert';

const root=process.argv[2]?resolve(process.argv[2]):fileURLToPath(new URL('../',import.meta.url));
const load=name=>import(pathToFileURL(resolve(root,'js',name)).href);
const population=Number(process.env.SUBURBAN_BENCH_POPULATION)||512,speed=Number(process.env.SUBURBAN_BENCH_SPEED)||1;
const cityMinutes=Number(process.env.SUBURBAN_BENCH_CITY_MINUTES)||240;
const withBridge=process.env.SUBURBAN_BENCH_BRIDGE==='1',detailedMovement=process.env.SUBURBAN_BENCH_DETAILED==='1';
const overview=process.env.SUBURBAN_BENCH_OVERVIEW==='1';
let random=1337,now=0,callback;
Math.random=()=>((random=(Math.imul(random,1664525)+1013904223)>>>0)/4294967296);
Object.defineProperty(globalThis,'performance',{value:{now:()=>now}});
globalThis.setInterval=fn=>{callback=fn;return 1;};
globalThis.setTimeout=()=>1;
globalThis.self=globalThis;
const messages=[],counts={};let cloneMs=0;
globalThis.postMessage=(message,transfer=[])=>{
  const started=clock.now();messages.push(structuredClone(message,{transfer}));cloneMs+=clock.now()-started;
  counts[message.type]=(counts[message.type]||0)+1;
};
const {CitySimulation}=await load('city_simulation.js'),{World}=await load('world.js'),{CityStateGraph,bindCityState}=await load('city_state.js');
let nextId=1;
const entities=[],city=new CitySimulation({world:new World(1,1337,256),population,seed:1337,createEntity:data=>{
  const entity={id:nextId++,destroyed:false,...data};entities.push(entity);return entity;
}});
city.initialize();
let bridge,bridgeMs=0,interpolationMs=0;
if(withBridge){
  const {CitySimulationBridge}=await load('city_sim_bridge.js');
  bridge=new CitySimulationBridge({city,entities,nextId,time:{paused:false,speed},changed(){},notice(){}});
  bridge.active=true;
  bridge.worker={postMessage:data=>self.onmessage({data})};
}
const packet=(bridge?.graph??new CityStateGraph()).encode(bridge?.state??{city,entities,nextId});
await load('city_sim_worker.js');
// The worker's clock is synthetic. Measure graph work against a separate
// real clock, without changing simulated deadlines or packet timing.
const workerGraph=(await import(pathToFileURL(resolve(root,'js/city_state.js')).href+'?v=upper-wall-advertising-1')).CityStateGraph;
let encodeMs=0,applyMs=0;
const encode=workerGraph.prototype.encode,apply=bridge?.graph.apply;
workerGraph.prototype.encode=function(...args){const start=clock.now(),packet=encode.apply(this,args);encodeMs+=clock.now()-start;return packet;};
if(bridge)bridge.graph.apply=function(packet){const start=clock.now(),state=apply.call(this,packet);applyMs+=clock.now()-start;return state;};
self.onmessage({data:{type:'init',packet:withBridge?structuredClone(packet):packet,stateFeatures:{fieldTailPatches:true,motionAck:true,terrainEraseBatches:withBridge}}});
function flush(){
  while(messages.length){
    const message=messages.shift();
    if(message.type==='failure')throw Error(message.message);
    if(bridge){bridge.receive(message);continue;}
    if(message.type==='state')self.onmessage({data:{type:'ack'}});
    if(message.type==='motion')self.onmessage({data:{type:'motion-ack'}});
  }
}
flush();
self.onmessage({data:{type:'control',speed,paused:false,observed:true,detailedMovement,overview}});
const ticks=Math.ceil(cityMinutes*250/(16*speed)),times=[];
encodeMs=applyMs=cloneMs=0;for(const key of Object.keys(counts))delete counts[key];
const started=clock.now(),cpuStarted=process.threadCpuUsage?.()||process.cpuUsage();
for(let i=0;i<ticks;i++){
  now+=16;
  const at=clock.now(),previousEncode=encodeMs;callback();const workerEnd=clock.now();times.push(workerEnd-at);
  if(process.env.SUBURBAN_BENCH_TRACE==='1'&&encodeMs!==previousEncode)console.error({now,workerMs:workerEnd-at,encodeMs:encodeMs-previousEncode,nodes:messages.find(m=>m.type==='state')?.packet.nodes.length});
  flush();
  if(bridge){
    const received=clock.now();bridge.interpolate(now);
    const end=clock.now();interpolationMs+=end-received;bridgeMs+=end-workerEnd;
  }
}
const ms=clock.now()-started,cpu=process.threadCpuUsage?process.threadCpuUsage(cpuStarted):process.cpuUsage(cpuStarted),measuredCloneMs=cloneMs,messageCounts={...counts};
const graphTime={encodeMs,applyMs};
if(bridge&&process.env.SUBURBAN_BENCH_CHECKPOINT==='1'){
  const start=clock.now();
  self.onmessage({data:{type:'checkpoint',id:1}});
  const snapshot=messages.find(m=>m.type==='state'&&m.checkpointIds.includes(1));
  if(!snapshot)throw Error('Missing checkpoint');
  flush();
  graphTime.checkpoint={ms:clock.now()-start,nodes:snapshot.packet.nodes.length,encodeMs:encodeMs-graphTime.encodeMs,applyMs:applyMs-graphTime.applyMs};
}
self.onmessage({data:{type:'export-state',id:1}});
const exported=messages.find(message=>message.type==='export-state');
if(!exported)throw Error('Worker did not export its final state');
const state=new CityStateGraph().apply(exported.packet);bindCityState(state.city);
if(graphTime.checkpoint){
  const details=city=>({minute:city.minute,ledger:city.ledger,relations:city.society.relations,
    people:city.citizens.map(({id,social,career,skills,pocket,inventory,substanceState})=>({id,social,career,skills,pocket,inventory,substanceState}))});
  deepStrictEqual(details(bridge.city),details(state.city));
}
const c=state.city,observed={minute:c.minute,seed:c.seed,people:c.citizens.map(person=>[person.id,person.task,person.needs,person.entity.x,person.entity.y,person.indoorLocation,person.balance,person.happiness,person.mood,person.career,person.sleep]),accounts:[...c.accounts].map(([id,account])=>[id,account.balance]),events:c.events,relations:[...c.society.relations],animals:[...c.fauna.animals.values()].map(({entity,...animal})=>animal)};
times.sort((a,b)=>a-b);
console.log(JSON.stringify({root,population,speed,cityMinutes,ticks,ms,threadCpuMs:(cpu.user+cpu.system)/1000,...graphTime,cloneMs:measuredCloneMs,messageCounts,p50:times[Math.floor(times.length*.5)],p95:times[Math.floor(times.length*.95)],max:times.at(-1),endMinute:c.minute,detailedMovement,overview,...(bridge?{bridgeMs,interpolationMs,mirrorMinute:bridge.city.minute,elapsed:bridge.time.elapsed,animationTick:bridge.time.tick}:{}),checksum:createHash('sha256').update(JSON.stringify(observed)).digest('hex')}));
