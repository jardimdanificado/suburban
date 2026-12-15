import {SLEEP_MINUTES,wantsSleep} from './city_sleep.js';
import {POCKET_RULES} from './city_supplies.js?v=economic-flow-7';

// Runtime scheduling stays out of snapshots. Entries are invalidated by changes
// to the itinerary, job, home, map, or physical condition, and at every hour.
const schedules = new WeakMap();
const reducedCadences = new WeakMap();

function cadenceHash(value){
  let hash=2166136261;
  for(const char of String(value)){hash^=char.charCodeAt(0);hash=Math.imul(hash,16777619);}
  return hash>>>0;
}

export function reducedCadence(city,owner,key,minMinutes,maxMinutes=minMinutes,signature=''){
  if(!city?.fastForward){reducedCadences.get(owner)?.delete(key);return true;}
  const factor=city.fastForward2?2:1;minMinutes*=factor;maxMinutes*=factor;
  let timers=reducedCadences.get(owner);if(!timers)reducedCadences.set(owner,timers=new Map());
  const now=city.minute||0,old=timers.get(key),sig=String(signature);
  if(old&&old.signature!==sig){timers.set(key,{signature:sig,nextAt:now+Math.max(1,minMinutes)});return true;}
  if(!old){const span=Math.max(0,maxMinutes-minMinutes),offset=span?cadenceHash(`${key}:${owner.id??owner.constructor?.name??''}`)%(span+1):0;timers.set(key,{signature:sig,nextAt:now+minMinutes+offset});return true;}
  if(now<old.nextAt)return false;
  const span=Math.max(0,maxMinutes-minMinutes),offset=span?cadenceHash(`${key}:${now}`)%(span+1):0;
  old.nextAt=now+minMinutes+offset;return true;
}
const TRAVEL_TASKS = new Set(['work','manage','leisure','social','walk','energy','food','water','health','hygiene','toilet']);
const ERRANDS = new Set(['provisions','supplies','lake-water','swim-hygiene','swim-leisure','swim-exit','beach_leisure']);
// routeToInterview can first redirect a resident 45 minutes before the slot.
// After departure the last 20 minutes are unconditional for every distance.
function needsInterviewReview(city,c){
  const a=c.career?.pendingInterview;
  return a&&(!city.fastForward||c.task==='job-interview'||a.status!=='análise'||!Number.isFinite(a.interviewAt)||city.minute>=a.interviewAt-45);
}
// Residents on a special assignment need the full minute pass even during travel.
export function needsMinuteAttention(city,c,interviewTrip=false){
  return c.deliveryId||c.cleaningJobId||c.informalJobId||c.conversation||c.workMeal||c.mobilityTrip||
    c.localBoatTrip||c.sharedBoatRide||c.ridingVehicleId||c.fishingJob||c.pregnancy||c.skybridgeTransit||
    c.worldMigrationPending||c.serviceQueue||
    c.custody||c.custodyEscort||c.custodyWaterDelivery||c.funeralBodyId||c.graffitiMission||
    c.policePatrol||c.policeResponse||c.policeInvestigation||c.policeOversight||c.policeAudit||
    c.policeRestitution||c.policeArrestEscort||c.combatFlee||c.forestryJob||c.resourceJob||c.mechanicJob||
    c.paintWorkId||c.washWorkId||c.shoreWashVehicleId||c.workProjectId||c.substanceState?.effects?.length||c.combatInjuries?.length||
    (!interviewTrip&&needsInterviewReview(city,c))||c.emergencyRelief||c.unconsciousUntil>city.minute||c.surrenderedUntil>city.minute||
    city.childrenOf(c.id).length;
}

/** A small deterministic min-heap; equal times retain insertion order. */
export class OccurrenceQueue {
  constructor(){this.heap=[];this.serial=0;}
  schedule(at,value){const entry={at,value,serial:this.serial++},h=this.heap;h.push(entry);let i=h.length-1;while(i){const p=(i-1)>>1;if(!this.before(entry,h[p]))break;h[i]=h[p];i=p;}h[i]=entry;return entry;}
  before(a,b){return a.at<b.at||a.at===b.at&&a.serial<b.serial;}
  takeUntil(at){const out=[],h=this.heap;while(h.length&&h[0].at<=at){out.push(h[0]);const last=h.pop();if(!h.length)break;let i=0;while(i*2+1<h.length){let child=i*2+1;if(child+1<h.length&&this.before(h[child+1],h[child]))child++;if(!this.before(h[child],last))break;h[i]=h[child];i=child;}h[i]=last;}return out;}
}

