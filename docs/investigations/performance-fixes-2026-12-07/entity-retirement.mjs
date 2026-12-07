import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const directory=resolve(process.argv[2]||process.cwd()),load=name=>import(pathToFileURL(resolve(directory,'js',name)).href);
const {CitySimulation}=await load('city_simulation.js'),{CityStateGraph}=await load('city_state.js'),{World}=await load('world.js');
let bindEntityRegistry=null;
try{({bindEntityRegistry}=await load('city_entity_registry.js'));}catch(error){if(error.code!=='ERR_MODULE_NOT_FOUND')throw error;}
let seed=1337,nextId=1;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const entities=[],registry=bindEntityRegistry?.(entities),city=new CitySimulation({world:new World(1,1337,128),population:1,seed:1337,createEntity:data=>{
  const e={id:nextId++,destroyed:false,...data};entities.push(e);registry?.add(e);return e;
}});city.initialize();
const plant=[...city.nature.plants.values()][0],{x,y,species}=plant;city.nature.remove(plant,'probe');registry?.flush();
const log=city.log;city.log=()=>({id:0});let maxRegistryLength=entities.length;
for(let i=0;i<10000;i++){
  const p=city.nature.spawn(x,y,species,{mature:true});if(!p)throw Error(`spawn failed at ${i}`);
  city.nature.remove(p,'probe');registry?.flush();maxRegistryLength=Math.max(maxRegistryLength,entities.length);
}
city.log=log;
const root={city,entities,nextId},graph=new CityStateGraph(),options={packNeeds:true,packPositions:true,omitCitizenPaths:true,fieldTailPatches:true,historyEvery:4};
const initial=graph.encode(root,options),restored=new CityStateGraph().apply(structuredClone(initial));
const live={city:restored.city,entities:restored.entities.filter(e=>!e.destroyed),nextId:restored.nextId};
const liveStateHash=createHash('sha256').update(JSON.stringify(new CityStateGraph().encode(live,options))).digest('hex');
for(let i=0;i<4;i++)graph.encode(root,options);
const cpu=()=>process.threadCpuUsage?.()||process.cpuUsage(),used=s=>{const u=process.threadCpuUsage?process.threadCpuUsage(s):process.cpuUsage(s);return(u.user+u.system)/1000;};
const samples=[];
for(let i=0;i<24;i++){
  const start=performance.now(),c=cpu(),packet=graph.encode(root,options);
  samples.push({ms:performance.now()-start,cpuMs:used(c),nodes:packet.nodes.length,removed:packet.removed.length});
}
console.log(JSON.stringify({registryEnabled:!!registry,retired:10000,livePlants:city.nature.plants.size,entities:entities.length,maxRegistryLength,initialNodes:initial.nodes.length,initialJsonBytes:Buffer.byteLength(JSON.stringify(initial)),graphObjects:graph.objects.size,liveStateHash,samples,meanMs:samples.reduce((n,s)=>n+s.ms,0)/samples.length,meanCpuMs:samples.reduce((n,s)=>n+s.cpuMs,0)/samples.length}));
