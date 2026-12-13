import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,totalMoney} from './helpers/city.mjs';
import {officeFloors,officeStartupCost,prepareOfficeSearch,rentOffice,collectOfficeRents} from '../js/city_offices.js';
import {businessStartupCapital} from '../js/city_business_startup.js';
import {CityStateGraph,bindCityState} from '../js/city_state.js';
import {CITY_FLOOR_HEIGHT} from '../js/city_building_geometry.js';
import {surfaceElevation} from '../js/city_terrain.js';
import {syncCityMobility} from '../js/city_mobility_renderer.js';

function fixture(){
 const city=setup({starter:true,funded:true,population:64});
 let tower;
 for(const site of city.economy.locateBuilding('office_tower')){
  tower=city.addBuilding('office_tower',site.x,site.y,{...site,width:4,depth:4,floors:8,free:true});
  if(tower)break;
 }
 assert(tower);
 const [owner,founder,buyer]=city.citizens.filter(c=>city.politics.canOwnBusiness(c));
 city.economy.activateBusiness(tower,owner);
 return {city,tower,owner,founder,buyer};
}
function fund(city,c,amount){
 if(c.balance<amount)assert(city.transfer('treasury',c.accountId,amount-c.balance,'Test business capital'));
 else if(c.balance>amount)assert(city.transfer(c.accountId,'treasury',c.balance-amount,'Test business capital'));
}

test('shops, schools and customer services rent whole floors with capacity limited to their own floor',()=>{
 const {city,tower,founder}=fixture(),money=totalMoney(city);
 for(const [floor,type]of ['market','greengrocer','restaurant','cycle_shop','cycle_workshop','bicycle_rental','school','barber'].entries()){
  const firm=rentOffice(city,tower.id,floor,type,founder.id);
  assert(firm,`${type}: ${city.lastError}`);
  assert.equal(firm.officeTenantOf,tower.id);
  assert.equal(firm.officeFloor,floor);
  assert(firm.units.every(u=>u.z===floor&&u.buildingId===firm.id));
  assert.equal(firm.inventoryCapacity,Math.max(160,tower.width*tower.depth*16));
  assert.equal(firm.jobs,({market:2,greengrocer:2,restaurant:6,school:3})[type]??2);
  assert.equal(officeFloors(city,tower)[floor].tenantId,firm.accountId);
 }
 assert.equal(totalMoney(city),money);
 assert.equal(rentOffice(city,tower.id,0,'farm',founder.id,'alface'),null);
});

test('retail rental quotes and admission require full sector capital, including with a lower capital option',()=>{
 for(const type of ['market','greengrocer','restaurant','cycle_shop','bicycle_rental']){
  const {city,tower,founder}=fixture(),capital=businessStartupCapital(city,type),row=officeFloors(city,tower)[0],rent=Math.max(city.currency.price(100),row.rent);
  // Restrict this search to the known private tower so the quote matches its lease.
  for(const other of city.economy.businesses.filter(b=>b.type==='office_tower'&&b!==tower))for(const u of other.units)u.forRent=false;
  const search=prepareOfficeSearch(city);
  assert.equal(officeStartupCost(city,founder,null,type),rent+capital);
  assert.equal(officeStartupCost(city,founder,search,type),rent+capital);
  fund(city,founder,rent+capital-1);
  const money=totalMoney(city),count=city.buildings.length;
  assert.equal(rentOffice(city,tower.id,0,type,founder.id,null,{capital:1}),null);
  assert.equal(city.buildings.length,count);
  assert.equal(totalMoney(city),money);
  assert.equal(officeFloors(city,tower)[0].tenantId,null);
  fund(city,founder,rent+capital);
  const firm=rentOffice(city,tower.id,0,type,founder.id,null,{capital:1});
  assert(firm,city.lastError);
  assert.equal(founder.balance,0);
  assert.equal(firm.developmentInitialCapital,capital);
 }
});

test('business founding prefers available floors for retail, vehicle services and schools before a new building',()=>{
 const {city,founder}=fixture(),projects=city.development.projects.length,shells=city.buildings.filter(b=>!b.officeTenantOf).length;
 city.politics.parties=[];
 for(const type of ['market','greengrocer','restaurant','cycle_shop','cycle_workshop','bicycle_rental','school']){
  fund(city,founder,500000);
  const firm=city.economy.foundBusiness(founder.id,type);
  assert(firm,`${type}: ${city.lastError}`);
  assert(firm.officeTenantOf);
  assert.equal(firm.type,type);
  assert(firm.active);
 }
 assert.equal(city.development.projects.length,projects);
 assert.equal(city.buildings.filter(b=>!b.officeTenantOf).length,shells);
});

test('autonomous retail investment borrows only the rental deficit and links its loan to the tenant',()=>{
 const {city,founder}=fixture(),projects=city.development.projects.length,bank=city.economy.businesses.find(b=>b.type==='bank');
 assert(bank);
 for(const citizen of city.citizens)citizen.playerManaged=citizen!==founder;
 founder.startupProjectId=null;founder.creditAllowed=true;
 fund(city,founder,5000);
 city.politics.parties=[];
 city.economy.demands=[{type:'market',score:100}];
 const budget=officeStartupCost(city,founder,prepareOfficeSearch(city),'market'),deficit=budget-founder.balance;
 const loan={buildingId:null};let loans=0;
 city.bank.available=()=>[bank];
 city.bank.lendForBusiness=(lender,borrower,amount,details)=>{
  assert.equal(lender,bank);assert.equal(borrower,founder);
  assert.equal(amount,deficit);assert.equal(details.budget,budget);
  assert(city.transfer(bank.accountId,founder.accountId,amount,'Test business loan'));
  loans++;return loan;
 };
 city.bank.cancelBusinessLoan=()=>assert.fail('A valid funded floor must not cancel its business loan');
 assert(city.economy.investInOfficeBusiness());
 const firm=city.economy.businesses.find(b=>b.type==='market'&&b.ownerId===founder.id);
 assert(firm);assert(firm.officeTenantOf);
 assert.equal(loans,1);assert.equal(loan.buildingId,firm.id);
 assert.equal(firm.developmentInitialCapital,businessStartupCapital(city,'market'));
 assert.equal(city.development.projects.length,projects);
});

