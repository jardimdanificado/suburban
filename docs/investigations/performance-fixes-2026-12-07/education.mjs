import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

// Each measured round is a new simulation minute, including rebuilding the
// transient membership index. Run baseline/current in separate processes.
const root=resolve(process.argv[2]||process.cwd());
const {CityEducation}=await import(pathToFileURL(resolve(root,'js/city_education.js')).href);
function fixture(population){
  const city={minute:600,day:0,hour:10,citizens:[],buildings:[],units:new Map(),currency:{price:n=>n},urgentNeed:()=>false,findPath:()=>[],
    economy:{practice(c,skill,n){c.skills[skill]=(c.skills[skill]||0)+n*.0001;}},society:{age:c=>c.age,isAdult:c=>c.age>=18}};
  const people=new Map();city.society.citizen=id=>people.get(id);city.building=id=>city.buildings.find(b=>b.id===id);
  const pupils=[],teachers=[];let id=1;
  const add=(age,b,u)=>{
    const c={id:id++,age,entity:{x:u?.x||0,y:u?.y||0,destroyed:false},path:[],skills:{teaching:50},task:b?(age<18?'school':'work'):null,targetId:b?.id};
    if(age<18)c.education={schoolId:b.id,roomId:u.id,day:0,dailyMinutes:0,attendanceMinutes:0,learned:{}};
    if(u)c.indoorLocation={buildingId:b.id,unitId:u.id,targetUnitId:u.id,position:{x:u.x,y:u.y,z:0},path:[],roomType:u.roomType,targetRoomType:u.roomType,layoutRevision:0,exiting:false};
    city.citizens.push(c);people.set(c.id,c);return c;
  };
  const count=Math.floor(population*.2);
  for(let i=0;i<Math.ceil(count/36);i++){
    const b={id:i+1,type:'school',active:true,entity:{destroyed:false,properties:{name:'Escola'}},jobs:3,wage:8,balance:1e9,workers:[],units:[]};city.buildings.push(b);
    for(let j=0;j<9;j++){const u={id:`${b.id}:${j}`,buildingId:b.id,z:0,x:j,y:i,roomType:'workspace',activityReservedIds:[]};city.units.set(u.id,u);b.units.push(u);}
    for(let j=0;j<3;j++){const c=add(30,b,b.units[j]);c.jobId=b.id;c.schoolPaidAt=city.minute;c.schoolPaidSchoolId=b.id;b.workers.push(c.id);teachers.push(c);}
    for(let j=0;j<36&&pupils.length<count;j++)pupils.push(add(12,b,b.units[Math.floor(j/4)]));
  }
  while(city.citizens.length<population)add(30);
  city.education=new CityEducation(city);
  return {city,pupils,teachers};
}
function measure(population,phase){
  const {city,pupils,teachers}=fixture(population),rounds=phase==='route'?6:50;
  const run=()=>{
    city.minute++;for(const teacher of teachers)teacher.schoolPaidAt=city.minute;
    if(phase==='route')for(const c of pupils){c.task=null;c.education.roomId=null;c.path=[];}
    for(const c of pupils)city.education[phase](c);
  };
  for(let i=0;i<10;i++)run();
  const start=performance.now(),cpu=process.threadCpuUsage();for(let i=0;i<rounds;i++)run();
  const elapsed=process.threadCpuUsage(cpu),wallMs=performance.now()-start;
  const operations={filterCalls:0,filterVisits:0,iteratorVisits:0},filter=city.citizens.filter;
  city.citizens.filter=function(predicate,...args){operations.filterCalls++;return filter.call(this,(...values)=>{operations.filterVisits++;return predicate(...values);},...args);};
  city.citizens[Symbol.iterator]=function*(){for(let i=0;i<this.length;i++){operations.iteratorVisits++;yield this[i];}};
  run();
  return {population,pupils:pupils.length,schools:city.buildings.length,phase,rounds,wallMsPerRound:wallMs/rounds,threadCpuMsPerRound:(elapsed.user+elapsed.system)/1000/rounds,operationsPerRound:operations,
    scheduled:pupils.filter(c=>c.task==='school').length,attendance:pupils.reduce((n,c)=>n+c.education.attendanceMinutes,0)};
}
console.log(JSON.stringify({root,node:process.version,results:[256,1024,4096].flatMap(population=>['route','perform'].map(phase=>measure(population,phase)))},null,2));
