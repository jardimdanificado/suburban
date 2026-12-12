// Short, local visual reactions to completed simulation events. Never changes city state.
import {createCityEventEffectField} from './city_event_effect_field.js?v=event-scene-2';
import {dynamicEventCues,CityEventDynamicObserver} from './city_event_effect_triggers.js?v=event-dynamics-1';
import {surfaceElevation} from './city_terrain.js?v=entrance-retaining-clearance-1';
import {CITY_FLOOR_HEIGHT} from './city_building_geometry.js';
import {roomFurniture} from './city_furniture_catalog.js';
import {farmCells} from './city_farm_layout.js';

const MAX_EVENTS_PER_FRAME=128,MAX_CUES_PER_FRAME=8,MAX_EVENT_AGE=60;
const COOLDOWN={coins:2.4,music:4,feast:5,confetti:3,streamers:3,fireworks:6,harvest:5,baking:7,delivery:4,repair:4,gardening:5,laundry:5,cleaning:4,recycling:7,art:4,research:5,combat:0,damage:0,friendship:6,love:6,poop:4,sleep:4};
const PRIORITY={damage:8,combat:7,fireworks:6,love:5,friendship:5,art:5,research:5,harvest:4,delivery:4,repair:4,gardening:4,cleaning:4,poop:4,feast:5,confetti:4,streamers:3,baking:2,laundry:2,recycling:2,music:2,coins:1,sleep:0};
Object.assign(COOLDOWN,{breakdown:8,braking:2,pothole:3,'pipe-burst':8,'electrical-fault':6,construction:5,demolition:5,'machine-jam':6,'burnt-food':8,'pressure-cooker':7,sneeze:5,fright:3,slip:3,dizzy:5,'water-exit':5,breakage:3,argument:6,goal:2});
Object.assign(PRIORITY,{breakdown:5,braking:4,pothole:2,'pipe-burst':7,'electrical-fault':6,construction:4,demolition:6,'machine-jam':4,'burnt-food':5,'pressure-cooker':2,sneeze:1,fright:7,slip:7,dizzy:4,'water-exit':3,breakage:5,argument:4,goal:5});
const FRIEND_LEVEL={known:0,friend:1,close:2,confidant:3};
const dataFor=event=>event.data||event,actionFor=event=>{const data=dataFor(event);return data.action||data.kind||event.kind;};
const finitePoint=point=>Number.isFinite(point?.x)&&Number.isFinite(point?.y);

