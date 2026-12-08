import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const [sourceRoot,mode='before',output]=process.argv.slice(2);
if(!sourceRoot||!['before','after'].includes(mode))throw Error('Usage: node compare-opinion-snapshots.mjs SOURCE_ROOT before|after OUTPUT');
const {CityStateGraph,bindCityState}=await import(pathToFileURL(`${sourceRoot}/js/city_state.js`));
const packet=JSON.parse(readFileSync('/tmp/suburban-developed-512/developed-state.json'));
for(const node of packet.nodes)if(node.kind==='Uint8Array'&&!Array.isArray(node.data))node.data=Object.values(node.data);
const graph=new CityStateGraph(),state=graph.apply(packet);bindCityState(state.city);
state.city.resources.sealProvenance();state.city.resources.compactCitizenInventories();
const leaves=new Set();
for(const party of state.city.politics.parties)for(const record of party.publicRecords||[]){
 if(record.kind==='legislative'){if(record.reactions)leaves.add(record.reactions);if(record.individualOpinions)leaves.add(record.individualOpinions);}
 else if(record.kind==='mayor-veto'&&record.reactions)leaves.add(record.reactions);
}
for(const piece of state.city.justice.art)for(const opinion of Object.values(piece.opinions||{}))leaves.add(opinion);
const fields=[...leaves].reduce((sum,leaf)=>sum+Object.keys(leaf).length,0);
const adoptAt=performance.now();let adopted=0;
if(mode==='after'){
 for(const leaf of leaves){
  if(Object.getPrototypeOf(leaf)!==Object.prototype||Object.values(leaf).some(value=>value!==null&&['object','function'].includes(typeof value)))throw Error('Nonprimitive snapshot');
  Object.freeze(leaf);const id=graph.ids.get(leaf);if(id!==undefined)graph.previous.delete(id);adopted++;
 }
}
const adoptionMs=performance.now()-adoptAt;
const options={packNeeds:true,packPositions:true,omitCitizenPaths:true,fieldTailPatches:true};
for(let i=0;i<5;i++)graph.encode(state,{...options,stateRevision:i});
const times=[],cpuStart=process.threadCpuUsage(),start=performance.now();let changed=0,removed=0;
for(let i=5;i<21;i++){
 const at=performance.now(),delta=graph.encode(state,{...options,stateRevision:i});
 times.push(performance.now()-at);changed+=delta.nodes.length;removed+=delta.removed.length;
}
const cpu=process.threadCpuUsage(cpuStart),wallMs=performance.now()-start;
const checkpoint=new CityStateGraph().encode(state);
const normalized=structuredClone(checkpoint);
for(const node of normalized.nodes)if(node.kind==='FrozenObject')node.kind='Object';
normalized.nodes.sort((a,b)=>a.id-b.id);
const fingerprint=createHash('sha256').update(JSON.stringify(normalized)).digest('hex');
const restored=new CityStateGraph().apply(structuredClone(checkpoint));
const snapshotValues=city=>({politics:city.politics.parties.map(p=>p.publicRecords),art:city.justice.art.map(p=>p.opinions)});
if(JSON.stringify(snapshotValues(restored.city))!==JSON.stringify(snapshotValues(state.city)))throw Error('Checkpoint lost opinion data');
const result={node:process.version,sourceRoot,mode,minute:state.city.minute,people:state.city.citizens.length,scope:'Static real developed state; changing revision forces discovery. No profiler, simulation or transport in timing.',leaves:leaves.size,fields,adopted,adoptionMs,rounds:times.length,threadCpuMeanMs:(cpu.user+cpu.system)/1000/times.length,wallMeanMs:wallMs/times.length,times,changed,removed,lastVisited:graph.lastEncodeVisited,objects:graph.objects.size,fingerprint};
if(output)writeFileSync(output,JSON.stringify(result,null,2));console.log(JSON.stringify(result));
