// Compare production handlers with the investigated revision in the same
// process. Synthetic directory/RPC boundaries; no network, GPU or FPS claim.
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {WorldNetCoordinator} from '../../../../js/world_net.js';
import {WorldServer} from '../../../../server/world_server.mjs';

const baseline='cdd1e33d81edb60630a8b7451a186f24a9792c59';
const root=new URL('../../../../',import.meta.url);
async function previous(path){
  let {stdout:source}=await promisify(execFile)('git',['show',`${baseline}:${path}`],{cwd:root,encoding:'utf8'});
  source=source.replace(/from '(\.\/[^']+)'/g,(_,relative)=>`from '${new URL(relative,new URL(path,root)).href}'`);
  return import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
}
const {WorldNetCoordinator:PreviousCoordinator}=await previous('js/world_net.js');
const {WorldServer:PreviousServer}=await previous('server/world_server.mjs');
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
let random=1337;
const rand=n=>((random=(Math.imul(random,1664525)+1013904223)>>>0)%n);
function verifyWelcomeParity(rounds){
  const fields=['cities','routes','ports','vessels','transfers','rawTransfers','contracts','policies'];
  const snapshot=c=>JSON.stringify(Object.fromEntries(fields.map(key=>[key,[...c[key]]])));
  for(let round=0;round<rounds;round++){
    const coordinators=[PreviousCoordinator,WorldNetCoordinator].map(Coordinator=>new Coordinator({cityId:'own',cityGetter:()=>null}));
    const initial=Array.from({length:8},(_,i)=>({id:i?'old'+i:'own',online:rand(2)===1,metadata:{name:`Initial ${i}`},port:{x:i,y:i}}));
    const makeTransfer=(i,status)=>({id:`transfer${i}`,status,originCityId:initial[rand(initial.length)].id,destinationCityId:`new${rand(4)}`});
    const transfers=Array.from({length:rand(8)},(_,i)=>makeTransfer(i,['scheduled','in-transit','delivered','cancelled'][rand(4)]));
    const welcome={cities:Array.from({length:rand(14)},(_,i)=>({cityId:['own',...initial.map(c=>c.id),...Array.from({length:4},(_,n)=>`new${n}`)][rand(13)],name:`Welcome ${i}`,port:{x:i,y:round}})),transfers,contracts:[{id:'contract'}],policies:[{id:'policy'}],...(rand(2)?{self:{summary:{population:100}}}:{})};
    for(const c of coordinators){for(const city of initial)c.cities.set(city.id,structuredClone(city));c.recompute();c.adoptWelcome(welcome);}
    assert.equal(snapshot(coordinators[0]),snapshot(coordinators[1]),`welcome parity round ${round}`);
  }
  return rounds;
}

function welcome(Coordinator,count,variant){
  const cities=Array.from({length:count-1},(_,i)=>({cityId:`c${i}`,name:`City ${i}`,minute:100,port:{x:i,y:i},summary:{population:1024},goods:{}}));
  const coordinator=new Coordinator({cityId:'own',cityGetter:()=>null});
  coordinator.cities.set('own',{id:'own',online:true,port:{x:0,y:0},metadata:{name:'Own'}});
  const recompute=coordinator.recompute.bind(coordinator);
  let recomputeCalls=0,allocatedRouteRecords=0;
  coordinator.recompute=()=>{recomputeCalls++;recompute();allocatedRouteRecords+=coordinator.routes.size;};
  const cpu=process.threadCpuUsage(),start=performance.now();
  coordinator.adoptWelcome({cities});
  const wallMs=performance.now()-start,used=process.threadCpuUsage(cpu);
  assert.equal(coordinator.routes.size,count*(count-1));
  assert.equal(coordinator.vessels.size,count*(count-1));
  const stateHash=hash(Object.fromEntries(['cities','routes','ports','vessels'].map(key=>[key,[...coordinator[key]]])));
  return {count,variant,wallMs,threadCpuMs:(used.user+used.system)/1000,recomputeCalls,allocatedRouteRecords,stateHash};
}

async function delivery(Server,variant){
  const world=new Server();
  for(const cityId of ['seller','buyer'])world.cities.set(cityId,{cityId,online:true,minute:1000});
  const shipments=Array.from({length:8},(_,i)=>({id:`shipment-${i}`,manifest:{good:'pao',quantity:1,amount:2,goodsAmount:1,freightAmount:1,payerAccountId:'buyer',sellerAccountId:'seller',destinationBuildingId:1,delivered:i<7}}));
  const transfer={id:'partial',kind:'goods',status:'in-transit',originCityId:'seller',destinationCityId:'buyer',arrivalMinute:900,payload:{shipments}};
  world.transfers.set(transfer.id,transfer);
  const calls=[];
  world.request=async(cityId,method,args)=>{calls.push({cityId,method,shipment:args[0]});return {ok:!(method==='deliverWorldImport'&&args[0]==='shipment-7')};};
  const rpcPerPoll=[];
  for(let i=0;i<8;i++){const before=calls.length;await world._deliverDueTransfers();rpcPerPoll.push(calls.length-before);}
  assert.equal(transfer.status,'in-transit');assert.equal(transfer.payload.deliveredShipments,7);
  const completedRpc=calls.filter(call=>call.shipment!=='shipment-7').length;
  assert.deepEqual(rpcPerPoll,variant==='before'?Array(8).fill(44):[44,...Array(7).fill(2)]);
  return {variant,completedShipments:7,pendingShipments:1,polls:8,rpcPerPoll,totalRpc:calls.length,completedRpc,completedRpcAfterFirstPoll:completedRpc-42};
}

const parityScenarios=verifyWelcomeParity(256);
welcome(PreviousCoordinator,16,'warmup');welcome(WorldNetCoordinator,16,'warmup');
const welcomeRuns=[];
for(const count of [32,64,128,256]){
  const block=[[PreviousCoordinator,'before'],[WorldNetCoordinator,'after'],[WorldNetCoordinator,'after'],[PreviousCoordinator,'before']].map(([Coordinator,variant])=>welcome(Coordinator,count,variant));
  assert.equal(new Set(block.map(row=>row.stateHash)).size,1,'complete contents and Map insertion order must match');
  welcomeRuns.push(...block);
}
const deliveryRuns=[await delivery(PreviousServer,'before'),await delivery(WorldServer,'after')];
const result={node:process.version,baseline,parityScenarios,limits:'synthetic online directory and RPC responses; CPU excludes network/render/GPU; complete welcome hashes include vessel Map insertion order',welcomeRuns,deliveryRuns};
const json=JSON.stringify(result,null,2)+'\n';
if(process.argv[2])writeFileSync(process.argv[2],json);else process.stdout.write(json);
