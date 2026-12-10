// Compare isolated source trees sequentially, with deterministic planner work.
// node compare.mjs BEFORE_ROOT AFTER_ROOT OUTPUT.json
// Optional: DIRT_FIXTURE, DIRT_PROFILE=1, DIRT_ORDER=candidate,baseline,baseline,candidate.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {performance as clock} from 'node:perf_hooks';

if(process.argv[2]!=='--trial'){
  if(process.argv.length<5)throw Error('Usage: node compare.mjs BEFORE_ROOT AFTER_ROOT OUTPUT.json');
  const roots={baseline:resolve(process.argv[2]),candidate:resolve(process.argv[3])};
  const order=(process.env.DIRT_ORDER||'baseline,candidate,candidate,baseline').split(',');
  const rows=[];
  for(const label of order){
    if(!roots[label])throw Error('Unknown variant: '+label);
    const child=spawnSync(process.execPath,[fileURLToPath(import.meta.url),'--trial',roots[label]],{encoding:'utf8',env:process.env,maxBuffer:1024*1024});
    if(child.status!==0)throw Error(child.stderr||'Benchmark failed');
    const row={label,...JSON.parse(child.stdout)};rows.push(row);console.log(JSON.stringify(row));
  }
  const hashesEqual=new Set(rows.map(row=>row.stateHash)).size===1;
  writeFileSync(resolve(process.argv[4]),JSON.stringify({node:process.version,order,hashesEqual,rows},null,2)+'\n');
  if(!hashesEqual)throw Error('Full city state differs between runs');
}else{
  const root=resolve(process.argv[3]),seed=Number(process.env.DIRT_SEED||1337);
  const minutes=Number(process.env.DIRT_MINUTES||120),warmupMinutes=Number(process.env.DIRT_WARMUP||120);
  const profiled=process.env.DIRT_PROFILE==='1',fixture=process.env.DIRT_FIXTURE||null;
  let randomState=seed>>>0;
  Math.random=()=>((randomState=(Math.imul(randomState,1664525)+1013904223)>>>0)/4294967296);
  Object.defineProperty(globalThis,'performance',{value:{now:()=>0}});
  let dirtMs=0,dirtCpuMs=0,dirtCalls=0;
  if(profiled){
    globalThis.__offlineDirtTiming=callback=>{
      const at=clock.now(),cpuAt=process.threadCpuUsage();callback();const cpu=process.threadCpuUsage(cpuAt);
      dirtMs+=clock.now()-at;dirtCpuMs+=(cpu.user+cpu.system)/1000;dirtCalls++;
    };
    registerHooks({load(url,context,next){
      const result=next(url,context);if(!url.includes('/js/city_simulation.js'))return result;
      const source=String(result.source),anchor='updateEnvironmentalDirt(this,dt,movers);';
      if(!source.includes(anchor))throw Error('Missing dirt timing anchor');
      return {...result,source:source.replace(anchor,'globalThis.__offlineDirtTiming(()=>{'+anchor+'});')};
    }});
  }
  const load=name=>import(pathToFileURL(resolve(root,'js',name)).href);
  const {CitySimulation}=await load('city_simulation.js');
  const {World}=await load('world.js');
  const {CityStateGraph,bindCityState}=await load('city_state.js');
  let packet;
  if(fixture){
    packet=JSON.parse(readFileSync(fixture,'utf8'));
    for(const node of packet.nodes)if(node.kind==='Uint8Array'&&!Array.isArray(node.data))node.data=Object.values(node.data);
  }else{
    let nextId=1;const entities=[];
    const initial=new CitySimulation({world:new World(1,seed,128),population:512,seed,settlementPreset:'minimal',startFoundingWorks:false,createEntity:data=>{
      const entity={id:nextId++,destroyed:false,...data};entities.push(entity);return entity;
    }});
    initial.initialize();packet=structuredClone(new CityStateGraph().encode({city:initial,entities,nextId}));
  }
  const state=new CityStateGraph().apply(packet),city=state.city;
  bindCityState(city);city.staggerInitialTaskDecisions();
  city.createEntity=data=>{const entity={id:state.nextId++,destroyed:false,...data};state.entities.push(entity);return entity;};
  for(let i=0;i<warmupMinutes;i++)city.update(.25);
  city.profileDiagnostics=false;city.fastForward=false;city.fastForward2=false;
  dirtMs=0;dirtCpuMs=0;dirtCalls=0;
  const startMinute=city.minute,cpuAt=process.threadCpuUsage(),at=clock.now();
  for(let i=0;i<minutes*15;i++)city.update(1/60);
  const cpu=process.threadCpuUsage(cpuAt),ms=clock.now()-at;
  const stateHash=createHash('sha256').update(JSON.stringify(new CityStateGraph().encode(state))).digest('hex');
  console.log(JSON.stringify({root,seed,fixture,minutes,warmupMinutes,profiled,dt:1/60,startMinute,endMinute:city.minute,
    ms,threadCpuMs:(cpu.user+cpu.system)/1000,...(profiled?{dirtMs,dirtCpuMs,dirtCalls}:{}),stateHash}));
}
