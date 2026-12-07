import test from 'node:test';
import assert from 'node:assert/strict';
import {CityDevelopment} from '../js/city_development.js';
import {WorldClock} from '../js/world.js';
import {setup,totalMoney} from './helpers/city.mjs';
import {CityHousing} from '../js/city_housing.js';
import {buildingLeisureSpaces} from '../js/city_balconies.js';
import {chooseBuildingSite} from '../js/city_terrain.js';
import {TILE_SAND,TILE_HILL} from '../js/world_gen.js';
import {ensurePartyUrbanPlan,urbanStrategy,urbanPlotSizes,urbanBusinessFloors,preferVerticalFarm,replanMunicipalPlots} from '../js/city_urbanism.js';

test('urban planning counts sand and hills as developable land and can be read without changing a worker mirror',()=>{
 for(const tile of [TILE_SAND,TILE_HILL]){
  const {city,party}=fixture('dispersed');city.world.getTile=()=>tile;
  const opposition={id:2,ideology:{green:1,economy:-1,liberty:0}};city.politics.parties.push(opposition);
  const before=JSON.stringify(city.politics),plan=urbanStrategy(city,{persist:false});
  assert.equal(plan.adaptation,'doctrine');assert.equal(plan.spacing,6);assert(plan.inherited.developableArea>10000);
  assert.equal(ensurePartyUrbanPlan(city,opposition,{persist:false}).style,'compact');
  assert.equal(JSON.stringify(city.politics),before);assert.equal(party.urbanPlan.style,'dispersed');
 }
});

function fixture(style='compact',{width=128,height=128,population=16}={}){
 const world={width,height,spawnCenter:{x:width/2,y:height/2},clock:new WorldClock(),revision:0,getTile(x,y){return x>=0&&y>=0&&x<width&&y<height?0:5;}};
 const party={id:1,ideology:{economy:0,liberty:0,green:.8},urbanPlan:{version:1,style}},mayor={id:1,political:{partyId:1},entity:{destroyed:false}};
 const city={world,minute:600,day:1,occupied:new Set(),buildings:[],citizens:Array.from({length:population},(_,id)=>({id,entity:{destroyed:false}})),currency:{price:n=>n},economy:{mayorId:1},society:{citizen:id=>id===1?mayor:null},politics:{parties:[party]},log(){}};
 const dev=new CityDevelopment(city);city.development=dev;
 return {city,dev,party,mayor};
}

test('every party receives a persistent urban doctrine without consuming the simulation random stream',()=>{
 const {city}=fixture(),compact={id:2,ideology:{economy:-.6,liberty:.1,green:1}},dispersed={id:3,ideology:{economy:.8,liberty:.8,green:.1}};
 city.random=()=>{throw Error('Urban doctrine must not reroll city history');};
 assert.equal(ensurePartyUrbanPlan(city,compact).style,'compact');
 assert.equal(ensurePartyUrbanPlan(city,dispersed).style,'dispersed');
 const doctrine={...dispersed.urbanPlan};dispersed.ideology.green=1;
 assert.deepEqual(ensurePartyUrbanPlan(city,dispersed).style,doctrine.style);
});

test('compact and dispersed governments produce distinct parcel gaps, sizes and building heights',()=>{
 const compact=fixture('compact'),dispersed=fixture('dispersed');
 assert.equal(compact.dev.plotSpacing,3);assert.equal(dispersed.dev.plotSpacing,6);
 assert(compact.dev.createPlot(20,20,4,4));assert.equal(compact.dev.createPlot(26,20,4,4),null);assert(compact.dev.createPlot(27,20,4,4));
 assert(dispersed.dev.createPlot(20,20,4,4));assert.equal(dispersed.dev.createPlot(26,20,4,4),null);assert(dispersed.dev.createPlot(30,20,4,4));
 assert.equal(urbanBusinessFloors(compact.city,'market',1,1),4);
 assert.equal(urbanBusinessFloors(dispersed.city,'market',1,3),2);
 assert.equal(urbanBusinessFloors(compact.city,'quarry',1,1),1);
 assert(urbanPlotSizes(compact.city,[])[0][0]<urbanPlotSizes(dispersed.city,[])[0][0]);
 assert(preferVerticalFarm(compact.city,'trigo'));assert.equal(preferVerticalFarm(dispersed.city,'trigo'),false);
 assert.equal(preferVerticalFarm(compact.city,'maca'),false);
});

test('a dispersed party adapts to scarce inherited land while keeping its recorded doctrine',()=>{
 const {city,party}=fixture('dispersed',{width:24,height:24,population:128}),strategy=urbanStrategy(city);
 assert.equal(strategy.adaptation,'land-scarcity');assert.equal(strategy.spacing,3);assert(strategy.floors>=4);assert(strategy.verticalFarms);
 assert.equal(party.urbanPlan.style,'dispersed');assert.equal(strategy.inherited.population,128);
 assert(preferVerticalFarm(city,'trigo'));assert.equal(preferVerticalFarm(city,'maca'),false);
});

