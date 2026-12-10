import {DIRT_LABELS,clearDirtLoads,dirtVisual,topDirtKind,washDirt} from './city_dirt.js';

export const SOAP_CHARGES_PER_BAR=4;
const WASH_DURATION=5;
const SHORE_WASH_DURATION=4;
const SHORE_RINSE_REMOVAL={terra:.92,barro:.94,areia:.92,sangue:.35,bosta:.12,tinta:.08};

const dist=(a,b)=>Math.hypot((a?.x??0)-(b?.x??0),(a?.y??0)-(b?.y??0));
const isAfloat=(city,v)=>Boolean(v?.boatClass&&city.world?.isWaterTile?.(Math.floor(v.x),Math.floor(v.y)));
const accountBalance=(city,accountId)=>accountId?city.accounts?.get(accountId)?.balance||0:0;
const citizenOrigin=(city,c)=>(c?.indoorLocation?city.building(c.indoorLocation.buildingId)?.door:null)||c?.entity;

/** Estimates the service charge for a full soap vehicle wash in current cents. */
export function vehicleWashQuote(city,v){
 const heavy=Boolean(v?.boatClass||v?.good==='bicicleta_carga'||v?.good==='carrinho');
 return Math.max(1,city.currency.price(heavy?1100:750));
}

export function hasWashSoap(b){
 return Boolean(b&&((b.washSoapCharges||0)>0||(b.inventory?.sabao||0)>0));
}

/** True when a lava-jato is active, staffed (or owner-operated), and has soap. */
export function vehicleWashReady(city,b){
 if(!b||!b.active||b.entity?.destroyed||b.suspended||b.type!=='vehicle_wash'||!hasWashSoap(b))return false;
 if(b.workers?.length)return true;
 const owner=b.ownerId!=null?city.society?.citizen?.(b.ownerId):null;
 return Boolean(owner&&!owner.entity?.destroyed&&!owner.dead&&!owner.custody);
}

/** Returns true if a vehicle is free for washing (optionally reserving a specific dropoff job). */
export function freeWashVehicle(v,allowWashJobId=null){
 return Boolean(
  v&&v.active&&!v.scrapped&&!v.worldMigrationPending&&!v.driverId&&!v.mechanicId&&!v.washerId
  &&!v.paintJobId&&!v.serviceBodyId&&!v.policeRecoveryOfficerId&&!v.transportCitizenId
  &&!v.localTripCitizenId&&!v.fishingCitizenId&&!v.worldFleetReserved
  &&(!v.washJobId||v.washJobId===allowWashJobId)
 );
}

/** Consumes one soap charge, conserving sabao bars in economy metrics when cracking a fresh bar. */
export function consumeWashSoap(city,b,v=null){
 if(!b||!hasWashSoap(b))return false;
 if((b.washSoapCharges||0)>0){
  b.washSoapCharges--;
  return true;
 }
 if((b.inventory?.sabao||0)>0){
  b.inventory.sabao--;
  city.economy.consumed.sabao=(city.economy.consumed.sabao||0)+1;
  city.economy.recordGoods?.('vehicle-wash','sabao',1,b.id,v?.id??null);
  b.washSoapCharges=SOAP_CHARGES_PER_BAR-1;
  return true;
 }
 return false;
}

function rinseWithoutSoap(v){
 const sources=v?.dirtSources;
 if(!sources)return;
 let before=0,after=0;
 for(const [kind,amount] of Object.entries(sources)){
  if(!(amount>0))continue;
  before+=amount;
  const keep=amount*(1-(SHORE_RINSE_REMOVAL[kind]??.85));
  if(keep<.5)delete sources[kind];
  else{sources[kind]=keep;after+=keep;}
 }
 if(after<.05||!before){
  washDirt(v,1);
  clearDirtLoads(v,1);
  return;
 }
 const ratio=Math.max(0,Math.min(1,after/before));
 if(v.dirtZones){
  for(const key of Object.keys(v.dirtZones)){
   const next=Number((v.dirtZones[key]*ratio).toFixed(2));
   if(next<.5)delete v.dirtZones[key];
   else v.dirtZones[key]=next;
  }
 }
 if((sources.tinta||0)<=1)delete v.dirtTintColor;
 clearDirtLoads(v,1-ratio);
}

