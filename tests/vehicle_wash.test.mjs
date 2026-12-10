import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,putAtWorkCell} from './helpers/city.mjs';
import {CityStateGraph,bindCityState} from '../js/city_state.js';
import {GOODS} from '../js/city_economy.js';
import {INDUSTRIES} from '../js/city_industries.js';
import {BUILDING_TYPES} from '../js/city_simulation.js';
import {dirtVisual,soilDirt} from '../js/city_dirt.js';
import {updateCityWeather,weatherAtMinute} from '../js/city_weather.js';
import {ROAD_TILES,tileAt} from '../js/city_terrain.js';
import {TILE_WATER} from '../js/world_gen.js';
import {SOAP_CHARGES_PER_BAR,arriveShoreVehicleWash,arriveVehicleWash,routeShoreVehicleWash,routeVehicleWash,vehicleWashQuote,vehicleWashReady} from '../js/city_vehicle_wash.js';
import {gameAction,characterMinute} from '../js/character_game.js';

function createBike(city,assembler){
  city.vehicles.registerUnits(assembler,'bicicleta',1);
  city.economy.initialStock.bicicleta=(city.economy.initialStock.bicicleta||0)+1;
  return [...city.vehicles.units.values()].at(-1);
}

function ensurePond(city,near){
  const tx=Math.max(2,Math.min(city.world.width-3,Math.floor(near.x)+1));
  const ty=Math.max(2,Math.min(city.world.height-3,Math.floor(near.y)));
  city.world.setTile(tx,ty,TILE_WATER);
  if(!city.walkable(tx-1,ty))city.world.setTile(tx-1,ty,ROAD_TILES.values().next().value);
  city.world.waterTopologyRevision=(city.world.waterTopologyRevision||0)+1;
  return {x:tx-.5,y:ty+.5};
}

function goodsAudit(city){
  for(const good of Object.keys(GOODS)){
    assert.equal(
      city.economy.initialStock[good]+city.economy.produced[good]+(city.economy.externalTrade?.importedGoods?.[good]||0)-city.economy.consumed[good]-city.economy.lost[good],
      city.goodsStock(good),
      good
    );
  }
}

function addBusiness(city,type,capital=100000){
  const site=city.economy.locateBuilding(type).find(s=>!city.development.overlaps(s.x,s.y,s.width,s.depth));
  assert(site,`locateBuilding failed for ${type}`);
  const b=city.addBuilding(type,site.x,site.y,{...site,free:true});
  assert(b,`addBuilding failed for ${type}`);
  city.economy.activateMunicipalBusiness(b,capital);
  return b;
}

function giveSoap(city,b,qty=2){
  b.inventory.sabao=(b.inventory.sabao||0)+qty;
  city.economy.initialStock.sabao=(city.economy.initialStock.sabao||0)+qty;
}

function ensureRoadStrip(city,x0,y0,x1,y1){
  const road=ROAD_TILES.values().next().value;
  const stepX=x0<=x1?1:-1,stepY=y0<=y1?1:-1;
  for(let x=x0;stepX>0?x<=x1:x>=x1;x+=stepX){
    if(city.walkable(x,y0)&&!ROAD_TILES.has(tileAt(city.world,x,y0)))city.world.setTile(x,y0,road);
  }
  for(let y=y0;stepY>0?y<=y1:y>=y1;y+=stepY){
    if(city.walkable(x1,y)&&!ROAD_TILES.has(tileAt(city.world,x1,y)))city.world.setTile(x1,y,road);
  }
}

function findOpenTile(city,near,minFrom=null,minDist=0){
  for(let r=2;r<30;r++){
    for(let dy=-r;dy<=r;dy++){
      for(let dx=-r;dx<=r;dx++){
        const x=Math.floor(near.x)+dx,y=Math.floor(near.y)+dy;
        if(x<1||y<1||x>=city.world.width-1||y>=city.world.height-1)continue;
        if(minFrom&&Math.hypot(x+.5-minFrom.x,y+.5-minFrom.y)<minDist)continue;
        if(!city.walkable(x,y))continue;
        if(city.buildings.some(b=>!b.entity.destroyed&&x>=b.entity.x&&x<b.entity.x+b.width&&y>=b.entity.y&&y<b.entity.y+b.depth))continue;
        return {x:x+.5,y:y+.5};
      }
    }
  }
  return null;
}

