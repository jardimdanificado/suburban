import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';
import {once} from 'node:events';
import {World} from '../js/world.js';
import {CitySimulation} from '../js/city_simulation.js';
import {CityStateGraph,bindCityState} from '../js/city_state.js';
import {CitySimulationBridge} from '../js/city_sim_bridge.js';
import {advertisementSurfaces} from '../js/city_advertising_surfaces.js';

async function fixture(t,configure=null){
  let nextId=1;
  const entities=[],city=new CitySimulation({world:new World(1,1337,128),population:24,startFoundingWorks:false,createEntity:data=>{const entity={id:nextId++,destroyed:false,...data};entities.push(entity);return entity;}});
  city.initialize();
  const building=city.buildings.find(b=>b.type==='townhall'),port=city.worldPort;
  port.inventory.pao=2;
  port.reservations={
    waiting:{buildingId:building.id,good:'pao',quantity:1,status:'loading',localShipmentId:'pending'},
    partial:{buildingId:building.id,good:'pao',quantity:3,status:'loading',localShipmentId:'arrived'},
    ready:{buildingId:building.id,good:'pao',quantity:1,status:'reserved'},
    finished:{buildingId:building.id,good:'pao',quantity:1,status:'delivered'},
  };
  city.logistics.shipments.push({id:'pending',status:'in-transit'},{id:'arrived',status:'delivered'});
  configure?.(city);
  const packet=new CityStateGraph().encode({city,entities,nextId});
  const worker=new Worker(new URL('./helpers/ff_worker.mjs',import.meta.url));
  t.after(()=>worker.terminate());
  const messages=[],waiters=new Map(),mirror=new CityStateGraph();let sequence=0,acknowledge=true,mirrorState;
  mirrorState=mirror.apply(structuredClone(packet));
  worker.on('message',message=>{
    messages.push(message);
    if(message.type==='state'){
      mirrorState=mirror.apply(message.packet);
      if(acknowledge)worker.postMessage({type:'ack'});
    }
    if(message.type==='export-state'){
      const resolve=waiters.get(message.id);waiters.delete(message.id);resolve(message);
    }
  });
  await once(worker,'message');
  worker.postMessage({type:'control',paused:true,speed:1,observed:true});
  worker.postMessage({type:'init',packet});
  async function fence(){
    const id=++sequence;
    const reply=new Promise(resolve=>waiters.set(id,resolve));
    worker.postMessage({type:'export-state',id});
    const message=await reply,state=new CityStateGraph().apply(message.packet);bindCityState(state.city);
    assert.equal(messages.some(m=>m.type==='failure'),false);
    return state;
  }
  await fence();
  return {worker,messages,mirror,building,fence,get state(){return mirrorState;},setAcknowledge(value){acknowledge=value;},async command(path,args){
    const start=messages.length,id=++sequence;
    worker.postMessage({type:'command',id,path,args});
    const state=await fence(),batch=messages.slice(start),result=batch.find(m=>m.type==='result'&&m.id===id);
    assert.ok(result,'command must answer before the export fence');
    return {state,result,states:batch.filter(m=>m.type==='state'),batch};
  }};
}

test('worker queries and export waits do not walk or transfer the city graph',{timeout:20000},async t=>{
  const f=await fixture(t);
  for(const [path,args,ok] of [
    ['worldExportReservationInfo',['waiting'],true],
    ['worldExportReservationInfo',['absent'],false],
    ['departWorldExport',['waiting'],false],
    ['departWorldExport',['absent'],false],
    ['departWorldExport',['finished'],true],
    ['completeWorldExport',['finished'],true],
    ['completeWorldExport',['waiting'],false],
    ['completeWorldExport',['absent'],false],
  ]){
    const r=await f.command(path,args);
    assert.equal(r.result.ok,ok,`${path}/${args[0]} result`);
    assert.equal(r.states.length,0,`${path}/${args[0]} must not force a redundant graph`);
  }
});

