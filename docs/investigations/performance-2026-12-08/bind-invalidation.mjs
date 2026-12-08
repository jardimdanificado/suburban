// Reproduces a vegetation-only change through the real bridge. No product edits.
// The control acknowledges the vegetation revision before receive, suppressing
// only the broad rebind. It is a causal experiment, not a safe proposed patch.
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]||process.cwd()),out=process.argv[3];
const load=name=>import(pathToFileURL(resolve(root,'js',name)).href);
const {CitySimulation}=await load('city_simulation.js'),{World}=await load('world.js');
const {CityStateGraph,bindCityState}=await load('city_state.js');
const {CitySimulationBridge}=await load('city_sim_bridge.js');
const {packCitizenMotion}=await load('citizen_motion.js');
const results=[];
for(const population of [256,1024]){
 let nextId=1;const entities=[];
 const city=new CitySimulation({world:new World(1,1337,128),population,seed:1337,createEntity:d=>{const e={id:nextId++,destroyed:false,...d};entities.push(e);return e;}});city.initialize();
 const state={city,entities,nextId},encoder=new CityStateGraph(),packet=structuredClone(encoder.encode(state));
 const variants=[false,true].map(skipBind=>{
  const graph=new CityStateGraph(),copy=graph.apply(structuredClone(packet));bindCityState(copy.city);
  const bridge=new CitySimulationBridge({...copy,time:{paused:true},changed(){},notice(){}});
  Object.assign(bridge,{graph,state:copy,active:true,worker:{postMessage(){}}});
  let clears=0;const index=copy.city.society.citizensById,clear=index.clear;
  index.clear=function(){clears++;return clear.call(this);};
  return {skipBind,bridge,copy,clears:()=>clears,times:[],cpuMs:0};
 });
 const plant=[...city.nature.plants.values()][0];
 if(!plant)throw Error('No real vegetation');
 for(let round=0;round<28;round++){
  // This revision is the exact notification emitted by updateGrowthMinute.
  plant.entity.properties.render.size=round%2?1:.65;city.structureRevision++;
  const delta=structuredClone(encoder.encode(state,{packNeeds:true,packPositions:true,omitCitizenPaths:true,fieldTailPatches:true}));
  const motion=packCitizenMotion(city.citizens,false);
  for(const v of (round%2?[...variants].reverse():variants)){
   if(v.skipBind)v.copy.city.structureRevision=city.structureRevision;
   const before=process.threadCpuUsage(),at=performance.now();
   v.bridge.receive({type:'state',packet:delta,...motion,tick:round,elapsed:0});
   const ms=performance.now()-at,cpu=process.threadCpuUsage(before);
   if(round>=8){v.times.push(ms);v.cpuMs+=(cpu.user+cpu.system)/1000;}
  }
 }
 for(const v of variants){const a=v.times.toSorted((a,b)=>a-b);results.push({population,skipBind:v.skipBind,rounds:a.length,bindsIncludingWarmup:v.clears(),meanMs:a.reduce((n,x)=>n+x,0)/a.length,meanThreadCpuMs:v.cpuMs/a.length,p50Ms:a[a.length>>1],p95Ms:a[Math.floor(a.length*.95)],samePeople:v.copy.city.citizens.length===population,sameVegetation:v.copy.city.nature.plants.get(plant.id).entity.properties.render.size===plant.entity.properties.render.size});}
}
const output={root,node:process.version,scenario:'Real city at initial state, no simulation advancement. One existing plant changes visual scale/structureRevision, no entity/population/building count change. Real state graph and bridge, paused, no WebGL.',control:'Skip rebind by pre-acknowledging ONLY structureRevision in mirror. Experimental, not sufficient correctness proof for production.',results};
if(out)writeFileSync(out,JSON.stringify(output,null,2));console.log(JSON.stringify(output));