test('rainfall cleans exposed ground vehicles rapidly while indoor bikes stay shielded and paint resists rain',()=>{
  const city=setup({starter:true,population:32});
  const assembler=city.buildings.find(b=>b.type==='cycle_assembler')||addBusiness(city,'cycle_assembler');
  const exposed=createBike(city,assembler),sheltered=createBike(city,assembler);
  const building=city.buildings[0];
  const openSpot=findOpenTile(city,building.door);
  assert(openSpot);
  exposed.active=true;delete exposed.displayBuildingId;delete exposed.displayFloor;
  exposed.x=exposed.entity.x=openSpot.x;exposed.y=exposed.entity.y=openSpot.y;
  sheltered.active=true;delete sheltered.displayBuildingId;delete sheltered.displayFloor;
  sheltered.x=sheltered.entity.x=building.entity.x+.5;sheltered.y=sheltered.entity.y=building.entity.y+.5;
  soilDirt(exposed,'barro',80);soilDirt(exposed,'tinta',35);
  soilDirt(sheltered,'barro',80);
  const seed=city.initialSeed??city.seed??1337;
  let washedSteps=0;
  for(let m=0;m<10080&&washedSteps<24;m+=5){
    if(weatherAtMinute(seed,m).rain>=.35){
      city.minute=m;
      updateCityWeather(city);
      washedSteps++;
    }
  }
  assert.ok(washedSteps>=15,'expected rainy test steps');
  assert.ok((exposed.dirtSources.barro||0)<15,`exposed mud washed down, got ${exposed.dirtSources.barro}`);
  assert.ok((exposed.dirtSources.tinta||0)>30,`stubborn paint stayed against rain, got ${exposed.dirtSources.tinta}`);
  assert.equal(sheltered.dirtSources.barro,80,'sheltered bike under roof should stay unwashed by rain');
});

test('lava-jato is registered, conserves soap across four washes per bar, removes paint and survives snapshot',()=>{
  const city=setup({starter:true,population:48});
  assert.equal(INDUSTRIES.vehicle_wash?.label,'Lava-jato');
  assert.equal(BUILDING_TYPES.vehicle_wash?.label,'Lava-jato');
  const wash=addBusiness(city,'vehicle_wash',100000);
  const hall=city.buildings[0];
  const worker=city.citizens.find(c=>!city.politics.officeHolder(c)&&!c.businessIds.length);
  city.economy.leaveJob(worker);worker.jobId=wash.id;wash.workers.push(worker.id);
  worker.task='work';worker.targetId=wash.id;worker.path=[];worker.entity.x=wash.door.x;worker.entity.y=wash.door.y;
  putAtWorkCell(city,worker,wash);
  assert.equal(vehicleWashReady(city,wash),false,'needs sabao before opening for wash');
  giveSoap(city,wash,2);
  assert.equal(vehicleWashReady(city,wash),true);

  const client=city.citizens.find(c=>c!==worker&&!city.politics.officeHolder(c));
  client.money=5000;city.accounts.get(client.accountId).balance=5000;
  const assembler=city.buildings.find(b=>b.type==='cycle_assembler')||addBusiness(city,'cycle_assembler');
  const bike=createBike(city,assembler);
  city.vehicles.activate(bike,client.accountId,hall);
  bike.x=bike.entity.x=wash.door.x+.5;bike.y=bike.entity.y=wash.door.y+.5;
  soilDirt(bike,'barro',65);soilDirt(bike,'tinta',40);soilDirt(bike,'bosta',25);

  const balanceBefore=city.accounts.get(client.accountId).balance;
  const washBefore=wash.balance;
  const treasuryBefore=city.treasury;
  const expectedQuote=vehicleWashQuote(city,bike);

  for(let i=0;i<6;i++)city.vehicles.washWork(wash,worker);
  assert.equal(dirtVisual(bike).level,0,'soap wash removes mud, paint and feces completely');
  assert.equal(wash.inventory.sabao,1,'consumes 1 bar of sabao for first batch');
  assert.equal(wash.washSoapCharges,SOAP_CHARGES_PER_BAR-1,'3 charges remain on opened bar');
  assert.equal(city.economy.consumed.sabao,1);
  goodsAudit(city);

  assert.equal(city.accounts.get(client.accountId).balance,balanceBefore-expectedQuote);
  assert.ok(wash.balance>washBefore,'lava-jato earned revenue from wash');
  assert.equal((wash.balance-washBefore)+(city.treasury-treasuryBefore),expectedQuote,'client charge equals net revenue plus sales tax');
  assert.equal(bike.washHistory?.length,1);
  assert.equal(city.vehicles.stats.washes,1);

  soilDirt(bike,'terra',50);
  for(let i=0;i<6;i++)city.vehicles.washWork(wash,worker);
  assert.equal(dirtVisual(bike).level,0);
  assert.equal(wash.inventory.sabao,1,'second wash reuses remaining charge from opened bar');
  assert.equal(wash.washSoapCharges,SOAP_CHARGES_PER_BAR-2);
  goodsAudit(city);

  // Mobile dispatch wash away from lava-jato door
  const spot=findOpenTile(city,{x:wash.door.x+8,y:wash.door.y},wash.door,6);
  assert(spot);
  ensureRoadStrip(city,Math.floor(wash.door.x),Math.floor(wash.door.y),Math.floor(spot.x),Math.floor(spot.y));
  bike.x=bike.entity.x=spot.x;bike.y=bike.entity.y=spot.y;
  soilDirt(bike,'barro',75);
  assert.equal(city.vehicles.washWork(wash,worker),true);
  const mobileJob=city.vehicles.washJobs.find(j=>j.id===worker.washWorkId);
  assert.equal(mobileJob?.mode,'mobile');
  assert.equal(mobileJob?.status,'enroute');
  assert.equal(wash.washSoapCharges,SOAP_CHARGES_PER_BAR-2,'no soap consumed before worker reaches vehicle');
  worker.indoorLocation=null;worker.path=[];worker.entity.x=bike.x;worker.entity.y=bike.y;
  for(let i=0;i<7;i++)city.vehicles.washWork(wash,worker);
  assert.equal(mobileJob?.status,'completed');
  assert.equal(dirtVisual(bike).level,0);
  assert.equal(wash.washSoapCharges,SOAP_CHARGES_PER_BAR-3);
  goodsAudit(city);

  city.buildingTypes={...city.buildingTypes};
  delete city.buildingTypes.vehicle_wash;
  const graph=new CityStateGraph();
  const payload=graph.encode({city});
  const restored=new CityStateGraph().apply(payload).city;
  bindCityState(restored);
  assert.equal(restored.buildingTypes.vehicle_wash?.label,'Lava-jato');
  const restoredWash=restored.building(wash.id);
  const restoredBike=restored.vehicles.units.get(bike.id);
  assert.equal(restoredWash.washSoapCharges,SOAP_CHARGES_PER_BAR-3);
  assert.equal(restoredBike.washHistory?.length,3);
  assert.equal(restored.vehicles.stats.washes,3);
});

