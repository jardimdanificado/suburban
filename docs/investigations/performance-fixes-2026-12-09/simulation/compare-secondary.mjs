// git show cdd1e33:js/city_{service_queue,surface_occupancy,advertising_surfaces,advertising}.js
// must be saved to the /tmp/suburban-*-baseline.js paths below before running.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {CityStateGraph,bindCityState} from '../../../../js/city_state.js';
const root=new URL('../../../../js/',import.meta.url);
const moduleUrl=(source,file,replacements={})=>'data:text/javascript;base64,'+Buffer.from(source.replace(/from\s+(['"])(\.\/[^'"]+)\1/g,(_match,quote,path)=>`from ${quote}${replacements[path]||new URL(path,new URL(file,root)).href}${quote}`)).toString('base64');
const source=(file,baseline)=>readFileSync(baseline||new URL(file,root),'utf8');
const baselineQueue=await import(moduleUrl(source('city_service_queue.js','/tmp/suburban-queue-baseline.js'),'city_service_queue.js'));
const candidateQueue=await import(moduleUrl(source('city_service_queue.js'),'city_service_queue.js'));
function queueFixture(){const b={id:1,constructionKind:'open-air',entity:{x:0,y:0},door:{x:0,y:0},units:[]};const people=Array.from({length:512},(_,i)=>({id:i+1,entity:{x:0,y:0,destroyed:false},task:'food',targetId:1,toiletTargetId:null,path:[],needs:{food:50}}));return {b,people,city:{minute:0,furniture:{release(){}},society:{citizen:id=>people[id-1]},building:()=>b}};}
const queue=[];
for(const [name,module]of [['before',baselineQueue],['after',candidateQueue],['after',candidateQueue],['before',baselineQueue]]){
 const {city,b,people}=queueFixture();for(let pass=0;pass<50;pass++)for(const c of people)assert(module.queueService(city,c,b,'food','dining',true));
 let installs=0;const define=Object.defineProperty;Object.defineProperty=(obj,key,d)=>{if(d.get)installs++;return define(obj,key,d);};
 const cpu=process.threadCpuUsage(),at=performance.now();try{for(let pass=0;pass<200;pass++)for(const c of people)module.queueService(city,c,b,'food','dining',true);}finally{Object.defineProperty=define;}
 const used=process.threadCpuUsage(cpu);assert.equal(b.serviceQueue.length,0);for(const c of people){assert.equal(c.serviceQueue,null);assert.equal(Object.getOwnPropertyDescriptor(c,'task').get,undefined);}
 const hash=createHash('sha256').update(JSON.stringify({b,people})).digest('hex');queue.push({name,calls:200*people.length,cpuMs:(used.user+used.system)/1000,wallMs:performance.now()-at,watcherInstalls:installs,hash});console.log(JSON.stringify(queue.at(-1)));
}
assert.equal(new Set(queue.map(row=>row.hash)).size,1);
const beforeOccupancy=moduleUrl(source('city_surface_occupancy.js','/tmp/suburban-occupancy-baseline.js'),'city_surface_occupancy.js');
const beforeSurfaces=moduleUrl(source('city_advertising_surfaces.js','/tmp/suburban-ad-surfaces-baseline.js'),'city_advertising_surfaces.js',{'./city_surface_occupancy.js':beforeOccupancy});
const beforeAdvertising=await import(moduleUrl(source('city_advertising.js','/tmp/suburban-ad-baseline.js'),'city_advertising.js',{'./city_advertising_surfaces.js':beforeSurfaces}));
const afterAdvertising=await import(moduleUrl(source('city_advertising.js'),'city_advertising.js'));
const packet=JSON.parse(readFileSync('/tmp/suburban-developed-512/developed-state.json'));for(const n of packet.nodes)if(n.kind==='Uint8Array'&&!Array.isArray(n.data))n.data=Object.values(n.data);
const {city}=new CityStateGraph().apply(packet);bindCityState(city);const jobs=city.gigs.jobs.filter(j=>j.advertisement&&['open','working'].includes(j.status));assert(jobs.length);
const advertisements=[];
for(const [name,module]of [['before',beforeAdvertising],['after',afterAdvertising],['after',afterAdvertising],['before',beforeAdvertising]]){
 for(let pass=0;pass<100;pass++)for(const job of jobs)assert(module.advertisementOrderValid(city.gigs,job));
 const cpu=process.threadCpuUsage(),at=performance.now(),repeats=10000;let valid=0;
 for(let pass=0;pass<repeats;pass++)for(const job of jobs)valid+=module.advertisementOrderValid(city.gigs,job);
 const used=process.threadCpuUsage(cpu);assert.equal(valid,repeats*jobs.length);advertisements.push({name,calls:repeats*jobs.length,cpuMs:(used.user+used.system)/1000,wallMs:performance.now()-at,valid});console.log(JSON.stringify(advertisements.at(-1)));
}
writeFileSync(new URL('./secondary-comparison.json',import.meta.url),JSON.stringify({node:process.version,baseline:'cdd1e33',queue,advertisements,fixture:{minute:city.minute,population:city.citizens.length,artworks:city.justice.art.length,jobs:city.gigs.jobs.length,activeAdvertisements:jobs.length},scope:'Queue: 102400 immediate admissions per run after 25600 warmups; accessor installation count adds diagnostic overhead equally. Advertisement: immutable real developed state; single actual active ad validated10000times. Thread CPU, ABBA order, no claimed whole-game gain.'},null,2)+'\n');
