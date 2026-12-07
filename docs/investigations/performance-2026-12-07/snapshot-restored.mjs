// Worker-shaped snapshot probe. Source init; graph.apply + bind; warm restored state.
// JSON.stringify sizes below are JSON representations, not transport wire bytes.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const directory=resolve(process.argv[2]||process.cwd()),population=Number(process.argv[3]||512),warmup=Number(process.argv[4]||96),rounds=20;
const load=name=>import(pathToFileURL(resolve(directory,'js',name)).href);
const {CitySimulation}=await load('city_simulation.js'),{CityStateGraph,bindCityState}=await load('city_state.js'),{World}=await load('world.js');
let seed=1337,nextId=1;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const entities=[],original=new CitySimulation({world:new World(1,1337,128),population,seed:1337,createEntity:data=>{const e={id:nextId++,destroyed:false,...data};entities.push(e);return e;}});original.initialize();
const mirror=new CityStateGraph(),sourcePacket=mirror.encode({city:original,entities,nextId}),graph=new CityStateGraph(),state=graph.apply(structuredClone(sourcePacket));
bindCityState(state.city);
for(const c of state.city.citizens)c.globalId??=`city-1:${c.id}`;
state.city.staggerInitialTaskDecisions();state.city.profileDiagnostics=false;
state.city.createEntity=({x=0,y=0,properties={},...extra})=>{const entity={id:state.nextId++,x,y,destroyed:false,...extra,properties};state.entities.push(entity);return entity;};
const options={packNeeds:true,packPositions:true,omitCitizenPaths:true,fieldTailPatches:true,historyEvery:4};
const cpu=()=>process.threadCpuUsage?.()||process.cpuUsage(),used=(s)=>{const u=process.threadCpuUsage?process.threadCpuUsage(s):process.cpuUsage(s);return(u.user+u.system)/1000;};
let at=performance.now(),c=cpu();const first=graph.encode(state,options);const firstEncodeMs=performance.now()-at,firstEncodeCpuMs=used(c);mirror.apply(structuredClone(first));
at=performance.now();c=cpu();for(let i=0;i<warmup;i++)state.city.update(.25);const warmupMs=performance.now()-at,warmupCpuMs=used(c);
const afterWarmup=graph.encode(state,options);mirror.apply(structuredClone(afterWarmup));
for(let i=0;i<4;i++)mirror.apply(structuredClone(graph.encode(state,options)));
const samples=[];for(let i=0;i<rounds;i++){
 at=performance.now();c=cpu();const p=graph.encode(state,options),encodeCpuMs=used(c),encoded=performance.now();
 c=cpu();const copied=structuredClone(p),cloneCpuMs=used(c),cloned=performance.now();
 c=cpu();mirror.apply(copied);const applyCpuMs=used(c),applied=performance.now();
 samples.push({encodeMs:encoded-at,encodeCpuMs,cloneMs:cloned-encoded,cloneCpuMs,applyMs:applied-cloned,applyCpuMs,nodes:p.nodes.length,removed:p.removed.length,jsonBytes:Buffer.byteLength(JSON.stringify(p)),packedNeedsByteLength:p.packedNeeds?.byteLength||0});
}
const kinds={},slots={};for(const node of graph.previous.values()){kinds[node.kind]=(kinds[node.kind]||0)+1;slots[node.kind]=(slots[node.kind]||0)+(node.data?.length||0);}
console.log(JSON.stringify({directory,population,warmup,rounds,mapSize:128,restoredBeforeWarmup:true,minute:state.city.minute,firstEncodeMs,firstEncodeCpuMs,warmupMs,warmupCpuMs,afterWarmupNodes:afterWarmup.nodes.length,afterWarmupJsonBytes:Buffer.byteLength(JSON.stringify(afterWarmup)),graphObjects:graph.objects.size,samples,kinds,slots}));
