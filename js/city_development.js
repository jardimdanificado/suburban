import {beginFarmTowerUpgrade,completeFarmTowerUpgrade} from './city_farm_towers.js';
import {completeFarmRelocation,cleanupFarmRelocations} from './city_farm_consolidation.js';
import {completePlayerDemolition} from './city_player_property.js';
import {FARM_PLOT_SIZES,farmFootprintAllowed,canFarmVertically,isVerticalFarm,farmSiteType} from './city_farm_layout.js';
import {businessFloors,businessJobCapacity} from './city_business_heights.js';
import {urbanStrategy,urbanPlotSizes,urbanBusinessFloors,urbanismHourly} from './city_urbanism.js';
import {setupOfficeTower,rentOffice} from './city_offices.js?v=office-demand-rollout-1';
import {OFFICE_ONLY_TYPES} from './city_offices.js?v=office-demand-rollout-1';
import {outdoorCellReady,activityRoomReady,finishBuildingOccupants} from './city_interiors.js?v=citizen-access-1';
import {findPublicBuildingSite,acquirePublicBuildingSite} from './city_public_land.js?v=econ-fix-7';
import {INDUSTRIES} from './city_industries.js';
import {floorCells} from './city_housing.js?v=housing-reconcile-1';
import {MAX_BUILDING_SIDE,automaticBuildingSize,MIN_PLOT_CELLS} from './city_building_geometry.js';
import { chooseBuildingSite, inspectBuildingSite, findTerrainPath, flatSiteLevel, tileAt, tileHeight, canStep, ROAD_TILES, PAVED_ROAD_TILES, DIRT_ROAD_TILES, ROAD_RULES, pavePath, roadFor, wearRoad, isRoadAt, syncBuildingTerrain } from './city_terrain.js?v=entrance-retaining-clearance-1';
import { initializeInventory, inventoryFree } from './city_inventory.js';
import { ARCHITECTURE_CONTEXTS } from './city_culture.js';