test('settled goods commands return results without redundant state snapshots, including mismatched retries',{timeout:20000},async t=>{
  const f=await fixture(t,city=>{
    const port=city.worldPort,building=city.buildings.find(b=>b.type==='townhall');
    port.receipts.finished={transferId:'finished',good:'pao',quantity:1,status:'delivered',buildingId:building.id};
    port.importReservations.finished={transferId:'finished',good:'pao',quantity:1,status:'delivered',buildingId:building.id,demandReleased:true};
    port.payments.finished={transferId:'finished',payerAccountId:'buyer',amount:2,status:'settled',sellerAccountId:building.accountId,goodsAmount:1,freightAmount:1};
  });
  const building=f.building;
  for(const [path,args,ok] of [
    ['receiveWorldImport',['finished','pao',1],true],
    ['receiveWorldImport',['finished','pao',2],false],
    ['deliverWorldImport',['finished',building.id],true],
    ['deliverWorldImport',['finished',-1],false],
    ['receiveWorldPayment',['finished','buyer',2],true],
    ['receiveWorldPayment',['finished','buyer',3],false],
    ['settleWorldPayment',['finished',building.accountId,1,1,null],true],
    ['settleWorldPayment',['finished','absent',1,1,null],false],
    ['finalizeWorldPayment',['finished'],true],
  ]){
    const r=await f.command(path,args);
    assert.equal(r.result.ok,ok,`${path} result`);assert.equal(r.states.length,0,`${path} must not force an unchanged graph`);
    assert.equal(r.state.city.worldPort.receipts.finished.status,'delivered');
    assert.equal(r.state.city.worldPort.payments.finished.status,'settled');
  }
});

test('goods commands still synchronize new receipts, failed local-delivery mutations, and payment finalization',{timeout:20000},async t=>{
  const f=await fixture(t,city=>{
    city.worldPort.importReservations.new={transferId:'new',buildingId:city.buildings.find(b=>b.type==='townhall').id,good:'pao',quantity:1,status:'reserved',demandReleased:false};
    city.worldPort.payments.unfinished={transferId:'unfinished',payerAccountId:'buyer',amount:2,status:'reserved'};
  });
  const receipt=await f.command('receiveWorldImport',['new','pao',1]);
  assert.equal(receipt.result.ok,true);assert.equal(receipt.states.length,1);assert.equal(receipt.state.city.worldPort.receipts.new.status,'received');
  const local=await f.command('deliverWorldImport',['new',f.building.id]);
  assert.equal(local.result.ok,false);assert.equal(local.states.length,1,'a queued local shipment changes state before returning false');
  assert.equal(local.state.city.worldPort.receipts.new.status,'local-delivery');
  const payment=await f.command('receiveWorldPayment',['new','buyer',2]);
  assert.equal(payment.result.ok,true);assert.equal(payment.states.length,1);assert.equal(payment.state.city.worldPort.payments.new.status,'reserved');
  const finalized=await f.command('finalizeWorldPayment',['unfinished']);
  assert.equal(finalized.result.ok,true);assert.equal(finalized.states.length,1);assert.equal(finalized.state.city.worldPort.payments.unfinished.status,'settled');
});

test('worker advertising contracts reserve money in authoritative state and synchronize the installation',{timeout:20000},async t=>{
  let companyId,supportKey,areaBuildingId,before;
  const f=await fixture(t,city=>{
    const company=city.economy.businesses.find(b=>b.active&&!b.entity.destroyed&&b.units?.length),seller=city.citizens.find(c=>city.society.isAdult(c));
    assert(company);assert(seller);companyId=company.id;company.ownerId=seller.id;company.municipal=false;
    city.transfer('treasury',company.accountId,100000,'Reserva de teste para publicidade');
    const region=city.buildings.map(area=>({area,support:advertisementSurfaces(city,company,{surface:'wall',areaBuildingId:area.id}).find(s=>Math.hypot(s.approach.x-company.door.x,s.approach.y-company.door.y)>18)})).find(region=>region.support);
    assert(region,'advertiser needs a real available wall beyond its neighborhood');areaBuildingId=region.area.id;supportKey=region.support.key;before=company.balance;
  });
  const r=await f.command('gigs.createAdvertisementOrder',[companyId,{surface:'wall',areaBuildingId,supportKey,format:'poster',text:'Oferta por R$ 12,90.'}]);
  assert.equal(r.result.ok,true,r.result.message);assert.equal(r.states.length,1);
  const job=r.state.city.gigs.jobs.find(j=>j.advertisement?.companyId===companyId);assert(job);
  assert(r.result.message.includes(`#${job.id}`));assert.equal(job.status,'open');assert.equal(job.artwork.message,'Oferta por R$ 12,90.');
  assert.equal(job.advertisement.areaBuildingId,areaBuildingId);
  assert.equal(r.state.city.building(companyId).balance,before-job.fee);assert.equal(r.state.city.accounts.get(job.accountId).balance,job.fee);
  assert(f.state.city.gigs.jobs.some(j=>j.id===job.id));
  const rejected=await f.command('gigs.createAdvertisementOrder',[companyId,{surface:'wall',areaBuildingId,supportKey,format:'poster',text:'Repetido'}]);
  assert.equal(rejected.result.ok,false);assert(rejected.result.message.includes('Não foi possível contratar'));
  assert.equal(rejected.state.city.gigs.jobs.filter(j=>j.advertisement?.companyId===companyId).length,1);
});

