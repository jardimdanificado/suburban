import {CitySimulation} from './js/city_simulation.js';
import {CityStateGraph,bindCityState} from './js/city_state.js';
import {World} from './js/world.js';
import {packCitizenMotion} from './js/citizen_motion.js';
import {createTracker,materialize} from './tracker.mjs';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const nativeClone=globalThis.structuredClone;
const population=Number(process.argv[2]||64),minutes=Number(process.argv[3]||100);
let initialSeed=1337;Math.random=()=>((initialSeed=(Math.imul(initialSeed,1664525)+1013904223)>>>0)/4294967296);
let nextId=1;const entities=[],city=new CitySimulation({world:new World(1,1337,128),population,seed:1337,createEntity:data=>{const e={id:nextId++,destroyed:false,...data};entities.push(e);return e;}});city.initialize();
const packet=new CityStateGraph().encode({city,entities,nextId});
const forbidden=new Set(['lastStepProfile','lastUpdateProfile','_statsCache','_statsMinute','_statsStructure']);
const options={packNeeds:true,packPositions:true,omitCitizenPaths:true,fieldTailPatches:true,historyEvery:4};
const stateCode=readFileSync(new URL('./js/city_state.js',import.meta.url),'utf8');
const locals=new Set(Function(`return [${stateCode.match(/const localFields = new Set\(\[([\s\S]*?)\]\)/)[1]}]`)());
function canonical(root,tracker){
 const seen=new Map(),accessors=new Set(['wage','seedStock','price','balance','totalRevenue','totalExpenses']);
 const visit=value=>{
  value=tracker?tracker.raw(value):value;
  if(!value||typeof value!=='object')return value;
  if(seen.has(value))return {ref:seen.get(value)};const id=seen.size+1;seen.set(value,id);
  if(ArrayBuffer.isView(value))return {id,type:value.constructor.name,data:Array.from(value)};
  if(value instanceof Map)return {id,type:'Map',data:[...value].map(([k,v])=>[visit(k),visit(v)])};
  if(value instanceof Set)return {id,type:'Set',data:[...value].map(visit)};
  if(Array.isArray(value))return {id,type:'Array',data:value.map(visit)};
  const data={};for(const key of Object.keys(value).sort()){
   if(locals.has(key)||forbidden.has(key)||key.endsWith('Ms')||key.endsWith('AtPerf')||key==='path')continue;
   if(accessors.has(key)&&Object.getOwnPropertyDescriptor(value,key)?.get)continue;
   if(typeof value[key]==='function')continue;data[key]=visit(value[key]);
  }return {id,type:value.constructor?.name,data};
 };
 return createHash('sha256').update(JSON.stringify(visit(root))).digest('hex');
}
function run(label){
 let rng=91919;Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
 const graph=new CityStateGraph();let root=graph.apply(nativeClone(packet));let tracker=null;
 if(label==='proxy'){
  tracker=createTracker();root=tracker.wrap(root);
  for(const[id,raw]of graph.objects){const proxy=tracker.wrap(raw);graph.ids.set(proxy,id);graph.objects.set(id,proxy);}
  globalThis.structuredClone=(value,opts)=>nativeClone(materialize(value,tracker),opts);
 }
 bindCityState(root.city);for(const c of root.city.citizens)c.globalId??=`city-1:${c.id}`;root.city.staggerInitialTaskDecisions();root.city.profileDiagnostics=false;
 root.city.createEntity=({x=0,y=0,properties={},...extra})=>{const entity={id:root.nextId++,x,y,destroyed:false,...extra,properties};const result=tracker?tracker.wrap(entity):entity;root.entities.push(result);return result;};
 const observerGraph=new CityStateGraph();observerGraph.apply(nativeClone(packet));let observer=observerGraph.apply(nativeClone(graph.encode(root,{...options,tracker})));
 const samples=[],hashes=[];let totalUpdate=0,totalEncode=0,visited=0,sets=0,reads=0;
 for(let i=0;i<minutes;i++){
  const before=performance.now();root.city.update(.25);totalUpdate+=performance.now()-before;
  const at=performance.now(),stats=tracker?.stats();const delta=graph.encode(root,{...options,tracker});const wireDelta=tracker?materialize(delta,tracker):delta;totalEncode+=performance.now()-at;visited+=graph.lastEncodeVisited;sets+=stats?.sets||0;reads+=stats?.reads||0;
  observer=observerGraph.apply(nativeClone(wireDelta));
  // Compare observers between runs, including the authoritative motion stream.
  const motion=packCitizenMotion(root.city.citizens,false);for(let n=0;n<root.city.citizens.length;n++){const c=observer.city.citizens[n];c.entity.x=motion.positions[n*4+1];c.entity.y=motion.positions[n*4+2];}
  if(true){hashes.push({minute:root.city.minute,author:canonical(root,tracker),observer:canonical(observer)});}
  samples.push({minute:root.city.minute,nodes:delta.nodes.length,visited:graph.lastEncodeVisited,dirty:stats?.dirty});
 }
 globalThis.structuredClone=nativeClone;
 return {label,population,minutes,totalUpdate,totalEncode,totalMs:totalUpdate+totalEncode,visited,sets,reads,hashes,samples};
}
const results=[];for(const label of ['baseline','proxy']){
 try{results.push(run(label));}catch(error){results.push({label,error:error.stack});break;}
}
console.log(JSON.stringify(results,null,2));
