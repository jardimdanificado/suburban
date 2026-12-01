import test from 'node:test';
import assert from 'node:assert/strict';
import {CitySimulation} from '../js/city_simulation.js';
import {WorldClock} from '../js/world.js';
import {setup} from './helpers/city.mjs';
import {automaticBuildingSize,MAX_BUILDING_SIDE} from '../js/city_building_geometry.js';
import {DEVELOPMENT_RULES} from '../js/city_development.js';
import {OFFICE_ONLY_TYPES,officeFloors,rentOffice,openPublicOffice} from '../js/city_offices.js';
import {farmFootprintAllowed,FARM_PLOT_SIZES} from '../js/city_farm_layout.js';

test('farms require broad ground footprints in either orientation',()=>{
 for(const [width,depth] of [[1,12],[12,1],[7,12],[12,7]]){
  assert.equal(farmFootprintAllowed(width,depth),false);
  assert.equal(automaticBuildingSize('farm',{width,depth}),null);
 }
 for(const [width,depth] of FARM_PLOT_SIZES)assert.deepEqual(automaticBuildingSize('farm',{width,depth}),{width,depth});
 assert.equal(MAX_BUILDING_SIDE,32);
 assert.deepEqual(automaticBuildingSize('residential',{width:32,depth:32}),{width:32,depth:32});
 assert.equal(automaticBuildingSize('residential',{width:2,depth:20}),null);
});

test('new city starts with modest shared offices and a varied urban catalogue',()=>{
 const city=setup({starter:true,funded:true,population:24}),dev=city.development;
 assert.equal(dev.compactPlanning,undefined);
 const tower=city.buildings.find(b=>b.type==='office_tower');assert.equal(tower.width,4);assert.equal(tower.depth,4);
 const lots=dev.plots.filter(p=>!p.buildingId&&!p.projectId);
 for(const lot of lots)assert(automaticBuildingSize(lot.type==='farm'?'farm':'residential',lot));
 assert(lots.some(p=>p.width*p.depth>=100));assert(lots.some(p=>p.width*p.depth<=36));
 for(const [width,depth] of [[1,10],[10,1],[4,4]])assert.equal(city.addBuilding('farm',4,4,{width,depth,floors:3,kind:'building',crop:'alface',free:true}),null);
});

test('emergency housing cannot bypass normal masonry labor, including saved projects',()=>{
 const city=setup({starter:true,funded:true,population:24}),dev=city.development,lot=dev.plots.find(p=>!p.buildingId&&!p.projectId&&p.type===null&&p.width>=6&&p.depth>=6);
 const project=dev.beginProject('treasury',lot.id,'super_popular_housing',{width:6,depth:6,floors:2});assert(project,city.lastError);
 const normal=6*6*2*DEVELOPMENT_RULES.laborPerCell;assert.equal(normal,864);assert.equal(project.requiredLabor,normal);
 project.inventory.pedra=project.stone;project.labor=8;assert.equal(dev.complete(project),null);
 project.requiredLabor=8;project.status='building';
 dev.planPublicWorks=()=>{};dev.requestMaterials=()=>{};dev.updateHourly();
 assert.equal(project.requiredLabor,normal);assert.notEqual(project.status,'completed');assert.equal(dev.complete(project),null);
});

test('law and oversight offices occupy existing floors instead of separate shells',()=>{
 const city=setup({starter:true,funded:true,population:24}),tower=city.buildings.find(b=>b.type==='office_tower'),owner=city.citizens.find(c=>c.fixtureInvestor);
 const addFloor=()=>{const z=tower.floors++;city.housing.addFloor(tower,z,'treasury');for(const u of tower.units.filter(u=>u.z===z)){u.occupantId=null;u.forSale=false;u.forRent=true;}return z;};
 const before=city.buildings.filter(b=>!b.officeTenantOf).length;
 assert(OFFICE_ONLY_TYPES.has('legal_office'));assert(OFFICE_ONLY_TYPES.has('council_oversight_office'));
 const legal=rentOffice(city,tower.id,addFloor(),'legal_office',owner.id);assert(legal,city.lastError);assert.equal(legal.officeTenantOf,tower.id);
 addFloor();const oversight=city.politics.startPublicWork('council_oversight_office');assert(oversight,city.lastError);assert.equal(oversight.officeTenantOf,tower.id);
 assert.equal(city.buildings.filter(b=>!b.officeTenantOf).length,before);
 assert.equal(openPublicOffice(city,'council_oversight_office'),oversight);
 assert.equal(city.development.beginProject('treasury',city.development.plots.find(p=>!p.buildingId&&!p.projectId).id,'council_oversight_office'),null);
});

test('investment passes have a fixed early-city cooldown despite structural changes',()=>{
 const city=setup({starter:true,funded:true,population:24});city.economy.nextEnterpriseInvestmentAt=city.minute+720;
 city.structureRevision++;assert.equal(city.economy.invest(),false);
 assert.equal(city.development.projects.length,0);
 city.justice.cases=[];city.justice.bodies=[];city.justice.planFacilities();
 assert.equal(city.development.projects.length,0);
});

test('automatic service investment caps the early construction pipeline at four sites',()=>{
 const city=setup({starter:true,funded:true,population:24});
 city.development.projects.push(...[1,2,3,4].map(id=>({id:`queued:${id}`,service:'building',status:'materials'})));
 assert.equal(city.economy.serviceInvestment.invest(),false);
 assert.equal(city.development.projects.length,4);
});

test('developed cities distribute housing across more modest starting buildings',()=>{
 const tiles=new Uint8Array(128*128),world={width:128,height:128,revision:0,spawnCenter:{x:64,y:64},clock:new WorldClock(),getTile(x,y){return tiles[y*128+x];},setTile(x,y,tile){tiles[y*128+x]=tile;this.revision++;},isWalkable(x,y){return x>=0&&y>=0&&x<128&&y<128&&![2,5].includes(tiles[y*128+x]);}};
 let id=0;const city=new CitySimulation({world,population:240,settlementPreset:'developed',foundingPrivateBanks:false,createEntity:data=>({id:++id,destroyed:false,...data})});city.initialize();
 const housing=city.buildings.filter(b=>b.type==='super_popular_housing');assert.equal(housing.length,3);
 assert(housing.every(b=>b.width===6&&b.depth===6));assert(city.housing.homes.size>=240);
 const farm=city.buildings.find(b=>b.type==='farm');assert(farm.width>=8&&farm.depth>=8);
});
