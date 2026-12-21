import {inventoryFree,inventoryUsed,incomingItems} from './city_inventory.js';
import {NATURAL_PLANTS} from './plant_catalog.js';
import {ANIMAL_SPECIES} from './animal_catalog.js';
import {workEfficiency} from './city_employment.js';

const live=b=>b?.active&&!b.entity?.destroyed;
const active=o=>{const status=o.status;return status!=='completed'&&status!=='cancelled';};
const recurring={milk:'leite',eggs:'ovos',wool:'la'};
// The authoritative order history is retained for provenance and request replay.
// Worker queries use only active orders, in their original history order. Keep
// this cache outside the transported graph; a minute audit also accepts legacy
// fixtures that change order records directly between simulation minutes.
const pendingOrderIndexes=new WeakMap();
export function resourceProvider(material){return material?.processed?'botanical_processor':material?.kind==='plant'?(material.part==='wood'?'forestry':'herb_farm'):material?.renewable||ANIMAL_SPECIES[material?.species]?.category==='livestock'?'livestock_ranch':'hunting_lodge';}
const matureAnimal=(animal,minute)=>animal.husbandryBornAt==null||minute-animal.husbandryBornAt>=7*1440;

/** Orders are demand. Only paid field work creates units; ordinary freight moves them. */
export class CityResourceExtraction{
 constructor(city){this.city=city;this.orders=[];this.recoveries=[];this.nextId=1;this.nextRecoveryId=1;this.revision=0;}
 ensureState(){this.orders??=[];this.recoveries??=[];this.nextId??=1;this.nextRecoveryId??=1;this.revision??=0;this.invalidateOrderIndex();return this;}
 invalidateOrderIndex(){pendingOrderIndexes.delete(this);}
 request({buildingId,good,quantity,purpose='production',requestId=null}={}){
  if(!this.city.resources?.definitions?.[good]&&typeof good==='string'&&good.startsWith('bio:')){const [,kind,species,part]=good.split(':');this.city.resources?.material(kind,species,part);}
  const material=this.city.resources?.definitions?.[good],buyer=this.city.building(buildingId);
  if(!material?.resource||!live(buyer)||!Number.isSafeInteger(quantity)||quantity<1)return null;
  const existing=this.orders.find(o=>requestId?o.requestId===requestId:active(o)&&o.buildingId===buildingId&&o.good===good&&o.purpose===purpose);
  if(existing){
   if(existing.buildingId!==buildingId||existing.good!==good||existing.purpose!==purpose)return null;
   if(quantity>existing.quantity){existing.quantity=quantity;if(existing.status==='completed'&&existing.delivered<quantity){existing.status='waiting-provider';existing.completedAt=null;this.revision++;this.invalidateOrderIndex();}}
   return existing;
  }
  const order={id:`extraction:${this.city.worldPort?.cityId||this.city.world?.worldId||this.city.worldId||`world-${this.city.world?.seed??this.city.initialSeed??1337}:local`}:${this.nextId++}`,requestId,buildingId,good,quantity,purpose,createdAt:this.city.minute,status:'waiting-provider',delivered:0,harvested:0,shipmentIds:[],sourceIds:[]};this.orders.push(order);this.revision++;this.invalidateOrderIndex();return order;
 }
 pendingFor(buildingId){
  const orders=this.orders,minute=this.city.minute;
  let index=pendingOrderIndexes.get(this);
  if(!index||index.orders!==orders||index.length!==orders.length||index.minute!==minute){
   index={orders,length:orders.length,minute,byProvider:new Map()};
   for(const order of orders)if(active(order)){let rows=index.byProvider.get(order.providerId);if(!rows)index.byProvider.set(order.providerId,rows=[]);rows.push(order);}
   pendingOrderIndexes.set(this,index);
  }
  // Match the old filter contract: callers receive their own mutable array.
  return index.byProvider.get(buildingId)?.slice()||[];
 }
 minute(){
  const city=this.city;this.ensureState();
  for(const c of city.citizens){const job=c.resourceJob;if(!job)continue;const provider=city.building(job.buildingId);if(c.entity.destroyed||!live(provider)||c.jobId!==provider.id&&c.id!==provider.ownerId&&!c.businessIds?.includes(provider.id)){this.release(c,'worker-unavailable',{recoverCargo:true});continue;}
   const working=['work','manage'].includes(c.task)&&c.targetId===provider.id;if(working)job.pausedAt=null;else job.pausedAt??=city.minute;
   if(!job.quantity&&job.pausedAt!=null&&city.minute-job.pausedAt>=60)this.release(c,'source-reservation-expired');
  }
  if(city.minute%10)return;
  this.recoverCargo();
  for(const order of this.orders.filter(active)){
   const buyer=city.building(order.buildingId),material=city.resources.definitions[order.good];if(!live(buyer)||!material){order.status='cancelled';this.invalidateOrderIndex();continue;}
   const shipments=order.shipmentIds.map(id=>city.logistics.shipments.find(s=>s.id===id)).filter(Boolean);
   order.deliveryReceipts??={};for(const shipment of shipments)if(shipment.status==='delivered')order.deliveryReceipts[shipment.id]=shipment.quantity;
   order.delivered=Object.values(order.deliveryReceipts).reduce((n,q)=>n+q,0)+(order.directDelivered||0);
   if(order.delivered>=order.quantity){order.status='completed';order.completedAt=city.minute;this.revision++;this.invalidateOrderIndex();continue;}
   const producerType=resourceProvider(material),providers=city.economy.businesses.filter(b=>live(b)&&b.type===producerType),provider=city.building(order.providerId);
   if(!live(provider)){const providerId=providers.sort((a,b)=>Math.hypot(a.door.x-buyer.door.x,a.door.y-buyer.door.y)-Math.hypot(b.door.x-buyer.door.x,b.door.y-buyer.door.y))[0]?.id??null;if(order.providerId!==providerId){order.providerId=providerId;this.invalidateOrderIndex();}}
   const inTransit=shipments.filter(s=>!['delivered','cancelled'].includes(s.status)).reduce((n,s)=>n+s.quantity,0),remaining=Math.max(0,order.quantity-order.delivered-inTransit);
   if(remaining<1){order.status='transporting';continue;}
   // Existing identified stock, including imports, can fulfill any production
   // order without turning its merchant into an extraction workplace.
   const stocked=city.economy.businesses.filter(b=>live(b)&&b.id!==buyer.id&&(b.type===producerType||b.type==='import_exporter'||b.resourceOutputs?.[order.good])&&(b.inventory[order.good]||0)>0).sort((a,b)=>Math.hypot(a.door.x-buyer.door.x,a.door.y-buyer.door.y)-Math.hypot(b.door.x-buyer.door.x,b.door.y-buyer.door.y));
   const site=stocked[0]||city.building(order.providerId);
   if(!site){order.status='waiting-provider';this.demand(producerType,`Matéria-prima: ${material.label}`);continue;}
   if(site.type===producerType){site.resourceOutputs??={};site.resourceOutputs[order.good]=1;}
   const quantity=Math.floor(Math.min(remaining,site.inventory[order.good]||0,inventoryFree(buyer),city.logistics.transportLimit(site,buyer)));
   if(site.id===buyer.id){const newly=Math.min(remaining,Math.max(0,(site.inventory[order.good]||0)-(order.directCredited||0)));order.directDelivered=(order.directDelivered||0)+newly;order.directCredited=(order.directCredited||0)+newly;continue;}
   if(quantity>0){const shipment=city.economy.transferGoods(site,buyer,order.good,quantity,city.economy.goods[order.good].price,{partial:true});if(shipment){shipment.extractionOrderId=order.id;order.shipmentIds.push(shipment.id);order.status='transporting';continue;}order.status='awaiting-freight-or-funds';}
   else order.status='extracting';
   if(material.processed&&site.type===producerType){
    const requestId=`process:${order.id}`,prior=this.orders.find(o=>o.requestId===requestId),pending=(prior?.shipmentIds||[]).map(id=>city.logistics.shipments.find(s=>s.id===id)).filter(s=>s&&!['delivered','cancelled'].includes(s.status)).reduce((n,s)=>n+s.quantity,0);
    const required=Math.ceil(Math.max(0,remaining-(site.inventory[order.good]||0))/material.yield),missing=Math.max(0,required-(site.inventory[material.inputGood]||0)-(site.incoming?.[material.inputGood]||0)-(site.worldIncoming?.[material.inputGood]||0)-(site.importIncoming?.[material.inputGood]||0));
    if(missing)this.request({buildingId:site.id,good:material.inputGood,quantity:(prior?.delivered||0)+pending+missing,purpose:requestId,requestId});
   }
  }
  this.husbandryMinute();
 }
 demand(type,reason){const economy=this.city.economy;const row=economy.demands.find(d=>d.type===type);if(row){row.score=Math.max(row.score,175);row.reason=reason;}else economy.demands.push({type,score:175,required:1,supply:0,stock:0,reason});}
 source(material,building,citizen){
  const city=this.city,claimed=new Set(city.citizens.filter(c=>c!==citizen).flatMap(c=>[c.resourceJob?`${c.resourceJob.kind}:${c.resourceJob.sourceId}`:null,c.forestryJob?`plant:${c.forestryJob.treeId}`:null]).filter(Boolean));
  let sources=material.kind==='plant'?[...city.nature.plants.values()].filter(p=>p.stage==='mature'&&!p.entity.destroyed&&p.species===material.species&&p.speciesVerified!==false&&(!p.buildingId||p.buildingId===building.id)&&city.nature.validExisting(p)):[...city.fauna.animals.values()].filter(a=>!a.entity.destroyed&&!ANIMAL_SPECIES[a.species]?.aquatic&&a.species===material.species&&(!a.buildingId||a.buildingId===building.id)&&(!material.renewable||!a.dead&&a.category==='livestock'));
  sources=sources.filter(s=>!claimed.has(`${material.kind}:${s.id}`)&&Math.hypot(s.x-building.door.x,s.y-building.door.y)<=80&&this.stock(material,s)>0);
  if(material.kind==='animal'&&!material.renewable)sources=sources.filter(a=>a.dead||a.category==='livestock'?a.dead||matureAnimal(a,city.minute)&&this.breedingReserve(a)>2:ANIMAL_SPECIES[a.species]?.category!=='livestock'&&city.fauna.wildCount(a.species)>city.fauna.minViableCount(a.species));
  return sources.sort((a,b)=>Math.hypot(a.x-citizen.entity.x,a.y-citizen.entity.y)-Math.hypot(b.x-citizen.entity.x,b.y-citizen.entity.y)).slice(0,12).find(source=>{
   const target={x:source.x+(material.kind==='plant'?.5:0),y:source.y+(material.kind==='plant'?.5:0)};return (material.kind==='plant'?city.nature.interactionPath(citizen,target):city.findPath(citizen.entity,target))!==null;
  });
 }
 stock(material,source){
  if(material.kind==='plant'){
   if(material.part==='wood')return NATURAL_PLANTS[source.species]?.wood||0;
   const record=source.resourceParts?.[material.part],maximum=material.part==='bark'?3:material.part==='sap'?2:4;
   return !record||this.city.minute>=record.readyAt?maximum:record.remaining;
  }
  if(material.renewable){if(source.dead||source.husbandryBornAt!=null&&this.city.minute-source.husbandryBornAt<7*1440||(source.hunger??100)<55||(source.health??100)<55)return 0;return this.city.minute>=(source.productReadyAt?.[material.part]||0)?Math.max(1,ANIMAL_SPECIES[source.species]?.products?.[recurring[material.part]]||1):0;}
  if(!source.dead)return Math.max(1,Math.round((ANIMAL_SPECIES[source.species]?.size||.5)*(material.part==='fat'?3:material.part==='hide'?2:5)));
  return this.city.fauna.carcassPartAvailable(source,material.part);
 }
 work(building,citizen){
  if(!live(building)||!citizen||citizen.entity.destroyed)return undefined;
  let job=citizen.resourceJob;
  const orders=this.pendingFor(building.id);
  if(!job&&!orders.length)return ['hunting_lodge','livestock_ranch','botanical_processor'].includes(building.type)?this.ranchWork(building,citizen):undefined;
  if(job&&job.buildingId!==building.id)return false;
  if(!job){
   const order=orders.find(o=>{const cargo=this.city.citizens.reduce((n,c)=>n+(c.resourceJob?.orderId===o.id?c.resourceJob.quantity||1:0),0),inTransit=this.city.logistics.shipments.filter(s=>o.shipmentIds.includes(s.id)&&!['delivered','cancelled'].includes(s.status)).reduce((n,s)=>n+s.quantity,0);return o.quantity>o.delivered+(building.inventory[o.good]||0)+cargo+inTransit;});if(!order)return false;
   const material=this.city.resources.definitions[order.good];if(!material)return false;
   if(material.processed)return this.process(building,citizen,order,material);
   const source=this.source(material,building,citizen);if(!source){order.status='waiting-source';order.blockedReason='Sem fonte acessível ou reserva reprodutiva';return material.kind==='plant'?this.plantForDemand(building,material,citizen):this.ranchWork(building,citizen,material.species);}
   if(material.kind==='plant'&&material.part==='wood'){
    if(!source.buildingId&&this.city.justice?.policies.penalCode.unlicensedTreeFelling?.criminal&&!this.city.nature.fellingLicense(building)){this.city.nature.requestFellingLicense(building);order.status='waiting-license';return false;}
    this.city.economy.buySeeds(building);if(!(building.seedStock>=1)){order.status='waiting-seeds';return false;}building.seedStock--;
   }
   job={buildingId:building.id,orderId:order.id,good:order.good,sourceId:source.id,kind:material.kind,stage:'gather',labor:0,quantity:0,seeds:material.part==='wood'?1:0};citizen.resourceJob=job;order.status='extracting';
  }
  const city=this.city,order=this.orders.find(o=>o.id===job.orderId),material=city.resources.definitions[job.good];
  if(!order||!material||!active(order)&&job.stage!=='return'){this.release(citizen,'order-ended',{recoverCargo:true});return false;}
  if(job.stage==='return'){
   if(!this.route(citizen,building.door,false))return true;
   const q=Math.min(job.quantity,inventoryFree(building));if(q<1){citizen.action='Aguardando espaço para matéria-prima';return false;}
   city.resources.moveLots(citizen,building,job.good,q);citizen.inventory[job.good]-=q;building.inventory[job.good]=(building.inventory[job.good]||0)+q;job.quantity-=q;city.economy.recordGoods('resource-unload',job.good,q,citizen.id,building.id,{extractionOrderId:order.id,sourceId:job.sourceId});
   if(job.quantity<=0){citizen.resourceJob=null;if(!active(order))this.invalidateOrderIndex();order.status='awaiting-freight';this.revision++;}return true;
  }
  if(job.stage==='herd-return'){
   const animal=city.fauna.animals.get(job.sourceId);if(!animal||animal.dead||animal.entity.destroyed){this.release(citizen,'animal-unavailable');return false;}
   if(!this.route(citizen,building.door,false))return true;
   // Rendered motion follows the escort; minute-only simulation uses the same
   // bounded movement, rather than manufacturing an animal inside the ranch.
   city.fauna.advanceHerdedAnimal(animal,1);
   if(Math.hypot(animal.x-citizen.entity.x,animal.y-citizen.entity.y)>1.8){citizen.action='Aguardando o animal chegar ao criadouro';return true;}
   animal.buildingId=building.id;animal.category='livestock';animal.ownerId=building.ownerId;animal.herdedById=null;animal.husbandryOrigin={minute:city.minute,workerId:citizen.id,kind:'domestication'};citizen.resourceJob=null;return true;
  }
  if(job.stage==='plant'){
   if(!this.route(citizen,job,false))return true;citizen.action=`Plantando ${NATURAL_PLANTS[material.species]?.label||material.species}`;
   if(++job.labor<12)return true;
   if(city.nature.sow(Math.floor(job.x),Math.floor(job.y),material.species,building.id)){job.seeds--;city.economy.consumed.sementes++;city.economy.recordGoods('resource-demand-planting','sementes',1,building.id,null,{extractionOrderId:order.id,species:material.species});building.nextResourcePlantAt=city.minute+60;}
   this.release(citizen,'awaiting-growth');return true;
  }
  const source=job.kind==='plant'?city.nature.plants.get(job.sourceId):city.fauna.animals.get(job.sourceId);
  if(!source||source.entity.destroyed||source.species!==material.species){this.release(citizen,'source-unavailable');return false;}
  const destination={x:source.x+(job.kind==='plant'?.5:0),y:source.y+(job.kind==='plant'?.5:0)};
  if(!this.route(citizen,destination,job.kind==='plant'))return true;
  if(job.stage==='domesticate'){
   citizen.action=`Manejando ${ANIMAL_SPECIES[source.species]?.label||source.species}`;if(++job.labor<12)return true;
   if(source.dead||source.buildingId){this.release(citizen,'animal-unavailable');return false;}
   if(city.fauna.wildCount(source.species)<=city.fauna.minViableCount(source.species)){this.release(citizen,'breeding-reserve');return false;}
   source.herdedById=citizen.id;source.state='walk';source.targetX=null;source.targetY=null;job.stage='herd-return';job.labor=0;return true;
  }
  const skill=material.kind==='plant'?'agriculture':'care';job.labor+=(1+(citizen.skills?.[skill]||0)/100)*workEfficiency(citizen,building);citizen.action=`${material.part==='wood'?'Cortando':material.kind==='animal'&&!material.renewable?'Obtendo':'Coletando'} ${material.label.toLowerCase()}`;
  if(job.labor<(material.part==='wood'?45:material.kind==='animal'&&!material.renewable?30:8))return true;
  const capacity=city.logistics.capacity(citizen),free=Math.min(capacity,Number.isFinite(citizen.inventoryCapacity)?inventoryFree(citizen):Math.max(0,capacity-inventoryUsed(citizen)-incomingItems(citizen))),remaining=order.quantity-order.delivered-(building.inventory[job.good]||0),q=Math.floor(Math.min(this.stock(material,source),free,remaining));
  if(q<1){this.release(citizen,'empty-source-or-capacity');return false;}
  let quantity=q;
  if(material.kind==='plant'){
   if(material.part==='wood'){
    quantity=NATURAL_PLANTS[source.species].wood;if(quantity>free){this.release(citizen,'insufficient-carry-capacity');return false;}
    const event=city.nature.harvest(building,source,citizen,{good:job.good});if(!event)return false;
    const x=Math.floor(source.x),y=Math.floor(source.y);city.nature.sow(x,y,source.species,building.id,event.id);job.seeds--;city.economy.consumed.sementes++;city.economy.recordGoods('resource-replanting','sementes',1,building.id,null,{plantId:source.id});
   }else{const available=this.stock(material,source);source.resourceParts??={};source.resourceParts[material.part]={remaining:available-quantity,readyAt:city.minute+Math.max(360,(NATURAL_PLANTS[source.species].grow||1440)/3)};city.economy.produced[job.good]+=quantity;}
  }else if(material.renewable){source.productReadyAt??={};source.productReadyAt[material.part]=city.minute+1440;source.hunger=Math.max(0,(source.hunger??100)-8);city.economy.produced[job.good]+=quantity;}
  else{
   if(!source.dead){if(source.category==='wild'&&city.fauna.wildCount(source.species)<=city.fauna.minViableCount(source.species)||source.category==='livestock'&&this.breedingReserve(source)<=2){this.release(citizen,'breeding-reserve');return false;}city.fauna.markDead(source,'Abatido para matéria-prima');}
   quantity=city.fauna.takeCarcassPart(source,material.part,quantity);if(quantity<1){this.release(citizen,'carcass-depleted');return false;}city.economy.produced[job.good]+=quantity;
  }
  citizen.inventory[job.good]=(citizen.inventory[job.good]||0)+quantity;
  const lot=city.resources.addLot(citizen,job.good,quantity,{sourceKind:material.kind,sourceId:source.id,species:source.species,part:material.part,workerId:citizen.id,companyId:building.companyId||building.accountId,extractionOrderId:order.id,quality:source.dead?65:80});
  order.harvested+=quantity;if(!order.sourceIds.includes(source.id))order.sourceIds.push(source.id);order.lotIds??=[];if(lot)order.lotIds.push(lot.id);
  city.economy.recordGoods('resource-harvest',job.good,quantity,source.id,citizen.id,{extractionOrderId:order.id,lotId:lot?.id});job.quantity=quantity;job.stage='return';citizen.path=[];return true;
 }
 route(citizen,target,plant=false){
  if(citizen.path?.length)return false;if(Math.hypot(citizen.entity.x-target.x,citizen.entity.y-target.y)<=1.6)return true;
  const path=plant?this.city.nature.interactionPath(citizen,target):this.city.findPath(citizen.entity,target);
  if(path===null){citizen.action='Sem rota para a matéria-prima';this.release(citizen,'source-unreachable');return false;}citizen.path=path;citizen.indoorLocation=null;citizen.workCell=null;return false;
 }
 release(citizen,reason,{recoverCargo=false}={}){
  const job=citizen.resourceJob;if(!job)return;const city=this.city,building=city.building(job.buildingId);
  if(job.kind==='animal'){const animal=city.fauna.animals.get(job.sourceId);if(animal?.herdedById===citizen.id)animal.herdedById=null;}
  if(job.seeds>0){if(live(building))building.seedStock=(building.seedStock||0)+job.seeds;else city.economy.lost.sementes+=job.seeds;}
  if(recoverCargo&&job.quantity>0){const quantity=Math.min(job.quantity,citizen.inventory?.[job.good]||0);if(quantity>0){
   const id=`resource-recovery:${city.worldPort?.cityId||city.id||'local'}:${this.nextRecoveryId++}`,drop={id,type:'resource_drop',active:true,name:'Matéria-prima recuperável',entity:{destroyed:false,properties:{name:'Carga de matéria-prima interrompida'}},door:{x:citizen.entity.x,y:citizen.entity.y},accountId:building?.accountId||'treasury',ownerId:building?.ownerId??null,buildingId:job.buildingId,inventory:{[job.good]:quantity},incoming:{},inventoryCapacity:quantity,good:job.good,extractionOrderId:job.orderId,status:'waiting',createdAt:city.minute,shipmentIds:[]};
   city.resources.moveLots(citizen,drop,job.good,quantity);citizen.inventory[job.good]-=quantity;this.recoveries.push(drop);city.economy.recordGoods('resource-cargo-recovery',job.good,quantity,citizen.id,drop.id,{reason,buildingId:job.buildingId});
  }}
  const order=this.orders.find(o=>o.id===job.orderId);if(order&&active(order)){order.status='waiting-worker';order.blockedReason=reason;}citizen.resourceJob=null;this.revision++;
 }
 recoverCargo(){
  for(const drop of this.recoveries){if(drop.status==='completed')continue;const destination=this.city.building(drop.buildingId)||this.city.buildings.find(b=>b.type==='townhall'&&live(b));
   if(!live(destination))continue;
   const quantity=Math.floor(Math.min(drop.inventory[drop.good]||0,inventoryFree(destination),this.city.logistics.transportLimit(drop,destination)));
   if(quantity>0){destination.inventory[drop.good]??=0;const shipment=this.city.logistics.order(drop,destination,drop.good,quantity,0,{payerAccountId:destination.accountId,purpose:'resource-recovery'});if(shipment)drop.shipmentIds.push(shipment.id);}
   if(!(drop.inventory[drop.good]>0)&&drop.shipmentIds.every(id=>this.city.logistics.shipments.some(s=>s.id===id&&s.status==='delivered'))){drop.status='completed';drop.completedAt=this.city.minute;}
  }
 }
 process(building,citizen,order,material){
  if(citizen.indoorLocation?.buildingId!==building.id&&Math.hypot(citizen.entity.x-building.door.x,citizen.entity.y-building.door.y)>1.6)return false;
  if(!(building.inventory[material.inputGood]>=1)||inventoryFree(building)<material.yield-1)return false;
  building.resourceProcessingLabor=(building.resourceProcessingLabor||0)+(1+(citizen.skills?.care||0)/100)*workEfficiency(citizen,building);if(building.resourceProcessingLabor<16)return true;building.resourceProcessingLabor-=16;
  const parents=this.city.resources.consume(building,material.inputGood,1,{reason:'resource-processing-input'});building.inventory[material.id]=(building.inventory[material.id]||0)+material.yield;this.city.economy.produced[material.id]+=material.yield;
  this.city.resources.addLot(building,material.id,material.yield,{sourceKind:'processing',sourceId:building.id,workerId:citizen.id,parents,quality:80});order.harvested+=material.yield;return true;
 }
 plantForDemand(building,material,citizen){
  if(this.city.minute<(building.nextResourcePlantAt||0)||!NATURAL_PLANTS[material.species])return false;
  if([...this.city.nature.plants.values()].filter(p=>p.buildingId===building.id&&p.species===material.species).length+this.city.nature.seeds.filter(s=>s.buildingId===building.id&&s.species===material.species).length>=8)return false;
  this.city.economy.buySeeds(building);if(!(building.seedStock>=1))return false;
  for(let radius=2;radius<=14;radius++)for(const [dx,dy]of [[radius,0],[-radius,0],[0,radius],[0,-radius]]){const x=Math.floor(building.door.x+dx),y=Math.floor(building.door.y+dy);if(!this.city.nature.available(x,y,material.species,building.id))continue;const order=this.pendingFor(building.id).find(o=>o.good===material.id);if(!order)return false;building.seedStock--;citizen.resourceJob={buildingId:building.id,orderId:order.id,good:material.id,kind:'plant',stage:'plant',x:x+.5,y:y+.5,seeds:1,quantity:0,labor:0};return true;}
  return false;
 }
 ranchWork(building,citizen,species=null){
  if(building.type!=='livestock_ranch')return false;
  if(Math.hypot(citizen.entity.x-building.door.x,citizen.entity.y-building.door.y)>1.6)return false;
  const herd=[...this.city.fauna.animals.values()].filter(a=>!a.dead&&!a.entity.destroyed&&a.buildingId===building.id);
  const hungry=herd.find(a=>a.hunger<75);if(hungry){const feed=['milho','trigo','racao_bovina'].find(g=>building.inventory[g]>0);if(!feed)return false;building.inventory[feed]--;this.city.economy.consumed[feed]++;hungry.hunger=Math.min(100,hungry.hunger+45);return true;}
  // Founding stock is captured and escorted, never recreated by ranch sync.
  if(herd.filter(a=>a.species===species).length<2&&species){const claimed=new Set(this.city.citizens.map(c=>c.resourceJob?.sourceId)),candidate=[...this.city.fauna.animals.values()].find(a=>!a.dead&&!a.entity.destroyed&&a.species===species&&!a.buildingId&&a.category==='wild'&&!claimed.has(a.id)&&this.city.fauna.wildCount(species)>this.city.fauna.minViableCount(species)),order=this.pendingFor(building.id).find(o=>this.city.resources.definitions[o.good]?.species===species);if(candidate&&order){citizen.resourceJob={buildingId:building.id,orderId:order.id,good:order.good,kind:'animal',sourceId:candidate.id,stage:'domesticate',labor:0,seeds:0,quantity:0};return true;}}
  return herd.length>0;
 }
 breedingReserve(animal){return [...this.city.fauna.animals.values()].filter(a=>!a.dead&&!a.entity.destroyed&&a.species===animal.species&&a.buildingId===animal.buildingId&&matureAnimal(a,this.city.minute)).length;}
 husbandryMinute(){
  if(this.city.minute%1440)return;
  for(const building of this.city.economy.businesses.filter(b=>live(b)&&b.type==='livestock_ranch')){
   const herd=[...this.city.fauna.animals.values()].filter(a=>!a.dead&&!a.entity.destroyed&&a.buildingId===building.id);
   for(const species of new Set(herd.map(a=>a.species))){const parents=herd.filter(a=>a.species===species&&a.hunger>=70&&a.health>=70&&this.city.minute>=(a.nextBirthAt||0));if(parents.length<2||herd.length>=8)continue;const feed=['milho','trigo','racao_bovina'].find(g=>building.inventory[g]>=2);if(!feed)continue;
    const mother=parents[0],baby=this.city.fauna.spawn(mother.x+1,mother.y,species,{livestock:true,buildingId:building.id});if(!baby)continue;building.inventory[feed]-=2;this.city.economy.consumed[feed]+=2;mother.nextBirthAt=this.city.minute+7*1440;mother.hunger-=20;baby.husbandryBornAt=this.city.minute;baby.parents=parents.slice(0,2).map(a=>a.id);baby.nextBirthAt=this.city.minute+14*1440;herd.push(baby);this.city.log?.(`${ANIMAL_SPECIES[species].label}: nascimento no rebanho.`,'nature',[],{kind:'livestock-birth',animalId:baby.id,buildingId:building.id});
   }
  }
 }
 page({offset=0,limit=50}={}){return {total:this.orders.length,rows:this.orders.slice(Math.max(0,offset),Math.max(0,offset)+Math.min(100,Math.max(1,limit)))};}
}
