import {canFarmVertically,farmFootprintAllowed} from './city_farm_layout.js';
import {officeFloors,rentOffice,createMunicipalOffice,setupOfficeTower,ownsOfficeTower} from './city_offices.js?v=office-demand-rollout-1';
import {economicPolicy} from './city_economic_policies.js';
import {buildingInteriorEntrance} from './city_building_geometry.js';
import {finishBuildingOccupants} from './city_interiors.js?v=citizen-access-1';
const ownsFarm=(city,farm,accountId)=>farm.units.length&&farm.units.every(u=>u.ownerId===accountId||accountId==='treasury'&&city.fiscal.municipal(farm)&&!farm.equityShares?.some(s=>s.accountId!=='treasury')&&u.ownerId===farm.accountId);

export function farmFloorStartupCost(city,tower,row,founder){
 const own=ownsOfficeTower(tower,founder),rent=own?0:Math.max(city.currency.price(100),Math.round(row.rent*(tower.municipal?1-economicPolicy(city,'municipalRentDiscount'):1)));
 return rent+city.currency.price(20000);
}
export function rentFarmFloor(city,towerId,floor,founderId,crop){
 return rentOffice(city,towerId,floor,'farm',founderId,crop);
}
function availableFarmFloors(city,founder){
 return city.economy.businesses.filter(tower=>tower.type==='farm_tower').flatMap(tower=>officeFloors(city,tower).filter(row=>!row.tenantId&&row.units.length&&row.units.every(u=>u.forRent)).map(row=>({tower,row,own:ownsOfficeTower(tower,founder),cost:farmFloorStartupCost(city,tower,row,founder)})));
}
export function farmStartupCost(city,founder,crop){
 if(!canFarmVertically(crop))return Infinity;
 return availableFarmFloors(city,founder).reduce((best,floor)=>Math.min(best,floor.cost),Infinity);
}
export function rentAvailableFarmFloor(city,founder,crop){
 if(!canFarmVertically(crop))return null;
 const floors=availableFarmFloors(city,founder).sort((a,b)=>Number(b.own)-Number(a.own)||a.cost-b.cost);
 for(const {tower,row,cost}of floors){
  if(founder.balance<cost)continue;
  const farm=rentFarmFloor(city,tower.id,row.floor,founder.id,crop);if(farm)return farm;
 }
 return null;
}
export function createPublicFarmFloor(city,crop,budget=city.currency.price(100000),options={}){
 if(!canFarmVertically(crop)||city.treasury<city.welfare.conditions().reserve+budget)return null;
 for(const tower of city.economy.businesses.filter(t=>t.type==='farm_tower').sort((a,b)=>Number(!!b.municipal)-Number(!!a.municipal)||a.id-b.id)){
  const row=officeFloors(city,tower).find(row=>!row.tenantId&&row.units.length&&row.units.every(u=>u.forRent));
  if(row){const farm=createMunicipalOffice(city,tower,row.floor,'farm',budget,crop,options);if(farm)return farm;}
 }
 return null;
}
/** Reuse a funded outdoor farm before consuming another parcel for agricultural floors. */
export function investFarmTowerUpgrade(city,rules,{essentialChain=false}={}){
 const development=city.development;
 if(development.projects.some(p=>p.type==='farm_tower'&&!p.cancelled&&p.status!=='completed'))return null;
 if(city.economy.businesses.some(tower=>tower.type==='farm_tower'&&officeFloors(city,tower).some(row=>!row.tenantId&&row.units.length&&row.units.every(u=>u.forRent))))return null;
 for(const farm of city.economy.businesses){
  if(farm.type!=='farm'||farm.officeTenantOf||farm.constructionKind!=='open-air'||!canFarmVertically(farm.crop)||!farmFootprintAllowed(farm.width,farm.depth)||!farm.units.length||development.projects.some(p=>p.buildingId===farm.id&&!p.cancelled&&p.status!=='completed'))continue;
  const owner=city.society.citizen(farm.ownerId),accountId=city.fiscal.municipal(farm)?'treasury':farm.units[0].ownerId;
  if(farm.municipal?city.mayorCampaign?.mode==='play':!owner||owner.playerManaged||!city.politics.canOwnBusiness(owner))continue;
  if(!ownsFarm(city,farm,accountId)||!(farm.municipal?['treasury',farm.accountId].includes(accountId):[owner.accountId,farm.accountId].includes(accountId)))continue;
  const cells=farm.width*farm.depth*3,fee=cells*city.currency.price(rules.constructionFeePerCell),materials=cells*rules.stonePerCell*city.economy.goods.pedra.price;
  const reserve=accountId==='treasury'?city.welfare.conditions().reserve:city.currency.price(20000),budget=materials+Math.ceil(fee*(accountId==='treasury'?rules.municipalMultiplier:1))+city.currency.price(24000);
  if((city.accounts.get(accountId)?.balance||0)<budget+reserve)continue;
  const project=development.beginFarmTowerUpgrade(accountId,farm.id,{essentialChain});
  if(project){project.productionChain=true;development.ensureMaterialBudget(project);return project;}
 }
 return null;
}

