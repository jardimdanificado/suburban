import test from 'node:test';
import assert from 'node:assert/strict';
import {CityHousing} from '../js/city_housing.js';

function countedHomes(map){
 let visits=0;const entries=Map.prototype.entries;
 Object.defineProperty(map,Symbol.iterator,{configurable:true,value:function*(){for(const entry of entries.call(this)){visits++;yield entry;}}});
 Object.defineProperty(map,'values',{configurable:true,value:function*(){for(const [,home] of entries.call(this)){visits++;yield home;}}});
 return ()=>visits;
}

function fixture(){
 const buildings=[],buildingById=new Map(),facilities=new Map(),city={minute:60,buildings,units:new Map(),building:id=>buildingById.get(id)||null,currency:{price:n=>n}};
 city.sanitation={facilities,removeFacility:id=>facilities.delete(id),updateFacilityHomeIds:(facility,homeIds)=>{facility.homeIds=homeIds;}};
 const housing=new CityHousing(city);
 function addBuilding(id,type='super_popular_housing',bathrooms=[]){
  const building={id,type,width:4,depth:4,layoutRevision:0,units:[],sharedBathroomUnitId:null};
  for(const [index,z] of bathrooms.entries()){
   const unit={id:`${id}:bath:${index}`,buildingId:id,x:index,y:0,z,roomType:'bathroom',rent:120,arrears:0,missedDays:0};
   building.units.push(unit);city.units.set(unit.id,unit);
   if(index===0&&type==='super_popular_housing')building.sharedBathroomUnitId=unit.id;
   facilities.set(`toilet:${unit.id}`,{id:`toilet:${unit.id}`,buildingId:id,unitId:unit.id,homeIds:['stale']});
  }
  for(let index=0;index<2;index++){
   const unit={id:`${id}:room:${index}`,buildingId:id,x:index+1,y:1,z:0,roomType:'bedroom',rent:120,arrears:0,missedDays:0};
   building.units.push(unit);city.units.set(unit.id,unit);
  }
  buildings.push(building);buildingById.set(id,building);return building;
 }
 const first=addBuilding(1,'super_popular_housing',[0,1]);
 const second=addBuilding(2,'super_popular_housing',[1,0]);
 const ordinary=addBuilding(3,'residential',[0]);
 const [a0,aExtra]=first.units,[bHigh,bLow]=second.units;
 // Keep the valid shared-bathroom reference for the first building; recover
 // the lowest-floor bathroom in the second, whose reference is stale.
 second.sharedBathroomUnitId='missing:bathroom';
 const homes=[
  {id:'home:1:0',buildingId:1,unitIds:['1:room:0'],bathroomUnitId:'old:1'},
  {id:'home:2:0',buildingId:2,unitIds:['2:room:0'],bathroomUnitId:'old:2'},
  {id:'home:1:1',buildingId:1,unitIds:['1:room:1'],bathroomUnitId:'old:3'},
  {id:'home:2:1',buildingId:2,unitIds:['2:room:1'],bathroomUnitId:'old:4'},
  {id:'home:3:0',buildingId:3,unitIds:['3:room:0'],bathroomUnitId:'unchanged'},
  {id:'home:removed',buildingId:404,unitIds:['removed:room'],bathroomUnitId:'unchanged'},
 ];
 for(const home of homes)housing.homes.set(home.id,home);
 aExtra.rent=333;aExtra.arrears=17;aExtra.missedDays=2;
 bHigh.rent=444;bHigh.arrears=19;bHigh.missedDays=3;
 return {city,housing,first,second,ordinary,homes,facilities,a0,aExtra,bHigh,bLow,countVisits:countedHomes(housing.homes)};
}

test('reconciliation repairs each social building from one bounded home traversal',()=>{
 const {housing,first,second,homes,facilities,a0,aExtra,bHigh,bLow,countVisits}=fixture();
 const expectedTraversalLimit=housing.homes.size;
 housing.reconcile();
 assert(countVisits()<=expectedTraversalLimit,`visited ${countVisits()} homes; limit is ${expectedTraversalLimit}`);
 assert.equal(housing.homes.has('home:removed'),false);
 assert.equal(housing.homes.get('home:1:0').bathroomUnitId,a0.id);
 assert.equal(housing.homes.get('home:1:1').bathroomUnitId,a0.id);
 assert.equal(housing.homes.get('home:2:0').bathroomUnitId,bLow.id);
 assert.equal(housing.homes.get('home:2:1').bathroomUnitId,bLow.id);
 assert.equal(housing.homes.get('home:3:0').bathroomUnitId,'unchanged');
 assert.equal(aExtra.roomType,'bedroom');
 assert.equal(bHigh.roomType,'bedroom');
 assert.equal(aExtra.rent,333);assert.equal(aExtra.arrears,17);assert.equal(aExtra.missedDays,2);
 assert.equal(bHigh.rent,444);assert.equal(bHigh.arrears,19);assert.equal(bHigh.missedDays,3);
 assert.deepEqual(facilities.get(`toilet:${a0.id}`).homeIds,['home:1:0','home:1:1']);
 assert.deepEqual(facilities.get(`toilet:${bLow.id}`).homeIds,['home:2:0','home:2:1']);
 assert.equal(facilities.has(`toilet:${aExtra.id}`),false);
 assert.equal(facilities.has(`toilet:${bHigh.id}`),false);
 assert.equal(first.layoutRevision,1);assert.equal(second.layoutRevision,1);
 assert.equal(housing.homes.get('home:1:0'),homes[0]);
 assert.equal(housing.homes.get('home:2:0'),homes[1]);
});
