import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]||process.cwd());
const {CityEducation}=await import(pathToFileURL(resolve(root,'js/city_education.js')).href);
const results=[];
function fixture(population){
 const city={minute:600,day:0,hour:10,citizens:[],buildings:[],units:new Map(),accounts:new Map(),currency:{price:x=>x},urgentNeed:()=>false,findPath:()=>[],economy:{practice(c,skill,n){c.skills[skill]=(c.skills[skill]||0)+n*.0001;}},society:{age:c=>c.age,isAdult:c=>c.age>=18}};
 const people=new Map(),buildings=new Map();city.society.citizen=id=>people.get(id);city.building=id=>buildings.get(id);city.education=new CityEducation(city);
 let id=1;
 const add=(age,task,building,room)=>{
  const c={id:id++,age,entity:{x:room?.x||0,y:room?.y||0,destroyed:false},path:[],skills:{teaching:50},task,targetId:building?.id,education:age<18?{schoolId:building?.id,roomId:room?.id,day:0,dailyMinutes:0,attendanceMinutes:0,learned:{}}:null};
  if(room)c.indoorLocation={buildingId:building.id,unitId:room.id,targetUnitId:room.id,position:{x:room.x,y:room.y,z:0},path:[],roomType:room.roomType,targetRoomType:room.roomType,layoutRevision:0,exiting:false,phase:'using'};
  city.citizens.push(c);people.set(c.id,c);return c;
 };
 const count=Math.floor(population*.2),pupils=[];
 for(let i=0;i<Math.ceil(count/36);i++){
  const b={id:i+1,type:'school',active:true,entity:{destroyed:false,properties:{name:'Escola'}},jobs:3,wage:8,balance:1e9,workers:[],units:[]};city.buildings.push(b);buildings.set(b.id,b);
  for(let j=0;j<9;j++){const u={id:`${b.id}:${j}`,buildingId:b.id,z:0,x:j,y:i,roomType:'workspace',activityReservedIds:[]};city.units.set(u.id,u);b.units.push(u);}
  for(let j=0;j<3;j++){const teacher=add(30,'work',b,b.units[j]);teacher.jobId=b.id;teacher.schoolPaidAt=city.minute;teacher.schoolPaidSchoolId=b.id;b.workers.push(teacher.id);}
  for(let j=0;j<36&&pupils.length<count;j++)pupils.push(add(12,'school',b,b.units[Math.floor(j/4)]));
 }
 while(city.citizens.length<population)add(30,'idle');
 return {city,pupils};
}
for(const population of [256,512,1024,2048,4096]){
 const {city,pupils}=fixture(population);
 for(let r=0;r<20;r++)for(const c of pupils){c.education.lastAttendanceAt=null;city.education.perform(c);}
 const start=performance.now(),rounds=100;for(let r=0;r<rounds;r++)for(const c of pupils){c.education.lastAttendanceAt=null;city.education.perform(c);}
 const ms=performance.now()-start;
 let visits=0,scans=0;const normalFilter=city.citizens.filter;city.citizens.filter=function(cb,...args){scans++;return normalFilter.call(this,(c,i,a)=>{visits++;return cb(c,i,a);},...args);};
 for(const c of pupils){c.education.lastAttendanceAt=null;city.education.perform(c);}
 results.push({population,pupils:pupils.length,schools:city.buildings.length,rounds,ms,msPerMinute:ms/rounds,globalFilterScansPerMinute:scans,citizenPredicateVisitsPerMinute:visits,attendance:pupils[0].education.attendanceMinutes});
}
console.log(JSON.stringify(results,null,2));
