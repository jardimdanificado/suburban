import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,totalMoney} from './helpers/city.mjs';
import {officeFloors} from '../js/city_offices.js';
import {municipalOfficeVacancies} from '../js/city_mayor_campaign.js';
import {renderMayorCampaign} from '../js/city_mayor_ui.js';
import {businessStartupCapital} from '../js/city_business_startup.js';
import {formatMoney} from '../js/city_ui_format.js';
import {advanceCitizenInterior} from '../js/city_interiors.js';

function fixture({population=24}={}){
 const city=setup({starter:true,population});
 assert(city.mayorAction('start'),city.lastError);
 assert(city.mayorAction('confirmReview',{kind:'government'}),city.lastError);
 let tower;
 for(const site of city.economy.locateBuilding('office_tower')){
  tower=city.addBuilding('office_tower',site.x,site.y,{...site,width:4,depth:4,floors:3,free:true});if(tower)break;
 }
 assert(tower,city.lastError);city.economy.activateMunicipalBusiness(tower,0);
 const vacancy=municipalOfficeVacancies(city)[0];assert(vacancy);
 return {city,vacancy};
}

test('the mayor can install schools and retailers in existing municipal floors',async t=>{
 for(const type of ['school','market','greengrocer','restaurant','cycle_shop'])await t.test(type,()=>{
  const {city,vacancy}=fixture(),money=totalMoney(city),treasury=city.treasury,projects=city.development.projects.length;
  const building=city.mayorAction('office',{type,towerId:vacancy.tower.id,floor:vacancy.floor});assert(building,city.lastError);
  assert.equal(building.type,type);assert.equal(building.municipal,true);assert.equal(building.officeTenantOf,vacancy.tower.id);
  assert(building.units.every(unit=>unit.z===vacancy.floor));
  assert.equal(officeFloors(city,vacancy.tower)[vacancy.floor].tenantId,building.accountId);
  assert.equal(city.treasury,treasury-Math.max(businessStartupCapital(city,type),city.currency.price(100000)));
  assert.equal(totalMoney(city),money);assert.equal(city.development.projects.length,projects);
  if(type==='school')assert(city.education.nominalCapacity(building)>0);
 });
});

test('teachers and pupils reach a leased upper-floor classroom before teaching or learning',()=>{
 const {city,vacancy}=fixture({population:64}),tower=vacancy.tower;
 const school=city.mayorAction('office',{type:'school',towerId:tower.id,floor:2});assert(school,city.lastError);
 assert(school.units.every(unit=>unit.z===2));assert(city.education.nominalCapacity(school)>0);
 const parent=city.citizens.find(c=>city.society.isAdult(c));
 const child=city.addCitizen(parent.entity.x,parent.entity.y,city.citizens.length,{age:13,parentIds:[parent.id],grant:false});
 function comfortable(c){
  for(const need of Object.keys(c.needs))c.needs[need]=100;
  c.dirtSources={};c.pocket.water=6;c.pocket.food=Array.from({length:4},()=>({inputs:{},quality:1}));
  c.task=null;c.path=[];c.conversation=null;if(c.sleep)c.sleep.active=false;
 }
 function moveOne(c){
  if(c.indoorLocation)advanceCitizenInterior(city,c,1);
  else if(c.path.length){const next=c.path.shift();c.entity.x=next.x;c.entity.y=next.y;}
 }
 comfortable(child);city.education.hourly();
 const teacher=city.society.citizen(school.workers[0]);assert(teacher);comfortable(teacher);
 assert.equal(child.education.schoolId,school.id);assert.equal(city.education.route(child),false);
 city.chooseTask(teacher);assert.equal(teacher.task,'work');
 let teacherStairs=false;
 for(let i=0;i<400&&!city.education.teachers(school).includes(teacher);i++){
  city.minute++;city.performTask(teacher);
  teacherStairs ||= !!teacher.indoorLocation?.path.some(point=>point.z>0);
  assert.equal(child.education.attendanceMinutes,0);moveOne(teacher);
 }
 city.performTask(teacher);assert(city.education.teachers(school).includes(teacher));assert(teacherStairs);
 assert.equal(city.units.get(teacher.indoorLocation.unitId).z,2);
 city.chooseTask(child);assert.equal(child.task,'school');
 const skill=child.education.vocationalSkill,before=child.skills[skill];
 city.performTask(child);assert.equal(child.education.attendanceMinutes,0);assert.equal(child.skills[skill],before);
 let pupilStairs=false;
 for(let i=0;i<400&&!child.education.attendanceMinutes;i++){
  city.minute++;city.performTask(teacher);city.performTask(child);
  pupilStairs ||= !!child.indoorLocation?.path.some(point=>point.z>0);
  moveOne(child);
 }
 assert(pupilStairs);assert(child.education.attendanceMinutes>0,child.action);assert(child.skills[skill]>before);
 assert.equal(city.units.get(child.indoorLocation.unitId).z,2);assert.equal(child.indoorLocation.buildingId,school.id);
 assert.equal(city.education.status(school).present,1);
});

