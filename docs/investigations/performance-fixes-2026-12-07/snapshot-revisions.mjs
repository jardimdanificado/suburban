// Alternate full discovery and an authoritative revision on the same restored
// city. No update occurs in the timed window, as in the audit's empty delta.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const directory=resolve(process.argv[2]||process.cwd()),population=Number(process.argv[3]||512);
const load=name=>import(pathToFileURL(resolve(directory,'js',name)).href);
const {CitySimulation}=await load('city_simulation.js'),{CityStateGraph,bindCityState}=await load('city_state.js'),{World}=await load('world.js');
let seed=1337,nextId=1;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const entities=[],original=new CitySimulation({world:new World(1,1337,128),population,seed:1337,createEntity:data=>{const e={id:nextId++,destroyed:false,...data};entities.push(e);return e;}});original.initialize();
const state=new CityStateGraph().apply(structuredClone(new CityStateGraph().encode({city:original,entities,nextId})));
bindCityState(state.city);state.city.staggerInitialTaskDecisions();
state.city.createEntity=({x=0,y=0,properties={},...extra})=>{const e={id:state.nextId++,x,y,destroyed:false,...extra,properties};state.entities.push(e);return e;};
for(let i=0;i<96;i++)state.city.update(.25);
const options={packNeeds:true,packPositions:true,omitCitizenPaths:true,fieldTailPatches:true,historyEvery:4};
let revision=1;
const variants=[{name:'full',graph:new CityStateGraph(),receiver:new CityStateGraph(),samples:[]},{name:'revision',graph:new CityStateGraph(),receiver:new CityStateGraph(),samples:[]}];
const sync=v=>{const packet=v.graph.encode(state,{...options,...(v.name==='revision'?{stateRevision:revision}:{})});v.copy=v.receiver.apply(structuredClone(packet));return packet;};
for(const v of variants)for(let i=0;i<4;i++)sync(v);
const cpu=()=>process.threadCpuUsage?.()||process.cpuUsage(),used=s=>{const u=process.threadCpuUsage?process.threadCpuUsage(s):process.cpuUsage(s);return(u.user+u.system)/1000;};
for(let i=0;i<24;i++)for(const v of i%2?variants.toReversed():variants){
  const start=performance.now(),c=cpu(),packet=v.graph.encode(state,{...options,...(v.name==='revision'?{stateRevision:revision}:{})});
  v.samples.push({ms:performance.now()-start,cpuMs:used(c),visited:v.graph.lastEncodeVisited,nodes:packet.nodes.length,removed:packet.removed.length});
  v.copy=v.receiver.apply(structuredClone(packet));
}
// Any simulation step and command invalidates the revision before executing.
// Compare complete receiver checkpoints after real state changes.
for(let i=0;i<4;i++){
  revision++;state.city.update(.25);
  for(const v of variants)sync(v);
  assert.deepEqual(new CityStateGraph().encode(variants[0].copy),new CityStateGraph().encode(variants[1].copy));
}
const reconcile=variants[1].graph.encode(state,{...options,stateRevision:revision,reconcile:true});
console.log(JSON.stringify({population,minute:state.city.minute,checkpointComparisons:4,reconcileVisited:variants[1].graph.lastEncodeVisited,reconcileNodes:reconcile.nodes.length,
  variants:variants.map(v=>({name:v.name,graphObjects:v.graph.objects.size,samples:v.samples,meanMs:v.samples.reduce((n,s)=>n+s.ms,0)/v.samples.length,meanCpuMs:v.samples.reduce((n,s)=>n+s.cpuMs,0)/v.samples.length}))}));
