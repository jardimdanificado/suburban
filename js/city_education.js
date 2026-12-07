import {civicStaff} from './city_public_services.js';
import {activityRoomReady,activityCellAvailable} from './city_interiors.js';
import {CITY_FLOOR_HEIGHT} from './city_building_geometry.js?v=banner-placement-2';
import {directAppoint,qualification} from './city_employment.js';

export const SCHOOL_SPEC={label:'Escola pública',color:0xe1bc72,rent:0,price:85000,jobs:3};
export const EDUCATION_RULES=Object.freeze({minimumAge:6,adultAge:18,startHour:8,endHour:14,dailyMinutes:240,studentsPerTeacher:12,studentsPerRoom:4,skillCap:60});
const VOCATIONAL_SKILLS=['agriculture','construction','maintenance','baking','commerce','logistics','medicine','artistic'];
const rooms=b=>(b?.units||[]).filter(u=>u.roomType==='service'||u.roomType==='workspace');
const school=b=>b?.type==='school'&&b.active&&!b.entity.destroyed;
const pendingBill=b=>['awaiting-session','proposed','approved','executing','awaiting-sanction','awaiting-secretary-review','vetoed'].includes(b.status);
export const isSchoolAge=(city,c)=>!!c&&!c.entity.destroyed&&city.society.age(c)>=EDUCATION_RULES.minimumAge&&!city.society.isAdult(c);

// Group contracts once per minute; validate assignments and cancellations at lookup.
const teachingContractIndexes=new WeakMap();
function teachingContracts(city,buildingId){
 const jobs=city.gigs?.jobs;let index=teachingContractIndexes.get(city);
 if(!index||index.minute!==city.minute||index.jobs!==jobs||index.length!==(jobs?.length||0)){
  const schools=new Map();for(const job of jobs||[]){if(job.serviceEffect!=='teaching')continue;let list=schools.get(job.buildingId);if(!list)schools.set(job.buildingId,list=[]);list.push(job);}
  index={minute:city.minute,jobs,length:jobs?.length||0,schools};teachingContractIndexes.set(city,index);
 }
 return index.schools.get(buildingId)||[];
}

// Derived membership is never transported or saved. Rebuild once each minute;
// within the minute, reconcile only the school's enrolled pupils so interrupts,
// interior arrivals and destruction are visible to the next pupil immediately.
const schoolIndexes=new WeakMap();
function schoolIndex(cache,id){
  let index=cache.schools.get(id);
  if(!index){index={members:new Set(),states:new Map(),rooms:new Map(),inbound:new Map(),present:new Map(),ranks:new Map()};cache.schools.set(id,index);}
  return index;
}
function changeMember(groups,key,c,add){
  if(key==null)return;
  let group=groups.get(key);
  if(add){if(!group)groups.set(key,group=new Set());group.add(c);}
  else if(group){group.delete(c);if(!group.size)groups.delete(key);}
}
function updatePupil(city,index,c,active=true){
  const e=c.education,s=c.indoorLocation,attending=active&&!c.entity.destroyed&&c.task==='school';
  const room=attending?e?.roomId:null,floor=room==null?null:city.units.get(room)?.z;
  const present=attending&&s?.buildingId===e?.schoolId&&!s.path?.length&&!s.exiting?city.units.get(s.unitId)?.z:null;
  const previous=index.states.get(c);
  if(active&&previous&&previous.room===room&&previous.floor===floor&&previous.present===present)return;
  if(previous?.room!==room){changeMember(index.rooms,previous?.room,c,false);changeMember(index.rooms,room,c,true);}
  if(previous?.floor!==floor){changeMember(index.inbound,previous?.floor,c,false);changeMember(index.inbound,floor,c,true);}
  if(previous?.present!==present){
    changeMember(index.present,previous?.present,c,false);changeMember(index.present,present,c,true);
    index.ranks.delete(previous?.present);index.ranks.delete(present);
  }
  if(active)index.states.set(c,{room,floor,present});else index.states.delete(c);
}
function trackPupil(city,cache,c){
  const previous=cache.membership.get(c),id=c.entity.destroyed?null:c.education?.schoolId;
  if(previous===id)return;
  if(previous!=null){const index=schoolIndex(cache,previous);updatePupil(city,index,c,false);index.members.delete(c);}
  if(id!=null)schoolIndex(cache,id).members.add(c);
  cache.membership.set(c,id);
}
function educationIndex(city){
  let cache=schoolIndexes.get(city);
  if(!cache||cache.minute!==city.minute||cache.citizens!==city.citizens||cache.length!==city.citizens.length){
    cache={minute:city.minute,citizens:city.citizens,length:city.citizens.length,schools:new Map(),membership:new WeakMap()};
    for(const c of city.citizens)trackPupil(city,cache,c);
    schoolIndexes.set(city,cache);
  }
  return cache;
}
function reconcileSchool(city,b,c){
  const cache=educationIndex(city);if(c)trackPupil(city,cache,c);
  const index=schoolIndex(cache,b.id);
  for(const pupil of index.members){
    if(pupil.entity.destroyed||pupil.education?.schoolId!==b.id){trackPupil(city,cache,pupil);continue;}
    updatePupil(city,index,pupil);
  }
  return index;
}
const occupancy=(groups,key,c)=>{const group=groups.get(key);return group?group.size-(group.has(c)?1:0):0;};

