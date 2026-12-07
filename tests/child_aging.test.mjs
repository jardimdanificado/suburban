import test from 'node:test';
import assert from 'node:assert/strict';
import {CitySociety,ensureAgeClock,SOCIAL_RULES} from '../js/city_society.js';
import {CityStateGraph,bindCityState} from '../js/city_state.js';
import {qualification} from '../js/city_employment.js';
import {setup,totalMoney} from './helpers/city.mjs';

const DAY=1440;
function clockFixture(age){
  const city={minute:480},c={initialAge:age,bornAt:480};
  c.ageClock={version:1,at:480,age,initialAge:age,bornAt:480};
  return {city,c,society:new CitySociety(city)};
}

test('children gain one year per day, then age at the existing adult rate',()=>{
  const {city,c,society}=clockFixture(0),start=city.minute;
  for(let day=0;day<18;day++){
    city.minute=start+day*DAY;
    assert.equal(society.age(c),day);
    assert.equal(society.isAdult(c),false);
    city.minute=start+(day+1)*DAY-1;
    assert.equal(society.age(c),day);
  }
  city.minute=start+18*DAY;
  assert.equal(society.age(c),18);assert(society.isAdult(c));
  assert.equal(c._nextBirthdayAt,start+30*DAY);
  city.minute=start+30*DAY-1;assert.equal(society.age(c),18);
  city.minute++;assert.equal(society.age(c),19);
});

test('older children catch up across adulthood without accelerating adult years',()=>{
  const {city,c,society}=clockFixture(14),start=city.minute;
  city.minute=start+4*DAY-1;assert.equal(society.age(c),17);
  city.minute=start+4*DAY;assert(society.isAdult(c));
  city.minute=start+(4+2*SOCIAL_RULES.daysPerYear)*DAY;
  assert.equal(society.age(c),20);
});

test('existing adult lifespan keeps twelve days per year',()=>{
  const {city,c,society}=clockFixture(35),start=city.minute;
  city.minute=start+DAY;assert.equal(society.age(c),35);
  city.minute=start+12*DAY;assert.equal(society.age(c),36);
  city.minute=start+72*DAY;assert.equal(society.age(c),41);
});

test('legacy saves preserve biological age and partial year before childhood acceleration',()=>{
  const city={minute:30*DAY},c={initialAge:5,bornAt:0,_ageValue:7,_nextBirthdayAt:36*DAY},society=new CitySociety(city);
  const clock=ensureAgeClock(city,c);
  assert.equal(clock.age,7.5);assert.equal(society.age(c),7);
  city.minute+=DAY/2;assert.equal(society.age(c),8);
  city.minute=clock.at+10.5*DAY;assert.equal(society.age(c),18);
  city.minute+=12*DAY;assert.equal(society.age(c),19);
  const oldAdult={initialAge:40,bornAt:0};city.minute=30*DAY;
  ensureAgeClock(city,oldAdult);assert.equal(society.age(oldAdult),42);
  city.minute=36*DAY;assert.equal(society.age(oldAdult),43);
});

test('age caches refresh after clock changes, birthday boundaries and rewinding time',()=>{
  const {city,c,society}=clockFixture(17),start=city.minute;
  assert.equal(society.age(c),17);
  city.minute+=DAY;assert(society.isAdult(c));
  city.minute=start;assert.equal(society.age(c),17);assert.equal(society.isAdult(c),false);
  c.initialAge=20;assert.equal(society.age(c),20);assert(society.isAdult(c));
  c.initialAge=5;assert.equal(society.isAdult(c),false);assert.equal(society.age(c),5);
});

test('state round trip retains accelerated calendar and future birthday',()=>{
  const city=setup({starter:true,population:24}),parent=city.citizens.find(c=>city.society.isAdult(c));
  const child=city.addCitizen(parent.entity.x,parent.entity.y,city.citizens.length,{age:10,parentIds:[parent.id],grant:false});
  city.minute=child.bornAt+3*DAY;
  assert.equal(city.society.age(child),13);
  const mirror=new CityStateGraph().apply(new CityStateGraph().encode({city})).city;
  bindCityState(mirror);
  const restored=mirror.society.citizen(child.id);
  assert.deepEqual(restored.ageClock,child.ageClock);
  assert.equal(mirror.society.age(restored),13);
  mirror.minute=child.bornAt+8*DAY;assert.equal(mirror.society.age(restored),18);
  mirror.minute+=12*DAY;assert.equal(mirror.society.age(restored),19);
});

test('adulthood releases dependency and child care, preserves money and enables real hiring',()=>{
  const city=setup(),parent=city.citizens.find(c=>city.society.isAdult(c));
  const child=city.addCitizen(parent.entity.x,parent.entity.y,city.citizens.length,{age:17,parentIds:[parent.id],grant:false});
  city.society.houseChild(child);child.task='care';child.targetId=child.homeId;child.path=[{x:64.5,y:64.5}];
  const cash=totalMoney(city),needs={...child.needs};
  city.minute=child.bornAt+DAY;city.society.daily();
  assert.equal(child.guardianId,null);assert.equal(child.task,null);assert.deepEqual(child.path,[]);
  assert.deepEqual(child.needs,needs);assert.equal(totalMoney(city),cash);
  child.skills.commerce=100;const market=city.buildings.find(b=>b.type==='market');market.jobs++;
  assert(qualification(city,child,market).eligible);
  assert.equal(city.payerFor(child),child.accountId);
  const adulthoodEvents=()=>city.getEvents({category:'family',citizenId:child.id,limit:100}).filter(e=>e.data.kind==='adulthood');
  assert.equal(adulthoodEvents().length,1);city.society.daily();assert.equal(adulthoodEvents().length,1);
});
