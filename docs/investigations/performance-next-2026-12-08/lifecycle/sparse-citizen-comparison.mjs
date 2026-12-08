import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import {CitySimulation} from '../../../../js/city_simulation.js';
import {World} from '../../../../js/world.js';
import {CityStateGraph,bindCityState} from '../../../../js/city_state.js';
const population=Number(process.argv[3]||1024),baselineRoot=resolve(process.argv[2]),iterations=8;
const {CityResourceCatalog:BeforeCatalog}=await import(pathToFileURL(resolve(baselineRoot,'js/city_resource_catalog.js')));
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
let random=1337;Math.random=()=>((random=(Math.imul(random,1664525)+1013904223)>>>0)/4294967296);
let nextId=1;const entities=[],city=new CitySimulation({world:new World(1,1337,128),population,seed:1337,startFoundingWorks:false,createEntity:data=>{const e={id:nextId++,destroyed:false,...data};entities.push(e);return e;}});city.initialize();
const materials=city.resources.availableMaterials({includeProcessed:true}),initial=new CityStateGraph().encode({city,entities,nextId});
const relevant=city=>({people:city.citizens.map(c=>[c.id,Object.entries(c.inventory).filter(([g,q])=>q!==0||!city.resources.definitions[g]?.resource).sort(([a],[b])=>a.localeCompare(b))]),buildings:city.buildings.map(b=>[b.id,b.inventory]),goods:Object.entries(city.resources.definitions),stocks:materials.map(s=>[s.id,city.goodsStock(s.id)]),money:[...city.accounts].map(([id,row])=>[id,row.balance])});
const options={packNeeds:true,packPositions:true,omitCitizenPaths:true,fieldTailPatches:true},results=[];
for(const label of ['before','after','after','before']){
 const seed=new CityStateGraph(),copy=seed.apply(structuredClone(initial));bindCityState(copy.city);
 // Isolate the old population-wide registration behavior while keeping all
 // other current fixes and state-graph code identical in both branches.
 if(label==='before')copy.city.resources.registerGood=BeforeCatalog.prototype.registerGood;
 const registrationStart=performance.now();for(const spec of materials)copy.city.resources.material(spec.kind,spec.species,spec.part);const registrationMs=performance.now()-registrationStart;
 const graph=new CityStateGraph();let checkpoint=graph.encode(copy,{...options,stateRevision:0});
 const checkpointJsonReferenceBytes=Buffer.byteLength(JSON.stringify(checkpoint)),zeroFields=copy.city.citizens.reduce((sum,c)=>sum+Object.entries(c.inventory).filter(([g,q])=>q===0&&copy.city.resources.definitions[g]?.resource).length,0);
 const cloneAt=performance.now(),transported=structuredClone(checkpoint),cloneMs=performance.now()-cloneAt;
 const mirror=new CityStateGraph(),applyAt=performance.now(),view=mirror.apply(transported);bindCityState(view.city);const applyAndBindMs=performance.now()-applyAt;
 assert.equal(hash(relevant(view.city)),hash(relevant(copy.city)));
 checkpoint=null;
 for(let i=1;i<=3;i++)graph.encode(copy,{...options,stateRevision:i});
 const cpu=process.threadCpuUsage(),times=[];let changed=0;
 for(let i=4;i<4+iterations;i++){const at=performance.now(),packet=graph.encode(copy,{...options,stateRevision:i});times.push(performance.now()-at);changed+=packet.nodes.length;}
 const used=process.threadCpuUsage(cpu);assert.equal(changed,0);
 const semanticHash=hash(relevant(copy.city)),normalizeAt=performance.now();copy.city.resources.compactCitizenInventories();const normalizeMs=performance.now()-normalizeAt;
 assert.equal(hash(relevant(copy.city)),semanticHash);
 const compactedZeros=copy.city.citizens.reduce((sum,c)=>sum+Object.entries(c.inventory).filter(([g,q])=>q===0&&copy.city.resources.definitions[g]?.resource).length,0);assert.equal(compactedZeros,0);
 results.push({label,population,definitions:materials.length,zeroFields,registrationMs,checkpointJsonReferenceBytes,cloneMs,applyAndBindMs,iterations,meanEncodeMs:times.reduce((a,b)=>a+b,0)/times.length,meanThreadCpuMs:(used.user+used.system)/1000/iterations,normalizeMs,semanticHash});
}
assert.equal(new Set(results.map(row=>row.semanticHash)).size,1);
const output={node:process.version,baselineRoot,baselineCommit:'36d5cc3',population,materialDefinitionsFromPhysicalSources:materials.length,results,scope:'Real generated city seed1337 preset1 map128. Demand explicitly catalogs all actual material descriptions present in its plant/animal sources; no elapsed simulation. ABBA, identical current graph+bind in both versions, only registerGood restored from baseline. Clone/apply/bind, registration and one-time worker adoption compaction measured separately. Hashes compare physical quantities, non-resource inventories, goods definitions, total stocks and balances; zero biological slots intentionally differ. Not autonomous occurrence, FPS or peak RAM.'};
if(process.argv[4])writeFileSync(process.argv[4],JSON.stringify(output,null,2));console.log(JSON.stringify(output));