export function beginFarmTowerUpgrade(city,accountId,buildingId,{floors=3,essentialChain=false}={},rules){
 const farm=city.building(buildingId),development=city.development;
 if(!farm||farm.entity.destroyed||farm.type!=='farm'||farm.officeTenantOf||farm.constructionKind!=='open-air'||!canFarmVertically(farm.crop)||!farmFootprintAllowed(farm.width,farm.depth)||!Number.isInteger(floors)||floors<2||floors>8||!ownsFarm(city,farm,accountId)||development.projects.some(p=>p.buildingId===farm.id&&!p.cancelled&&p.status!=='completed'))return city.fail('Escolha uma fazenda própria ao ar livre, sem árvores e sem obra em andamento.');
 const builder=development.selectBuilder(accountId,farm.door),cells=farm.width*farm.depth*floors;
 const project=development.registerService(accountId,builder,{service:'expansion',type:'farm_tower',farmTowerUpgrade:true,essentialChain:essentialChain||!!farm.essentialChain,name:`Empresarial agrícola em ${farm.entity.properties.name}`,buildingId:farm.id,plotId:farm.plotId,baseFloors:farm.floors,targetFloors:floors,floors,width:farm.width,depth:farm.depth,door:{...farm.door},stone:cells*rules.stonePerCell,requiredLabor:cells*rules.laborPerCell,fee:cells*city.currency.price(rules.constructionFeePerCell)});
 if(project){const lot=development.plots.find(p=>p.id===farm.plotId);if(lot)lot.projectId=project.id;}
 return project;
}

