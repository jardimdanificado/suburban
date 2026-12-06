// Measures temporary graph-encoder allocations with V8 heap sampling, including
// objects already collected by either GC generation. These are allocation
// estimates, not a peak-RAM or FPS measurement. Run with --expose-gc.
// Usage: node --expose-gc scripts/benchmark-state-allocations.mjs [checkout]
// Set SUBURBAN_BENCH_PROFILE to save the raw allocation profile as JSON.
import {Session} from 'node:inspector';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

if(typeof globalThis.gc!=='function')throw Error('Run this benchmark with --expose-gc.');
const checkout=process.argv[2]?resolve(process.argv[2]):fileURLToPath(new URL('../',import.meta.url));
const load=name=>import(pathToFileURL(resolve(checkout,'js',name)).href);
const {CitySimulation}=await load('city_simulation.js'),{World}=await load('world.js'),{CityStateGraph}=await load('city_state.js');
const integer=(name,fallback,min=1)=>{
  const value=process.env[name]===undefined?fallback:Number(process.env[name]);
  if(!Number.isSafeInteger(value)||value<min)throw Error(`${name} must be an integer >= ${min}.`);
  return value;
};
const population=integer('SUBURBAN_BENCH_POPULATION',1024),warmupMinutes=integer('SUBURBAN_BENCH_WARMUP_MINUTES',96,0),rounds=integer('SUBURBAN_BENCH_ROUNDS',32),mapSize=integer('SUBURBAN_BENCH_MAP_SIZE',256),samplingInterval=integer('SUBURBAN_BENCH_SAMPLING_INTERVAL',32768);
let seed=1337,nextId=1;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const entities=[],city=new CitySimulation({world:new World(1,1337,mapSize),population,seed:1337,createEntity:data=>{
  const entity={id:nextId++,destroyed:false,...data};entities.push(entity);return entity;
}});
city.initialize();
const root={city,entities,nextId},graph=new CityStateGraph(),options={packNeeds:true,packPositions:true,omitCitizenPaths:true,fieldTailPatches:true,historyEvery:4};
graph.encode(root);
for(let i=0;i<warmupMinutes;i++)city.update(.25);
graph.encode(root,options);
for(let i=0;i<4;i++)graph.encode(root,options);
globalThis.gc();

const session=new Session();session.connect();
const call=(name,args={})=>new Promise((resolve,reject)=>session.post(name,args,(error,result)=>error?reject(error):resolve(result)));
let profile,before,after,afterGc,ms,nodes=0;
try{
  await call('HeapProfiler.startSampling',{samplingInterval,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true});
  before=process.memoryUsage();
  const started=performance.now();
  // Deliberately encode unchanged state: output size cannot hide traversal churn.
  for(let i=0;i<rounds;i++)nodes+=graph.encode(root,options).nodes.length;
  ms=performance.now()-started;after=process.memoryUsage();
  ({profile}=await call('HeapProfiler.stopSampling'));
  globalThis.gc();afterGc=process.memoryUsage();
}finally{session.disconnect();}
if(process.env.SUBURBAN_BENCH_PROFILE)writeFileSync(resolve(process.env.SUBURBAN_BENCH_PROFILE),JSON.stringify(profile));
const allocations=[];
function collect(node,parents=[]){
  if(node.selfSize)allocations.push({bytes:node.selfSize,name:node.callFrame.functionName,url:node.callFrame.url,line:node.callFrame.lineNumber+1,column:node.callFrame.columnNumber+1,parents:parents.slice(-3)});
  for(const child of node.children||[])collect(child,[...parents,node.callFrame.functionName]);
}
collect(profile.head);allocations.sort((a,b)=>b.bytes-a.bytes);
const sampledTotal=allocations.reduce((sum,row)=>sum+row.bytes,0);
console.log(JSON.stringify({checkout,population,warmupMinutes,mapSize,rounds,samplingInterval,minute:city.minute,nodes,graphObjects:graph.objects.size,before,after,afterGc,ms,sampledTotal,sampledBytesPerEncode:sampledTotal/rounds,top:allocations.slice(0,25)}));