const constructionDispatch = new WeakMap();
const roadAccessCache = new WeakMap();
const roadNetworkCache = new WeakMap();
const contractorForService=service=>service==='road'||service==='road-repair'?'road_paving':null;
const contractorHandles=(type,service)=>type==='builder'||type===contractorForService(service)||service==='road-repair'&&type==='road_maintenance';
const FOUNDING_ESSENTIAL_WORKS = Object.freeze([
  ['iml', 220], ['crematorium', 210], ['police_station', 105], ['courthouse', 95], ['jail', 90],
]);
const REGIONAL_RESIDENTIAL_TYPES = new Set(['residential','super_popular_housing','popular_housing','popular_luxury_housing','luxury_housing']);
export function civicMonumentFloors(type,tinyMap=false){
  if(type==='courthouse')return tinyMap?2:4;
  if(['police_station','jail','council_chamber','clinic'].includes(type))return tinyMap?2:3;
  if(['iml','crematorium','council_oversight_office','library'].includes(type))return 2;
  return 1;
}
export const DEVELOPMENT_RULES = { landPerCell: 4000, stonePerCell: 2, laborPerCell: 12, constructionFeePerCell: 12000, roadStonePerTile: 1, roadLaborPerTile: 2, roadFeePerTile: 8000, municipalMultiplier: 1.5, wearInterval: 30 * 1440, repairThreshold: 60 };
export class CityDevelopment {
  constructor(city) { this.city = city; this.plots = []; this.projects = []; this.nextPlotId = 1; this.nextProjectId = 1; this.plotOverlapBuckets = null; }
  get plotSpacing(){return urbanStrategy(this.city).spacing;}
  publicBuildingSite(type,options={}){return findPublicBuildingSite(this,type,options);}
  acquirePublicSite(site){return acquirePublicBuildingSite(this,site);}
  clientCitizen(accountId) { return accountId === 'treasury' ? this.city.economy.citizen(this.city.economy.mayorId) : this.ownerCitizen(accountId); }
  selectBuilder(clientId, door, builderId = null, {allowTerrainAccess=false,service='building'}={}) {
    if(!door||!Number.isFinite(door.x)||!Number.isFinite(door.y))return null;
    const specialist=contractorForService(service);
    const candidates=this.city.economy.businesses.filter(b => contractorHandles(b.type,service) && b.door && Number.isFinite(b.door.x)&&Number.isFinite(b.door.y) && (!builderId || b.id === builderId) && b.accountId !== clientId && (this.city.economy.connected(b, { id: `site:${door.x}:${door.y}`, door }) || allowTerrainAccess&&findTerrainPath(this.city.world,b.door,door,this.city.occupied)!==null));
    if(candidates.length<2)return candidates[0]||null;
    // A comparator can run dozens of times: count the project backlog once,
    // rather than scanning every project twice for every pair of contractors.
    const loads=new Map();for(const p of this.projects)if(!p.cancelled&&p.status!=='completed')loads.set(p.builderId,(loads.get(p.builderId)||0)+1);
    return candidates.sort((a,b)=>Number(b.type===specialist)-Number(a.type===specialist)||(clientId==='treasury'?Number(b.favorUntil>this.city.minute&&b.favoredBy===this.city.economy.mayorId)-Number(a.favorUntil>this.city.minute&&a.favoredBy===this.city.economy.mayorId):0)||(loads.get(a.id)||0)-(loads.get(b.id)||0)||this.city.reputation.providerPenalty(a)-this.city.reputation.providerPenalty(b)||a.id-b.id)[0]||null;
  }
  serviceOffers(builderId) {
    const b = this.city.building(builderId);
    if (!b?.active || !['builder','road_paving','road_maintenance'].includes(b.type)) return [];
    if(b.type==='road_paving')return[{service:'road',label:'Pavimentação de estrada',feePerCell:this.city.currency.price(DEVELOPMENT_RULES.roadFeePerTile)}];
    if(b.type==='road_maintenance')return[{service:'road-repair',label:'Manutenção de estrada',feePerCell:this.city.currency.price(2500)}];
    return [{ service: 'building', label: 'Empreendimento sob medida', feePerCell: this.city.currency.price(DEVELOPMENT_RULES.constructionFeePerCell) }, { service: 'road', label: 'Construção de estrada', feePerCell: this.city.currency.price(DEVELOPMENT_RULES.roadFeePerTile) }, { service: 'expansion', label: 'Ampliação de edifício', feePerCell: this.city.currency.price(DEVELOPMENT_RULES.constructionFeePerCell) }];
  }
  registerService(accountId, builder, details) {
    const city = this.city, owner = this.clientCitizen(accountId);
    if (!owner || !builder || !Number.isSafeInteger(details.stone) || (details.stone < 0 || details.stone === 0 && details.service !== 'demolition')) return null;
    const project = { id: `project:${this.nextProjectId++}`, accountId, ownerId: owner.id, builderId: builder.id, active: true, status: 'materials', startedAt: city.minute, cancelled: false, labor: 0, plotId: null, ...details };
    const priority=city.politics?.policy?.infrastructurePriority;
    if(accountId==='treasury' && (priority==='lamps' && project.service==='lamp'||priority==='roads' && ['road','road-repair'].includes(project.service))){project.politicalPriority=project.priority||0;project.priority=project.politicalPriority+50;}
    if(accountId==='treasury'&&['road','road-repair'].includes(project.service)){const planningSkill=city.politics?.secretaries?.find(row=>row.officeId==='urban_development')?.skill||0;if(planningSkill)project.priority=(project.priority||0)+Math.round(planningSkill*.2);}
    if(accountId==='treasury'&&['road','road-repair'].includes(project.service)){const transportSkill=city.politics?.secretaries?.find(row=>row.officeId==='transport')?.skill||0;if(transportSkill)project.priority=(project.priority||0)+Math.round(transportSkill*.15);if(city.politics?.policy?.transportPolicy==='safety')project.priority=(project.priority||0)+20;}
    initializeInventory(project, city.economy.goods, project.stone + 48);
    project.feeAccountId = `construction-fee:${project.id}`;
    city.accounts.set(project.feeAccountId, { name: `Contrato ${project.id}`, balance: 0 });
    const ordinaryFee = project.fee;
    project.fee = accountId === 'treasury' ? Math.ceil(ordinaryFee * DEVELOPMENT_RULES.municipalMultiplier) : ordinaryFee;
    const materialCost = details.stone * city.economy.goods.pedra.price;
    project.requiredBudget = project.fee + materialCost;
    const ordinaryMaterialCost = materialCost;
    if ((city.accounts.get(accountId)?.balance || 0) < project.fee + ordinaryMaterialCost) { city.accounts.delete(project.feeAccountId); return null; }
    if (!city.transfer(accountId, project.feeAccountId, project.fee, 'Reserva do serviço de construção', {projectId:project.id,buildingId:project.buildingId,essentialChain:project.essentialChain===true})) { city.accounts.delete(project.feeAccountId); return null; }
    this.projects.push(project);
    city.log(`${city.accountName(accountId)} contratou ${builder.entity.properties.name}: ${project.name}.`, 'construction', [owner.id, builder.ownerId].filter(Boolean), { kind: 'service-contracted', projectId: project.id, service: project.service, fee: project.fee, buildingIds:[builder.id], accounts:[accountId,builder.accountId] });
    return project;
  }
  roadAccessTiles(){
    const city=this.city,plotShape=this.plots.map(p=>`${p.id}:${p.x},${p.y},${p.width},${p.depth}`).join('|'),revision=`${city.world.revision||0}:${city.obstacleRevision||0}:${city.structureRevision||0}:${city.occupied.size}:${plotShape}`;
    let cached=roadAccessCache.get(this);if(cached?.revision===revision)return cached.allowed;
    const allowed=new Set();
    for(const b of city.buildings)if(!b.entity.destroyed)for(const p of b.accessPath||[]){const x=Math.floor(p.x),y=Math.floor(p.y);if(!city.occupied.has(`${x},${y}`))allowed.add(`${x},${y}`);}
    const blocked=allowed.blockedPlots=new Set();
    for(const p of this.plots)for(let y=p.y;y<p.y+p.depth;y++)for(let x=p.x;x<p.x+p.width;x++){const k=`${x},${y}`;if(!allowed.has(k))blocked.add(k);}
    roadAccessCache.set(this,{revision,allowed});
    return allowed;
  }
  roadPlotBlocked(x,y,access){return access.blockedPlots?access.blockedPlots.has(`${x},${y}`):this.plots.some(p=>x>=p.x&&y>=p.y&&x<p.x+p.width&&y<p.y+p.depth)&&!access.has(`${x},${y}`);}
  beginRoad(accountId, start, end, { builderId = null,maxTiles=Infinity,priority=0 } = {}) {
    const city=this.city;
    if(!start||!end||![start.x,start.y,end.x,end.y].every(Number.isFinite)||!(maxTiles>0))return null;
    const access=this.roadAccessTiles();
    const path=findTerrainPath(city.world,start,end,city.occupied,{extraBlocked:(x,y)=>this.roadPlotBlocked(x,y,access),allowDiagonal:false});if(path===null)return null;
    const full=[{x:Math.floor(start.x)+.5,y:Math.floor(start.y)+.5},...path];
    // Dirt roads are roads for routing, but they are still eligible for the
    // paving contract. Only paved tiles and non-road surfaces are skipped.
    const indexes=full.map((p,i)=>{const tile=tileAt(city.world,Math.floor(p.x),Math.floor(p.y));return !PAVED_ROAD_TILES.has(tile)&&roadFor(tile)!==null?i:-1;}).filter(i=>i>=0).slice(0,maxTiles);
    if(!indexes.length)return null;
    const last=indexes.at(-1),next=full[last+1],includeNext=next&&isRoadAt(city.world,Math.floor(next.x),Math.floor(next.y));
    const route=full.slice(Math.max(0,indexes[0]-1),last+1+(includeNext?1:0)),tiles=route.filter(p=>{const tile=tileAt(city.world,Math.floor(p.x),Math.floor(p.y));return !PAVED_ROAD_TILES.has(tile)&&roadFor(tile)!==null;});
    if(!tiles.length)return null;
    if(tiles.some(p=>this.roadPlotBlocked(Math.floor(p.x),Math.floor(p.y),access))||this.projects.some(p=>p.service==='road'&&!p.cancelled&&p.status!=='completed'&&p.status!=='blocked'&&p.path.some(t=>tiles.some(n=>n.x===t.x&&n.y===t.y))))return null;
    const builder=this.selectBuilder(accountId,tiles[0],builderId,{allowTerrainAccess:true,service:'road'});
    const project=this.registerService(accountId,builder,{service:'road',type:'road',name:`Estrada de ${tiles.length} células`,path:tiles,route,plotAccessTiles:route.filter(p=>access.has(`${Math.floor(p.x)},${Math.floor(p.y)}`)).map(p=>`${Math.floor(p.x)},${Math.floor(p.y)}`),door:{...tiles[0]},priority,stone:tiles.length*DEVELOPMENT_RULES.roadStonePerTile,requiredLabor:tiles.length*DEVELOPMENT_RULES.roadLaborPerTile,fee:tiles.length*city.currency.price(DEVELOPMENT_RULES.roadFeePerTile)});
    if(project){project.requiredBudget=project.fee+project.stone*city.economy.goods.pedra.price;project.targetDoor={...end};}
    return project;
  }
  beginFarmTowerUpgrade(accountId,buildingId,options={}){return beginFarmTowerUpgrade(this.city,accountId,buildingId,options,DEVELOPMENT_RULES);}
  beginExpansion(accountId, buildingId, { floors = 1, builderId = null, essentialChain = false } = {}) {
    const b = this.city.building(buildingId);
    if(isVerticalFarm(b)&&!canFarmVertically(b.crop))return null;
    const publicFarmTower=b?.type==='farm_tower'&&accountId==='treasury'&&this.city.fiscal.municipal(b)&&!b.equityShares?.some(s=>s.accountId!=='treasury');
    if (!b || b.floors+floors>Math.max(2,Math.min(b.width,b.depth)*2) || b.constructionKind !== 'building' || !Number.isInteger(floors) || floors < 1 || b.floors + floors > 12 || !b.units.every(u => u.ownerId === accountId||publicFarmTower&&u.ownerId===b.accountId) || this.projects.some(p => p.buildingId === buildingId && p.service === 'expansion' && !p.cancelled && p.status !== 'completed')) return null;
    const builder = this.selectBuilder(accountId, b.door, builderId), cells = b.width * b.depth * floors;
    const project = this.registerService(accountId, builder, { service: 'expansion', type: b.type, essentialChain:essentialChain||!!b.essentialChain, name: `Ampliação de ${b.entity.properties.name}`, buildingId, plotId: b.plotId, baseFloors: b.floors, floors, targetFloors: b.floors + floors, door: { ...b.door }, stone: cells * DEVELOPMENT_RULES.stonePerCell, requiredLabor: cells * DEVELOPMENT_RULES.laborPerCell, fee: cells * this.city.currency.price(DEVELOPMENT_RULES.constructionFeePerCell) });
    const lot = this.plots.find(p => p.id === b.plotId); if (project && lot) lot.projectId = project.id;
    return project;
  }
  completeService(project) {
    const city = this.city;
    if (project.paused || project.status === 'completed' || project.cancelled || project.inventory.pedra < project.stone || project.labor < project.requiredLabor) return null;
    let result;
    if (project.service === 'lamp') {
      result = city.lighting.completePost(project);
      if (!result) { project.status = 'blocked'; project.error = 'Local do poste indisponível.'; return null; }
    } else if (project.service === 'road' || project.service === 'road-repair') {
      const access=new Set([...(project.plotAccessTiles||[]),...this.roadAccessTiles()]);
      if (project.route.some(t => this.roadPlotBlocked(Math.floor(t.x),Math.floor(t.y),access)) || project.route.some(p => !city.walkable(Math.floor(p.x), Math.floor(p.y))) || project.route.some((p, i, route) => i && !canStep(city.world, Math.floor(route[i - 1].x), Math.floor(route[i - 1].y), Math.floor(p.x), Math.floor(p.y)))) { project.status = 'blocked'; project.error = 'Trajeto deixou de ser acessível.'; return null; }
      const lampPostTiles=new Set([...city.lighting.sites.values()].filter(post=>post.status!=='cancelled').map(post=>`${Math.floor(post.x)},${Math.floor(post.y)}`));
      const treeTiles=new Set([...(city.nature?.tiles||new Map())].filter(([key,id])=>city.nature.plants.get(id)?.entity.properties.tree).map(([key])=>key));
      const updatedRoadTiles=[];
      pavePath(city.world,project.route,(x,y,key)=>(city.occupied.has(key)||city.world.buildingLotTiles?.has(y*city.world.width+x))&&!lampPostTiles.has(key),treeTiles,(x,y,surface)=>{
        updatedRoadTiles.push({x,y});
        const plant=city.nature?.plants.get(city.nature.tiles.get(`${x},${y}`));
        if(plant&&(surface==='road'||!plant.entity.properties.tree)){
          city.nature.remove(plant,'vegetação removida para pavimentação');
          city.nature.lost++;
          // Removing vegetation also removes its sidewalk marker. Restore the new paving.
          if(surface==='sidewalk')city.world.setSidewalk(x,y);
        }
        city.clearCardboardSheltersForArea?.(x,y,1,1);
      }); result = project;
      if (project.service === 'road-repair') for (const p of project.route) { const x = Math.floor(p.x), y = Math.floor(p.y), tile = tileAt(city.world, x, y); updatedRoadTiles.push({x,y}); if (ROAD_TILES.has(tile)) { city.world.setTile(x, y, roadFor(tile)); city.world.roadCondition?.set(`${x},${y}`, 100); } }
      if(updatedRoadTiles.length){
        const roadSet=new Set(updatedRoadTiles.map(t=>`${t.x},${t.y}`));
        for(const b of city.buildings||[])if(!b.entity?.destroyed&&b.constructionKind!=='open-air'&&!b.officeTenantOf&&b.door){
          const dx=Math.floor(b.door.x),dy=Math.floor(b.door.y);
          for(const [ox,oy]of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])if(roadSet.has(`${dx+ox},${dy+oy}`)){syncBuildingTerrain(city.world,b);break;}
        }
      }
      city.justice?.invalidateStreetGraffitiForTiles?.(updatedRoadTiles,{forceUpdated:true});
      if (project.service === 'road') project.service = 'road';
    } else if(project.farmRelocation){
      result=completeFarmRelocation(city,project);if(!result){project.status='blocked';project.error='Aguardando condições para transferir a fazenda ao andar reservado.';return null;}
    } else if(project.farmTowerUpgrade){
      result=completeFarmTowerUpgrade(city,project);if(!result){project.status='blocked';project.error='A fazenda não está mais disponível para conversão.';return null;}
    } else {
      const b = city.building(project.buildingId);
      if (!b || (project.service === 'expansion' && b.floors !== project.baseFloors)) { project.status = 'blocked'; project.error = 'Edifício foi removido ou alterado durante a obra.'; return null; }
      if (project.service === 'demolition') {
        result=completePlayerDemolition(city,project);if(!result)return null;
      } else if (project.service === 'repair') { b.condition = 100; b.repairNeeded = false; }
      else {
      if (project.service === 'expansion') for (let z = b.floors; z < project.targetFloors; z++) city.housing.addFloor(b, z, project.accountId);
      city.sanitation.setupBuilding(b);
      city.sanitation.setupBusinessRooms(b);
      if (project.service === 'expansion') {
      b.floors = project.targetFloors;if(isVerticalFarm(b))city.economy.setupFarm(b,{preserve:true});if(['office_tower','farm_tower','industrial_tower'].includes(b.type))setupOfficeTower(city,b); b.inventoryCapacity += b.width * b.depth * project.floors * 16;
      if(b.type==='townhall')b.jobs+=project.floors;else b.jobs=Math.min(32,b.jobs+businessJobCapacity(b.type,2,project.targetFloors)-businessJobCapacity(b.type,2,project.baseFloors)); b.geometryRevision = (b.geometryRevision || 0) + 1;
      if(['super_popular_housing','popular_housing','popular_luxury_housing'].includes(b.type)&&project.accountId==='treasury')city.housing.assign();
      }
      }
      const lot = this.plots.find(p => p.id === b.plotId); if (lot) lot.projectId = null;
      result = b;
    }
    project.inventory.pedra -= project.stone; city.economy.consumed.pedra += project.stone;
    city.economy.recordGoods(project.service, 'pedra', project.stone, project.id, project.buildingId || null);
    project.status = 'completed'; project.error = null; project.completedAt = city.minute;
    city.reputation.completed(city.building(project.builderId), null, 'obra concluída', {projectId:project.id});
    city.transfer(project.feeAccountId, city.building(project.builderId)?.accountId || project.accountId, project.fee, 'Serviço de construção', {projectId:project.id});
    const account = city.accounts.get(project.accountId); if (account?.entity?.properties.cityBuilding) account.totalExpenses += project.fee;
    city.history.record('service',`${project.name}: serviço concluído.`,[project.accountId,city.building(project.builderId)?.accountId,city.building(project.buildingId)?.accountId],{amount:project.fee,projectId:project.id,service:project.service,stone:project.stone});
    if(project.materialAccountId){const balance=city.accounts.get(project.materialAccountId)?.balance||0;if(balance)city.transfer(project.materialAccountId,project.accountId,balance,'Devolução da reserva não utilizada da infraestrutura',{projectId:project.id});}
    city.workMeals.closeSite(project, project.service === 'expansion' ? result : null);
    city.log(`${project.name} concluída por ${city.building(project.builderId)?.entity.properties.name || 'construtora'}.`, 'construction', [project.ownerId], { kind: 'service-completed', projectId: project.id, service: project.service, buildingIds:[project.builderId,project.buildingId].filter(id=>id!=null), accounts:[project.accountId] });
    return result;
  }
  planPublicWorks() {
    if((this.city.mayorCampaign?.mode==='play'&&this.city.politics.partyOfId(this.city.economy.mayorId)?.id===this.city.mayorCampaign.partyId))return;
    const city = this.city, hall = city.buildings.find(b => b.type === 'townhall' && !b.entity.destroyed);
    if(hall&&this.clientCitizen('treasury'))city.officialJournal?.ensure();
    if (!hall || !this.clientCitizen('treasury') || city.treasury < city.currency.price(100000)) return;
    this.planBasicHousing();
    const needs=city.welfare.conditions();
    const activePublic = this.projects.filter(p => p.accountId === 'treasury' && !p.cancelled && p.status !== 'completed');
    if(activePublic.filter(p=>p.service==='building').length>=(city.day<=7?4:6))return;
    const targetFloors = Math.min(6, 2 + Math.floor((city.citizens.length + city.economy.businesses.length * 2) / 36));
    if (!needs.crisis && !needs.homeless && city.hour%6===0 && hall.floors < targetFloors && !activePublic.some(p => p.service === 'expansion')) this.beginExpansion('treasury', hall.id);
    const housing = city.buildings.filter(b => ['residential', 'super_popular_housing', 'popular_housing', 'popular_luxury_housing', 'luxury_housing'].includes(b.type)).length;
    if (housing < 1 && !activePublic.some(p => ['residential', 'super_popular_housing', 'popular_housing', 'popular_luxury_housing', 'luxury_housing'].includes(p.type))) {
      const lot = this.plots.find(p => p.ownerId === 'treasury' && !p.projectId && !p.buildingId && p.width >= 3 && p.depth >= 3 && automaticBuildingSize('residential',p) && !['quarry','farm'].includes(p.type));
      if (lot) this.beginProject('treasury', lot.id, 'super_popular_housing', { floors: 3 });
    }
    if (city.citizens.some(c => c.needs.food < 35) && city.treasury > city.currency.price(500000) && !city.buildings.some(b => b.type === 'popular_refectory') && !activePublic.some(p => p.type === 'popular_refectory')) {
      const lot = this.plots.find(p => p.ownerId === 'treasury' && !p.projectId && !p.buildingId && p.width >= 3 && p.depth >= 3 && automaticBuildingSize('residential',p) && !['quarry','farm'].includes(p.type));
      if (lot) this.beginProject('treasury', lot.id, 'popular_refectory');
    }
    if (city.stats().homeless >= 5 && !city.buildings.some(b => ['super_popular_housing','popular_housing','popular_luxury_housing'].includes(b.type)) && !this.projects.some(p => ['super_popular_housing','popular_housing','popular_luxury_housing'].includes(p.type) && !p.cancelled && p.status !== 'completed') && city.treasury > city.currency.price(5000000)) {
      const lot = this.plots.find(p => p.ownerId === 'treasury' && !p.projectId && !p.buildingId && p.width >= 3 && p.depth >= 3 && automaticBuildingSize('residential',p) && !['quarry','farm'].includes(p.type));
      if (lot) this.beginProject('treasury', lot.id, 'super_popular_housing', { floors: 3 });
    }
    if (city.economy.businesses.length >= 5 && city.treasury > city.currency.price(500000) && !city.buildings.some(b => b.type === 'public_toilet') && !this.projects.some(p => p.type === 'public_toilet' && !p.cancelled && p.status !== 'completed')) { const lot = this.plots.find(p => p.ownerId === 'treasury' && !p.projectId && !p.buildingId && p.width >= 3 && p.depth >= 3 && automaticBuildingSize('residential',p) && !['quarry','farm'].includes(p.type)); if (lot) this.beginProject('treasury', lot.id, 'public_toilet'); }
    this.planRoadNetwork(hall,needs);
    const repairable = city.buildings.filter(b => b.repairNeeded && !this.projects.some(p => p.service === 'repair' && p.buildingId === b.id && p.status !== 'completed' && !p.cancelled));
    if (city.treasury > city.currency.price(500000)) for (const b of repairable) if (this.beginRepair('treasury', b.id)) break;
    const damagedRoad = this.cityRoadNeedsRepair();
    if (damagedRoad.length && city.treasury > city.currency.price(1000000) && !this.projects.some(p => p.service === 'road-repair' && p.status !== 'completed' && !p.cancelled)) this.beginRoadRepair('treasury', damagedRoad.sort((a,b)=>city.trafficScore([b])-city.trafficScore([a])).slice(0, 12));
  }
  planRoadNetwork(hall,needs){
    const city=this.city,pending=this.projects.filter(p=>['road'].includes(p.service)&&!p.cancelled&&p.status!=='completed'&&p.status!=='blocked');
    if(pending.length>=2){this.roadPlanning={reason:'Duas frentes de rua em execução.',pending:pending.length};return;}
    const perTile=DEVELOPMENT_RULES.roadStonePerTile*city.economy.goods.pedra.price+Math.ceil(city.currency.price(DEVELOPMENT_RULES.roadFeePerTile)*DEVELOPMENT_RULES.municipalMultiplier),margin=city.currency.price(12000);
    // Keep road works moving once the social reserve is covered. Larger lots
    // avoid spending an entire planning cycle on a short paved segment.
    const tiles=Math.min(12,Math.floor((city.treasury-needs.reserve-margin)/perTile));
    if(tiles<1){this.roadPlanning={reason:'Caixa aguardando orçamento para trecho de rua, após reserva social.',required:perTile+margin};return;}
    const networkRevision=`${city.world.revision||0}:${city.obstacleRevision||0}:${city.structureRevision||0}:${city.occupied.size}:${hall.id}:${hall.door.x}:${hall.door.y}`;
    let network=roadNetworkCache.get(this);
    if(network?.revision!==networkRevision){
      const cells=new Map(),queue=[];
      const addRoad=(x,y,origin=false)=>{x=Math.floor(x);y=Math.floor(y);const k=`${x},${y}`;if((!isRoadAt(city.world,x,y)&&!origin)||cells.has(k)||!city.walkable(x,y))return;cells.set(k,{x:x+.5,y:y+.5});queue.push({x,y});};
      addRoad(hall.door.x,hall.door.y,true);
      for(let head=0;head<queue.length;head++){const {x,y}=queue[head];for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]])if(canStep(city.world,x,y,x+dx,y+dy))addRoad(x+dx,y+dy);}
      network={revision:networkRevision,cells,targets:[...cells.values()]};roadNetworkCache.set(this,network);
    }
    const {cells:connectedRoads,targets}=network;
    const buildings=city.buildings.filter(b=>!b.entity.destroyed&&b.id!==hall.id&&!connectedRoads.has(`${Math.floor(b.door.x)},${Math.floor(b.door.y)}`)).map(b=>({b,traffic:city.trafficScore(b.accessPath||[])}));
    // Connected dirt roads must remain paving candidates too. Building access
    // paths are laid as dirt when buildings are placed, so checking only for
    // disconnected doors would otherwise make the whole initial network ineligible.
    const pendingTiles=new Set(pending.flatMap(p=>(p.path||[]).map(t=>`${Math.floor(t.x)},${Math.floor(t.y)}`)));
    for(const point of targets){const x=Math.floor(point.x),y=Math.floor(point.y),key=`${x},${y}`;if(DIRT_ROAD_TILES.has(tileAt(city.world,x,y))&&!pendingTiles.has(key))buildings.push({b:{id:`dirt:${key}`,door:point},traffic:city.trafficScore([point]),connectedDirt:true});}
    // Busy dirt shortcuts outside the connected network also qualify for paving.
    const doors=new Set(buildings.map(({b})=>`${Math.floor(b.door.x)},${Math.floor(b.door.y)}`));
    // Pave frequently used dirt shortcuts before they become as busy as a
    // main building entrance; traffic is accumulated gradually in new cities.
    for(const [key,traffic]of city.traffic)if(traffic>=4&&!doors.has(key)){const [x,y]=key.split(',').map(Number);if(DIRT_ROAD_TILES.has(tileAt(city.world,x,y)))buildings.push({b:{id:`traffic:${key}`,door:{x:x+.5,y:y+.5}},traffic});}
    buildings.sort((a,b)=>b.traffic-a.traffic||String(a.b.id).localeCompare(String(b.b.id),undefined,{numeric:true}));
    if(!targets.length){this.roadPlanning={reason:'Aguardando definição do primeiro trecho conectado à rua da prefeitura.'};return;}
    const offset=(this.roadCursor||0)%Math.max(1,buildings.length),options=buildings.slice(offset).concat(buildings.slice(0,offset)).slice(0,8);
    for(const {b,connectedDirt} of options){
      let target=targets[0],bestDistance=Infinity;const pavedTargets=connectedDirt?targets.filter(point=>PAVED_ROAD_TILES.has(tileAt(city.world,Math.floor(point.x),Math.floor(point.y)))):targets;const starts=pavedTargets.length?pavedTargets:connectedDirt?[{x:Math.floor(hall.door.x)+.5,y:Math.floor(hall.door.y)+.5}]:targets;for(const point of starts){const d=(point.x-b.door.x)**2+(point.y-b.door.y)**2;if(d<bestDistance){bestDistance=d;target=point;}}
      const project=this.beginRoad('treasury',target,b.door,{maxTiles:tiles,priority:110});
      if(!project)continue;
      const id=`materials:${project.id}`,budget=project.stone*city.economy.goods.pedra.price+margin;
      city.accounts.set(id,{name:`Materiais de ${project.name}`,balance:0});
      if(city.transfer('treasury',id,budget,'Reserva de pedras e frete para rua',{projectId:project.id}))project.materialAccountId=id;else city.accounts.delete(id);
      this.roadPlanning={reason:'Trecho priorizado por circulação, com materiais financiados.',projectId:project.id,buildingId:b.id};return;
    }
    this.roadCursor=offset+options.length;this.roadPlanning={reason:'Procurando acesso com trecho ainda sem pavimentação.'};
  }
  planBasicHousing() {
    const city=this.city,needs=city.welfare.conditions(),pending=this.projects.filter(p=>!p.cancelled&&p.status!=='completed');
    const vacant=[...city.housing.homes.values()].filter(h=>city.housing.isSocial(h)&&city.housing.hasBathroom(h)&&city.housing.units(h).some(u=>u.roomType==='bedroom')&&city.housing.units(h).every(u=>!u.tenantId)&&!city.housing.residents(h).length).length;
    const queued=pending.filter(p=>['super_popular_housing','popular_housing','popular_luxury_housing'].includes(p.type)&&p.service==='building');
    const expansions=pending.filter(p=>['super_popular_housing','popular_housing','popular_luxury_housing'].includes(p.type)&&p.service==='expansion');
    const planned=[...queued,...expansions].reduce((n,p)=>{const b=city.building(p.buildingId),rooms=floorCells({type:p.type,constructionKind:'building',width:p.width??b?.width??0,depth:p.depth??b?.depth??0},0).length,floors=p.floors||0;if(p.type==='popular_luxury_housing')return n+floors;if(p.type==='popular_housing')return n+Math.max(0,rooms-1)*floors;return n+Math.max(0,rooms*floors-(p.service==='building'?1:0));},0);
    // With emergency housing on a short construction milestone, several
    // funded sites can advance together instead of leaving hundreds unhoused.
    const limit=Math.max(2,Math.min(8,Math.ceil(needs.homeless/64)));
    if(needs.homeless<=vacant+planned || queued.length+expansions.length>=limit)return;
    const expandable=city.buildings.filter(b=>['super_popular_housing','popular_housing','popular_luxury_housing'].includes(b.type)&&!b.entity.destroyed&&b.floors<12&&b.units.every(u=>u.ownerId==='treasury')&&!pending.some(p=>p.buildingId===b.id));
    expandable.sort((a,b)=>a.floors-b.floors||a.id-b.id);
    for(const b of expandable){
      const rooms=floorCells(b,0).length,perFloor=b.type==='popular_luxury_housing'?1:Math.max(1,rooms-(b.type==='popular_housing'?1:0)),floors=Math.min(2,12-b.floors,Math.ceil((needs.homeless-vacant-planned)/perFloor));
      const cells=b.width*b.depth*floors,cost=cells*DEVELOPMENT_RULES.stonePerCell*city.economy.goods.pedra.price+Math.ceil(cells*city.currency.price(DEVELOPMENT_RULES.constructionFeePerCell)*DEVELOPMENT_RULES.municipalMultiplier);
      if(city.treasury<cost+needs.reserve)continue;
      const project=this.beginExpansion('treasury',b.id,{floors});if(project){project.priority=needs.homeless>needs.population*.3?150:100;return;}
    }
    const lots=this.plots.filter(p=>p.ownerId==='treasury'&&!p.projectId&&!p.buildingId&&!['farm','quarry'].includes(p.type)&&automaticBuildingSize('residential',p)).sort((a,b)=>Math.hypot(a.x-city.spawn.x,a.y-city.spawn.y)-Math.hypot(b.x-city.spawn.x,b.y-city.spawn.y));
    for(const lot of lots.slice(0,8)){
      const {width,depth}=automaticBuildingSize('residential',lot),cells=width*depth*4,cost=cells*DEVELOPMENT_RULES.stonePerCell*city.economy.goods.pedra.price+Math.ceil(cells*city.currency.price(DEVELOPMENT_RULES.constructionFeePerCell)*1.5);
      if(city.treasury<cost+needs.reserve)continue;
      const project=this.beginProject('treasury',lot.id,needs.homeless>needs.population*.5?'super_popular_housing':'popular_housing',{width,depth,floors:4,priority:needs.homeless>needs.population*.3?150:95});if(project)break;
    }
  }
  cityRoadNeedsRepair() {
    const city=this.city,out=[],seen=new Set();
    for (const [key, condition] of this.city.world.roadCondition || []) {
      if (condition > DEVELOPMENT_RULES.repairThreshold) continue;
      const [x, y] = key.split(',').map(Number);
      if (PAVED_ROAD_TILES.has(tileAt(city.world, x, y))||DIRT_ROAD_TILES.has(tileAt(city.world,x,y))&&condition===0){out.push({x:x+.5,y:y+.5});seen.add(key);}
    }
    // Older saves erased the condition record when pavement turned to dirt.
    // Traffic lets maintenance recover those busy stretches without scanning
    // or treating every original dirt lane as damaged.
    for(const [key,traffic]of city.traffic||[]){if(traffic<4||seen.has(key))continue;const [x,y]=key.split(',').map(Number);if(DIRT_ROAD_TILES.has(tileAt(city.world,x,y)))out.push({x:x+.5,y:y+.5});}
    return out;
  }
  beginRepair(accountId, buildingId, {preventive=false}={}) {
    const b = this.city.building(buildingId);
    if (!b || !b.repairNeeded&&(!preventive||(b.condition??100)>=95)) return null;
    const cells = b.width * b.depth, builder = this.selectBuilder(accountId, b.door);
    return this.registerService(accountId, builder, { service: 'repair', type: b.type, name: `Reparo de ${b.entity.properties.name}`, buildingId, plotId: b.plotId, door: { ...b.door }, stone: Math.max(2, Math.ceil(cells * .25)), requiredLabor: Math.max(4, Math.ceil(cells * .75)), fee: cells * this.city.currency.price(2500) });
  }
  beginRoadRepair(accountId, path, { builderId = null } = {}) {
    if (!path?.length) return null;
    const builder = this.selectBuilder(accountId, path[0], builderId,{service:'road-repair'});
    return this.registerService(accountId, builder, { service: 'road-repair', type: 'road', name: `Reparo de ${path.length} trechos de estrada`, path, route: path, door: { ...path[0] }, stone: path.length, requiredLabor: path.length * DEVELOPMENT_RULES.roadLaborPerTile, fee: path.length * this.city.currency.price(2500) });
  }
  homeCount(buildingId) { return [...this.city.housing.homes.values()].filter(h => h.buildingId === buildingId).length; }
  updateWear() {
    const city = this.city;
    if (city.minute % DEVELOPMENT_RULES.wearInterval !== 0) return;
    for (const b of city.buildings.filter(b => !b.entity.destroyed)) {
      b.condition = Math.max(0, (b.condition ?? 100) - (b.constructionKind === 'open-air' ? 2 : 1));
      b.repairNeeded = b.condition <= DEVELOPMENT_RULES.repairThreshold;
    }
    if (city.world.map) for (let y = 0; y < city.world.height; y++) for (let x = 0; x < city.world.width; x++) {
      const tile = tileAt(city.world, x, y);
      if (PAVED_ROAD_TILES.has(tile) && city.random() < ROAD_RULES.randomWearChance) wearRoad(city.world,x,y,ROAD_RULES.randomWearAmount);
    }
  }
  ownerCitizen(accountId) {
    const account = this.city.accounts.get(accountId);
    if (account?.entity?.destroyed) return null;
    if (account?.municipal) return this.city.economy.citizen(this.city.economy.mayorId);
    return account?.entity?.properties.citizen ? this.city.society.citizen(account.id) : this.city.economy.citizen(account?.ownerId);
  }
  attachBuilding(b, ownerId = 'treasury') {
    const lot = { id: this.nextPlotId++, x: b.entity.x, y: b.entity.y, width: b.width, depth: b.depth, door: { ...b.door }, ownerId, price: b.width * b.depth * this.city.currency.price(DEVELOPMENT_RULES.landPerCell), forSale: false, forRent: false, rent: 0, buildingId: b.id, projectId: null };
    this.plots.push(lot); this.indexPlotForOverlap(lot); b.plotId = lot.id; return lot;
  }
  overlaps(x, y, width, depth, exceptId = null) {
    // New parcels reserve opposing balconies plus passage. Existing titles keep
    // their original clearance so saved property and contracted works stay usable.
    const gap=exceptId===null?this.plotSpacing:1;
    const bucketSize=8,buckets=this.ensurePlotOverlapBuckets(),minX=Math.floor((x-gap)/bucketSize),maxX=Math.floor((x+width+gap)/bucketSize),minY=Math.floor((y-gap)/bucketSize),maxY=Math.floor((y+depth+gap)/bucketSize),checked=new Set();
    for(let by=minY;by<=maxY;by++)for(let bx=minX;bx<=maxX;bx++)for(const p of buckets.get(`${bx},${by}`)||[]){
      if(checked.has(p))continue;checked.add(p);
      if(p.id!==exceptId&&x-gap<p.x+p.width&&x+width+gap>p.x&&y-gap<p.y+p.depth&&y+depth+gap>p.y)return true;
    }
    return false;
  }
  ensurePlotOverlapBuckets(){
    if(this.plotOverlapBuckets)return this.plotOverlapBuckets;
    this.plotOverlapBuckets=new Map();for(const plot of this.plots)this.addPlotOverlapBuckets(plot);return this.plotOverlapBuckets;
  }
  addPlotOverlapBuckets(plot){
    if(!this.plotOverlapBuckets)return;const size=8,minX=Math.floor((plot.x-1)/size),maxX=Math.floor((plot.x+plot.width)/size),minY=Math.floor((plot.y-1)/size),maxY=Math.floor((plot.y+plot.depth)/size);
    for(let by=minY;by<=maxY;by++)for(let bx=minX;bx<=maxX;bx++){const key=`${bx},${by}`;let bucket=this.plotOverlapBuckets.get(key);if(!bucket)this.plotOverlapBuckets.set(key,bucket=new Set());bucket.add(plot);}
  }
  indexPlotForOverlap(plot){this.addPlotOverlapBuckets(plot);}
  removePlot(plot){
    const index=this.plots.indexOf(plot);if(index<0)return false;
    if(this.plotOverlapBuckets){const size=8,minX=Math.floor((plot.x-1)/size),maxX=Math.floor((plot.x+plot.width)/size),minY=Math.floor((plot.y-1)/size),maxY=Math.floor((plot.y+plot.depth)/size);for(let by=minY;by<=maxY;by++)for(let bx=minX;bx<=maxX;bx++){const key=`${bx},${by}`,bucket=this.plotOverlapBuckets.get(key);bucket?.delete(plot);if(bucket&&!bucket.size)this.plotOverlapBuckets.delete(key);}}
    this.plots.splice(index,1);return true;
  }
  isFarmPlot(plot) {
    if (plot.type === 'quarry' || plot.width < 8 || plot.depth < 8) return false;
    let fertile = 0;
    for (let y = plot.y; y < plot.y + plot.depth; y++) for (let x = plot.x; x < plot.x + plot.width; x++) {
      if ([0, 9].includes(tileAt(this.city.world, x, y))) fertile++;
    }
    return fertile >= plot.width * plot.depth * .75;
  }
  createPlot(x, y, width = 4, depth = 4, { type = null } = {}) {
    if (![x, y, width, depth].every(Number.isInteger) || width < 1 || depth < 1 || width*depth < MIN_PLOT_CELLS || width > MAX_BUILDING_SIDE || depth > MAX_BUILDING_SIDE || this.overlaps(x, y, width, depth)) return null;
    if (this.projects.some(p => p.service === 'road' && !p.cancelled && p.status !== 'completed' && p.route.some(t => t.x >= x && t.x < x + width && t.y >= y && t.y < y + depth))) return null;
    if (!type) for (let yy = y; yy < y + depth; yy++) for (let xx = x; xx < x + width; xx++) if (tileAt(this.city.world, xx, yy) === 4) type = 'quarry';
    if (type === 'farm' && !this.isFarmPlot({ x, y, width, depth, type })) return null;
    const terrain = inspectBuildingSite(this.city, x, y, width, depth, { type });
    const level = flatSiteLevel(this.city.world, x, y, width, depth);
    if (terrain.error) return null;
    const hall = this.city.buildings[0];
    if(hall){
      const blocked=new Set(this.city.occupied);
      for(const p of [...this.plots,{x,y,width,depth}])for(let yy=p.y;yy<p.y+p.depth;yy++)for(let xx=p.x;xx<p.x+p.width;xx++)blocked.add(`${xx},${yy}`);
      if(findTerrainPath(this.city.world,terrain.door,hall.door,blocked,{limit:4096})===null)return null;
    }
    const p = { id: this.nextPlotId++, x, y, width, depth, type, door: terrain.door, level, ownerId: 'treasury', price: width * depth * this.city.currency.price(DEVELOPMENT_RULES.landPerCell), forSale: true, forRent: false, rent: 0, buildingId: null, projectId: null };
    this.plots.push(p); this.indexPlotForOverlap(p); return p;
  }
  ensureQuarryPlot(){
    if(this.plots.some(p=>p.ownerId==='treasury'&&p.type==='quarry'&&!p.buildingId&&!p.projectId))return;
    const city=this.city;if(this.nextQuarrySearchAt>city.minute)return;this.nextQuarrySearchAt=city.minute+60;
    const center=city.world.spawnCenter||city.spawn,total=Math.max(32,Math.ceil(Math.max(city.world.width||64,city.world.height||64)/6)*32);
    for(let i=0;i<256;i++){const index=(this.quarryPlotCursor||0)%total;this.quarryPlotCursor=index+1;const radius=8+Math.floor(index/32)*6,angle=index%32*Math.PI/16,x=Math.floor(center.x+Math.cos(angle)*radius),y=Math.floor(center.y+Math.sin(angle)*radius);if(tileAt(city.world,x,y)!==4)continue;for(const [px,py]of [[x+1,y-1],[x-3,y-1],[x-1,y+1],[x-1,y-3]])if(this.createPlot(px,py,3,3,{type:'quarry'}))return;}
  }
  ensurePlots(count = 18) {
    const available = () => this.plots.filter(p => !p.landingReserved && !p.buildingId && !p.projectId && p.ownerId === 'treasury');
    const ruralTarget = 3;
    const supply = () => {
      const plots = available();
      return { rural: plots.filter(p => this.isFarmPlot(p)).length, urban: plots.filter(p => !['farm','quarry'].includes(p.type) && !!automaticBuildingSize('residential',p)).length };
    };
    let stock = supply();
    // A full urban catalogue must never stop the search for agricultural land.
    if (stock.urban >= count && stock.rural >= ruralTarget) return;
    if (this.nextPlotSearchAt > this.city.minute) return;
    const urgentPlotGap = stock.urban < 2 || stock.rural < 1;
    this.nextPlotSearchAt = this.city.minute + (urgentPlotGap ? 60 : (this.city.fastForward?(this.city.fastForward2?360+(this.city.day%361):180+(this.city.day%181)):60));
    const budget = this.hasSearchedPlots ? 24 : 96;
    this.hasSearchedPlots = true;
    const ruralSizes = FARM_PLOT_SIZES;
    const urbanSizes = urbanPlotSizes(this.city,[[4,4],[5,5],[6,4],[4,6],[6,6],[8,6],[6,8],[8,8],[10,10],[12,12],[16,12],[20,16],[24,24],[32,32]]);
    const urbanOffset=()=>this.nextPlotId%urbanSizes.length;
    const center = this.city.world.spawnCenter;
    // Prefer spaced sites across the available land before filling irregular gaps.
    const stride=10+this.plotSpacing;
    const gridRadius=Math.ceil(Math.max(center.x,center.y,this.city.world.width-center.x,this.city.world.height-center.y)/stride),gridTotal=(2*gridRadius+1)**2;
    for(let i=0;i<budget*2&&stock.urban<count;i++){
      const index=(this.spacedPlotCursor||0)%gridTotal;this.spacedPlotCursor=index+1;
      const r=Math.ceil((Math.sqrt(index+1)-1)/2),side=r*2,offset=index-(2*r-1)**2,edge=Math.floor(offset/side),n=offset%side;
      const point=!index?[0,0]:edge===0?[-r+n,-r]:edge===1?[r,-r+n]:edge===2?[r-n,r]:[-r,r-n];
      const x=Math.floor(center.x)+point[0]*stride,y=Math.floor(center.y)+point[1]*stride;
      if(x<1||y<1||x>=this.city.world.width-2||y>=this.city.world.height-2)continue;
      if(stock.rural<ruralTarget)for(const [w,d]of ruralSizes){if(this.createPlot(x,y,w,d,{type:'farm'})){stock=supply();break;}}
      if(stock.urban<count)for(let size=0;size<urbanSizes.length;size++){const [w,d]=urbanSizes[(urbanOffset()+size)%urbanSizes.length];if(this.createPlot(x,y,w,d)){stock=supply();break;}}
    }
    if(stock.urban>=count&&stock.rural>=ruralTarget)return;
    const maxRadius = Math.max(this.city.world.width, this.city.world.height) * .65;
    const radii = [];
    for (let r = 8; r < maxRadius; r += 6) { radii.push(r); if (r + 30 < maxRadius) radii.push(r + 30); }
    const rings = [...new Set(radii)], total = rings.length * 32;
    const start = (this.plotSearchCursor || 0) % total;
    for (let offsetIndex = 0; offsetIndex < Math.min(total, budget); offsetIndex++) {
      const index = (start + offsetIndex) % total;
      this.plotSearchCursor = (index + 1) % total;
      const radius = rings[Math.floor(index / 32)], step = index % 32;
      const angle = step * Math.PI / 16 + (this.city.initialSeed % 11) * .07;
      const x = Math.floor(center.x + Math.cos(angle) * radius), y = Math.floor(center.y + Math.sin(angle) * radius);
      let created = null;
      if (stock.rural < ruralTarget) for (const [width, depth] of ruralSizes) {
        created = this.createPlot(x, y, width, depth, { type: 'farm' });
        if (created) break;
      }
      if (!created && stock.urban < count) {
        const offset = urbanOffset();
        for (let i = 0; i < urbanSizes.length; i++) {
          const [width, depth] = urbanSizes[(offset + i) % urbanSizes.length];
          created = this.createPlot(x, y, width, depth);
          if (created) break;
        }
      }
      if (created) stock = supply();
      if (stock.urban >= count && stock.rural >= ruralTarget) return;
    }
  }

  startFoundingEssentialWorks() {
    const city=this.city,started=[];
    for(const [type,priority] of FOUNDING_ESSENTIAL_WORKS){
      if(city.buildings.some(b=>b.type===type&&!b.entity.destroyed)||this.projects.some(p=>p.type===type&&!p.cancelled&&p.status!=='completed'))continue;
      const site=this.publicBuildingSite(type,{allowPurchase:false});
      if(!site||!this.acquirePublicSite(site))continue;
      const builder=this.selectBuilder('treasury',site.door);
      if(!builder)continue;
      const tinyMap=Math.max(this.city.world.width,this.city.world.height)<128;
      const floors=civicMonumentFloors(type,tinyMap);
      const project=this.beginProject('treasury',site.lot.id,type,{width:site.width,depth:site.depth,floors,builderId:builder.id,priority,rotation:site.rotation});
      if(!project)continue;
      project.foundingEssential=true;
      project.name=`Obra inicial: ${city.buildingTypes[type].label}`;
      started.push(project);
      break;
    }
    return started;
  }

  buyPlot(accountId, plotId) {
    const p = this.plots.find(p => p.id === plotId), a = this.city.accounts.get(accountId);
    if (!p || !a || !p.forSale || p.ownerId === accountId || p.projectId || (!a.entity?.properties.citizen && a.type !== 'builder')) return this.city.fail('Terreno indisponível para compra.');
    if (!this.city.transfer(accountId, p.ownerId, p.price, 'Compra de terreno')) return this.city.fail('Saldo insuficiente para comprar o terreno.');
    this.city.history.record('ownership',`Terreno ${p.id}: ${this.city.accountName(p.ownerId)} → ${this.city.accountName(accountId)}.`,[p.ownerId,accountId,`plot:${p.id}`],{plotId:p.id,amount:p.price});
    p.ownerId = accountId; p.forSale = p.forRent = false;
    this.city.log(`${this.city.accountName(accountId)} comprou o terreno ${p.id}.`, 'land', this.ownerCitizen(accountId) ? [this.ownerCitizen(accountId).id] : [], { kind: 'land-purchase', plotId }); return p;
  }
  listPlot(accountId, plotId, { price, rent = 0, forSale = false, forRent = false }) {
    const p = this.plots.find(p => p.id === plotId);
    if (!p || p.ownerId !== accountId || p.projectId || !Number.isSafeInteger(price) || price < 1 || !Number.isSafeInteger(rent) || rent < 0) return false;
    Object.assign(p, { price, rent, forSale: p.ownerId === 'treasury' || !!forSale, forRent: p.ownerId !== 'treasury' && !!forRent }); return true;
  }
  beginProject(accountId, plotId, type, { kind = ['farm','quarry','iron_mine','bauxite_mine','park','bike_rack'].includes(type) ? 'open-air' : 'building', floors = null, crop = null, sell = false, width = null, depth = null, builderId = null, selfBuild = false, priority = 0, micro = false, rotation = null, essentialChain = false } = {}) {
    if(OFFICE_ONLY_TYPES.has(type))return this.city.fail('Esta atividade precisa ocupar um andar em um empresarial.');
    const city = this.city, p = this.plots.find(p => p.id === plotId), owner = this.clientCitizen(accountId);
    if(type==='farm'&&kind==='building'&&!canFarmVertically(crop))return city.fail('Árvores e palmeiras precisam de cultivo ao ar livre.');
    const autoFloors=floors===null;
    floors ??= urbanBusinessFloors(city,type,plotId,['residential','super_popular_housing','popular_housing','popular_luxury_housing','luxury_housing','office_tower','farm_tower','industrial_tower'].includes(type)?3:businessFloors(type,plotId));
    if(autoFloors&&kind==='building'&&REGIONAL_RESIDENTIAL_TYPES.has(type)){
      const preferred=ARCHITECTURE_CONTEXTS[city.world?.architectureRegion]?.preferredFloors;
      const bounds=Array.isArray(preferred)?preferred.filter(value=>Number.isInteger(value)&&value>=1):[];
      if(bounds.length)floors=Math.max(Math.min(...bounds),Math.min(floors,Math.max(...bounds)));
    }
    if ((kind === 'open-air' && !['farm', 'quarry','iron_mine','bauxite_mine', 'park', 'bike_rack', 'leisure'].includes(type)) || !p || p.ownerId !== accountId || p.buildingId || p.projectId || !owner || !city.buildingTypes[type] || !['open-air', 'building'].includes(kind) || !Number.isInteger(floors) || floors < 1 || floors > 8 || (type === 'farm' && (!city.economy.crops[crop] || kind==='building'&&!canFarmVertically(crop)))) return null;
    width ??= p.width; depth ??= p.depth;
    if(width*depth<MIN_PLOT_CELLS||p.width*p.depth<MIN_PLOT_CELLS)return city.fail('Terrenos e prédios precisam de pelo menos 4 células de área.');
    if ((p.type === 'quarry' && !['quarry','iron_mine','bauxite_mine'].includes(type)) || (p.type==='farm' && !['farm','farm_tower'].includes(type))) return null;
    if (![width, depth].every(Number.isInteger) || width < 1 || depth < 1 || width*depth<MIN_PLOT_CELLS || p.width*p.depth<MIN_PLOT_CELLS || width > p.width || depth > p.depth || (kind==='building' && (width>MAX_BUILDING_SIDE || depth>MAX_BUILDING_SIDE))) return null;
    if(['farm','farm_tower'].includes(type)&&!farmFootprintAllowed(width,depth))return null;
    const terrain=chooseBuildingSite(city,p.x,p.y,width,depth,{plotId,type:farmSiteType(type,kind),rotation});if(terrain.error)return null;
    floors = kind === 'open-air' ? 1 : Math.min(floors,Math.max(2,Math.min(width,depth)*2));
    const builder = selfBuild ? null : this.selectBuilder(accountId, terrain.door, builderId);
    if (builderId && !builder) return null;
    if(autoFloors&&kind==='building')while(floors>1){const cells=width*depth*floors,stone=cells*DEVELOPMENT_RULES.stonePerCell,fee=builder?cells*city.currency.price(DEVELOPMENT_RULES.constructionFeePerCell):0,cost=stone*city.economy.goods.pedra.price+(accountId==='treasury'?Math.ceil(fee*DEVELOPMENT_RULES.municipalMultiplier):fee)+city.currency.price(micro?2000:20000);if((city.accounts.get(accountId)?.balance||0)>=cost)break;floors--;}
    const cells = width * depth * floors, stone = kind === 'open-air' ? (['park','bike_rack'].includes(type)?Math.ceil(cells/4):0) : cells * DEVELOPMENT_RULES.stonePerCell;
    const fee = builder && stone ? cells * this.city.currency.price(DEVELOPMENT_RULES.constructionFeePerCell) : 0;
    const publicFee = accountId === 'treasury' ? Math.ceil(fee * DEVELOPMENT_RULES.municipalMultiplier) : fee;
    if ((city.accounts.get(accountId)?.balance || 0) < stone * city.economy.goods.pedra.price + publicFee + city.currency.price(micro?2000:20000)) return null;
    const project = { id: `project:${this.nextProjectId++}`, micro, essentialChain:essentialChain===true, accountId, ownerId: owner.id, name: `Obra no terreno ${p.id}`, priority, service: 'building', rotation:terrain.rotation, width, depth, plotId, type, crop, kind, floors, sell, stone, labor: 0, requiredLabor: stone ? cells * DEVELOPMENT_RULES.laborPerCell : 0, builderId: builder?.id || null, fee, active: true, door: terrain.door, status: stone ? 'materials' : 'ready', startedAt: city.minute, cancelled: false };
    initializeInventory(project, city.economy.goods, stone + 48);
    project.feeAccountId = `construction-fee:${project.id}`;
    city.accounts.set(project.feeAccountId, { name: `Caução da obra ${project.id}`, balance: 0 });
    if (accountId === 'treasury' && fee) project.fee = publicFee;
    if (!city.transfer(accountId, project.feeAccountId, project.fee, 'Reserva do serviço de construção', {projectId:project.id,essentialChain:project.essentialChain})) { city.accounts.delete(project.feeAccountId); return null; }
    this.projects.push(project); p.projectId = project.id;p.door={...terrain.door};
    city.clearCardboardSheltersForArea?.(p.x,p.y,width,depth);
    city.log(`${owner.entity.properties.name} iniciou ${city.buildingTypes[type].label} no terreno ${p.id}: ${stone} pedras.`, 'construction', [owner.id], { kind: 'project-started', projectId: project.id, plotId });
    if (!stone) this.complete(project);
    return project;
  }
  complete(project) {
    if (project.paused || project.status === 'completed' || project.cancelled || project.inventory.pedra < project.stone || project.labor < project.requiredLabor) return null;
    if (['lamp', 'road', 'road-repair', 'repair', 'expansion'].includes(project.service)) return this.completeService(project);
    const p = this.plots.find(p => p.id === project.plotId), city = this.city;
    const b = city.addBuilding(project.type, p.x, p.y, { width: project.width ?? p.width, depth: project.depth ?? p.depth, floors: project.floors, plotId: p.id, ownerAccountId: project.accountId, kind: project.kind, crop:project.crop, materialSource: project,rotation:project.rotation??0 });
    if(b&&project.micro)b.micro=true;
    if(b&&project.officialJournal){b.officialJournal=true;b.newsGenre='política';}
    if(b&&project.equityPartners)b.equityPartners=project.equityPartners;
    if(b&&project.essentialChain)b.essentialChain=true;
    if (!b) { project.status = 'blocked'; project.error = city.lastError; return null; }
    city.reputation.completed(city.building(project.builderId), null, 'edifício concluído', {projectId:project.id});
    p.buildingId = b.id; p.projectId = null; project.status = 'completed'; project.error = null; project.completedAt = city.minute;
    if(project.landlordDevelopment&&project.loanId){const loan=city.bank.loans.find(item=>item.id===project.loanId);if(loan){loan.collateralHomeIds=[...city.housing.homes.values()].filter(home=>home.buildingId===b.id).map(home=>home.id);loan.collateralHomeId=loan.collateralHomeIds[0]||null;}}
    city.transfer(project.feeAccountId, this.city.building(project.builderId)?.accountId || project.accountId, project.fee, 'Serviço de construção', {projectId:project.id});
    const account = city.accounts.get(project.accountId); if (account?.entity?.properties.cityBuilding) account.totalExpenses += project.fee;
    if(project.materialAccountId)city.transfer(project.materialAccountId,b.accountId,city.accounts.get(project.materialAccountId)?.balance||0,'Capital operacional reservado da nova empresa');
    if (['residential', 'super_popular_housing', 'popular_housing', 'popular_luxury_housing', 'luxury_housing'].includes(project.type) || project.sell) {
      for (const u of b.units) { u.occupantId = null; u.forSale = ['super_popular_housing','popular_housing','popular_luxury_housing'].includes(project.type) && project.accountId==='treasury'?false:project.accountId === 'treasury' || project.sell; u.forRent = project.accountId !== 'treasury' && !project.sell; }
    } else if (project.accountId === 'treasury') city.economy.activateMunicipalBusiness(b, b.type==='council_chamber'||project.materialAccountId?0:city.currency.price(b.type==='bank'?300000:50000), project.crop);
    else city.economy.activateBusiness(b, this.ownerCitizen(project.accountId), project.crop, false);
    if(b.type==='farm_tower'&&(project.requestedFarmCrop||project.requestedAgriculturalType)){const founder=this.ownerCitizen(project.accountId);if(founder)rentOffice(city,b.id,0,project.requestedAgriculturalType||'farm',founder.id,project.requestedFarmCrop||null);}
    city.history.record('service',`Construção de ${b.entity.properties.name} concluída.`,[project.accountId,city.building(project.builderId)?.accountId,b.accountId],{amount:project.fee,projectId:project.id,stone:project.stone});
    city.workMeals.closeSite(project, b);finishBuildingOccupants(city,b);
    if(b.type==='council_chamber')city.politics.syncGoverningFlag();
    if(['super_popular_housing','popular_housing','popular_luxury_housing'].includes(b.type) && project.accountId==='treasury')city.housing.assign();
    city.log(`${b.entity.properties.name} concluído no terreno ${p.id}.`, 'construction', [project.ownerId], { kind: 'project-completed', buildingId: b.id, plotId: p.id, projectId:project.id }); return b;
  }
  executionReport(){
    const city=this.city,projects=this.projects.filter(p=>!p.cancelled&&p.status!=='completed'),people=city.citizens.filter(c=>!c.entity.destroyed&&city.society.isAdult(c));
    return {unemployed:people.filter(c=>!c.jobId&&!c.businessIds.length&&!c.deliveryId).length,ready:projects.filter(p=>p.inventory.pedra>=p.stone).length,waiting:projects.filter(p=>p.inventory.pedra<p.stone).length,unfunded:projects.filter(p=>(p.materialFundingGap||0)>0).length,working:people.filter(c=>c.task==='construction'&&!c.path.length).length,travelling:people.filter(c=>c.task==='construction'&&c.path.length).length,extraction:city.economy.businesses.filter(b=>b.type==='quarry').reduce((n,b)=>n+city.economy.quarryStatus(b).daily,0)};
  }
  materialBudget(project){
    const remaining=Math.max(0,project.stone-(project.inventory.pedra||0)-(project.incoming.pedra||0)),capital=project.startupCapital||0,freight=this.city.currency.price(['road','road-repair','repair','lamp'].includes(project.service)?12000:24000);
    return {remaining,capital,freight,target:remaining*this.city.economy.goods.pedra.price+capital+freight};
  }
  ensureMaterialBudget(project){
    const city=this.city;
    if(project.service==='building'&&project.startupCapital==null&&(INDUSTRIES[project.type]||['farm','bakery','market','greengrocer','builder','carrier','cleaner','waste_collector','quarry','recycler','paid_toilet','mill'].includes(project.type)))project.startupCapital=city.currency.price(project.type==='bank'?2000000:project.type==='research_institute'?100000:60000);
    const budget=this.materialBudget(project);if(!budget.remaining){project.materialFundingGap=0;return true;}
    let id=project.materialAccountId,account=id&&city.accounts.get(id);
    if(!account){id=`materials:${project.id}`;account={name:`Materiais de ${project.name}`,balance:0};city.accounts.set(id,account);project.materialAccountId=id;}
    let gap=Math.max(0,budget.target-account.balance);project.materialFundingGap=gap;if(!gap)return true;
    const payer=city.accounts.get(project.accountId);if(!payer)return false;
    const reserve=project.accountId==='treasury'?city.welfare.conditions().reserve:city.currency.price(1500);
    if(payer.balance-reserve<gap&&payer.entity?.properties.citizen&&payer.creditAllowed!==false&&city.buildingTypes[project.type]){
      city.bank.developmentBanks();
      for(const bank of city.bank.available()){const amount=Math.max(0,gap-Math.max(0,payer.balance-reserve));if(!amount)break;const loan=city.bank.lendForBusiness(bank,payer,amount,{type:project.type,crop:project.crop,initialChain:!!project.productionChain||city.economy.demands.some(d=>d.type===project.type&&(project.type!=='farm'||d.crop===project.crop)),completionDraw:true,projectId:project.id,score:180,budget:gap});if(loan){loan.projectId=project.id;project.loanId=loan.id;break;}}
    }
    const payment=Math.min(gap,Math.max(0,payer.balance-reserve));
    if(payment>0)city.transfer(project.accountId,id,payment,'Complemento do orçamento de materiais da obra',{projectId:project.id});
    gap=Math.max(0,budget.target-account.balance);project.materialFundingGap=gap;
    return gap===0;
  }
  requestMaterials(project) {
    if (project.cancelled || project.status === 'completed' || project.waitingForCouncilContract) return;
    this.ensureMaterialBudget(project);
    let need=project.stone-project.inventory.pedra-(project.incoming.pedra||0),orders=0;
    const city=this.city,stock=city.economy.businesses.filter(b=>b.type==='quarry'||b.type==='recycler');
    for(const quarry of stock){
      while(need>0&&orders<4){
        const account=city.accounts.get(project.materialAccountId||project.accountId),spendable=Math.max(0,(account?.balance||0)-(project.startupCapital||0)),affordable=Math.floor(Math.max(0,spendable-city.currency.price(1200))/city.economy.goods.pedra.price);
        const qty=Math.min(city.logistics.transportLimit(quarry,project),need,quarry.inventory.pedra,inventoryFree(project),affordable);if(qty<=0)break;
        const sanitation=['waste_collector','recycler','composting'].includes(project.type);
        const shipment=city.logistics.order(quarry,project,'pedra',qty,city.economy.goods.pedra.price,{payerAccountId:project.materialAccountId||project.accountId,purpose:sanitation?'sanitation':project.priority>=100?'critical-infrastructure':project.service==='lamp'?'lamp-construction':'trade'});
        if(!shipment)break;need-=qty;orders++;
      }
    }
    project.materialStatus=project.inventory.pedra>=project.stone?'Pedras entregues':need<=0?'Pedras em transporte':project.materialFundingGap>0?'Orçamento de materiais precisa de complemento':!stock.some(b=>b.inventory.pedra>0)?'Extração ainda não disponibilizou pedras':'Compra ou transporte aguardando atendimento';
  }
  work(project, c) {
    if (!project || project.paused || project.cancelled || project.status === 'completed') return false;
    if (project.inventory.pedra < project.stone) return false;
    if(['work','manage'].includes(c.task)){c.task='construction';c.workProjectId=project.id;c.targetId=project.builderId||c.targetId;}
    const plot=this.plots.find(p=>p.id===project.plotId),parallel=project.service==='building'||project.service==='expansion';
    let assignment=parallel?c.constructionAssignment:null;
    if(parallel&&(!assignment||assignment.projectId!==project.id||assignment.labor>=DEVELOPMENT_RULES.laborPerCell)){
      const next=project.nextWorkCellIndex??Math.floor(project.labor/Math.max(1,DEVELOPMENT_RULES.laborPerCell));
      project.nextWorkCellIndex=next+1;
      const cells=Math.max(1,(project.width||plot?.width||1)*(project.depth||plot?.depth||1)*(project.floors||1));
      assignment=c.constructionAssignment={projectId:project.id,index:next%cells,labor:0};
    }
    const index=assignment?assignment.index:Math.max(0,Math.floor(project.labor/Math.max(1,DEVELOPMENT_RULES.laborPerCell)));
    if(project.service==='expansion'){
      const building=this.city.building(project.buildingId),cells=building?.units.filter(u=>u.z===building.floors-1&&!['bathroom','dining'].includes(u.roomType));
      if(cells?.length&&!activityRoomReady(this.city,c,building,cells[index%cells.length],'workspace'))return true;
    }else{
      const tile=['road','road-repair'].includes(project.service)?project.path[Math.min(project.path.length-1,Math.floor(project.labor/DEVELOPMENT_RULES.roadLaborPerTile))]:plot?{x:plot.x+(index%(project.width||plot.width))+.5,y:plot.y+Math.floor(index/(project.width||plot.width))%(project.depth||plot.depth)+.5}:project.door;
      if(!outdoorCellReady(this.city,c,{id:project.id,entity:{x:0,y:0}},{id:`${project.id}:${index}`,x:tile.x-.5,y:tile.y-.5,z:plot?Math.floor(index/((project.width||plot.width)*(project.depth||plot.depth))):0},true))return true;
    }
    const previousLabor=project.labor;
    project.status = 'building'; project.labor = Math.min(project.requiredLabor, project.labor + 1 + c.skills.construction / 50);
    if(assignment)assignment.labor+=project.labor-previousLabor;
    if (project.service === 'road' || project.service === 'road-repair') { const tile = project.path[Math.min(project.path.length - 1, Math.floor(project.labor / DEVELOPMENT_RULES.roadLaborPerTile))]; project.door = { ...tile }; }
    this.city.economy.practice(c, 'construction'); this.complete(project); return true;
  }
  projectFor(c, business = null) {
    let dispatch=constructionDispatch.get(this);
    if(!dispatch||dispatch.minute!==this.city.minute){
      const assigned=new Map();for(const worker of this.city.citizens)if(!worker.entity.destroyed&&worker.task==='construction')assigned.set(worker.workProjectId,(assigned.get(worker.workProjectId)||0)+1);
      const people=this.city.citizens.filter(person=>!person.entity.destroyed),homeless=people.reduce((n,person)=>n+Number(!person.homeUnitId),0),housingCrisis=homeless>=Math.max(12,people.length*.1);
      const projects=this.projects.filter(p=>!p.paused&&p.status!=='blocked'&&p.labor<p.requiredLabor&&!p.waitingForCouncilContract&&!p.cancelled&&p.status!=='completed'&&p.inventory.pedra>=p.stone&&(p.service!=='lamp'||!!p.builderId));
      const housing=projects.filter(p=>p.accountId==='treasury'&&['super_popular_housing','popular_housing','popular_luxury_housing'].includes(p.type)).sort((a,b)=>(b.priority||0)-(a.priority||0)||a.startedAt-b.startedAt||String(a.id).localeCompare(String(b.id)));
      dispatch={minute:this.city.minute,assigned,projects,housingCrisis,priorityHousingId:housing[0]?.id,needsFarmTower:!this.city.economy.businesses.some(b=>b.type==='farm_tower')};
      constructionDispatch.set(this,dispatch);
    }
    let selected=null,selectedPriority=-Infinity,selectedCrew=Infinity;
    for(const p of dispatch.projects){
      const owned=!p.builderId&&(p.accountId===c.accountId||p.accountId==='treasury'&&p.ownerId===c.id),builderJob=business&&contractorHandles(business.type,p.service)&&(p.builderId===business.id||p.accountId===business.accountId);
      if(!owned&&!builderJob||p.paused||p.status==='blocked'||p.labor>=p.requiredLabor||p.waitingForCouncilContract||p.cancelled||p.status==='completed'||p.inventory.pedra<p.stone)continue;
      const crew=dispatch.assigned.get(p.id)||0,limit=Math.max(1,Math.min(6,Math.ceil(Math.max(0,p.requiredLabor-p.labor)/30)));if(crew>=limit)continue;
      const housingPriority=dispatch.housingCrisis&&p.accountId==='treasury'&&['super_popular_housing','popular_housing','popular_luxury_housing'].includes(p.type)?(p.id===dispatch.priorityHousingId?500:250):0;
      // Complete the first shared growing space even during a housing crisis.
      // Otherwise every new housing contract can postpone agriculture forever.
      const farmPriority=dispatch.needsFarmTower&&(p.type==='farm_tower'||p.farmTowerUpgrade)?800:0;
      const score=farmPriority+housingPriority+(p.priority||0)+(p.service==='lamp'?Math.min(80,Math.max(0,this.city.minute-p.startedAt)/60*2):0)+Math.min(160,(this.city.minute-p.startedAt)/60);
      if(score>selectedPriority||score===selectedPriority&&(crew<selectedCrew||crew===selectedCrew&&p.startedAt<selected?.startedAt)){selected=p;selectedPriority=score;selectedCrew=crew;}
    }
    return selected;
  }
  reserveConstruction(project){const dispatch=constructionDispatch.get(this);if(dispatch?.minute===this.city.minute)dispatch.assigned.set(project.id,(dispatch.assigned.get(project.id)||0)+1);}
  balanceContracts() {
    const builders=this.city.economy.businesses.filter(b=>['builder','road_paving','road_maintenance'].includes(b.type) && (b.workers.length || this.city.economy.workingOwner(b)));
    if(builders.length<2)return;
    const load=new Map(builders.map(b=>[b.id,0])),dispatched=new Set(this.city.citizens.filter(c=>!c.entity.destroyed&&c.task==='construction').map(c=>c.workProjectId));
    const projects=this.projects.filter(p=>!p.cancelled && p.status!=='completed' && p.builderId);
    for(const p of projects.filter(p=>p.labor>0||dispatched.has(p.id)))load.set(p.builderId,(load.get(p.builderId)||0)+Math.max(0,p.requiredLabor-p.labor));
    for(const p of projects.filter(p=>p.labor===0&&!dispatched.has(p.id)).sort((a,b)=>(b.priority||0)-(a.priority||0)||a.startedAt-b.startedAt)) {
      const options=builders.filter(b=>b.accountId!==p.accountId && contractorHandles(b.type,p.service) && this.city.economy.connected(b,{id:`site:${p.door.x}:${p.door.y}`,door:p.door}));
      options.sort((a,b)=>(load.get(a.id)||0)/Math.max(1,a.workers.length+(a.ownerId?1:0))-(load.get(b.id)||0)/Math.max(1,b.workers.length+(b.ownerId?1:0))||a.id-b.id);
      const next=options[0];if(!next)continue;
      if(p.builderId!==next.id){p.builderId=next.id;this.city.history.record('service',`Contrato ${p.id} atribuído a ${next.entity.properties.name} antes do início do trabalho.`,[p.accountId,next.accountId],{projectId:p.id});}
      load.set(next.id,(load.get(next.id)||0)+p.requiredLabor);
    }
  }
  updateHourly() {
    urbanismHourly(this.city);
    for(const project of this.projects){
      if(project.cancelled||project.status==='completed'||!['building','expansion'].includes(project.service)||project.kind==='open-air'||project.farmRelocation)continue;
      const building=this.city.building(project.buildingId),cells=(project.width||building?.width||1)*(project.depth||building?.depth||1)*(project.floors||1);
      project.requiredLabor=Math.max(project.requiredLabor,cells*DEVELOPMENT_RULES.laborPerCell);
    }
    if(this.projects.length>100){
      const referenced=new Set();
      for(const c of this.city.citizens){if(c.startupProjectId!=null)referenced.add(c.startupProjectId);if(c.workProjectId!=null)referenced.add(c.workProjectId);}
      let done=0;for(const p of this.projects)if((p.status==='completed'||p.cancelled)&&!referenced.has(p.id))done++;
      let drop=done-40;
      if(drop>0){
        let write=0;
        for(let i=0;i<this.projects.length;i++){
          const p=this.projects[i];
          if(drop>0&&(p.status==='completed'||p.cancelled)&&!referenced.has(p.id)){drop--;if(p.accountId&&!this.city.accounts.get(p.accountId)?.balance)this.city.accounts.delete(p.accountId);continue;}
          this.projects[write++]=p;
        }
        this.projects.length=write;
      }
    }
    this.ensurePlots();
    this.updateWear();
    this.planPublicWorks();
    const emergency=this.city.welfare.conditions().crisis,basic=new Set(['super_popular_housing','popular_housing','popular_luxury_housing','popular_refectory','public_toilet','kitchen','farm','farm_tower','bakery','market','greengrocer','mill','builder','quarry','carrier','cleaner','recycler','composting','waste_collector']);
    for (const p of [...this.projects].sort((a, b) => (b.priority||0)-(a.priority||0)||Number(a.service === 'lamp') - Number(b.service === 'lamp'))) {
      const defer=emergency&&p.accountId==='treasury'&&p.priority<90&&!basic.has(p.type)&&p.service!=='road-repair';
      p.waitingForBasicNeeds=defer;
      if(!defer)this.requestMaterials(p);
      if(p.status==='blocked')this.complete(p);
    }
    // Builders develop housing for sale; individual investors prefer premises for their own firms.
    const homeless = this.city.citizens.filter(c => !c.homeUnitId).length;
    const housingProjects = this.projects.filter(p => p.type === 'residential' && !p.cancelled && p.status !== 'completed');
    const availableHomes = [...this.city.housing.homes.values()].filter(h => this.city.housing.units(h).every(u => !u.tenantId && (u.forSale || u.forRent))).length;
    if (homeless + 3 > availableHomes && !housingProjects.length) {
      const builder = this.city.economy.businesses.find(b => b.type === 'builder');
      const p = this.plots.filter(p => p.ownerId === 'treasury' && p.forSale && !p.buildingId && !p.projectId && automaticBuildingSize('residential',p) && !['quarry','farm'].includes(p.type)).sort((a, b) => Math.abs(a.width * a.depth - 16) - Math.abs(b.width * b.depth - 16))[0];
      if (builder && p) {
        const owner = this.city.economy.citizen(builder.ownerId);
        if (owner && builder.balance < 50000 && owner.balance > 90000) this.city.transfer(owner.accountId, builder.accountId, 70000, 'Aporte para empreendimento imobiliário');
        if (builder.balance > p.price + 40000 && this.buyPlot(builder.accountId, p.id)) this.beginProject(builder.accountId, p.id, 'residential', { floors: 3, sell: true });
      }
    }
  }
  reconcile() {
    cleanupFarmRelocations(this.city);
    this.city.economy.appointMayor();
    for (const p of this.plots) if (p.buildingId && !this.city.building(p.buildingId)) { p.buildingId = null; p.forSale = true; }
    for (const project of this.projects) if (project.builderId && !this.city.building(project.builderId) && project.status !== 'completed' && !project.cancelled) { project.builderId = null; this.city.transfer(project.feeAccountId, project.accountId, this.city.accounts.get(project.feeAccountId)?.balance || 0, 'Estorno de contrato de construtora encerrada'); project.fee = 0; }
    for (const project of this.projects) if ((project.accountId === 'treasury' || this.city.accounts.get(project.accountId)?.municipal) && this.clientCitizen(project.accountId)) project.ownerId = this.clientCitizen(project.accountId).id;
    for (const p of this.projects) if (!p.cancelled && p.status !== 'completed' && ((p.service === 'expansion' && !this.city.building(p.buildingId)) || !this.clientCitizen(p.accountId) || (p.accountId !== 'treasury' && !this.city.society.citizen(p.ownerId)))) {
      this.city.transfer(p.feeAccountId, 'treasury', this.city.accounts.get(p.feeAccountId)?.balance || 0, 'Estorno de obra cancelada');
      p.cancelled = true; p.active = false; p.status = 'cancelled';
      if(p.materialAccountId){for(const shipment of this.city.logistics.shipments)if(shipment.buyer===p && !['delivered','cancelled'].includes(shipment.status))this.city.logistics.cancel(shipment);this.city.transfer(p.materialAccountId,this.city.accounts.has(p.accountId)?p.accountId:'treasury',this.city.accounts.get(p.materialAccountId)?.balance||0,'Estorno de capital de empreendimento cancelado');}
      const lot = this.plots.find(l => l.id === p.plotId); if (lot) { lot.projectId = null; if (p.service !== 'expansion') { lot.ownerId = 'treasury'; lot.forSale = true; } }
      const hall = this.city.buildings.find(b => b.type === 'townhall');
      for (const [good, qty] of Object.entries(p.inventory)) { const stored = Math.min(qty, hall ? inventoryFree(hall) : 0); if (hall) hall.inventory[good] += stored; this.city.economy.lost[good] += qty - stored; p.inventory[good] = 0; }
    }
    for (const lot of this.plots) if (lot.ownerId !== 'treasury' && !this.ownerCitizen(lot.ownerId)) { lot.ownerId = 'treasury'; lot.forSale = true; lot.forRent = false; }
  }
}
