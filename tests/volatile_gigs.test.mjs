import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,totalMoney,ensureBusiness,finishActivityRoute} from './helpers/city.mjs';
import {CityGigs} from '../js/city_gigs.js';
import {GIG_SERVICES,createServiceOrder,postServiceDemand,serviceNeeded,settleServiceWages} from '../js/city_gig_services.js';

function freeWorker(city,skill='construction'){
 const worker=city.citizens.find(c=>city.society.isAdult(c)&&!city.politics.officeHolder(c)&&!c.businessIds.length);
 city.economy.leaveJob(worker);worker.businessIds=[];worker.task=null;worker.path=[];worker.indoorLocation=null;worker.deliveryId=null;worker.cleaningJobId=null;worker.informalJobId=null;worker.workMeal=null;worker.conversation=null;worker.mobilityTrip=null;worker.ridingVehicleId=null;
 for(const key of Object.keys(worker.needs))worker.needs[key]=90;worker.skills[skill]=35;
 city.minute=541;city.syncClock();return worker;
}
function begin(city,worker,job){
 const b=city.building(job.buildingId);job.workerId=worker.id;job.status='working';job.startedAt=city.minute;worker.informalJobId=job.id;worker.task='informal-service';worker.targetId=b.id;worker.entity.x=b.door.x;worker.entity.y=b.door.y;worker.path=[];finishActivityRoute(city,worker);
}
function tick(city,worker){finishActivityRoute(city,worker);city.gigs.updateMinute();city.minute++;city.syncClock();}

test('catalog covers skilled trades, teaching, care and actual production',()=>{
 assert(Object.keys(GIG_SERVICES).length>=24);
 for(const kind of ['masonry','plumbing','electrical','sewing','laundry','childcare','elder-care','tutoring','substitute-teacher','harvest-assistant','printing-assistant'])assert(GIG_SERVICES[kind]);
});

test('a mason reaches the room, repairs the building and receives only reserved money',()=>{
 const city=setup({starter:true,funded:true}),worker=freeWorker(city),b=city.townhall();b.condition=45;b.repairNeeded=true;
 const total=totalMoney(city),before=worker.balance,job=createServiceOrder(city.gigs,'treasury',b.id,'masonry');assert(job);assert.equal(city.accounts.get(job.accountId).balance,job.fee);
 begin(city,worker,job);for(let i=0;i<55&&job.status==='working';i++)tick(city,worker);
 assert.equal(job.status,'completed');assert.equal(b.condition,70);assert.equal(worker.balance,before+job.fee);assert.equal(totalMoney(city),total);
});

test('construction gigs require damage, authority and one repair order at a time',()=>{
 const city=setup({starter:true,funded:true}),b=city.townhall();freeWorker(city);b.condition=100;
 assert.equal(createServiceOrder(city.gigs,'treasury',b.id,'masonry'),false);b.condition=50;
 const outsider=city.citizens.find(c=>city.society.isAdult(c)&&c.accountId!==b.accountId);assert.equal(createServiceOrder(city.gigs,outsider.accountId,b.id,'masonry'),false);
 assert(createServiceOrder(city.gigs,'treasury',b.id,'plumbing'));assert.equal(createServiceOrder(city.gigs,'treasury',b.id,'electrical'),false);assert.equal(city.gigs.createRepairOrder('treasury',b.id),false);
});

test('skilled gigs reject unqualified candidates and office holders',()=>{
 const city=setup({starter:true,funded:true}),worker=freeWorker(city,'maintenance'),b=city.townhall();b.condition=50;
 for(const c of city.citizens)if(c!==worker)c.jobId=-1;
 const job=createServiceOrder(city.gigs,'treasury',b.id,'electrical');assert(job);worker.skills.maintenance=0;
 assert(!city.gigs.candidates(job).includes(worker));worker.skills.maintenance=35;assert(city.gigs.candidates(job).includes(worker));
 worker.playerManaged=true;assert(!city.gigs.candidates(job).includes(worker));
});

