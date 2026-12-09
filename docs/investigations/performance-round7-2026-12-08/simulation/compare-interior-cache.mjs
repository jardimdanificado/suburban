import {cpSync,readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {serialize,deserialize} from 'node:v8';
import {createHash} from 'node:crypto';
const root=resolve(new URL('../../../../',import.meta.url).pathname),mode=process.argv[2];
if(!mode||mode==='compare'){
 const dir=mode==='compare'?resolve(process.argv[3]):mkdtempSync(join(tmpdir(),'suburban-interior-cache-'));
 if(mode!=='compare'){
 cpSync(join(root,'js'),join(dir,'js'),{recursive:true});writeFileSync(join(dir,'package.json'),'{"type":"module"}');
 const file=join(dir,'js/city_interior_layout.js');let source=readFileSync(file,'utf8');
 source=source.replace('const ROUTE_CACHE_LIMIT=512;','const ROUTE_CACHE_LIMIT=Number(process.env.INTERIOR_CACHE_LIMIT||512);');
 source=source.replace('export function interiorRoute(building,from,to){',`let recordingDepth=0;
export const cacheMetrics={calls:0,routeHits:0,routeMisses:0,nearestHits:0,nearestMisses:0,walkHits:0,walkMisses:0};
export function interiorRoute(building,from,to){
 if(!globalThis.__recordInterior)return rawInteriorRoute(building,from,to);
 const top=recordingDepth++===0;let result;
 try{result=rawInteriorRoute(building,from,to);}finally{recordingDepth--;}
 if(top)globalThis.__recordInterior(building,from,to,result,interiorLayout(building));return result;
}
function rawInteriorRoute(building,from,to){
 cacheMetrics.calls++;`);
 source=source.replace('if(cache.has(key))return cache.get(key);','if(cache.has(key)){cacheMetrics.nearestHits++;return cache.get(key);}cacheMetrics.nearestMisses++;');
 source=source.replace('if(!indexes){','if(indexes)cacheMetrics.routeHits++;else cacheMetrics.routeMisses++;\n  if(!indexes){');
 source=source.replace('if(!stairPath){','if(stairPath)cacheMetrics.walkHits++;else cacheMetrics.walkMisses++;\n  if(!stairPath){');
 writeFileSync(file,source);
 const capture=spawnSync(process.execPath,[process.argv[1],'capture',dir],{stdio:'inherit'});if(capture.error)throw capture.error;if(capture.status!==0)process.exit(capture.status||1);
 }
 const rows=[];
 // ABBA comparisons across separate processes, preserving query order within each replay.
 for(const cap of [1024,2048,4096])for(const variant of [512,cap,cap,512]){
  const run=spawnSync(process.execPath,['--expose-gc',process.argv[1],'replay',dir,String(variant)],{encoding:'utf8',env:{...process.env,INTERIOR_CACHE_LIMIT:String(variant)}});
  if(run.error)throw run.error;if(run.status!==0)throw Error(run.stderr);const row=JSON.parse(run.stdout.trim());rows.push({pair:cap,...row});console.error(JSON.stringify({pair:cap,...row}));
 }
 const results={scope:'Real interiorRoute calls from 1440 developed-city updates at 32x. Replay is interiorRoute-only; simulation capture is unmeasured. Cache metrics instrumentation remains in all variants. Timed pass consumes path lengths without retaining returned arrays; every coordinate is checked against capture in a separate untimed pass. Retained heap includes layout/walk graph and cache, measured after GC before proof. No frame-rate inference.',fixture:join(dir,'calls.bin'),rows};
 writeFileSync(join(root,'docs/investigations/performance-round7-2026-12-08/simulation/interior-cache-results.json'),JSON.stringify(results,null,2));
}else if(mode==='capture'){
 const dir=process.argv[3],{CityStateGraph,bindCityState}=await import(pathToFileURL(join(dir,'js/city_state.js')));
 const packet=JSON.parse(readFileSync('/tmp/suburban-developed-512/developed-state.json'));for(const n of packet.nodes)if(n.kind==='Uint8Array'&&!Array.isArray(n.data))n.data=Object.values(n.data);
 const state=new CityStateGraph().apply(packet),city=state.city;bindCityState(city);city.createEntity=data=>{const e={id:state.nextId++,destroyed:false,...data};state.entities.push(e);return e;};city.fastForward=true;city.fastForward2=false;city.profileDiagnostics=false;
 let random=1337;Math.random=()=>((random=(Math.imul(random,1664525)+1013904223)>>>0)/4294967296);
 const {aquecerCatalogos}=await import(pathToFileURL(join(dir,'js/vocabulario.js')));aquecerCatalogos();
 const layouts=new WeakMap(),buildings=new WeakMap(),versions=[],calls=[];let nextBuilding=0;
 globalThis.__recordInterior=(building,from,to,result,layout)=>{
  let version=layouts.get(layout);if(version===undefined){version=versions.length;layouts.set(layout,version);let id=buildings.get(building);if(id===undefined){id=nextBuilding++;buildings.set(building,id);}const snapshot={};for(const key of ['id','width','depth','floors','rotation','layoutRevision','type','constructionKind'])snapshot[key]=building[key];snapshot.entity={x:building.entity.x,y:building.entity.y};snapshot.door=building.door&&{...building.door};snapshot.units=(building.units||[]).map(u=>({id:u.id,x:u.x,y:u.y,z:u.z,roomType:u.roomType,playerFurniture:u.playerFurniture}));snapshot.circulation=(building.circulation||[]).map(c=>({...c}));versions.push({buildingId:id,snapshot});}
  calls.push({version,from:{x:from.x,y:from.y,z:from.z},to:{x:to.x,y:to.y,z:to.z},result:result?.slice()??null});
 };
 for(let i=0;i<1440;i++)city.update(.25);
 writeFileSync(join(dir,'calls.bin'),serialize({versions,calls}));console.log(JSON.stringify({dir,versions:versions.length,calls:calls.length,minute:city.minute}));
}else if(mode==='replay'){
 const dir=process.argv[3],capacity=Number(process.argv[4]);process.env.INTERIOR_CACHE_LIMIT=String(capacity);
 const {interiorRoute,interiorLayout,cacheMetrics}=await import(pathToFileURL(join(dir,'js/city_interior_layout.js')));
 const {versions,calls}=deserialize(readFileSync(join(dir,'calls.bin'))),buildings=new Map();
 // Warm the same code with an independent copy; measured replay starts from cold per-building caches.
 for(const call of calls.slice(0,2000)){const b=structuredClone(versions[call.version].snapshot);interiorRoute(b,call.from,call.to);}
 for(const k of Object.keys(cacheMetrics))cacheMetrics[k]=0;global.gc();const heap=process.memoryUsage().heapUsed,cpu=process.threadCpuUsage(),start=performance.now();
 let returnedPoints=0;for(const call of calls){const {buildingId,snapshot}=versions[call.version];let entry=buildings.get(buildingId);if(!entry||entry.version!==call.version){entry={version:call.version,building:structuredClone(snapshot)};buildings.set(buildingId,entry);}returnedPoints+=interiorRoute(entry.building,call.from,call.to)?.length||0;}
 const wallMs=performance.now()-start,used=process.threadCpuUsage(cpu);global.gc();const retainedBytes=process.memoryUsage().heapUsed-heap;
 let routeEntries=0,walkEntries=0,nearestEntries=0,indexSlots=0,pathPoints=0;for(const {building} of buildings.values()){const l=interiorLayout(building);routeEntries+=l.routes.size;walkEntries+=l.walkRoutes.size;nearestEntries+=l.nearestWalkNodes.size;for(const p of l.routes.values())indexSlots+=p.length;for(const p of l.walkRoutes.values())pathPoints+=p.length;}
 // Prove every result outside the timed pass, using independent cold caches.
 const measuredMetrics={...cacheMetrics},verificationBuildings=new Map(),digest=createHash('sha256');
 for(const call of calls){
  const {buildingId,snapshot}=versions[call.version];let entry=verificationBuildings.get(buildingId);
  if(!entry||entry.version!==call.version){entry={version:call.version,building:structuredClone(snapshot)};verificationBuildings.set(buildingId,entry);}
  const actual=interiorRoute(entry.building,call.from,call.to),expected=call.result;
  if((actual===null)!==(expected===null)||actual?.length!==expected?.length)throw Error('Route values diverged');
  for(let i=0;i<(actual?.length||0);i++)for(const k of ['x','y','z'])if(!Object.is(actual[i][k],expected[i][k]))throw Error('Route values diverged');
  digest.update(JSON.stringify(actual));
 }
 console.log(JSON.stringify({capacity,wallMs,cpuMs:(used.user+used.system)/1000,retainedBytes,hash:digest.digest('hex'),returnedPoints,...measuredMetrics,routeEntries,walkEntries,nearestEntries,indexSlots,pathPoints}));
}else throw Error('Unknown mode');