test('advertising bridge dispatches to its worker without mutating the read mirror and reports the real result',()=>{
  const originalWorker=globalThis.Worker,messages=[],notices=[],target={id:'advertising-window'};
  globalThis.Worker=class {postMessage(message){messages.push(message);}terminate(){}};
  let bridge;
  try{
    let nextId=1;const city=new CitySimulation({world:new World(1,1337,128),population:24,startFoundingWorks:false,createEntity:data=>({id:nextId++,destroyed:false,...data})});city.initialize();
    bridge=new CitySimulationBridge({city,entities:[],nextId,time:{paused:true},changed(){},notice:(message,recipient)=>notices.push({message,recipient}),noticeTarget:()=>target});
    assert.equal(bridge.active,true);
    const before=city.gigs.jobs.length,options={surface:'wall',areaBuildingId:20,supportKey:'selected-wall',format:'poster',text:'Oferta local'};
    assert.equal(city.gigs.createAdvertisementOrder(10,options),true);assert.equal(city.gigs.jobs.length,before);
    const command=messages.find(message=>message.type==='command');assert.equal(command.path,'gigs.createAdvertisementOrder');assert.deepEqual(command.args,[10,options]);
    bridge.receive({type:'result',id:command.id,ok:true,message:'Anúncio #5 contratado.'});
    assert.deepEqual(notices,[{message:'Anúncio #5 contratado.',recipient:target}]);
  }finally{for(const restore of bridge?.restores||[])restore();if(originalWorker===undefined)delete globalThis.Worker;else globalThis.Worker=originalWorker;}
});

test('worker preserves mutation snapshots, including an export that changes state then returns false',{timeout:20000},async t=>{
  const f=await fixture(t);
  const partial=await f.command('departWorldExport',['partial']);
  assert.equal(partial.result.ok,false);
  assert.equal(partial.states.length,1,'loading -> reserved changes state despite insufficient port inventory');
  assert.equal(partial.state.city.worldPort.reservations.partial.status,'reserved');
  assert.equal(f.state.city.worldPort.reservations.partial.status,'reserved');
  assert.ok(partial.batch.indexOf(partial.result)<partial.batch.indexOf(partial.states[0]),'result must still precede the state');
  const departure=await f.command('departWorldExport',['ready']);
  assert.equal(departure.result.ok,true);assert.equal(departure.states.length,1);
  assert.equal(departure.state.city.worldPort.inventory.pao,1);
  assert.equal(departure.state.city.worldPort.reservations.ready.status,'in-transit');
  const finish=await f.command('completeWorldExport',['ready']);
  assert.equal(finish.states.length,1);assert.equal(finish.state.city.worldPort.reservations.ready.status,'delivered');
  const repeat=await f.command('completeWorldExport',['ready']);assert.equal(repeat.states.length,0);
  const rejected=await f.command('bank.deposit',[null,'absent',1]);
  assert.equal(rejected.result.ok,false);assert.equal(rejected.states.length,1,'other failed commands keep their existing snapshot policy');
});

test('a query preserves an in-flight mutation and explicit checkpoint demand',{timeout:20000},async t=>{
  const f=await fixture(t);f.setAcknowledge(false);
  await f.command('departWorldExport',['ready']);
  const queued=await f.command('completeWorldExport',['ready']);
  assert.equal(queued.states.length,0,'state waits for the previous acknowledgment');
  const query=await f.command('worldExportReservationInfo',['ready']);assert.equal(query.states.length,0);
  const at=f.messages.length;
  f.worker.postMessage({type:'checkpoint',id:77});
  f.worker.postMessage({type:'ack'});
  await f.fence();
  const states=f.messages.slice(at).filter(m=>m.type==='state');
  assert.equal(states.length,1);assert.equal(states[0].sync,true);assert.deepEqual(states[0].checkpointIds,[77]);
  assert.equal(f.state.city.worldPort.reservations.ready.status,'delivered');
});
