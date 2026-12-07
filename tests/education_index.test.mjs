import test from 'node:test';
import assert from 'node:assert/strict';
import {CityEducation} from '../js/city_education.js';

function fixture({pupils=13,adults=256}={}){
  const city={minute:600,day:0,hour:10,citizens:[],buildings:[],units:new Map(),currency:{price:n=>n},urgentNeed:()=>false,findPath:()=>[{x:0,y:0}],
    society:{age:c=>c.age,isAdult:c=>c.age>=18},economy:{practice(c,skill,n){c.skills[skill]=(c.skills[skill]||0)+n;}}};
  const people=new Map();city.society.citizen=id=>people.get(id);city.building=id=>city.buildings.find(b=>b.id===id);
  const add=(age,id)=>{const c={id,age,entity:{x:0,y:0,destroyed:false},path:[],skills:{teaching:50},task:null};city.citizens.push(c);people.set(c.id,c);return c;};
  for(let id=1;id<=2;id++){
    const b={id,type:'school',active:true,entity:{destroyed:false,properties:{name:`School ${id}`}},jobs:1,wage:8,balance:10000,workers:[],units:[]};city.buildings.push(b);
    for(let i=0;i<4;i++){const u={id:`${id}:${i}`,buildingId:id,z:0,x:i,y:0,roomType:'workspace',activityReservedIds:[]};b.units.push(u);city.units.set(u.id,u);}
    const teacher=add(30,10000+id);teacher.jobId=id;teacher.task='work';teacher.schoolPaidAt=city.minute;teacher.schoolPaidSchoolId=id;b.workers.push(teacher.id);
    teacher.indoorLocation={buildingId:id,unitId:b.units[0].id,path:[],exiting:false};
  }
  const students=[];
  for(let id=1;id<=pupils;id++){const c=add(12,id);c.education={schoolId:1,roomId:null,day:0,dailyMinutes:0,attendanceMinutes:0,learned:{}};students.push(c);}
  for(let id=0;id<adults;id++)add(30,20000+id);
  city.education=new CityEducation(city);
  return {city,students,school:city.buildings[0],otherSchool:city.buildings[1]};
}
function seated(c,b,u){
  c.task='school';c.targetId=b.id;c.path=[];c.education.roomId=u.id;c.entity.x=u.x;c.entity.y=u.y;
  c.indoorLocation={buildingId:b.id,unitId:u.id,targetUnitId:u.id,position:{x:u.x,y:u.y,z:u.z*3},path:[],exiting:false,layoutRevision:0};
}

test('school dispatch indexes the city once and preserves reservations, room balancing and teacher capacity',()=>{
  const {city,students,school}=fixture();let visits=0;
  city.citizens[Symbol.iterator]=function*(){for(let i=0;i<this.length;i++){visits++;yield this[i];}};
  for(const c of students.slice(0,12))assert(city.education.route(c));
  assert.equal(visits,city.citizens.length,'Later pupils must only inspect their school cohort');
  assert.equal(city.education.route(students[12]),false);
  assert.deepEqual(students.slice(0,4).map(c=>c.education.roomId),school.units.map(u=>u.id));
  assert(school.units.every(u=>city.education.roomOccupancy(school,u,null)===3));
  assert(students[0].path.length,'A pupil en route must already reserve a place');
  students[0].task='food';assert(city.education.route(students[12]),'Interruption releases capacity within the minute');
  students[1].entity.destroyed=true;
  assert.equal(city.education.roomOccupancy(school,city.units.get(students[1].education.roomId),null),2);
  assert.equal(visits,city.citizens.length);
});

test('school changes and a replaced population invalidate transient membership without retaining old reservations',()=>{
  const {city,students,school,otherSchool}=fixture({pupils:2});
  assert(city.education.route(students[0]));const previous=city.units.get(students[0].education.roomId);
  students[0].education.schoolId=otherSchool.id;
  assert(city.education.route(students[0]));
  assert.equal(city.education.roomOccupancy(school,previous,null),0);
  assert.equal(city.education.roomOccupancy(otherSchool,city.units.get(students[0].education.roomId),null),1);
  city.citizens=city.citizens.filter(c=>c!==students[0]);
  assert.equal(city.education.roomOccupancy(otherSchool,city.units.get(students[0].education.roomId),null),0);
  // Applying a checkpoint may reuse the array and minute while replacing a
  // pupil's enrollment. bindCityState explicitly invalidates this derived data.
  students[1].task='school';students[1].education.schoolId=otherSchool.id;students[1].education.roomId=otherSchool.units[0].id;
  city.education.invalidate();
  assert.equal(city.education.roomOccupancy(otherSchool,otherSchool.units[0],null),1);
  city.minute++;students[1].age=18;
  assert.equal(city.education.route(students[1]),false);
  school.entity.destroyed=true;assert.equal(city.education.route(students[1]),false);
});

test('attendance ranks by ID, updates arrivals and interruptions within a minute and counts each minute once',()=>{
  const {city,students,school}=fixture();
  for(const [i,c]of students.entries())seated(c,school,school.units[Math.floor(i/4)]);
  city.citizens.reverse();
  city.education.perform(students[12]);assert.equal(students[12].education.attendanceMinutes,0);
  students[0].education.dailyMinutes=239;
  city.education.perform(students[0]);assert.equal(students[0].task,null);assert.equal(students[0].education.completedDays,1);
  city.education.perform(students[12]);assert.equal(students[12].education.attendanceMinutes,1,'Completion must release the current rank');
  city.education.perform(students[12]);assert.equal(students[12].education.attendanceMinutes,1);
  students[1].indoorLocation.path=[{x:0,y:0,z:0}];
  city.minute++;city.society.citizen(school.workers[0]).schoolPaidAt=city.minute;
  city.education.perform(students[1]);assert.equal(students[1].education.attendanceMinutes,0,'A moving pupil has not arrived at the chair');
  const teacher=city.society.citizen(school.workers[0]);teacher.task='leisure';
  city.education.perform(students[2]);assert.equal(students[2].education.attendanceMinutes,0,'An absent teacher cannot teach');
  teacher.task='work';teacher.schoolPaidAt=null;city.education.perform(students[2]);assert.equal(students[2].education.attendanceMinutes,0);
  teacher.schoolPaidAt=city.minute;city.education.perform(students[2]);assert.equal(students[2].education.attendanceMinutes,1);
});

test('same-minute exits, destruction and changes of classroom refresh attendance ranks',()=>{
  const {city,students,school}=fixture({pupils:14});
  for(const [i,c]of students.entries())seated(c,school,school.units[Math.floor(i/4)]);
  city.education.perform(students[13]);assert.equal(students[13].education.attendanceMinutes,0);
  students[0].indoorLocation.exiting=true;students[1].entity.destroyed=true;
  city.education.perform(students[13]);assert.equal(students[13].education.attendanceMinutes,1);
  students[2].indoorLocation.unitId=school.units[1].id;school.units[1].z=1;
  city.education.perform(students[12]);assert.equal(students[12].education.attendanceMinutes,1);
});
