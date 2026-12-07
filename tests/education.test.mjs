import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,ensureBusiness,totalMoney} from './helpers/city.mjs';
import {advanceCitizenInterior,activityRoomReady} from '../js/city_interiors.js';
import {CityEducation,EDUCATION_RULES} from '../js/city_education.js';
import {CityStateGraph,bindCityState} from '../js/city_state.js';

function comfortable(c){
  for(const need of Object.keys(c.needs))c.needs[need]=100;
  c.dirtSources={};c.pocket.water=6;c.pocket.food=Array.from({length:4},()=>({inputs:{},quality:1}));
  c.task=null;c.path=[];c.conversation=null;if(c.sleep)c.sleep.active=false;
}
function fixture({age=13,hire=true}={}){
  const city=setup({starter:true,funded:true,population:64});
  const school=ensureBusiness(city,'school',{worker:false,budget:500000,buildingOptions:{width:4,depth:4,floors:2}});
  const parent=city.citizens.find(c=>city.society.isAdult(c));
  const child=city.addCitizen(parent.entity.x,parent.entity.y,city.citizens.length,{age,parentIds:[parent.id],grant:false});
  comfortable(child);
  if(hire)city.education.hourly();
  const teacher=city.society.citizen(school.workers[0]);
  if(teacher)comfortable(teacher);
  return {city,school,child,teacher};
}
// Traverse each actual outdoor waypoint and the validated indoor itinerary.
// Effects remain gated by performTask; merely scheduling a route teaches nothing.
function moveOne(city,c){
  if(c.indoorLocation)advanceCitizenInterior(city,c,1);
  else if(c.path.length){const next=c.path.shift();c.entity.x=next.x;c.entity.y=next.y;}
}
function teacherArrives(f){
  const {city,teacher}=f;assert(teacher);city.chooseTask(teacher);assert.equal(teacher.task,'work');
  for(let i=0;i<120&&!city.education.teachers(f.school).length;i++){
    city.minute++;city.performTask(teacher);moveOne(city,teacher);
  }
  city.performTask(teacher);assert(city.education.teachers(f.school).includes(teacher));
}
function pupilArrives(f){
  const {city,teacher,child}=f;city.chooseTask(child);assert.equal(child.task,'school');
  assert.equal(child.education.attendanceMinutes,0);
  for(let i=0;i<120&&!child.education.attendanceMinutes;i++){
    city.minute++;city.performTask(teacher);city.performTask(child);moveOne(city,child);
  }
  assert(child.education.attendanceMinutes>0,child.action);
}

test('public school hires a free adult, pays real wages and teaches only after physically reaching a desk',()=>{
  const f=fixture(),{city,school,child,teacher}=f,cash=totalMoney(city),wages=teacher.balance;
  assert(city.society.isAdult(teacher));assert.equal(teacher.jobId,school.id);
  assert(!city.politics.officeHolder(teacher));assert.equal(teacher.businessIds.length,0);
  assert.equal(child.education.schoolId,school.id);
  assert.equal(city.education.route(child),false);
  const before={...child.skills};teacherArrives(f);assert(teacher.balance>wages);pupilArrives(f);
  const room=city.units.get(child.indoorLocation.unitId),center={x:school.entity.x+room.x+.5,y:school.entity.y+room.y+.5};
  assert(child.indoorLocation.furnitureId,'School attendance should use a real chair');
  assert(Math.hypot(child.entity.x-center.x,child.entity.y-center.y)>.15,'Desk arrival must not require room center');
  assert(child.skills[child.education.vocationalSkill]>before[child.education.vocationalSkill]);
  assert.equal(city.education.status(school).team,1);
  assert.equal(totalMoney(city),cash);
});

test('teachers need current paid physical presence on the pupil floor',()=>{
  const f=fixture(),{city,school,child,teacher}=f;teacherArrives(f);pupilArrives(f);
  let before=child.education.attendanceMinutes;
  city.minute++;teacher.schoolPaidAt=null;city.performTask(child);
  assert.equal(child.education.attendanceMinutes,before);
  teacher.schoolPaidAt=city.minute-1;
  const balance=school.balance;school.balance=0;city.performTask(child);
  assert.equal(child.education.attendanceMinutes,before);school.balance=balance;
  const upper=school.units.find(u=>u.z===1&&u.roomType==='workspace');assert(upper);
  assert.equal(activityRoomReady(city,teacher,school,upper,'workspace'),false);
  for(let i=0;i<100&&teacher.indoorLocation.path.length;i++)advanceCitizenInterior(city,teacher,1);
  city.performTask(teacher);city.performTask(child);
  assert.equal(city.units.get(teacher.indoorLocation.unitId).z,1);
  assert.equal(child.education.attendanceMinutes,before);
  teacher.task='leisure';city.minute++;city.performTask(child);
  assert.equal(child.education.attendanceMinutes,before);
});