/** Removes dirt from a vehicle using soap (complete) or plain water (partial, pollutes lake) and records wash history. */
export function cleanVehicle(city,v,opts={}){
 if(!v)return null;
 const {
  method='vehicle_wash',
  soap=true,
  buildingId=null,
  buildingName=null,
  workerId=null,
  price=0,
  waterPoint=null
 }=opts;
 const dirtBefore=dirtVisual(v).level;
 const top=topDirtKind(v);
 if(soap){washDirt(v,1);clearDirtLoads(v,1);}
 else rinseWithoutSoap(v);
 const dirtAfter=dirtVisual(v).level;
 if(!soap&&waterPoint&&dirtBefore>dirtAfter){
  city.water?.polluteAt?.(waterPoint.x,waterPoint.y,Math.max(.05,(dirtBefore-dirtAfter)*.025));
 }
 v.lastWashedAt=city.minute;
 v.status=soap?'Lavado com sabão':'Enxaguado na margem';
 (v.washHistory??=[]).push({
  minute:city.minute,
  method,
  buildingId,
  buildingName:buildingName||null,
  workerId,
  price,
  dirtBefore,
  dirtAfter,
  dirtKind:top||null,
  dirtLabel:top?(DIRT_LABELS[top]||top):null,
  soap:Boolean(soap)
 });
 if(v.washHistory.length>20)v.washHistory.splice(0,v.washHistory.length-20);
 if(city.vehicles?.stats)city.vehicles.stats.washes=(city.vehicles.stats.washes||0)+1;
 return {dirtBefore,dirtAfter,soap:Boolean(soap)};
}

function clearWashCitizenState(c,jobId=null){
 if(!c)return;
 if(jobId==null||c.washDeliveryJobId===jobId){
  c.washDeliveryJobId=null;
  if(c.task==='wash-delivery'){c.task=null;c.targetId=null;c.action=null;}
 }
 if(jobId==null||c.washWorkId===jobId)c.washWorkId=null;
}

export function cancelVehicleWashJob(city,job,reason=null){
 if(!job||['completed','cancelled'].includes(job.status))return;
 job.status='cancelled';
 if(reason)job.reason=reason;
 const v=city.vehicles?.units.get(job.vehicleId);
 if(v){
  if(v.washerId===job.workerId)v.washerId=null;
  if(v.washJobId===job.id)v.washJobId=null;
 }
 clearWashCitizenState(city.society?.citizen?.(job.clientId),job.id);
 clearWashCitizenState(city.society?.citizen?.(job.workerId),job.id);
}

