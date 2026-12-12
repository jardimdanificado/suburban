import {MIN_FARM_SIDE} from './city_farm_layout.js';
export const MAX_BUILDING_SIDE=32;
const BROAD_SITE_TYPES=new Set(['residential','super_popular_housing','popular_housing','popular_luxury_housing','luxury_housing','farm','park','sports_center','hospital','quarry','iron_mine','bauxite_mine','clay_pit','sand_pit','shipyard']);
/** Automatic offices and standalone firms stay modest; housing, farms and major civic grounds can use broad sites. */
export function automaticBuildingSize(type,lot){
 const minimum=['farm','farm_tower'].includes(type)?MIN_FARM_SIDE:['quarry','iron_mine','bauxite_mine'].includes(type)?3:type==='bike_rack'?2:4;
 const limit=['office_tower','industrial_tower'].includes(type)?6:type==='farm_tower'?MIN_FARM_SIDE:BROAD_SITE_TYPES.has(type)?MAX_BUILDING_SIDE:6,width=Math.min(limit,lot.width),depth=Math.min(limit,lot.depth);
 return width>=minimum&&depth>=minimum&&Math.max(width,depth)<=Math.min(width,depth)*2?{width,depth}:null;
}
export const CITY_FLOOR_HEIGHT=1.8;
export function cityBuildingPickVerticalBounds({constructionKind,type,floors=1,base=0,surfaceBase=base,architectureElevation=0}){
  // Quarries are outdoor, ground-level work sites. Keep their picking volume
  // close to the visible surface even if a stale save or caller reports them
  // as a regular building with one floor.
  if(constructionKind==='open-air'||type==='quarry'){
    const height=['market','greengrocer'].includes(type)?CITY_FLOOR_HEIGHT+.1:.14;
    return {base:surfaceBase,top:surfaceBase+height};
  }
  const lift=Number(architectureElevation)||0;
  return {base,top:base+lift+floors*CITY_FLOOR_HEIGHT};
}
export const MIN_PLOT_CELLS=4;
export const ROTATION_LABELS=['Sul','Leste','Norte','Oeste'];
export function modelSize(b){return (b.rotation||0)%2?{width:b.depth,depth:b.width}:{width:b.width,depth:b.depth};}
// Quarter turns around a rectangular footprint; unit coordinates remain world-aligned.
export function buildingPoint(b,x,y){
  switch(b.rotation||0){case 1:return {x:y,y:b.depth-x};case 2:return {x:b.width-x,y:b.depth-y};case 3:return {x:b.width-y,y:x};default:return {x,y};}
}
export function buildingEntrance(x,y,width,depth,rotation=0){
  const b={width,depth,rotation},size=modelSize(b),p=buildingPoint(b,Math.floor(size.width/2)+.5,size.depth+.5);
  return {x:x+p.x,y:y+p.y};
}
export function buildingFacadeBannerSupport(b,{isRoadAt=null}={}){
  if(!b?.entity)return null;const size=modelSize(b),x=b.entity.x,y=b.entity.y,w=size.width,d=size.depth,door=b.door,distances=door?[['north',Math.abs(door.y-y)],['east',Math.abs(door.x-(x+w))],['south',Math.abs(door.y-(y+d))],['west',Math.abs(door.x-x)]]:[],doorSide=distances.length?distances.sort((a,z)=>a[1]-z[1])[0][0]:null,clamp=(value,min,max)=>min>max?(min+max)/2:Math.max(min,Math.min(max,value)),candidates=[];
  for(const side of ['north','east','south','west']){
    const horizontal=side==='north'||side==='south',length=horizontal?w:d,margin=Math.min(1.35,Math.max(.35,length/2)),doorAlong=horizontal?(door?.x??x+w/2):(door?.y??y+d/2),start=horizontal?x:y,end=start+length,offsets=[length/2,length*.3,length*.7,margin,length-margin,length/2-1.35,length/2+1.35];
    for(const offset of offsets){const along=clamp(start+offset,start+margin,end-margin),point=side==='north'?{x:along,y:y-.025}:side==='south'?{x:along,y:y+d+.025}:side==='west'?{x:x-.025,y:along}:{x:x+w+.025,y:along},doorClearance=Math.abs(along-doorAlong);if(side===doorSide&&doorClearance<1.25)continue;
      let roadHits=0;if(isRoadAt){for(let sample=-5;sample<=5;sample++){const shift=sample*.25,sx=Math.floor(point.x+(horizontal?shift:0)),sy=Math.floor(point.y+(horizontal?0:shift));if(isRoadAt(sx,sy))roadHits++;}}
      candidates.push({side,point,roadHits,doorClearance,frontPenalty:side===doorSide?1:0});
    }
  }
  candidates.sort((a,z)=>a.roadHits-z.roadHits||a.frontPenalty-z.frontPenalty||z.doorClearance-a.doorClearance);
  const chosen=candidates.find(candidate=>candidate.roadHits===0);if(!chosen)return null;const {side,point}=chosen;
  return {kind:'facade-banner',buildingId:b.id,side,rotation:({north:Math.PI,east:Math.PI/2,south:0,west:-Math.PI/2})[side],position:point};
}
export function buildingEntranceDoor(b){
  if(!b?.door||!b.entity||!Array.isArray(b.units))return null;
  const x=Math.floor(b.door.x-b.entity.x),y=Math.floor(b.door.y-b.entity.y);
  for(const unit of b.units){if(unit.z!==0)continue;const dx=x-unit.x,dy=y-unit.y;if(Math.abs(dx)+Math.abs(dy)!==1)continue;
    const bit=dx===0?(dy<0?1:2):(dx<0?4:8);return {unitId:unit.id,bit};
  }
  return null;
}
export function buildingInteriorEntrance(b){
  const doorway=buildingEntranceDoor(b),unit=doorway&&b.units.find(candidate=>candidate.id===doorway.unitId);
  if(!unit)return null;
  const x=b.entity.x+unit.x+.5,y=b.entity.y+unit.y+.5,centerX=b.entity.x+b.width/2,centerY=b.entity.y+b.depth/2,dx=centerX-x,dy=centerY-y,distance=Math.hypot(dx,dy)||1;
  return {x:x+dx/distance*.35,y:y+dy/distance*.35,z:0};
}

