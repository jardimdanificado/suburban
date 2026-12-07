import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './helpers/city.mjs';
import {SANITATION_RULES} from '../js/city_sanitation.js';
import {citizenAnimation} from '../js/city_citizen_models.js';
import {syncCitizenInterior,advanceCitizenInterior} from '../js/city_interiors.js';
import {queueService} from '../js/city_service_queue.js';
import {CityStateGraph,bindCityState} from '../js/city_state.js';
import {CitySimulation} from '../js/city_simulation.js';
import {World} from '../js/world.js';

function fixture({persistentWorld=false}={}){
 let city;
 if(persistentWorld){
  let nextId=1;
  city=new CitySimulation({world:new World(1,1337,128),population:24,startFoundingWorks:false,createEntity:data=>({id:nextId++,destroyed:false,...data})});
  city.initialize();
 }else city=setup({starter:true,population:24});
 const c=city.citizens.find(c=>city.society.isAdult(c)&&!city.politics.officeHolder(c));
 city.economy.leaveJob(c);c.businessIds=[];c.startupProjectId=null;c.homeUnitId=null;c.homeId=null;c.indoorLocation=null;c.path=[];c.task=null;c.targetId=null;c.deliveryId=null;c.conversation=null;c.workMeal=null;
 city.furniture.release(c);
 for(const key of Object.keys(c.needs))c.needs[key]=95;
 c.needs.toilet=2;c.needs.hygiene=90;c.mood=0;
 return {city,c};
}
const streetAmount=city=>[...city.sanitation.streetFeces.values()].reduce((sum,pile)=>sum+pile.amount,0);

test('emergency relief holds the seated pose before applying one hygiene cost and leaving feces',()=>{
 const {city,c}=fixture(),start=city.minute,point={x:c.entity.x,y:c.entity.y};
 c.path=[{x:point.x+1,y:point.y}];
 city.sanitation.emergencyRelief(c);
 assert.equal(SANITATION_RULES.emergencyReliefMinutes,5);
 assert.equal(c.task,'emergency-relief');assert.equal(c.seated,true);assert.equal(c.path.length,0);
 assert.equal(streetAmount(city),0);assert.equal(c.needs.toilet,2);assert.equal(c.needs.hygiene,90);assert.equal(c.mood,0);
 // A render packet can retain movement from the preceding simulation update.
 c._renderPathActive=true;
 assert.equal(citizenAnimation(c,true),'sentado_no_banco');
 delete c._renderPathActive;
 city.minute=start+4;
 city.chooseTask(c);city.performTask(c);city.furniture.syncCitizen(c);syncCitizenInterior(city,c);
 assert.equal(c.task,'emergency-relief');assert.equal(c.seated,true);
 assert.deepEqual({x:c.entity.x,y:c.entity.y},point);assert.equal(streetAmount(city),0);
 city.minute=start+5;city.performTask(c);
 assert.equal(c.emergencyRelief,null);assert.equal(c.task,null);assert.equal(c.seated,false);
 assert.equal(c.needs.toilet,67);assert.equal(c.needs.hygiene,78);assert.equal(c.mood,-8);
 assert.equal(streetAmount(city),1);assert.equal(city.sanitation.outdoorIncidents,1);
 assert.equal(city.sanitation.advanceEmergencyRelief(c),false);
 assert.equal(streetAmount(city),1);assert.equal(c.needs.toilet,67);assert.equal(c.mood,-8);
});

for(const [speed,fastForward,fastForward2] of [[1,false,false],[16,true,false],[32,true,true]]){
 test(`emergency relief stays still and ends on time at ${speed}x`,()=>{
  const {city,c}=fixture(),point={x:c.entity.x,y:c.entity.y};
  city.fastForward=fastForward;city.fastForward2=fastForward2;
  city.sanitation.emergencyRelief(c);
  for(let elapsed=1;elapsed<5;elapsed++){
   city.update(.25);
   assert.equal(c.task,'emergency-relief',`minute ${elapsed}`);assert.equal(c.seated,true);
   assert.equal(citizenAnimation(c,false),'sentado_no_banco');
   assert.deepEqual({x:c.entity.x,y:c.entity.y},point);assert.equal(c.path.length,0);
   assert.equal(streetAmount(city),0);assert(c.needs.toilet<10);
  }
  city.update(.25);
  assert.equal(c.emergencyRelief,null);assert.notEqual(c.task,'emergency-relief');assert.equal(c.seated,false);
  assert.equal(streetAmount(city),1);assert(c.needs.toilet>60);
  city.chooseTask(c);assert.notEqual(c.task,'emergency-relief');
 });
}

test('an emergency in an indoor bathroom queue finishes at the waiting position',()=>{
 const {city,c}=fixture(),site=city.buildings.find(b=>b.type==='townhall');
 const facility=[...city.sanitation.facilities.values()].find(f=>f.buildingId===site.id);
 c.entity.x=site.door.x;c.entity.y=site.door.y;c.task='toilet';c.targetId=site.id;c.toiletTargetId=facility.id;
 queueService(city,c,site,'toilet',facility.id,false);
 assert(c.indoorLocation);
 advanceCitizenInterior(city,c,100);
 city.minute+=90;c.path=[];
 queueService(city,c,site,'toilet',facility.id,false);
 const location=c.indoorLocation,point={...location.position};
 assert.equal(c.task,'emergency-relief');assert.equal(c.serviceQueue,null);
 assert(!site.serviceQueue.some(ticket=>ticket.citizenId===c.id));assert.equal(site.feces?.size||0,0);
 syncCitizenInterior(city,c);city.furniture.syncCitizen(c);advanceCitizenInterior(city,c,100);
 assert.equal(c.indoorLocation,location);assert.deepEqual(location.position,point);
 assert.equal(location.path.length,0);assert.equal(c.seated,true);
 city.minute+=5;city.performTask(c);
 assert.equal(c.emergencyRelief,null);assert.equal(c.seated,false);assert.equal(streetAmount(city),0);
 assert.equal(city.sanitation.outdoorIncidents||0,0);
 assert.equal([...site.feces.values()].reduce((sum,pile)=>sum+pile.amount,0),1);
});

test('a saved emergency keeps its remaining time and its pose through state packets',()=>{
 const {city,c}=fixture({persistentWorld:true}),startedAt=city.minute;
 city.sanitation.emergencyRelief(c);
 city.minute+=2;city.performTask(c);
 const source=new CityStateGraph(),mirror=new CityStateGraph();
 const restored=mirror.apply(structuredClone(source.encode({city}))).city;
 bindCityState(restored);
 const copy=restored.society.citizen(c.id);
 assert.equal(copy.emergencyRelief.startedAt,startedAt);
 assert.equal(copy.emergencyRelief.endsAt,startedAt+5);
 assert.equal(citizenAnimation(copy,false),'sentado_no_banco');assert.equal(streetAmount(restored),0);
 restored.minute=startedAt+4;restored.performTask(copy);
 assert.equal(copy.task,'emergency-relief');assert.equal(streetAmount(restored),0);
 restored.minute=startedAt+5;restored.performTask(copy);
 assert.equal(copy.emergencyRelief,null);assert.equal(copy.seated,false);assert.equal(streetAmount(restored),1);
 const savedAgain=new CityStateGraph().apply(structuredClone(new CityStateGraph().encode({city:restored}))).city;
 bindCityState(savedAgain);
 const finished=savedAgain.society.citizen(c.id);
 assert.equal(savedAgain.sanitation.advanceEmergencyRelief(finished),false);assert.equal(streetAmount(savedAgain),1);
});