test('citizen dropoff routine delivers dirty bike to lava-jato and fallback shore rinsing washes natural dirt only',()=>{
  const city=setup({starter:true,population:48});
  const wash=addBusiness(city,'vehicle_wash',100000);
  giveSoap(city,wash,2);
  const worker=city.citizens.find(c=>!city.politics.officeHolder(c)&&!c.businessIds.length);
  city.economy.leaveJob(worker);worker.jobId=wash.id;wash.workers.push(worker.id);
  worker.task='work';worker.targetId=wash.id;putAtWorkCell(city,worker,wash);

  const citizen=city.citizens.find(c=>c!==worker&&!city.politics.officeHolder(c));
  citizen.money=8000;city.accounts.get(citizen.accountId).balance=8000;
  citizen.indoorLocation=null;citizen.path=[];citizen.task=null;
  const assembler=city.buildings.find(b=>b.type==='cycle_assembler')||addBusiness(city,'cycle_assembler');
  city.vehicles.registerUnits(assembler,'bicicleta',1);
  const bike=[...city.vehicles.units.values()].at(-1);
  city.vehicles.activate(bike,citizen.accountId,city.buildings[0]);

  const startX=Math.floor(wash.door.x),startY=Math.floor(wash.door.y);
  for(const dx of [-5,5,-4,4]){
    const tx=startX+dx,ty=startY;
    if(tx>=1&&tx<city.world.width-1&&city.walkable(tx,ty)&&city.findPath({x:tx+.5,y:ty+.5},wash.door)?.length){
      ensureRoadStrip(city,tx,ty,startX,startY);
      citizen.entity.x=bike.x=bike.entity.x=tx+.5;
      citizen.entity.y=bike.y=bike.entity.y=ty+.5;
      break;
    }
  }
  soilDirt(bike,'terra',70);

  const routed=routeVehicleWash(city,citizen,{minDirt:30});
  if(Math.hypot(bike.x-wash.door.x,bike.y-wash.door.y)>3.5){
    assert.equal(routed,true);
    assert.equal(citizen.task,'wash-delivery');
    citizen.entity.x=wash.door.x;citizen.entity.y=wash.door.y;citizen.path=[];
    arriveVehicleWash(city,citizen);
  }else{
    assert.ok(bike.washJobId!=null);
  }
  const job=city.vehicles.washJobs.find(j=>j.vehicleId===bike.id&&j.status!=='completed');
  assert.equal(job?.status,'ready');
  for(let i=0;i<6;i++)city.vehicles.washWork(wash,worker);
  assert.equal(dirtVisual(bike).level,0);

  // Fallback without lava-jato: rinse on water shore
  wash.active=false;
  const pondBank=ensurePond(city,{x:25,y:25});
  citizen.entity.x=bike.x=bike.entity.x=pondBank.x;
  citizen.entity.y=bike.y=bike.entity.y=pondBank.y;
  const existingShore=city.water?.nearestShore?.(citizen);
  assert(existingShore?.point,'map should have a walkable water shore');
  soilDirt(bike,'barro',80);soilDirt(bike,'tinta',40);
  const shoreRouted=routeShoreVehicleWash(city,citizen,bike,null,{minDirt:30});
  assert.equal(shoreRouted,true,'should route to water shore when no wash shop ready');
  citizen.entity.x=citizen.shoreWashPoint.x;citizen.entity.y=citizen.shoreWashPoint.y;citizen.path=[];
  for(let i=0;i<5;i++)arriveShoreVehicleWash(city,citizen);
  assert.ok((bike.dirtSources.barro||0)<10,'shore water washes mud strongly');
  assert.ok((bike.dirtSources.tinta||0)>30,'plain water leaves stubborn ink');
  assert.equal(bike.washHistory.at(-1)?.soap,false);
});

