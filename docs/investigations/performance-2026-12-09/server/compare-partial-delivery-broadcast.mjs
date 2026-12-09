// Real server retries and real client vessel sync, with a synthetic 256-city directory.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {WorldNetCoordinator} from '../../../../js/world_net.js';
import {WorldServer as After} from '../../../../server/world_server.mjs';

const baselineCommit='11c5666431b82a2d5efb8862dd22b065dd05933b';
const baselinePath=process.argv[2];
if(!baselinePath)throw Error('Usage: node compare-partial-delivery-broadcast.mjs BASELINE_SERVER [OUTPUT_JSON]');
const {WorldServer:Before}=await import(pathToFileURL(resolve(baselinePath)).href);
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');

function setup(WorldServer,count=256){
  const world=new WorldServer();
  for(let i=0;i<count;i++)world.cities.set(`city-${i}`,{cityId:`city-${i}`,online:true,minute:1000});
  const coordinator=new WorldNetCoordinator({cityId:'city-0',cityGetter:()=>null});
  coordinator.cities=new Map([...world.cities].map(([id,city])=>[id,{id,online:true,port:null,summary:null,goods:{},minute:city.minute}]));
  coordinator.recompute();
  let syncs=0,publications=0;
  const sync=coordinator.syncVessels.bind(coordinator),publish=world._publishTransfer.bind(world);
  coordinator.syncVessels=()=>{syncs++;return sync();};
  world.on('transfer',transfer=>coordinator.transferUpdate(transfer));
  world._publishTransfer=transfer=>{publications++;return publish(transfer);};
  const shipments=Array.from({length:8},(_,i)=>({id:`s${i}`,manifest:{good:'pao',quantity:1,amount:2,goodsAmount:1,freightAmount:1,payerAccountId:'buyer',sellerAccountId:'seller',delivered:i<7,deliveryConfirmed:i<7}}));
  const transfer={id:'partial',kind:'goods',status:'in-transit',originCityId:'city-0',destinationCityId:'city-1',arrivalMinute:900,payload:{shipments}};
  world.transfers.set(transfer.id,transfer);
  let rpc=0;
  world.request=async(_city,method,args)=>{rpc++;return {ok:!(method==='deliverWorldImport'&&args[0]==='s7')};};
  return {world,coordinator,transfer,getCounts:()=>({syncs,publications,rpc})};
}

async function run(label,WorldServer){
  const fixture=setup(WorldServer),{world,coordinator,transfer,getCounts}=fixture;
  global.gc?.();
  const cpu=process.threadCpuUsage(),started=performance.now();
  for(let i=0;i<8;i++)await world._deliverDueTransfers();
  const wallMs=performance.now()-started,used=process.threadCpuUsage(cpu),counts=getCounts();
  const stateHash=digest({transfer,vessels:[...coordinator.vessels],rawTransfers:[...coordinator.rawTransfers]});
  return {label,routes:coordinator.routes.size,...counts,createdVesselRecords:counts.syncs*coordinator.routes.size,wallMs,threadCpuMs:(used.user+used.system)/1000,stateHash};
}

await run('warm-before',Before);await run('warm-after',After);
const rows=[];
for(const [label,WorldServer] of [['before-1',Before],['after-1',After],['after-2',After],['before-2',Before]]){
  rows.push(await run(label,WorldServer));
  console.log(JSON.stringify(rows.at(-1)));
}
assert(rows.every(row=>row.stateHash===rows[0].stateHash),'server/client final state must match');
assert(rows.filter(row=>row.label.startsWith('before')).every(row=>row.publications===8&&row.syncs===8));
assert(rows.filter(row=>row.label.startsWith('after')).every(row=>row.publications===1&&row.syncs===1));
assert(rows.every(row=>row.rpc===16));
const mean=label=>rows.filter(row=>row.label.startsWith(label)).reduce((sum,row)=>sum+row.threadCpuMs,0)/2;
const baselineMs=mean('before'),candidateMs=mean('after');
const result={node:process.version,baselineCommit,order:'ABBA',cityCount:256,completedShipments:7,pendingShipments:1,retries:8,baselineMeanThreadCpuMs:baselineMs,candidateMeanThreadCpuMs:candidateMs,reductionPercent:(baselineMs-candidateMs)/baselineMs*100,rows,scope:'Real WorldServer delivery loop and WorldNetCoordinator.transferUpdate/syncVessels; synthetic online 256-city route directory; RPC responses immediate with one shipment permanently waiting; setup and final state hashing outside timers; CPU excludes network, simulation, render and GPU.'};
const output=process.argv[3]||'/tmp/partial-delivery-broadcast-results.json';
writeFileSync(output,JSON.stringify(result,null,2)+'\n');