test('school learning counts each minute once, caps daily attendance and preserves advanced existing skills',()=>{
  const f=fixture(),{city,child,teacher}=f;teacherArrives(f);pupilArrives(f);
  // Keep this teacher at the current classroom through the complete lesson.
  teacher.nextWorkRotationAt=city.minute+1000;
  child.skills.social=75;child.skills.management=59.999;child.skills[child.education.vocationalSkill]=59.999;
  const before=child.education.attendanceMinutes;city.performTask(child);city.performTask(child);
  assert.equal(child.education.attendanceMinutes,before);
  for(let i=0;i<360&&child.education.dailyMinutes<EDUCATION_RULES.dailyMinutes;i++){
    city.minute++;city.performTask(teacher);city.performTask(child);
  }
  assert.equal(child.education.dailyMinutes,240,`${child.action}; teacher: ${teacher.action}`);assert.equal(child.education.completedDays,1);
  assert.equal(child.task,null);assert.equal(city.education.route(child),false);
  assert.equal(child.skills.social,75);assert(child.skills.management<=60);assert(child.skills[child.education.vocationalSkill]<=60);
  assert(child.education.learned[child.education.vocationalSkill]>0);
});

test('14h closes school tasks before interior routing and next day reopens attendance',()=>{
  const f=fixture(),{city,child}=f;teacherArrives(f);pupilArrives(f);
  child.indoorLocation.path=[{...child.indoorLocation.position,x:child.indoorLocation.position.x+.1}];
  city.minute=Math.floor(city.minute/1440)*1440+14*60;const before=child.education.attendanceMinutes;
  city.performTask(child);assert.equal(child.task,null);assert.equal(child.targetId,null);
  assert.equal(child.education.attendanceMinutes,before);
  city.minute+=18*60;assert(city.education.inSession(child));
  const record=city.education.record(child);assert.equal(record.dailyMinutes,0);
});

test('school state survives transport and graduation preserves learned skills',()=>{
  const f=fixture({age:17}),{city,child,school}=f;teacherArrives(f);pupilArrives(f);
  const expected={...child.education,learned:{...child.education.learned}},skills={...child.skills};
  const restored=new CityStateGraph().apply(new CityStateGraph().encode({city})).city;bindCityState(restored);
  assert(restored.education instanceof CityEducation);
  const pupil=restored.society.citizen(child.id);assert.deepEqual(pupil.education,expected);
  assert.equal(restored.education.status(restored.building(school.id)).enrolled,city.education.status(school).enrolled);
  restored.minute=child.bornAt+1440;restored.education.hourly();
  assert(restored.society.isAdult(pupil));assert.equal(pupil.education.schoolId,null);
  assert.equal(pupil.education.graduatedAt,restored.minute);assert.deepEqual(pupil.skills,skills);
  assert.equal(restored.education.route(pupil),false);assert.equal(pupil.task,null);
  restored.education.hourly();assert.equal(restored.getEvents({category:'family',citizenId:pupil.id,limit:100}).filter(e=>e.data.kind==='school-graduation').length,1);
});

test('minimum staffing excludes minors, office holders, busy or employed adults and respects real payroll cash',()=>{
  const f=fixture({hire:false}),{city,school,child}=f;
  const unemployed=city.citizens.filter(c=>city.society.isAdult(c)&&!city.politics.officeHolder(c)&&!c.businessIds.length&&!c.jobId);
  assert(unemployed.length>=3);
  const [free,busy,custody]=unemployed;for(const c of unemployed)comfortable(c);
  busy.deliveryId='shipment:busy';custody.custody={jailId:1};
  free.skills.teaching=100;child.skills.teaching=100;
  for(const c of city.citizens)if(city.politics.officeHolder(c))c.skills.teaching=100;
  const balance=school.balance;school.balance=0;
  assert.equal(city.education.staffTeachers(school,12),0);assert.equal(school.workers.length,0);
  school.balance=balance;assert.equal(city.education.staffTeachers(school,12),1);
  assert.deepEqual(school.workers,[free.id]);assert.equal(busy.jobId,null);assert.equal(custody.jobId,null);assert.equal(child.jobId,null);
  assert.equal(city.education.staffTeachers(school,12),0);
});