test('filthy vehicles accelerate wear and slightly soil riders',()=>{
  const city=setup({starter:true,population:32});
  const hall=city.buildings[0];
  const c=city.citizens.find(p=>!p.entity.destroyed&&city.society.isAdult(p));
  c.needs.hygiene=90;c.indoorLocation=null;c.task=null;
  const assembler=city.buildings.find(b=>b.type==='cycle_assembler')||addBusiness(city,'cycle_assembler');
  city.vehicles.registerUnits(assembler,'bicicleta',2);
  const [cleanBike,filthyBike]=[...city.vehicles.units.values()].slice(-2);
  city.vehicles.activate(cleanBike,c.accountId,hall);
  city.vehicles.activate(filthyBike,c.accountId,hall);
  soilDirt(filthyBike,'barro',95);

  const tx=20,ty=20,road=ROAD_TILES.values().next().value;
  for(let x=tx;x<=tx+14;x++){
    city.world.setTile(x,ty,road);
    city.world.setTile(x,ty+2,road);
  }
  c.entity.x=cleanBike.x=cleanBike.entity.x=tx+.5;
  c.entity.y=cleanBike.y=cleanBike.entity.y=ty+.5;
  const goal1={x:tx+12.5,y:ty+.5};
  c.path=Array.from({length:12},(_,i)=>({x:tx+1.5+i,y:ty+.5}));
  c.task='leisure';c.lastVehicleSearchAt=-999;
  assert.equal(city.vehicles.startServiceTrip(c,cleanBike,goal1),true);
  for(let i=0;i<6;i++)city.vehicles.update(.5);
  const cleanWear=100-cleanBike.condition;
  const hygieneAfterClean=c.needs.hygiene;
  city.vehicles.releaseTrip(c,false);

  c.needs.hygiene=90;
  c.entity.x=filthyBike.x=filthyBike.entity.x=tx+.5;
  c.entity.y=filthyBike.y=filthyBike.entity.y=ty+2.5;
  const goal2={x:tx+12.5,y:ty+2.5};
  c.path=Array.from({length:12},(_,i)=>({x:tx+1.5+i,y:ty+2.5}));
  c.task='leisure';c.lastVehicleSearchAt=-999;
  assert.equal(city.vehicles.startServiceTrip(c,filthyBike,goal2),true);
  for(let i=0;i<6;i++)city.vehicles.update(.5);
  const filthyWear=100-filthyBike.condition;
  assert.ok(filthyWear>cleanWear*1.35,`filthy bike wore ${filthyWear} vs clean ${cleanWear}`);
  assert.ok(c.needs.hygiene<hygieneAfterClean,'riding a filthy bike soils hygiene');
});