/** Creates a wash order at a lava-jato for a customer dropoff or mobile fleet wash. */
export function requestVehicleWash(city,vehicleId,buildingId,clientId=null,opts={}){
 const v=city.vehicles?.units.get(vehicleId),b=city.building(buildingId);
 if(!v?.active||v.scrapped||!b||b.type!=='vehicle_wash'||b.entity?.destroyed||!b.active){
  return city.fail('Veículo ou lava-jato indisponível.'),null;
 }
 if(v.boatClass&&(clientId||isAfloat(city,v))){
  return city.fail('Embarcações precisam estar em terra seca para lavagem no lava-jato.'),null;
 }
 if(v.washJobId||!freeWashVehicle(v)){
  return city.fail('Este veículo já está ocupado ou em serviço.'),null;
 }
 if(!opts.allowNoSoap&&!hasWashSoap(b)){
  return city.fail('Lava-jato sem sabão em estoque.'),null;
 }
 if(dirtVisual(v).level<(opts.minDirt??1)){
  return city.fail('Veículo já está limpo.'),null;
 }
 const payer=opts.payer??v.possessorAccountId??v.ownerAccountId;
 const price=vehicleWashQuote(city,v);
 if(accountBalance(city,payer)<price){
  return city.fail('Saldo insuficiente para pagar a lavagem.'),null;
 }
 const jobs=(city.vehicles.washJobs??=[]);
 const nearDoor=dist(v,b.door)<=3.5;
 const client=clientId!=null?city.society?.citizen?.(clientId):null;
 const pickupNeeded=Boolean(client&&!nearDoor&&dist(citizenOrigin(city,client),v)>2.2);
 const mode=opts.mode||(nearDoor||client?'dropoff':'mobile');
 const job={
  id:(city.vehicles.nextWashJobId=(city.vehicles.nextWashJobId||0)+1),
  vehicleId:v.id,
  providerId:b.id,
  clientId,
  payer,
  price,
  mode,
  stage:nearDoor?'at-shop':pickupNeeded?'pickup':'deliver',
  status:nearDoor?'ready':client?'awaiting-dropoff':'ready-mobile',
  workerId:null,
  labor:0,
  duration:WASH_DURATION,
  paid:false,
  soapTaken:false,
  requestedAt:city.minute
 };
 jobs.push(job);
 v.washJobId=job.id;
 v.status=job.status==='ready'?'Aguardando lavagem no lava-jato':job.status==='awaiting-dropoff'?'Indo para o lava-jato':'Aguardando equipe de lavagem';
 return job;
}

function resumeWashDelivery(city,c,job){
 const v=city.vehicles?.units.get(job.vehicleId),b=city.building(job.providerId);
 if(!v||!b?.active||b.entity?.destroyed||!vehicleWashReady(city,b)){
  cancelVehicleWashJob(city,job,'Lava-jato indisponível');
  return false;
 }
 const origin=citizenOrigin(city,c);
 if(dist(v,b.door)<=3.5){
  job.stage='at-shop';job.status='ready';
  c.washDeliveryJobId=null;
  return false;
 }
 if(dist(origin,v)>2.2){
  const path=city.vehicles.groundPath(origin,v);
  if(!path.length)return cancelVehicleWashJob(city,job,'Sem rota até o veículo'),false;
  job.stage='pickup';c.task='wash-delivery';c.targetId=b.id;c.washDeliveryJobId=job.id;c.path=path;
  c.action='Buscando veículo para levar ao lava-jato';
  return true;
 }
 const path=city.vehicles.groundPath(origin,b.door);
 if(!path.length)return cancelVehicleWashJob(city,job,'Sem rota até o lava-jato'),false;
 job.stage='deliver';c.task='wash-delivery';c.targetId=b.id;c.washDeliveryJobId=job.id;
 if(c.indoorLocation||c.ridingVehicleId||c.mobilityTrip||!city.vehicles.startServiceTrip(c,v,b.door))c.path=path;
 c.action=`Levando ${v.good} ao lava-jato`;
 return true;
}

