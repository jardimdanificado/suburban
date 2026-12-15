import {injuryMovementFactor} from './city_injury_effects.js';
import {findActivityRoom,invalidateActivitySearch} from './city_activity_search.js';
import {bodyMovementSpeedFactor} from './city_body_metrics.js?v=citizen-access-1';
import {furnitureInteraction,roomFurniture} from './city_furniture_catalog.js?v=fast-speeds-1';
import {buildingInteriorEntrance,CITY_FLOOR_HEIGHT} from './city_building_geometry.js?v=banner-placement-2';
import {queueService,stillWaitingForToilet} from './city_service_queue.js?v=fast-speeds-1';
import {interiorRoute,interiorUsePoint} from './city_interior_layout.js?v=route-cache-512-index-1';
// Entity coordinates follow the resident through outdoor and indoor tiles.
// Indoor metadata adds the floor, room and the remaining interior route.
const INDOOR_TASKS=new Set(['school','substance-production','plant-infusion','substance-deposit','work','manage','work-wait','shopping','supplies','job-interview','campaign-media','justice-report','police-oversight','food','water','health','energy','hygiene','toilet','care','caregiving','provisions','workmeal','council-session','construction','clean','informal-service','leisure','social','outdoor_leisure']);
const OUTDOOR_WORK=new Set(['farm','quarry','forestry','fishery','herb_farm','rubber_grove','hunting_lodge','livestock_ranch']);
const STABLE_ROOM_KINDS=Object.freeze({
 school:'service',water:'service',health:'treatment',supplies:'service','job-interview':'service','campaign-media':'service','justice-report':'service',leisure:'service',social:'service',
 energy:'bedroom',care:'bedroom',caregiving:'bedroom','substance-production':'bedroom','plant-infusion':'bedroom','substance-deposit':'bedroom',provisions:'dining',hygiene:'bathroom',
});
const citizenKeys=[];
const citizen=(city,id)=>city.accounts.get(Number.isInteger(id)&&id>=0&&id<65536?(citizenKeys[id]??=`citizen:${id}`):`citizen:${id}`)||city.society.citizen(id);
const indoorCitizenCaches=new WeakMap();
const earlyReservationChecks=new WeakMap();
const roomsByBuilding=new WeakMap(),noRooms=Object.freeze([]);
function roomGroups(b){
 let cache=roomsByBuilding.get(b);
 if(!cache||cache.revision!==(b.layoutRevision||0)||cache.type!==b.type||cache.units!==b.units||cache.length!==b.units.length){
  const rooms=new Map(),serviceFallback=[];
  for(const u of b.units){let group=rooms.get(u.roomType);if(!group)rooms.set(u.roomType,group=[]);group.push(u);if(u.roomType==='workspace'||u.roomType==='office'||b.type==='popular_refectory'&&u.roomType==='dining')serviceFallback.push(u);}
  rooms.set('service-fallback',serviceFallback);
  cache={revision:b.layoutRevision||0,type:b.type,units:b.units,length:b.units.length,rooms};roomsByBuilding.set(b,cache);
 }
 return cache.rooms;
}
function indoorCitizenCache(city){let cache=indoorCitizenCaches.get(city);if(!cache||cache.revision!==city.structureRevision||cache.accounts!==city.accounts){cache={revision:city.structureRevision,accounts:city.accounts,people:[]};indoorCitizenCaches.set(city,cache);}return cache.people;}
const point=(b,u)=>({x:b.entity.x+u.x+.5,y:b.entity.y+u.y+.5,z:u.z*CITY_FLOOR_HEIGHT});
function release(city,c){const id=c.indoorLocation?.targetUnitId||c.indoorLocation?.unitId,u=city.units.get(id);if(u?.activityReservedIds?.includes(c.id)){u.activityReservedIds=u.activityReservedIds.filter(id=>id!==c.id);invalidateActivitySearch(city,u.buildingId);}if(c.workCell?.unitId===id)c.workCell=null;}
function hasActiveReservation(u,c){const location=c.indoorLocation,pending=c.serviceQueue,pendingHere=pending?.unitId===u.id&&pending.buildingId===c.targetId&&pending.kind===c.task;return !c.entity.destroyed&&(pendingHere||location&&!location.exiting&&(location.targetUnitId===u.id||location.unitId===u.id));}
function cleanActivityReservations(city,u){const ids=u.activityReservedIds;if(!ids?.length)return;const people=indoorCitizenCache(city);let reserved=null;for(let i=0;i<ids.length;i++){const id=ids[i],cacheable=Number.isInteger(id)&&id>=0&&id<65536;let other=cacheable?people[id]:undefined;if(!other){other=citizen(city,id);if(other&&cacheable)people[id]=other;}const location=other?.indoorLocation,pending=other?.serviceQueue,pendingHere=pending?.unitId===u.id&&pending.buildingId===other.targetId&&pending.kind===other.task;if(!other||other.entity.destroyed||!pendingHere&&(location?.exiting||(location?.targetUnitId!==u.id&&location?.unitId!==u.id))){reserved??=ids.slice(0,i);continue;}if(reserved)reserved.push(id);}if(reserved){u.activityReservedIds=reserved;invalidateActivitySearch(city,u.buildingId);}}
export function activityCellAvailable(city,u,c,kind){
 if(!u.activityReservedIds?.length){u.activityReservedIds??=[];return true;}
 const ids=u.activityReservedIds;if(ids.includes(c.id)&&hasActiveReservation(u,c)){if(ids.length>1)earlyReservationChecks.set(c,u);return true;}
 const visitor=kind==='service'||kind==='treatment',workers=kind==='workspace'||kind==='office',people=indoorCitizenCache(city);let reserved=null,occupants=0,alreadyReserved=false;
 for(let i=0;i<ids.length;i++){const id=ids[i],cacheable=Number.isInteger(id)&&id>=0&&id<65536;let other=cacheable?people[id]:undefined;if(!other){other=citizen(city,id);if(other&&cacheable)people[id]=other;}const location=other?.indoorLocation,pending=other?.serviceQueue,pendingHere=pending?.unitId===u.id&&pending.buildingId===other.targetId&&pending.kind===other.task;if(!other||other.entity.destroyed||!pendingHere&&(location?.exiting||(location?.targetUnitId!==u.id&&location?.unitId!==u.id))){reserved??=ids.slice(0,i);continue;}if(reserved)reserved.push(id);if(id===c.id)alreadyReserved=true;const type=pendingHere?pending.roomKind:location?.targetRoomType;if(visitor?type!=='workspace'&&type!=='office'&&type!=='dining':workers?type!=='service'&&type!=='treatment':true)occupants++;}
 if(reserved){u.activityReservedIds=reserved;invalidateActivitySearch(city,u.buildingId);}
 const barberChair=kind==='service'&&city.building(u.buildingId)?.type==='barber';
 const capacity=barberChair?1:visitor?4:kind==='bathroom'||kind==='office'?1:kind==='dining'||kind==='plenary'?4:kind==='bedroom'?4:1;
 return alreadyReserved||occupants<capacity;
}
// Preserve the search order while sharing immutable rings between searches.
const entranceRings=Array.from({length:10},(_,radius)=>{
 const offsets=[];for(let dx=-radius;dx<=radius;dx++){const dy=radius-Math.abs(dx);offsets.push([dx,dy]);if(dy)offsets.push([dx,-dy]);}return offsets;
});
function crowdTileKey(city,x,y){return x>=0&&y>=0&&x<city.world?.width&&y<city.world?.height?y*city.world.width+x:`${x},${y}`;}
function leaveEntrance(city,c,occupied=null){
 if(c.playerControlled||c.task||c.path.length||c.conversation||c.deliveryId||c.mobilityTrip)return;
 const x=Math.floor(c.entity.x),y=Math.floor(c.entity.y),taken=occupied||new Set();if(!occupied)for(const other of city.citizens)if(other!==c&&!other.entity.destroyed&&!other.indoorLocation){taken.add(crowdTileKey(city,Math.floor(other.entity.x),Math.floor(other.entity.y)));const goal=other.path?.at(-1);if(goal)taken.add(crowdTileKey(city,Math.floor(goal.x),Math.floor(goal.y)));}
 for(let radius=2;radius<=9;radius++){const offsets=entranceRings[radius];const first=(c.id*13+city.minute)%offsets.length;for(let i=0;i<offsets.length;i++){const [dx,dy]=offsets[(first+i)%offsets.length],px=x+dx,py=y+dy,destination={x:px+.5,y:py+.5};if(taken.has(crowdTileKey(city,px,py))||!city.walkable(px,py))continue;const path=city.findPath(c.entity,destination);if(path?.length){c.path=path;c.task='walk';c.targetId=null;c.action='Saindo da entrada do prédio';taken.add(crowdTileKey(city,px,py));return;}}}
}
export function disperseCrowds(city){
 const groups=new Map();for(const c of city.citizens)if(!c.entity.destroyed&&!c.indoorLocation&&!c.path.length){const key=crowdTileKey(city,Math.floor(c.entity.x),Math.floor(c.entity.y)),people=groups.get(key);if(!people)groups.set(key,c);else if(Array.isArray(people))people.push(c);else groups.set(key,[people,c]);}
 let budget=8,taken=null;for(const people of groups.values())if(Array.isArray(people)&&people.length>2)for(const c of people){if(!budget) return;if(c.playerControlled||c.task||c.conversation||c.deliveryId||c.mobilityTrip||city.urgentNeed(c))continue;if(!taken){taken=new Set();for(const other of city.citizens)if(!other.entity.destroyed&&!other.indoorLocation){taken.add(crowdTileKey(city,Math.floor(other.entity.x),Math.floor(other.entity.y)));const goal=other.path?.at(-1);if(goal)taken.add(crowdTileKey(city,Math.floor(goal.x),Math.floor(goal.y)));}}leaveEntrance(city,c,taken);budget--;}
}

