// Diagnostic only: immediate service, real queue implementation, inert fixtures.
// Optional real developed-city fixture records watcher churn during simulation.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {queueService} from '../../../../js/city_service_queue.js';
import {CityStateGraph,bindCityState} from '../../../../js/city_state.js';
const root=new URL('../../../../',import.meta.url);
let source=readFileSync(new URL('js/city_service_queue.js',root),'utf8');
source=source.replace(/from '(\.\/[^']+)'/g,(_,path)=>`from '${new URL(path,new URL('js/city_service_queue.js',root)).href}'`);
assert(source.includes('function watchProperty(object,key,person){'));
source=source.replace('function watchProperty(object,key,person){','function watchProperty(object,key,person){return;');
const {queueService:unwatched}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const fast=(()=>{try{return new Function('value','return %HasFastProperties(value)');}catch{return()=>null;}})();
function fixture(population=512){
  const b={id:1,constructionKind:'open-air',entity:{x:0,y:0},door:{x:0,y:0},units:[]};
  const people=Array.from({length:population},(_,i)=>({id:i+1,entity:{x:0,y:0,destroyed:false},task:'food',targetId:1,toiletTargetId:null,path:[],needs:{food:50}}));
  const city={minute:0,furniture:{release(){}},society:{citizen:id=>people[id-1]},building:()=>b};
  return {city,b,people};
}
const rows=[];
for(const [name,fn] of [['baseline',queueService],['no-watch-control',unwatched],['no-watch-control',unwatched],['baseline',queueService]]){
  const {city,b,people}=fixture();
  for(let pass=0;pass<50;pass++)for(const c of people)assert.equal(fn(city,c,b,'food','dining',true),true);
  const before=process.threadCpuUsage(),start=performance.now();
  for(let pass=0;pass<200;pass++)for(const c of people)fn(city,c,b,'food','dining',true);
  const cpu=process.threadCpuUsage(before);
  rows.push({name,calls:200*people.length,cpuMs:(cpu.user+cpu.system)/1000,wallMs:performance.now()-start,retainedTickets:b.serviceQueue.length,fastPeople:people.filter(c=>fast(c)).length,fastEntities:people.filter(c=>fast(c.entity)).length});
  assert.equal(b.serviceQueue.length,0);for(const c of people){assert.equal(c.serviceQueue,null);assert.equal(c.task,'food');assert.equal(c.targetId,1);assert.equal(Object.getOwnPropertyDescriptor(c,'task').get,undefined);}
}
let natural=null;
if(process.argv[2]){
  const packet=JSON.parse(readFileSync(process.argv[2]));for(const node of packet.nodes)if(node.kind==='Uint8Array'&&!Array.isArray(node.data))node.data=Object.values(node.data);
  const state=new CityStateGraph().apply(packet),city=state.city;bindCityState(city);city.createEntity=data=>{const e={id:state.nextId++,destroyed:false,...data};state.entities.push(e);return e;};city.fastForward=true;city.fastForward2=false;city.profileDiagnostics=false;
  let random=1337;Math.random=()=>((random=(Math.imul(random,1664525)+1013904223)>>>0)/4294967296);
  const citizens=new Set(city.citizens),entities=new Set(city.citizens.map(c=>c.entity)),define=Object.defineProperty,counts={citizenAccessor:0,citizenRestored:0,entityAccessor:0,entityRestored:0},before={minute:city.minute,population:city.citizens.length,fastCitizens:city.citizens.filter(c=>fast(c)).length,fastEntities:city.citizens.filter(c=>fast(c.entity)).length};
  Object.defineProperty=function(object,key,descriptor){if(citizens.has(object)&&['task','targetId','toiletTargetId'].includes(key))counts[descriptor.get?'citizenAccessor':'citizenRestored']++;if(entities.has(object)&&key==='destroyed')counts[descriptor.get?'entityAccessor':'entityRestored']++;return define(object,key,descriptor);};
  const steps=240,start=performance.now(),cpuStart=process.threadCpuUsage();try{for(let i=0;i<steps;i++)city.update(.25);}finally{Object.defineProperty=define;}
  const cpu=process.threadCpuUsage(cpuStart);natural={before,steps,wallMs:performance.now()-start,cpuMs:(cpu.user+cpu.system)/1000,counts,after:{minute:city.minute,fastCitizens:city.citizens.filter(c=>fast(c)).length,fastEntities:city.citizens.filter(c=>fast(c.entity)).length,activeWatchedCitizens:city.citizens.filter(c=>Object.getOwnPropertyDescriptor(c,'task')?.get).length}};
}
const result={node:process.version,scope:'Baseline uses real queueService with immediate admission and no waiting. No-watch control disables only watchProperty in an isolated copy and is not a proposed fix. Natural counts instrument Object.defineProperty and include overhead; they are not a total gain measurement. V8 layout requires --allow-natives-syntax.',rows,natural};
if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
