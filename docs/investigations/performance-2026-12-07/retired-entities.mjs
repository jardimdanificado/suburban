// Real vegetation spawn/remove lifecycle, isolated from history logging.
// Same live city; two graph roots differ only in retired entities.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]||process.cwd());
const load=name=>import(pathToFileURL(resolve(root,'js',name)).href);
const {CitySimulation}=await load('city_simulation.js'),{CityStateGraph}=await load('city_state.js'),{World}=await load('world.js');
import {createHash} from 'node:crypto';
let seed=1337,nextId=1;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const entities=[],city=new CitySimulation({world:new World(1,1337,128),population:1,seed:1337,createEntity:data=>{const e={id:nextId++,destroyed:false,...data};entities.push(e);return e;}});city.initialize();
const plant=[...city.nature.plants.values()][0],{x,y,species}=plant;city.nature.remove(plant,'probe');
const log=city.log;city.log=()=>({id:0});let retired=0;
for(let i=0;i<10000;i++){const p=city.nature.spawn(x,y,species,{mature:true});if(!p)throw Error(`spawn failed at ${i}`);city.nature.remove(p,'probe');retired++;}
city.log=log;
const options={packNeeds:true,packPositions:true,omitCitizenPaths:true,fieldTailPatches:true,historyEvery:4};
const variants=[['retained',entities],['compacted',entities.filter(e=>!e.destroyed)]].map(([name,list])=>({name,root:{city,entities:list,nextId},graph:new CityStateGraph(),samples:[]}));
for(const v of variants){const initial=v.graph.encode(v.root,options);v.initialNodes=initial.nodes.length;v.initialWireBytes=Buffer.byteLength(JSON.stringify(initial));const restored=new CityStateGraph().apply(structuredClone(initial)),liveRoot={city:restored.city,entities:restored.entities.filter(e=>!e.destroyed),nextId:restored.nextId};v.liveStateHash=createHash('sha256').update(JSON.stringify(new CityStateGraph().encode(liveRoot,options))).digest('hex');for(let i=0;i<4;i++)v.graph.encode(v.root,options);}
for(let i=0;i<30;i++)for(const v of i%2?variants.toReversed():variants){const at=performance.now(),p=v.graph.encode(v.root,options);v.samples.push({encodeMs:performance.now()-at,nodes:p.nodes.length,removed:p.removed.length,graphObjects:v.graph.objects.size});}
console.log(JSON.stringify({retired,livePlants:city.nature.plants.size,totalEntities:entities.length,destroyedEntities:entities.filter(e=>e.destroyed).length,variants:variants.map(({name,root,graph,...rest})=>({name,entityCount:root.entities.length,...rest}))}));
