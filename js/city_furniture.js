import {cultivateFarmTerrain} from './city_farm_ground.js';
import {furnitureInteraction,roomFurniture} from './city_furniture_catalog.js?v=fast-speeds-1';
import {ROAD_TILES,tileAt,surfaceElevation,terrainWalkable} from './city_terrain.js?v=entrance-retaining-clearance-1';
import {roadRetainingFaces} from './road_terrain_geometry.js?v=stone-road-edge-seam-1';
import {TILE_SAND,TILE_WATER} from './world_gen.js?v=terrain-generation-reset-2-map-default-128';
const BEACH_LEISURE_OCCUPANCY=new WeakMap();
const BEACH_TILE_INDEX=new WeakMap();
const FAILED_LEISURE_ROUTES=new WeakMap();
// Seat validation runs for every seated citizen on every movement minute;
// these module-level sets replace per-call array literals.
const SEAT_TASKS=new Set(['sit','work-wait','food','workmeal','supplies','toilet']);
const BEACH_SEATS=new Set(['beach_chair','beach_ground']);
// Seats are "<benchId>:<slot>" by construction; parsing without split/map
// keeps the per-minute seated pass allocation-free. Same numbers, same NaN
// behavior on malformed input (Number('') is NaN either way).
function seatIdParts(seatId){
 const colon=seatId.indexOf(':');
 return colon<0?[Number(seatId),Number('')]:[Number(seatId.slice(0,colon)),Number(seatId.slice(colon+1))];
}
// Sync runs for every seated citizen each minute. The reservation-index
// fallback references the same index search each call; keeping it inline
// avoids extra lookups in the allocation-free path.
function reservedSeatSlot(u,id){return (u.activityReservedIds||[]).indexOf(id);}
function beachTileChunks(city,cx,cy){
 const world=city.world,width=world.width,height=world.height,revision=world.revision||0;
 let cache=BEACH_TILE_INDEX.get(city);
 if(!cache||cache.world!==world||cache.revision!==revision||cache.width!==width||cache.height!==height)BEACH_TILE_INDEX.set(city,cache={world,revision,width,height,chunks:new Map()});
 const minX=Math.max(0,cx-14),maxX=Math.min(width-1,cx+14),minY=Math.max(0,cy-14),maxY=Math.min(height-1,cy+14),result=[];
 for(let by=Math.floor(minY/32);by<=Math.floor(maxY/32);by++)for(let bx=Math.floor(minX/32);bx<=Math.floor(maxX/32);bx++){
  const key=`${bx},${by}`;let points=cache.chunks.get(key);
  if(!points){points=[];const x0=bx*32,y0=by*32,x1=Math.min(width,x0+32),y1=Math.min(height,y0+32);
   for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(tileAt(world,x,y)===TILE_SAND){let shore=false;for(let dy=-2;dy<=2&&!shore;dy++)for(let dx=-2;dx<=2;dx++)if(Math.abs(dx)+Math.abs(dy)<=2&&tileAt(world,x+dx,y+dy)===TILE_WATER){shore=true;break;}if(shore)points.push({x,y});}
   cache.chunks.set(key,points);
  }
  for(const point of points)if(point.x>=minX&&point.x<=maxX&&point.y>=minY&&point.y<=maxY)result.push(point);
 }
 return result;
}
function beachLeisureOccupancy(furniture){
 const city=furniture.city;let cache=BEACH_LEISURE_OCCUPANCY.get(furniture);if(cache?.minute===city.minute)return cache.byCell;
 const byCell=new Map();for(const citizen of city.citizens)if(citizen.task==='beach_leisure'&&citizen.beachLeisure){const point=citizen.beachLeisure,key=`${Math.floor(point.x/2)},${Math.floor(point.y/2)}`;let group=byCell.get(key);if(!group)byCell.set(key,group=[]);group.push(citizen);}
 BEACH_LEISURE_OCCUPANCY.set(furniture,cache={minute:city.minute,byCell});return byCell;
}
function reserveBeachLeisure(furniture,citizen){
 const point=citizen.beachLeisure,byCell=beachLeisureOccupancy(furniture),key=`${Math.floor(point.x/2)},${Math.floor(point.y/2)}`;let group=byCell.get(key);if(!group)byCell.set(key,group=[]);group.push(citizen);
}
function furnitureFacingAngle(city,furniture){
 const tx=Math.floor(furniture.x),ty=Math.floor(furniture.y),beach=furniture.kind==='beach_chair'||furniture.kind==='beach_ground';
 if(beach){
  for(let radius=1;radius<=12;radius++){
   let nearest=null,nearestDistance=Infinity;
   for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
    if(Math.max(Math.abs(dx),Math.abs(dy))!==radius||tileAt(city.world,tx+dx,ty+dy)!==TILE_WATER)continue;
    const distance=dx*dx+dy*dy;if(distance<nearestDistance){nearestDistance=distance;nearest={x:dx,y:dy};}
   }
   if(nearest)return Math.atan2(nearest.x,nearest.y);
  }
 }
 let nearestRoad=null,nearestRoadDistance=Infinity;
 for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]])if(ROAD_TILES.has(tileAt(city.world,tx+dx,ty+dy))){const distance=dx*dx+dy*dy;if(distance<nearestRoadDistance){nearestRoadDistance=distance;nearestRoad={x:dx,y:dy};}}
 if(nearestRoad){
  const roadX=tx+nearestRoad.x,roadY=ty+nearestRoad.y,wallSide=nearestRoad.x>0?3:nearestRoad.x<0?1:nearestRoad.y>0?0:2;
  const benchGround=surfaceElevation(city.world,furniture.x,furniture.y),faces=roadRetainingFaces(city.world,roadX,roadY),wallAhead=faces.some(face=>face.side===wallSide&&Math.max(face.highA,face.highB)>benchGround+.24);
  return Math.atan2(nearestRoad.x,nearestRoad.y)+(wallAhead?Math.PI:0);
 }
 return Number.isFinite(furniture.angle)?furniture.angle:0;
}
export class CityFurniture{
 constructor(city){this.city=city;this.benches=[];this.nextId=1;this.benchLayoutVersion=6;}
 reconcile(){const city=this.city,candidates=new Map();
  // Saved cities from the earlier layout may have benches sitting on roads.
  // Rebuild that layout once so the new placement rules also fix existing saves.
  if((this.benchLayoutVersion||0)<5){for(const c of city.citizens)if(c.seatId)this.release(c);this.benches=[];this.nextId=1;this.benchLayoutVersion=5;}
  if((this.benchLayoutVersion||0)<6){const beachIds=new Set(this.benches.filter(b=>b.kind==='beach_chair'||b.kind==='beach_ground').map(b=>b.id));for(const c of city.citizens)if(c.seatId&&beachIds.has(Number(c.seatId.split(':')[0]))){this.release(c);if(c.task==='sit'){c.task=null;c.path=[];}}this.benches=this.benches.filter(b=>!beachIds.has(b.id));this.benchLayoutVersion=6;}
  // Streets can be paved beneath a bench after it was placed. Road tiles remain
  // walkable, so walkability alone does not detect that stale placement.
  const removed=new Set(this.benches.filter(b=>{const x=Math.floor(b.x),y=Math.floor(b.y);return !terrainWalkable(city.world,x,y)||city.occupied.has(`${x},${y}`)||city.nature?.tiles?.has(`${x},${y}`)||ROAD_TILES.has(tileAt(city.world,x,y));}).map(b=>b.id));if(removed.size){for(const c of city.citizens)if(c.seatId&&removed.has(Number(c.seatId.split(':')[0]))){this.release(c);c.path=[];if(c.task==='sit')c.task=null;}this.benches=this.benches.filter(b=>!removed.has(b.id));city.obstacleRevision=(city.obstacleRevision||0)+1;}
  for(const bench of this.benches)bench.angle=furnitureFacingAngle(city,bench);
  for(const b of city.buildings)if(b.type==='farm'&&!b.farmSoilReady)cultivateFarmTerrain(city,b);
  for(const b of city.buildings)for(const p of [b.door,...(b.accessPath||[])])candidates.set(`${Math.floor(p.x)},${Math.floor(p.y)}`,p);
  for(const [key,count]of city.traffic)if(count>5){const [x,y]=key.split(',').map(Number);candidates.set(key,{x:x+.5,y:y+.5});}
  const limit=Math.min(128,Math.max(4,Math.ceil(city.citizens.length/12)));if(this.benches.length>=limit){city.nature?.syncGrassFixtures?.();return;}
  for(const p of candidates.values()){
   const rx=Math.floor(p.x),ry=Math.floor(p.y);if(!ROAD_TILES.has(tileAt(city.world,rx,ry)))continue;
   for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const x=rx+dx,y=ry+dy,tile=tileAt(city.world,x,y);
    const occupiedByBuilding=city.buildings.some(b=>x>=b.entity.x&&x<b.entity.x+b.width&&y>=b.entity.y&&y<b.entity.y+b.depth);
    if(tile===TILE_SAND||!city.walkable(x,y)||ROAD_TILES.has(tile)||city.occupied.has(`${x},${y}`)||city.nature?.tiles?.has(`${x},${y}`)||occupiedByBuilding||this.benches.some(b=>Math.hypot(b.x-x-.5,b.y-y-.5)<5)||city.buildings.some(b=>Math.hypot(b.door.x-x-.5,b.door.y-y-.5)<1.5))continue;
    // Keep the complete bench footprint inside this single non-road tile.
    // Fixed benches face the street; beach gear belongs to each visitor.
    const bench={id:this.nextId++,x:x+.5,y:y+.5,angle:Math.atan2(-dx,-dy),kind:'bench',seats:[null,null],builtAt:city.minute};bench.angle=furnitureFacingAngle(city,bench);this.benches.push(bench);city.obstacleRevision=(city.obstacleRevision||0)+1;break;
   }if(this.benches.length>=limit)break;
  }
  city.nature?.syncGrassFixtures?.();
 }
 release(c){if(c.seatId){const [id,slot]=seatIdParts(c.seatId),b=this.benches.find(b=>b.id===id);if(b?.seats[slot]===c.id)b.seats[slot]=null;if(b&&!BEACH_SEATS.has(b.kind)&&c.entity&&Math.hypot(c.entity.x-b.x,c.entity.y-b.y)<.7)c._benchExitPoint=this.seatApproachPoint(b,slot);}c.seatId=null;c.seated=false;c.furnitureUse=null;c.sitStartedAt=null;c.sitUntil=null;}
 claimBench(c,origin=c.entity,maxDistance=14){
  if(c.seatId){const [id,slot]=seatIdParts(c.seatId),bench=this.benches.find(b=>b.id===id);if(bench?.seats[slot]===c.id)return {bench,point:this.seatPoint(bench,slot)};}
  for(const bench of [...this.benches].sort((a,b)=>Math.hypot(a.x-origin.x,a.y-origin.y)-Math.hypot(b.x-origin.x,b.y-origin.y))){if(Math.hypot(bench.x-origin.x,bench.y-origin.y)>maxDistance)continue;
   for(let slot=0;slot<(bench.seats?.length||0);slot++){const who=this.city.society.citizen(bench.seats[slot]);if(who&&!who.entity.destroyed&&who.seatId===`${bench.id}:${slot}`)continue;const approach=this.seatApproachPoint(bench,slot),point=this.seatPoint(bench,slot),path=this.city.findPath(c.entity,approach);if(path===null)continue;
    // Walk to the front of the bench first, then step onto the seat itself so
    // the citizen never teleports onto or off the bench.
    const end=path.at(-1)||c.entity;if(Math.hypot(end.x-approach.x,end.y-approach.y)>.04)path.push({...approach});
    if(Math.hypot(approach.x-point.x,approach.y-point.y)>.04)path.push({...point,benchSeat:true});
    bench.seats[slot]=c.id;c.seatId=`${bench.id}:${slot}`;return {bench,point,path};}
  }return null;
 }
 seatPosePoint(b,slot){const offset=b.kind==='bench'?(slot===0?-.18:.18):0;return {x:b.x+Math.cos(b.angle)*offset,y:b.y-Math.sin(b.angle)*offset};}
 seatApproachPoint(b,slot){const point=this.seatPosePoint(b,slot);return {x:point.x+Math.sin(b.angle)*.72,y:point.y+Math.cos(b.angle)*.72};}
 seatPoint(b,slot){return this.seatPosePoint(b,slot);}
 queueSeat(c,b){const seat=this.claimBench(c,b.door,10);if(!seat)return false;const distance=Math.hypot(c.entity.x-seat.point.x,c.entity.y-seat.point.y);if(distance>.15&&!c.path.length)c.path=seat.path||this.city.findPath(c.entity,seat.point)||[];return true;}
 waitForInputs(c,b,reason='Aguardando matéria-prima'){
  const city=this.city,resume=c.task,seat=this.claimBench(c,c.entity,14);c.workWait={employerId:b.id,resume,retryAt:city.minute+30,reason};c.task='work-wait';c.targetId=b.id;
  if(seat){c.path=seat.path||city.findPath(c.entity,seat.point)||[];c.action='Indo aguardar no banco mais próximo';return true;}
  if(b.constructionKind!=='open-air'){const path=city.findPath(c.entity,b.door);if(path!==null){c.path=path;c.action='Indo aguardar dentro da empresa';return true;}}
  c.task=null;c.workWait=null;return false;
 }
 routeLeisure(c){if(c.needs.leisure>=85)return false;const city=this.city;
  // Leisure is low priority. Stagger the first route searches by citizen ID
  // so a fresh city does not send the whole population through A* at once.
  if(Math.abs(city.minute%5)!==Math.abs(c.id%5))return false;
  const signature=`${Math.floor(c.entity.x)},${Math.floor(c.entity.y)}:${city.world.revision||0}:${city.obstacleRevision||0}:${city.structureRevision||0}:${this.benches.length}`;let failures=FAILED_LEISURE_ROUTES.get(this);if(!failures)FAILED_LEISURE_ROUTES.set(this,failures=new WeakMap());const failed=failures.get(c);if(failed?.signature===signature&&city.minute<failed.retryAt)return false;if(this.routeBeach(c)){failures.delete(c);return true;}const seat=this.claimBench(c,c.entity,10);if(!seat){failures.set(c,{signature,retryAt:city.minute+5});return false;}failures.delete(c);c.task='sit';c.targetId=null;c.path=seat.path||[];c.sitStartedAt=null;c.sitUntil=null;c.action='Indo descansar no banco';return true;}
 routeBeach(c){
  const city=this.city,origin=c.entity,cx=Math.floor(origin.x),cy=Math.floor(origin.y),candidates=[];
  for(const tile of beachTileChunks(city,cx,cy)){
   const {x,y}=tile;if(!city.walkable(x,y)||city.nature?.tiles?.has(`${x},${y}`))continue;
   const point={x:x+.5,y:y+.5},distance=Math.hypot(point.x-origin.x,point.y-origin.y);if(distance>14)continue;
   candidates.push({point,distance});
  }
  if(candidates.length){const beachOccupants=beachLeisureOccupancy(this);for(let i=candidates.length-1;i>=0;i--){const {point}=candidates[i],bx=Math.floor(point.x/2),by=Math.floor(point.y/2);let occupied=false;for(let dy=-1;dy<=1&&!occupied;dy++)for(let dx=-1;dx<=1&&!occupied;dx++)for(const other of beachOccupants.get(`${bx+dx},${by+dy}`)||[])if(other!==c&&other.task==='beach_leisure'&&other.beachLeisure&&Math.hypot(other.beachLeisure.x-point.x,other.beachLeisure.y-point.y)<1.15){occupied=true;break;}if(occupied)candidates.splice(i,1);}}
  candidates.sort((a,b)=>a.distance-b.distance||a.point.y-b.point.y||a.point.x-b.point.x);
  for(const {point}of candidates.slice(0,12)){
   const path=city.findPath(origin,point);if(path===null)continue;const end=path.at(-1)||origin;if(Math.hypot(end.x-point.x,end.y-point.y)>.04)path.push({...point});
   const seed=Math.imul((Number(c.id)||0)+city.minute+31,2654435761)>>>0,options=[
    {kind:'beach_chair',umbrella:true},
    {kind:'beach_chair',umbrella:false},
    {kind:'beach_ground',umbrella:true},
    {kind:'beach_ground',umbrella:false}
   ],setup=options[seed%options.length],variant=(seed>>>4)%8;
   c.beachLeisure={x:point.x,y:point.y,angle:furnitureFacingAngle(city,{...point,kind:setup.kind}),kind:setup.kind,variant,umbrellaStyle:setup.umbrella?(seed>>>9)%8:null,until:city.minute+45};
   c.task='beach_leisure';reserveBeachLeisure(this,c);c.targetId=null;c.path=path;c.action='Indo descansar na praia';return true;
  }
  return false;
 }
 advanceWait(c){const city=this.city,b=city.building(c.workWait?.employerId);if(!b||!b.active||city.minute>=c.workWait.retryAt||city.urgentNeed(c)||city.hour<8||city.hour>=17){this.release(c);c.task=null;c.workWait=null;c.path=[];return;}
  if(c.seatId||c.indoorLocation?.buildingId===b.id&&!c.indoorLocation.path?.length){c.action=c.workWait.reason+(c.seatId?' · sentado no banco':' · dentro da empresa');if(c.jobId===b.id)city.payWage(c,b);}
 }
 syncCitizen(c){
  if(c.emergencyRelief){c.seated=true;c.furnitureUse=null;return;}
  if(c.task!=='beach_leisure'&&c.beachLeisure)c.beachLeisure=null;
  if(c.workWait&&c.task!=='work-wait')c.workWait=null;
  if(c.task==='beach_leisure'&&c.beachLeisure){const beach=c.beachLeisure,arrived=!c.path.length&&Math.hypot(c.entity.x-beach.x,c.entity.y-beach.y)<.2,chair=beach.kind==='beach_chair';c.seated=arrived&&chair;c.furnitureUse=arrived?{id:`beach:${c.id}`,type:beach.kind,label:chair?'Cadeira de praia pessoal':'Descanso na areia',seated:c.seated,pose:chair?'seated':'ground_sit'}:null;c.action=arrived?'Descansando na praia':'Indo montar as coisas na praia';c.facingTarget={x:c.entity.x+Math.sin(beach.angle),y:c.entity.y+Math.cos(beach.angle)};if(arrived&&!chair)this.city.sanitation?.soilCitizen?.(c,'terra',.25,null,'seat');return;}
  if(!c.seatId&&!c.indoorLocation){if(c.seated||c.furnitureUse){c.seated=false;c.furnitureUse=null;}return;}
  if(c.seatId){const allowedTask=SEAT_TASKS.has(c.task),waitingForService=!!c.serviceQueue?.buildingId;if((!allowedTask&&!waitingForService)||c.entity.destroyed){this.release(c);return;}const [id,slot]=seatIdParts(c.seatId),b=this.benches.find(b=>b.id===id),point=b&&this.seatPoint(b,slot);c.seated=!!point&&!c.path.length&&Math.hypot(c.entity.x-point.x,c.entity.y-point.y)<.14;if(c.seated){const beach=BEACH_SEATS.has(b.kind),groundPose=b.kind==='beach_ground'?(b.id%2?'ground_sit':'lying'):null;c.furnitureUse={id:`bench:${c.seatId}`,type:'bench',posePoint:{...this.seatPosePoint(b,slot),z:surfaceElevation(this.city.world,b.x,b.y)-surfaceElevation(this.city.world,c.entity.x,c.entity.y)},label:b.kind==='beach_chair'?'Cadeira de praia':b.kind==='beach_ground'?'Descanso na praia':'Banco',seated:true,...(groundPose?{pose:groundPose}:{})};c.facingTarget={x:c.entity.x+Math.sin(b.angle),y:c.entity.y+Math.cos(b.angle)};if(groundPose)this.city.sanitation?.soilCitizen?.(c,'terra',.25,null,groundPose==='lying'?'side':'seat');c.action=c.task==='work-wait'?'Aguardando sentado':b.kind==='beach_chair'?'Descansando na cadeira de praia':b.kind==='beach_ground'?(groundPose==='lying'?'Deitado na areia':'Sentado na areia'):'Descansando sentado no banco';}return;}
  const s=c.indoorLocation,u=this.city.units.get(s?.unitId),b=this.city.building(s?.buildingId),previousUse=c.furnitureUse;c.seated=false;c.furnitureUse=null;
  if(c.task==='outdoor_leisure'&&c.outdoorLeisure&&b?.id===c.outdoorLeisure.buildingId&&!s.exiting&&!s.path?.length){const visit=c.outdoorLeisure,position=visit.position||s.position,center={x:b.entity.x+b.width/2,y:b.entity.y+b.depth/2};c.seated=true;c.furnitureUse={id:`${visit.spaceId}:seat:${visit.slot}`,type:'chair',label:visit.kind==='balcony'?'Cadeira da varanda':'Cadeira da cobertura',seated:true,pose:'seated',slot:visit.slot,posePoint:{x:position.x,y:position.y,z:position.z??s.position?.z??0}};c.facingTarget=center;return;}
  if(!s||s.exiting||s.path?.length||!u||!b)return;
  const useTask=c.workMeal?'workmeal':c.task,use=furnitureInteraction(b,u,s.targetRoomType,s.furnitureSlot??reservedSeatSlot(u,c.id),useTask);
  if(use&&(!s.furnitureId||s.furnitureId===use.item.id)){
   const station=use.taskStation||use.item,seated=!!use.item.seated;
   const unchanged=previousUse&&previousUse.id===use.item.id&&previousUse.type===use.item.type&&previousUse.label===use.item.label&&previousUse.stationId===station.id&&previousUse.stationType===station.type&&previousUse.stationLabel===station.label&&previousUse.seated===seated&&previousUse.pose===use.pose&&previousUse.slot===use.slot&&previousUse.posePoint===use.posePoint;
   c.furnitureUse=unchanged?previousUse:{id:use.item.id,type:use.item.type,label:use.item.label,stationId:station.id,stationType:station.type,stationLabel:station.label,seated,pose:use.pose,slot:use.slot,posePoint:use.posePoint};c.seated=seated;c.facingTarget=use.facing;
  }else {c.seated=false;c.furnitureUse=null;}
  const home=this.city.housing.home(c);if(home?.buildingId===b.id)this.storeAtHome(c,b,home);
 }
 storeAtHome(c,b,home){
  // Every at-home citizen lands here on the shared minute pass; the old
  // rooms.filter(...).flatMap(...) built two throwaway arrays per person per
  // minute just to find one unit's furniture. Unit ids are unique, so a find
  // fed straight into the per-unit furniture cache is the same list.
  const unit=this.city.housing.units(home).find(u=>u.id===c.indoorLocation?.unitId),items=unit?roomFurniture(b,unit):[],chest=items.find(f=>f.storage==='clothes'),fridge=items.find(f=>f.storage==='food');
  if(chest)for(const [i,g]of (c.wardrobe||[]).entries()){
   const worn=i===c.wearingIndex||i===c.lowerWearIndex||i===c.headwearIndex||i===c.footwearIndex||i===c.handwearIndex,target=worn?null:chest.id,building=worn?null:b.id;
   if(g.storedAtFurnitureId!==target)g.storedAtFurnitureId=target;
   if(g.storedInBuildingId!==building)g.storedInBuildingId=building;
  }
  if(!fridge||!c.pocket)return;b.homeFoodStores??=new Map();let store=b.homeFoodStores.get(c.id);if(!store){store={ownerId:c.id,homeId:home.id,furnitureId:fridge.id,meals:[]};b.homeFoodStores.set(c.id,store);}
  while(c.pocket.food.length>2&&store.meals.length<12)store.meals.push(c.pocket.food.pop());
  while(c.pocket.food.length<2&&store.meals.length)c.pocket.food.push(store.meals.shift());
 }
 storedGoods(good){let amount=0;for(const b of this.city.buildings)for(const store of b.homeFoodStores?.values()||[])for(const meal of store.meals)amount+=meal.inputs[good]||0;return amount;}
}