/** Routes a citizen to wash a dirty ground vehicle at a lava-jato, or rinse it at a water shore if unaffordable/unavailable. */
export function routeVehicleWash(city,c,opts={}){
 if(!c||c.entity?.destroyed||c.custody||c.washWorkId||c.paintWorkId||c.mechanicJob||c.deliveryId||c.carryingPersonId||c.mobilityTrip||c.ridingVehicleId)return false;
 const jobs=(city.vehicles?(city.vehicles.washJobs??=[]):[]);
 if(c.washDeliveryJobId!=null){
  const activeJob=jobs.find(j=>j.id===c.washDeliveryJobId&&j.status==='awaiting-dropoff');
  if(activeJob)return resumeWashDelivery(city,c,activeJob);
  c.washDeliveryJobId=null;
 }
 const units=[...(city.vehicles?.units?.values()||[])].filter(v=>!v.boatClass&&(v.possessorAccountId||v.ownerAccountId)===c.accountId&&freeWashVehicle(v));
 if(!units.length)return false;
 const cleanliness=c.traits?.cleanliness??.5;
 const shopThreshold=opts.minDirt??Math.round(48-cleanliness*26);
 const dirtiest=units.map(v=>({v,level:dirtVisual(v).level})).sort((a,b)=>b.level-a.level)[0];
 if(!dirtiest||dirtiest.level<Math.min(shopThreshold,36))return false;
 const {v,level}=dirtiest;
 const origin=citizenOrigin(city,c);
 if(level>=shopThreshold){
  const quote=vehicleWashQuote(city,v);
  if(accountBalance(city,c.accountId)>=quote){
   const shops=city.buildings.filter(b=>vehicleWashReady(city,b)).sort((a,b)=>dist(origin,a.door)-dist(origin,b.door));
   for(const shop of shops){
    const toShop=dist(v,shop.door)<=3.5||city.vehicles.groundPath(v,shop.door).length>0;
    const toVehicle=dist(origin,v)<=2.2||city.vehicles.groundPath(origin,v).length>0;
    if(!toShop||!toVehicle)continue;
    const job=requestVehicleWash(city,v.id,shop.id,c.id,{minDirt:shopThreshold});
    if(!job)continue;
    if(job.status==='ready')return false;
    c.washDeliveryJobId=job.id;
    return resumeWashDelivery(city,c,job);
   }
  }
 }
 return routeShoreVehicleWash(city,c,v,level,opts);
}

/** Routes a citizen with a heavily soiled ground vehicle to rinse it along the nearest water shore. */
export function routeShoreVehicleWash(city,c,preselected=null,levelOverride=null,opts={}){
 if(!c||c.entity?.destroyed||c.custody||!city.water?.nearestShore)return false;
 const v=preselected||[...(city.vehicles?.units?.values()||[])].filter(u=>!u.boatClass&&(u.possessorAccountId||u.ownerAccountId)===c.accountId&&freeWashVehicle(u)).sort((a,b)=>dirtVisual(b).level-dirtVisual(a).level)[0];
 if(!v||!freeWashVehicle(v))return false;
 const level=levelOverride??dirtVisual(v).level;
 const cleanliness=c.traits?.cleanliness??.5;
 const shoreThreshold=opts.minDirt??Math.round(62-cleanliness*26);
 if(level<shoreThreshold)return false;
 const shore=city.water.nearestShore(c);
 if(!shore?.point)return false;
 const origin=citizenOrigin(city,c);
 const toShore=dist(v,shore.point)<=2.5||city.vehicles.groundPath(v,shore.point).length>0;
 const toVehicle=dist(origin,v)<=2.2||city.vehicles.groundPath(origin,v).length>0;
 if(!toShore||!toVehicle)return false;
 c.task='wash-vehicle-water';
 c.targetId=null;
 c.shoreWashVehicleId=v.id;
 c.shoreWashPoint=shore.point;
 c.shoreWashLabor=0;
 if(dist(origin,v)>2.2){
  c.shoreWashStage='pickup';
  c.path=city.vehicles.groundPath(origin,v);
  c.action='Buscando veículo sujo para enxaguar na água';
 }else{
  c.shoreWashStage='deliver';
  const path=city.vehicles.groundPath(origin,shore.point);
  if(c.indoorLocation||c.ridingVehicleId||c.mobilityTrip||!city.vehicles.startServiceTrip(c,v,shore.point))c.path=path;
  c.action=`Levando ${v.good} para enxaguar na margem`;
 }
 return true;
}