/** Public schooling uses the existing paid staff, paths and room reservations. */
export class CityEducation{
  constructor(city){this.city=city;}
  invalidate(){schoolIndexes.delete(this.city);}
  record(c){
    const e=c.education??={schoolId:null,attendanceMinutes:0,dailyMinutes:0,day:this.city.day,completedDays:0,learned:{},graduatedAt:null};
    e.learned??={};e.attendanceMinutes??=0;e.completedDays??=0;e.dailyMinutes??=0;e.graduatedAt??=null;
    if(e.day!==this.city.day){e.day=this.city.day;e.dailyMinutes=0;}
    e.vocationalSkill??=VOCATIONAL_SKILLS[(Math.imul(c.id+17,2654435761)>>>0)%VOCATIONAL_SKILLS.length];
    return e;
  }
  nominalCapacity(b){return school(b)?Math.min(rooms(b).length*EDUCATION_RULES.studentsPerRoom,(b.jobs||0)*EDUCATION_RULES.studentsPerTeacher):0;}
  teachers(b){
    if(!school(b))return [];
    const city=this.city;
    const contracted=teachingContracts(city,b.id).filter(job=>job.status==='working'&&job.lastProgressAt>=city.minute-1).filter(job=>{const c=city.society.citizen(job.workerId);return c&&!c.dead&&!c.entity.destroyed&&!c.custody&&c.informalJobId===job.id&&c.task==='informal-service'&&!city.urgentNeed(c)&&!c.indoorLocation?.path?.length&&!c.indoorLocation?.exiting&&city.units.get(c.indoorLocation?.unitId)?.buildingId===b.id;}).map(job=>city.society.citizen(job.workerId));
    const permanent=civicStaff(city,b).filter(c=>{
      const unit=city.units.get(c.indoorLocation?.unitId),paid=c.schoolPaidAt;
      const wage=b.wage+city.currency.price(Math.floor((c.skills.teaching||0)/30));
      return unit?.buildingId===b.id&&['workspace','service'].includes(unit.roomType)&&c.schoolPaidSchoolId===b.id&&
        (paid===city.minute||paid===city.minute-1&&b.balance>=wage);
    });
    return [...new Set([...permanent,...contracted])];
  }
  status(b){
    const city=this.city,team=this.teachers(b),classrooms=rooms(b),floors=new Map();
    for(const c of team){const floor=city.units.get(c.indoorLocation.unitId).z;floors.set(floor,(floors.get(floor)||0)+1);}
    let capacity=0;for(const [floor,count]of floors)capacity+=Math.min(count*EDUCATION_RULES.studentsPerTeacher,classrooms.filter(u=>u.z===floor).length*EDUCATION_RULES.studentsPerRoom);
    const children=city.citizens.filter(c=>isSchoolAge(city,c)&&c.education?.schoolId===b.id),present=children.filter(c=>c.task==='school'&&c.indoorLocation?.buildingId===b.id&&c.indoorLocation.unitId&&!c.indoorLocation.path?.length&&!c.indoorLocation.exiting&&!c.path.length).length;
    return {capacity:Math.min(this.nominalCapacity(b),capacity),nominalCapacity:this.nominalCapacity(b),enrolled:children.length,present,team:team.length,
      reason:!school(b)?'Escola inativa':!team.length?'Aguardando professores presentes e pagos':capacity===0?'Sem sala acessível no andar dos professores':'Aulas presenciais das 08h às 14h'};
  }
  inSession(c){
    const e=c.education,used=e?.day===this.city.day?e.dailyMinutes||0:0;
    return isSchoolAge(this.city,c)&&this.city.hour>=EDUCATION_RULES.startHour&&this.city.hour<EDUCATION_RULES.endHour&&used<EDUCATION_RULES.dailyMinutes;
  }
  finish(c){
    if(c.task==='school'){c.task=null;c.targetId=null;c.path=[];c._nextTaskAt=0;}
    if(c.education){c.education.roomId=null;if(this.city.society.isAdult(c)&&c.education.graduatedAt==null){
      c.education.graduatedAt=this.city.minute;c.education.schoolId=null;
      this.city.log(`${c.entity.properties.name} concluiu a idade escolar com ${c.education.attendanceMinutes} minutos de aulas presenciais.`,'family',[c.id],{kind:'school-graduation',attendanceMinutes:c.education.attendanceMinutes,learned:{...c.education.learned}});
    }}
    const cache=schoolIndexes.get(this.city);
    if(cache){trackPupil(this.city,cache,c);const index=cache.schools.get(c.education?.schoolId);if(index)updatePupil(this.city,index,c);}
    return true;
  }
  staffTeachers(b,enrolled){
    const city=this.city;
    if(!school(b)||!(b.municipal||b.ownerId==null)||!enrolled||b.balance<b.wage*60)return 0;
    const target=Math.min(b.jobs||0,Math.ceil(enrolled/EDUCATION_RULES.studentsPerTeacher));
    const current=b.workers.filter(id=>{const c=city.society.citizen(id);return c?.jobId===b.id;}).length;
    if(current>=target)return 0;
    const candidates=city.citizens.filter(c=>!c.entity.destroyed&&!c.playerManaged&&!c.playerControlled&&city.society.isAdult(c)&&!city.politics.officeHolder(c)&&!c.jobId&&!c.businessIds.length&&!c.custody&&!c.deliveryId&&!c.mobilityTrip&&!c.ridingVehicleId&&!c.cleaningJobId&&!c.informalJobId&&!c.workMeal&&!c.conversation&&!c.sleep?.active&&!['caregiving','care','vote','council-session','interview','job-interview','transport','construction'].includes(c.task)&&qualification(city,c,b).eligible)
      .sort((a,b)=>(b.skills.teaching||0)-(a.skills.teaching||0)||a.id-b.id);
    let hired=0;
    for(const c of candidates){
      if(current+hired>=target)break;
      if(city.findPath(c.entity,b.door)===null||!directAppoint(city,null,c,b,{reason:'Equipe docente da escola pública'}))continue;
      hired++;
      if(!c.task||['walk','leisure','social'].includes(c.task)){c.task=null;c.targetId=null;c.path=[];c._nextTaskAt=0;}
    }
    return hired;
  }
  hourly(){
    this.invalidate();
    const city=this.city,schools=city.buildings.filter(school),counts=new Map(schools.map(b=>[b.id,0])),children=[];
    for(const c of city.citizens){
      if(c.entity.destroyed)continue;
      if(!isSchoolAge(city,c)){if(c.education&&city.society.isAdult(c))this.finish(c);continue;}
      const e=this.record(c),b=schools.find(b=>b.id===e.schoolId);
      if(!b||(counts.get(b.id)||0)>=this.nominalCapacity(b)){e.schoolId=null;e.roomId=null;}else counts.set(b.id,counts.get(b.id)+1);
      children.push(c);
    }
    for(const c of children){const e=c.education;if(e.schoolId!=null)continue;
      const candidates=schools.filter(b=>counts.get(b.id)<this.nominalCapacity(b)).sort((a,b)=>Math.hypot(c.entity.x-a.door.x,c.entity.y-a.door.y)-Math.hypot(c.entity.x-b.door.x,c.entity.y-b.door.y)||a.id-b.id);
      for(const b of candidates){if(city.findPath(c.entity,b.door)===null)continue;e.schoolId=b.id;counts.set(b.id,counts.get(b.id)+1);break;}
    }
    for(const b of schools)this.staffTeachers(b,counts.get(b.id)||0);
    // A year takes one day for children, while real construction takes several.
    // Reserve future school places before younger children reach enrollment age.
    const younger=city.citizens.filter(c=>!c.entity.destroyed&&city.society.age(c)<EDUCATION_RULES.minimumAge).length;
    const spare=schools.reduce((total,b)=>total+Math.max(0,this.nominalCapacity(b)-(counts.get(b.id)||0)),0);
    const missing=children.filter(c=>c.education.schoolId==null).length+Math.max(0,younger-spare);
    if(!missing||city.mayorCampaign?.mode==='play'||city.development.projects.some(p=>p.type==='school'&&!p.cancelled&&p.status!=='completed'))return false;
    const council=city.politics.council,schoolBills=council.bills.filter(b=>b.type==='build'&&b.payload.buildingType==='school');
    if(schoolBills.some(pendingBill))return false;
    city.politics.fundInitialWorksBudget();if(city.politics.startPublicWork('school'))return true;
    // Exhausting the executive allocation does not end the legislative route.
    // The existing council process still decides and funds any school contract.
    if(schoolBills.some(b=>city.minute-b.proposedAt<1440))return false;
    const people=council.people(),partyId=city.society.citizen(city.economy.mayorId)?.political.partyId;
    const author=people.find(c=>c.political.partyId===partyId)||people[0];
    return !!(author&&council.propose(author,'build',{buildingType:'school'},`Escola pública: vagas para ${missing} crianças`));
  }
  teacherPaid(c,b){
    if(b?.type!=='school'||c.jobId!==b.id||c.task!=='work')return false;
    c.schoolPaidAt=this.city.minute;c.schoolPaidSchoolId=b.id;return true;
  }
  roomOccupancy(b,u,c){
    return occupancy(reconcileSchool(this.city,b,c).rooms,u.id,c);
  }
  route(c){
    if(!this.inSession(c)||c.playerControlled||c.custody||c.deliveryId||c.mobilityTrip||c.ridingVehicleId||this.city.urgentNeed(c))return false;
    const city=this.city,e=this.record(c),b=city.building(e.schoolId);
    if(!school(b))return false;
    const teachers=this.teachers(b);if(!teachers.length)return false;
    const floors=new Map(),index=reconcileSchool(city,b,c);
    for(const teacher of teachers){const floor=city.units.get(teacher.indoorLocation.unitId).z;floors.set(floor,(floors.get(floor)||0)+1);}
    let room=null,roomCount=Infinity;
    for(const candidate of rooms(b)){
      if(!floors.has(candidate.z))continue;
      const count=occupancy(index.rooms,candidate.id,c);
      if(count>=EDUCATION_RULES.studentsPerRoom||!activityCellAvailable(city,candidate,c,'service'))continue;
      if(!room||count<roomCount||count===roomCount&&(candidate.z<room.z||candidate.z===room.z&&String(candidate.id).localeCompare(String(room.id))<0)){room=candidate;roomCount=count;}
    }
    if(!room)return false;
    const floorCapacity=floors.get(room.z)*EDUCATION_RULES.studentsPerTeacher;
    const inbound=occupancy(index.inbound,room.z,c);
    if(inbound>=floorCapacity)return false;
    const path=city.findPath(c.entity,b.door);if(path===null)return false;
    e.roomId=room.id;c.task='school';c.targetId=b.id;c.path=path;c.action=`Indo estudar em ${b.entity.properties.name}`;updatePupil(city,index,c);return true;
  }
  perform(c){
    if(c.task!=='school')return false;
    if(!this.inSession(c)||this.city.urgentNeed(c))return this.finish(c);
    const city=this.city,e=this.record(c),b=city.building(c.targetId),room=city.units.get(e.roomId);
    if(!school(b)||e.schoolId!==b.id||room?.buildingId!==b.id||!['workspace','service'].includes(room.roomType))return this.finish(c);
    if(c.path.length||!activityRoomReady(city,c,b,room,'service'))return true;
    const s=c.indoorLocation;
    // Furniture determines the actual arrival point. A pupil seated at a desk
    // is present even when that chair is away from the room's center.
    if(!s||s.unitId!==room.id||s.exiting||s.path.length||Math.abs((s.position.z||0)-room.z*CITY_FLOOR_HEIGHT)>.15||Math.hypot(c.entity.x-s.position.x,c.entity.y-s.position.y)>.15)return true;
    const teachers=this.teachers(b).filter(c=>city.units.get(c.indoorLocation.unitId).z===room.z);
    if(!teachers.length){c.action='Aguardando professor presente e pago';return true;}
    const index=reconcileSchool(city,b,c);let ranks=index.ranks.get(room.z);
    if(!ranks){ranks=new Map([...(index.present.get(room.z)||[])].sort((a,b)=>a.id-b.id).map((pupil,rank)=>[pupil,rank]));index.ranks.set(room.z,ranks);}
    const rank=ranks.get(c)??-1;
    if(rank>=teachers.length*EDUCATION_RULES.studentsPerTeacher){c.action='Aguardando vaga na turma';return true;}
    if(e.lastAttendanceAt===city.minute)return true;
    const teacher=teachers[Math.max(0,rank)%teachers.length],quality=.65+(teacher.skills.teaching||0)/100,age=city.society.age(c);
    const lessons=age<12?[['social',1.2],['management',1.2]]:[['social',.5],['management',.8],[e.vocationalSkill,2.4]];
    for(const [skill,minutes]of lessons){const before=c.skills[skill]||0;if(before>=EDUCATION_RULES.skillCap)continue;city.economy.practice(c,skill,minutes*quality);c.skills[skill]=Math.min(EDUCATION_RULES.skillCap,c.skills[skill]);e.learned[skill]=(e.learned[skill]||0)+c.skills[skill]-before;}
    e.lastAttendanceAt=city.minute;e.attendanceMinutes++;e.dailyMinutes++;
    if(e.dailyMinutes===EDUCATION_RULES.dailyMinutes)e.completedDays++;
    c.action=`Estudando em ${b.entity.properties.name}`;
    if(e.dailyMinutes>=EDUCATION_RULES.dailyMinutes)this.finish(c);
    return true;
  }
}