function exit(city,c){
 const s=c.indoorLocation;if(!s)return true;
 for(const fId of [c.hygieneTargetId,c.toiletTargetId]){const f=fId&&city.sanitation?.facilities?.get?.(fId);if(f&&f.occupantId===c.id)f.occupantId=null;}
 const b=city.building(s.buildingId);if(!b||b.entity.destroyed){release(city,c);c.indoorLocation=null;return true;}
 if(b.constructionKind==='open-air'){release(city,c);c.indoorLocation=null;return true;}
 if(!s.exiting){
  const shell=city.building(b.officeTenantOf)||b,door={x:shell.door.x,y:shell.door.y,z:0};
  let path=interiorRoute(shell,s.position||{x:c.entity.x,y:c.entity.y,z:0},door);
  // An interrupted stair step or furniture interaction may lie between graph
  // nodes. Retrace the actual walked tiles when that point has no graph exit.
  if(path===null&&s.trail?.length){const origin=s.trail[0],remaining=Math.hypot(origin.x-door.x,origin.y-door.y,(origin.z||0))<.001?[]:interiorRoute(shell,origin,door);if(remaining!==null)path=[...s.trail.slice().reverse().map(p=>({...p})),...remaining];}
  if(path===null){c.action='Aguardando rota de saída do prédio';return false;}
  release(city,c);delete s.travelRemaining;s.exiting=true;s.phase='leaving';s.roomType='circulation';c.action='Saindo do prédio';s.unitId=null;s.targetUnitId=null;s.path=path;
 }
 if(!s.path.length){c.indoorLocation=null;leaveEntrance(city,c);return true;}return false;
}
function normalizeInterior(city,c){
 const old=c.indoorLocation;if(old&&!old.path){const building=city.building(old.buildingId),unit=city.units.get(old.unitId);old.path=[];old.targetUnitId=old.unitId;old.targetRoomType=old.roomType;old.position=building&&unit?point(building,unit):{x:c.entity.x,y:c.entity.y,z:0};}
 if(old&&!old.phase)old.phase=old.exiting?'leaving':old.path?.length?'walking':'using';
}

