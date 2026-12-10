import {canFarmVertically} from './city_farm_layout.js';
import {economicPolicy} from './city_economic_policies.js';
import {returnCompanyUniforms} from './city_company_uniforms.js';
import {INDUSTRIES} from './city_industries.js';
import {businessStartupCapital} from './city_business_startup.js';
export const OFFICE_BUSINESSES=new Set(['legal_office','council_oversight_office','newsroom','research_institute','publisher','bank','builder','carrier','lamp_service','cleaner','clinic','library','clothing_store','thrift_store','pharmacy','sports_shop','market','greengrocer','bakery','restaurant','school','cycle_shop','cycle_workshop','bicycle_rental','domestic_trader','import_exporter','laundromat','barber','repair_shop','gym']);
export const OFFICE_ONLY_TYPES=new Set(['legal_office','council_oversight_office','newsroom','research_institute','publisher','bank']);
// Extraction, cultivation and waterfront assembly retain their dedicated sites.
// A shared industrial floor houses a complete processing firm, including its stock.
export const INDUSTRIAL_BUSINESSES=new Set(['botanical_processor','bakery','mill',...Object.entries(INDUSTRIES).filter(([type,spec])=>!OFFICE_ONLY_TYPES.has(type)&&!['shipyard','charcoal'].includes(type)&&Object.keys(spec.inputs).length&&Object.keys(spec.outputs).length).map(([type])=>type)]);
const sharedTowerTypes=new Set(['office_tower','farm_tower','industrial_tower']);
export const AGRICULTURAL_BUSINESSES=new Set(['fiber_farm','herb_farm']);
export function acceptsSharedBusiness(tower,type,crop=null){return tower?.type==='farm_tower'?type==='farm'&&canFarmVertically(crop)||AGRICULTURAL_BUSINESSES.has(type):tower?.type==='industrial_tower'?INDUSTRIAL_BUSINESSES.has(type):tower?.type==='office_tower'&&OFFICE_BUSINESSES.has(type);}
export function industrialOperatingCapital(city,type){return city.currency.price(type==='cycle_assembler'?600000:['bearing_factory','frame_factory','deck_factory','tire_factory','chain_factory','safety_equipment','saddle_factory','ropeworks','sailmaker','marine_fittings','marine_lumberyard','mast_factory'].includes(type)?180000:60000);}
const industrialInputs=type=>type==='bakery'?{trigo:2}:type==='mill'?{girassol:1}:INDUSTRIES[type]?.inputs||{};
export function industrialSpaceDemand(city){
 const firms=city.economy.businesses,towers=firms.filter(b=>b.type==='industrial_tower'),projects=city.development.projects.filter(p=>!p.cancelled&&p.status!=='completed');
 const vacant=towers.reduce((n,tower)=>n+officeFloors(city,tower).filter(f=>!f.tenantId&&f.units.length&&f.units.every(u=>u.forRent)).length,0),planned=projects.filter(p=>p.type==='industrial_tower').reduce((n,p)=>n+(p.floors||3),0);
 const types=[...new Set(city.economy.demands.filter(d=>d.score>=30&&INDUSTRIAL_BUSINESSES.has(d.type)&&!firms.some(b=>b.type===d.type)&&!projects.some(p=>p.type===d.type)&&Object.entries(industrialInputs(d.type)).every(([good,quantity])=>firms.some(b=>(b.inventory?.[good]||0)>=quantity||b.type==='farm'&&b.crop===good||Object.hasOwn(INDUSTRIES[b.type]?.outputs||{},good)||b.type==='mill'&&good==='oleo'||b.type==='bakery'&&good==='pao'))).map(d=>d.type))];
 const needed=types.length,missing=needed>=2||towers.length?Math.max(0,needed-vacant-planned):0;
 return {vacant,planned,needed,missing,types};
}
export function officeSpaceDemand(city){
 const firms=city.economy.businesses,towers=firms.filter(b=>b.type==='office_tower'),vacant=towers.reduce((n,b)=>n+officeFloors(city,b).filter(f=>!f.tenantId&&f.units.length&&f.units.every(u=>u.forRent)).length,0);
 const researchTarget=city.politics.getResearch().demand().required||1;
 const missingFirms=[...OFFICE_ONLY_TYPES].reduce((n,type)=>n+Math.max(0,(type==='research_institute'?researchTarget:1)-firms.filter(b=>b.type===type).length),0);
 const headquarters=city.politics.parties.filter(p=>p.active).length;
 const projects=city.development.projects.filter(p=>p.type==='office_tower'&&!p.cancelled&&p.status!=='completed'),planned=projects.reduce((n,p)=>n+(p.floors||3),0),needed=missingFirms+headquarters;
 return {vacant,planned,needed,missing:Math.max(0,needed-vacant-planned),missingFirms,headquarters};
}
export function ownsOfficeTower(tower,founder){
 if(!tower||!founder||tower.municipal)return false;
 if(tower.equityShares?.length)return (tower.equityShares.find(s=>s.accountId===founder.accountId)?.points||0)>5000;
 return tower.units.length>0&&tower.units.every(u=>u.ownerId===founder.accountId||u.ownerId===tower.accountId&&tower.ownerId===founder.id);
}
export function officeFloors(city,tower){
 const rows=Array.from({length:tower.floors},(_,floor)=>({floor,units:[],tenantId:null,tenant:undefined,rent:0}));
 for(const unit of tower.units){const row=Number.isInteger(unit.z)?rows[unit.z]:null;if(!row)continue;row.units.push(unit);row.rent+=unit.rent;if(!row.tenantId&&unit.occupantId&&unit.occupantId!==tower.accountId)row.tenantId=unit.occupantId;}
 for(const row of rows)row.tenant=city.accounts.get(row.tenantId);
 return rows;
}
// Scoped to one synchronous founding search, which ends on the first lease.
// Do not retain this snapshot across rentals, ownership changes or later ticks.
export function prepareOfficeSearch(city){
 const towers=city.economy.businesses.filter(b=>b.type==='office_tower'),floors=new Map(towers.map(t=>[t.id,officeFloors(city,t)])),vacantFloors=new Map(towers.map(t=>[t.id,floors.get(t.id).filter(f=>!f.tenantId&&f.units.every(u=>u.forRent))]));
 return {towers,floors,vacantFloors,ownership:new Map(),vacant:towers.reduce((n,t)=>n+vacantFloors.get(t.id).length,0),reserved:city.politics.parties.filter(p=>p.active&&p.headquarters?.kind!=='office').length};
}
function searchOwnsOffice(tower,founder,search){
 if(!search)return ownsOfficeTower(tower,founder);
 let owned=search.ownership.get(founder.accountId);if(!owned)search.ownership.set(founder.accountId,owned=new Map());
 if(!owned.has(tower.id))owned.set(tower.id,ownsOfficeTower(tower,founder));return owned.get(tower.id);
}
export function setupOfficeTower(city,tower){if(!sharedTowerTypes.has(tower.type))return;for(const u of tower.units){if(u.occupantId&&u.occupantId!==tower.accountId)continue;u.occupantId=null;u.tenantId=null;u.forSale=false;u.forRent=true;}tower.officeLeases??=[];}
function officeFloorRent(city,tower,floor,founder,search=null){return searchOwnsOffice(tower,founder,search)?0:Math.max(city.currency.price(100),Math.round(floor.rent*(tower.municipal?1-economicPolicy(city,'municipalRentDiscount'):1)));}
export function officeStartupCost(city,founder,search=null,type=null){if(type&&!OFFICE_BUSINESSES.has(type))return Infinity;let best=Infinity;for(const tower of search?.towers||city.economy.businesses)if(tower.type==='office_tower')for(const floor of search?.vacantFloors.get(tower.id)||officeFloors(city,tower))if(floor.units.length&&(search||!floor.tenantId&&floor.units.every(u=>u.forRent)))best=Math.min(best,businessStartupCapital(city,type)+officeFloorRent(city,tower,floor,founder,search));return best;}
export function createMunicipalOffice(city,tower,floor,type,budget=0,crop=null,{essentialChain=false}={}){
 const spec=city.buildingTypes[type],row=officeFloors(city,tower).find(r=>r.floor===floor);if(!tower?.active||!acceptsSharedBusiness(tower,type,crop)||!spec||!row||row.tenantId||!row.units.length||!row.units.every(u=>u.forRent))return null;
 const rent=tower.municipal?0:Math.max(city.currency.price(100),row.rent);
 if(city.treasury<city.fiscal.reserve()+budget+rent)return null;
 const entity=city.createEntity({x:tower.entity.x,y:tower.entity.y,properties:{name:city.life.buildingName(spec.label),species:'city-building',render:{color:spec.color,style:type}}});
 const b={id:entity.id,entity,type,essentialChain,constructionKind:'building',rotation:tower.rotation,width:tower.width,depth:tower.depth,floors:tower.floors,color:spec.color,condition:100,units:[],balance:0,jobs:spec.jobs||2,wage:5,stock:0,workers:[],terrain:tower.terrain,door:{...tower.door},accessPath:tower.accessPath,officeTenantOf:tower.id,officeFloor:floor};
 city.reputation.setup(b);city.economy.setupBuilding(b);if(tower.type==='farm_tower'||tower.type==='industrial_tower')b.inventoryCapacity=Math.max(160,b.width*b.depth*16);if(tower.type==='industrial_tower')b.jobs=spec.jobs??2;b.accountId=`business:${b.id}`;entity.properties.cityBuilding=b;city.accounts.set(b.accountId,b);city.buildings.push(b);city.buildingsById.set(b.id,b);
 for(const source of row.units){const u={...source,id:`office:${b.id}:${source.x}:${source.y}:${floor}`,buildingId:b.id,ownerId:tower.accountId,tenantId:null,occupantId:b.accountId,rent:0,price:0,forSale:false,forRent:false,homeId:null,activityReservedIds:[]};b.units.push(u);city.units.set(u.id,u);source.occupantId=b.accountId;source.forRent=false;}
 city.economy.activateMunicipalBusiness(b,budget,crop);
 if(rent){city.transfer('treasury',tower.accountId,rent,'Primeiro aluguel empresarial',{buildingId:tower.id,tenantBuildingId:b.id,floor});city.recordBusinessRevenue(tower,rent);}
 const lease={buildingId:b.id,floor,rent,ownerOccupied:!!tower.municipal,startedAt:city.minute,lastPaidAt:city.minute,arrears:0,missedDays:0,status:'active'};tower.officeLeases??=[];tower.officeLeases.push(lease);b.officeLease=lease;
 city.sanitation.setupBuilding(b);city.sanitation.setupBusinessRooms(b);for(const u of b.units){const original=row.units.find(x=>x.x===u.x&&x.y===u.y);if(original)original.roomType=u.roomType;}tower.layoutRevision=(tower.layoutRevision||0)+1;city.structureRevision++;return b;
}
export function rentOffice(city,towerId,floor,type,founderId,crop=null,options={}){
 const tower=city.building(towerId),founder=city.society.citizen(founderId),spec=city.buildingTypes[type];
 if(!tower?.active||tower.entity.destroyed||!acceptsSharedBusiness(tower,type,crop)||!founder||!city.politics.canOwnBusiness(founder)||!spec)return city.fail('Empresarial, atividade ou responsável indisponível.');
 const row=officeFloors(city,tower).find(f=>f.floor===floor);if(!row||row.tenantId||!row.units.length||!row.units.every(u=>u.forRent))return city.fail('Andar indisponível para locação.');
 const own=ownsOfficeTower(tower,founder),rent=officeFloorRent(city,tower,row,founder),minimumCapital=tower.type==='industrial_tower'?Math.max(businessStartupCapital(city,type),industrialOperatingCapital(city,type)):businessStartupCapital(city,type),capital=Math.max(minimumCapital,Number.isSafeInteger(options.capital)&&options.capital>=0?options.capital:minimumCapital);if(founder.balance<rent+capital)return city.fail('Saldo insuficiente para primeiro aluguel e capital de operação.');
 const entity=city.createEntity({x:tower.entity.x,y:tower.entity.y,properties:{name:city.life.buildingName(spec.label),species:'city-building',render:{color:spec.color,style:type}}});
 const b={id:entity.id,entity,type,constructionKind:'building',rotation:tower.rotation,width:tower.width,depth:tower.depth,floors:tower.floors,color:spec.color,condition:100,units:[],balance:0,jobs:spec.jobs||2,wage:5,stock:0,workers:[],terrain:tower.terrain,door:{...tower.door},accessPath:tower.accessPath,officeTenantOf:tower.id,officeFloor:floor};
 city.reputation.setup(b);city.economy.setupBuilding(b);if(tower.type==='farm_tower'||tower.type==='industrial_tower')b.inventoryCapacity=Math.max(160,b.width*b.depth*16);if(tower.type==='industrial_tower')b.jobs=spec.jobs??2;b.accountId=`business:${b.id}`;entity.properties.cityBuilding=b;city.accounts.set(b.accountId,b);city.buildings.push(b);city.buildingsById.set(b.id,b);
 for(const source of row.units){const u={...source,id:`office:${b.id}:${source.x}:${source.y}:${floor}`,buildingId:b.id,ownerId:tower.accountId,tenantId:null,occupantId:b.accountId,rent:0,price:0,forSale:false,forRent:false,homeId:null,activityReservedIds:[]};b.units.push(u);city.units.set(u.id,u);source.occupantId=b.accountId;source.forRent=false;}
 if(rent)city.transfer(founder.accountId,tower.accountId,rent,'Primeiro aluguel empresarial',{buildingId:tower.id,tenantBuildingId:b.id,floor});if(rent)city.recordBusinessRevenue(tower,rent);city.economy.activateBusiness(b,founder,crop,true,{capital});
 const lease={buildingId:b.id,floor,rent,ownerOccupied:own,startedAt:city.minute,lastPaidAt:city.minute,arrears:0,missedDays:0,status:'active'};tower.officeLeases??=[];tower.officeLeases.push(lease);b.officeLease=lease;city.sanitation.setupBuilding(b);city.sanitation.setupBusinessRooms(b);for(const u of b.units){const original=row.units.find(x=>x.x===u.x&&x.y===u.y);if(original)original.roomType=u.roomType;}tower.layoutRevision=(tower.layoutRevision||0)+1;city.structureRevision++;
 city.log(`${b.entity.properties.name} ${own?'ocupou seu próprio':'alugou o'} ${floor+1}º andar de ${tower.entity.properties.name}.`,'business',[founder.id],{kind:'office-lease',buildingId:tower.id,tenantBuildingId:b.id,floor,rent,ownerOccupied:own});return b;
}
export function rentAvailableOffice(city,type,founder,{ownOnly=false,search=null}={}){
 if(!OFFICE_BUSINESSES.has(type))return null;
 const towers=(search?.towers||city.economy.businesses).filter(b=>b.type==='office_tower'&&(!ownOnly||searchOwnsOffice(b,founder,search))).sort((a,b)=>Number(searchOwnsOffice(b,founder,search))-Number(searchOwnsOffice(a,founder,search)));
 // Keep enough vacant floors for parties that still have only a provisional
 // town-hall desk. Otherwise ordinary firms can consume every initial seat.
 const vacant=search&&!ownOnly?search.vacant:towers.reduce((n,b)=>n+(search?search.vacantFloors.get(b.id).length:officeFloors(city,b).filter(f=>!f.tenantId&&f.units.every(u=>u.forRent)).length),0),reserved=search?.reserved??city.politics.parties.filter(p=>p.active&&p.headquarters?.kind!=='office').length;
 if(vacant<=reserved)return null;
 for(const tower of towers)for(const floor of search?.vacantFloors.get(tower.id)||officeFloors(city,tower))if((search||!floor.tenantId&&floor.units.every(u=>u.forRent))&&founder.balance>=officeFloorRent(city,tower,floor,founder,search)+businessStartupCapital(city,type)){const b=rentOffice(city,tower.id,floor.floor,type,founder.id);if(b)return b;}
 return null;
}
export function industrialStartupCost(city,founder,type,{capital=industrialOperatingCapital(city,type)}={}){
 if(!INDUSTRIAL_BUSINESSES.has(type))return Infinity;
 capital=Math.max(businessStartupCapital(city,type),industrialOperatingCapital(city,type),Number.isSafeInteger(capital)&&capital>=0?capital:0);
 let best=Infinity;
 for(const tower of city.economy.businesses)if(tower.type==='industrial_tower')for(const floor of officeFloors(city,tower))if(!floor.tenantId&&floor.units.length&&floor.units.every(u=>u.forRent)){
  const rent=ownsOfficeTower(tower,founder)?0:Math.max(city.currency.price(100),Math.round(floor.rent*(tower.municipal?1-economicPolicy(city,'municipalRentDiscount'):1)));
  best=Math.min(best,rent+capital);
 }
 return best;
}
export function rentAvailableIndustry(city,type,founder,{capital=industrialOperatingCapital(city,type)}={}){
 if(!INDUSTRIAL_BUSINESSES.has(type))return null;
 capital=Math.max(businessStartupCapital(city,type),industrialOperatingCapital(city,type),Number.isSafeInteger(capital)&&capital>=0?capital:0);
 const towers=city.economy.businesses.filter(b=>b.type==='industrial_tower').sort((a,b)=>Number(ownsOfficeTower(b,founder))-Number(ownsOfficeTower(a,founder))||a.id-b.id);
 for(const tower of towers)for(const floor of officeFloors(city,tower))if(!floor.tenantId&&floor.units.length&&floor.units.every(u=>u.forRent)){
  const rent=ownsOfficeTower(tower,founder)?0:Math.max(city.currency.price(100),Math.round(floor.rent*(tower.municipal?1-economicPolicy(city,'municipalRentDiscount'):1)));
  if(founder.balance<rent+capital)continue;
  const firm=rentOffice(city,tower.id,floor.floor,type,founder.id,null,{capital});if(firm)return firm;
 }
 return null;
}
export function collectOfficeRents(city){
 for(const tower of city.buildings.filter(b=>sharedTowerTypes.has(b.type)&&!b.entity.destroyed))for(const lease of tower.officeLeases||[]){if(lease.status!=='active'||lease.lastPaidAt===city.minute)continue;const firm=city.building(lease.buildingId);if(!firm?.active||firm.entity.destroyed){endOfficeLease(city,tower,lease,'Empresa encerrada');continue;}const amount=lease.rent+lease.arrears;if(city.transfer(firm.accountId,tower.accountId,amount,'Aluguel empresarial',{buildingId:tower.id,tenantBuildingId:firm.id,floor:lease.floor})){firm.totalExpenses+=amount;city.recordBusinessRevenue(tower,amount);lease.arrears=0;lease.missedDays=0;lease.lastPaidAt=city.minute;}else{lease.arrears+=lease.rent;lease.missedDays++;if(lease.missedDays>=3)endOfficeLease(city,tower,lease,'Despejo por falta de pagamento');}}
}
export function endOfficeLease(city,tower,lease,reason){
 if(lease.status!=='active')return;lease.status='ended';lease.endedAt=city.minute;lease.reason=reason;const b=city.building(lease.buildingId)||city.buildings.find(b=>b.id===lease.buildingId);
 for(const u of tower.units.filter(u=>u.z===lease.floor&&u.occupantId===b?.accountId)){u.occupantId=null;u.forRent=true;}
 if(b){
  for(const c of city.citizens)returnCompanyUniforms(city,c,b.id);
  for(const id of [...b.workers]){const c=city.society.citizen(id);if(c)city.economy.leaveJob(c,reason);}
  for(const shipment of city.logistics.shipments)if(shipment.seller===b||shipment.buyer===b)city.logistics.cancel(shipment);for(const c of city.citizens)if(c.targetId===b.id){c.task=null;c.targetId=null;c.path=[];}const recipient=city.society.citizen(b.ownerId)?.accountId||'treasury';if(b.balance>0)city.transfer(b.accountId,recipient,b.balance,'Liquidação de empresa locatária',{buildingId:b.id});for(const [good,quantity] of Object.entries(b.inventory||{})){if(quantity>0){city.economy.lost[good]=(city.economy.lost[good]||0)+quantity;city.publications.loseStock(b,good,quantity);city.vehicles.loseStock(b,good,quantity);b.inventory[good]=0;}}const owner=city.society.citizen(b.ownerId);if(owner)owner.businessIds=owner.businessIds.filter(id=>id!==b.id);b.active=false;b.entity.destroyed=true;
 }
 city.log(`${tower.entity.properties.name}: ${reason}.`,'business',[],{kind:'office-lease-ended',buildingId:tower.id,tenantBuildingId:lease.buildingId,floor:lease.floor});
}