/** Handles citizen arrival during customer vehicle dropoff at a lava-jato. */
export function arriveVehicleWash(city,c){
 const jobs=(city.vehicles?(city.vehicles.washJobs??=[]):[]);
 const job=jobs.find(j=>j.id===c.washDeliveryJobId);
 const v=city.vehicles?.units.get(job?.vehicleId);
 const b=city.building(job?.providerId);
 if(!job||!v?.active||!b?.active||b.entity?.destroyed||['completed','cancelled'].includes(job.status)){
  if(job)cancelVehicleWashJob(city,job,'Entrega interrompida');
  else clearWashCitizenState(c);
  return;
 }
 if(job.stage==='pickup'){
  if(dist(c.entity,v)>2.5){
   const path=city.vehicles.groundPath(c.entity,v);
   if(!path.length){cancelVehicleWashJob(city,job,'Veículo inacessível');return;}
   c.path=path;return;
  }
  const path=city.vehicles.groundPath(c.entity,b.door);
  if(!path.length&&dist(v,b.door)>3.5){cancelVehicleWashJob(city,job,'Sem rota até o lava-jato');return;}
  job.stage='deliver';
  if((path.length||c.ridingVehicleId)&&dist(c.entity,b.door)>3.5){
   if(c.ridingVehicleId||c.mobilityTrip||!city.vehicles.startServiceTrip(c,v,b.door))c.path=path;
   c.action=`Levando ${v.good} ao lava-jato`;return;
  }
 }
 if(dist(c.entity,b.door)>3.5){
  const path=city.vehicles.groundPath(c.entity,b.door);
  if(path.length){c.path=path;return;}
  cancelVehicleWashJob(city,job,'Não alcançou o lava-jato');
  return;
 }
 if(c.ridingVehicleId===v.id||c.mobilityTrip?.vehicleId===v.id)city.vehicles.releaseTrip(c,false);
 v.x=b.door.x+.35;v.y=b.door.y+.35;
 if(v.entity){v.entity.x=v.x;v.entity.y=v.y;}
 job.stage='at-shop';job.status='ready';
 v.status='Aguardando lavagem no lava-jato';
 clearWashCitizenState(c,job.id);
}

/** Handles citizen arrival and scrubbing at water shore for vehicles. */
export function arriveShoreVehicleWash(city,c){
 const v=city.vehicles?.units.get(c.shoreWashVehicleId),point=c.shoreWashPoint;
 const clear=()=>{v&&(v.washerId===c.id&&(v.washerId=null));c.shoreWashVehicleId=null;c.shoreWashPoint=null;c.shoreWashStage=null;c.shoreWashLabor=0;if(c.task==='wash-vehicle-water'){c.task=null;c.targetId=null;c.action=null;}};
 if(!v?.active||!point){clear();return;}
 if(c.shoreWashStage==='pickup'){
  if(dist(c.entity,v)>2.5){
   const path=city.vehicles.groundPath(c.entity,v);
   if(!path.length){clear();return;}
   c.path=path;return;
  }
  c.shoreWashStage='deliver';
  const path=city.vehicles.groundPath(c.entity,point);
  if((path.length||c.ridingVehicleId)&&dist(c.entity,point)>2.5){
   if(c.ridingVehicleId||c.mobilityTrip||!city.vehicles.startServiceTrip(c,v,point))c.path=path;
   c.action=`Levando ${v.good} para enxaguar na margem`;return;
  }
 }
 if(dist(c.entity,point)>2.5){
  const path=city.vehicles.groundPath(c.entity,point);
  if(path.length){c.path=path;return;}
  clear();return;
 }
 if(c.ridingVehicleId===v.id||c.mobilityTrip?.vehicleId===v.id)city.vehicles.releaseTrip(c,false);
 if(v.washerId&&v.washerId!==c.id){clear();return;}
 v.washerId=c.id;
 v.x=c.entity.x+.25;v.y=c.entity.y;
 if(v.entity){v.entity.x=v.x;v.entity.y=v.y;}
 c.shoreWashLabor=(c.shoreWashLabor||0)+1;
 c.action=`Enxaguando ${v.good} na água`;
 if(c.shoreWashLabor>=SHORE_WASH_DURATION){
  cleanVehicle(city,v,{method:'shore',soap:false,workerId:c.id,waterPoint:point});
  clear();
 }
}