// Ordinary room access and special missions retain their validated itinerary.
// Keep the former timing entry point compatible with existing callers.
export function timeInteriorJourney(location){
 // Keep the validated polyline: ordinary access must move just like missions.
 return location;
}
function remainingInteriorRoute(path,position){
 let nearest=null,segment=0,distance=Infinity;
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],dx=b.x-a.x,dy=b.y-a.y,dz=(b.z||0)-(a.z||0),length=dx*dx+dy*dy+dz*dz;
  const t=length?Math.max(0,Math.min(1,((position.x-a.x)*dx+(position.y-a.y)*dy+((position.z||0)-(a.z||0))*dz)/length)):0;
  const point={x:a.x+dx*t,y:a.y+dy*t,z:(a.z||0)+dz*t},d=Math.hypot(point.x-position.x,point.y-position.y,point.z-(position.z||0));
  if(d<distance){nearest=point;segment=i;distance=d;}
 }
 // Rejoin only a nearby validated segment; never cross a room to recover a save.
 return nearest&&distance<=.25?[Object.freeze(nearest),...path.slice(segment)]:null;
}
export function restoreInteriorJourney(city,location){
 if(location.travelRemaining==null||!location.path.length)return;
 const b=city.building(location.buildingId),shell=b&&(city.building(b.officeTenantOf)||b),target=location.path.at(-1);
 let route=shell&&interiorRoute(shell,location.position,target);
 if(route===null){
  // A saved point between walk nodes can select an isolated furniture pocket.
  // Recover its itinerary from the entrance, preserving the saved position.
  const door={...shell.door,z:0};
  if(location.exiting){const entry=interiorRoute(shell,door,location.position);if(entry)route=[...entry.slice(0,-1).reverse(),door];}
  else{const entry=interiorRoute(shell,door,target);if(entry)route=remainingInteriorRoute([door,...entry],location.position);}
 }
 if(!route)return;
 // Old saves retained only a destination. Resume physically from their saved position.
 location.path=route;delete location.travelRemaining;
}
export function advanceCitizenInterior(city,c,minutes=1){
 if(c.emergencyRelief)return;
 const s=c.indoorLocation;if(!s?.path?.length)return;
 if(s.travelRemaining!=null){restoreInteriorJourney(city,s);if(s.travelRemaining!=null)return;}
 s.trail??=[Object.freeze({...s.position})];
 s.phase=s.exiting?'leaving':'walking';
 let distance=Math.max(0,minutes)*injuryMovementFactor(c)*(c.substanceModifiers?.mobility||1)*bodyMovementSpeedFactor(c);
 while(distance>0&&s.path.length){
  const target=s.path[0],p=s.position,dx=target.x-p.x,dy=target.y-p.y,dz=target.z-p.z,len=Math.hypot(dx,dy,dz),d=Math.min(distance,len);
  if(len>0){p.x+=dx/len*d;p.y+=dy/len*d;p.z+=dz/len*d;}distance-=d;
  if(len>d+.00001)break;
  s.path.shift();
  if(!s.exiting){
   // Most trail nodes are several cells away. Only compare distances in the
   // same narrow strip, retaining the original tolerance for stair landings.
   let visited=-1;
   for(let i=0;i<s.trail.length;i++){
    const q=s.trail[i];
    if(Math.abs(q.x-target.x)<.001&&Math.abs(q.y-target.y)<.001&&Math.hypot(q.x-target.x,q.y-target.y,(q.z||0)-(target.z||0))<.001){visited=i;break;}
   }
   if(visited>=0)s.trail.length=visited+1;else s.trail.push(Object.isFrozen(target)?target:Object.freeze({...target}));
  }
 }
 c.entity.x=s.position.x;c.entity.y=s.position.y;
 s.floor=Math.max(0,Math.floor(s.position.z/CITY_FLOOR_HEIGHT+.001));
 if(!s.path.length){if(s.exiting){c.indoorLocation=null;leaveEntrance(city,c);}else{s.unitId=s.targetUnitId;s.roomType=s.targetRoomType;s.arrivedAt=city.minute;s.phase='using';}}
}
export function activityRoomReady(city,c,b,room,kind=room?.roomType||'workspace'){
 normalizeInterior(city,c);
 if(!b||!room||c.entity.destroyed||c.mobilityTrip||c.ridingVehicleId)return false;
 const previous=c.indoorLocation;
 if(previous?.buildingId===b.id&&previous.targetUnitId===room.id&&!previous.exiting&&previous.layoutRevision===(b.layoutRevision||0))return !previous.path.length;
 if(previous?.buildingId!==b.id&&previous&&!exit(city,c))return false;
 if(!activityCellAvailable(city,room,c,kind)){if(['toilet','hygiene'].includes(c.task)){c.task=null;c.toiletTargetId=null;c.hygieneTargetId=null;}c.action=`Aguardando célula de ${kind==='bathroom'?'banheiro':kind==='dining'?'refeitório':'trabalho'} livre`;return false;}
 if(b.constructionKind==='open-air'&&b.type!=='quarry'){
  if(earlyReservationChecks.get(c)===room){cleanActivityReservations(city,room);earlyReservationChecks.delete(c);}
  const target=point(b,room);
  if(!outdoorCellReady(city,c,b,room)){return false;}
  release(city,c);c.indoorLocation={buildingId:b.id,targetUnitId:room.id,unitId:room.id,targetRoomType:kind,roomType:kind,floor:room.z,position:target,path:[],phase:'using',task:c.workMeal?'workmeal':c.task,layoutRevision:b.layoutRevision||0,enteredAt:city.minute,arrivedAt:city.minute,toiletTargetId:c.toiletTargetId};
 }else{
  if(c.path.length)return false;
  if(!previous&&Math.hypot(c.entity.x-b.door.x,c.entity.y-b.door.y)>.75){const path=city.findPath(c.entity,b.door);if(path!==null)c.path=path;return false;}
  const shell=city.building(b.officeTenantOf)||b,entry=!previous?buildingInteriorEntrance(shell):null;
  const from=previous?.buildingId===b.id?previous.position:{x:c.entity.x,y:c.entity.y,z:0};release(city,c);if(earlyReservationChecks.get(c)===room){cleanActivityReservations(city,room);earlyReservationChecks.delete(c);}
  const usedSlots=new Set();for(const [index,id]of (room.activityReservedIds||[]).entries()){if(id===c.id)continue;const other=city.society.citizen(id),assigned=other?.indoorLocation?.furnitureSlot;if(Number.isInteger(assigned))usedSlots.add(assigned);else usedSlots.add(index);}
  let slot=0;while(usedSlots.has(slot)&&slot<8)slot++;const interaction=furnitureInteraction(b,room,kind,slot,c.workMeal?'workmeal':c.task),target=interaction?.point||interiorUsePoint(b,room,kind,slot,c.task),rawPath=interiorRoute(shell,from,target);
  if(rawPath===null){c.action=`Sem rota interna acessível até ${kind}`;return false;}
  const path=!previous&&entry&&!rawPath.length?[entry]:rawPath;
  c.indoorLocation={buildingId:b.id,targetUnitId:room.id,unitId:path.length?null:room.id,targetRoomType:kind,roomType:path.length?'circulation':kind,floor:Math.floor(from.z/CITY_FLOOR_HEIGHT),position:{...from},path,trail:previous?.buildingId===b.id?previous.trail:[Object.freeze({...from})],phase:path.length?'walking':'using',task:c.workMeal?'workmeal':c.task,furnitureId:interaction?.item.id||null,furnitureSlot:slot,layoutRevision:b.layoutRevision||0,enteredAt:previous?.buildingId===b.id?previous.enteredAt:city.minute,toiletTargetId:c.toiletTargetId};

 }
 c.workCell={buildingId:b.id,unitId:room.id,x:room.x,y:room.y,z:room.z,target:point(b,room)};
 if(!room.activityReservedIds.includes(c.id)){room.activityReservedIds.push(c.id);invalidateActivitySearch(city,b.id);}
 if(c.indoorLocation.path.length)c.action=`Indo à célula de ${kind}`;
 return !c.indoorLocation.path.length;
}
export function outdoorCellReady(city,c,b,u,adjacent=false){
 if(c.indoorLocation&&!exit(city,c))return false;
 const target={x:b.entity.x+u.x+.5,y:b.entity.y+u.y+.5};
 let dest=target;
 if(adjacent&&!city.walkable(Math.floor(dest.x),Math.floor(dest.y))){const points=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>({x:target.x+x,y:target.y+y})).filter(p=>city.walkable(Math.floor(p.x),Math.floor(p.y))).sort((a,b)=>Math.hypot(a.x-c.entity.x,a.y-c.entity.y)-Math.hypot(b.x-c.entity.x,b.y-c.entity.y));dest=points.find(p=>city.findPath(c.entity,p)!==null);if(!dest)return false;}
 c.workCell={buildingId:b.id,unitId:u.id??null,x:u.x,y:u.y,z:u.z||0,target:{...dest}};
 if(Math.hypot(c.entity.x-dest.x,c.entity.y-dest.y)<=.15&&!c.path.length)return true;
 if(!c.path.length){const path=city.findPath(c.entity,dest);if(path!==null){c.path=path;if(!path.length||Math.hypot(path.at(-1).x-dest.x,path.at(-1).y-dest.y)>.001)c.path.push({...dest});}}
 c.action='Deslocando-se até a célula de atividade';return false;
}
export function syncCitizenInterior(city,c){
 if(c.emergencyRelief)return true;
 // Most travelers have no indoor state yet. Queues and meetings may still
 // change a route while the citizen is outside.
 if(!c.indoorLocation&&c.task!=='party-meeting'&&!c.workMeal&&
    (!INDOOR_TASKS.has(c.task)||c.path?.length&&!c.serviceQueue))return true;
 if(c.indoorLocation&&hasAssignedRoom(city,c))return !c.indoorLocation.path.length;
 return syncInteriorActivity(city,c);
}
// A resident already walking to a reserved room cannot perform its activity
// yet. The shared sync pass still checks the room after all task decisions.
function hasAssignedRoom(city,c){
 const s=c.indoorLocation,task=c.workMeal?'workmeal':c.task;
 const kind=task==='work'||task==='manage'?(c.role==='councilor'?'office':'workspace'):STABLE_ROOM_KINDS[task];
 if(!kind||s.targetRoomType!==kind||!s.path||!s.phase||s.exiting||s.task!==task||s.buildingId!==c.targetId||
    task==='energy'&&!c.homeUnitId||c.path.length||c.entity.destroyed||c.deliveryId||c.mobilityTrip||c.ridingVehicleId||
    c.mechanicJob||c.forestryJob||c.resourceJob||c.fishingJob||c.paintWorkId||c.washWorkId||s.toiletTargetId!==c.toiletTargetId)return false;
 const site=city.building(s.buildingId);
 return !!site&&site.constructionKind!=='open-air'&&s.layoutRevision===(site.layoutRevision||0)&&city.units.has(s.targetUnitId);
}
function syncInteriorActivity(city,c){
 if(c.task==='party-meeting'&&c.partyMeeting){
  const target=city.society.citizen(c.partyMeeting.targetId);
  if(!target||target.entity.destroyed||target.custody||city.minute>=c.partyMeeting.until||city.urgentNeed(c)){c.task=null;c.targetId=null;c.path=[];c.partyMeeting=null;return exit(city,c);}
  const location=target.indoorLocation,site=location&&city.building(location.buildingId);
  if(c.indoorLocation&&(c.indoorLocation.buildingId!==site?.id||!site))return exit(city,c);
  if(c.path.length)return false;
  if(site){
   const room=city.units.get(location.unitId||location.targetUnitId);
   if(!room||!activityRoomReady(city,c,site,room,room.roomType))return false;
   const own=c.indoorLocation;if(!own||own.exiting||own.path.length)return false;
   if(Math.hypot(own.position.x-location.position.x,own.position.y-location.position.y)<=1.5)return true;
   const destinations=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>({x:location.position.x+x,y:location.position.y+y,z:location.position.z}));
   const path=destinations.map(point=>interiorRoute(city.building(site.officeTenantOf)||site,own.position,point)).find(path=>path!==null);
   if(path===undefined)return false;own.path=path;own.phase=path.length?'walking':'using';return !path.length;
  }
  if(Math.hypot(c.entity.x-target.entity.x,c.entity.y-target.entity.y)>1.5){const path=city.findPath(c.entity,target.entity);if(path!==null)c.path=path;return false;}return true;
 }

 if(c.playerControlled&&c.indoorLocation&&!c.indoorLocation.exiting&&(c.task==='player-enter'||c.task==='player-explore'))return !c.indoorLocation.path?.length;
 if(c.funeralInterior&&c.task==='funeral')return !c.indoorLocation?.path?.length;
 const task=c.workMeal?'workmeal':c.task,s=c.indoorLocation,queued=!!c.serviceQueue&&c.serviceQueue.buildingId===c.targetId&&c.serviceQueue.kind===task;
 // Outdoor field workers cannot have an indoor destination to validate.
 if(!s&&(task==='work'||task==='manage')&&(c.fishingJob||c.forestryJob||c.resourceJob||c.mechanicJob||c.paintWorkId||c.washWorkId))return true;
 // An outdoor citizen with no indoor activity has nothing to release or route.
 // Avoid resolving buildings and construction projects on every movement tick.
 if(!s&&(c.entity.destroyed||c.mobilityTrip||c.ridingVehicleId||c.path.length&&!queued||c.deliveryId||!INDOOR_TASKS.has(task)))return true;
 // Outdoor interview sites have no interior state to synchronize; skip the
 // normalization and room lookup repeated by both task and shared sync passes.
 if(!s&&task==='job-interview'&&city.building(c.targetId)?.constructionKind==='open-air')return true;
 normalizeInterior(city,c);
 if(c.graffitiMission?.surface?.accessPoint&&task==='urban-graffiti')return !s?.path?.length;
 if(task==='police-investigation')return true;
 if(task==='custody-water'&&c.custodyWaterDelivery&&s?.buildingId===c.custodyWaterDelivery.jailId)return !s.exiting&&!s.path.length;
  if(task==='custody'&&c.custody&&s?.buildingId===c.custody.jailId&&s.targetRoomType==='cell'&&!s.exiting)return !s.path.length;
 const fieldWork=(task==='work'||task==='manage')&&(c.mechanicJob||c.fishingJob||c.forestryJob||c.resourceJob||c.paintWorkId||c.washWorkId),targetId=c.workMeal?.siteId??c.targetId,project=task==='construction'?city.development.projects.find(p=>p.id===c.workProjectId):null,b=city.building(project?.service==='expansion'?project.buildingId:targetId),previous=c.indoorLocation,gig=task==='informal-service'?city.gigs?.get(c.informalJobId):null;
 // Open-air employers such as quarries have no interior floor to wait on.
 // Keeping interview candidates outdoors lets the renderer use their actual
 // ground height instead of the site's highest terrain sample.
 if(task==='job-interview'&&b?.constructionKind==='open-air')return previous?exit(city,c):true;
 if(task==='energy'&&!c.homeUnitId&&c.targetId!=null){c.task=null;c.targetId=null;c.path=[];c.action='Procurando um lugar para dormir';return previous?exit(city,c):true;}
 if(task==='toilet'){
  const facility=city.sanitation.facilities.get(c.toiletTargetId);
   const trespass=c.trespassToiletFacilityId===facility?.id&&!c.custody;
   if(!facility||(!trespass&&!city.sanitation.allowed(c,facility))){
   const entrance=b?.officeTenantOf?city.building(b.officeTenantOf):b;if(entrance?.serviceQueue)entrance.serviceQueue=entrance.serviceQueue.filter(q=>q.citizenId!==c.id||q.kind!=='toilet');
   c.task=null;c.targetId=null;c.toiletTargetId=null;c.path=[];c.serviceQueue=null;c.facingTarget=null;city.furniture?.release(c);return previous?exit(city,c):true;
  }
  if(queued&&b&&previous?.targetRoomType==='waiting'&&previous.buildingId===b.id&&!previous.exiting&&
     !c.entity.destroyed&&!c.mobilityTrip&&!c.ridingVehicleId&&!c.deliveryId&&!c.paintWorkId&&!c.serviceQueue.unitId){
   const room=city.units.get(facility.unitId);
   if(room){
    if(stillWaitingForToilet(city,c,b,()=> (!facility.occupantId||facility.occupantId===c.id||city.minute>=facility.busyUntil)&&activityCellAvailable(city,room,c,'bathroom')))return false;
   }
  }
 }
 if(task==='work-wait'&&c.seatId)return exit(city,c);
 if(task==='informal-service'&&!gig)return exit(city,c);
 if(task==='informal-service'&&gig?.artworkSupport?.kind==='skybridge'){
  const support=gig.artworkSupport,site=city.building(support.buildingId),link=(city.skybridgeLinksForRevision?.()||[]).find(item=>item.id===support.linkId);if(!site||site.entity.destroyed||!link){c.task=null;c.informalJobId=null;return exit(city,c);}
  if(support.phase==='returning'||c.skybridgeTransit||c.skybridgeZ>0&&c.skybridgeId===link.id)return true;
  if(previous)return exit(city,c);
  if(Math.hypot(c.entity.x-site.door.x,c.entity.y-site.door.y)>1.5)return false;
  if(!city.beginSkybridgeTransit?.(c,{buildingId:site.id,unitId:support.unitId,linkId:link.id,endpoint:support.endpoint,phase:'entry'})){c.action='Aguardando acesso físico à passarela';return false;}
  return true;
 }
 if(task==='informal-service'&&gig?.artworkSupport?.kind==='roof-terrace'){
  const site=city.building(gig.buildingId);if(!site||site.entity.destroyed){c.task=null;c.informalJobId=null;return exit(city,c);}
  if(previous?.buildingId===site.id&&previous.targetRoomType==='roof_terrace')return !previous.path.length;
  if(previous?.buildingId!==site.id&&previous&&!exit(city,c))return false;
  if(!previous&&Math.hypot(c.entity.x-site.door.x,c.entity.y-site.door.y)>1.5)return false;
  const from=previous?.buildingId===site.id?previous.position:{x:site.door.x,y:site.door.y,z:0};release(city,c);const path=interiorRoute(site,from,gig.point);
  if(path===null){c.action='Sem rota interna acessível até a cobertura da obra';return false;}
  c.indoorLocation={buildingId:site.id,targetUnitId:null,unitId:null,targetRoomType:'roof_terrace',roomType:path.length?'circulation':'roof_terrace',floor:gig.artworkSupport.floor??site.floors-1,position:{...from},path,phase:path.length?'walking':'using',task,layoutRevision:site.layoutRevision||0,enteredAt:previous?.buildingId===site.id?previous.enteredAt:city.minute};return !path.length;
 }
 if(task==='workmeal'&&!city.workMeals.hasFullDiningFloor(b)){c.task=null;c.targetId=null;c.mealTargetId=null;c.mealResume=null;c.path=[];return exit(city,c);}
 if(c.paintWorkId&&previous&&!c.path.length){const job=city.paint.jobs.find(j=>j.id===c.paintWorkId);if(job?.kind==='building'&&job.buildingId===previous.buildingId&&job.status==='painting'&&!previous.exiting)return !previous.path.length;}
 if(c.entity.destroyed){release(city,c);c.indoorLocation=null;return true;}
 if(task==='outdoor_leisure'&&!c.path.length){
  const visit=c.outdoorLeisure,site=city.building(visit?.buildingId),room=city.units.get(visit?.unitId),work=visit?.access==='work'&&(c.jobId===visit.jobId||c.businessIds.includes(visit.jobId))&&!!city.building(visit.jobId);if(!site||!room||!work&&city.housing.home(c)?.buildingId!==site.id){c.task=null;c.outdoorLeisure=null;return exit(city,c);}
  if(previous?.buildingId===site.id&&previous.targetRoomType===visit.kind)return !previous.path.length;
  if(visit.kind==='roof_terrace'){
   if(previous?.buildingId!==site.id&&previous&&!exit(city,c))return false;
   if(!previous&&Math.hypot(c.entity.x-site.door.x,c.entity.y-site.door.y)>1.5)return false;
   release(city,c);const from=previous?.buildingId===site.id?previous.position:{x:site.door.x,y:site.door.y,z:0},path=interiorRoute(site,from,visit.position);
   if(path===null){c.action='Sem rota interna acessível até a cobertura';return false;}
   c.indoorLocation={buildingId:site.id,targetUnitId:null,unitId:null,targetRoomType:visit.kind,roomType:path.length?'circulation':visit.kind,floor:visit.floor??site.floors-1,position:{...from},path,phase:path.length?'walking':'using',task,layoutRevision:site.layoutRevision||0,enteredAt:city.minute};return !path.length;
  }
  if(!activityRoomReady(city,c,site,room,'workspace'))return false;
  const location=c.indoorLocation;invalidateActivitySearch(city,site.id);location.targetRoomType=visit.kind;location.roomType='circulation';location.path=interiorRoute(site,location.position,visit.position);location.unitId=null;
  if(location.path===null){c.action='Sem rota interna acessível até o local de lazer';return false;}location.phase=location.path.length?'walking':'using';
  if(!location.path.length){location.unitId=location.targetUnitId;location.roomType=visit.kind;}return !location.path.length;
 }
 if(c.mobilityTrip||c.ridingVehicleId){return exit(city,c);}
 if(task==='construction'){
  if(project?.service!=='expansion')return exit(city,c);
  // Expansion work owns its destination cell on the existing top floor.
  // Routing it as a public service blocks residential buildings without a counter.
  return !previous?.exiting;
 }
 if(c.path.length&&!queued||c.deliveryId||!INDOOR_TASKS.has(task)||fieldWork||!b||(['work','manage'].includes(task)&&OUTDOOR_WORK.has(b.type)&&!(b.constructionKind==='building'&&(b.type==='farm'||b.officeTenantOf)))||(b.constructionKind==='open-air'&&!['toilet','hygiene','food','workmeal','clean','job-interview','supplies'].includes(task)))return exit(city,c);
 if(previous?.exiting)return false;
 if(task==='food'&&c.servicePaid!==`${b.id}:food`&&!city.economy.mealOffer(b,c)){
  c.task=null;c.targetId=null;c.path=[];c.serviceQueue=null;c.facingTarget=null;c.action='Alimento indisponível neste local; procurando outra opção';return exit(city,c);
 }
 const cleaningJob=task==='clean'?city.sanitation.jobs?.find(j=>j.id===c.cleaningJobId):null;
 const councilMember=task==='council-session'?city.politics.council.members.find(member=>member.citizenId===c.id):null,councilOffice=city.units.get(councilMember?.officeUnitId);
 let kind=task==='informal-service'?(city.units.get(gig.unitId)?.roomType||'workspace'):task==='shopping'&&b.type==='laundromat'?'laundry':task==='clean'&&cleaningJob?.kind==='feces'&&cleaningJob.scope==='building'?(city.units.get(cleaningJob.unitId)?.roomType||'workspace'):['toilet','hygiene','clean'].includes(task)?'bathroom':['food','workmeal','provisions'].includes(task)?'dining':task==='council-session'?(city.politics.council.getChamber().open()||!councilOffice?'plenary':'office'):task==='police-oversight'?'office':['energy','care','caregiving','substance-production','plant-infusion','substance-deposit'].includes(task)?'bedroom':['health'].includes(task)?'treatment':['work','manage','work-wait'].includes(task)?(c.role==='councilor'?'office':'workspace'):'service';
 // Shops serve food purchases at their real sales counter; only a refectory
 // or a building with dining rooms requires a dining seat. Otherwise a market
 // can hold hungry customers forever waiting for a room it will never have.
 if(task==='food'&&b.type!=='popular_refectory'&&!(roomGroups(b).get('dining')||noRooms).length)kind='service';
 if(previous&&!previous.exiting&&previous.buildingId===b.id&&previous.task===task&&previous.targetRoomType===kind&&previous.toiletTargetId===c.toiletTargetId&&previous.layoutRevision===(b.layoutRevision||0)&&city.units.has(previous.targetUnitId))return !previous.path.length;
 let room;
 if(task==='school'){const assigned=city.units.get(c.education?.roomId);if(assigned?.buildingId===b.id&&activityCellAvailable(city,assigned,c,'service'))room=assigned;}
 const pendingRoom=c.serviceQueue?.buildingId===b.id&&c.serviceQueue.kind===task?city.units.get(c.serviceQueue.unitId):null;
 if(pendingRoom&&activityCellAvailable(city,pendingRoom,c,kind))room=pendingRoom;
 if(task==='informal-service')room=city.units.get(gig.unitId);
 if(kind==='office'&&c.councilSession&&councilOffice?.buildingId===b.id)room=councilOffice;
 if(task==='water'&&!room)room=b.units.find(u=>roomFurniture(b,u).some(f=>f.type==='water_cooler')&&activityCellAvailable(city,u,c,'service'));
 if(task==='hygiene')room=city.units.get(city.sanitation.facilities.get(c.hygieneTargetId)?.unitId);
 if(task==='toilet')room=city.units.get(city.sanitation.facilities.get(c.toiletTargetId)?.unitId);
 if(task==='police-oversight'&&!room){const workrooms=roomGroups(b).get('workspace')||noRooms;room=workrooms.find(u=>activityCellAvailable(city,u,c,'workspace'));if(room)kind='workspace';}
 if(task==='clean'){const job=city.sanitation.jobs?.find(j=>j.id===c.cleaningJobId);room=city.units.get(job?.unitId||city.sanitation.facilities.get(job?.facilityId)?.unitId);}
 if(!room&&['energy','care','provisions','hygiene','substance-production','plant-infusion','substance-deposit'].includes(task)){const home=city.housing.home(c);if(home?.buildingId===b.id)room=city.housing.units(home).find(u=>u.roomType===kind);if(!room&&kind==='bedroom')room=city.units.get(c.homeUnitId);}
 if(!room&&task==='provisions'){const homeUnit=city.units.get(c.homeUnitId);if(homeUnit?.buildingId===b.id&&activityCellAvailable(city,homeUnit,c,homeUnit.roomType)){room=homeUnit;kind=homeUnit.roomType;}}
 if(!room&&previous?.buildingId===b.id&&previous.targetRoomType===kind){const assigned=city.units.get(previous.targetUnitId);if(assigned&&activityCellAvailable(city,assigned,c,kind))room=assigned;}
 if(!room){const groups=roomGroups(b),choices=groups.get(kind)||noRooms;room=findActivityRoom(city,c,b,choices,kind,u=>activityCellAvailable(city,u,c,kind));
  if(!choices.length){const fallback=kind==='service'||kind==='treatment'?groups.get('service-fallback'):kind==='bedroom'&&!c.homeUnitId?groups.get('workspace'):kind==='workspace'?groups.get(b.type==='popular_refectory'?'dining':'office'):null;
   if(fallback)room=findActivityRoom(city,c,b,fallback,kind,u=>activityCellAvailable(city,u,c,kind));}}

 if((task==='toilet'||task==='hygiene'||task==='food'||task==='workmeal'||task==='supplies')&&!(previous?.buildingId===b.id&&previous.targetUnitId===room?.id&&previous.targetRoomType===kind)){
  const facility=task==='toilet'?city.sanitation.facilities.get(c.toiletTargetId):task==='hygiene'?city.sanitation.facilities.get(c.hygieneTargetId):null;
  const ready=!!room&&activityCellAvailable(city,room,c,kind)&&(!facility||!facility.occupantId||facility.occupantId===c.id||city.minute>=facility.busyUntil);
  const resource=task==='toilet'?c.toiletTargetId:task==='hygiene'?c.hygieneTargetId:'dining';
  if(!queueService(city,c,b,task,resource,ready,room,kind))return false;
 }
 if((b.constructionKind!=='open-air'||['job-interview'].includes(task))&&['school','work','manage','health','water','shopping','job-interview','campaign-media','justice-report','vote','council-session'].includes(task)&&(!room||c.serviceQueue?.buildingId===b.id&&c.serviceQueue.kind===task)){
  if(!queueService(city,c,b,task,`room:${kind}`,!!room&&activityCellAvailable(city,room,c,kind),room,kind))return false;
 }
 if(!room){
  // A full public shelter must not leave a homeless person waiting forever
  // while exhaustion keeps rising. They can still sleep outdoors, at a cost.
  if(task==='energy'&&!c.homeUnitId){c.sleepWaitingSince??=city.minute;if(city.minute-c.sleepWaitingSince>=30){c.sleepWaitingSince=null;c.targetId=null;c.path=[];c.action='Sem vaga para dormir; buscando descanso na rua';return exit(city,c);}}
  if(b.constructionKind!=='open-air'&&!previous){const entry=buildingInteriorEntrance(b);if(entry&&Math.hypot(c.entity.x-b.door.x,c.entity.y-b.door.y)>.75){if(!c.path.length){const path=city.findPath(c.entity,b.door);if(path!==null)c.path=path;}c.action='Indo para a fila dentro da entrada';return false;}if(entry){const from={x:c.entity.x,y:c.entity.y,z:0},path=interiorRoute(b,from,entry);if(path!==null)c.indoorLocation={buildingId:b.id,targetUnitId:null,unitId:null,roomType:'circulation',targetRoomType:'waiting',floor:0,position:from,path,phase:path.length?'walking':'waiting',queueSlot:'inside-door',task,layoutRevision:b.layoutRevision||0,enteredAt:city.minute};}}
  c.action=task==='job-interview'?'Aguardando a seleção no local combinado':`Aguardando célula de ${kind} disponível`;return false;
 }
 if(task==='energy')c.sleepWaitingSince=null;
 return activityRoomReady(city,c,b,room,kind);
}

