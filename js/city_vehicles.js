import {dispatchBoatRelocations} from './city_boat_relocation.js';
import {dispatchRegularCrossings} from './city_boat_crossings.js?v=shared-crossings-1';
import {syncCitizenInterior} from './city_interiors.js?v=citizen-access-1';
import {planBoatTrip,releaseLocalBoatTrip,boatLandParking} from './city_boat_towing.js?v=shared-crossings-1';
import {mooringPosition} from './harbor_berths.js';
import {injuredCarryCapacity,injuryMovementFactor,injuryWorkFactor} from './city_injury_effects.js';
import {COLOR_PALETTE,colorAffinity,dislikesColor} from './city_colors.js';
import {INITIAL_CYCLE_STAGES} from './city_cycle_startup.js';
import {fictionalForeignBrand} from './city_external_trade.js';
import {inventoryFree} from './city_inventory.js';
import {reducedCadence} from './city_fast_forward.js';
import {surfaceElevation,tileAt,ROAD_TILES,roadTravelCost,canStep,wearRoad,ROAD_RULES} from './city_terrain.js?v=entrance-retaining-clearance-1';
import {BOAT_CLASSES} from './boat_types.js?v=local-sea-travel-2';
import {TILE_WATER} from './world_gen.js?v=terrain-generation-reset-2-map-default-128';
import {createSeaEdgeNavigation} from './sea_edge_navigation.js?v=sea-edge-routes-1';
import {gerarNomeModeloVeiculo} from './gerador_nomes_modelos.js';
import {CITY_FLOOR_HEIGHT} from './city_building_geometry.js';
import {dirtVisual} from './city_dirt.js';
import {washWork,reconcileVehicleWashJobs} from './city_vehicle_wash.js';
import {grassSpeedMultiplier} from './grass_growth.js';

const GROUND_VEHICLE_SPECS={
  bicicleta:{label:'Bicicleta',speed:8,seats:2,cargo:36},
  bicicleta_carga:{label:'Bicicleta de carga',speed:6.5,seats:2,cargo:96},
  carrinho:{label:'Carrinho de mão',speed:4,seats:1,cargo:72},
  patinete:{label:'Patinete',speed:7,seats:1,cargo:24},
  patins:{label:'Patins',speed:6,seats:1,cargo:24},
  skate:{label:'Skate',speed:6.5,seats:1,cargo:24},
};
const BOAT_VEHICLE_SPECS=Object.fromEntries(Object.entries(BOAT_CLASSES).map(([kind,boat])=>[kind,{label:boat.label,speed:boat.speed,seats:boat.capacity,cargo:boat.capacity}]));
export const VEHICLE_SPECS=Object.freeze({...GROUND_VEHICLE_SPECS,...BOAT_VEHICLE_SPECS});
export const MAX_CARGO_CAPACITY=Math.max(72,...Object.values(GROUND_VEHICLE_SPECS).map(spec=>spec.cargo));
const PERSONAL_MOBILITY=new Set(['bicicleta','bicicleta_carga','patinete','patins','skate']);
const CARPOOL_CANDIDATE_INDEX=new WeakMap();
const carpoolCell=(x,y)=>`${Math.floor(x/2)},${Math.floor(y/2)}`;
function indexCarpoolCandidate(index,citizen,order){const cell=carpoolCell(citizen.entity.x,citizen.entity.y),entry={citizen,order,cell};let group=index.cells.get(cell);if(!group)index.cells.set(cell,group=[]);group.push(entry);index.entries.set(citizen,entry);}
function refreshCarpoolCandidate(index,citizen){const previous=index.entries.get(citizen);if(!previous)return;const group=index.cells.get(previous.cell),at=group?.indexOf(previous)??-1;if(at>=0)group.splice(at,1);if(group&&!group.length)index.cells.delete(previous.cell);indexCarpoolCandidate(index,citizen,previous.order);}
function nearbyCarpoolCandidates(index,x,y){const bx=Math.floor(x/2),by=Math.floor(y/2),nearby=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)for(const entry of index.cells.get(`${bx+dx},${by+dy}`)||[])nearby.push(entry);nearby.sort((a,b)=>a.order-b.order);return nearby;}
function buildCarpoolCandidateIndex(city){const index={cells:new Map(),entries:new WeakMap()},people=city._movingCitizens||city.citizens;for(let i=0;i<people.length;i++)indexCarpoolCandidate(index,people[i],i);return index;}
export const VEHICLE_RECIPES=Object.freeze({
  bicicleta:{quadro:1,rodas:2,corrente:1,selim:1,rolamentos:2},
  bicicleta_carga:{quadro:2,rodas:3,corrente:1,selim:1,plataforma:1,rolamentos:3},
  patinete:{quadro:1,plataforma:1,rodas:2,rolamentos:2},
  patins:{botas:1,rodas:8,rolamentos:4},
  skate:{plataforma:1,rodas:4,rolamentos:2},
  canoe:{casco_naval:1,cordas:1},
  launch:{casco_naval:2,ferragens_navais:1,mastros:1,velas:1,cordas:2},
  ferry:{casco_naval:5,ferragens_navais:3,mastros:2,velas:2,cordas:4},
  cargo:{casco_naval:9,ferragens_navais:6,mastros:3,velas:3,cordas:6},
});
const parts=new Set([...Object.values(VEHICLE_RECIPES).flatMap(r=>Object.keys(r)),'pecas']);
const vehicleDirtState=v=>({...Object.fromEntries(['dirtSources','dirtZones','dirtContactLoads','dirtTints'].filter(k=>v[k]).map(k=>[k,structuredClone(v[k])])),...(v.dirtTintColor!=null?{dirtTintColor:v.dirtTintColor}:{})});
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};

