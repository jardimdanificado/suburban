import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {CityResourceCatalog} from '../../../../js/city_resource_catalog.js';
import {CityStateGraph} from '../../../../js/city_state.js';
import {NATURAL_PLANTS} from '../../../../js/plant_catalog.js';
import {ANIMAL_SPECIES} from '../../../../js/animal_catalog.js';
function fixture(population){
 const citizens=Array.from({length:population},(_,id)=>({id:id+1,entity:{id:id+1,x:0,y:0,destroyed:false},inventory:{papelao:1}}));
 const city={minute:600,world:{map:new Uint8Array(1),revision:0},worldPort:{cityId:'dense-inventories',inventory:{}},citizens,buildings:[],logistics:{shipments:[]},currency:{price:n=>n},economy:{goods:{},initialStock:{},produced:{},consumed:{},lost:{}}};
 city.resources=new CityResourceCatalog(city);return {city};
}
const catalogue=fixture(0).city.resources,materials=[];
for(const [kind,species,parts]of [['plant',Object.keys(NATURAL_PLANTS),['wood','bark','leaf','fruit','sap','extract']],['animal',Object.keys(ANIMAL_SPECIES),['fat','meat','hide','milk','eggs','wool','rendered_fat']]]){
 for(const name of species)for(const part of parts)if(catalogue.describe(kind,name,part))materials.push([kind,name,part]);
}
const outputs=[];
for(const population of [256,1024])for(const definitions of [0,32,128,materials.length]){
 const root=fixture(population),city=root.city;
 for(const params of materials.slice(0,definitions))city.resources.material(...params);
 const actualDefinitions=Object.keys(city.resources.definitions).length;
 const inventoryKeys=city.citizens.reduce((sum,c)=>sum+Object.keys(c.inventory).length,0);
 const zeroResourceFields=city.citizens.reduce((sum,c)=>sum+Object.entries(c.inventory).filter(([key,value])=>key.startsWith('bio:')&&value===0).length,0);
 const variants=[];
 for(const sparse of [false,true]){
  // Isolated causal control, not a safe product patch: canStore and direct
  // arithmetic currently depend on initialized inventory keys.
  if(sparse)for(const citizen of city.citizens)for(const [key,value]of Object.entries(citizen.inventory))if(key.startsWith('bio:')&&value===0)delete citizen.inventory[key];
  const graph=new CityStateGraph(),start=performance.now(),initial=structuredClone(graph.encode(root,{stateRevision:0})),initialEncodeCloneMs=performance.now()-start;
  const initialJsonReferenceBytes=Buffer.byteLength(JSON.stringify(initial)),mirror=new CityStateGraph(),at=performance.now();mirror.apply(initial);const initialApplyMs=performance.now()-at;
  for(let i=1;i<=5;i++)graph.encode(root,{stateRevision:i});
  const cpu=process.threadCpuUsage(),times=[];let nodes=0;
  for(let i=6;i<=25;i++){const at=performance.now(),packet=graph.encode(root,{stateRevision:i});times.push(performance.now()-at);nodes+=packet.nodes.length;}
  const used=process.threadCpuUsage(cpu);assert.equal(nodes,0);
  const decoded=mirror.objects.get(initial.rootId).city;
  assert.equal(decoded.citizens.reduce((sum,c)=>sum+Object.values(c.inventory).reduce((a,b)=>a+b,0),0),population);
  variants.push({sparse,initialEncodeCloneMs,initialApplyMs,initialJsonReferenceBytes,graphObjects:graph.objects.size,meanEncodeMs:times.reduce((a,b)=>a+b,0)/times.length,meanThreadCpuMs:(used.user+used.system)/1000/times.length,inventorySlots:graph.previous.get(graph.ids.get(city.citizens[0].inventory)).data.length/2});
 }
 outputs.push({population,requestedDefinitions:definitions,actualDefinitions,inventoryKeys,zeroResourceFields,variants});
}
const output={node:process.version,head:'36d5cc3 plus current performance fixes',availableResourceDefinitions:materials.length,scenario:'Real material()/registerGood and state graph, synthetic citizens with one item each, no production/lots/simulation/rendering. Revisions advance; all measured deltas empty. Dense/sparse control shares city after deleting only zero bio fields. Sparse is not behavior equivalent under current inventory contract.',outputs};
writeFileSync(new URL('./dense-resource-inventories-results.json',import.meta.url),JSON.stringify(output,null,2));console.log(JSON.stringify(output));
