import {readFileSync,writeFileSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {performance as clock} from 'node:perf_hooks';
import {fileURLToPath} from 'node:url';
import {CityStateGraph,bindCityState} from '../../../../js/city_state.js';

// node probe-bank.mjs CAPTURE.json [household|simulation|visits]
// BANK_BASELINE selects the baseline ref. BANK_PASSES and BANK_WARMUP may
// override the household workload; recorded results use 48 passes, no warmup.
const bankUrl=new URL('../../../../js/city_bank.js',import.meta.url);
const load=async s=>import('data:text/javascript;base64,'+Buffer.from(s.replace(/from\s+(['"])(\.\/[^'"]+)\1/g,(_m,q,p)=>`from ${q}${new URL(p,bankUrl).href}${q}`)).toString('base64'));
const baseline=process.env.BANK_BASELINE||'a69732451e8e16c2ac238f2469d4257d3becc678';
const baselineSource=(await promisify(execFile)('git',['show',`${baseline}:js/city_bank.js`],{cwd:fileURLToPath(new URL('../../../../',import.meta.url)),maxBuffer:1024*1024})).stdout;
const currentSource=readFileSync(bankUrl,'utf8'),methodStart='  householdFinance() {',methodEnd='  daily() {';
const method=source=>source.slice(source.indexOf(methodStart),source.indexOf(methodEnd,source.indexOf(methodStart)));
if(!method(baselineSource)||!method(currentSource))throw Error('Could not locate householdFinance');
// Both classes use current dependencies and identical other methods. Only the
// household method is changed, so unrelated bank revisions cannot affect this.
const before=await load(currentSource.replace(method(currentSource),method(baselineSource))),after=await load(currentSource);
if(!process.argv[2])throw Error('Usage: node probe-bank.mjs CAPTURE.json [household|simulation|visits]');
const input=readFileSync(process.argv[2]),packet=JSON.parse(input);
for(const n of packet.nodes)if(n.kind==='Uint8Array'&&!Array.isArray(n.data))n.data=Object.values(n.data);
const mode=process.argv[3]||'household',controlled=mode==='simulation';
if(!['household','simulation','visits'].includes(mode))throw Error('Unknown mode');
const passes=Number(process.env.BANK_PASSES||48),warmupPasses=Number(process.env.BANK_WARMUP||0);
if(!Number.isSafeInteger(passes)||passes<1||!Number.isSafeInteger(warmupPasses)||warmupPasses<0)throw Error('Invalid household workload');
if(controlled)Object.defineProperty(globalThis,'performance',{value:{now:()=>0},configurable:true});
const scrub=(value,seen=new Set())=>{if(!value||typeof value!=='object'||seen.has(value))return;seen.add(value);if(value instanceof Map){for(const v of value.values())scrub(v,seen);return;}if(value instanceof Set){for(const v of value)scrub(v,seen);return;}for(const k of Object.keys(value)){if(/Profile$/.test(k))value[k]=null;else if(!ArrayBuffer.isView(value))scrub(value[k],seen);}};
const rows=[],order=[['before',before.CityBank],['after',after.CityBank],['after',after.CityBank],['before',before.CityBank]];
for(const [label,Class]of mode==='visits'?order.slice(0,2):order){
 let random=1337;Math.random=()=>((random=(Math.imul(random,1664525)+1013904223)>>>0)/4294967296);
 const state=new CityStateGraph().apply(structuredClone(packet)),city=state.city;bindCityState(city);Object.setPrototypeOf(city.bank,Class.prototype);
 city.createEntity=data=>{const e={id:state.nextId++,destroyed:false,...data};state.entities.push(e);return e;};city.fastForward=true;city.fastForward2=false;city.profileDiagnostics=false;
 const warmup=mode==='household'?warmupPasses:0;for(let i=0;i<warmup;i++){city.minute+=60;city.syncClock();city.bank.householdFinance();}
 let depositRecordVisits=0,householdCalls=0,householdCpuMs=0;
 if(mode==='visits'){
   const values=city.bank.deposits.values;
   city.bank.deposits.values=function*(){for(const deposit of values.call(this)){depositRecordVisits++;yield deposit;}};
 }
 if(controlled){
   const household=city.bank.householdFinance;
   city.bank.householdFinance=function(...args){const at=process.threadCpuUsage();try{return household.apply(this,args);}finally{const used=process.threadCpuUsage(at);householdCpuMs+=(used.user+used.system)/1000;householdCalls++;}};
 }
 const initial={minute:city.minute,people:city.citizens.length,adults:city.citizens.filter(c=>!c.playerManaged&&!c.entity.destroyed&&city.society.isAdult(c)).length,deposits:city.bank.deposits.size};
 const calls=controlled?360:mode==='visits'?1:passes,cpuStart=process.threadCpuUsage(),started=clock.now();
 for(let i=0;i<calls;i++)if(controlled)city.update(.25);else{city.minute+=60;city.syncClock();city.bank.householdFinance();}
 const cpu=process.threadCpuUsage(cpuStart),wallMs=clock.now()-started,measuredDepositVisits=depositRecordVisits;
 scrub(state);
 const hash=createHash('sha256').update(JSON.stringify(new CityStateGraph().encode(state))).digest('hex');
 const row={label,calls,warmup,initial,cpuMs:(cpu.user+cpu.system)/1000,wallMs,hash,endMinute:city.minute,people:city.citizens.length,deposits:city.bank.deposits.size,loans:city.bank.loans.length};
 if(mode==='visits')row.depositRecordVisits=measuredDepositVisits;
 if(controlled)Object.assign(row,{householdCalls,householdCpuMs});
 rows.push(row);console.log(JSON.stringify(row));
}
if(new Set(rows.map(r=>r.hash)).size!==1)throw Error('state mismatch');
const scope=controlled?'360 real .25s updates, fastForward32, same restored city and seeded ambient RNG. performance.now=0 disables planner wall deadlines in both branches; actual wall timing uses perf_hooks. Only householdFinance differs. Whole-simulation times are diagnostic and must not be attributed entirely to this small hourly change.':mode==='visits'?'One household pass with the deposit Map values iterator wrapped to count global deposit record visits. This includes instrumentation and is not a timing benchmark.':`${passes} sequential hourly householdFinance passes after ${warmupPasses} warmups with actual banks, accounts, loans, deposits and transfers; no simulation or rendering. ABBA order. Thread CPU includes banking and syncClock only; setup, state export and hashing excluded.`;
const means=Object.fromEntries(['before','after'].map(label=>[label,rows.filter(r=>r.label===label).reduce((sum,r)=>sum+r.cpuMs,0)/rows.filter(r=>r.label===label).length]));
writeFileSync(new URL(`./bank-${mode}-comparison.json`,import.meta.url),JSON.stringify({node:process.version,baseline,candidateSourceSha256:createHash('sha256').update(currentSource).digest('hex'),input:{path:process.argv[2],bytes:input.length,sha256:createHash('sha256').update(input).digest('hex')},mode,controlled,rows,meanCpuMs:means,savedCpuMsPerPass:mode==='household'?(means.before-means.after)/passes:null,stateEquivalent:true,hashScope:'Full encoded graph after diagnostic fields ending in Profile are set to null; aliases and object identity references are included by CityStateGraph.',scope},null,2)+'\n');