test('gig dispatch ranks by skill, distance and id and rotates past unreachable workers',()=>{
 const worker=(id,x,construction)=>({id,entity:{id,x,y:0},skills:{construction},needs:{energy:80}});
 const citizens=[worker(4,1,12),worker(3,2,25),worker(2,-2,25),worker(1,8,30),worker(5,4,25),worker(6,1,2)];
 const probes=[],city={citizens,building:()=>({id:9,door:{x:0,y:0}}),society:{isAdult:()=>true},
  politics:{officeHolder:()=>false},urgentNeed:()=>false,findPath:entity=>{probes.push(entity.id);return entity.id===5?[]:null;}};
 const gigs=new CityGigs(city),job={kind:'masonry',buildingId:9};
 assert.deepEqual(gigs.candidates(job),[]);
 assert.deepEqual(probes,[1,2,3]);assert.equal(job.availableCandidatePool,5);assert.equal(job.candidateCursor,3);
 assert.equal(gigs.candidates(job)[0],citizens[4]);assert.deepEqual(probes,[1,2,3,5]);assert.equal(job.candidateCursor,1);
 city.fastForward=true;probes.length=0;
 assert.deepEqual(gigs.candidates(job),[]);assert.deepEqual(probes,[2,3]);assert.equal(job.candidateCursor,3);
});

test('interrupted temporary work preserves progress and splits escrow by actual contribution',()=>{
 const city=setup({starter:true,funded:true}),a=freeWorker(city),b=city.townhall(),z=city.citizens.find(c=>c!==a&&city.society.isAdult(c));b.condition=50;
 const job=createServiceOrder(city.gigs,'treasury',b.id,'masonry'),beforeA=a.balance,beforeZ=z.balance,total=totalMoney(city);
 job.workerId=a.id;a.informalJobId=job.id;job.status='working';job.progress=8;job.contributions={[a.id]:8};city.gigs.release(job,a);assert.equal(job.progress,8);
 job.contributions[z.id]=24;job.progress=32;const paid=settleServiceWages(city.gigs,job,true);
 assert.equal(paid,job.fee);assert.equal(a.balance-beforeA,Math.floor(job.fee/4));assert.equal(z.balance-beforeZ,job.fee-Math.floor(job.fee/4));assert.equal(totalMoney(city),total);assert.equal(settleServiceWages(city.gigs,job,true),0);
});

test('expiring a partially performed gig pays earned work and refunds unused escrow',()=>{
 const city=setup({starter:true,funded:true}),worker=freeWorker(city),b=city.townhall();b.condition=50;
 const treasury=city.treasury,before=worker.balance,total=totalMoney(city),job=createServiceOrder(city.gigs,'treasury',b.id,'masonry');
 job.progress=job.required/2;job.contributions={[worker.id]:job.progress};city.gigs.cancel(job,'demanda encerrada');
 assert.equal(worker.balance,before+Math.floor(job.fee/2));assert.equal(city.treasury,treasury-Math.floor(job.fee/2));assert.equal(city.accounts.get(job.accountId).balance,0);assert.equal(totalMoney(city),total);
});

test('new repair gigs preserve the municipal survival reserve',()=>{
 const city=setup({starter:true,funded:true}),b=city.townhall();b.condition=50;city.accounts.get('treasury').balance=city.fiscal.reserve();
 assert.equal(createServiceOrder(city.gigs,'treasury',b.id,'masonry'),false);
});

test('production gig runs the normal bakery recipe and cannot manufacture without inputs',()=>{
 const city=setup({starter:true,funded:true}),worker=freeWorker(city,'baking'),b=ensureBusiness(city,'bakery',{worker:false});
 b.inventory.trigo=16;b.inventory.pao=0;b.bakingLabor=0;
 const job=createServiceOrder(city.gigs,b.accountId,b.id,'baking-assistant');assert(job);begin(city,worker,job);
 const before=city.economy.produced.pao,total=totalMoney(city);for(let i=0;i<20;i++)tick(city,worker);
 assert(city.economy.produced.pao>before);assert(b.inventory.trigo<16);assert.equal(totalMoney(city),total);
 b.inventory.trigo=0;const progress=job.progress,stock=b.inventory.pao;for(let i=0;i<4;i++)tick(city,worker);
 assert.equal(b.inventory.pao,stock);assert.equal(job.progress,progress);
});