test('compact remapping repartitions empty public land but preserves private titles, buildings, works and landings',()=>{
 const {city,dev}=fixture(),source=dev.createPlot(10,10,12,12),privateLot=dev.createPlot(30,10,12,12),occupied=dev.createPlot(50,10,12,12),contracted=dev.createPlot(70,10,12,12),landing=dev.createPlot(90,10,12,12);
 privateLot.ownerId='citizen:5';occupied.buildingId=30;contracted.projectId='project:1';landing.landingReserved=true;
 const protectedLots=[privateLot,occupied,contracted,landing].map(plot=>({...plot})),rows=replanMunicipalPlots(city,{limit:8});
 assert.equal(rows.length,1);assert.equal(rows[0].previousPlotId,source.id);assert.equal(rows[0].plotIds.length,4);
 assert.equal(dev.plots.includes(source),false);
 for(const before of protectedLots)assert.deepEqual(dev.plots.find(plot=>plot.id===before.id),before);
 for(const id of rows[0].plotIds){const plot=dev.plots.find(plot=>plot.id===id);assert(plot.x>=source.x&&plot.y>=source.y);assert(plot.x+plot.width<=source.x+source.width&&plot.y+plot.depth<=source.y+source.depth);}
});

test('failed access validation rolls remapping back with the original title and overlap index intact',()=>{
 const {city,dev}=fixture(),source=dev.createPlot(10,10,12,12),before=dev.plots.slice(),next=dev.nextPlotId,create=dev.createPlot.bind(dev);let calls=0;
 dev.createPlot=(...args)=>++calls===2?null:create(...args);
 assert.deepEqual(replanMunicipalPlots(city),[]);assert.deepEqual(dev.plots,before);assert.equal(dev.nextPlotId,next);
 assert.equal(dev.overlaps(source.x,source.y,source.width,source.depth),true);
});

test('agricultural land is reused only after a tower exists, preserving an outdoor reserve',()=>{
 const {city,dev}=fixture(),source=dev.createPlot(10,10,12,12,{type:'farm'});dev.createPlot(30,10,12,12,{type:'farm'});
 assert.deepEqual(replanMunicipalPlots(city),[]);
 city.buildings.push({id:10,type:'farm_tower',active:true,entity:{x:64,y:64,destroyed:false},width:8,depth:8,door:{x:64,y:63}});
 assert.deepEqual(replanMunicipalPlots(city),[]);
 city.buildings.push({id:11,type:'farm',crop:'trigo',active:true,officeTenantOf:10,entity:{x:64,y:64,destroyed:false},width:8,depth:8,door:{x:64,y:63}});
 const rows=replanMunicipalPlots(city,{limit:8});
 assert.equal(rows.length,1);assert.equal(rows[0].previousPlotId,source.id);
 assert.equal(dev.plots.filter(plot=>plot.type==='farm').length,1);
 assert(rows[0].plotIds.every(id=>!dev.plots.find(plot=>plot.id===id).type));
});

test('the live construction path applies an elected compact plan without changing existing buildings or issuing money',()=>{
 const city=setup({starter:true,population:64}),party=city.politics.partyOfId(city.economy.mayorId);
 party.urbanPlan={version:1,style:'compact'};city.politics.urbanPlan=null;
 const before=city.buildings.map(building=>({id:building.id,x:building.entity.x,y:building.entity.y,floors:building.floors})),money=totalMoney(city),site=city.development.publicBuildingSite('residential');
 assert(site);assert(city.development.acquirePublicSite(site));
 const project=city.development.beginProject('treasury',site.lot.id,'residential',{width:Math.min(4,site.width),depth:Math.min(4,site.depth)});
 assert(project);assert.equal(project.floors,4);
 for(const building of before){const current=city.building(building.id);assert.deepEqual({id:current.id,x:current.entity.x,y:current.entity.y,floors:current.floors},building);}
 assert(city.politics.parties.every(party=>party.urbanPlan?.style));
 assert.equal(totalMoney(city),money);
});

test('compact parcels preserve opposing balcony clearance and validated entrance routes',()=>{
 const {city,dev}=fixture('compact'),first=dev.createPlot(20,20,4,4),second=dev.createPlot(20,27,4,4),housingCity={units:new Map(),currency:{price:n=>n},buildingTypes:{residential:{rent:1,price:100}},minute:0};
 const housing=new CityHousing(housingCity),buildings=[first,second].map((plot,index)=>({id:index+1,type:'residential',architecture:'modern',rotation:0,width:4,depth:4,floors:4,entity:{x:plot.x,y:plot.y},units:[],constructionKind:'building'}));
 for(const building of buildings)for(let floor=0;floor<4;floor++)housing.addFloor(building,floor,'treasury');
 const maximumDepth=Math.max(...buildings.flatMap(building=>buildingLeisureSpaces(building).filter(space=>space.kind==='balcony').map(space=>space.depth)));
 assert(3-maximumDepth*2>=1,'opposing balconies must retain a full cell of clearance');
 for(const plot of [first,second])assert.equal(chooseBuildingSite(city,plot.x,plot.y,4,4,{plotId:plot.id,type:'building',rotation:0}).error,undefined);
});
