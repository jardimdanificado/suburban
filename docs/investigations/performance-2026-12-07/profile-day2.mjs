import {Session} from 'node:inspector';
import {writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]||process.cwd());
const outputDir=resolve(process.argv[3]||'/tmp/suburban-audit-profile');mkdirSync(outputDir,{recursive:true});
const load=n=>import(pathToFileURL(resolve(root,'js',n)).href);
let randomState=1337;Math.random=()=>((randomState=(Math.imul(randomState,1664525)+1013904223)>>>0)/4294967296);
const {CitySimulation}=await load('city_simulation.js'),{World}=await load('world.js'),{CityStateGraph,bindCityState}=await load('city_state.js');
const population=256,entities=[];let nextId=1;
const initial=new CitySimulation({world:new World(1,1337,128),population,seed:1337,createEntity:data=>{const entity={id:nextId++,destroyed:false,...data};entities.push(entity);return entity;}});initial.initialize();
const graph=new CityStateGraph(),state=graph.apply(structuredClone(new CityStateGraph().encode({city:initial,entities,nextId}))),city=state.city;bindCityState(city);city.staggerInitialTaskDecisions();city.createEntity=data=>{const entity={id:state.nextId++,destroyed:false,...data};state.entities.push(entity);return entity;};
const milestones=[];
function milestone(){globalThis.gc?.();milestones.push({minute:city.minute,heap:process.memoryUsage().heapUsed,entities:state.entities.length,destroyedEntities:state.entities.filter(e=>e.destroyed).length,citizens:city.citizens.length,buildings:city.buildings.length,units:city.units.size,shipments:city.logistics.shipments.length,relations:city.society.relations.size,events:city.events.length,ledger:city.ledger.length});}
milestone();let warmupAt=performance.now();for(let i=0;i<1440;i++){city.update(.25);if((i+1)%720===0)milestone();}const warmupMs=performance.now()-warmupAt;
const inspector=new Session();inspector.connect();const post=(method,params={})=>new Promise((res,rej)=>inspector.post(method,params,(e,r)=>e?rej(e):res(r)));
await post('Profiler.enable');await post('Profiler.setSamplingInterval',{interval:1000});await post('Profiler.start');
city.profileDiagnostics=true;
const phases={},peaks={},search={calls:0,invalidations:0,ms:0,maxMs:0},times=[];
const findPath=city.findPath;city.findPath=function(...args){const before=this.pathCache,at=performance.now();const result=findPath.apply(this,args),ms=performance.now()-at;search.calls++;search.ms+=ms;search.maxMs=Math.max(search.maxMs,ms);if(this.pathCache!==before)search.invalidations++;return result;};
const capture=(p,prefix='')=>{if(!p||typeof p!=='object')return;for(const [k,v] of Object.entries(p)){if(k==='step')continue;if(v&&typeof v==='object'){capture(v,prefix+k+'.');continue;}if(!k.endsWith('Ms')||!Number.isFinite(v))continue;const name=prefix+k;phases[name]=(phases[name]||0)+v;if(!peaks[name]||v>peaks[name].ms)peaks[name]={ms:v,minute:city.minute};}};
const start=performance.now(),threadStart=process.threadCpuUsage();
for(let i=0;i<1440;i++){const at=performance.now();city.update(.25);times.push(performance.now()-at);capture(city.lastStepProfile,'step.');if((i+1)%720===0)milestone();}
const ms=performance.now()-start,cpu=process.threadCpuUsage(threadStart),{profile}=await post('Profiler.stop');inspector.disconnect();writeFileSync(resolve(outputDir,'day2.cpuprofile'),JSON.stringify(profile));
const totalSamples=profile.samples.length,nodes=new Map(profile.nodes.map(n=>[n.id,n])),self=new Map();for(let i=0;i<profile.samples.length;i++){const n=nodes.get(profile.samples[i]),key=`${n.callFrame.url}:${n.callFrame.lineNumber+1} ${n.callFrame.functionName}`;self.set(key,(self.get(key)||0)+(profile.timeDeltas[i]||0));}
times.sort((a,b)=>a-b);
const output={root,seed:1337,preset:1,mapSize:128,population,warmupMinutes:1440,measuredMinutes:1440,warmupMs,ms,threadCpuMs:(cpu.user+cpu.system)/1000,p50:times[times.length>>1],p95:times[Math.floor(times.length*.95)],max:times.at(-1),milestones,search,phases,peaks,totalSamples,topSelf:[...self].sort((a,b)=>b[1]-a[1]).slice(0,45).map(([name,us])=>({name,ms:us/1000}))};
writeFileSync(resolve(outputDir,'day2-profile.json'),JSON.stringify(output,null,2));console.log(JSON.stringify(output));