test('municipal office orders keep activity, vacancy and reserve checks',()=>{
 const {city,vacancy}=fixture(),treasury=city.treasury;
 assert(!city.mayorAction('office',{type:'farm',towerId:vacancy.tower.id,floor:vacancy.floor}));
 assert(!city.mayorAction('office',{type:'school',towerId:-1,floor:vacancy.floor}));
 assert.equal(city.treasury,treasury);
 const minimum=businessStartupCapital(city,'market'),available=city.fiscal.reserve()+minimum-1;
 assert(city.transfer('treasury','works-budget',city.treasury-available,'Test reserve boundary'));
 assert(!city.mayorAction('office',{type:'market',towerId:vacancy.tower.id,floor:vacancy.floor,budget:1}));
 assert.equal(officeFloors(city,vacancy.tower)[vacancy.floor].tenantId,null);
});

test('a school founder teaches in the leased classroom without drawing an employee wage',()=>{
 const {city,vacancy}=fixture({population:64}),founder=city.citizens.find(c=>city.politics.canOwnBusiness(c)&&!c.businessIds.length&&!city.childrenOf(c.id).length);
 assert(founder);
 assert(city.transfer('treasury',founder.accountId,city.currency.price(100000),'Test school founder capital'));
 const school=city.economy.rentOffice(vacancy.tower.id,2,'school',founder.id);assert(school,city.lastError);
 assert.equal(founder.jobId,school.id);assert(school.workers.includes(founder.id));
 const parent=city.citizens.find(c=>c!==founder&&city.society.isAdult(c));
 const child=city.addCitizen(parent.entity.x,parent.entity.y,city.citizens.length,{age:13,parentIds:[parent.id],grant:false});
 for(const c of [founder,child]){
  for(const need of Object.keys(c.needs))c.needs[need]=100;
  c.dirtSources={};c.pocket.water=6;c.pocket.food=Array.from({length:4},()=>({inputs:{},quality:1}));
  c.task=null;c.path=[];c.conversation=null;if(c.sleep)c.sleep.active=false;
 }
 function moveOne(c){
  if(c.indoorLocation)advanceCitizenInterior(city,c,1);
  else if(c.path.length){const next=c.path.shift();c.entity.x=next.x;c.entity.y=next.y;}
 }
 city.education.hourly();assert.equal(child.education.schoolId,school.id);
 const balance=founder.balance;city.chooseTask(founder);assert.equal(founder.task,'work');
 assert.equal(city.education.route(child),false);
 for(let i=0;i<400&&!city.education.teachers(school).includes(founder);i++){
  city.minute++;city.performTask(founder);moveOne(founder);
 }
 city.performTask(founder);assert(city.education.teachers(school).includes(founder));
 assert.equal(city.units.get(founder.indoorLocation.unitId).z,2);assert.equal(founder.balance,balance);
 city.chooseTask(child);assert.equal(child.task,'school');assert.equal(child.education.attendanceMinutes,0);
 const skill=child.education.vocationalSkill,before=child.skills[skill];
 for(let i=0;i<400&&!child.education.attendanceMinutes;i++){
  city.minute++;city.performTask(founder);city.performTask(child);moveOne(child);
 }
 assert(child.education.attendanceMinutes>0,child.action);assert(child.skills[skill]>before);
 assert.equal(city.units.get(child.indoorLocation.unitId).z,2);assert.equal(founder.balance,balance);
});

test('the municipal office selector includes schools and shops with the required capital',()=>{
 const {city}=fixture(),controls=new Map(),values=new Map();
 const page=new Proxy({kv(label,value){values.set(label,value);}}, {get:(target,key)=>target[key]||(()=>{})});
 const ui={city,mayorView:'build',mayorSection:'offices',mayorOfficeType:'market',matches:()=>true,selectControl(page,id,options){controls.set(id,options);},resetScroll(){}};
 renderMayorCampaign(ui,page);
 const types=controls.get('mayor-office-type').map(([type])=>type);
 for(const type of ['school','market','greengrocer','cycle_shop'])assert(types.includes(type));
 assert.equal(values.get('Capital de operação'),formatMoney(businessStartupCapital(city,'market')));
});
