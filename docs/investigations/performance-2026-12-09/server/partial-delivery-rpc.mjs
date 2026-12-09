// Real delivery loop, with deterministic RPC responses at the network boundary.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {WorldServer} from '../../../../server/world_server.mjs';

const world=new WorldServer();
for(const cityId of ['seller','buyer'])world.cities.set(cityId,{cityId,online:true,minute:1000});
const shipments=Array.from({length:8},(_,i)=>({id:`shipment-${i}`,manifest:{good:'pao',quantity:1,amount:2,goodsAmount:1,freightAmount:1,payerAccountId:'buyer',sellerAccountId:'seller',destinationBuildingId:1,delivered:i<7}}));
const transfer={id:'partial',kind:'goods',status:'in-transit',originCityId:'seller',destinationCityId:'buyer',arrivalMinute:900,payload:{shipments}};
world.transfers.set(transfer.id,transfer);
const calls=[];
world.request=async(cityId,method,args)=>{calls.push({cityId,method,shipment:args[0]});return {ok:!(method==='deliverWorldImport'&&args[0]==='shipment-7')};};
const polls=[];
for(let i=0;i<8;i++){
  const before=calls.length;
  await world._deliverDueTransfers();
  polls.push(calls.length-before);
}
const redundant=calls.filter(call=>call.shipment!=='shipment-7');
assert.deepEqual(polls,Array(8).fill(44));
assert.equal(redundant.length,336);
assert.equal(world.transfers.get('partial').status,'in-transit');
assert.equal(transfer.payload.deliveredShipments,7);
const result={node:process.version,kind:'real server delivery loop; synthetic responses; no elapsed-time claim',completedShipments:7,pendingShipments:1,polls:8,rpcPerPoll:polls,totalRpc:calls.length,repeatedCompletedRpc:redundant.length,methods:Object.fromEntries([...new Set(redundant.map(c=>c.method))].map(method=>[method,redundant.filter(c=>c.method===method).length])),finalStatus:transfer.status};
const json=JSON.stringify(result,null,2)+'\n';
if(process.argv[2])writeFileSync(process.argv[2],json);else process.stdout.write(json);
