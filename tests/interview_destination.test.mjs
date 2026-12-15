import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,finishActivityRoute} from './helpers/city.mjs';
import {apply,routeToInterview} from '../js/city_employment.js';

test('an accelerated journey keeps its departure as the door gets closer, but respects rescheduling',()=>{
 const b={id:2,active:true,entity:{},door:{x:20,y:0}};
 const city={minute:555,fastForward:true,building:()=>b,findPath:()=>[b.door]};
 const pendingInterview={status:'análise',agencyBuildingId:2,interviewAt:600};
 const c={career:{pendingInterview},entity:{x:0,y:0},path:[]};
 assert(routeToInterview(city,c));const original=c.path;
 city.minute+=10;c.entity.x=14;
 assert(routeToInterview(city,c));assert.equal(c.path,original);
 city.fastForward=false;
 assert(routeToInterview(city,c));assert.equal(c.path,original);
 pendingInterview.interviewAt+=60;
 assert.equal(routeToInterview(city,c),false);assert.equal(c.task,null);assert.deepEqual(c.path,[]);
});

for(const channel of ['employer','agency'])test(`interview actions identify the ${channel} destination while walking and attending`,()=>{
 const city=setup({starter:true,population:24}),employer=city.buildings.find(b=>b.type==='builder');
 city.minute=600;
 city.politics.ensureSecretaries();
 const office=city.politics.secretaries.find(row=>row.officeId==='labor'),secretary=city.society.citizen(office.citizenId),agency=city.building(office.buildingId);
 secretary.task='work';secretary.indoorLocation={buildingId:agency.id,unitId:agency.units[0].id,path:[],exiting:false};
 const c=city.citizens.find(c=>city.society.isAdult(c)&&!city.politics.officeHolder(c)&&!c.businessIds.length);
 city.economy.leaveJob(c);
 Object.assign(c,{career:{jobs:[],applications:[],worked:{},motivation:50},task:null,path:[],indoorLocation:null,conversation:null,deliveryId:null,cleaningJobId:null,informalJobId:null,mobilityTrip:null,ridingVehicleId:null,workMeal:null});
 for(const key in c.needs)c.needs[key]=95;
 c.entity.x=1.5;c.entity.y=1.5;
 employer.hiringPolicy={minSkill:0,minExperienceMinutes:0,minRating:0,allowTraining:true,interviewLocation:channel};
 const application=apply(city,c,employer),destination=channel==='employer'?employer:agency;
 assert.equal(application.recruitmentChannel,channel);
 assert.equal(application.agencyBuildingId,destination.id);
 city.minute=application.interviewAt-45;
 assert(routeToInterview(city,c));
 assert.equal(c.targetId,destination.id);
 assert.deepEqual(c.path.at(-1),destination.door);
 city.accumulator=0;city._movingCitizens=[c];
 city.update(.01);
 assert.equal(c.action,channel==='employer'?'Indo à entrevista no empregador':'Indo à Secretaria do Trabalho');
 finishActivityRoute(city,c);
 city.performTask(c);
 assert.equal(c.action,channel==='employer'?'Entrevista presencial no empregador':'Na entrevista da Secretaria do Trabalho');
});
