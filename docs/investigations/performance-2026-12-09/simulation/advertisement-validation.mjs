// Immutable replay of real active advertising validations; no product edits.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {CityStateGraph,bindCityState} from '../../../../js/city_state.js';
import {advertisementOrderValid} from '../../../../js/city_advertising.js';
import {surfaceOccupancyIndex} from '../../../../js/city_surface_occupancy.js';
const packet=JSON.parse(readFileSync(process.argv[2]||'/tmp/suburban-developed-512/developed-state.json'));for(const node of packet.nodes)if(node.kind==='Uint8Array'&&!Array.isArray(node.data))node.data=Object.values(node.data);
const state=new CityStateGraph().apply(packet),city=state.city;bindCityState(city);city.createEntity=data=>{const e={id:state.nextId++,destroyed:false,...data};state.entities.push(e);return e;};city.fastForward=true;city.fastForward2=false;
let source=readFileSync(new URL('../../../../js/city_advertising.js',import.meta.url),'utf8');
source=source.replace(/from '(\.\/[^']+)'/g,(_,path)=>`from '${new URL(path,new URL('../../../../js/city_advertising.js',import.meta.url)).href}'`);
assert(source.includes('jobId:job.id,artId:job.artworkId,format:job.advertisement.format}'));
source=source.replace('jobId:job.id,artId:job.artworkId,format:job.advertisement.format}','jobId:job.id,artId:job.artworkId,format:job.advertisement.format,occupancy:city.__probeOccupancy}');
const {advertisementOrderValid:shared}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const jobs=city.gigs.jobs.filter(j=>j.advertisement&&['open','working'].includes(j.status));assert(jobs.length);for(const job of jobs)assert(advertisementOrderValid(city.gigs,job));
const initial={minute:city.minute,population:city.citizens.length,art:city.justice.art.length,jobs:city.gigs.jobs.length,activeAds:jobs.length};
const rows=[];for(const [name,fn]of [['baseline',advertisementOrderValid],['shared-index-control',shared],['shared-index-control',shared],['baseline',advertisementOrderValid]]){
  city.__probeOccupancy=surfaceOccupancyIndex(city);for(let i=0;i<100;i++)for(const job of jobs)assert(fn(city.gigs,job));
  const before=process.threadCpuUsage(),start=performance.now();let valid=0;const repeats=10000;for(let i=0;i<repeats;i++)for(const job of jobs)valid+=fn(city.gigs,job);const cpu=process.threadCpuUsage(before);rows.push({name,calls:repeats*jobs.length,cpuMs:(cpu.user+cpu.system)/1000,wallMs:performance.now()-start,valid});assert.equal(valid,repeats*jobs.length);
}
delete city.__probeOccupancy;
// A getter records how many calls into the occupancy builder come from the
// real scheduler. No synthetic ads are inserted into this natural replay.
const samples={occupancyBuilds:0,advertisementValidations:0,otherBuilds:0,activeAdsMinuteSum:0};
for(const citizen of city.citizens){const d=Object.getOwnPropertyDescriptor(citizen,'graffitiMission');let value=d?.value;Object.defineProperty(citizen,'graffitiMission',{configurable:true,enumerable:d?.enumerable??true,get(){if(citizen===city.citizens[0]){const stack=new Error().stack;if(stack.includes('surfaceOccupancyIndex')){samples.occupancyBuilds++;if(stack.includes('advertisementOrderValid'))samples.advertisementValidations++;else samples.otherBuilds++;}}return value;},set(next){value=next;}});}
let random=1337;Math.random=()=>((random=(Math.imul(random,1664525)+1013904223)>>>0)/4294967296);
const startMinute=city.minute;for(let i=0;i<240;i++){samples.activeAdsMinuteSum+=city.gigs.jobs.filter(j=>j.advertisement&&['open','working'].includes(j.status)).length;city.update(.25);}
const result={node:process.version,fixture:process.argv[2]||'/tmp/suburban-developed-512/developed-state.json',initial,rows,natural:{minutes:240,...samples},scope:'Replay reuses the same immutable state, no time passes during ABBA. Shared control excludes index construction cost and is a ceiling; real scheduler can mutate occupancy between calls. Natural stack counts are diagnostic and untimed. No whole-game speedup claim.'};
if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
