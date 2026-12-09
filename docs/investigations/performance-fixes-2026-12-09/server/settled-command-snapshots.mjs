// Real paused worker, real encoder, transferable clone and mirror application.
// Acknowledgments are immediate. This isolates redundant command cost, not a
// real-network rate or the number of coalesced snapshots during browser load.
import assert from 'node:assert/strict';
import {writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {performance as clock} from 'node:perf_hooks';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const root=new URL('../../../../',import.meta.url);
const load=name=>import(new URL(`js/${name}`,root).href);
const population=Number(process.env.SUBURBAN_BENCH_POPULATION)||1024;
const rounds=8;
let now=0,random=1337;
Math.random=()=>((random=(Math.imul(random,1664525)+1013904223)>>>0)/4294967296);
Object.defineProperty(globalThis,'performance',{value:{now:()=>now}});
globalThis.setInterval=()=>1;globalThis.setTimeout=()=>1;globalThis.self=globalThis;
const {CitySimulation}=await load('city_simulation.js'),{World}=await load('world.js');
const {CityStateGraph}=await load('city_state.js');
const baseline='cdd1e33d81edb60630a8b7451a186f24a9792c59',variant=process.env.SUBURBAN_WORKER_REVISION==='baseline'?'before':'after';
const workerSource=variant==='before'?(await promisify(execFile)('git',['show',`${baseline}:js/city_sim_worker.js`],{cwd:root,encoding:'utf8'})).stdout:readFileSync(new URL('js/city_sim_worker.js',root),'utf8');
const graphPath=workerSource.match(/from '\.\/(city_state\.js[^']*)'/)[1];
const {CityStateGraph:WorkerGraph}=await load(graphPath);
let nextId=1;
const entities=[],city=new CitySimulation({world:new World(1,1337,128),population,seed:1337,startFoundingWorks:false,createEntity:data=>{
  const entity={id:nextId++,destroyed:false,...data};entities.push(entity);return entity;
}});
city.initialize();
const building=city.buildings.find(b=>b.type==='townhall');
city.worldPort.reservations.finished={buildingId:building.id,good:'pao',quantity:1,status:'delivered'};
city.worldPort.receipts.finished={transferId:'finished',good:'pao',quantity:1,status:'delivered',buildingId:building.id};
city.worldPort.importReservations.finished={transferId:'finished',good:'pao',quantity:1,status:'delivered',buildingId:building.id,demandReleased:true};
city.worldPort.payments.finished={transferId:'finished',payerAccountId:'buyer',amount:2,status:'settled',sellerAccountId:building.accountId,goodsAmount:1,freightAmount:1};
const mirror=new CityStateGraph(),packet=mirror.encode({city,entities,nextId}),messages=[],responses=[];
let measuring=false,encodes=0,states=0,changedNodes=0,encodeMs=0,applyMs=0,cloneMs=0;
const encode=WorkerGraph.prototype.encode;
WorkerGraph.prototype.encode=function(...args){const start=clock.now(),result=encode.apply(this,args);if(measuring){encodes++;encodeMs+=clock.now()-start;}return result;};
globalThis.postMessage=(message,transfer=[])=>{
  let start=clock.now();const copied=structuredClone(message,{transfer});if(measuring)cloneMs+=clock.now()-start;
  messages.push(copied);
  if(copied.type==='state'){start=clock.now();mirror.apply(copied.packet);if(measuring){states++;changedNodes+=copied.packet.nodes.length;applyMs+=clock.now()-start;}}
};
const resolvedSource=workerSource.replace(/from '(\.\/[^']+)'/g,(_,relative)=>`from '${new URL(relative,new URL('js/city_sim_worker.js',root)).href}'`);
await import(`data:text/javascript;base64,${Buffer.from(resolvedSource).toString('base64')}`);
const send=data=>self.onmessage({data});
function flush(){while(messages.length){const message=messages.shift();if(message.type==='failure')throw Error(message.message);if(message.type==='state')send({type:'ack'});if(message.type==='result')responses.push({ok:message.ok,value:message.value});}}
function exportHash(){send({type:'export-state',id:1});const result=messages.find(m=>m.type==='export-state');assert(result);messages.length=0;return createHash('sha256').update(JSON.stringify(result.packet)).digest('hex');}
send({type:'control',paused:true,speed:1,observed:true});send({type:'init',packet,stateFeatures:{fieldTailPatches:true,motionAck:true}});flush();
const commands=[['receiveWorldImport',['finished','pao',1]],['deliverWorldImport',['finished',building.id]],['receiveWorldPayment',['finished','buyer',2]],['settleWorldPayment',['finished',building.accountId,1,1,null]],['completeWorldExport',['finished']],['finalizeWorldPayment',['finished']]];
for(const [path,args]of commands){send({type:'command',id:0,path,args});flush();}
assert(responses.every(r=>r.ok&&r.value===true));responses.length=0;
const beforeHash=exportHash(),cpu=process.threadCpuUsage(),start=clock.now();measuring=true;
for(let round=0;round<rounds;round++){now+=2000;for(const [path,args]of commands){send({type:'command',id:round+1,path,args});flush();}}
measuring=false;
const wallMs=clock.now()-start,used=process.threadCpuUsage(cpu),afterHash=exportHash();
assert(responses.every(r=>r.ok&&r.value===true));assert.equal(beforeHash,afterHash);assert.equal(encodes,variant==='before'?40:0);assert.equal(states,variant==='before'?40:0);assert.equal(changedNodes,0);
const result={node:process.version,baseline,variant,population,rounds,commands:rounds*commands.length,wallMs,threadCpuMs:(used.user+used.system)/1000,encodes,states,changedNodes,encodeMs,applyMs,cloneMs,beforeHash,afterHash,limits:'synthetic settled reservations, paused city, immediate ACK; no simulation, network, render, or FPS; CPU includes clone/apply; only worker handler differs between variants'};
const json=JSON.stringify(result,null,2)+'\n';if(process.argv[2])writeFileSync(process.argv[2],json);else process.stdout.write(json);