export function beginFastForwardMinute(city){
  if(!city.fastForward){schedules.delete(city);return;}
  if(!schedules.has(city))schedules.set(city,new WeakMap());
}

// ff skips safe personal passes for four minutes; ff2 widens that event window
// and also time-slices stable idle adults. Needs are integrated on wake.
export function deferFastForwardCitizen(city,c){
  if(!city.fastForward)return false;
  const state=schedules.get(city);if(!state)return false;
  const indoor=c.indoorLocation,path=indoor?.path?.length?indoor.path:c.path,n=c.needs;
  const sleeping=c.task==='energy'&&c.sleep?.active&&!path?.length;
  const appointment=c.career?.pendingInterview;
  const interviewTrip=c.task==='job-interview'&&appointment?.status==='análise'&&Number.isFinite(appointment.interviewAt)&&appointment.submittedAt==null&&appointment.agencyBuildingId===c.targetId&&
    (appointment.departedFor===appointment.interviewAt||city.minute>=appointment.interviewAt-20)&&city.minute<appointment.interviewAt&&
    n.toilet>23&&n.hygiene>21&&!wantsSleep(city,c)&&!city.needsInterviewWash?.(c);
  const errand=path?.length&&(interviewTrip||ERRANDS.has(c.task));
  const traveling=errand||path?.length&&TRAVEL_TASKS.has(c.task);
  const idle=city.fastForward2&&!c.task&&!path?.length&&c.homeUnitId&&city.minute<c._nextTaskAt&&
    !c._retryUrgent&&!c._hygieneRouteAfter&&!c._toiletRouteAfter&&Math.min(n.food,n.water,n.energy,n.hygiene,n.toilet,n.health)>45&&
    c._routineRevision===routineRevision(city,c);
  // Leave enough margin above urgent need thresholds for the next interval.
  const safe=(traveling||sleeping||idle)&&!c.entity.destroyed&&c.initialAge>=18&&
    !(city.detailedInteriorBuildingId!=null&&indoor?.buildingId===city.detailedInteriorBuildingId)&&
    Number.isFinite(n.food+n.water+n.energy+n.hygiene+n.toilet+n.health)&&
    n.food>(city.fastForward2?35:19)&&n.water>(city.fastForward2?35:19)&&
    n.energy>(sleeping?1:city.fastForward2?30:13)&&n.hygiene>11&&n.toilet>(city.fastForward2?30:12)&&n.health>21&&
    !((errand||appointment)&&(c.swimming||c.pocket?.water>0&&n.water<POCKET_RULES.drinkAt+2||
      (c.pocket?.food?.length||c.provisions>0)&&n.food<POCKET_RULES.eatAt+1||city.minute>=c.career?.nextDiscoveryAt&&!indoor))&&
    !needsMinuteAttention(city,c,interviewTrip)&&(city.society?.age?.(c)??c.initialAge)<85;
  if(!safe){state.delete(c);return false;}
  const previous=state.get(c),end=path?.at(-1);
  const swimUntil=c.task==='swim-leisure'||c.task==='swim-hygiene'?c.swimUntil:undefined;
  // Movement consumes the front of the same path. A new endpoint, room or
  // assignment wakes the resident even if its path array was reused.
  if(previous&&city.minute<previous.at&&previous.task===c.task&&previous.sleeping===sleeping&&previous.path===path&&
    previous.endX===end?.x&&previous.endY===end?.y&&previous.endZ===end?.z&&
    previous.targetId===c.targetId&&previous.buildingId===indoor?.buildingId&&previous.unitId===indoor?.targetUnitId&&
    previous.homeUnitId===c.homeUnitId&&previous.jobId===c.jobId&&previous.fastForward2===city.fastForward2&&
    previous.worldRevision===city.world.revision&&previous.structureRevision===city.structureRevision&&
    previous.obstacleRevision===city.obstacleRevision&&previous.nextTaskAt===c._nextTaskAt&&
    previous.routineRevision===c._routineRevision&&previous.appointment===appointment&&previous.interviewAt===appointment?.interviewAt&&
    previous.swimUntil===swimUntil)return true;
  // Expiry and invalidation run a full minute and arm the following check.
  const sleepEnd=sleeping?c.sleep.lastMinute+SLEEP_MINUTES-c.sleep.minutes:Infinity;
  const at=Math.min(city.minute+(city.fastForward2?12:4),Math.floor(city.minute/60+1)*60,sleepEnd,idle?c._nextTaskAt:Infinity,
    appointment?appointment.interviewAt-(interviewTrip?0:45):Infinity,swimUntil??Infinity);
  // Every resident is already visited to check for emergencies and arrivals.
  // Check the deadline there too, without enqueuing another expiry on each wake.
  const entry=previous||{};
  entry.at=at;entry.task=c.task;entry.sleeping=sleeping;entry.path=path;
  entry.endX=end?.x;entry.endY=end?.y;entry.endZ=end?.z;entry.targetId=c.targetId;
  entry.buildingId=indoor?.buildingId;entry.unitId=indoor?.targetUnitId;
  entry.homeUnitId=c.homeUnitId;entry.jobId=c.jobId;entry.fastForward2=city.fastForward2;
  entry.worldRevision=city.world.revision;entry.structureRevision=city.structureRevision;
  entry.obstacleRevision=city.obstacleRevision;entry.nextTaskAt=c._nextTaskAt;entry.routineRevision=c._routineRevision;
  entry.appointment=appointment;entry.interviewAt=appointment?.interviewAt;entry.swimUntil=swimUntil;
  if(!previous)state.set(c,entry);
  return false;
}