test('temporary teacher becomes present staff without a permanent employment contract',()=>{
 const city=setup({starter:true,funded:true}),teacher=freeWorker(city,'teaching'),b=ensureBusiness(city,'school',{worker:false}),pupil=city.citizens.find(c=>c!==teacher&&!city.politics.officeHolder(c));
 pupil.initialAge=10;pupil.bornAt=city.minute;pupil._ageValue=null;city.minute++;city.syncClock();pupil.education={schoolId:b.id,day:city.day,dailyMinutes:0,learned:{},attendanceMinutes:0};
 const job=createServiceOrder(city.gigs,'treasury',b.id,'substitute-teacher');assert(job);begin(city,teacher,job);tick(city,teacher);
 assert(city.education.teachers(b).some(c=>c.id===teacher.id));assert.equal(teacher.jobId,null);assert(!b.workers.includes(teacher.id));
 teacher.informalJobId=999;assert(!city.education.teachers(b).some(c=>c.id===teacher.id));teacher.informalJobId=job.id;
 pupil.task=null;pupil.path=[];pupil.indoorLocation=null;for(const key of Object.keys(pupil.needs))pupil.needs[key]=90;
 assert(city.education.route(pupil));finishActivityRoute(city,pupil);city.education.perform(pupil);assert.equal(pupil.education.attendanceMinutes,1);
 city.gigs.cancel(job,'fim do turno');assert(!city.education.teachers(b).some(c=>c.id===teacher.id));
});

test('temporary work expires and releases escrow when a site becomes inaccessible',()=>{
 const city=setup({starter:true,funded:true}),worker=freeWorker(city),b=city.townhall();b.condition=50;
 const before=city.treasury,job=createServiceOrder(city.gigs,'treasury',b.id,'masonry');job.expiresAt=city.minute;city.gigs.updateMinute();
 assert.equal(job.status,'cancelled');assert.equal(city.treasury,before);assert.equal(worker.informalJobId,null);
});

test('volatile demand is funded, bounded and does not duplicate the same shift',()=>{
 const city=setup({starter:true,funded:true}),worker=freeWorker(city,'baking'),b=ensureBusiness(city,'bakery',{worker:false});
 b.workers=[];b.ownerId=null;b.inventory.trigo=12;b.inventory.pao=0;
 const count=postServiceDemand(city.gigs);assert(count>0);assert(count<=8);assert(city.gigs.jobs.some(job=>job.buildingId===b.id&&job.kind==='baking-assistant'));
 for(let i=0;i<3;i++)postServiceDemand(city.gigs);
 assert.equal(city.gigs.jobs.filter(job=>job.buildingId===b.id&&job.kind==='baking-assistant').length,1);
 assert(serviceNeeded(city,b,'baking-assistant',b.accountId));assert.equal(worker.jobId,null);
});

test('contract labor is a business expense and taxable worker income exactly once',()=>{
 const city=setup({starter:true,funded:true}),worker=freeWorker(city,'baking'),b=ensureBusiness(city,'bakery',{worker:false});b.inventory.trigo=12;b.inventory.pao=0;
 const expenses=b.totalExpenses,income=worker.fiscalIncome?.income||0,job=createServiceOrder(city.gigs,b.accountId,b.id,'baking-assistant');assert(job);
 job.progress=10;job.contributions={[worker.id]:10};city.gigs.cancel(job,'fim da demanda');const earned=Math.floor(job.fee*10/job.required);
 assert.equal(b.totalExpenses,expenses+earned);assert.equal(worker.fiscalIncome.income,income+earned);city.gigs.cancel(job);assert.equal(b.totalExpenses,expenses+earned);
});

test('household laundry works at occupied homes that are not active businesses',()=>{
 const city=setup(),resident=city.citizens.find(c=>city.society.isAdult(c)&&city.housing.home(c)),home=city.housing.home(resident),b=city.building(home.buildingId);b.active=false;
 resident.wardrobe[0].dirt=60;const job=createServiceOrder(city.gigs,resident.accountId,b.id,'laundry');assert(job,'residential active:false must not disable household services');
 assert.equal(job.payerAccountId,resident.accountId);assert.equal(job.serviceEffect,'laundry');
});

test('elder care normalizes the default recipient before reserving the service',()=>{
 const city=setup(),elder=city.citizens.find(c=>city.society.isAdult(c)&&city.housing.home(c)),home=city.housing.home(elder),b=city.building(home.buildingId);
 city.minute=541;city.syncClock();elder.initialAge=70;elder.bornAt=city.minute;elder._ageValue=null;city.minute++;city.syncClock();elder.path=[];elder.indoorLocation=null;elder.entity.x=b.door.x;elder.entity.y=b.door.y;for(const key of Object.keys(elder.needs))elder.needs[key]=90;elder.needs.social=40;
 const job=createServiceOrder(city.gigs,elder.accountId,b.id,'elder-care');assert(job);assert.equal(job.beneficiaryId,elder.id);
});