export function workCellReady(city,c,b){
 const assigned=city.units.get(c.workCell?.unitId),valid=u=>u?.buildingId===b.id&&(['workspace','office','plenary'].includes(u.roomType)||b.type==='popular_refectory'&&u.roomType==='dining'),kind=u=>u.roomType==='dining'?'workspace':u.roomType;
 let room=valid(assigned)?assigned:b.units.find(u=>valid(u)&&activityCellAvailable(city,u,c,kind(u)));
 if(b.constructionKind!=='open-air'&&room&&c.indoorLocation?.unitId===room.id&&!c.indoorLocation.path?.length){
  if(c.nextWorkBuildingId!==b.id){c.nextWorkBuildingId=b.id;c.nextWorkRotationAt=city.minute+30+c.id%31;}
  else c.nextWorkRotationAt??=city.minute+30+c.id%31;
  if(city.minute>=c.nextWorkRotationAt){const alternatives=b.units.filter(u=>valid(u)&&u.id!==room.id&&activityCellAvailable(city,u,c,kind(u)));if(alternatives.length)room=alternatives[(c.id+Math.floor(city.minute/60))%alternatives.length];c.nextWorkRotationAt=city.minute+45+c.id%30;}
 }
 if(!room){c.action='Aguardando célula de trabalho livre';return false;}
 if(b.constructionKind==='open-air')return outdoorCellReady(city,c,b,room);
 return activityRoomReady(city,c,b,room,kind(room));
}