// Repeated low-priority searches become a routine, with an hourly wake and
// immediate invalidation on a changed job, home, city structure or urgent need.
// The token is local to a resident and changes when a decision input changes.
// A citizen's business list mutates in place by appending, and any removal
// reassigns a fresh array, so identity plus length detects every change.
const routineRevisions=new WeakMap();
// Only spread unsuccessful discretionary retries. Shifts, school,
// and changes to the resident or the map must still be seen at the boundary.
export function spreadRoutineReview(city,c){
  if(!city.fastForward||city.minute%60||c._nextTaskAt!==city.minute||c._retryUrgent||
     c.jobId||c.businessIds.length||c.role&&c.role!=='citizen'||c.startupProjectId||c.secretaryOffice||c.education?.schoolId||
     c.indoorLocation||c.path.length||c.initialAge<18||c.playerControlled||c._hygieneRouteAfter!=null||c._toiletRouteAfter!=null||
     city.hour===6||city.hour===8||city.hour===17||city.hour===22||needsMinuteAttention(city,c)||wantsSleep(city,c))return false;
  const n=c.needs,delay=c.id%10;
  if(!delay||n.food<73||n.water<66||Math.min(n.energy,n.toilet,n.hygiene,n.health)<50||
     c._routineRevision!==routineRevision(city,c,Math.floor(city.minute/60)-1))return false;
  c._nextTaskAt=city.minute+delay;c._routineRevision=routineRevision(city,c);
  return true;
}
export function routineRevision(city,c,hour=Math.floor(city.minute/60)){
  const jobId=c.jobId,homeUnitId=c.homeUnitId,businessIds=c.businessIds;
  // Position recovery and movement still use the full obstacle revision.
  // Only suppress early retries by idle residents after plant additions.
  const additions=city.fastForward?(city.nature?.plantAdditions||0):0;
  const structure=(city.structureRevision||0)-additions,terrain=city.world.topologyRevision??city.world.revision,obstacles=(city.obstacleRevision||0)-additions;
  const indoor=c.indoorLocation,x=indoor?null:Math.floor(c.entity.x??0),y=indoor?null:Math.floor(c.entity.y??0);
  const buildingId=indoor?.buildingId,unitId=indoor?.unitId;
  const last=routineRevisions.get(c);
  if(last&&last.hour===hour&&last.jobId===jobId&&last.homeUnitId===homeUnitId&&last.businessIds===businessIds&&
    last.businessCount===businessIds.length&&last.structure===structure&&last.terrain===terrain&&last.obstacles===obstacles&&
    last.x===x&&last.y===y&&last.buildingId===buildingId&&last.unitId===unitId)return last.value;
  const value=(last?.value??0)+1;
  routineRevisions.set(c,{value,hour,jobId,homeUnitId,businessIds,businessCount:businessIds.length,
    structure,terrain,obstacles,x,y,buildingId,unitId});
  return value;
}
export function nextRoutineReview(city,c,stable,urgent=false){
  const interval=city.fastForward&&!urgent?(city.fastForward2?(stable?120:40):(stable?60:20)):(stable?30:10);
  // Spread routine retries within the hour. Changes to shifts and services
  // take effect at the hour even for residents with a later retry deadline.
  return Math.min(city.minute+interval+c.id%interval,Math.floor(city.minute/60+1)*60);
}
