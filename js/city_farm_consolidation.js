import {canFarmVertically} from './city_farm_layout.js';
import {officeFloors,ownsOfficeTower} from './city_offices.js?v=office-demand-rollout-1';
import {economicPolicy} from './city_economic_policies.js';
import {equityShares} from './city_equity.js';
import {inventoryFree} from './city_inventory.js';

const pending=p=>!p.cancelled&&p.status!=='completed';
function autonomousOwner(city,farm){
 const owner=city.society.citizen(farm.ownerId),municipal=city.fiscal.municipal(farm);
 if(municipal?city.mayorCampaign?.mode==='play':!owner||owner.playerManaged||owner.playerControlled||!city.politics.canOwnBusiness(owner))return null;
 const titles=new Set(['treasury',farm.accountId,...(owner?[owner.accountId]:[])]);
 if(!municipal)titles.delete('treasury');
 if(!farm.units.length||farm.units.some(u=>!titles.has(u.ownerId)||u.tenantId||u.playerFurniture?.length))return null;
 if(equityShares(city,farm).some(s=>s.accountId!==(municipal?'treasury':owner.accountId)))return null;
 const lot=city.development.plots.find(p=>p.id===farm.plotId);
 if(!lot||!titles.has(lot.ownerId))return null;
 return {owner,municipal,accountId:municipal?'treasury':owner.accountId,lot};
}
/** Drain existing crops and deliveries before changing the farm's address. */
export function farmRelocationReady(city,farm){
 return !(farm.fields||[]).some(f=>f.plantedAt!=null||f.labor>0)
  &&!Object.values(farm.incoming||{}).some(q=>q>0)
  &&!Object.values(farm.worldIncoming||{}).some(q=>q>0)
  &&!Object.values(farm.importIncoming||{}).some(q=>q>0)
  &&!city.logistics.shipments.some(s=>!['delivered','cancelled'].includes(s.status)&&(s.seller===farm||s.buyer===farm||s.sellerId===farm.id||s.buyerId===farm.id))
  &&!city.gigs.jobs.some(j=>j.buildingId===farm.id&&['open','working'].includes(j.status))
  &&!city.sanitation.jobs.some(j=>j.buildingId===farm.id&&!['completed','cancelled'].includes(j.status))
  &&![...(farm.feces?.values()||[])].some(p=>p.amount>0);
}
function sourceEligible(city,farm,projectId=null){
 return farm?.active&&!farm.entity.destroyed&&farm.type==='farm'&&!farm.officeTenantOf&&farm.constructionKind==='open-air'&&canFarmVertically(farm.crop)
  &&!city.development.projects.some(p=>p.id!==projectId&&pending(p)&&p.buildingId===farm.id)&&autonomousOwner(city,farm);
}
function releaseReservation(city,project){
 const tower=city.building(project.targetTowerId),farm=city.building(project.buildingId);
 let changed=false;
 for(const unit of tower?.units||[])if(unit.farmRelocationReservation===project.id){
  delete unit.farmRelocationReservation;changed=true;
  if(unit.occupantId===project.sourceFarmAccountId){unit.occupantId=null;unit.forRent=true;}
 }
 if(farm?.farmRelocationProjectId===project.id){delete farm.farmRelocationProjectId;delete farm.farmRelocationWaiting;changed=true;}
 const rent=city.accounts.get(project.rentAccountId)?.balance||0;
 if(rent)city.transfer(project.rentAccountId,city.accounts.has(project.accountId)?project.accountId:'treasury',rent,'Estorno do aluguel reservado para mudança agrícola',{projectId:project.id});
 return changed;
}
function recoverRelocationStone(city,project){
 const quantity=project.inventory?.pedra||0;if(!quantity)return;
 const hall=city.buildings.find(b=>b.type==='townhall'&&!b.entity.destroyed),recovered=hall?Math.min(quantity,Math.floor(inventoryFree(hall))):0;
 if(recovered){
  city.resources?.moveLots(project,hall,'pedra',recovered);hall.inventory.pedra+=recovered;
  city.economy.recordGoods('construction-salvage','pedra',recovered,project.id,hall.id);
 }
 const lost=quantity-recovered;if(lost){city.economy.lost.pedra=(city.economy.lost.pedra||0)+lost;city.economy.recordGoods('construction-salvage-lost','pedra',lost,project.id,null);}
 project.inventory.pedra=0;
}
/** Reservations survive saved games and are released when their contract ends. */
export function cleanupFarmRelocations(city){
 let changed=false;
 for(const project of city.development.projects.filter(p=>p.farmRelocation)){
  if(pending(project)&&(!sourceEligible(city,city.building(project.buildingId),project.id)||!city.building(project.targetTowerId)?.active)){
   project.cancelled=true;project.active=false;project.status='cancelled';
  }
  if(project.cancelled){
   for(const shipment of city.logistics.shipments)if(shipment.buyer===project&&!['delivered','cancelled'].includes(shipment.status))city.logistics.cancel(shipment);
   recoverRelocationStone(city,project);
   for(const accountId of [project.feeAccountId,project.materialAccountId]){const balance=city.accounts.get(accountId)?.balance||0;if(balance)city.transfer(accountId,city.accounts.has(project.accountId)?project.accountId:'treasury',balance,'Estorno da mudança agrícola cancelada',{projectId:project.id});}
  }
  if(!pending(project))changed=releaseReservation(city,project)||changed;
 }
 if(changed)city.structureRevision++;
}
export function investFarmConsolidation(city,rules){
 cleanupFarmRelocations(city);
 const clearOtherWaiting=()=>{for(const farm of city.economy.businesses)if(!farm.farmRelocationProjectId)delete farm.farmRelocationWaiting;};
 if(city.development.projects.some(p=>p.farmRelocation&&pending(p))){clearOtherWaiting();return null;}
 const floors=city.economy.businesses.filter(t=>t.type==='farm_tower'&&t.active&&!t.entity.destroyed).sort((a,b)=>a.id-b.id).flatMap(tower=>officeFloors(city,tower).filter(row=>!row.tenantId&&row.units.length&&row.units.every(u=>u.forRent)).map(row=>({tower,row})));
 for(const farm of city.economy.businesses){
  const ownership=sourceEligible(city,farm);if(!ownership){delete farm.farmRelocationWaiting;continue;}
  const target=floors[0];if(!target){delete farm.farmRelocationWaiting;continue;}
  const {tower,row}=target,{owner,municipal}=ownership,own=municipal&&tower.municipal||ownsOfficeTower(tower,owner);
  const rent=own?0:Math.max(city.currency.price(100),Math.round(row.rent*(tower.municipal?1-economicPolicy(city,'municipalRentDiscount'):1)));
  const cells=row.units.length,stone=Math.max(1,Math.ceil(cells/12)),fee=cells*city.currency.price(500),materialBudget=stone*city.economy.goods.pedra.price+city.currency.price(24000)+rent;
  let accountId=ownership.accountId;
  const reserve=municipal?city.welfare.conditions().reserve:city.currency.price(20000),budget=materialBudget+Math.ceil(fee*(municipal?rules.municipalMultiplier:1));
  if((city.accounts.get(accountId)?.balance||0)<budget+reserve){
   const publicBudget=materialBudget+Math.ceil(fee*rules.municipalMultiplier);
   if(municipal||city.mayorCampaign?.mode==='play'||city.treasury<city.welfare.conditions().reserve+publicBudget){delete farm.farmRelocationWaiting;continue;}
   // Pay the relocation contract directly; the farmer retains the company and
   // original land, and receives no unrestricted municipal cash.
   accountId='treasury';
  }
  const builder=city.development.selectBuilder(accountId,farm.door);if(!builder){delete farm.farmRelocationWaiting;continue;}
  farm.farmRelocationWaiting=true;
  if(!farmRelocationReady(city,farm))continue;
  const project=city.development.registerService(accountId,builder,{service:'expansion',type:'farm',farmRelocation:true,essentialChain:!!farm.essentialChain||accountId==='treasury',name:`Mudança de ${farm.entity.properties.name} para o empresarial agrícola`,buildingId:farm.id,sourceFarmAccountId:farm.accountId,targetTowerId:tower.id,targetFloor:row.floor,targetRent:rent,ownerOccupied:own,baseFloors:farm.floors,width:farm.width,depth:farm.depth,floors:1,door:{...farm.door},stone,requiredLabor:cells*2,fee});
  if(!project){delete farm.farmRelocationWaiting;continue;}
  project.rentAccountId=`farm-relocation-rent:${project.id}`;city.accounts.set(project.rentAccountId,{name:'Aluguel reservado para mudança agrícola',balance:0});
  if(rent&&!city.transfer(accountId,project.rentAccountId,rent,'Reserva do primeiro aluguel agrícola',{projectId:project.id,buildingId:tower.id})){
   project.cancelled=true;project.active=false;project.status='cancelled';delete farm.farmRelocationWaiting;cleanupFarmRelocations(city);return null;
  }
  farm.farmRelocationProjectId=project.id;
  clearOtherWaiting();
  for(const source of row.units){source.occupantId=farm.accountId;source.forRent=false;source.farmRelocationReservation=project.id;}
  if(!city.development.ensureMaterialBudget(project)){
   project.cancelled=true;project.active=false;project.status='cancelled';cleanupFarmRelocations(city);return null;
  }
  city.structureRevision++;
  return project;
 }
 return null;
}
export function completeFarmRelocation(city,project){
 const farm=city.building(project.buildingId),tower=city.building(project.targetTowerId),ownership=sourceEligible(city,farm,project.id),row=tower&&officeFloors(city,tower).find(f=>f.floor===project.targetFloor);
 if(!ownership||!tower?.active||tower.entity.destroyed||!row?.units.length||row.units.some(u=>u.farmRelocationReservation!==project.id||u.occupantId!==farm.accountId)||!farmRelocationReady(city,farm))return null;
 const oldUnits=farm.units,oldUnitIds=new Set(oldUnits.map(u=>u.id)),oldDoor={...farm.door};
 for(const c of city.citizens){
  if(c.workCell&&oldUnitIds.has(c.workCell.unitId))c.workCell=null;
  if(c.indoorLocation?.buildingId===farm.id){c.indoorLocation=null;c.workCell=null;c.path=[];c.entity.x=oldDoor.x;c.entity.y=oldDoor.y;}
  if(c.targetId===farm.id){c.path=[];c.targetId=null;c.task=null;c.furnitureUse=null;c.seated=false;}
 }
 for(const unit of oldUnits)city.units.delete(unit.id);
 for(const [id,facility]of city.sanitation.facilities)if(facility.buildingId===farm.id)city.sanitation.removeFacility(id);
 const lot=ownership.lot;lot.buildingId=null;lot.projectId=null;lot.forSale=true;lot.forRent=false;if(lot.type==='farm')lot.type=null;
 farm.entity.x=tower.entity.x;farm.entity.y=tower.entity.y;
 Object.assign(farm,{constructionKind:'building',rotation:tower.rotation,width:tower.width,depth:tower.depth,floors:tower.floors,terrain:tower.terrain,door:{...tower.door},accessPath:tower.accessPath,officeTenantOf:tower.id,officeFloor:row.floor,plotId:null});
 farm.units=row.units.map(source=>{const unit={...source,id:`office:${farm.id}:${source.x}:${source.y}:${row.floor}`,buildingId:farm.id,ownerId:tower.accountId,tenantId:null,occupantId:farm.accountId,rent:0,price:0,forSale:false,forRent:false,homeId:null,activityReservedIds:[]};delete unit.farmRelocationReservation;delete source.farmRelocationReservation;city.units.set(unit.id,unit);return unit;});
 city.sanitation.setupBuilding(farm);city.sanitation.setupBusinessRooms(farm);city.economy.setupFarm(farm);
 farm.inventoryCapacity=Math.max(farm.inventoryCapacity||0,farm.width*farm.depth*16);
 for(const unit of farm.units){const source=row.units.find(u=>u.x===unit.x&&u.y===unit.y);if(source)source.roomType=unit.roomType;}
 const lease={buildingId:farm.id,floor:row.floor,rent:project.targetRent,ownerOccupied:project.ownerOccupied,startedAt:city.minute,lastPaidAt:city.minute,arrears:0,missedDays:0,status:'active'};
 tower.officeLeases??=[];tower.officeLeases.push(lease);farm.officeLease=lease;
 if(project.targetRent){city.transfer(project.rentAccountId,tower.accountId,project.targetRent,'Primeiro aluguel empresarial',{buildingId:tower.id,tenantBuildingId:farm.id,floor:row.floor});city.recordBusinessRevenue(tower,project.targetRent);}
 delete farm.farmRelocationProjectId;delete farm.farmRelocationWaiting;
 farm.layoutRevision=(farm.layoutRevision||0)+1;farm.geometryRevision=(farm.geometryRevision||0)+1;tower.layoutRevision=(tower.layoutRevision||0)+1;city.structureRevision++;city.obstacleRevision=(city.obstacleRevision||0)+1;
 city.history.record('ownership','Fazenda transferida para andar agrícola; terreno original liberado com a mesma titularidade.',[farm.accountId,tower.accountId],{buildingId:farm.id,towerId:tower.id,floor:row.floor,plotId:lot.id,projectId:project.id});
 return farm;
}
