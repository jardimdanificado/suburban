import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {CitySimulation} from '../../../../js/city_simulation.js';
import {World} from '../../../../js/world.js';
import {CityStateGraph} from '../../../../js/city_state.js';
const population=Number(process.argv[2]||256),requested=Number(process.argv[3]||128),iterations=8;
let nextId=1;const entities=[],world=new World(1,1337,128),city=new CitySimulation({world,population,seed:1337,startFoundingWorks:false,createEntity:data=>{const entity={id:nextId++,destroyed:false,...data};entities.push(entity);return entity;}});city.initialize();
const materials=city.resources.availableMaterials({includeProcessed:true});
const naturalSources={plants:city.nature.plants.size,plantSpecies:new Set([...city.nature.plants.values()].map(p=>p.species)).size,animals:city.fauna.animals.size,animalSpecies:new Set([...city.fauna.animals.values()].map(a=>a.species)).size,materials:materials.length};
for(const spec of materials.slice(0,requested))city.resources.material(spec.kind,spec.species,spec.part);
const goodIds=Object.keys(city.resources.definitions),allHoldings=[...city.citizens,...city.buildings,city.worldPort,city.economy.importDepot,...(city.economy.externalImporters?.values?.()||[])].filter(holder=>holder?.inventory);
assert.equal(allHoldings.reduce((sum,h)=>sum+goodIds.reduce((n,g)=>n+(h.inventory[g]||0),0),0),0);
const peopleZeroFields=city.citizens.reduce((sum,c)=>sum+goodIds.filter(g=>Object.hasOwn(c.inventory,g)).length,0);
const root={city,entities,nextId},results=[];
const options={packNeeds:true,packPositions:true,omitCitizenPaths:true,fieldTailPatches:true};
for(const sparse of [false,true,true,false]){
 for(const citizen of city.citizens)for(const good of goodIds){if(sparse)delete citizen.inventory[good];else citizen.inventory[good]??=0;}
 const graph=new CityStateGraph();let checkpoint=graph.encode(root,{...options,stateRevision:0});
 const initialJsonReferenceBytes=Buffer.byteLength(JSON.stringify(checkpoint));
 let mirror=new CityStateGraph();const copied=structuredClone(checkpoint),applyAt=performance.now();mirror.apply(copied);const initialApplyMs=performance.now()-applyAt;
 checkpoint=null;mirror=null;
 for(let i=1;i<=3;i++)graph.encode(root,{...options,stateRevision:i});
 const cpu=process.threadCpuUsage(),times=[];let nodes=0;
 for(let i=4;i<4+iterations;i++){const at=performance.now(),packet=graph.encode(root,{...options,stateRevision:i});times.push(performance.now()-at);nodes+=packet.nodes.length;}
 const used=process.threadCpuUsage(cpu);assert.equal(nodes,0);
 results.push({sparse,iterations,meanEncodeMs:times.reduce((a,b)=>a+b,0)/times.length,meanThreadCpuMs:(used.user+used.system)/1000/iterations,initialApplyMs,initialJsonReferenceBytes,graphNodes:graph.objects.size,visitedPerEncode:graph.lastEncodeVisited});
}
const output={node:process.version,population,requested,definitions:goodIds.length,peopleZeroFields,naturalSources,initialSeed:1337,preset:1,map:128,results,scenario:'Real generated city; explicitly catalogue only material kinds/species/parts returned from its existing physical sources. No demand/production or elapsed simulation. ABBA original inventories / remove zero bio keys only from citizens. Both have identical physical quantities. This demonstrates attainable catalogue cardinality, not observed autonomous demand. Sparse control violates current canStore/direct-arithmetic contract and is not a product patch. Other domain inventories remain dense. All measured deltas have zero nodes; advancing stateRevision models worker discovery after updates.'};
if(process.argv[4])writeFileSync(process.argv[4],JSON.stringify(output,null,2));console.log(JSON.stringify(output));
