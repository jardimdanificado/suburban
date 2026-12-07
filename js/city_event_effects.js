// Short, local visual reactions to completed simulation events. Never changes city state.
import {createCityEventEffectField} from './city_event_effect_field.js?v=retro-event-polish-2';
import {surfaceElevation} from './city_terrain.js?v=entrance-retaining-clearance-1';

const MAX_EVENTS_PER_FRAME=128,MAX_CUES_PER_FRAME=8,MAX_EVENT_AGE=60;
const COOLDOWN={coins:2.4,music:4,feast:5,confetti:3,streamers:3,fireworks:6};
const PRIORITY={fireworks:6,feast:5,confetti:4,streamers:3,music:2,coins:1};
const finitePoint=point=>Number.isFinite(point?.x)&&Number.isFinite(point?.y);

function buildingForEvent(city,event,data){
  const id=data.buildingId??event.buildingId??event.buildingIds?.[0];
  const building=city.building?.(id);
  return building&&!building.entity?.destroyed?building:null;
}
function buildingPoint(building){
  if(finitePoint(building?.door))return building.door;
  const entity=building?.entity;
  return finitePoint(entity)?{x:entity.x+(building.width||1)/2,y:entity.y+(building.depth||1)+.4}:null;
}
function cue(kind,point,key,event){
  return finitePoint(point)?{kind,x:point.x,y:point.y,key:`${kind}:${key}`,seed:event.id}:null;
}
function eventCues(city,event){
  const data=event.data||event,action=data.action||data.kind||event.kind;
  if(action==='street-markets-opened'){
    return (data.markets||[]).filter(site=>site.vendorIds?.length).map(site=>cue('feast',site,`market:${site.id}`,event));
  }
  if(action==='election-completed'){
    const hall=city.buildings?.find(building=>building.type==='townhall'&&!building.entity?.destroyed);
    return [cue('fireworks',buildingPoint(hall),'townhall',event)];
  }
  const kind=event.kind==='sale'&&(data.amount??event.amount)>0?'coins':
    action==='project-completed'?'confetti':action==='business-founded'?'streamers':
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

export class CityEventEffectTracker {
  constructor(){this.city=null;this.history=null;this.lastId=0;this.minute=0;this.time=0;this.cooldowns=new Map();}
  collect(city,dt=0,inView=()=>true){
    this.time+=Number.isFinite(dt)?Math.max(0,Math.min(.1,dt)):0;
    const history=city?.history,entries=history?.entries||[],lastId=entries.at(-1)?.id||0;
    const reset=this.city!==city||this.history!==history||city?.minute<this.minute||lastId<this.lastId;
    this.minute=city?.minute??0;
    if(reset){
      this.city=city;this.history=history;this.lastId=lastId;this.cooldowns.clear();
      return {reset:true,cues:[]};
    }
    if(lastId===this.lastId)return {reset:false,cues:[]};
    // IDs are monotonic, including after journal pruning and worker snapshots.
    let lo=0,hi=entries.length;
    while(lo<hi){const mid=(lo+hi)>>>1;if(entries[mid].id<=this.lastId)lo=mid+1;else hi=mid;}
    const start=Math.max(lo,entries.length-MAX_EVENTS_PER_FRAME),candidates=new Map(),cues=[];
    this.lastId=lastId;
    for(const [key,until]of this.cooldowns)if(until<=this.time)this.cooldowns.delete(key);
    // Keep major celebrations visible even when many shops sell in the same frame.
    for(let i=entries.length-1;i>=start;i--){
      const event=entries[i],age=this.minute-event.minute;
      if(!Number.isFinite(age)||age<0||age>MAX_EVENT_AGE)continue;
      for(const candidate of eventCues(city,event)){
        if(!candidate||candidates.has(candidate.key)||!inView(candidate.x,candidate.y)||this.cooldowns.has(candidate.key))continue;
        candidates.set(candidate.key,candidate);
      }
    }
    // Excess events are consumed, never queued for playback after camera movement.
    for(const candidate of [...candidates.values()].sort((a,b)=>PRIORITY[b.kind]-PRIORITY[a.kind])){
      this.cooldowns.set(candidate.key,this.time+COOLDOWN[candidate.kind]);cues.push(candidate);
      if(cues.length===MAX_CUES_PER_FRAME)break;
    }
    return {reset:false,cues};
  }
}

export function clearCityEventEffects(renderer){
  renderer.cityEventEffects?.field?.dispose();
  renderer.cityEventEffects=null;
}

export function syncCityEventEffects(renderer,THREE,city,world,dt){
  if(!city?.history||!world){clearCityEventEffects(renderer);return;}
  const state=renderer.cityEventEffects??={tracker:new CityEventEffectTracker(),field:null,world};
  if(state.world!==world){state.field?.clear();state.tracker=new CityEventEffectTracker();state.world=world;}
  const inView=(x,y)=>!Number.isFinite(renderer.renderedMinTx)||
    x>=renderer.renderedMinTx-1&&x<=renderer.renderedMaxTx+1&&y>=renderer.renderedMinTy-1&&y<=renderer.renderedMaxTy+1;
  const {reset,cues}=state.tracker.collect(city,dt,inView);
  if(reset)state.field?.clear();
  for(const effect of cues){
    state.field??=createCityEventEffectField(THREE,renderer.scene,group=>renderer.decorateCityMaterials?.(group));
    state.field.emit({...effect,y:surfaceElevation(world,effect.x,effect.y)+.08,z:effect.y});
  }
  state.field?.update(dt);
}
