// Same legacy checkpoint, independent encoders, alternating timed transactions.
// Includes periodic dictionary reconciliation and checks every resulting mirror.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const baseline=resolve(process.argv[2]||process.cwd()),checkout=process.cwd(),output=process.argv[3];
const load=(directory,name)=>import(pathToFileURL(resolve(directory,'js',name)).href);
const [{CityResourceCatalog:InitialCatalog},{CityStateGraph:InitialGraph}]=await Promise.all([load(baseline,'city_resource_catalog.js'),load(baseline,'city_state.js')]);
const cycles=Number(process.env.SUBURBAN_BENCH_LOT_CYCLES)||10000,rounds=32;
const holder={id:1,accountId:'business:1',inventory:{sabao:0},incoming:{}};
const city={minute:600,world:{map:new Uint8Array(1),revision:0},worldPort:{cityId:'archive-benchmark'},citizens:[],buildings:[holder],events:[],ledger:[],currency:{price:n=>n},economy:{goods:{sabao:{label:'Sabão',price:300}},initialStock:{},produced:{},consumed:{},lost:{},recordGoods(){}}};
city.resources=new InitialCatalog(city);const good=city.resources.material('plant','mango','leaf');
for(let i=0;i<cycles;i++){
 holder.inventory[good]=1;city.resources.addLot(holder,good,1,{sourceId:i,sourceKind:'plant'});
 city.resources.recordProduction(holder,{[good]:1},{sabao:1},{id:7});
 holder.inventory[good]=0;holder.inventory.sabao=1;city.resources.consume(holder,'sabao',1);
}
const initial=new InitialGraph().encode({city});
const variants=[];
for(const [name,directory]of [['before',baseline],['after',checkout]]){
 const {CityStateGraph}=await load(directory,'city_state.js'),graph=new CityStateGraph(),mirror=new CityStateGraph();
 const state=graph.apply(structuredClone(initial));mirror.apply(structuredClone(initial));
 state.city.resources.sealProvenance?.();
 variants.push({name,graph,mirror,state,Type:CityStateGraph,samples:[]});
}
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const observe=state=>({minute:state.city.minute,lots:state.city.resources.lots,holdings:state.city.buildings[0].resourceLots,inventory:state.city.buildings[0].inventory});
const options={fieldTailPatches:true,reconcileEvery:8};
for(let round=0;round<rounds+4;round++)for(const v of round%2?[...variants].reverse():variants){
 v.state.city.minute++;
 const cpuStart=process.threadCpuUsage(),at=performance.now(),packet=v.graph.encode(v.state,{...options,stateRevision:round});
 const ms=performance.now()-at,cpu=process.threadCpuUsage(cpuStart);
 v.mirror.apply(structuredClone(packet));
 assert.deepEqual(observe(v.mirror.objects.get(packet.rootId)),observe(v.state));
 if(round>=4)v.samples.push({ms,cpuMs:(cpu.user+cpu.system)/1000,visited:v.graph.lastEncodeVisited,nodes:packet.nodes.length,removed:packet.removed.length,reconciliation:v.graph.sendSequence%8===0});
}
for(const v of variants){
 const resources=v.state.city.resources,b=v.state.city.buildings[0];b.inventory.sabao=1;
 const lot=resources.addLot(b,'sabao',1,{parents:[{lotId:Object.keys(resources.lots)[0],quantity:1}]});
 const packet=v.graph.encode(v.state,{...options,stateRevision:rounds+5});
 v.mirror.apply(structuredClone(packet));assert.equal(v.mirror.objects.get(packet.rootId).city.resources.lots[lot.id].parents[0].lotId,lot.parents[0].lotId);
 const checkpoint=new v.Type().encode(v.state),saved=new v.Type().apply(structuredClone(checkpoint));assert.deepEqual(observe(saved),observe(v.state));
 v.checksum=hash(observe(saved));
}
assert.equal(variants[0].checksum,variants[1].checksum);
const results=variants.map(v=>({name:v.name,checksum:v.checksum,objects:v.graph.objects.size,meanMs:v.samples.reduce((n,s)=>n+s.ms,0)/rounds,meanCpuMs:v.samples.reduce((n,s)=>n+s.cpuMs,0)/rounds,meanVisited:v.samples.reduce((n,s)=>n+s.visited,0)/rounds,maxMs:Math.max(...v.samples.map(s=>s.ms)),samples:v.samples}));
const result={node:process.version,baseline,checkout,cycles,lots:cycles*2,rounds,reconcileEvery:8,scope:'Synthetic production/consumption history, real restored graph, changing transaction and minute each sample. Full dictionary audits included every eight packets. Every mirror, append ancestry and fresh checkpoint checked; no WebGL or FPS.',results};
if(output)writeFileSync(output,JSON.stringify(result,null,2));console.log(JSON.stringify(result));
