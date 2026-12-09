// Rejected candidate: measure shallow-freezing historical public opinion leaves.
// Arguments: [checkout] [developed-state JSON] [output JSON]. Requires --expose-gc.
import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
import {resolve} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const checkout=resolve(process.argv[2]||fileURLToPath(new URL('../../../../',import.meta.url)));
const {CityStateGraph,bindCityState}=await import(pathToFileURL(resolve(checkout,'js/city_state.js')));
const fixture=process.argv[3]||'/tmp/suburban-developed-512/developed-state.json',rows=[];const packet=JSON.parse(readFileSync(fixture));for(const n of packet.nodes)if(n.kind==='Uint8Array'&&!Array.isArray(n.data))n.data=Object.values(n.data);
let reference;
for(const label of ['before','after','after','before']){
 const state=new CityStateGraph().apply(structuredClone(packet));bindCityState(state.city);let dictionaries=0,fields=0;
 if(label==='after')for(const party of state.city.politics.parties)for(const record of party.publicRecords||[])for(const key of ['reactions','individualOpinions'])if(record[key]){Object.freeze(record[key]);dictionaries++;fields+=Object.keys(record[key]).length;}
 const graph=new CityStateGraph(),o={packNeeds:true,packPositions:true,omitCitizenPaths:true,fieldTailPatches:true,historyEvery:4,stateRevision:0};const initial=graph.encode(state,o),view=new CityStateGraph().apply(structuredClone(initial));if(reference)assert.deepEqual(view,reference);else reference=view;for(let i=1;i<4;i++)graph.encode(state,{...o,stateRevision:i});globalThis.gc?.();
 const at=performance.now(),cpu=process.threadCpuUsage();let nodes=0;for(let i=4;i<20;i++)nodes+=graph.encode(state,{...o,stateRevision:i}).nodes.length;const used=process.threadCpuUsage(cpu);rows.push({label,dictionaries,fields,nodes,cpuMs:(used.user+used.system)/1000,wallMs:performance.now()-at});console.log(rows.at(-1));
}
writeFileSync(process.argv[4]||'/tmp/suburban-public-opinions-probe.json',JSON.stringify({fixture,rounds:16,rows},null,2));
