// Compare the same restored city and movement with only the dirt function swapped.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {CitySimulation} from '../../../../js/city_simulation.js';
import {World} from '../../../../js/world.js';
import {CityStateGraph,bindCityState} from '../../../../js/city_state.js';
const base=new URL('../../../../js/city_environment_dirt.js',import.meta.url),simUrl=new URL('../../../../js/city_simulation.js',import.meta.url);
const moduleFrom=async(source,url)=>import('data:text/javascript;base64,'+Buffer.from(source.replace(/from\s+(['"])(\.\/[^'"]+)\1/g,(_match,quote,path)=>`from ${quote}${new URL(path,url).href}${quote}`)).toString('base64'));
const baseline=await moduleFrom(readFileSync(process.env.DIRT_BASELINE||'/tmp/suburban-dirt-baseline.js','utf8'),base);
const candidate=await moduleFrom(readFileSync(base,'utf8'),base);
let simSource=readFileSync(simUrl,'utf8').replace("import {updateEnvironmentalDirt} from './city_environment_dirt.js';","const updateEnvironmentalDirt=(...args)=>globalThis.__dirtProbe(...args);");
const {CitySimulation:Measured}=await moduleFrom(simSource,simUrl);
const seedRandom=()=>{let n=1337;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);};
seedRandom();
let packet;
if(process.argv[2]&&process.argv[2]!=='fresh')packet=JSON.parse(readFileSync(process.argv[2],'utf8'));
else{let nextId=1;const entities=[];const city=new CitySimulation({world:new World(1,1337,128),population:512,seed:1337,createEntity:data=>{const e={id:nextId++,destroyed:false,...data};entities.push(e);return e;}});city.initialize();packet=new CityStateGraph().encode({city,entities,nextId});}
for(const node of packet.nodes)if(node.kind==='Uint8Array'&&!Array.isArray(node.data))node.data=Object.values(node.data);
const scrub=(value,seen=new Set())=>{if(!value||typeof value!=='object'||seen.has(value))return;seen.add(value);if(value instanceof Map){for(const v of value.values())scrub(v,seen);return;}if(value instanceof Set){for(const v of value)scrub(v,seen);return;}for(const k of Object.keys(value)){if(/Profile$/.test(k))value[k]=null;else if(!ArrayBuffer.isView(value))scrub(value[k],seen);}};
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const run=(label,module)=>{
 seedRandom();const state=new CityStateGraph().apply(structuredClone(packet));bindCityState(state.city);const city=state.city;
 city.createEntity=data=>{const e={id:state.nextId++,destroyed:false,...data};state.entities.push(e);return e;};city.update=Measured.prototype.update;city.stepMinute=Measured.prototype.stepMinute;city.fastForward=false;city.fastForward2=false;city.profileDiagnostics=false;city.staggerInitialTaskDecisions();
 let dirtCpuMs=0,dirtWallMs=0;globalThis.__dirtProbe=(...args)=>{const cpu=process.threadCpuUsage(),at=performance.now();module.updateEnvironmentalDirt(...args);const used=process.threadCpuUsage(cpu);dirtCpuMs+=(used.user+used.system)/1000;dirtWallMs+=performance.now()-at;};
 const minutes=Number(process.argv[3]||120),steps=minutes*15,startMinute=city.minute,cpu=process.threadCpuUsage(),at=performance.now();
 for(let i=0;i<steps;i++)city.update(1/60);
 const used=process.threadCpuUsage(cpu),wallMs=performance.now()-at;
 const dirt=subject=>Object.fromEntries(Object.entries(subject).filter(([k])=>/^(dirt|cleanliness|frontageCleanliness|needs|wardrobe)/.test(k)));
 const dirtHash=digest({citizens:city.citizens.map(dirt),animals:[...city.fauna.animals.values()].map(dirt),vehicles:[...city.vehicles.units.values()].map(dirt),stains:[...city.sanitation.stains.values()]});
 scrub(state);const hash=digest(new CityStateGraph().encode(state));
 return {label,steps,startMinute,endMinute:city.minute,cpuMs:(used.user+used.system)/1000,wallMs,dirtCpuMs,dirtWallMs,dirtHash,stateHash:hash};
};
const rows=[];for(const [label,module]of [['before',baseline],['after',candidate],['after',candidate],['before',baseline]]){rows.push(run(label,module));console.log(JSON.stringify(rows.at(-1)));}
if(new Set(rows.map(r=>r.dirtHash)).size!==1||new Set(rows.map(r=>r.stateHash)).size!==1)throw Error('State mismatch');
const result={node:process.version,input:process.argv[2]||'fresh',baseline:'cdd1e33',rows,scope:'Same restored state, seeded Math.random, same simulation update/stepMinute, only environmental dirt implementation differs. Profile fields nulled before full state hashing. Thread CPU includes timers; fresh and developed loads are 1x simulation without browser/transport.'};
writeFileSync(process.argv[4]||new URL('./environment-comparison.json',import.meta.url),JSON.stringify(result,null,2)+'\n');
