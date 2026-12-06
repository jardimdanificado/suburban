// Runs actual worker handlers, graph cloning and mirror apply while a city is
// paused. Commands follow the world's two-second polling cadence. Initialization
// and the final export are excluded; this does not measure gameplay FPS.
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {performance as clock} from 'node:perf_hooks';
import {createHash} from 'node:crypto';

const root=resolve(process.argv[2]||fileURLToPath(new URL('../',import.meta.url)));
const population=Number(process.env.SUBURBAN_BENCH_POPULATION)||1024;
const rounds=Number(process.env.SUBURBAN_BENCH_ROUNDS)||8;
const load=name=>import(new URL(name,pathToFileURL(`${resolve(root,'js')}/`)).href);
let now=0,random=1337;
Math.random=()=>((random=(Math.imul(random,1664525)+1013904223)>>>0)/4294967296);
Object.defineProperty(globalThis,'performance',{value:{now:()=>now}});
globalThis.setInterval=()=>1;globalThis.setTimeout=()=>1;globalThis.self=globalThis;
const {CitySimulation}=await load('city_simulation.js'),{World}=await load('world.js');
const {CityStateGraph,bindCityState}=await load('city_state.js');
const {CityStateGraph:WorkerGraph}=await load('city_state.js?v=econ-fix-7');
let nextId=1;
const entities=[],city=new CitySimulation({world:new World(1,1337,128),population,seed:1337,startFoundingWorks:false,createEntity:data=>{
  const entity={id:nextId++,destroyed:false,...data};entities.push(entity);return entity;
}});
city.initialize();
const building=city.buildings.find(b=>b.type==='townhall');
city.worldPort.reservations={
  waiting:{buildingId:building.id,good:'pao',quantity:1,status:'loading',localShipmentId:'pending'},
  finished:{buildingId:building.id,good:'pao',quantity:1,status:'delivered'},
};
city.logistics.shipments.push({id:'pending',status:'in-transit'});
const mirror=new CityStateGraph(),packet=mirror.encode({city,entities,nextId}),messages=[],responses=[];
let measuring=false,encodeMs=0,cloneMs=0,applyMs=0,encodes=0,states=0,changedNodes=0;
const encode=WorkerGraph.prototype.encode;
WorkerGraph.prototype.encode=function(...args){
  const at=clock.now(),result=encode.apply(this,args);
  if(measuring){encodeMs+=clock.now()-at;encodes++;}
  return result;
};
globalThis.postMessage=(message,transfer=[])=>{
  let at=clock.now();const copied=structuredClone(message,{transfer});
  if(measuring)cloneMs+=clock.now()-at;
  messages.push(copied);
  if(copied.type==='state'){
    at=clock.now();mirror.apply(copied.packet);
    if(measuring){applyMs+=clock.now()-at;states++;changedNodes+=copied.packet.nodes.length;}
  }
};
await load('city_sim_worker.js');
const send=data=>self.onmessage({data});
function flush(){
  while(messages.length){
    const message=messages.shift();
    if(message.type==='failure')throw Error(message.message);
    if(message.type==='state')send({type:'ack'});
    if(message.type==='result')responses.push({ok:message.ok,value:message.value,message:message.message});
  }
}
send({type:'control',paused:true,speed:1,observed:true});
send({type:'init',packet,stateFeatures:{fieldTailPatches:true,motionAck:true}});flush();
const commands=[
  ['worldExportReservationInfo',['waiting']],['worldExportReservationInfo',['absent']],
  ['departWorldExport',['waiting']],['completeWorldExport',['finished']],
];
// Warm the command paths without charging initialization or their first use.
for(const [path,args] of commands){send({type:'command',id:0,path,args});flush();}
responses.length=0;
const start=clock.now(),cpuStart=process.threadCpuUsage();measuring=true;
for(let i=0;i<rounds;i++)for(const [path,args] of commands){
  now+=2000;send({type:'command',id:i+1,path,args});flush();
}
measuring=false;
const cpu=process.threadCpuUsage(cpuStart),ms=clock.now()-start;
send({type:'export-state',id:1});
const exported=messages.find(message=>message.type==='export-state');
if(!exported)throw Error('Missing final export');
const state=new CityStateGraph().apply(exported.packet);bindCityState(state.city);
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
console.log(JSON.stringify({root,population,rounds,commands:rounds*commands.length,ms,threadCpuMs:(cpu.user+cpu.system)/1000,
  encodes,states,changedNodes,encodeMs,cloneMs,applyMs,responseHash:hash(responses),stateHash:hash(exported.packet),
  endMinute:state.city.minute,waitingStatus:state.city.worldPort.reservations.waiting.status}));