/** Stair surface height between the raised doorway threshold and the street. */
export function citizenStairSurfaceHeight(building,position,ground,visualBase=building?.terrain?.base,graded=false){
  if(graded||!building?.door||!building.entity||!Number.isFinite(visualBase)||visualBase<=ground+.04)return ground;
  const entry=buildingEntranceDoor(building),unit=entry&&building.units?.find(u=>u.id===entry.unitId);
  let wallX,wallZ,nx=0,nz=1;
  if(unit){
    const bit=entry.bit;
    nx=bit===8?1:bit===4?-1:0;nz=bit===2?1:bit===1?-1:0;
    wallX=building.entity.x+unit.x+.5+nx*.5;
    wallZ=building.entity.y+unit.y+.5+nz*.5;
  }else{
    wallX=building.door.x;wallZ=building.door.y;
    const cx=building.entity.x+building.width*.5,cz=building.entity.y+building.depth*.5;
    const dx=wallX-cx,dz=wallZ-cz;
    if(Math.abs(dx)>Math.abs(dz))nx=Math.sign(dx)||1,nz=0;else nx=0,nz=Math.sign(dz)||1;
    wallX-=nx*.5;wallZ-=nz*.5;
  }
  const dx=position.x-wallX,dz=position.y-wallZ,outward=dx*nx+dz*nz,lateral=Math.abs(-dz*nx+dx*nz);
  if(lateral>.65||outward<-.15||outward>.95)return ground;
  const t=Math.max(0,Math.min(1,1-outward/.88));
  return ground+(visualBase-ground)*t;
}

/** Use the visible shell base for occupants, including balconies beyond its footprint. */
export function citizenBuildingSurfaceHeight(building,location,position,ground,visualBase=building.terrain?.base,graded=false){
  const inside=position.x>=building.entity.x&&position.x<building.entity.x+building.width&&position.y>=building.entity.y&&position.y<building.entity.y+building.depth;
  const usingRoom=location.unitId!=null&&!location.exiting&&!location.path?.length;
  const lift=Number(building.architectureElevation)||(building.architecturePlan==='stilt'?1.25:0),targetBase=(visualBase??ground)+lift;
  if(inside||usingRoom)return targetBase;
  return graded&&!lift?ground:citizenStairSurfaceHeight(building,position,ground,targetBase,graded&&!lift);
}

/** Interior load-bearing columns repeat through floors without consuming a room. */
export function buildingInteriorColumns(b){
  if(b.constructionKind==='open-air'||b.width<3||b.depth<3)return [];
  const axis=length=>{const bays=Math.ceil(length/4);return Array.from({length:bays-1},(_,i)=>Math.round((i+1)*length/bays));};
  const xs=axis(b.width),ys=axis(b.depth);
  if(!xs.length)xs.push(Math.floor(b.width/2));
  if(!ys.length)ys.push(Math.floor(b.depth/2));
  return xs.flatMap(x=>ys.map(y=>({x,y})));
}

/** Whether a building's 3D shell (and optional floor, roof, or exterior) is currently shown. */
export function isCityBuildingMeshVisible(renderer,city,buildingId,{floor=null,floorSpan=1,roof=false,exterior=false}={}){
  if(buildingId==null)return true;
  const activeCity=city??renderer?.cityDevelopment?.city;
  const lookup=activeCity?.building;
  const building=typeof lookup==='function'?lookup.call(activeCity,buildingId):null;
  if(typeof lookup==='function'&&(!building||building.entity?.destroyed))return false;
  const meshes=renderer?.cityMeshes;
  if(!meshes)return true;
  const shellId=building?.officeTenantOf??building?.entity?.id??building?.id??buildingId;
  const group=meshes.get(shellId);
  if(!group||group.visible===false)return false;
  if(exterior&&group.userData?.facade&&group.userData.facade.visible===false)return false;
  if(roof&&group.userData?.roof&&group.userData.roof.visible===false)return false;
  const floorGroups=group.userData?.floorGroups;
  if(floorGroups&&Number.isInteger(floor)){
    const span=Math.max(1,floorSpan||1);
    for(let f=floor;f<floor+span;f++)if(floorGroups[f]&&floorGroups[f].visible===false)return false;
  }
  return true;
}

/** Whether an elevated skybridge mesh is currently visible in the scene. */
export function isSkybridgeMeshVisible(renderer,linkId){
  if(linkId==null||!renderer?.skybridgeGroup)return true;
  for(const bridge of renderer.skybridgeGroup.children||[])if(bridge.userData?.id===linkId)return bridge.visible!==false;
  return false;
}
