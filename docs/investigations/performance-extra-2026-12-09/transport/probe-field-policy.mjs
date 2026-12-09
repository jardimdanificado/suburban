// Candidate-only probe; generates temporary variants and leaves production untouched.
// Usage: node --expose-gc probe-field-policy.mjs [checkout] [fixture] [output] [BAAB] [rounds=16] [warmups=3]
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';import assert from 'node:assert/strict';
import {resolve,join} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {tmpdir} from 'node:os';import {createHash} from 'node:crypto';
const checkout=resolve(process.argv[2]||fileURLToPath(new URL('../../../../',import.meta.url))),dir=mkdtempSync(join(tmpdir(),'suburban-field-policy-'));
const {CityStateGraph,bindCityState}=await import(pathToFileURL(join(checkout,'js/city_state.js')));
const original=readFileSync(join(checkout,'js/city_state.js'),'utf8'),sourceHash=createHash('sha256').update(original).digest('hex');
const marker="const accessorFields = new Set(['wage','seedStock','price','balance','totalRevenue','totalExpenses']);";
const policyHeader="// Classify each field once in the visitor; local fields take precedence.\nconst fieldPolicies=new Map([...localFields].map(key=>[key,1]));\nfor(const key of accessorFields)fieldPolicies.set(key,(fieldPolicies.get(key)||0)|2);\n";
const newCheck="          const policy=fieldPolicies.get(key)||0;\n          if ((policy&1) || (omitCitizenPaths && packedCitizen && key === 'path')) continue;\n          if((policy&2)&&Object.getOwnPropertyDescriptor(object,key)?.get)continue;";
const oldCheck="          if (localFields.has(key) || (omitCitizenPaths && packedCitizen && key === 'path')) continue;\n          if(accessorFields.has(key)&&Object.getOwnPropertyDescriptor(object,key)?.get)continue;";
const baseline=original.replace(policyHeader,'').replace(newCheck,oldCheck);
const beforeSource=baseline.replaceAll("from './","from '"+pathToFileURL(join(checkout,'js/')).href);
assert(beforeSource.includes(marker)&&beforeSource.includes(oldCheck),'Candidate source sites changed; inspect before reproducing.');
const afterSource=beforeSource.replace(marker,marker+'\n'+policyHeader.trimEnd()).replace(oldCheck,newCheck);
writeFileSync(join(dir,'before.mjs'),beforeSource);writeFileSync(join(dir,'after.mjs'),afterSource);
const {CityStateGraph:Before}=await import(pathToFileURL(join(dir,'before.mjs'))),{CityStateGraph:After}=await import(pathToFileURL(join(dir,'after.mjs')));
const fixture=process.argv[3]||'/tmp/suburban-developed-512/developed-state.json',rows=[],rounds=Number(process.argv[6]||16),warmups=Number(process.argv[7]||3),p=JSON.parse(readFileSync(fixture));for(const n of p.nodes)if(n.kind==='Uint8Array'&&!Array.isArray(n.data))n.data=Object.values(n.data);
const state=new CityStateGraph().apply(p);bindCityState(state.city);const o={packNeeds:true,packPositions:true,omitCitizenPaths:true,fieldTailPatches:true,historyEvery:4,stateRevision:0};const before=new Before(),after=new After();assert.deepEqual(before.encode(state,o),after.encode(state,o));for(let i=1;i<=warmups;i++)assert.deepEqual(before.encode(state,{...o,stateRevision:i}),after.encode(state,{...o,stateRevision:i}));
for(const [label,graph] of (process.argv[5]==='BAAB'?[['after',after],['before',before],['before',before],['after',after]]:[['before',before],['after',after],['after',after],['before',before]])){globalThis.gc?.();const at=performance.now(),cpu=process.threadCpuUsage();let nodes=0;for(let i=warmups+1;i<=warmups+rounds;i++)nodes+=graph.encode(state,{...o,stateRevision:i}).nodes.length;const used=process.threadCpuUsage(cpu);rows.push({label,nodes,cpuMs:(used.user+used.system)/1000,wallMs:performance.now()-at});console.log(rows.at(-1));}
writeFileSync(process.argv[4]||'/tmp/suburban-field-policy-probe.json',JSON.stringify({fixture,sourceHash,baselineHash:createHash('sha256').update(baseline).digest('hex'),rounds,warmups,rows},null,2));
