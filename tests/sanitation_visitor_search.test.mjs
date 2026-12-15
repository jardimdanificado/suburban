import test from 'node:test';
import assert from 'node:assert/strict';
import {CitySanitation} from '../js/city_sanitation.js';
import {CityHousing} from '../js/city_housing.js';
import {CitySociety} from '../js/city_society.js';
import {CityRelationships} from '../js/city_relationships.js';

function fixture(){
 const host={id:1,homeId:'host-home',entity:{destroyed:false}},guest={id:2,homeId:null,accountId:'citizen:2',entity:{x:0,y:0,destroyed:false},needs:{toilet:50,hygiene:50},path:[]};
 const site={id:1,type:'residential',active:true,door:{x:1,y:1}},unit={id:'bath',roomType:'bathroom',ownerId:'citizen:1'};
 const city={minute:600,citizens:[host,guest],accounts:new Map(),units:new Map([[unit.id,unit]]),building:id=>id===1?site:null,findPath:()=>[],payerFor:c=>c.accountId};
 city.housing=new CityHousing(city);city.housing.homes.set('host-home',{id:'host-home'});
 city.society=new CitySociety(city);city.relationships=new CityRelationships(city);
 city.sanitation=new CitySanitation(city);city.sanitation.addFacility(site,{unitId:unit.id,homeId:'host-home',access:'home'});
 const relation={id:'1:2',a:1,b:2,views:{1:{affection:0,trust:0,resentment:0},2:{affection:90,trust:90,resentment:0}}};
 city.society.relations.set(relation.id,relation);city.society.contactIndex.set(1,new Set([relation.id]));city.society.contactIndex.set(2,new Set([relation.id]));
 return{city,host,guest,relation};
}

test('facility searches use the host view and refresh access after a relationship changes in the same minute',()=>{
 const {city,guest,relation}=fixture();
 assert.equal(city.sanitation.choose(guest),false); // Guest likes host; host does not reciprocate.
 Object.assign(relation.views[1],{affection:65,trust:50,resentment:29});
 assert.equal(city.sanitation.choose(guest,'hygiene'),true);assert.equal(guest.hygieneTargetId,'toilet:bath');
 relation.views[1].resentment=30;
 assert.equal(city.sanitation.choose(guest),false);
 relation.views[1].resentment=0;city.society.forgetRelation(relation);
 assert.equal(city.sanitation.choose(guest),false);
});

test('a friend moving out removes visitor access, while an empty owned bathroom remains usable',()=>{
 const {city,host,guest,relation}=fixture();Object.assign(relation.views[1],{affection:80,trust:80});
 assert.equal(city.sanitation.choose(guest),true);
 host.homeId=null;city.housing.invalidateResidents();assert.equal(city.sanitation.choose(guest),false);
 city.units.get('bath').ownerId=guest.accountId;assert.equal(city.sanitation.choose(guest),true);
});

test('shared bathrooms reuse membership but immediately see host opinions, moves and reassignment',()=>{
 const {city,host,guest,relation}=fixture(),bath=city.sanitation.facilities.get('toilet:bath');
 const ids=Array.from({length:160},(_,i)=>`home:${i}`);
 for(const id of ids)city.housing.homes.set(id,{id});
 city.sanitation.updateFacilityHomeIds(bath,ids);
 const allowed=()=>city.sanitation.allowed(guest,bath);
 assert.equal(allowed(),false);
 Object.assign(relation.views[host.id],{affection:70,trust:55});
 assert.equal(allowed(),true,'primary home is separate from the shared list');
 host.homeId=ids.at(-1);city.housing.invalidateResidents();
 assert.equal(allowed(),true);assert.equal(city.sanitation.choose(guest),true);
 relation.views[host.id].resentment=30;assert.equal(allowed(),false);
 relation.views[host.id].resentment=0;assert.equal(allowed(),true);
 city.sanitation.updateFacilityHomeIds(bath,ids.slice(0,-1));assert.equal(allowed(),false);
 city.units.get('bath').ownerId=guest.accountId;assert.equal(allowed(),true);
 host.homeId=ids[0];city.housing.invalidateResidents();city.society.forgetRelation(relation);
 assert.equal(allowed(),false,'ownership does not override occupants');
});

test('fast-forward reuses shared bathroom membership until a move, replacement or retirement',()=>{
 const {city,host,guest,relation}=fixture(),bath=city.sanitation.facilities.get('toilet:bath');
 city.fastForward=true;
 city.sanitation.updateFacilityHomeIds(bath,Array.from({length:160},(_,i)=>`unit:${i}`));
 Object.assign(relation.views[host.id],{affection:70,trust:55});
 const allowed=()=>city.sanitation.allowed(guest,bath);
 const first=city.housing.indexResidents();assert.equal(allowed(),true);
 city.minute++;assert.equal(city.housing.indexResidents(),first);
 relation.views[host.id].resentment=30;assert.equal(allowed(),false);
 relation.views[host.id].resentment=0;host.homeId=null;city.minute++;assert.equal(allowed(),false);
 host.homeId='host-home';city.minute++;assert.equal(allowed(),true);
 host.entity.destroyed=true;city.minute++;assert.equal(allowed(),false);
 host.entity.destroyed=false;city.minute++;assert.equal(allowed(),true);
 city.citizens[0]={...host,id:3};city.minute++;assert.equal(allowed(),false);
});

test('an unreachable building is routed once per search even with many bathrooms',()=>{
 const {city,guest}=fixture(),site=city.building(1);
 for(let i=0;i<12;i++){
  const id=`public-bath:${i}`;city.units.set(id,{id,roomType:'bathroom'});
  city.sanitation.addFacility(site,{unitId:id,access:'public',price:0});
 }
 let calls=0;city.findPath=()=>{calls++;return null;};
 assert.equal(city.sanitation.choose(guest),false);
 assert.equal(calls,1);
 // A new decision must retry: a boat, passarela or terrain edit can open access.
 city.findPath=()=>{calls++;return [];};
 assert.equal(city.sanitation.choose(guest),true);
 assert.equal(calls,2);
});

test('skipping duplicate failed doors still selects the next accessible facility by score',()=>{
 const {city,guest}=fixture(),near=city.building(1),far={id:2,type:'public_toilet',active:true,door:{x:10,y:10}};
 city.building=id=>id===1?near:id===2?far:null;
 for(const [site,id] of [[near,'near:1'],[near,'near:2'],[far,'far']]){
  city.units.set(id,{id,roomType:'bathroom'});city.sanitation.addFacility(site,{unitId:id,access:'public'});
 }
 const visited=[],path=[{x:4,y:4}];
 city.findPath=(start,goal)=>{visited.push(goal);return goal===near.door?null:path;};
 assert.equal(city.sanitation.choose(guest,'hygiene'),true);
 assert.deepEqual(visited,[near.door,far.door]);
 assert.equal(guest.hygieneTargetId,'toilet:far');assert.equal(guest.path,path);
});