/** Human-powered mobility, component provenance, real trips and repairs. */
export class CityVehicles {
  constructor(city){this.city=city;this.units=new Map();this.models=new Map();this.batches=[];this.lines=[];this.washJobs=[];this.nextId=1;this.nextModelId=1;this.nextBatchId=1;this.nextWashJobId=1;this.lastHour=null;this.activeCount=0;this.boatCount=0;this.stats={distance:0,passengers:0,fares:0,repairs:0,washes:0};}
  createBoatVehicle(kind,ownerAccountId){
    if(!BOAT_CLASSES[kind])return null;const city=this.city,signature=`harbor-fleet:${kind}`;let model=this.models.get(signature);
    if(!model){const id=this.nextModelId++;model={id,signature,kind,manufacturerId:null,brand:'Frota do porto',name:`${BOAT_CLASSES[kind].label} municipal`,components:[],createdAt:city.minute,initial:true};this.models.set(signature,model);}
    const id=this.nextId++,position=city.worldPort.berth||city.worldPort.door,x=position.x+.5,y=position.y+.5,v={id,good:kind,boatClass:kind,modelId:model.id,manufacturerId:null,holderAccountId:null,ownerAccountId:ownerAccountId||city.worldPort.accountId,active:true,initial:true,scrapped:false,condition:100,color:BOAT_CLASSES[kind].color,distance:0,passengerIds:[],driverId:null,journey:null,status:'Atracado',createdAt:city.minute,pickLength:kind==='cargo'?5:kind==='ferry'?3.7:kind==='launch'?2.5:2.8,pickWidth:kind==='cargo'?2.2:kind==='ferry'?1.8:kind==='launch'?1.2:.75,pickHeight:kind==='cargo'?2.8:kind==='ferry'?2.1:kind==='launch'?1.8:1.3,angle:0};
    v.x=x;v.y=y;v.altitude=surfaceElevation(city.world,x,y);v.entity=city.createEntity({x,y,altitude:v.altitude,properties:{name:`${model.brand} · ${model.name}`,cityVehicle:v,render:{color:v.color}}});this.units.set(id,v);this.boatCount++;this.parkBoat(v);return v;
  }
  parkBoat(boat,berth=this.city.worldPort.berth){
    const occupied=[...this.units.values()].filter(v=>v!==boat&&v.boatClass&&!v.scrapped).map(v=>({x:v.x,y:v.y,radius:(v.pickLength||2)/2}));
    const point=mooringPosition(this.city.world,berth,occupied,(boat.pickLength||2)/2);if(!point)return false;
    boat.x=point.x;boat.y=point.y;if(boat.entity){boat.entity.x=point.x;boat.entity.y=point.y;}return true;
  }
  provisionBoatSales(port){
    if(this.initialBoatSales)return;this.initialBoatSales=true;
    for(const kind of ['canoe','canoe','canoe','canoe','canoe','canoe','launch','launch','launch','ferry','ferry','cargo','cargo']){
      const boat=this.createBoatVehicle(kind,port.accountId);if(!boat)continue;
      const signature=`initial-boat-import:${kind}`;let model=this.models.get(signature);
      if(!model){model={id:this.nextModelId++,signature,kind,brand:fictionalForeignBrand(kind),name:`${BOAT_CLASSES[kind].label} de entrada`,initial:true,createdAt:this.city.minute,components:Object.entries(VEHICLE_RECIPES[kind]).map(([good,quantity])=>({good,quantity,producerId:`import:${good}`,producerName:fictionalForeignBrand(good),brand:fictionalForeignBrand(good),origin:'Importação inicial',design:1}))};this.models.set(signature,model);}
      boat.modelId=model.id;boat.active=false;boat.imported=true;boat.ownerAccountId=port.accountId;boat.holderAccountId=port.accountId;boat.status='À venda no porto';port.inventory[kind]=(port.inventory[kind]||0)+1;this.city.economy.initialStock[kind]=(this.city.economy.initialStock[kind]||0)+1;boat.entity.properties.name=`${model.brand} · ${model.name}`;this.parkBoat(boat);
      // Light boats for sale must be reachable by a towing bicycle.
      if(['canoe','launch'].includes(kind))this.placeDisplay(boat,port);
    }
  }
  personalMobilityAssets(accountId){
    const allowed=new Set(['bicicleta','bicicleta_carga','patinete','patins','skate']);
    return [...this.units.values()].filter(v=>v.active&&!v.scrapped&&v.ownerAccountId===accountId&&allowed.has(v.good)).map(v=>({vehicleId:v.id,good:v.good,color:v.color,condition:v.condition,distance:v.distance,...vehicleDirtState(v),model:(()=>{const m=this.model(v);return m?{brand:m.brand,name:m.name,components:structuredClone(m.components||[])}:null;})()}));
  }
  reserveWorldMigrationAssets(transferId,accountId){
    const assets=[...this.units.values()].filter(v=>v.ownerAccountId===accountId&&['bicicleta','bicicleta_carga','patinete','patins','skate'].includes(v.good)&&v.active&&!v.scrapped);
    if(assets.some(v=>v.driverId||v.mechanicId||v.washerId||v.washJobId||v.paintJobId||v.serviceBodyId||v.ferrying||v.worldMigrationPending))return false;
    for(const v of assets)v.worldMigrationPending=transferId;
    return true;
  }
  cancelWorldMigrationAssets(transferId){for(const v of this.units.values())if(v.worldMigrationPending===transferId)delete v.worldMigrationPending;return true;}
  departWorldMigrationAssets(transferId,accountId){
    const assets=[];for(const v of [...this.units.values()])if(v.worldMigrationPending===transferId&&v.ownerAccountId===accountId){assets.push({vehicleId:v.id,good:v.good,color:v.color,condition:v.condition,distance:v.distance,...vehicleDirtState(v),model:(()=>{const m=this.model(v);return m?{brand:m.brand,name:m.name,components:structuredClone(m.components||[])}:null;})()});v.scrapped=true;v.active=false;v.worldMigrationPending=null;if(v.entity)v.entity.destroyed=true;this.units.delete(v.id);this.activeCount=Math.max(0,this.activeCount-1);}
    return assets;
  }
  receiveWorldMigrationAssets(accountId,assets,transferId){
    if(!Array.isArray(assets))return false;const city=this.city,position=city.world.spawnCenter||{x:0,y:0};
    for(const asset of assets){if(!['bicicleta','bicicleta_carga','patinete','patins','skate'].includes(asset.good))return false;const signature=`migrated:${asset.model?.brand||'Mobilidade'}:${asset.model?.name||asset.good}`;let model=this.models.get(signature);if(!model){model={id:this.nextModelId++,signature,kind:asset.good,manufacturerId:null,brand:asset.model?.brand||'Bem pessoal',name:asset.model?.name||VEHICLE_SPECS[asset.good].label,components:structuredClone(asset.model?.components||[]),initial:true,migrated:true,createdAt:city.minute};this.models.set(signature,model);}const id=this.nextId++,v={id,good:asset.good,modelId:model.id,manufacturerId:null,holderAccountId:null,ownerAccountId:accountId,active:true,status:'Estacionado após mudança',scrapped:false,condition:Math.max(20,Math.min(100,asset.condition||100)),color:asset.color,distance:asset.distance||0,...vehicleDirtState(asset),passengerIds:[],driverId:null,journey:null,migratedAt:city.minute,migrationTransferId:transferId,pickLength:asset.good==='bicicleta_carga'?2.5:1.7,pickWidth:asset.good==='bicicleta_carga'?1.2:.75,pickHeight:asset.good==='bicicleta_carga'?1.8:1.3};v.x=position.x+.5;v.y=position.y+.5;v.altitude=surfaceElevation(city.world,v.x,v.y);v.entity=city.createEntity({x:v.x,y:v.y,altitude:v.altitude,properties:{name:`${model.brand} · ${model.name}`,cityVehicle:v,render:{color:v.color}}});this.units.set(id,v);this.activeCount++;}
    return true;
  }
  ensureHarborEdgeRoute(port){
    if(!port)return false;const city=this.city,world=city.world,navigation=createSeaEdgeNavigation(world);if(!navigation)return false;
    const current=navigation.pathFrom(port.berth);if(current){port.edgeRoute=current;port.edgeRouteRevision=world.revision||0;return true;}
    const origin=port.door||port,width=world.width,height=world.height,total=width*height,distance=new Int32Array(total),queue=new Int32Array(total);distance.fill(-1);let head=0,tail=0;
    const seed=(x,y)=>{if(x<0||y<0||x>=width||y>=height||distance[y*width+x]>=0||!city.walkable(x,y))return;distance[y*width+x]=0;queue[tail++]=y*width+x;};
    const sx=Math.floor(origin.x),sy=Math.floor(origin.y);seed(sx,sy);if(!tail)for(const[dx,dy]of [[1,0],[0,1],[-1,0],[0,-1]])seed(sx+dx,sy+dy);
    let harbor=null;
    while(head<tail&&!harbor){const index=queue[head++],x=index%width,y=Math.floor(index/width);for(const[dx,dy]of [[1,0],[0,1],[-1,0],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=width||ny>=height)continue;if(world.getTile(nx,ny)===TILE_WATER&&navigation.reachable({x:nx,y:ny})){harbor={door:{x,y},berth:{x:nx,y:ny}};break;}}if(harbor)break;for(const[dx,dy]of [[1,0],[0,1],[-1,0],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=width||ny>=height)continue;const next=ny*width+nx;if(distance[next]>=0||!city.walkable(nx,ny)||!canStep(world,x,y,nx,ny))continue;distance[next]=distance[index]+1;queue[tail++]=next;}}
    if(!harbor){port.edgeRoute=null;port.edgeRouteRevision=world.revision||0;return false;}
    const changed=port.berth?.x!==harbor.berth.x||port.berth?.y!==harbor.berth.y;port.door=harbor.door;port.berth=harbor.berth;port.x=harbor.door.x;port.y=harbor.door.y;port.edgeRoute=navigation.pathFrom(harbor.berth);port.edgeRouteRevision=world.revision||0;
    if(changed){const route=port.edgeRoute||[],offsets={canoe:0,launch:1,ferry:3,cargo:5};for(const vessel of this.units.values())if(vessel.boatClass&&(vessel.harborFleet||vessel.journey?.kind==='harbor-patrol')&&!vessel.driverId){delete vessel.waterRoute;delete vessel.waterRouteIndex;vessel.journey=null;vessel.harborFleet=true;vessel.status='Disponível no porto';const point=route[Math.min(offsets[vessel.boatClass]||0,route.length-1)];if(point){vessel.x=point.x;vessel.y=point.y;vessel.entity.x=point.x;vessel.entity.y=point.y;vessel.altitude=surfaceElevation(world,point.x,point.y);vessel.entity.altitude=vessel.altitude;}}}
    return !!port.edgeRoute;
  }
  initializeHarborFleet(port){
    if(!port||!this.ensureHarborEdgeRoute(port))return 0;
    const existing=[...this.units.values()].filter(boat=>boat.boatClass&&boat.active&&!boat.scrapped&&boat.ownerAccountId===port.accountId);
    if(!existing.length&&!this.harborServiceProvisioned){const boat=this.createBoatVehicle('ferry',port.accountId);if(boat){boat.harborFleet=true;boat.status='Ferry municipal disponível para serviço';}}
    this.provisionBoatSales(port);
    this.harborServiceProvisioned=true;this.harborFleetInitialized=true;return existing.length||1;
  }
  groundPath(start,goal){return this.city.findPath(start,goal,{allowSkybridges:false,allowBoats:false});}
  ferryPath(vehicle,goal){
    const ferryLoad=vehicle.good==='bicicleta_carga'?4:['bicicleta','patinete','patins','skate'].includes(vehicle.good)?2:1;
    return this.city.findPath({x:vehicle.x,y:vehicle.y,properties:{vehicle:{ferryLoad}}},goal,{allowSkybridges:false,allowBoats:true});
  }
  equipInitialWorkers(){
    if(this.initialWorkersEquipped)return;
    this.initialWorkersEquipped=true;const city=this.city,seen=new Set();
    for(const b of city.buildings.filter(b=>b.active&&['builder','carrier','townhall'].includes(b.type))){
      const good=b.type==='townhall'?'bicicleta':'bicicleta_carga',signature=`initial-equipment:${good}`;
      let model=this.models.get(signature);
      for(const id of b.workers){
        const c=city.society.citizen(id);if(!c||c.entity.destroyed||c.jobId!==b.id||seen.has(id))continue;seen.add(id);
        if(!model){model={id:this.nextModelId++,signature,kind:good,manufacturerId:null,brand:'Equipamento inicial',name:VEHICLE_SPECS[good].label,components:[],initial:true,createdAt:city.minute};this.models.set(signature,model);}
        const vehicleId=this.nextId;this.registerUnits(b,good,1,model.id);const v=this.units.get(vehicleId);
        this.activate(v,c.accountId,b);v.initial=true;v.manufacturerId=null;v.initialEmployerId=b.id;this.freeParking(v);
        v.x=v.entity.x=c.entity.x;v.y=v.entity.y=c.entity.y;v.altitude=surfaceElevation(city.world,v.x,v.y);
        this.parkNearby(v,c.entity);
        v.ownershipHistory=[{minute:city.minute,from:'initial-equipment',fromName:'Patrimônio inicial',to:c.accountId,toName:c.entity.properties.name,price:0,reason:`Equipamento inicial de trabalho: ${b.entity.properties.name}`}];
        city.economy.initialStock[good]++;
        city.history.record('ownership',`${c.entity.properties.name} começou com ${VEHICLE_SPECS[good].label.toLowerCase()} para trabalhar em ${b.entity.properties.name}.`,[c.accountId,b.accountId],{vehicleId:v.id,buildingId:b.id,good,initial:true});
      }
    }
  }
  initializeStarterStock(){
    const city=this.city,assembler=city.buildings.find(b=>b.type==='cycle_assembler'&&b.active&&!b.entity.destroyed);if(!assembler)return;
    const population=city.initialPopulation||city.citizens.length;
    if(!assembler.initialVehicleStockCreated){
      assembler.initialVehicleStockCreated=true;const stock={bicicleta:64,bicicleta_carga:16,patinete:24,patins:16,skate:16};
      for(const [good,base]of Object.entries(stock)){const quantity=Math.max(3,Math.round(base*population/512));if(inventoryFree(assembler)<quantity)break;assembler.inventory[good]=(assembler.inventory[good]||0)+quantity;const firstId=this.nextId;this.registerUnits(assembler,good,quantity);const firstVehicle=this.units.get(firstId);if(good==='bicicleta_carga'&&firstVehicle)firstVehicle.funeralFleetReserve=true;const model=this.model(firstVehicle);if(model&&!model.initialPartsSeeded){model.initialPartsSeeded=true;model.components=Object.entries(VEHICLE_RECIPES[good]||{}).map(([part,amount])=>({good,quantity:amount,producerId:`import:${part}`,producerName:fictionalForeignBrand(part),brand:fictionalForeignBrand(part),origin:'Importação internacional',design:1}));}city.economy.produced[good]=(city.economy.produced[good]||0)+quantity;city.economy.recordGoods('initial-vehicle-stock',good,quantity,null,assembler.id);}
    }
    if(!assembler.initialHandcartStockCreated){
      const quantity=Math.max(4,Math.round(8*population/512));
      if(inventoryFree(assembler)>=quantity){assembler.initialHandcartStockCreated=true;assembler.inventory.carrinho=(assembler.inventory.carrinho||0)+quantity;this.registerUnits(assembler,'carrinho',quantity);city.economy.initialStock.carrinho=(city.economy.initialStock.carrinho||0)+quantity;city.economy.recordGoods('initial-vehicle-stock','carrinho',quantity,null,assembler.id);}
    }
  }
  parkingSites(){
    return this.city.buildings.filter(b=>b.type==='bike_rack'&&b.active&&!b.entity.destroyed).map(b=>{
      b.bikeSlots??=Array.from({length:b.width*b.depth*2},(_,index)=>({index,x:b.entity.x+Math.floor(index/2)%b.width+(index%2?.75:.25),y:b.entity.y+Math.floor(index/(b.width*2))+.5,vehicleId:null,reservedBy:null}));return b;
    });
  }
  parkingReport(){
    const sites=this.parkingSites(),vehicles=[...this.units.values()].filter(v=>v.active&&!v.scrapped&&PERSONAL_MOBILITY.has(v.good)),required=Math.max(2,Math.ceil(vehicles.length/12));
    return {sites,required,missing:Math.max(0,required-sites.length),capacity:sites.reduce((n,b)=>n+b.bikeSlots.length,0),occupied:sites.reduce((n,b)=>n+b.bikeSlots.filter(s=>s.vehicleId!=null).length,0),reserved:sites.reduce((n,b)=>n+b.bikeSlots.filter(s=>s.reservedBy!=null).length,0),outside:vehicles.filter(v=>!v.driverId&&(!v.parking||v.parking.kind==='roadside')).length};
  }
  reserveParking(v,goal,maxDistance=12){
    if(!PERSONAL_MOBILITY.has(v.good))return null;
    const choices=this.parkingSites().filter(b=>Math.hypot(b.door.x-goal.x,b.door.y-goal.y)<=maxDistance).sort((a,b)=>Math.hypot(a.door.x-goal.x,a.door.y-goal.y)-Math.hypot(b.door.x-goal.x,b.door.y-goal.y));
    for(const b of choices)for(const slot of b.bikeSlots){if(slot.vehicleId!=null||slot.reservedBy!=null)continue;if(!this.city.walkable(Math.floor(slot.x),Math.floor(slot.y))||this.groundPath(slot,goal)===null)continue;slot.reservedBy=v.id;return {rackId:b.id,index:slot.index,x:slot.x,y:slot.y};}return null;
  }
  roadsideParking(v,goal,maxDistance=8){
    if(!PERSONAL_MOBILITY.has(v.good)&&v.good!=='carrinho')return null;
    const city=this.city,candidates=[],occupied=new Set();
    for(const other of this.units.values())if(other.id!==v.id&&!other.scrapped)for(const p of [other.parking,other.reservedParking])if(p)occupied.add(`${Math.floor(p.x)},${Math.floor(p.y)}`);
    for(let dy=-maxDistance;dy<=maxDistance;dy++)for(let dx=-maxDistance;dx<=maxDistance;dx++){
      const x=Math.floor(goal.x)+dx,y=Math.floor(goal.y)+dy;
      if(!city.walkable(x,y)||ROAD_TILES.has(tileAt(city.world,x,y))||city.world.hasSidewalk?.(x,y))continue;
      const neighbor=[[1,0],[-1,0],[0,1],[0,-1]].find(([sx,sy])=>ROAD_TILES.has(tileAt(city.world,x+sx,y+sy))&&canStep(city.world,x,y,x+sx,y+sy));
      if(!neighbor||occupied.has(`${x},${y}`))continue;
      if(city.buildings.some(b=>!b.entity.destroyed&&x>=b.entity.x&&x<b.entity.x+b.width&&y>=b.entity.y&&y<b.entity.y+b.depth))continue;
      const spot={kind:'roadside',x:x+.5,y:y+.5,angle:neighbor[0]?0:Math.PI/2};
      candidates.push(spot);
    }
    candidates.sort((a,b)=>Math.hypot(a.x-goal.x,a.y-goal.y)-Math.hypot(b.x-goal.x,b.y-goal.y));
    return candidates.find(spot=>this.groundPath(spot,goal)!==null)||null;
  }
  destinationParking(v,goal){return this.reserveParking(v,goal)||this.roadsideParking(v,goal);}
  freeParking(v,reservation=false){
    const point=reservation?v.reservedParking:v.parking,b=point&&this.city.building(point.rackId),slot=b?.bikeSlots?.[point.index];
    if(slot){if(reservation&&slot.reservedBy===v.id)slot.reservedBy=null;if(!reservation&&slot.vehicleId===v.id)slot.vehicleId=null;}
    if(reservation)v.reservedParking=null;else v.parking=null;
  }
  parkNearby(v,goal){
    const spot=this.destinationParking(v,goal);if(!spot)return false;v.reservedParking=spot;return this.occupyParking(v,spot);
  }
  occupyParking(v,spot){
    if(spot.kind==='roadside'){
      this.freeParking(v);v.parking={...spot};v.reservedParking=null;
      v.x=v.entity.x=spot.x;v.y=v.entity.y=spot.y;v.angle=spot.angle;v.altitude=surfaceElevation(this.city.world,v.x,v.y);v.status='Estacionado ao lado da rua';return true;
    }
    const b=this.city.building(spot.rackId),slot=b?.bikeSlots?.[spot.index];if(!slot||slot.reservedBy!==v.id||slot.vehicleId!=null)return false;
    this.freeParking(v);slot.vehicleId=v.id;slot.reservedBy=null;v.parking=spot;v.reservedParking=null;v.x=v.entity.x=spot.x;v.y=v.entity.y=spot.y;v.angle=0;v.altitude=surfaceElevation(this.city.world,v.x,v.y);v.status='Estacionado no bicicletário';return true;
  }
  productionStatus(){
    const city=this.city,types=[...INITIAL_CYCLE_STAGES,'safety_equipment','bicycle_rental','ropeworks','sailmaker','marine_fittings','marine_lumberyard','mast_factory','shipyard','boat_shop','boat_workshop'];
    return types.filter(type=>city.buildingTypes[type]).map(type=>{const firms=city.economy.businesses.filter(b=>b.type===type&&b.active&&!b.entity.destroyed),projects=city.development.projects.filter(p=>p.type===type&&!p.cancelled&&p.status!=='completed'),spec=city.buildingTypes[type];return{type,label:spec.label,active:firms.length,planned:projects.length,workers:firms.reduce((n,b)=>n+b.workers.length,0),missing:firms.flatMap(b=>{const plan=this.recipeFor(b),inputs=plan?.inputs||spec.inputs||{};return Object.entries(inputs).filter(([good,q])=>(b.inventory[good]||0)<q*(plan?.size||1)).map(([good])=>city.economy.goods[good]?.label||good);}).filter((s,i,a)=>a.indexOf(s)===i),buildingId:firms[0]?.id};});
  }
  recipeFor(b){
    if(b.type==='skate_workshop')return {inputs:VEHICLE_RECIPES.skate,good:'skate',size:1};
    if(b.type==='boat_shop')return {inputs:{canoe:1,launch:1,ferry:1,cargo:1},good:null,size:1};
    if(b.type==='shipyard'){
      const targets={canoe:1,launch:1,ferry:1,cargo:1},units=[...this.units.values()].filter(v=>!v.scrapped&&!v.active&&v.manufacturerId!=null&&['shipyard','boat_shop'].some(type=>this.city.buildings.some(site=>site.type===type&&site.accountId===v.holderAccountId&&site.active&&!site.entity.destroyed)));
      const good=BOAT_CLASSES[b.vehicleKind]?b.vehicleKind:Object.keys(targets).sort((a,z)=>units.filter(v=>v.good===a).length/targets[a]-units.filter(v=>v.good===z).length/targets[z])[0];
      return {inputs:VEHICLE_RECIPES[good],good,size:b.vehicleBatchSize||1};
    }
    if(b.type!=='cycle_assembler')return null;
    let good=b.vehicleKind;
    if(!good){const units=[...this.units.values()].filter(v=>!v.scrapped),companies=this.city.economy.businesses.filter(b=>b.active&&!b.entity.destroyed),cargoBikeTarget=companies.reduce((n,b)=>n+Math.max(1,Math.ceil(b.workers.length/4)),0),targets={bicicleta:Math.max(2,this.city.citizens.length/30),bicicleta_carga:Math.max(1,cargoBikeTarget),patinete:Math.max(1,this.city.citizens.length/80),patins:Math.max(1,this.city.citizens.length/60)};
      good=Object.keys(targets).sort((a,b)=>units.filter(v=>v.good===a).length/targets[a]-units.filter(v=>v.good===b).length/targets[b])[0];}
    // A new factory should be able to complete its first vehicle from one
    // component set; requiring the default three-unit lot hid production for
    // a long time while every upstream supplier was still ramping up.
    return {inputs:VEHICLE_RECIPES[good],good,size:b.vehicleBatchSize||1};
  }
  configureAssembly(id,kind,size){
    const b=this.city.building(id),validKinds=b?.type==='shipyard'?Object.keys(BOAT_CLASSES):['bicicleta','bicicleta_carga','patinete','patins'];if(b&&['cycle_assembler','shipyard'].includes(b.type)&&kind==='auto'&&!b.vehicleAssembly){b.vehicleKind=null;b.vehicleBatchSize=null;this.city.economy.updateDemand();return true;}if(!b||!['cycle_assembler','shipyard'].includes(b.type)||!validKinds.includes(kind)||!Number.isInteger(size)||size<1||size>12||b.vehicleAssembly)return this.city.fail('Escolha um lote de 1 a 12 veículos; conclua o lote atual antes de mudar.');
    if(Object.values(VEHICLE_RECIPES[kind]).reduce((n,q)=>n+q,0)*size>b.inventoryCapacity)return this.city.fail('Amplie o armazém ou escolha um lote menor para receber todas as peças.');
    b.vehicleKind=kind;b.vehicleBatchSize=size;b.productionLabor=0;this.city.economy.updateDemand();return true;
  }
  discardComponents(b,good,quantity){let remaining=quantity;const lots=b.componentLots?.[good];if(!lots)return;while(remaining>0&&lots.length){const lot=lots[0],take=Math.min(remaining,lot.quantity);lot.quantity-=take;remaining-=take;if(!lot.quantity)lots.shift();}}
  coherentLots(b,good){const groups=new Map();for(const lot of b.componentLots?.[good]||[]){const id=JSON.stringify([lot.producerId,lot.design,lot.brand]),old=groups.get(id);if(old)old.quantity+=lot.quantity;else groups.set(id,{producerId:lot.producerId,producerName:lot.producerName,brand:lot.brand||null,origin:lot.origin||'Produção local',design:lot.design,quantity:lot.quantity});}if(!groups.size&&b.inventory[good]>0)groups.set('legacy',{producerId:'origem não identificada',design:1,quantity:b.inventory[good]});return [...groups.values()].sort((a,b)=>b.quantity-a.quantity);}
  revisePart(id){const b=this.city.building(id);if(!b||!Object.keys(this.city.buildingTypes[b.type]?.outputs||{}).some(g=>parts.has(g)))return false;b.partDesign=(b.partDesign||1)+1;return true;}
  produced(b,outputs){for(const [good,quantity]of Object.entries(outputs)){if(parts.has(good)){b.componentLots??={};(b.componentLots[good]??=[]).push({producerId:b.id,producerName:b.entity.properties.name,design:b.partDesign||1,quantity});}if(VEHICLE_SPECS[good])this.registerUnits(b,good,quantity);}}
  loseStock(holder,good,quantity){if(VEHICLE_SPECS[good])for(const v of [...this.units.values()].filter(v=>!v.active&&!v.scrapped&&v.good===good&&v.holderAccountId===holder.accountId).slice(0,quantity)){v.scrapped=true;v.holderAccountId=null;if(v.entity)v.entity.destroyed=true;}if(parts.has(good))this.discardComponents(holder,good,quantity);}
  moveStock(from,to,good,quantity){
    if(parts.has(good)){
      from.componentLots??={};to.componentLots??={};const source=from.componentLots[good]??=[],target=to.componentLots[good]??=[];let remaining=quantity;
      while(remaining>0&&source.length){const lot=source[0],take=Math.min(remaining,lot.quantity);target.push({...lot,quantity:take});lot.quantity-=take;remaining-=take;if(!lot.quantity)source.shift();}
      if(remaining)target.push({producerId:from.externalImport?`import:${good}`:from.entity?.id??from.id,producerName:from.entity?.properties?.name||from.name,brand:from.importBrand||null,origin:from.externalImport?'Importação internacional':'Produção local',design:from.partDesign||1,quantity:remaining});
    }
    if(VEHICLE_SPECS[good])for(const v of [...this.units.values()].filter(v=>!v.active&&!v.scrapped&&v.good===good&&v.holderAccountId===from.accountId).slice(0,quantity)){v.holderAccountId=to.accountId;if(to.seller&&to.buyer){if(v.entity)v.entity.destroyed=true;v.status='Em transporte';}else{this.recordOwner(v,to.accountId,from.cost?from.cost/from.quantity:0,'Transferência na cadeia de comercialização');this.placeDisplay(v,to);}}
  }
  takeComponents(b,recipe,quantity){
    const bill=[];b.componentLots??={};
    for(const [good,count]of Object.entries(recipe)){
      let remaining=count*quantity;const lots=b.componentLots[good]??=[],supplier=this.coherentLots(b,good).find(l=>l.quantity>=remaining);
      for(let i=0;i<lots.length&&remaining>0;){const lot=lots[i];if(supplier&&(lot.producerId!==supplier.producerId||lot.design!==supplier.design||(lot.brand||null)!==supplier.brand)){i++;continue;}const take=Math.min(remaining,lot.quantity);bill.push({good,producerId:lot.producerId,producerName:lot.producerName||this.city.building(lot.producerId)?.entity.properties.name,brand:lot.brand||null,origin:lot.origin||'Produção local',design:lot.design,quantity:take});lot.quantity-=take;remaining-=take;if(!lot.quantity)lots.splice(i,1);else i++;}
      if(remaining)bill.push({good,producerId:'origem não identificada',design:1,quantity:remaining});
      b.inventory[good]-=count*quantity;this.city.economy.consumed[good]+=count*quantity;this.city.economy.recordGoods('vehicle-assembly-input',good,count*quantity,b.id,null);
    }const grouped=new Map();for(const p of bill){const id=JSON.stringify([p.good,p.producerId,p.design,p.brand]),old=grouped.get(id);if(old)old.quantity+=p.quantity;else grouped.set(id,{...p});}return [...grouped.values()];
  }
  assemblyWork(b,c){
    const city=this.city,plan=this.recipeFor(b);if(!plan)return false;
    if(!b.vehicleAssembly){
      const consistent=Math.min(...Object.entries(plan.inputs).map(([g,n])=>Math.floor((this.coherentLots(b,g)[0]?.quantity||0)/n)));
      if(b.vehicleBatchSize&&consistent<plan.size)return false;
      plan.size=Math.min(plan.size,consistent);if(plan.size<1)return false;
      if(inventoryFree(b)<plan.size||!Object.entries(plan.inputs).every(([g,n])=>b.inventory[g]>=n*plan.size)||b.inventory[plan.good]>=12)return false;
      const components=this.takeComponents(b,plan.inputs,plan.size),signature=JSON.stringify([b.id,plan.good,Object.entries(plan.inputs),components.map(p=>[p.good,p.producerId,p.design,p.brand,p.quantity/plan.size]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))]);
      let model=this.models.get(signature);
      if(!model){const id=this.nextModelId++;model={id,signature,kind:plan.good,manufacturerId:b.id,brand:b.entity.properties.name,name:gerarNomeModeloVeiculo({tipo:plan.good,rotulo:VEHICLE_SPECS[plan.good].label,codigo:`${id}-${String(hash(signature)%1000).padStart(3,'0')}`,assinatura:signature}),components:components.map(p=>({...p,quantity:p.quantity/plan.size})),createdAt:city.minute};this.models.set(signature,model);}
      const labor={canoe:85,launch:150,ferry:280,cargo:440};const batch={id:this.nextBatchId++,modelId:model.id,manufacturerId:b.id,good:plan.good,quantity:plan.size,components,startedAt:city.minute,labor:0,requiredLabor:(labor[plan.good]||80)*plan.size,status:'assembly'};
      b.vehicleAssembly=batch;this.batches.push(batch);city.log(`${model.brand}: iniciado lote ${batch.id}, ${plan.size} unidades de ${model.name}.`,'production',[],{kind:'vehicle-batch-started',buildingId:b.id,batchId:batch.id,modelId:model.id});
    }
    const batch=b.vehicleAssembly;batch.labor+=(1+(c.skills.maintenance||0)/80)*injuryWorkFactor(c);c.action=`Montando lote ${batch.id}: ${batch.good}`;
    if(batch.labor<batch.requiredLabor)return true;
    if(inventoryFree(b)<batch.quantity)return false;
    b.inventory[batch.good]+=batch.quantity;city.economy.produced[batch.good]+=batch.quantity;city.economy.recordGoods('vehicle-production',batch.good,batch.quantity,null,b.id);
    this.registerUnits(b,batch.good,batch.quantity,batch.modelId,batch.id);batch.status='completed';batch.completedAt=city.minute;b.vehicleAssembly=null;return true;
  }
  registerUnits(b,good,quantity,modelId=null,batchId=null){
    if(!VEHICLE_SPECS[good])return;
    if(modelId==null){const signature=`${b.id}:${good}:${b.partDesign||1}`,existing=this.models.get(signature);let model=existing;if(!model){model={id:this.nextModelId++,signature,kind:good,manufacturerId:b.id,brand:b.entity.properties.name,name:gerarNomeModeloVeiculo({tipo:good,rotulo:VEHICLE_SPECS[good].label,codigo:b.partDesign||1,assinatura:signature}),components:Object.entries(VEHICLE_RECIPES[good]||{}).map(([good,quantity])=>({good,quantity,producerId:b.id,design:1})),createdAt:this.city.minute};this.models.set(signature,model);}modelId=model.id;}
    for(let i=0;i<quantity;i++){const id=this.nextId++,boat=BOAT_CLASSES[good],v={id,good,modelId,batchId,manufacturerId:b.id,holderAccountId:b.accountId,ownerAccountId:b.accountId,active:false,scrapped:false,condition:100,color:boat?.color||COLOR_PALETTE[(b.id+i*7)%COLOR_PALETTE.length].hex,distance:0,passengerIds:[],driverId:null,journey:null,...(boat?{boatClass:good,pickLength:good==='cargo'?5:good==='ferry'?3.7:good==='launch'?2.5:2.8,pickWidth:good==='cargo'?2.2:good==='ferry'?1.8:good==='launch'?1.2:.75,pickHeight:good==='cargo'?2.8:good==='ferry'?2.1:good==='launch'?1.8:1.3}: {})};v.createdAt=this.city.minute;v.ownershipHistory=[{minute:this.city.minute,from:null,to:b.accountId,toName:b.entity.properties.name,price:0,reason:'Fabricação'}];this.units.set(id,v);if(boat)this.boatCount++;this.placeDisplay(v,b);}
  }
  placeDisplay(v,building,slotOverride=null){
    if(v.boatClass){if(!v.entity||v.entity.destroyed)v.entity=this.city.createEntity({x:0,y:0,properties:{name:`${this.model(v)?.brand} · ${this.model(v)?.name}`,cityVehicle:v}});if(building.waterfront?.berth)this.parkBoat(v,building.waterfront.berth);else{const yard=boatLandParking(this.city,building,v)||building.door;v.x=yard.x;v.y=yard.y;v.altitude=surfaceElevation(this.city.world,v.x,v.y);v.entity.x=v.x;v.entity.y=v.y;v.entity.altitude=v.altitude;v.status='Embarcação em exposição em terra';}return;}
    if(!building?.door)return;
    // Unsold stock is displayed on the seller's own lot, never on the public
    // street. Inventory beyond the lot's visible capacity remains represented
    // by its vehicle record and the seller's stock ledger.
    if(v.entity)v.entity.destroyed=true;
    const siblings=slotOverride??[...this.units.values()].filter(other=>other!==v&&!other.active&&!other.scrapped&&other.holderAccountId===building.accountId).length;
    const width=Math.max(1,building.width||1),depth=Math.max(1,building.depth||1),marginX=Math.min(.83,width/2),marginY=Math.min(.83,depth/2),spanX=Math.max(0,width-2*marginX),spanY=Math.max(0,depth-2*marginY),slotsX=Math.max(1,Math.floor(spanX/1.15)+1),slotsY=Math.max(1,Math.floor(spanY/1.15)+1),capacity=slotsX*slotsY;
    const slots=[];
    for(let slot=0;slot<capacity;slot++){
      const tileX=slot%slotsX,tileY=Math.floor(slot/slotsX),x=marginX+(slotsX>1?tileX*spanX/(slotsX-1):spanX/2),y=marginY+(slotsY>1?tileY*spanY/(slotsY-1):spanY/2);
      if(building.officeTenantOf){
        const stairX=Math.floor(width/2),stairY=Math.floor(depth/2);
        if(x+marginX>stairX&&x-marginX<stairX+1&&y+marginY>stairY&&y-marginY<stairY+1)continue;
        if(!building.units.some(u=>u.z===building.officeFloor&&u.x===Math.floor(x)&&u.y===Math.floor(y)&&!['bathroom','dining'].includes(u.roomType)))continue;
      }
      slots.push({x:building.entity.x+x,y:building.entity.y+y,tileX,tileY});
    }
    const placement=building.officeTenantOf?slots[siblings]:slots[siblings%slots.length];
    v.displayBuildingId=building.officeTenantOf?building.id:null;v.displayFloor=building.officeTenantOf?building.officeFloor:null;
    if(!placement){v.entity=null;return;}
    const {x,y,tileX,tileY}=placement;
    // Keep the full vehicle footprint inside the factory/sales floor. The old
    // quarter-tile corner slots pushed bicycle wheels and handlebars through
    // the outer walls of the building.
    v.angle=((tileX+tileY+building.id)%2)*Math.PI/2;
    v.x=x;v.y=y;v.altitude=building.officeTenantOf?(building.terrain?.base??surfaceElevation(this.city.world,x,y))+building.officeFloor*CITY_FLOOR_HEIGHT:surfaceElevation(this.city.world,x,y);
    v.entity=this.city.createEntity({x,y,altitude:v.altitude,properties:{name:`${this.model(v)?.brand} · ${this.model(v)?.name}`,cityVehicle:v,render:{color:0x52879a}}});
  }
  spec(v){return VEHICLE_SPECS[v.good];}
  provisionFuneralFleetBike(company){
    const city=this.city,signature='public-emergency-funeral-import:bicicleta_carga';let model=this.models.get(signature);
    if(!model){const brand=fictionalForeignBrand('bicicleta_carga');model={id:this.nextModelId++,signature,kind:'bicicleta_carga',manufacturerId:null,brand,name:'Bicicleta de carga de serviço',components:Object.entries(VEHICLE_RECIPES.bicicleta_carga).map(([good,quantity])=>({good,quantity,producerId:`import:${good}`,producerName:fictionalForeignBrand(good),brand:fictionalForeignBrand(good),origin:'Importação internacional de emergência',design:1})),createdAt:city.minute,imported:true};this.models.set(signature,model);}
    const id=this.nextId;this.registerUnits(company,'bicicleta_carga',1,model.id);const bike=this.units.get(id);if(!bike)return false;
    this.activate(bike,company.accountId,company);bike.imported=true;bike.emergencyServiceFleet=true;bike.ownershipHistory=[{minute:city.minute,from:'external-trade',fromName:model.brand,to:company.accountId,toName:city.accountName?.(company.accountId)||company.entity.properties.name,price:0,reason:'Importação emergencial para manter serviço funerário essencial'}];
    city.economy.initialStock.bicicleta_carga=(city.economy.initialStock.bicicleta_carga||0)+1;city.economy.recordGoods?.('emergency-funeral-import','bicicleta_carga',1,null,company.id);city.history?.record('ownership',`Bicicleta de carga importada em caráter emergencial para ${company.entity.properties.name}, mantendo a remoção de corpos.`,[company.accountId],{vehicleId:bike.id,buildingId:company.id,good:bike.good,emergencyServiceFleet:true});
    return true;
  }
  financeVehicle(company,v){
    const city=this.city,price=this.vehiclePrice(v),amount=Math.max(0,price-company.balance);
    if(!amount)return true;
    // The vehicle itself is collateral. Requiring an extra operating reserve
    // on top of a 10% down payment made every new carrier ineligible.
    if(!city.bank.policy.creditEnabled||amount>Math.floor(price*.98)||city.bank.loans.some(l=>l.clientId===company.accountId&&l.purpose==='vehicle'&&!['paid','written-off'].includes(l.status)))return false;
    for(const bank of city.bank.available()){
      const reserve=Math.max(city.currency.price(city.bank.policy.cashReserve),bank.workers.length*bank.wage*480);
      if(bank.balance<reserve+amount)continue;
      const id=city.bank.nextId++;if(!city.transfer(bank.accountId,company.accountId,amount,'Crédito com veículo em garantia',{loanId:id,vehicleId:v.id,buildingId:company.id}))continue;
      const loan={id,bankId:bank.id,clientId:company.accountId,purpose:'vehicle',vehicleId:v.id,principal:amount,remaining:amount,interest:0,rate:Math.min(.0008,city.bank.policy.loanRate),installments:240,dailyPayment:Math.ceil(amount/240),dueDay:city.day+3,missed:0,status:'active',startedAt:city.minute,paid:0};city.bank.loans.push(loan);return true;
    }return false;
  }
  model(v){return [...this.models.values()].find(m=>m.id===v.modelId);}
  groundAccess(v){return {x:v.x,y:v.y};}
  activate(v,account,building){
    delete v.displayBuildingId;delete v.displayFloor;
    v.active=true;if(!v.boatClass)this.activeCount++;v.ownerAccountId=account;v.holderAccountId=null;const berth=v.boatClass?(Number.isFinite(v.x)&&Number.isFinite(v.y)?{x:v.x-.5,y:v.y-.5}:building.waterfront?.berth||this.city.worldPort?.berth||this.city.worldPort?.door):building.door;v.x=berth.x+.5;v.y=berth.y+.5;v.altitude=surfaceElevation(this.city.world,v.x,v.y);v.status=v.boatClass?'Atracado no porto':'Estacionado';
    if(v.entity)v.entity.destroyed=true;
    v.entity=this.city.createEntity({x:v.x,y:v.y,altitude:v.altitude,properties:{name:`${this.model(v)?.brand} · ${this.model(v)?.name}`,cityVehicle:v,render:{color:0x52879a}}});if(!v.boatClass)this.parkNearby(v,building.door);else v.status=this.city.world.getTile(Math.floor(v.x),Math.floor(v.y))===TILE_WATER?'Atracado':'Embarcação em terra';return true;
  }
  recordOwner(v,to,price=0,reason='Transferência de propriedade'){
    const from=v.ownerAccountId;if(from===to)return;
    v.ownershipHistory??=[];v.ownershipHistory.push({minute:this.city.minute,from,to,fromName:this.city.accountName(from),toName:this.city.accountName(to),price,reason});v.ownerAccountId=to;
  }
  transferVehicle(id,to,price=0){
    const v=this.units.get(id),city=this.city;if(!v?.active||v.scrapped||v.worldMigrationPending||v.serviceBodyId||v.policeRecoveryOfficerId||v.possessorAccountId&&v.possessorAccountId!==v.ownerAccountId||v.driverId||v.mechanicId||v.washerId||v.washJobId||!city.accounts.has(to)||!Number.isSafeInteger(price)||price<0)return city.fail('Equipamento, comprador ou valor indisponível.');
    if(to===v.ownerAccountId)return false;if(price&&!city.transfer(to,v.ownerAccountId,price,'Compra de bicicleta ou patinete usado',{vehicleId:id}))return false;
    this.recordOwner(v,to,price,price?'Venda de equipamento usado':'Transferência de equipamento');city.history.record('ownership',`Novo proprietário de ${VEHICLE_SPECS[v.good].label} #${id}: ${city.accountName(to)}.`,[to],{vehicleId:id,amount:price});return true;
  }
  vehiclePrice(v){return Math.ceil(this.city.economy.goods[v.good].price*1.18);}
  buyVehicle(account,id){
    const city=this.city,v=this.units.get(id),dealer=v&&city.buildings.find(b=>b.accountId===v.holderAccountId&&(v.boatClass?['boat_shop','shipyard'].includes(b.type):['cycle_shop','cycle_assembler'].includes(b.type))&&b.active&&!b.entity.destroyed)||(v?.boatClass&&v.holderAccountId===city.worldPort.accountId?city.worldPort:null);
    if(!v||v.active||v.scrapped||!dealer||dealer.inventory[v.good]<1||!city.accounts.has(account))return false;
    const price=this.vehiclePrice(v);if(!city.transfer(account,dealer.accountId,price,'Compra de mobilidade individual',{vehicleId:id,modelId:v.modelId,buildingId:dealer.id}))return false;
    this.recordOwner(v,account,price,'Compra na loja');if(dealer!==city.worldPort)city.recordBusinessRevenue(dealer,price);dealer.inventory[v.good]--;this.activate(v,account,dealer);return true;
  }
  mountFlag(id,partyId){
    const city=this.city,v=this.units.get(id),party=city.politics.party(partyId),owner=v&&city.accounts.get(v.ownerAccountId);
    if(!v?.active||v.scrapped||v.mountedFlag||!['bicicleta','bicicleta_carga','patinete'].includes(v.good)||!party?.active||!owner)return false;
    const own=owner.entity?.properties.citizen?owner.campaignInventory:owner.inventory;
    if((own?.bandeiras||0)>0)own.bandeiras--;
    else {const seller=city.economy.businesses.find(b=>b.active&&!b.entity.destroyed&&b.inventory.bandeiras>0);if(!seller||!city.transfer(v.ownerAccountId,seller.accountId,city.economy.goods.bandeiras.price,'Compra de bandeira para veículo',{vehicleId:id,partyId}))return city.fail('É necessário possuir uma bandeira ou encontrar uma à venda.');seller.inventory.bandeiras--;city.economy.recordGoods('vehicle-flag','bandeiras',1,seller.id,v.id);}
    v.mountedFlag={partyId:party.id,partyName:party.name,flag:party.flag,mountedAt:city.minute};return true;
  }
  removeFlag(id){const v=this.units.get(id);if(!v?.mountedFlag)return false;const owner=this.city.accounts.get(v.ownerAccountId);if(owner?.entity?.properties.citizen){owner.campaignInventory??={};owner.campaignInventory.bandeiras=(owner.campaignInventory.bandeiras||0)+1;}else if(owner?.inventory)owner.inventory.bandeiras=(owner.inventory.bandeiras||0)+1;else this.city.economy.lost.bandeiras++;v.mountedFlag=null;return true;}
  accessAccount(v){return v.possessorAccountId||v.ownerAccountId;}
  cargoCapacity(c){
    const base=c.equipment?.carrinho?72:c.equipment?.cesta?36:24;if(!this.activeCount)return injuredCarryCapacity(c,base);
    const owners=new Set([c.accountId,this.city.building(c.jobId)?.accountId]);
    for(const id of c.businessIds||[])owners.add(this.city.building(id)?.accountId);
    let capacity=base;
    for(const v of this.units.values())if(v.active&&!v.scrapped&&v.condition>15&&!v.mechanicId&&!v.washerId&&!v.policeRecoveryOfficerId&&owners.has(this.accessAccount(v))&&(!v.driverId||v.driverId===c.id)){capacity=Math.max(capacity,VEHICLE_SPECS[v.good].cargo);if(capacity>=MAX_CARGO_CAPACITY)break;}
    return injuredCarryCapacity(c,capacity);
  }
  buyCompanyCart(company,seller){
    const city=this.city,price=city.economy.goods.carrinho?.price||0;
    if(!seller||seller.type!=='artisan'||(seller.inventory.carrinho||0)<1||!price||!city.transfer(company.accountId,seller.accountId,price,'Atacado: carrinho de mão',{good:'carrinho',quantity:1,buildingId:company.id,sellerId:seller.id}))return false;
    seller.inventory.carrinho--;city.economy.recordGoods('durable-purchase','carrinho',1,seller.id,company.id);
    const cart=this.activateProducedCart(seller,company.accountId,company,price,'Compra empresarial em loja artesanal');if(!cart)return false;
    city.history.record('ownership',`${company.entity.properties.name} comprou um carrinho de mão de ${seller.entity.properties.name} para ampliar o transporte da equipe.`,[company.accountId,seller.accountId],{vehicleId:cart.id,buildingId:company.id,sellerId:seller.id,good:'carrinho',price,companyFleet:true});
    return true;
  }
  activateProducedCart(seller,account,parkingBuilding,price=0,reason='Compra de carrinho de mão'){
    let cart=[...this.units.values()].find(v=>!v.active&&!v.scrapped&&v.good==='carrinho'&&v.holderAccountId===seller.accountId);
    if(!cart){const id=this.nextId;this.registerUnits(seller,'carrinho',1);cart=this.units.get(id);}if(!cart)return null;
    this.recordOwner(cart,account,price,reason);this.activate(cart,account,parkingBuilding);return cart;
  }
  buyCompanyBasket(company,seller){
    const city=this.city,price=city.economy.goods.cesta?.price||0,worker=company.workers.map(id=>city.society.citizen(id)).find(c=>c&&!c.entity.destroyed&&!c.equipment?.cesta&&!c.equipment?.carrinho);
    if(!worker||!seller||seller.type!=='artisan'||(seller.inventory.cesta||0)<1||!price||!city.transfer(company.accountId,seller.accountId,price,'Atacado: cestas',{good:'cesta',quantity:1,buildingId:company.id,sellerId:seller.id}))return false;
    seller.inventory.cesta--;city.economy.recordGoods('durable-purchase','cesta',1,seller.id,company.id);worker.equipment??={};worker.equipment.cesta={boughtAt:city.minute,buildingId:seller.id,companyId:company.id};
    city.history.record('ownership',`${company.entity.properties.name} comprou uma cesta de ${seller.entity.properties.name} para ${worker.entity.properties.name}.`,[company.accountId,seller.accountId,worker.accountId],{buildingId:company.id,sellerId:seller.id,citizenId:worker.id,good:'cesta',price,companyFleet:true});return true;
  }
  hourly(){
    const city=this.city,hour=Math.floor(city.minute/60);if(this.lastHour===hour)return;this.lastHour=hour;this.initializeStarterStock();
    const parking=this.parkingReport();if(parking.missing>0&&this.lastParkingPlanDay!==city.day&&!city.development.projects.some(p=>p.type==='bike_rack'&&!p.cancelled&&p.status!=='completed')){this.lastParkingPlanDay=city.day;if(city.welfare.conditions().foodDays>=1){city.politics.fundInitialWorksBudget();city.politics.startPublicWork('bike_rack');}}
    const units=[...this.units.values()],unsold=units.filter(v=>!v.boatClass&&!v.active&&!v.scrapped&&city.buildings.some(b=>['cycle_shop','cycle_assembler'].includes(b.type)&&b.active&&b.accountId===v.holderAccountId&&b.inventory[v.good]>0)),ownedBy=account=>units.filter(v=>v.active&&!v.scrapped&&v.ownerAccountId===account),owners=new Set(units.filter(v=>v.active&&!v.scrapped).map(v=>v.ownerAccountId));
    if(reducedCadence(city,this,'company-fleet-purchases',180,360,`${city.buildings.length}:${city.economy.businesses.length}`))for(const company of [...city.economy.businesses,...city.buildings.filter(b=>['iml','crematorium'].includes(b.type)&&b.active&&!b.entity.destroyed)].filter(b=>b.active&&!b.entity.destroyed).sort((a,b)=>Number(['iml','crematorium'].includes(b.type))-Number(['iml','crematorium'].includes(a.type))||b.workers.length-a.workers.length||a.id-b.id)){
      const target=Math.max(1,Math.ceil(Math.max(1,company.workers.length)/4));let fleet=ownedBy(company.accountId).filter(v=>['bicicleta_carga','carrinho'].includes(v.good)&&v.condition>15).length;
      while(fleet<target){const funeralOperator=['iml','crematorium'].includes(company.type),v=unsold.find(v=>!v.active&&v.good==='bicicleta_carga'&&(funeralOperator||!v.funeralFleetReserve));let acquired=false;
        if(v){const dealer=city.building(v.holderAccountId);
        if(dealer?.accountId===company.accountId&&['cycle_shop','cycle_assembler'].includes(dealer.type)&&dealer.inventory[v.good]>0){dealer.inventory[v.good]--;this.activate(v,company.accountId,dealer);city.history.record('ownership',`${dealer.entity.properties.name} destinou uma bicicleta de carga à equipe.`,[company.accountId],{vehicleId:v.id,good:v.good,companyFleet:true});acquired=true;}
        else acquired=this.financeVehicle(company,v)&&this.buyVehicle(company.accountId,v.id);}
        if(!acquired){const cart=unsold.find(v=>!v.active&&!v.scrapped&&v.good==='carrinho'&&city.building(v.holderAccountId)?.inventory.carrinho>0);if(cart){acquired=this.financeVehicle(company,cart)&&this.buyVehicle(company.accountId,cart.id);if(acquired){this.freeParking(cart);this.parkNearby(cart,company.door);}}}
        if(!acquired){const artisan=city.economy.businesses.find(b=>b.active&&!b.entity.destroyed&&b.type==='artisan'&&(b.inventory.carrinho||0)>0&&company.balance>=city.economy.goods.carrinho.price);acquired=this.buyCompanyCart(company,artisan);}
        if(!acquired){const artisan=city.economy.businesses.find(b=>b.active&&!b.entity.destroyed&&b.type==='artisan'&&(b.inventory.cesta||0)>0&&company.balance>=city.economy.goods.cesta.price);acquired=this.buyCompanyBasket(company,artisan);if(acquired)break;}
        if(!acquired)break;fleet++;owners.add(company.accountId);
      }
      if(['iml','crematorium'].includes(company.type)&&fleet===0&&!units.some(v=>v.active&&!v.scrapped&&v.good==='bicicleta_carga'&&v.condition>15&&(v.possessorAccountId||v.ownerAccountId)===company.accountId))this.provisionFuneralFleetBike(company);
      if(company.type==='bicycle_rental'){
        const targetRental=Math.max(1,Math.ceil(city.citizens.length/400));let rentals=ownedBy(company.accountId).filter(v=>v.good==='bicicleta').length;
        while(rentals<targetRental){const v=unsold.find(v=>!v.active&&v.good==='bicicleta');if(!v||!this.financeVehicle(company,v)||!this.buyVehicle(company.accountId,v.id))break;rentals++;}
      }
    }
    if(!reducedCadence(city,this,'personal-vehicle-purchases',180,360,`${city.buildings.length}:${city.citizens.length}`))return;
    const buyers=city.citizens.filter(c=>!c.playerManaged&&!c.entity.destroyed&&city.society.isAdult(c)&&!owners.has(c.accountId)&&c.mobilityNeed>=12).sort((a,b)=>(b.mobilityNeed*(b.mobilityPriority||1)-a.mobilityNeed*(a.mobilityPriority||1))||b.balance-a.balance||a.id-b.id).slice(0,6);
    for(const c of buyers){
      const offered=unsold.filter(v=>!v.active&&!['bicicleta_carga','carrinho'].includes(v.good)&&!dislikesColor(c,v.color)&&this.vehiclePrice(v)+city.currency.price(2500)<c.balance).sort((a,b)=>Number(b.good===['bicicleta','patins','skate','patinete'][c.id%4])-Number(a.good===['bicicleta','patins','skate','patinete'][c.id%4])||this.vehiclePrice(a)*(1-.3*colorAffinity(c,a.color))-this.vehiclePrice(b)*(1-.3*colorAffinity(c,b.color)));
      if(offered[0]&&this.buyVehicle(c.accountId,offered[0].id)){owners.add(c.accountId);c.mobilityNeed*=.22;}
    }
  }
  startServiceTrip(c,v,goal){
    if(!v?.active||v.scrapped||v.worldMigrationPending||v.policeRecoveryOfficerId||v.serviceBodyId&&v.serviceBodyId!==c.funeralBodyId||v.driverId||v.mechanicId||v.washerId||(v.washJobId&&v.washJobId!==c.washDeliveryJobId)||v.paintJobId||v.condition<=15||c.indoorLocation||c.mobilityTrip||c.ridingVehicleId)return false;
    const path=this.groundPath(c.entity,v);if(path===null||this.groundPath(v,goal)===null)return false;
    v.reservedParking=this.destinationParking(v,goal);v.driverId=c.id;c.mobilityTrip={kind:'cycle',vehicleId:v.id,goal:{...goal},stage:'boarding'};c.path=path;v.status='Funcionário a caminho para serviço';return true;
  }
  tryTrip(c){
    if(c.mobilityWalkGoal){const last=c.path.at(-1);if(last&&Math.floor(last.x)===Math.floor(c.mobilityWalkGoal.x)&&Math.floor(last.y)===Math.floor(c.mobilityWalkGoal.y))return;c.mobilityWalkGoal=null;}
    if(c.localBoatTrip||c.sharedBoatRide||c.path?.[0]?.boatPlan)return;
    if(c.funeralBodyId||c.policeRestitution?.kind==='vehicle')return;
    const vehicleSearchInterval=this.city.fastForward?(this.city.fastForward2?80+(c.id%41):40+(c.id%21)):20;
    if(!this.activeCount||c.skybridgeTransit||c.skybridgeZ||c.mobilityTrip||c.ridingVehicleId||c.path.length<3||!this.city.society.isAdult(c)||c.conversation||c.workMeal||this.city.minute-(c.lastVehicleSearchAt??-Infinity)<vehicleSearchInterval)return;
    c.lastVehicleSearchAt=this.city.minute;const city=this.city,goal=c.path.at(-1);
    if(!c.path.some(p=>ROAD_TILES.has(tileAt(city.world,Math.floor(p.x),Math.floor(p.y)))))return;
    const owners=new Set([c.accountId,city.building(c.jobId)?.accountId,...c.businessIds.map(id=>city.building(id)?.accountId)]),load=c.deliveryId?city.logistics.shipments.find(s=>s.id===c.deliveryId):null;
      const candidates=[...this.units.values()].filter(v=>!v.boatClass&&v.active&&!v.scrapped&&!v.worldMigrationPending&&!v.driverId&&!v.mechanicId&&!v.washerId&&(!v.washJobId||v.washJobId===c.washDeliveryJobId)&&!v.paintJobId&&!v.serviceBodyId&&!v.policeRecoveryOfficerId&&v.condition>15&&(owners.has(this.accessAccount(v))||!v.possessorAccountId&&city.buildings.some(b=>b.type==='bicycle_rental'&&b.active&&b.workers.length&&b.accountId===v.ownerAccountId&&Math.hypot(v.x-c.entity.x,v.y-c.entity.y)<4))&&(!load||VEHICLE_SPECS[v.good].cargo>=(c.deliveryLoad||load.quantity)));
    candidates.sort((a,b)=>Math.hypot(a.x-c.entity.x,a.y-c.entity.y)-Math.hypot(b.x-c.entity.x,b.y-c.entity.y));
    for(const v of candidates){
      const path=this.groundPath(c.entity,v);if(path===null||path.length>Math.max(4,c.path.length/2))continue;
      const parking=this.destinationParking(v,goal);
      const rental=!owners.has(this.accessAccount(v)),transportSkill=city.politics?.secretaries?.find(row=>row.officeId==='transport')?.skill||0,discount=city.politics?.policy?.transportPolicy==='cycling'?Math.min(.5,.1+transportSkill*.004):0,rentalFare=city.currency.price(Math.max(1,Math.ceil(50*(1-discount))));if(rental&&!city.transfer(c.accountId,v.ownerAccountId,rentalFare,'Serviço: aluguel de bicicleta',{vehicleId:v.id,municipalTransportPolicy:city.politics?.policy?.transportPolicy||'balanced'})){v.reservedParking=parking;this.freeParking(v,true);continue;}
      if(rental)this.stats.fares+=rentalFare;
      v.reservedParking=parking;v.driverId=c.id;c.mobilityTrip={kind:'cycle',vehicleId:v.id,goal,stage:'boarding'};c.path=path;c.indoorLocation=null;v.status='Usuário a caminho';return true;
    }
  }
  tryCarpool(v,driver){
    v.passengerIds??=[];
    if(!['bicicleta','bicicleta_carga'].includes(v.good)||v.passengerIds.length>=VEHICLE_SPECS[v.good].seats-1||driver.mobilityTrip?.stage!=='riding')return false;
    const goal=driver.mobilityTrip.goal;if(!goal)return false;const city=this.city;
    // Only citizens with a path can accept a ride. The simulation refreshes
    // this ordered list after task assignment each minute, so avoid scanning
    // every resident for every 0.75 units of bicycle travel.
    let index=null,passengers=city._movingCitizens||city.citizens;if(CARPOOL_CANDIDATE_INDEX.has(this)){index=CARPOOL_CANDIDATE_INDEX.get(this);if(!index){index=buildCarpoolCandidateIndex(city);CARPOOL_CANDIDATE_INDEX.set(this,index);}passengers=nearbyCarpoolCandidates(index,v.x,v.y).map(entry=>entry.citizen);}
    for(const passenger of passengers){
      if(passenger===driver||passenger.entity.destroyed||passenger.indoorLocation||passenger.skybridgeTransit||passenger.skybridgeZ||passenger.mobilityTrip||passenger.ridingVehicleId||passenger.conversation||passenger.workMeal||passenger.deliveryId||passenger.path.length===0||city.minute-(passenger.lastCarpoolAt??-Infinity)<240||['council-session','research','interview','vote','campaign','construction','clean','transport','caregiving'].includes(passenger.task))continue;
      if(Math.hypot(passenger.entity.x-v.x,passenger.entity.y-v.y)>2)continue;
      const passengerGoal=passenger.path.at(-1);if(!passengerGoal||Math.hypot(passengerGoal.x-goal.x,passengerGoal.y-goal.y)>3)continue;
      const relation=city.relationships.view(driver,passenger),reverse=city.relationships.view(passenger,driver);
      if(relation&&(relation.affection<0||relation.resentment>=30)||reverse&&(reverse.affection<0||reverse.resentment>=30))continue;
      const trip={kind:'cycle',vehicleId:v.id,goal:{...passengerGoal},stage:'passenger'};
      passenger.carpoolResume={task:passenger.task,targetId:passenger.targetId,mobilityWalkGoal:passenger.mobilityWalkGoal?{...passenger.mobilityWalkGoal}:null};
      passenger.mobilityTrip=trip;passenger.ridingVehicleId=v.id;passenger.ridingVehicleKind=v.good;passenger.ridingAsPassenger=true;passenger.path=[];v.passengerIds.push(passenger.id);
      passenger.lastCarpoolAt=city.minute;
      city.relationships.view(driver,passenger,true);
      city.relationships.shift(driver,passenger,{affection:30,trust:18,respect:2});city.relationships.shift(passenger,driver,{affection:30,trust:18,respect:2});city.relationships.updateBond(driver,passenger,city.society.getRelation(driver,passenger));
      city.relationships.fact('ride-share',driver,passenger,`${driver.entity.properties.name} ofereceu carona de bicicleta a ${passenger.entity.properties.name}.`,{witnessIds:[]});
      passenger.mood=Math.min(25,(passenger.mood||0)+2);driver.mood=Math.min(25,(driver.mood||0)+1);
      return true;
    }
    return false;
  }
  detachPassenger(c,v,continueOnFoot=true){
    // The vehicle route is walkable; a visual seat offset can fall inside walls.
    if(v){v.passengerIds=(v.passengerIds||[]).filter(id=>id!==c.id);c.entity.x=v.x;c.entity.y=v.y;}
    const goal=c.mobilityTrip?.goal,resume=c.carpoolResume||{};
    c.ridingVehicleId=null;c.ridingVehicleKind=null;c.ridingAsPassenger=false;c.mobilityTrip=null;c.carpoolResume=null;
    c.task=resume.task??c.task;c.targetId=resume.targetId??c.targetId;
    if(continueOnFoot&&goal){c.path=this.groundPath(c.entity,goal)||[];c.mobilityWalkGoal=c.path.length?{...goal}:null;}
    const index=CARPOOL_CANDIDATE_INDEX.get(this);if(index)refreshCarpoolCandidate(index,c);
  }
  releaseTrip(c,arrived=false){
    if(c.localBoatTrip){releaseLocalBoatTrip(this.city,c,true);if(c.localBoatTrip)return;}
    if(c.ridingAsPassenger){this.detachPassenger(c,this.units.get(c.ridingVehicleId),true);return;}
    const trip=c.mobilityTrip,v=this.units.get(c.ridingVehicleId||trip?.vehicleId);
    if(v){
      for(const id of [...(v.passengerIds||[])]){const passenger=this.city.society.citizen(id);if(passenger)this.detachPassenger(passenger,v,true);}
      const parked=arrived&&v.reservedParking&&Math.hypot(v.x-v.reservedParking.x,v.y-v.reservedParking.y)<1&&this.occupyParking(v,v.reservedParking);
      this.freeParking(v,true);v.driverId=null;v.journey=null;v.passengerIds=[];
      if(!parked)v.status=v.parking?.kind==='roadside'?'Estacionado ao lado da rua':v.parking?'Estacionado no bicicletário':'Estacionado fora do bicicletário';
      if(arrived){v.parkingHistory??=[];v.parkingHistory.push({minute:this.city.minute,rackId:v.parking?.rackId??null,rackName:v.parking?.kind==='roadside'?'Ao lado da rua':v.parking?this.city.building(v.parking.rackId)?.entity.properties.name:null,x:v.x,y:v.y,citizenId:c.id});if(v.parkingHistory.length>40)v.parkingHistory.shift();}
    }
    c.ridingVehicleId=null;c.ridingVehicleKind=null;c.mobilityTrip=null;
    if(arrived&&trip?.goal){c.path=this.groundPath(c.entity,trip.goal)||[];c.mobilityWalkGoal=c.path.length?{...trip.goal}:null;}
  }
  minute(){
    dispatchRegularCrossings(this.city);
    dispatchBoatRelocations(this.city,{maxSearches:1});
    if(!this.saleDisplaysReconciled){for(const building of this.city.buildings.filter(b=>['cycle_assembler','cycle_shop','shipyard','boat_shop'].includes(b.type)&&!b.entity.destroyed)){const stock=[...this.units.values()].filter(v=>!v.active&&!v.scrapped&&v.holderAccountId===building.accountId).sort((a,b)=>a.id-b.id),mx=Math.min(.83,building.width/2),my=Math.min(.83,building.depth/2);stock.forEach((v,index)=>{if(v.boatClass){if(!v.entity||v.entity.destroyed)this.placeDisplay(v,building,index);return;}const e=v.entity,inside=e&&!e.destroyed&&e.x>=building.entity.x+mx-1e-3&&e.x<=building.entity.x+building.width-mx+1e-3&&e.y>=building.entity.y+my-1e-3&&e.y<=building.entity.y+building.depth-my-1e-3&&(!building.officeTenantOf||v.displayBuildingId===building.id&&v.displayFloor===building.officeFloor&&e.altitude===(building.terrain?.base??surfaceElevation(this.city.world,e.x,e.y))+building.officeFloor*CITY_FLOOR_HEIGHT);if(!inside)this.placeDisplay(v,building,index);});}this.saleDisplaysReconciled=true;}
    this.hourly();
    reconcileVehicleWashJobs(this.city);
    for(const v of this.units.values()){if(v.parking&&v.parking.kind!=='roadside'&&!this.city.building(v.parking.rackId)){v.parking=null;v.status='Bicicletário removido';}if(v.reservedParking&&!v.driverId)this.freeParking(v,true);}
    for(const c of this.city.citizens){
      if(c.mobilityWalkGoal&&!c.path.length)c.mobilityWalkGoal=null;
      if(c.mobilityTrip&&(c.entity.destroyed||!this.units.has(c.mobilityTrip.vehicleId))){this.releaseTrip(c);continue;}
      if(c.mechanicJob){const b=this.city.building(c.mechanicJob.garageId);if(!b?.active||b.entity.destroyed||c.jobId!==b.id&&c.id!==b.ownerId){const v=this.units.get(c.mechanicJob.vehicleId);if(v)v.mechanicId=null;for(const [g,n]of Object.entries(c.mechanicJob.parts))this.city.economy.lost[g]+=n;c.mechanicJob=null;}}
    }
  }
  update(dt){
    const port=this.city.worldPort;if(port&&(port.edgeRouteRevision??-1)!==(this.city.world.revision||0))this.ensureHarborEdgeRoute(port);
    if(!this.harborFleetInitialized)this.initializeHarborFleet(this.city.worldPort);
    if(!this.activeCount&&!this.boatCount)return;const city=this.city;CARPOOL_CANDIDATE_INDEX.set(this,null);
    const transportPolicy=city.politics?.policy?.transportPolicy,transportSkill=transportPolicy==='cycling'||transportPolicy==='safety'?(city.politics?.secretaries?.find(row=>row.officeId==='transport')?.skill||0):0,cyclingBonus=transportPolicy==='cycling'?Math.min(.15,.05+transportSkill*.001):0,safetyBonus=transportPolicy==='safety'?Math.min(.4,.1+transportSkill*.003):0;
    for(const v of this.units.values()){
      if(v.fishingCitizenId!=null){const fisher=city.society.citizen(v.fishingCitizenId);if(fisher?.fishingJob&&!fisher.entity.destroyed)continue;v.fishingCitizenId=null;v.driverId=null;v.transportCitizenId=null;}
      if(v.localTripCitizenId!=null){const person=city.society.citizen(v.localTripCitizenId)||city.citizens.find(c=>c.id===v.localTripCitizenId);if(!person?.localBoatTrip||person.entity.destroyed){if(person)releaseLocalBoatTrip(city,person,true);else{v.localTripCitizenId=null;v.driverId=null;v.transportCitizenId=null;v.towedByVehicleId=null;v.towedBoatId=null;}}else continue;}
      if(v.boatClass&&v.active&&!v.scrapped){if(v.journey?.kind==='harbor-patrol'){delete v.waterRoute;delete v.waterRouteIndex;v.journey=null;v.status='Disponível no porto';}const route=v.waterRoute;if(route?.length>1){let remaining=Math.max(0,Math.min(120,dt))*BOAT_CLASSES[v.boatClass].speed,guard=0;while(remaining>0&&guard++<64){let next=v.waterRouteIndex+v.waterRouteDirection;if(next<0||next>=route.length){v.waterRouteDirection*=-1;next=v.waterRouteIndex+v.waterRouteDirection;}const point=route[next],dx=point.x-v.x,dy=point.y-v.y,len=Math.hypot(dx,dy);if(len<1e-5){v.waterRouteIndex=next;continue;}const travel=Math.min(len,remaining);v.x+=dx/len*travel;v.y+=dy/len*travel;v.angle=Math.atan2(dx,dy);v.distance+=travel;remaining-=travel;if(travel>=len-1e-5){v.x=point.x;v.y=point.y;v.waterRouteIndex=next;if(next===route.length-1||next===0)v.waterRouteDirection*=-1;}}v.altitude=surfaceElevation(city.world,v.x,v.y);if(v.entity){v.entity.x=v.x;v.entity.y=v.y;}v.status='Navegando no porto';}continue;}
      if(v.policeRecoveryOfficerId){
        const officer=city.society.citizen(v.policeRecoveryOfficerId),mission=officer?.policeRestitution;
        if(!officer||officer.entity.destroyed||officer.custody||officer.task!=='police-restitution'||mission?.vehicleId!==v.id||mission.phase!=='to-owner'){
          if(officer)city.justice.pauseVehicleRestitution(officer,'transporte físico interrompido');v.policeRecoveryOfficerId=null;
        }else{v.x=officer.entity.x+(v.policeRecoveryOffset?.x||0);v.y=officer.entity.y+(v.policeRecoveryOffset?.y||0);v.altitude=surfaceElevation(city.world,v.x,v.y);if(v.entity){v.entity.x=v.x;v.entity.y=v.y;}continue;}
      }
      if(!v.active||v.scrapped||!v.driverId)continue;
      v.passengerIds??=[];
      const c=city.society.citizen(v.driverId);if(!c||c.entity.destroyed){for(const id of [...(v.passengerIds||[])]){const passenger=city.society.citizen(id);if(passenger)this.detachPassenger(passenger,v,false);}v.driverId=null;continue;}
      if(c.mobilityTrip?.stage==='boarding'){
        if(c.path.length)continue;
        if(Math.hypot(c.entity.x-v.x,c.entity.y-v.y)>2){this.releaseTrip(c);continue;}
        if(!v.reservedParking)v.reservedParking=this.destinationParking(v,c.mobilityTrip.goal);
        const path=this.ferryPath(v,v.reservedParking||c.mobilityTrip.goal);if(path===null){this.releaseTrip(c);c.task=null;continue;}
        this.freeParking(v);c.entity.x=v.x;c.entity.y=v.y;c.path=path;c.ridingVehicleId=v.id;c.ridingVehicleKind=v.good;c.mobilityTrip.stage='riding';v.journey={};this.stats.passengers++;
      }
      if(c.ridingVehicleId!==v.id)continue;
      let elapsed=Math.max(0,dt),blocked=false;
      while(elapsed>0&&c.path.length){
        const p=c.path[0],tx=Math.floor(p.x),ty=Math.floor(p.y),sx=Math.floor(c.entity.x),sy=Math.floor(c.entity.y);
        const tile=tileAt(city.world,tx,ty),water=city.world.getTile(tx,ty)===TILE_WATER,fromWater=city.world.getTile(sx,sy)===TILE_WATER,boatLeg=water&&!!p.boatClass;
        if(water&&!boatLeg||!water&&!city.walkable(tx,ty)||!water&&!fromWater&&!canStep(city.world,sx,sy,tx,ty)){
          city.log?.('Equipamento de mobilidade freou ao encontrar a rota bloqueada.','city',[c.id],
            {kind:'hard-braking',vehicleId:v.id,position:{x:v.x,y:v.y},direction:{x:Math.sin(v.angle||0),y:Math.cos(v.angle||0)}});
          c.path=[];c.task=null;blocked=true;break;
        }
        const road=ROAD_TILES.has(tile),grassFactor=(!road&&!boatLeg)?grassSpeedMultiplier(city.nature?.grass,city.world,c.entity.x,c.entity.y,1.05):1,speed=(boatLeg?BOAT_CLASSES[p.boatClass].speed:(road?VEHICLE_SPECS[v.good].speed:4)*(PERSONAL_MOBILITY.has(v.good)?1+cyclingBonus:1)*injuryMovementFactor(c)*injuryWorkFactor(c)*grassFactor)/roadTravelCost(tile),dx=p.x-c.entity.x,dy=p.y-c.entity.y,len=Math.hypot(dx,dy),travel=Math.min(len,elapsed*speed);
        if(len>0){c.entity.x+=dx/len*travel;c.entity.y+=dy/len*travel;v.angle=Math.atan2(dx,dy);}
        elapsed-=travel/speed;v.distance+=travel;this.stats.distance+=travel;if(boatLeg)c.boatClass=p.boatClass;else if(!water)c.boatClass=null;v.ferrying=boatLeg;v.ferryBoatClass=boatLeg?p.boatClass:null;const dirtLevel=dirtVisual(v).level,dirtWear=dirtLevel>=30?1+(dirtLevel-25)/100:1;v.condition=Math.max(0,v.condition-travel*(road?.012:.004)*(1-safetyBonus)*dirtWear);if(dirtLevel>=55&&c.needs)c.needs.hygiene=Math.max(0,c.needs.hygiene-travel*.08*((dirtLevel-50)/50));
        if(!boatLeg){if(!road)city.nature?.trampleGrass?.(c.entity.x,c.entity.y,travel*.028);wearRoad(city.world,tx,ty,travel*ROAD_RULES.wearPerCell);}
        if(len<=travel+.0001){c.entity.x=p.x;c.entity.y=p.y;c.path.shift();city.recordTraffic(p);}
        v.x=c.entity.x;v.y=c.entity.y;v.altitude=surfaceElevation(city.world,v.x,v.y);v.entity.x=v.x;v.entity.y=v.y;
        v.carpoolScanDistance=(v.carpoolScanDistance||0)+travel;
        if(v.carpoolScanDistance>=.75){v.carpoolScanDistance%=.75;this.tryCarpool(v,c);}
         for(let i=v.passengerIds.length-1;i>=0;i--){const passenger=city.society.citizen(v.passengerIds[i]);if(!passenger||passenger.entity.destroyed){v.passengerIds.splice(i,1);continue;}passenger.entity.x=v.x;passenger.entity.y=v.y;const goal=passenger.mobilityTrip?.goal;if(goal&&Math.hypot(goal.x-v.x,goal.y-v.y)<=.8)this.detachPassenger(passenger,v,true);}
        v.status=road?`Usando ${VEHICLE_SPECS[v.good].label.toLowerCase()}`:'Levando equipamento fora da rua';c.action=v.status;
        if(v.condition<=15){this.releaseTrip(c);break;}
      }
      if(!c.path.length){v.ferrying=false;v.ferryBoatClass=null;c.boatClass=null;this.releaseTrip(c,!blocked);}
    }
    this.syncBoatTravelers();CARPOOL_CANDIDATE_INDEX.delete(this);
  }
  releaseBoatRider(person){
    if(person?.boatVehicleId==null)return false;
    const vessel=this.units.get(person.boatVehicleId);
    if(vessel&&(vessel.transportCitizenId===person.id||vessel.driverId===person.id)){
      vessel.transportCitizenId=null;vessel.driverId=null;vessel.journey=null;vessel.status='Atracado após a viagem';
    }
    person.boatVehicleId=null;person.boatClass=null;return true;
  }
  syncBoatTravelers(){
    const city=this.city,live=new Set();
    for(const person of city._movingCitizens||city.citizens){
      if(person.fishingJob||person.sharedBoatRide){if(person.boatVehicleId)live.add(person.boatVehicleId);continue;}
      if(person.localBoatTrip||!person.boatClass||person.entity.destroyed)continue;
      // A finished delivery used to keep the hull attached to a rider standing
      // on land, reserving it forever. Only keep it while the route still uses water.
      if(!person.path?.length&&city.walkable?.(Math.floor(person.entity.x),Math.floor(person.entity.y))){this.releaseBoatRider(person);continue;}
      let vessel=this.units.get(person.boatVehicleId);
      if(!vessel?.active||vessel.boatClass!==person.boatClass){
        vessel=[...this.units.values()].find(candidate=>candidate.boatClass===person.boatClass&&candidate.active&&!candidate.scrapped&&!candidate.mechanicId&&!candidate.washerId&&!candidate.washJobId&&!candidate.worldFleetReserved&&!candidate.driverId&&!candidate.transportCitizenId&&!candidate.waterRoute&&Math.hypot(candidate.x-person.entity.x,candidate.y-person.entity.y)<=1.5);
        if(!vessel)continue;person.boatVehicleId=vessel.id;
        if(vessel.ownerAccountId!==city.worldPort.accountId&&vessel.ownerAccountId!==person.accountId){
          const payer=city.payerFor(person),fare=city.currency.price(BOAT_CLASSES[person.boatClass].capacity>=8?45:20);
          if(!city.transfer(payer,vessel.ownerAccountId,fare,'Travessia local de barco',{vehicleId:vessel.id,citizenId:person.id,boatClass:person.boatClass})){
            vessel=[...this.units.values()].find(candidate=>candidate.boatClass===person.boatClass&&candidate.active&&!candidate.scrapped&&!candidate.mechanicId&&!candidate.washerId&&!candidate.washJobId&&!candidate.worldFleetReserved&&candidate.ownerAccountId===city.worldPort.accountId&&!candidate.driverId&&!candidate.transportCitizenId&&!candidate.waterRoute&&Math.hypot(candidate.x-person.entity.x,candidate.y-person.entity.y)<=1.5);
            if(!vessel)continue;person.boatVehicleId=vessel.id;
          }
        }
      }
      delete vessel.waterRoute;delete vessel.waterRouteIndex;live.add(vessel.id);vessel.transportCitizenId=person.id;vessel.driverId=person.id;vessel.journey={kind:'water-transit',citizenId:person.id};vessel.status=`Transportando ${person.entity.properties.name}`;vessel.x=person.entity.x;vessel.y=person.entity.y;const next=person.path?.[0];if(next){const dx=next.x-vessel.x,dy=next.y-vessel.y;if(dx||dy)vessel.angle=Math.atan2(dx,dy);}vessel.altitude=surfaceElevation(city.world,vessel.x,vessel.y);vessel.entity.x=vessel.x;vessel.entity.y=vessel.y;vessel.entity.altitude=vessel.altitude;
    }
    for(const vessel of this.units.values())if(vessel.boatClass&&vessel.localTripCitizenId==null&&vessel.transportCitizenId!=null&&!live.has(vessel.id)){const person=city.society.citizen(vessel.transportCitizenId);if(person)person.boatVehicleId=null;vessel.transportCitizenId=null;vessel.driverId=null;vessel.journey=null;vessel.status='Atracado após a viagem';}
  }
  removeCitizen(c,heir){
    this.releaseTrip(c);
    for(const v of this.units.values())if(v.ownerAccountId===c.accountId)this.recordOwner(v,heir?.accountId||'treasury',0,'Herança');
    for(const [g,n]of Object.entries(c.mechanicJob?.parts||{}))this.city.economy.lost[g]+=n;c.mechanicJob=null;
  }
  boatWorkshopWork(b,c){
    const city=this.city,berth=b.waterfront?.berth,servicePoint=berth?{x:berth.x+.5,y:berth.y+.5}:b.door;
    if(c.localBoatTrip)return true;
    if(!c.mechanicJob){
      if(b.repairVehicleId!=null){const previous=this.units.get(b.repairVehicleId);if(previous?.mechanicId)return false;b.repairVehicleId=null;}
      const boat=[...this.units.values()].filter(v=>v.boatClass&&v.active&&!v.scrapped&&!v.driverId&&!v.mechanicId&&!v.washerId&&!v.washJobId&&!v.worldFleetReserved&&v.condition<85&&!v.localTripCitizenId&&Math.hypot(v.x-servicePoint.x,v.y-servicePoint.y)<=(berth?2:4)).sort((a,b)=>a.condition-b.condition)[0];
      if(!boat&&!berth){
        for(const candidate of [...this.units.values()].filter(v=>v.boatClass&&v.active&&!v.scrapped&&!v.driverId&&!v.mechanicId&&!v.washerId&&!v.washJobId&&!v.worldFleetReserved&&v.condition<85).sort((a,b)=>Math.hypot(a.x-servicePoint.x,a.y-servicePoint.y)-Math.hypot(b.x-servicePoint.x,b.y-servicePoint.y))){
          const yard=boatLandParking(city,b,candidate);if(!yard)continue;
          const exitDoor=c.indoorLocation&&city.building(c.indoorLocation.buildingId)?.door,start={x:exitDoor?.x??c.entity.x,y:exitDoor?.y??c.entity.y,properties:{citizen:c}},path=planBoatTrip(city,start,yard,{boat:candidate,relocate:true,serviceAccountId:b.accountId});
          if(path){c.boatTowService={task:c.task,targetId:c.targetId,buildingId:b.id};c.task='boat-tow-service';c.targetId=null;c.path=path;if(c.indoorLocation)syncCitizenInterior(city,c);c.action='Indo guinchar embarcação para a oficina';return true;}
        }
      }
      const parts={tabuas:2,cordas:1,ferragens_navais:1};if(!boat||Object.entries(parts).some(([good,n])=>(b.inventory[good]||0)<n))return false;
      const price=Math.ceil((Object.entries(parts).reduce((sum,[good,n])=>sum+city.economy.goods[good].price*n,0)+city.currency.price(city.politics.policy.minimumWage*64))*1.35);
      if(!city.transfer(boat.ownerAccountId,b.accountId,price,'Serviço: reparo de embarcação',{vehicleId:boat.id,buildingId:b.id}))return false;
      const components=[];
      for(const [good,n]of Object.entries(parts)){let remaining=n;const lots=b.componentLots?.[good]||[];while(remaining&&lots.length){const lot=lots[0],quantity=Math.min(remaining,lot.quantity);components.push({...lot,good,quantity});remaining-=quantity;lot.quantity-=quantity;if(!lot.quantity)lots.shift();}if(remaining)components.push({good,quantity:remaining,producerName:'Não registrado'});b.inventory[good]-=n;}
      c.mechanicJob={vehicleId:boat.id,garageId:b.id,parts,components,price,startedAt:city.minute,labor:0,marine:true};boat.mechanicId=c.id;b.repairVehicleId=boat.id;boat.status='Em reparo na oficina naval';return true;
    }
    const job=c.mechanicJob;if(!job.marine||job.garageId!==b.id)return false;const boat=this.units.get(job.vehicleId);
    if(!boat||boat.scrapped){for(const [good,n]of Object.entries(job.parts))city.economy.lost[good]+=n;c.mechanicJob=null;b.repairVehicleId=null;return false;}
    job.labor+=(1+(c.skills.maintenance||0)/80)*injuryWorkFactor(c);if(job.labor<32)return true;
    for(const [good,n]of Object.entries(job.parts)){city.economy.consumed[good]+=n;city.economy.recordGoods('boat-repair',good,n,b.id,boat.id);}
    boat.condition=100;boat.mechanicId=null;boat.status='Reparo naval concluído';(boat.maintenanceHistory??=[]).push({minute:city.minute,workshopId:b.id,workshopName:b.entity.properties.name,workerId:c.id,price:job.price,components:job.components});c.mechanicJob=null;b.repairVehicleId=null;this.stats.repairs++;return true;
  }
  garageWork(b,c){
    const city=this.city;
    if(!c.mechanicJob){
      const v=[...this.units.values()].filter(v=>!v.boatClass&&v.active&&!v.scrapped&&(!v.possessorAccountId||v.possessorAccountId===v.ownerAccountId)&&v.condition<75&&!v.serviceBodyId&&!v.policeRecoveryOfficerId&&!v.paintJobId&&!v.washerId&&!v.washJobId&&!v.mechanicId&&!v.driverId).sort((a,b)=>a.condition-b.condition)[0];
      if(!v||b.inventory.pecas<1)return false;
      const path=this.groundPath(c.entity,v);if(path===null)return false;
      const price=Math.ceil((city.economy.goods.pecas.price+city.currency.price(city.politics.policy.minimumWage*48))*1.35*(v.ownerAccountId==='treasury'?1.5:1));
      if(!city.transfer(v.ownerAccountId,b.accountId,price,'Serviço: reparo de bicicleta ou patins',{vehicleId:v.id,buildingId:b.id}))return false;
      const origin=b.componentLots?.pecas?.[0];this.discardComponents(b,'pecas',1);b.inventory.pecas--;c.mechanicJob={vehicleId:v.id,garageId:b.id,parts:{pecas:1},components:[{good:'pecas',quantity:1,producerId:origin?.producerId??'origem não identificada',producerName:origin?.producerName,design:origin?.design??1}],price,startedAt:city.minute,labor:0};v.mechanicId=c.id;c.path=path;c.indoorLocation=null;return true;
    }
    const job=c.mechanicJob,v=this.units.get(job.vehicleId);if(!v||v.scrapped){for(const [g,n]of Object.entries(job.parts))city.economy.lost[g]+=n;c.mechanicJob=null;return false;}
    if(Math.hypot(c.entity.x-v.x,c.entity.y-v.y)>.25){c.path=this.groundPath(c.entity,v)||[];if(!c.path.length)c.path=[{x:v.x,y:v.y}];return true;}
    job.labor+=(1+(c.skills.maintenance||0)/80)*injuryWorkFactor(c);if(job.labor<24)return true;
    for(const [g,n]of Object.entries(job.parts)){city.economy.consumed[g]+=n;city.economy.recordGoods('cycle-repair',g,n,b.id,v.id);}v.condition=100;v.mechanicId=null;(v.maintenanceHistory??=[]).push({minute:city.minute,workshopId:b.id,workshopName:b.entity.properties.name,workerId:c.id,price:job.price,components:job.components||[]});c.mechanicJob=null;this.stats.repairs++;return true;
  }
  washWork(b,c){return washWork(this.city,b,c);}
  goodsStock(good){return (good==='bandeiras'?[...this.units.values()].filter(v=>!v.scrapped&&v.mountedFlag).length:0)+[...this.units.values()].reduce((n,v)=>n+(v.active&&!v.scrapped&&v.good===good?1:0),0)+this.city.citizens.reduce((n,c)=>n+(c.mechanicJob?.parts[good]||0),0);}
}