test('informal vehicle-wash gigs clean dirty vehicles and pay worker from escrow',()=>{
  const city=setup({starter:true,population:48});
  const hall=city.buildings[0];
  const worker=city.citizens.find(c=>!city.politics.officeHolder(c)&&!c.jobId&&!c.businessIds.length);
  const owner=city.citizens.find(c=>c!==worker&&!city.politics.officeHolder(c));
  worker.indoorLocation=null;worker.path=[];worker.task=null;
  city.accounts.get(owner.accountId).balance=10000;
  const assembler=city.buildings.find(b=>b.type==='cycle_assembler')||addBusiness(city,'cycle_assembler');
  city.vehicles.registerUnits(assembler,'bicicleta',1);
  const bike=[...city.vehicles.units.values()].at(-1);
  city.vehicles.activate(bike,owner.accountId,hall);
  bike.x=bike.entity.x=Math.floor(hall.door.x)+.5;
  bike.y=bike.entity.y=Math.floor(hall.door.y)+.5;
  soilDirt(bike,'terra',75);soilDirt(bike,'tinta',20);

  const job=city.gigs.createVehicleWashOrder(owner.accountId,hall.id,bike.id);
  assert.ok(job);
  const workerStart=worker.balance;
  job.workerId=worker.id;job.status='working';job.startedAt=city.minute;
  worker.informalJobId=job.id;worker.task='informal-frontage';worker.path=[];
  worker.entity.x=bike.x;worker.entity.y=bike.y;

  const savedMinute=city.minute;
  city.minute=Math.floor(savedMinute/1440)*1440+10*60;
  for(let i=0;i<job.required;i++)city.gigs.updateMinute();
  city.minute=savedMinute;

  assert.equal(job.status,'completed');
  assert.equal(dirtVisual(bike).level,0);
  assert.equal(bike.washerId,null);
  assert.equal(worker.balance,workerStart+job.fee);
});

test('controlled player wash-vehicle action washes bike at lava-jato and at shore',()=>{
  const city=setup({starter:true,population:48});
  const wash=addBusiness(city,'vehicle_wash',100000);
  giveSoap(city,wash,2);
  const attendant=city.citizens.find(c=>!city.politics.officeHolder(c)&&!c.businessIds.length);
  attendant.jobId=wash.id;wash.workers.push(attendant.id);

  const player=city.citizens.find(c=>c!==attendant&&!city.politics.officeHolder(c)&&city.society.isAdult(c));
  city.accounts.get(player.accountId).balance=8000;
  player.indoorLocation=null;player.path=[];player.task=null;
  assert.equal(gameAction(city,'start',{citizenId:player.id}),true);

  const assembler=city.buildings.find(b=>b.type==='cycle_assembler')||addBusiness(city,'cycle_assembler');
  const bike=createBike(city,assembler);
  city.vehicles.activate(bike,player.accountId,city.buildings[0]);
  player.entity.x=bike.x=bike.entity.x=wash.door.x;
  player.entity.y=bike.y=bike.entity.y=wash.door.y;
  soilDirt(bike,'barro',60);soilDirt(bike,'tinta',25);

  const beforeBalance=city.accounts.get(player.accountId).balance;
  const quote=vehicleWashQuote(city,bike);
  assert.equal(gameAction(city,'wash-vehicle',{vehicleId:bike.id,buildingId:wash.id}),true);
  for(let i=0;i<6;i++)characterMinute(city,player);

  assert.equal(dirtVisual(bike).level,0);
  assert.equal(bike.washerId,null);
  assert.equal(city.accounts.get(player.accountId).balance,beforeBalance-quote);
  goodsAudit(city);

  const pondBank=ensurePond(city,{x:25,y:25});
  player.entity.x=bike.x=bike.entity.x=pondBank.x;
  player.entity.y=bike.y=bike.entity.y=pondBank.y;
  const shore=city.water?.nearestShore?.(player);
  assert(shore?.point);
  soilDirt(bike,'barro',70);soilDirt(bike,'tinta',30);
  assert.equal(gameAction(city,'wash-vehicle',{vehicleId:bike.id}),true);
  for(let i=0;i<6;i++)characterMinute(city,player);
  assert.ok((bike.dirtSources.barro||0)<10);
  assert.ok((bike.dirtSources.tinta||0)>20);
});