/** Retain the farmer's identity, stocks and crop progress while adding a landlord shell. */
export function completeFarmTowerUpgrade(city,project){
 const farm=city.building(project.buildingId);
 if(!farm||farm.entity.destroyed||farm.type!=='farm'||farm.officeTenantOf||farm.constructionKind!=='open-air'||farm.floors!==project.baseFloors||!canFarmVertically(farm.crop)||!ownsFarm(city,farm,project.accountId))return null;
 const spec=city.buildingTypes.farm_tower,entity=city.createEntity({x:farm.entity.x,y:farm.entity.y,properties:{name:city.life.buildingName(spec.label),species:'city-building',render:{color:spec.color,style:'farm_tower'}}});
 const tower={id:entity.id,entity,type:'farm_tower',essentialChain:!!(project.essentialChain||farm.essentialChain),constructionKind:'building',rotation:farm.rotation,width:farm.width,depth:farm.depth,floors:project.targetFloors,color:spec.color,condition:100,units:[],balance:0,workers:[],terrain:{...farm.terrain},door:{...farm.door},accessPath:farm.accessPath,architecture:farm.architecture,plotId:farm.plotId};
 city.reputation.setup(tower);city.economy.setupBuilding(tower);tower.accountId=`business:${tower.id}`;entity.properties.cityBuilding=tower;
 tower.active=true;tower.municipal=!!farm.municipal;tower.ownerId=farm.ownerId;tower.foundedAt=city.minute;
 city.accounts.set(tower.accountId,tower);city.buildings.push(tower);city.buildingsById.set(tower.id,tower);
 for(let z=0;z<tower.floors;z++)city.housing.addFloor(tower,z,project.accountId);
 city.sanitation.setupBuilding(tower);city.sanitation.setupBusinessRooms(tower);setupOfficeTower(city,tower);
 const ground=new Map(tower.units.filter(u=>u.z===0).map(u=>[`${u.x},${u.y}`,u])),oldUnits=farm.units;
 farm.units=oldUnits.filter(u=>ground.has(`${u.x},${u.y}`));
 for(const unit of oldUnits)if(!ground.has(`${unit.x},${unit.y}`))city.units.delete(unit.id);
 const retained=new Set(farm.units.map(u=>u.id));
 farm.fields=(farm.fields||[]).flatMap(field=>{
  const indexes=field.unitIds.map((id,index)=>retained.has(id)?index:-1).filter(i=>i>=0);if(!indexes.length)return [];
  const ratio=indexes.length/field.unitIds.length,copy={...field,unitIds:indexes.map(i=>field.unitIds[i]),area:indexes.length,yield:Math.max(1,Math.floor(field.yield*ratio)),requiredLabor:Math.ceil(field.requiredLabor*ratio),labor:field.labor*ratio};
  if(field.cellLabor){copy.cellLabor=indexes.map(i=>field.cellLabor[i]);copy.labor=copy.cellLabor.reduce((n,v)=>n+v,0);}
  if(field.harvestedCells)copy.harvestedCells=indexes.map(i=>field.harvestedCells[i]);return [copy];
 });
 farm.constructionKind='building';farm.officeTenantOf=tower.id;farm.officeFloor=0;farm.floors=tower.floors;farm.plotId=null;farm.terrain=tower.terrain;farm.layoutRevision=(farm.layoutRevision||0)+1;
 for(const unit of farm.units){const source=ground.get(`${unit.x},${unit.y}`);source.occupantId=farm.accountId;source.forRent=false;source.roomType=unit.roomType;}
 const lease={buildingId:farm.id,floor:0,rent:0,ownerOccupied:true,startedAt:city.minute,lastPaidAt:city.minute,arrears:0,missedDays:0,status:'active'};tower.officeLeases=[lease];farm.officeLease=lease;
 const owner=city.society.citizen(tower.ownerId);if(owner&&!owner.businessIds.includes(tower.id))owner.businessIds.push(tower.id);
 const lot=city.development.plots.find(p=>p.id===tower.plotId);if(lot){lot.buildingId=tower.id;lot.projectId=null;}
 const entry=buildingInteriorEntrance(tower),entryX=entry&&Math.floor(entry.x),entryY=entry&&Math.floor(entry.y);
 for(let y=tower.entity.y;y<tower.entity.y+tower.depth;y++)for(let x=tower.entity.x;x<tower.entity.x+tower.width;x++)if(x!==entryX||y!==entryY)city.occupied.add(`${x},${y}`);
 city.obstacleRevision=(city.obstacleRevision||0)+1;city.structureRevision++;tower.layoutRevision=(tower.layoutRevision||0)+1;
 finishBuildingOccupants(city,tower);
 city.history.record('ownership','Fazenda convertida em empresarial agrícola; produtor original permanece no térreo.',[farm.accountId,tower.accountId],{buildingId:tower.id,sourceBuildingId:farm.id,projectId:project.id});
 return tower;
}