function buildingForEvent(city,event,data){
  const id=data.buildingId??data.toBuildingId??data.fromBuildingId??event.buildingId??event.buildingIds?.[0];
  const building=city.building?.(id);
  return building&&!building.entity?.destroyed?building:null;
}
function buildingPoint(building){
  if(finitePoint(building?.door))return building.door;
  const entity=building?.entity;
  return finitePoint(entity)?{x:entity.x+(building.width||1)/2,y:entity.y+(building.depth||1)+.4}:null;
}
function cue(kind,point,key,event){
  if(!finitePoint(point))return null;
  const effect={kind,x:point.x,y:point.y,key:`${kind}:${key}`,seed:event.id};
  if(Number.isFinite(point.height)||Number.isFinite(point.z))effect.height=Number.isFinite(point.height)?point.height:point.z;
  return effect;
}
function unitFor(city,building,id){
  if(!building||id==null)return null;
  const unit=building.units?.find(unit=>unit.id===id)??city.units?.get?.(id);
  return unit&&(unit.buildingId==null||unit.buildingId===building.id)?unit:null;
}
function unitPoint(building,unit,scenePoint,point){
  if(!unit||!finitePoint(building?.entity))return null;
  const at=point??{x:building.entity.x+unit.x+.5,y:building.entity.y+unit.y+.5,z:(unit.z||0)*CITY_FLOOR_HEIGHT};
  if(!finitePoint(at))return null;
  if(building.constructionKind==='open-air')return at;
  return scenePoint?.({buildingId:building.id,unitId:unit.id,floor:unit.z||0,roomType:unit.roomType},at)??null;
}
function productionPoint(city,building,kind,scenePoint){
  if(kind==='harvest'){
    const cells=building.units?farmCells(building):[];
    // The worker still occupies the last harvested cell when the batch completes.
    const active=cells.find(unit=>unit.farmWorkerId!=null&&citizen(city,unit.farmWorkerId)?.workCell?.unitId===unit.id);
    for(const unit of active?[active]:cells){const point=unitPoint(building,unit,scenePoint);if(point)return point;}
    return null;
  }
  const types={baking:['stove'],laundry:['washer'],recycling:['press'],research:['desk','lab']}[kind];
  for(const unit of building.units||[]){
    if(!['workspace','office','laundry'].includes(unit.roomType))continue;
    const source=roomFurniture(building,unit).find(item=>types.includes(item.type));
    if(!source)continue;
    const point=unitPoint(building,unit,scenePoint,{x:building.entity.x+source.x,y:building.entity.y+source.y,z:(unit.z||0)*CITY_FLOOR_HEIGHT});
    if(point)return point;
  }
  return null;
}
function sanitationPoint(city,building,unitId,scenePoint,point){
  const unit=unitFor(city,building,unitId);
  if(!unit)return null;
  const source=roomFurniture(building,unit).find(item=>item.type==='toilet');
  return unitPoint(building,unit,scenePoint,point??(source?{x:building.entity.x+source.x,y:building.entity.y+source.y,z:(unit.z||0)*CITY_FLOOR_HEIGHT}:undefined));
}
function gigPoint(city,building,job,event,data,scenePoint){
  if(!job)return null;
  if(job.artworkSupport?.kind==='skybridge')return job.point;
  const support=job.artworkSupport,unit=unitFor(city,building,support?.unitId??job.unitId);
  if(support?.kind==='roof-terrace')return scenePoint?.({...support,roomType:'roof_terrace'},job.point)??null;
  const worker=citizen(city,job.completedBy??job.workerId??event.citizenIds?.[0]??data.citizenIds?.[0]);
  if(job.scope==='interior'||unit){
    const location=worker?.indoorLocation;
    if(location?.buildingId===building.id&&(job.unitId==null||location.unitId===job.unitId))return personPoint(worker,scenePoint);
    return unitPoint(building,unit,scenePoint,job.point);
  }
  return job.point??(outdoorPerson(worker)?personPoint(worker,scenePoint):null);
}
function citizen(city,id){
  if(id==null)return null;
  const indexed=city.society?.citizensById?.get?.(id)??city.accounts?.get?.(`citizen:${id}`);
  const person=indexed?.entity?indexed:city.citizens?.find(person=>person.id===id);
  return person&&!person.entity?.destroyed?person:null;
}
function outdoorPerson(person){return person&&!person.indoorLocation&&finitePoint(person.entity);}
function personPoint(person,scenePoint){
  if(!person)return null;
  if(person.indoorLocation)return scenePoint?.(person.indoorLocation,person.indoorLocation.position)??null;
  return outdoorPerson(person)?{x:person.entity.x,y:person.entity.y,height:Number.isFinite(person.skybridgeZ)?person.skybridgeZ:0}:null;
}
function socialPoint(city,event,data,scenePoint){
  const first=citizen(city,data.actorId??data.observerId??event.citizenIds?.[0]);
  const second=citizen(city,data.targetId??event.citizenIds?.[1]);
  const a=personPoint(first,scenePoint),b=personPoint(second,scenePoint);
  if(!finitePoint(a)||!finitePoint(b)||Math.hypot(a.x-b.x,a.y-b.y)>4)return null;
  if((first.indoorLocation?.buildingId??null)!==(second.indoorLocation?.buildingId??null))return null;
  const firstHeight=a.height||0,secondHeight=b.height||0;
  if(Math.abs(firstHeight-secondHeight)>.3)return null;
  return {point:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},height:(firstHeight+secondHeight)/2,key:[first.id,second.id].sort((a,b)=>a-b).join(':')};
}
function shipmentFor(city,data){return city.logistics?.shipments?.find(shipment=>shipment.id===data.shipmentId);}
function artworkFor(city,data){return city.justice?.art?.find(piece=>piece.id===data.artId);}
function milestoneKey(city,event){
  const data=dataFor(event),action=actionFor(event);
  if(action==='harvest'&&data.crop!=null&&data.buildingId!=null)return 'first-harvest';
  if(action==='shipment-delivered'||action==='import-delivered'){
    const shipment=shipmentFor(city,data);return !shipment?undefined:shipment.carrierId!=null?`first-delivery:${shipment.carrierId}`:null;
  }
  if(action==='art-installed'){
    const piece=artworkFor(city,data);return !piece?undefined:piece.creatorId!=null?`first-art:${piece.creatorId}`:null;
  }
  return null;
}
function legacyEventCues(city,event,scenePoint){
  const data=dataFor(event),action=actionFor(event);
  if(action==='combat-injury'){
    if(!(Number.isFinite(data.damage)&&data.damage>0))return [];
    const record=city.justice?.cases?.find(record=>record.id===data.caseId);
    const target=citizen(city,record?.victimId??event.citizenIds?.[1]);
    const at=record?.scene?.buildingId!=null?record.position??record.details?.position:record?.details?.position??record?.position;
    const point=record?.scene?.buildingId!=null?scenePoint?.(record.scene,at):
      finitePoint(at)?at:personPoint(target,scenePoint);
    if(!record&&target?.indoorLocation&&!point)return [];
    const impact=cue('combat',point,`hit:${event.id}`,event),damage=cue('damage',point,`hit:${event.id}`,event);
    if(damage)damage.amount=data.damage;
    const height=Number.isFinite(point?.height)?point.height:Number.isFinite(record?.scene?.height)?record.scene.height:Number.isFinite(target?.skybridgeZ)?target.skybridgeZ:0;
    if(impact)impact.height=height;if(damage)damage.height=height;
    return [impact,damage];
  }
  const friendship=action==='personal-bond-changed'&&(FRIEND_LEVEL[data.status]||0)>(FRIEND_LEVEL[data.previous]||0)||
    ['friendship','reconciliation','praise','gift','food-shared','support'].includes(action);
  const love=['flirt','partnership'].includes(action)||action==='proposal'&&data.accepted===true;
  if(friendship||love){
    const pair=socialPoint(city,event,data,scenePoint);
    const effect=pair?cue(love?'love':'friendship',pair.point,pair.key,event):null;
    if(effect)effect.height=pair.height;
    return [effect];
  }
  if(action==='feces-incident'){
    if(data.scope==='building')return [];
    return [cue('poop',data,`cell:${Math.floor(data.x)}:${Math.floor(data.y)}`,event)];
  }
  if(action==='toilet-use'){
    const facility=city.sanitation?.facilities?.get?.(data.facilityId),building=city.building?.(facility?.buildingId);
    if(!building||building.entity?.destroyed)return [];
    const person=citizen(city,event.citizenIds?.[0]),point=person?.indoorLocation?.buildingId===building.id?personPoint(person,scenePoint):
      sanitationPoint(city,building,facility.unitId,scenePoint);
    const effect=cue('poop',point,`facility:${facility.id}`,event);
    if(effect&&Number.isFinite(point?.height))effect.height=point.height;
    return [effect];
  }
  if(action==='shipment-delivered'||action==='import-delivered'){
    const shipment=shipmentFor(city,data),buyer=shipment?.buyer;
    if(!shipment||shipment.status!=='delivered'||buyer?.entity?.destroyed)return [];
    const point=buyer?.door??shipment.position;
    return [cue('delivery',point,`drop:${buyer?.id??`${point?.x}:${point?.y}`}`,event)];
  }
  if(action==='art-installed'){
    const piece=artworkFor(city,data);
    if(!piece||piece.entity?.destroyed)return [];
    const rooftop=piece.support?.kind==='roof-terrace';
    const location=rooftop?{...piece.scene,roomType:'roof_terrace'}:piece.scene;
    const at=rooftop&&finitePoint(piece.support.position)?piece.support.position:piece.entity??piece;
    const point=piece.scene?.buildingId!=null?scenePoint?.(location,at):at;
    const effect=cue('art',point,`art:${piece.id}`,event);
    if(effect){effect.variant=['statue','monument','vase'].includes(piece.kind)?'sculpture':'painting';effect.height=point?.height??piece.scene?.height??0;}
    return [effect];
  }
  if(action==='gig-completed'){
    const kind=({repair:'repair','equipment-repair':'repair',gardening:'gardening',cleaning:'cleaning','public-cleaning':'cleaning','art-cleaning':'cleaning'})[data.service];
    if(!kind)return [];
    const job=city.gigs?.jobs?.find(job=>job.id===data.gigId),building=buildingForEvent(city,event,data);
    if(!building)return [];
    return [cue(kind,gigPoint(city,building,job,event,data,scenePoint),`building:${building.id}`,event)];
  }
  if(action==='cleaning-completed'||action==='feces-cleaned'){
    const job=city.sanitation?.jobs?.find(job=>job.id===data.jobId);
    const facility=city.sanitation?.facilities?.get?.(data.facilityId);
    const building=city.building?.(data.buildingId??job?.buildingId??facility?.buildingId);
    if(building?.entity?.destroyed)return [];
    const point=job?.scope==='street'?job.door??job.point:sanitationPoint(city,building,job?.unitId??facility?.unitId,scenePoint,job?.point);
    return [cue('cleaning',point,`place:${point?.x}:${point?.y}`,event)];
  }
  let localKind=null;
  if(action==='harvest'&&data.crop!=null&&data.buildingId!=null)localKind='harvest';
  else if(action==='baking'&&event.kind==='production'&&data.quantity>0)localKind='baking';
  else if(['clothes-laundered','thrift-garment-cleaned'].includes(action))localKind='laundry';
  else if(action==='research-service-completed')localKind='research';
  else if(event.kind==='production'&&data.good==='pedra'&&data.waste>0&&data.quantity>0)localKind='recycling';
  if(localKind){
    const building=buildingForEvent(city,event,data);if(!building)return [];
    const effect=cue(localKind,productionPoint(city,building,localKind,scenePoint),`building:${building.id}`,event);
    if(effect&&localKind==='harvest')effect.crop=data.crop;
    else if(effect)effect.sourceHeight=localKind==='baking'||localKind==='research'?.55:.35;
    return [effect];
  }
  if(action==='street-markets-opened'){
    return (data.markets||[]).filter(site=>site.vendorIds?.length).map(site=>{
      const market=city.economy?.streetMarkets?.find(market=>market.id===site.id);
      const vendor=market?.vendors?.find(vendor=>site.vendorIds.includes(vendor.businessId)&&finitePoint(vendor.position));
      const effect=cue('feast',vendor?.position,`market:${site.id}`,event);
      if(effect)effect.sourceHeight=.85;
      return effect;
    });
  }
  if(action==='election-completed'){
    const hall=city.buildings?.find(building=>building.type==='townhall'&&!building.entity?.destroyed);
    const effect=cue('fireworks',buildingPoint(hall),'townhall',event);
    const color=data.partyId==null?null:city.politics?.party?.(data.partyId)?.flag?.background;
    if(effect&&typeof color==='string'&&/^#[\da-f]{6}$/i.test(color))effect.color=parseInt(color.slice(1),16);
    return [effect];
  }
  const kind=event.kind==='sale'&&(data.amount??event.amount)>0?'coins':
    action==='business-founded'?'streamers':
    event.kind==='service'&&['leisure','social'].includes(data.service)?'music':null;
  if(!kind)return [];
  const building=buildingForEvent(city,event,data);
  if(!building)return [];
  if(kind==='music'&&!['theater','leisure'].includes(building.type))return [];
  let point=buildingPoint(building),key=`building:${building.id}`;
  if(data.marketId!=null){
    const site=city.economy?.streetMarkets?.find(site=>site.id===data.marketId);
    const vendor=site?.vendors?.find(vendor=>vendor.businessId===building.id);
    // A missing/closed stall must not redirect an old sale back to the shop.
    if(!finitePoint(vendor?.position))return [];
    point=vendor.position;key=`market:${data.marketId}:${building.id}`;
  }
  return [cue(kind,point,key,event)];
}

function eventCues(city,event,scenePoint){
  return [...legacyEventCues(city,event,scenePoint),...(dynamicEventCues(city,event,scenePoint)||[])];
}

export class CityEventEffectTracker {
  constructor(){this.city=null;this.history=null;this.lastId=0;this.minute=0;this.time=0;this.cooldowns=new Map();this.firsts=new Set();this.firstsKnown=false;this.sleepers=new Map();this.sleepCursor=0;this.sleepTime=0;}
  collect(city,dt=0,inView=()=>true,scenePoint){
    this.time+=Number.isFinite(dt)?Math.max(0,Math.min(.1,dt)):0;
    const history=city?.history,entries=history?.entries||[],lastId=entries.at(-1)?.id||0;
    const reset=this.city!==city||this.history!==history||city?.minute<this.minute||lastId<this.lastId;
    this.minute=city?.minute??0;
    if(reset){
      this.city=city;this.history=history;this.lastId=lastId;this.cooldowns.clear();this.firsts.clear();this.sleepers.clear();this.sleepCursor=0;this.sleepTime=0;
      this.firstsKnown=!!history&&!history.dropped&&(entries.length?entries[0].id===1:(history.nextId??1)===1);
      if(this.firstsKnown)for(let i=0;i<entries.length;i++){
        const key=milestoneKey(city,entries[i]);
        if(entries[i].id!==i+1||key===undefined){this.firstsKnown=false;break;}
        if(key)this.firsts.add(key);
      }
      return {reset:true,cues:[]};
    }
    if(lastId===this.lastId)return {reset:false,cues:[]};
    // IDs are monotonic, including after journal pruning and worker snapshots.
    let lo=0,hi=entries.length;
    while(lo<hi){const mid=(lo+hi)>>>1;if(entries[mid].id<=this.lastId)lo=mid+1;else hi=mid;}
    const start=Math.max(lo,entries.length-MAX_EVENTS_PER_FRAME),candidates=new Map(),cues=[],milestones=new Set();
    // A skipped journal segment cannot prove that a later event is a first achievement.
    if(start>lo||entries[start]?.id!==this.lastId+1)this.firstsKnown=false;
    if(this.firstsKnown)for(let i=start;i<entries.length;i++){
      const key=milestoneKey(city,entries[i]);
      if(i>start&&entries[i].id!==entries[i-1].id+1||key===undefined){this.firstsKnown=false;milestones.clear();break;}
      if(key&&!this.firsts.has(key)){this.firsts.add(key);milestones.add(entries[i].id);}
    }
    this.lastId=lastId;
    for(const [key,until]of this.cooldowns)if(until<=this.time)this.cooldowns.delete(key);
    // Keep major celebrations visible even when many shops sell in the same frame.
    for(let i=entries.length-1;i>=start;i--){
      const event=entries[i],age=this.minute-event.minute;
      if(!Number.isFinite(age)||age<0||age>MAX_EVENT_AGE)continue;
      for(const candidate of eventCues(city,event,scenePoint)){
        if(!candidate||!inView(candidate.x,candidate.y)||this.cooldowns.has(candidate.key))continue;
        if(milestones.has(event.id))candidate.milestone=true;
        const existing=candidates.get(candidate.key);
        if(existing&&(!candidate.milestone||existing.milestone))continue;
        candidates.set(candidate.key,candidate);
      }
    }
    // Excess events are consumed, never queued for playback after camera movement.
    for(const candidate of [...candidates.values()].sort((a,b)=>PRIORITY[b.kind]-PRIORITY[a.kind])){
      if(COOLDOWN[candidate.kind]>0)this.cooldowns.set(candidate.key,this.time+COOLDOWN[candidate.kind]);cues.push(candidate);
      if(cues.length===MAX_CUES_PER_FRAME)break;
    }
    return {reset:false,cues};
  }
  collectSleep(city,dt=0,inView=()=>true,budget=2){
    const eligible=person=>person&&!person.entity?.destroyed&&person.task==='energy'&&person.sleep?.active&&!person.homeUnitId&&person.targetId==null&&!person.indoorLocation&&!person.path?.length&&finitePoint(person.entity);
    const activeIds=new Set(),running=Number.isFinite(dt)&&dt>0;
    if(running)this.sleepTime+=Math.min(.1,dt);
    // Recheck only the few active sleepers every frame, so waking removes Zs immediately.
    for(const [id,state]of this.sleepers){
      const person=city.society?.citizensById?.get?.(id)??(city.citizens?.[state.index]?.id===id?city.citizens[state.index]:null);
      if(!eligible(person)||!inView(person.entity.x,person.entity.y)||Math.hypot(person.entity.x-state.x,person.entity.y-state.y)>.1||state.until<=this.sleepTime)this.sleepers.delete(id);
      else activeIds.add(id);
    }
    if(!running)return {cues:[],activeIds};
    const people=city?.citizens||[],cues=[],count=Math.min(128,people.length);
    for(let i=0;i<count;i++){
      if(!people.length)break;
      const index=this.sleepCursor++%people.length,person=people[index];
      if(!eligible(person)||!inView(person.entity.x,person.entity.y))continue;
      if(this.sleepers.has(person.id)||this.sleepers.size>=4||cues.length>=Math.max(0,budget))continue;
      const state={x:person.entity.x,y:person.entity.y,index,until:this.sleepTime+COOLDOWN.sleep};
      this.sleepers.set(person.id,state);activeIds.add(person.id);
      const effect=cue('sleep',person.entity,`citizen:${person.id}`,{id:`sleep:${person.id}:${Math.floor(this.sleepTime*12)}`});
      effect.citizenId=person.id;cues.push(effect);
    }
    return {cues,activeIds};
  }
}

export function clearCityEventEffects(renderer){
  renderer.cityEventEffects?.field?.dispose();
  renderer.cityEventEffects=null;
}

export function syncCityEventEffects(renderer,THREE,city,world,dt){
  if(!city?.history||!world){clearCityEventEffects(renderer);return;}
  const state=renderer.cityEventEffects??={tracker:new CityEventEffectTracker(),observer:new CityEventDynamicObserver(),field:null,world};
  state.observer??=new CityEventDynamicObserver();
  if(state.world!==world){state.field?.clear();state.tracker=new CityEventEffectTracker();state.observer.reset();state.world=world;}
  const inView=(x,y)=>!Number.isFinite(renderer.renderedMinTx)||
    x>=renderer.renderedMinTx-1&&x<=renderer.renderedMaxTx+1&&y>=renderer.renderedMinTy-1&&y<=renderer.renderedMaxTy+1;
  const {reset,cues}=state.tracker.collect(city,dt,inView,renderer.cityEventEffectScenePoint?.bind(renderer));
  if(reset){state.field?.clear();state.observer.reset();}
  const sleep=state.tracker.collectSleep(city,dt,inView,Math.min(2,MAX_CUES_PER_FRAME-cues.length));
  state.field?.clearSleepEffects?.(sleep.activeIds);
  const observed=state.observer.collect(city,dt,inView,renderer.cityEventEffectScenePoint?.bind(renderer),Math.min(2,MAX_CUES_PER_FRAME-cues.length-sleep.cues.length))
    .filter(effect=>(state.tracker.cooldowns.get(effect.key)??0)<=state.tracker.time);
  for(const effect of observed)state.tracker.cooldowns.set(effect.key,state.tracker.time+COOLDOWN[effect.kind]);
  for(const effect of dt>0?[...cues,...sleep.cues,...observed]:[]){
    state.field??=createCityEventEffectField(THREE,renderer.scene,group=>renderer.decorateCityMaterials?.(group));
    state.field.emit({...effect,y:surfaceElevation(world,effect.x,effect.y)+.08+(Number.isFinite(effect.height)?effect.height:0),z:effect.y});
  }
  state.field?.update(dt,renderer.isPerspectiveActive?.()?renderer.fpCamera:renderer.camera);
}
