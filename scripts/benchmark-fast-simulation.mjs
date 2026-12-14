// Runs the same transferred city state used by the simulation worker.
// Optional first argument selects a comparison checkout. SPEED selects the
// worker cadence; STEP can override it for controlled scheduling experiments.
// SUBURBAN_BENCH_SETTLEMENT and SUBURBAN_BENCH_FOUNDING_WORKS select the
// starting city. SUBURBAN_BENCH_CONTROLLED=1 seeds ambient randomness and
// disables wall-clock planner cutoffs for reproducible simulation comparisons.
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {performance as wallClock} from 'node:perf_hooks';
import {simulationStepSeconds} from '../js/simulation_time.js';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=process.argv[2]?resolve(process.argv[2]):fileURLToPath(new URL('../',import.meta.url));
const population=Number(process.env.SUBURBAN_BENCH_POPULATION)||512,speed=Number(process.env.SUBURBAN_BENCH_SPEED)||32;
const seed=Number(process.env.SUBURBAN_BENCH_SEED??1337),preset=Number(process.env.SUBURBAN_BENCH_PRESET??1),mapSize=Number(process.env.SUBURBAN_BENCH_SIZE??256);
const cityMinutes=Number(process.env.SUBURBAN_BENCH_CITY_MINUTES)||240;
const warmupMinutes=Math.max(0,Math.floor(Number(process.env.SUBURBAN_BENCH_WARMUP_MINUTES)||0)),diagnostics=process.env.SUBURBAN_BENCH_PROFILE==='1';
const settlementPreset=process.env.SUBURBAN_BENCH_SETTLEMENT||'minimal',startFoundingWorks=process.env.SUBURBAN_BENCH_FOUNDING_WORKS==='1';
const controlled=process.env.SUBURBAN_BENCH_CONTROLLED==='1';
if(controlled){
  if(diagnostics)throw Error('Phase profiling requires the live simulation clock');
  // Equal planner work and ambient randomness across checkouts. Use the
  // default live clock when measuring the time budgets used in the game.
  let randomState=seed>>>0;
  Math.random=()=>((randomState=(Math.imul(randomState,1664525)+1013904223)>>>0)/4294967296);
  Object.defineProperty(globalThis,'performance',{value:{now:()=>0}});
}
const load=name=>import(pathToFileURL(resolve(root,'js',name)).href);
const {CitySimulation}=await load('city_simulation.js'),{World}=await load('world.js'),{CityStateGraph,bindCityState}=await load('city_state.js'),{FF_LOD_SPEED,simulationStepSeconds:checkoutStepSeconds,workerStepSeconds}=await load('simulation_time.js');
let nextId=1;const entities=[],world=new World(preset,seed,mapSize);
const initial=new CitySimulation({world,population,seed,settlementPreset,startFoundingWorks,createEntity:data=>{const entity={id:nextId++,destroyed:false,...data};entities.push(entity);return entity;}});
initial.initialize();
const graph=new CityStateGraph(),state=graph.apply(structuredClone(new CityStateGraph().encode({city:initial,entities,nextId}))),city=state.city;
bindCityState(city);city.staggerInitialTaskDecisions();
city.createEntity=data=>{const entity={id:state.nextId++,destroyed:false,...data};state.entities.push(entity);return entity;};
// Warm-up is outside the measured region; retain its state and random stream.
for(let i=0;i<warmupMinutes;i++)city.update(.25);
const dt=Number(process.env.SUBURBAN_BENCH_STEP)||workerStepSeconds?.(speed,city,process.env.SUBURBAN_BENCH_DETAILED==='1')||(checkoutStepSeconds??simulationStepSeconds)(speed);
city.profileDiagnostics=diagnostics;city.fastForward=(speed>=FF_LOD_SPEED||process.env.SUBURBAN_BENCH_FF==='1')&&process.env.SUBURBAN_BENCH_FF!=='0';city.fastForward2=speed>=128;
const startMinute=city.minute,dailyEnabled=process.env.SUBURBAN_BENCH_DAILY==='1',daily=Array.from({length:Math.ceil(cityMinutes/1440)},(_,day)=>({day:day+1,minutes:0,updates:0,ms:0,samples:[],population:null,buildings:null,relations:null,phaseTotals:{}}));
const phaseTotals={},phasePeaks={};
const gigProfile=process.env.SUBURBAN_BENCH_GIG_PROFILE==='1'?{totals:{updateMs:0,candidateMs:0,updateCalls:0,candidateCalls:0,citizenScans:0,jobCountTotal:0,activeJobCountTotal:0},daily:daily.map(day=>({day:day.day,updateMs:0,candidateMs:0,updateCalls:0,candidateCalls:0,citizenScans:0,jobCountTotal:0,activeJobCountTotal:0,maxJobs:0}))}:null;
if(gigProfile){
  const gigs=city.gigs,originalUpdate=gigs.updateMinute,originalCandidates=gigs.candidates;
  const currentDay=()=>Math.min(gigProfile.daily.length-1,Math.max(0,Math.ceil(Math.max(0,city.minute-startMinute)/1440)-1));
  gigs.candidates=function(job){
    const started=wallClock.now(),result=originalCandidates.call(this,job),elapsed=wallClock.now()-started,day=gigProfile.daily[currentDay()];
    gigProfile.totals.candidateMs+=elapsed;gigProfile.totals.candidateCalls++;gigProfile.totals.citizenScans+=city.citizens.length;
    day.candidateMs+=elapsed;day.candidateCalls++;day.citizenScans+=city.citizens.length;return result;
  };
  gigs.updateMinute=function(){
    const started=wallClock.now(),jobs=this.jobs.length,active=this.jobs.reduce((count,job)=>count+(['open','working'].includes(job.status)?1:0),0),day=gigProfile.daily[currentDay()];
    const result=originalUpdate.call(this),elapsed=wallClock.now()-started;
    gigProfile.totals.updateMs+=elapsed;gigProfile.totals.updateCalls++;gigProfile.totals.jobCountTotal+=jobs;gigProfile.totals.activeJobCountTotal+=active;
    day.updateMs+=elapsed;day.updateCalls++;day.jobCountTotal+=jobs;day.activeJobCountTotal+=active;day.maxJobs=Math.max(day.maxJobs,jobs);return result;
  };
}
function captureProfile(profile,prefix=''){
  if(!profile||typeof profile!=='object')return;
  for(const [key,value] of Object.entries(profile)){
    if(key==='step')continue; // Per-minute step phases are captured below.
    if(value&&typeof value==='object'){captureProfile(value,prefix+key+'.');continue;}
    if(!key.endsWith('Ms')||!Number.isFinite(value))continue;
    const name=prefix+key;phaseTotals[name]=(phaseTotals[name]||0)+value;
    if(dailyEnabled){const index=Math.min(daily.length-1,Math.max(0,Math.floor(Math.max(0,city.minute-startMinute-1)/1440)));if(index>=0){const day=daily[index];day.phaseTotals[name]=(day.phaseTotals[name]||0)+value;}}
    if(!phasePeaks[name]||value>phasePeaks[name].ms)phasePeaks[name]={ms:value,minute:city.minute};
  }
}
if(diagnostics){const stepMinute=city.stepMinute.bind(city);city.stepMinute=()=>{stepMinute();captureProfile(city.lastStepProfile,'step.');};}
const times=[],cpuStarted=process.cpuUsage(),threadCpuStarted=process.threadCpuUsage?.(),started=wallClock.now();
for(let i=0;i<Math.round(cityMinutes/(dt*4));i++){
  const before=city.minute,at=wallClock.now();city.update(dt);const updateMs=wallClock.now()-at;times.push(updateMs);
  if(diagnostics)captureProfile(city.lastUpdateProfile);
  if(dailyEnabled){const progressed=city.minute-startMinute,index=Math.min(daily.length-1,Math.max(0,Math.ceil(progressed/1440)-1)),day=daily[index];day.minutes+=city.minute-before;day.updates++;day.ms+=updateMs;day.samples.push(updateMs);if(progressed>0&&progressed%1440===0){day.population=city.citizens.reduce((n,c)=>n+(!c.entity.destroyed?1:0),0);day.buildings=city.buildings.reduce((n,b)=>n+(!b.entity.destroyed?1:0),0);day.relations=city.society.relations.size;}}
}
const ms=wallClock.now()-started,cpu=process.cpuUsage(cpuStarted),threadCpu=threadCpuStarted?process.threadCpuUsage(threadCpuStarted):null,cpuMs=(cpu.user+cpu.system)/1000,threadCpuMs=threadCpu?(threadCpu.user+threadCpu.system)/1000:null;times.sort((a,b)=>a-b);
const observed={minute:city.minute,seed:city.seed,people:city.citizens.map(c=>[c.id,c.task,c.needs,c.entity.x,c.entity.y,c.balance,c.indoorLocation,c.career,c.sleep]),rooms:[...city.units.values()].map(u=>[u.id,u.activityReservedIds]),accounts:[...city.accounts].map(([id,a])=>[id,a.balance]),history:city.history.nextId,events:city.events,relations:[...city.society.relations]};
const checksum=createHash('sha256').update(JSON.stringify(observed)).digest('hex');
// Include wildlife decisions and their random-stream effects in parity checks.
const wildlifeRecord=({entity,...record})=>({...record,entity:{x:entity?.x,y:entity?.y,destroyed:entity?.destroyed}});
const wildlifeChecksum=createHash('sha256').update(JSON.stringify({animals:[...city.fauna.animals.values()].map(wildlifeRecord),nests:[...city.fauna.nests.values()].map(wildlifeRecord),grazedTiles:[...city.fauna.grazedTiles],grazeRevision:city.fauna.grazeRevision,nextAnimalId:city.fauna.nextAnimalId,nextNestId:city.fauna.nextNestId,reproduceTimer:city.fauna.reproduceTimer})).digest('hex');
const dailySummary=dailyEnabled?daily.map(day=>{day.samples.sort((a,b)=>a-b);return{day:day.day,minutes:day.minutes,updates:day.updates,ms:day.ms,p50:day.samples[Math.floor(day.samples.length*.5)],p95:day.samples[Math.floor(day.samples.length*.95)],population:day.population,buildings:day.buildings,relations:day.relations,...(diagnostics?{phaseTotals:day.phaseTotals}:{})};}):null;
console.log(JSON.stringify({root,seed,preset,mapSize,population,speed,dt,cityMinutes,warmupMinutes,settlementPreset,startFoundingWorks,controlled,startMinute,endMinute:city.minute,...(diagnostics?{phaseTotals,phasePeaks}:{}),...(dailyEnabled?{daily:dailySummary}:{}),...(gigProfile?{gigProfile:{totals:gigProfile.totals,daily:gigProfile.daily.map(day=>({...day,avgJobs:day.updateCalls?day.jobCountTotal/day.updateCalls:0,avgActiveJobs:day.updateCalls?day.activeJobCountTotal/day.updateCalls:0}))}}:{}),updates:times.length,ms,cpuMs,threadCpuMs,effectiveSpeed:(city.minute-startMinute)/4/(ms/1000),p50:times[Math.floor(times.length*.5)],p95:times[Math.floor(times.length*.95)],max:times.at(-1),checksum,wildlifeChecksum}));