/** Public administrative offices and essential institutions reuse completed shared premises. */
export function openPublicOffice(city,type){
 if(!OFFICE_ONLY_TYPES.has(type))return null;
 if(type==='council_oversight_office'){const existing=city.buildings.find(b=>b.type===type&&b.active&&!b.entity.destroyed);if(existing)return existing;}
 const essential=['council_oversight_office','research_institute'].includes(type),budget=city.currency.price(type==='bank'?2000000:100000);
 if(city.treasury<city.welfare.conditions().reserve+budget)return null;
 const towers=city.economy.businesses.filter(b=>b.type==='office_tower'&&(b.municipal||type==='research_institute')&&b.active&&!b.entity.destroyed).sort((a,b)=>Number(!!b.municipal)-Number(!!a.municipal)||a.id-b.id);
 const vacant=towers.flatMap(tower=>officeFloors(city,tower).filter(row=>!row.tenantId&&row.units.length&&row.units.every(u=>u.forRent)).map(row=>({tower,floor:row.floor})));
 const partyReserve=city.politics.parties.filter(p=>p.active&&p.headquarters?.kind!=='office').length;
 const slot=vacant.length>(essential?0:partyReserve)?vacant[0]:null;
 return slot?createMunicipalOffice(city,slot.tower,slot.floor,type,budget,null,{essentialChain:type==='research_institute'}):null;
}