/** Executes one work step for a lava-jato worker serving queued dropoffs and mobile washes. */
export function washWork(city,b,c){
 if(!b||!b.active||b.entity?.destroyed||b.type!=='vehicle_wash'||!c||c.entity?.destroyed)return false;
 const jobs=(city.vehicles.washJobs??=[]);
 const origin=citizenOrigin(city,c);
 if(c.washWorkId!=null){
  const job=jobs.find(j=>j.id===c.washWorkId);
  const v=city.vehicles.units.get(job?.vehicleId);
  if(!job||!v?.active||['completed','cancelled'].includes(job.status)||job.providerId!==b.id){
   c.washWorkId=null;return false;
  }
  if(job.status==='enroute'){
   if(!c.indoorLocation&&dist(c.entity,v)<=2.2){
    if(!job.soapTaken&&!consumeWashSoap(city,b,v)){cancelVehicleWashJob(city,job,'Sem sabão');return false;}
    job.soapTaken=true;
    if(!job.paid&&!city.transfer(job.payer,b.accountId,job.price,'Serviço: lavagem de veículo',{vehicleId:v.id,buildingId:b.id,washJobId:job.id})){
     cancelVehicleWashJob(city,job,'Pagamento recusado');return false;
    }
    job.paid=true;job.status='washing';c.path=[];v.status='Sendo lavado';
    c.action=`Lavando ${v.good} com sabão`;
    return true;
   }
   if(!c.path.length){
    const path=city.vehicles.groundPath(origin,v);
    if(!path.length){cancelVehicleWashJob(city,job,'Sem acesso ao veículo');return false;}
    c.path=path;
   }
   c.action=`Indo lavar ${v.good} no local`;
   return true;
  }
  if(job.mode==='mobile'&&dist(c.entity,v)>2.5){
   if(!c.indoorLocation&&!c.path.length){
    const path=city.vehicles.groundPath(origin,v);
    if(!path.length){cancelVehicleWashJob(city,job,'Perdeu alcance do veículo');return false;}
    c.path=path;
   }
   return true;
  }
  job.labor=(job.labor||0)+1;
  v.status=job.mode==='dropoff'?'Em lavagem no lava-jato':'Sendo lavado com sabão';
  c.action=`Lavando ${v.good} com sabão`;
  if(job.labor>=job.duration){
   cleanVehicle(city,v,{method:'vehicle_wash',soap:true,buildingId:b.id,buildingName:b.entity.properties.name,workerId:c.id,price:job.price});
   v.washerId=null;v.washJobId=null;c.washWorkId=null;
   job.status='completed';job.completedAt=city.minute;
  }
  return true;
 }

 const readyJob=jobs.find(j=>j.providerId===b.id&&!j.workerId&&(j.status==='ready'||(j.status==='washing'&&j.mode==='mobile')));
 if(readyJob){
  const v=city.vehicles.units.get(readyJob.vehicleId);
  if(!v?.active||v.scrapped||(v.washerId&&v.washerId!==c.id)){cancelVehicleWashJob(city,readyJob,'Veículo indisponível');return false;}
  if(readyJob.mode==='dropoff'&&dist(v,b.door)>4.5){cancelVehicleWashJob(city,readyJob,'Veículo saiu do lava-jato');return false;}
  if(!readyJob.soapTaken&&!consumeWashSoap(city,b,v))return false;
  readyJob.soapTaken=true;
  if(!readyJob.paid&&!city.transfer(readyJob.payer,b.accountId,readyJob.price,'Serviço: lavagem de veículo',{vehicleId:v.id,buildingId:b.id,washJobId:readyJob.id})){
   cancelVehicleWashJob(city,readyJob,'Saldo insuficiente');return false;
  }
  readyJob.paid=true;readyJob.workerId=c.id;readyJob.status='washing';
  c.washWorkId=readyJob.id;v.washerId=c.id;
  if(readyJob.mode==='mobile'&&dist(origin,v)>2.2){
   const path=city.vehicles.groundPath(origin,v);
   if(path.length)c.path=path;
  }
  v.status='Em lavagem no lava-jato';
  c.action=`Lavando ${v.good} com sabão`;
  return true;
 }

 if(!hasWashSoap(b))return false;
 const candidates=[...city.vehicles.units.values()]
  .filter(v=>freeWashVehicle(v)&&dirtVisual(v).level>=28&&(!v.boatClass||!isAfloat(city,v)))
  .map(v=>({v,level:dirtVisual(v).level,payer:v.possessorAccountId||v.ownerAccountId,price:vehicleWashQuote(city,v)}))
  .filter(item=>item.payer&&accountBalance(city,item.payer)>=item.price)
  .sort((a,z)=>z.level-a.level);
 for(const {v,price,payer} of candidates){
  const nearDoor=dist(v,b.door)<=4.5;
  const path=nearDoor?[]:city.vehicles.groundPath(origin,v);
  if(!nearDoor&&!path.length)continue;
  const job=requestVehicleWash(city,v.id,b.id,null,{mode:nearDoor?'dropoff':'mobile',payer,minDirt:28});
  if(!job)continue;
  job.workerId=c.id;c.washWorkId=job.id;v.washerId=c.id;
  if(nearDoor||dist(origin,v)<=2.2){
   if(!consumeWashSoap(city,b,v)){cancelVehicleWashJob(city,job,'Sem sabão');return false;}
   job.soapTaken=true;
   if(!city.transfer(payer,b.accountId,price,'Serviço: lavagem de veículo',{vehicleId:v.id,buildingId:b.id,washJobId:job.id})){
    cancelVehicleWashJob(city,job,'Saldo insuficiente');return false;
   }
   job.paid=true;job.status='washing';v.status='Sendo lavado com sabão';
   c.action=`Lavando ${v.good} com sabão`;
  }else{
   job.status='enroute';c.path=path;v.status='Aguardando equipe de lavagem';
   c.action=`Indo lavar ${v.good} no local`;
  }
  return true;
 }
 return false;
}