test('school planning uses a funded real construction contract once and respects player government mode',()=>{
  const city=setup({starter:true,funded:true,population:64}),cash=totalMoney(city);
  assert(city.citizens.some(c=>city.society.age(c)>=6&&!city.society.isAdult(c)));
  city.mayorCampaign={mode:'play'};assert.equal(city.education.hourly(),false);
  assert.equal(city.development.projects.filter(p=>p.type==='school').length,0);
  city.mayorCampaign=null;city.education.hourly();
  const projects=city.development.projects.filter(p=>p.type==='school'&&!p.cancelled);
  assert.equal(projects.length,1);assert(projects[0].fee>0);assert(projects[0].stone>0);assert(projects[0].requiredLabor>0);
  city.education.hourly();assert.equal(city.development.projects.filter(p=>p.type==='school'&&!p.cancelled).length,1);
  assert.equal(totalMoney(city),cash);
});

test('exhausted executive works allocation requests one school bill and uses approved treasury funding',()=>{
  const city=setup({starter:true,funded:true,population:64}),government=city.politics,council=government.council;
  ensureBusiness(city,'popular_housing',{worker:false,budget:0,buildingOptions:{width:6,depth:6,floors:4}});
  city.housing.assignSocialHomes();city.welfare._conditionsMinute=null;assert.equal(city.welfare.conditions().crisis,false);
  government.fundInitialWorksBudget();const works=government.worksAccount();
  assert(city.transfer('works-budget','treasury',works.balance,'Fixture: executive allocation already committed'));
  assert.equal(works.balance,0);const money=totalMoney(city),treasury=city.treasury;
  assert(city.education.hourly());
  const bills=()=>council.bills.filter(b=>b.type==='build'&&b.payload.buildingType==='school'),bill=bills()[0];
  assert.equal(bills().length,1);assert.equal(bill.status,'awaiting-session');
  const governmentParty=city.society.citizen(city.economy.mayorId).political.partyId;
  const governmentMember=council.people().find(c=>c.political.partyId===governmentParty);
  if(governmentMember)assert.equal(bill.authorId,governmentMember.id);
  assert.equal(city.development.projects.filter(p=>p.type==='school').length,0);
  for(let i=0;i<24;i++){city.minute+=60;city.education.hourly();}
  assert.equal(bills().length,1);assert.equal(city.treasury,treasury);assert.equal(totalMoney(city),money);
  // Arrange a consenting legislature physically in its existing chamber.
  city.minute=Math.floor(city.minute/1440)*1440+10*60;
  const chamber=council.getChamber(),hall=chamber.hall(),rooms=hall.units.filter(u=>u.roomType==='plenary');
  for(const [i,c]of council.people().entries()){
    const room=rooms[Math.floor(i/4)];c.task='council-session';c.targetId=hall.id;c.path=[];c.deliveryId=null;c.councilSession={buildingId:hall.id};
    c.indoorLocation={buildingId:hall.id,targetUnitId:room.id,unitId:room.id,roomType:'plenary',targetRoomType:'plenary',path:[],exiting:false};
    c.entity.x=hall.entity.x+room.x+.5;c.entity.y=hall.entity.y+room.y+.5;
  }
  council.preference=()=>({yes:true,reason:'Fixture: school funding supported by elected members'});
  council.vote(bill);assert.equal(bill.status,'awaiting-sanction');assert(bill.votes.length>0);
  city.minute=bill.sanctionAt;council.execute(bill);
  assert.equal(bill.status,'executing');const project=city.development.projects.find(p=>p.id===bill.projectId);
  assert(project);assert.equal(project.type,'school');assert.equal(project.priority,90);assert(project.stone>0&&project.requiredLabor>0);
  assert(project.fee>0);assert.equal(city.accounts.get(project.feeAccountId).balance,project.fee);
  assert.equal(works.balance,0);assert.equal(treasury-city.treasury,project.fee);
  assert(city.treasury>=city.welfare.conditions().reserve);assert.equal(totalMoney(city),money);
  city.education.hourly();assert.equal(bills().length,1);
});