test('vehicle retailers in rented floors preserve real sales, lease state and stock loss at eviction',()=>{
 const {city,tower,founder,buyer}=fixture(),firm=rentOffice(city,tower.id,2,'cycle_shop',founder.id);
 assert(firm,city.lastError);
 firm.inventory.bicicleta=2;city.economy.initialStock.bicicleta+=2;
 city.vehicles.registerUnits(firm,'bicicleta',2);
 const vehicles=[...city.vehicles.units.values()].filter(v=>v.holderAccountId===firm.accountId&&v.good==='bicicleta');
 assert.equal(vehicles.length,2);
 for(const vehicle of vehicles){
  assert(vehicle.entity&&!vehicle.entity.destroyed);
  assert.equal(vehicle.displayFloor,2);
  assert.equal(vehicle.altitude,tower.terrain.base+2*CITY_FLOOR_HEIGHT);
  assert.equal(vehicle.entity.altitude,vehicle.altitude);
  const x=vehicle.entity.x-tower.entity.x,y=vehicle.entity.y-tower.entity.y,stairX=Math.floor(tower.width/2),stairY=Math.floor(tower.depth/2);
  assert(!(x+.83>stairX&&x-.83<stairX+1&&y+.83>stairY&&y-.83<stairY+1));
 }
 const display=vehicles[0].entity;
 assert(city.vehicles.buyVehicle(buyer.accountId,vehicles[0].id));
 assert.equal(vehicles[0].ownerAccountId,buyer.accountId);
 assert(display.destroyed);
 assert.equal(vehicles[0].displayFloor,undefined);
 assert.equal(vehicles[0].entity.altitude,surfaceElevation(city.world,vehicles[0].entity.x,vehicles[0].entity.y));
 assert.equal(firm.inventory.bicicleta,1);
 const mirror=new CityStateGraph().apply(new CityStateGraph().encode({city})).city;
 bindCityState(mirror);
 assert.equal(mirror.building(firm.id).officeTenantOf,tower.id);
 assert.equal(officeFloors(mirror,mirror.building(tower.id))[2].tenantId,firm.accountId);
 fund(city,firm,0);
 const lost=city.economy.lost.bicicleta||0;
 for(let day=0;day<3;day++){city.minute+=1440;collectOfficeRents(city);}
 assert.equal(firm.officeLease.status,'ended');
 assert(!firm.active);
 assert.equal(officeFloors(city,tower)[2].tenantId,null);
 assert.equal(city.economy.lost.bicicleta,lost+1);
 assert(vehicles[1].scrapped);
 assert(!vehicles[0].scrapped);
});

test('rented-floor vehicle rendering uses its floor altitude and follows the building cutaway',()=>{
 class Vector3{set(x,y,z){Object.assign(this,{x,y,z});return this;}}
 class Quaternion{setFromAxisAngle(){return this;}multiply(){return this;}}
 class Matrix4{
  compose(position){this.position={...position};return this;}
  makeTranslation(x,y,z){this.position={x,y,z};return this;}
  premultiply(parent){for(const axis of ['x','y','z'])this.position[axis]+=parent.position[axis];return this;}
 }
 class Color{setHex(){return this;}}
 class BufferGeometry{setAttribute(){}computeBoundingSphere(){}}
 class InstancedMesh{constructor(){this.instanceMatrix={setUsage(){}};this.matrices=[];}setMatrixAt(i,m){this.matrices[i]={...m.position};}setColorAt(){}}
 const THREE={Vector3,Quaternion,Matrix4,Color,BufferGeometry,Float32BufferAttribute:class{},InstancedMesh,MeshLambertMaterial:class{},DoubleSide:2,DynamicDrawUsage:1};
 const {city,tower,founder}=fixture(),firm=rentOffice(city,tower.id,2,'cycle_shop',founder.id);
 city.vehicles.registerUnits(firm,'bicicleta',1);
 const vehicle=[...city.vehicles.units.values()].find(v=>v.holderAccountId===firm.accountId),facade={visible:true,userData:{floorGroups:Array.from({length:tower.floors},()=>({visible:true}))}};
 const renderer={scene:{add(){},remove(){}},cityDevelopment:{city},cityMeshes:new Map([[tower.id,facade]])};
 syncCityMobility(renderer,THREE,[vehicle.entity],city.world);
 const batch=renderer.mobilityBatches.get('cycle-paint-bicicleta').mesh;
 const bags=[...renderer.mobilityBatches].filter(([key])=>key.startsWith('cycle-bag-')).map(([,b])=>b.mesh);
 assert.equal(batch.count,1);
 assert.equal(batch.matrices[0].y,tower.terrain.base+2*CITY_FLOOR_HEIGHT);
 assert(bags.length>0&&bags.every(mesh=>mesh.count===1&&mesh.matrices[0].y===batch.matrices[0].y+.78));
 facade.userData.floorGroups[2].visible=false;
 syncCityMobility(renderer,THREE,[vehicle.entity],city.world);
 assert.equal(batch.count,0);
 assert(bags.every(mesh=>mesh.count===0));
 facade.userData.floorGroups[2].visible=true;
 syncCityMobility(renderer,THREE,[vehicle.entity],city.world);
 assert.equal(batch.count,1);
 assert(bags.every(mesh=>mesh.count===1));
});