/** Keeps open wash jobs, workers and client deliveries consistent across deaths, job changes and closures. */
export function reconcileVehicleWashJobs(city){
 const jobs=city.vehicles?.washJobs;
 if(Array.isArray(jobs)){
  for(const job of jobs){
   if(['completed','cancelled'].includes(job.status))continue;
   const b=city.building(job.providerId),v=city.vehicles?.units.get(job.vehicleId);
   if(!b?.active||b.entity?.destroyed||!v?.active||v.scrapped){
    cancelVehicleWashJob(city,job,'Empresa ou veículo indisponível');
    continue;
   }
   if(job.workerId!=null){
    const w=city.society?.citizen?.(job.workerId);
    const activeWorker=Boolean(w&&!w.entity?.destroyed&&!w.dead&&(w.jobId===b.id||w.id===b.ownerId)&&w.task==='work'&&w.washWorkId===job.id);
    if(!activeWorker){
     if(w?.washWorkId===job.id)w.washWorkId=null;
     if(v.washerId===job.workerId)v.washerId=null;
     job.workerId=null;
     if(job.status==='enroute')cancelVehicleWashJob(city,job,'Lavador interrompeu deslocamento');
     else if(job.mode==='dropoff')job.status='ready';
    }
   }
   if(job.status==='awaiting-dropoff'&&job.clientId!=null){
    const client=city.society?.citizen?.(job.clientId);
    if(!client||client.entity?.destroyed||client.dead||client.custody||client.task!=='wash-delivery'||client.washDeliveryJobId!==job.id){
     cancelVehicleWashJob(city,job,'Cliente desistiu da entrega');
    }
   }
  }
 }
 for(const c of city.citizens){
  if(c.shoreWashVehicleId!=null&&(c.entity?.destroyed||c.dead||c.custody||c.task!=='wash-vehicle-water')){
   const v=city.vehicles?.units.get(c.shoreWashVehicleId);
   if(v&&v.washerId===c.id)v.washerId=null;
   c.shoreWashVehicleId=null;c.shoreWashPoint=null;c.shoreWashStage=null;c.shoreWashLabor=0;
  }
 }
}