// A finished shell must not strand its construction crew on newly blocked
// outdoor tiles. Keep the real indoor position and route everyone to the door.
export function finishBuildingOccupants(city,b){
 if(b.constructionKind==='open-air')return;
 for(const c of city.citizens){if(c.entity.destroyed||c.entity.x<b.entity.x||c.entity.x>=b.entity.x+b.width||c.entity.y<b.entity.y||c.entity.y>=b.entity.y+b.depth)continue;
  const goal=c.path.at(-1),position={x:c.entity.x,y:c.entity.y,z:Math.min(b.floors-1,c.workCell?.z||0)*CITY_FLOOR_HEIGHT};
  if(c.mobilityTrip||c.ridingVehicleId)city.vehicles.releaseTrip(c);
  c.indoorLocation={buildingId:b.id,unitId:null,targetUnitId:null,roomType:'circulation',position,path:interiorRoute(b,position,{x:b.door.x,y:b.door.y,z:0})||[],floor:Math.floor(position.z/CITY_FLOOR_HEIGHT),exiting:true,phase:'leaving',task:c.task,layoutRevision:b.layoutRevision||0};c.workCell=null;
  c.path=goal?city.findPath(c.entity,goal)||[]:[];
 }
 for(const v of city.vehicles.units.values())if(v.active&&!v.scrapped&&v.x>=b.entity.x&&v.x<b.entity.x+b.width&&v.y>=b.entity.y&&v.y<b.entity.y+b.depth){city.vehicles.freeParking(v);v.x=v.entity.x=b.door.x;v.y=v.entity.y=b.door.y;city.vehicles.parkNearby(v,b.door);}
}
