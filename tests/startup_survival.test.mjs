import test from 'node:test';
import assert from 'node:assert/strict';
import {CitySimulation} from '../js/city_simulation.js';
import {World} from '../js/world.js';
import {setup,finishActivityRoute} from './helpers/city.mjs';

for(const age of [12,30])test(`a hungry ${age}-year-old finds and eats stocked town-hall food without a supply trip`,()=>{
 const city=setup({starter:true,population:24}),hall=city.townhall(),c=city.citizens.find(c=>!city.politics.officeHolder(c));
 city.economy.leaveJob(c);c.businessIds=[];c.initialAge=age;c.bornAt=city.minute;c._ageValue=null;city.minute++;
 c.task=null;c.path=[];c.indoorLocation=null;c.conversation=null;c.provisions=0;c.deliveryId=null;c.cleaningJobId=null;c.informalJobId=null;
 for(const need in c.needs)c.needs[need]=95;c.needs.food=0;
 c.pocket={food:[],water:6,retryAt:city.minute+60};
 c.entity.x=hall.door.x;c.entity.y=hall.door.y;
 assert(city.economy.mealOffer(hall,c));assert.equal(city.supplies.route(c),false,'normal meal routing must work when pocket pickup is unavailable');
 city.chooseTask(c);assert.equal(c.task,'food');assert.equal(c.targetId,hall.id);
 const food=hall.inventory.pao;finishActivityRoute(city,c);city.performTask(c);
 assert(c.needs.food>0);assert(hall.inventory.pao<food,'the meal consumes actual municipal inventory');
});

test('an unfunded generated city survives four days and constructs productive shared farm floors', {skip:!process.env.SLOW_TESTS},()=>{
 let id=0;
 const city=new CitySimulation({world:new World(1,1337,128),population:128,createEntity:data=>({id:++id,destroyed:false,...data})});
 city.initialize();assert(!city.buildings.some(b=>b.type==='farm_tower'));
 for(let minute=0;minute<4*1440;minute++)city.update(.25);
 assert.equal(city.life.deathCount,0,JSON.stringify(city.life.deaths.map(d=>({cause:d.cause,task:d.task,action:d.action}))));
 const project=city.development.projects.find(p=>p.type==='farm_tower'&&p.status==='completed');
 assert(project,'autonomous financing, extraction, freight and construction must complete a shared farm');
 const tower=city.building(city.development.plots.find(p=>p.id===project.plotId)?.buildingId);assert(tower?.active);assert.equal(tower.floors,3);
 assert.equal(project.labor,project.requiredLabor);assert.equal(project.inventory.pedra,0);assert(city.economy.consumed.pedra>=project.stone);
 const farms=city.economy.businesses.filter(b=>b.type==='farm'&&b.officeTenantOf===tower.id);
 assert(farms.length>=2);assert(new Set(farms.map(b=>b.officeFloor)).size>=2);assert(new Set(farms.map(b=>b.accountId)).size===farms.length);
 assert(farms.some(b=>city.economy.produced[b.crop]>0),'tenants must harvest their own crops through normal work');
});