test('school construction starts ahead of enrollment age and does not repeat rejected proposals every hour',()=>{
  const city=setup({starter:true,funded:true,population:64}),government=city.politics,council=government.council;
  for(const c of city.citizens.filter(c=>!city.society.isAdult(c))){c.initialAge=2;c.bornAt=city.minute;}
  government.fundInitialWorksBudget();const works=government.worksAccount();
  assert(city.transfer('works-budget','treasury',works.balance,'Fixture: depleted allocation'));
  city.mayorCampaign={mode:'play'};assert.equal(city.education.hourly(),false);assert.equal(council.bills.length,0);
  city.mayorCampaign=null;assert(city.education.hourly());
  const first=council.bills.find(b=>b.type==='build'&&b.payload.buildingType==='school');assert(first);
  assert(city.citizens.filter(c=>!city.society.isAdult(c)).every(c=>city.society.age(c)<6));
  first.status='rejected';city.minute+=60;city.education.hourly();
  assert.equal(council.bills.filter(b=>b.type==='build'&&b.payload.buildingType==='school').length,1);
  city.minute=first.proposedAt+1440;city.education.hourly();
  assert.equal(council.bills.filter(b=>b.type==='build'&&b.payload.buildingType==='school').length,2);
});

function fullPublicQueue({schoolProject=false}={}){
  const city=setup({starter:true,funded:true,population:64});
  ensureBusiness(city,'popular_housing',{worker:false,budget:0,buildingOptions:{width:6,depth:6,floors:4}});
  city.housing.assignSocialHomes();city.welfare._conditionsMinute=null;assert.equal(city.welfare.conditions().crisis,false);
  for(const type of [schoolProject?'school':'clinic','utility','leisure']){
    const site=city.development.publicBuildingSite(type);assert(site);assert(city.development.acquirePublicSite(site));
    assert(city.development.beginProject('treasury',site.lot.id,type,{width:site.width,depth:site.depth,floors:1,rotation:site.rotation}));
  }
  const council=city.politics.council,bill=council.propose(council.people()[0],'build',{buildingType:'school'});assert(bill);
  bill.status='approved';return {city,council,bill};
}

test('an approved school uses one fully paid extra public construction slot for children without places',()=>{
  const {city,council,bill}=fullPublicQueue(),money=totalMoney(city),treasury=city.treasury;
  council.execute(bill);
  const project=city.development.projects.find(p=>p.id===bill.projectId);assert(project);
  assert.equal(project.type,'school');assert.equal(project.priority,90);
  assert(project.builderId);assert(project.stone>0&&project.requiredLabor>0);
  assert.equal(city.accounts.get(project.feeAccountId).balance,project.fee);
  assert.equal(treasury-city.treasury,project.fee);assert(city.treasury>=city.welfare.conditions().reserve);
  assert.equal(city.development.projects.length,4);assert.equal(totalMoney(city),money);
  const second={...bill,id:999,projectId:null,status:'approved',attempts:0};
  council.execute(second);assert.equal(second.projectId,null);
  assert.match(second.result,/capacidade de execução/);assert.equal(city.development.projects.length,4);
  assert.equal(totalMoney(city),money);
});

test('the extra school slot does not bypass demand, available classrooms or fiscal reserve',()=>{
  for(const reason of ['no-children','spare-classrooms','school-project','no-cash','social-crisis']){
    const {city,council,bill}=fullPublicQueue({schoolProject:reason==='school-project'});
    if(reason==='no-children')for(const c of city.citizens)if(!city.society.isAdult(c)){c.initialAge=20;c.bornAt=city.minute;}
    if(reason==='spare-classrooms')ensureBusiness(city,'school',{worker:false,budget:0,buildingOptions:{width:4,depth:4,floors:2}});
    if(reason==='no-cash')assert(city.transfer('treasury',city.citizens[0].accountId,city.treasury-city.welfare.conditions().reserve,'Fixture: treasury cash committed'));
    if(reason==='social-crisis'){for(const c of city.citizens.slice(0,10))c.needs.food=0;city.welfare._conditionsMinute=null;}
    const money=totalMoney(city),count=city.development.projects.length;
    council.execute(bill);assert.equal(bill.projectId,undefined,reason);assert.equal(city.development.projects.length,count,reason);
    assert.match(bill.result,reason==='no-cash'?/Aguardando caixa/:reason==='social-crisis'?/necessidades de alimentação e moradia/:/capacidade de execução/);
    assert.equal(totalMoney(city),money);
  }
});
