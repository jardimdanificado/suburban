// Run the real city with timers inserted only in an in-memory module copy.
// Product files are not changed. Timers are inclusive and must not be summed.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {Session} from 'node:inspector';
import {CitySimulation} from '../../../../js/city_simulation.js';
import {World} from '../../../../js/world.js';
import {CityStateGraph,bindCityState} from '../../../../js/city_state.js';
import {TerrainTrackMotion} from '../../../../js/terrain_tracks.js';

const sourceUrl=new URL('../../../../js/city_simulation.js',import.meta.url);
let source=readFileSync(sourceUrl,'utf8');
for(const [token,name] of [['updateEnvironmentalDirt(this,dt);','dirt'],['updateCityWeather(this);','weather']]){
  if(!source.includes(token))throw Error(`Missing instrumentation anchor: ${token}`);
  source=source.replace(token,`{const started=performance.now(),cpuAt=process.threadCpuUsage();${token} const used=process.threadCpuUsage(cpuAt);const row=globalThis.__environmentProbe.${name};row.calls++;row.wallMs+=performance.now()-started;row.cpuMs+=(used.user+used.system)/1000;}`);
}
source=source.replace(/from\s+(['"])(\.\/[^'"]+)\1/g,(_match,quote,path)=>`from ${quote}${new URL(path,sourceUrl).href}${quote}`);
const {CitySimulation:Instrumented}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
let ambient=1337;Math.random=()=>((ambient=(Math.imul(ambient,1664525)+1013904223)>>>0)/4294967296);
let state;
if(process.argv[2]){
  const packet=JSON.parse(readFileSync(process.argv[2],'utf8'));
  for(const node of packet.nodes)if(node.kind==='Uint8Array'&&!Array.isArray(node.data))node.data=Object.values(node.data);
  state=new CityStateGraph().apply(packet);bindCityState(state.city);
}else{
  let nextId=1;const entities=[];
  const city=new CitySimulation({world:new World(1,1337,128),population:512,seed:1337,createEntity:data=>{const e={id:nextId++,destroyed:false,...data};entities.push(e);return e;}});city.initialize();
  state=new CityStateGraph().apply(structuredClone(new CityStateGraph().encode({city,entities,nextId})));bindCityState(state.city);
}
const city=state.city;
city.createEntity=data=>{const e={id:state.nextId++,destroyed:false,...data};state.entities.push(e);return e;};
city.update=Instrumented.prototype.update;city.stepMinute=Instrumented.prototype.stepMinute;
city.fastForward=false;city.fastForward2=false;city.profileDiagnostics=false;
city.staggerInitialTaskDecisions();
const rows=globalThis.__environmentProbe={dirt:{calls:0,wallMs:0,cpuMs:0},weather:{calls:0,wallMs:0,cpuMs:0}};
let calls=0,contacts=0,vehicleContacts=0;
const move=TerrainTrackMotion.prototype.move;
TerrainTrackMotion.prototype.move=function(...args){const result=move.apply(this,args);calls++;contacts+=result.length;if(args[1].vehicle)vehicleContacts+=result.length;return result;};
const startMinute=city.minute,minutes=Number(process.argv[3]||240),steps=minutes*15,times=[];
let session;
const post=(method,params={})=>new Promise((resolve,reject)=>session.post(method,params,(error,result)=>error?reject(error):resolve(result)));
if(process.env.PERF_SAMPLE==='1'){session=new Session();session.connect();await post('Profiler.enable');await post('Profiler.setSamplingInterval',{interval:1000});await post('Profiler.start');}
const cpuAt=process.threadCpuUsage(),started=performance.now();
for(let i=0;i<steps;i++){const at=performance.now();city.update(1/60);times.push(performance.now()-at);}
const cpu=process.threadCpuUsage(cpuAt),wallMs=performance.now()-started;
let sampled=null;
if(session){
  const {profile}=await post('Profiler.stop');session.disconnect();
  const byId=new Map(profile.nodes.map(node=>[node.id,node])),parents=new Map(),self=new Map(),total=new Map();
  for(const node of profile.nodes)for(const child of node.children||[])parents.set(child,node.id);
  for(const id of profile.samples){self.set(id,(self.get(id)||0)+1);let ancestor=id;while(ancestor){total.set(ancestor,(total.get(ancestor)||0)+1);ancestor=parents.get(ancestor);}}
  const top=map=>[...map].sort((a,b)=>b[1]-a[1]).slice(0,45).map(([id,samples])=>{const frame=byId.get(id).callFrame;return {name:frame.functionName,url:frame.url.startsWith('data:')?'instrumented city_simulation.js':frame.url,line:frame.lineNumber+1,samples};});
  sampled={samples:profile.samples.length,topSelf:top(self),topInclusive:top(total)};
}
times.sort((a,b)=>a-b);
const result={node:process.version,head:'cdd1e33',input:process.argv[2]||'fresh seed1337/preset1/128/512, real graph restore',startMinute,endMinute:city.minute,steps,dt:1/60,wallMs,cpuMs:(cpu.user+cpu.system)/1000,phases:rows,contacts:{calls,contacts,vehicleContacts},sampled,
  end:{citizens:city.citizens.length,buildings:city.buildings.length,vehicles:city.vehicles.units.size,animals:city.fauna.animals.size,stains:city.sanitation.stains.size,eraseQueue:city.sanitation.pendingTerrainErases.length},p50:times[Math.floor(times.length*.5)],p95:times[Math.floor(times.length*.95)],max:times.at(-1),
  scope:'1x simulation only; timers add overhead; no graphics/worker transport. Fixture is a prior naturally developed city if specified; fresh city otherwise. No ablation or claimed speedup.'};
const output=process.argv[4]||fileURLToPath(new URL('./environment-fresh-results.json',import.meta.url));writeFileSync(output,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
