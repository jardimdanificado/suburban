import {CITY_FLOOR_HEIGHT} from './city_building_geometry.js';
import {fitGraffitiToWall,graffitiWallHasWindow,graffitiWallHasBalcony,graffitiWallHasDoor,surfacePatchesOverlap,streetGraffitiOverlapWearScore} from './city_graffiti_surfaces.js';
import {GRAFFITI_TILE_WIDTH} from './city_graffiti_size.js';
import {surfaceElevation} from './city_terrain.js';
import {surfaceOccupancyIndex} from './city_surface_occupancy.js';

const MAX_UPPER_WALL_TILES=12;
const UPPER_WALL_SHAPES=[[1,1],[2,1],[3,1],[4,1],[5,1],[6,1],[7,9],[9,7],[2,2],[3,3],[4,4],[5,5],[7,4],[7,7]];

function upperWallOverlaps(support,reserved){
 if(!reserved?.position||reserved.kind!=='facade-banner'&&reserved.surface!=='wall')return false;
 if(support.key&&support.key===reserved.key)return true;
 const angle=support.rotation||0,dx=reserved.position.x-support.position.x,dy=reserved.position.y-support.position.y;
 return Math.abs(Math.sin(angle-(reserved.rotation||0)))<.01&&Math.abs(dx*Math.sin(angle)+dy*Math.cos(angle))<.16&&
   Math.abs(dx*Math.cos(angle)-dy*Math.sin(angle))<((support.width||.86)+(reserved.width||1.68))/2-.01&&
   Math.abs(support.position.z-(reserved.position.z||0))<((support.height||1.64)+(reserved.height||.72))/2-.01;
}

// Upper facades require an actual room. The painter reaches them by climbing the
// exterior wall from its base, so no interior route is needed.
export function upperGraffitiSurfaces(city,c,radius=4,options={}){
 return [...upperGraffitiSurfaceCandidates(city,c,radius,options)];
}

// Route validation is expensive in tall buildings. Consumers choosing a single
// surface can stop as soon as they find an accessible wall.
export function* upperGraffitiSurfaceCandidates(city,c,radius=4,{ignoreOccupancy=false,allowOverlap=false,buildingId=null,preferLarge=false,singleFloorOnly=false,includeBuilding=null}={}){
 let occupancy=null;
 const inspectUpper=support=>{
  if(ignoreOccupancy)return support;
  occupancy??=surfaceOccupancyIndex(city);
  const overlappedArt=[];
  for(const record of occupancy(support)){
   if((record.kind==='job'||record.kind==='campaign'||record.kind==='graffiti')&&(upperWallOverlaps(support,record.support)||surfacePatchesOverlap(support,record.support)))return null;
   if(record.kind==='art'&&(upperWallOverlaps(support,record.support)||surfacePatchesOverlap(support,record.support))){
    const art=record.value;
    if(!allowOverlap)return null;
    if(art?.campaignDecorationId!=null||art?.support?.kind!=='street-graffiti'||art?.support?.paper||art?.materialUsed==='panfletos')return null;
    overlappedArt.push(art);
   }
  }
  if(!overlappedArt.length)return support;
  return {
   ...support,
   _overlapCount:overlappedArt.length,
   _overlapWear:streetGraffitiOverlapWearScore(city,overlappedArt),
   _overlapTargets:overlappedArt.map(art=>art.support).filter(Boolean),
  };
 };
 const buildings=buildingId==null?city.buildings:typeof city.building==='function'?[city.building(buildingId)].filter(Boolean):city.buildings.filter(b=>b.id===buildingId);
 for(const b of buildings){
  if(b.entity.destroyed||b.active===false||b.constructionKind==='open-air'||buildingId==null&&b.officeTenantOf||!b.door||Math.hypot(b.door.x-c.entity.x,b.door.y-c.entity.y)>radius)continue;
  if(includeBuilding&&!includeBuilding(b))continue;
  const records=[],singles=[];
  for(const unit of b.units||[]){
   if(unit.z<1)continue;
   const sides=[unit.y===0,unit.x===b.width-1,unit.y===b.depth-1,unit.x===0];
   for(let side=0;side<4;side++){
    if(!sides[side])continue;
    const dx=[0,1,0,-1][side],dy=[-1,0,1,0][side],x=b.entity.x+unit.x+.5,y=b.entity.y+unit.y+.5;
    const position={x:x+dx*.525,y:y+dy*.525,z:0},wallBase={x:x+dx*.66,y:y+dy*.66},accessPoint={x:x+dx*.3,y:y+dy*.3,z:unit.z*CITY_FLOOR_HEIGHT};
    const key=`wall:${b.id}:${side}:${side%2?unit.y+.5:unit.x+.5}:${unit.z}`;
    if(!ignoreOccupancy&&((!allowOverlap&&city.justice.art.some(p=>!p.entity.destroyed&&p.support?.key===key))||city.citizens.some(p=>p.graffitiMission?.surface?.key===key)))continue;
    if(!city.walkable(Math.floor(wallBase.x),Math.floor(wallBase.y)))continue;
    const support={kind:'street-graffiti',surface:'wall',key,buildingId:b.id,unitId:unit.id,floor:unit.z,side,position,accessPoint,approach:wallBase,rotation:[Math.PI,Math.PI/2,0,-Math.PI/2][side],width:GRAFFITI_TILE_WIDTH,height:1.64,tileWidth:1,tileHeight:1};
    if(graffitiWallHasWindow(b,support)||graffitiWallHasBalcony(b,support))continue;
    fitGraffitiToWall(city,support);
    const inspected=inspectUpper(support);
    if(!inspected)continue;
    records.push({support:inspected,unit,side,floor:unit.z,offset:side%2?unit.y+.5:unit.x+.5});
    if(preferLarge)singles.push(inspected);else yield inspected;
   }
  }
  if(preferLarge){
   const merged=[];
   for(const support of mergedUpperWallSupports(b,records,singleFloorOnly)){
    const inspected=inspectUpper(support);
    if(inspected)merged.push(inspected);
   }
   // Offer largest continuous upper walls first so multi-tile murals fill empty facades.
   const ordered=[...merged,...singles].sort((a,z)=>{
    if(allowOverlap){
     const oa=a._overlapCount?1:0,oz=z._overlapCount?1:0;
     if(oa!==oz)return oa-oz;
     if(oa&&oz){
      const diff=(z._overlapWear??0)-(a._overlapWear??0);
      if(Math.abs(diff)>.01)return diff;
     }
    }
    // When an autonomous painter requests a large support, put the broadest
    // continuous run first. Area breaks ties so taller murals remain useful.
    return (z.tileWidth||1)-(a.tileWidth||1)||
     ((z.tileWidth||1)*(z.tileHeight||1))-((a.tileWidth||1)*(a.tileHeight||1))||
     (z.width*z.height)-(a.width*a.height)||
     (a.floor??0)-(z.floor??0);
   });
   for(const support of ordered)yield support;
  }else{
   for(const support of mergedUpperWallSupports(b,records,singleFloorOnly)){
    const inspected=inspectUpper(support);
    if(inspected)yield inspected;
   }
  }
 }
}

// The upper facade can also expose rectangles: adjacent rooms on the same
// floor widen the piece, and consecutive solid floors stack it. Every tile was
// already validated for windows and balconies.
function* mergedUpperWallSupports(b,records,singleFloorOnly){
 const bySide=[[],[],[],[]];
 for(const record of records)bySide[record.side].push(record);
 for(let side=0;side<4;side++){
  const list=bySide[side];
  if(list.length<2)continue;
  const byKey=new Map(list.map(record=>[`${record.floor}:${record.offset}`,record])),seen=new Set();
  for(const start of list){
   let maxW=0;while(maxW<MAX_UPPER_WALL_TILES&&byKey.has(`${start.floor}:${start.offset+maxW}`))maxW++;
   const maxHByWidth=new Array(maxW+1).fill(1);
   if((start.support.height||0)>=1){
    for(let w=1;w<=maxW;w++){
     let h=0;
     // A dynamic wide band belongs to one floor only if it cannot grow upward.
     grow:while(h<(singleFloorOnly?2:MAX_UPPER_WALL_TILES)){
      const floor=start.floor+h;
      for(let dx=0;dx<w;dx++){
       const record=byKey.get(`${floor}:${start.offset+dx}`);
       if(!record||Math.abs((record.support.height||0)-(start.support.height||0))>.001)break grow;
      }
      h++;
     }
     maxHByWidth[w]=Math.max(1,h);
    }
   }
   const shapes=UPPER_WALL_SHAPES.slice();
   for(let w=1;w<=maxW;w++){
    const h=maxHByWidth[w];
    if(w*h>1&&!shapes.some(([sw,sh])=>sw===w&&sh===h))shapes.push([w,h]);
   }
   for(const [w,h] of shapes){
    if(singleFloorOnly&&h>1||w<1||h<1||w>maxW||h>maxHByWidth[w]||w*h<=1)continue;
    const key=`wall:${b.id}:${side}:${start.offset}+${w}x${h}:${start.floor}`;
    if(seen.has(key))continue;
    const rowStart=start.support.position,rowEnd=byKey.get(`${start.floor}:${start.offset+w-1}`).support.position,inside=[];
    let valid=true;
    for(let dy=0;dy<h&&valid;dy++)for(let dx=0;dx<w;dx++){
     const record=byKey.get(`${start.floor+dy}:${start.offset+dx}`);
     if(!record||Math.abs((record.support.height||0)-(start.support.height||0))>.001){valid=false;break;}
     inside.push(record);
    }
    if(!valid)continue;
    const minZ=Math.min(...inside.map(record=>record.support.position.z-record.support.height/2)),
      maxZ=Math.max(...inside.map(record=>record.support.position.z+record.support.height/2)),
      unitIds=[...new Set(inside.map(record=>record.unit.id))];
    const support={kind:'street-graffiti',surface:'wall',key,buildingId:b.id,unitId:start.unit.id,unitIds,floor:start.floor,side,accessPoint:start.support.accessPoint,approach:start.support.approach,rotation:start.support.rotation,position:{x:(rowStart.x+rowEnd.x)/2,y:(rowStart.y+rowEnd.y)/2,z:(minZ+maxZ)/2},width:GRAFFITI_TILE_WIDTH*w,height:maxZ-minZ,tileWidth:w,tileHeight:h};
    if(graffitiWallHasWindow(b,support)||graffitiWallHasBalcony(b,support)||graffitiWallHasDoor(b,support))continue;
    seen.add(key);
    yield support;
   }
  }
 }
}

export function climbingFallChance(floor){
 return .001+.001*Math.max(1,floor||1);
}
export function climbingFallDamage(height,floor){
 return Math.round(8+Math.max(0,height||0)*8+Math.max(1,floor||1)*6);
}
export function clearWallClimbing(c){
 c.climbing=null;c.skybridgeZ=0;c.facingTarget=null;
}
export function reachUpperGraffiti(city,c,mission,{purpose='graffiti'}={}){
 const support=mission.surface,side=typeof support.side==='string'?['north','east','south','west'].indexOf(support.side):support.side,
   dx=[0,1,0,-1][side]||0,dy=[-1,0,1,0][side]||0,
   activity=purpose==='advertisement'?'instalar publicidade':purpose==='campaign'?'instalar propaganda eleitoral':'pichar';
 const wallBase=support.approach||{x:support.position.x+dx*.14,y:support.position.y+dy*.14};
 if(!c.climbing){
  if(c.path.length)return false;
  if(Math.hypot(c.entity.x-wallBase.x,c.entity.y-wallBase.y)>.28){
   const path=city.findPath(c.entity,wallBase);
   if(path===null){mission.accessFailed=true;return false;}
   c.path=path.length?path:[wallBase];return false;
  }
  const floor=Math.max(1,support.floor||1);
  const targetZ=Math.max(.5,purpose==='graffiti'?floor*CITY_FLOOR_HEIGHT-.55:support.position.z-surfaceElevation(city.world,wallBase.x,wallBase.y)-1.45);
  c.climbing={phase:'up',targetZ,floor,z:0,x:wallBase.x,y:wallBase.y,facingX:support.position.x,facingY:support.position.y,lastMinute:city.minute,dtMoved:false,...(purpose!=='graffiti'?{owner:'installation',purpose}:{})};
  city._hasClimbers=true;
  c.path=[];c.facingTarget={x:support.position.x,y:support.position.y};
  mission.status='climbing';c.action=`Escalando a parede para ${activity}`;return false;
 }
 c.path=[];
 c.entity.x=c.climbing.x;c.entity.y=c.climbing.y;
 c.facingTarget={x:c.climbing.facingX,y:c.climbing.facingY};
 if(c.climbing.phase==='painting')return true;
 if(!c.climbing.dtMoved&&city.minute>c.climbing.lastMinute){
  const mins=Math.max(1,city.minute-c.climbing.lastMinute);
  const step=(c.climbing.phase==='down'?-.65:.55)*mins;
  c.climbing.z=Math.max(0,Math.min(c.climbing.targetZ,c.climbing.z+step));
 }
 c.climbing.lastMinute=city.minute;c.climbing.dtMoved=false;
 const currentFloor=Math.max(1,Math.ceil(c.climbing.z/CITY_FLOOR_HEIGHT));
 if(c.climbing.z>0&&city.random()<climbingFallChance(currentFloor)){
  const fallHeight=c.climbing.z,damage=climbingFallDamage(fallHeight,currentFloor);
  clearWallClimbing(c);
  c.needs.health=Math.max(0,(c.needs.health??100)-damage);
  if(c.needs.health<=0){c.dead=true;c.diedAt=city.minute;c.action='Morreu ao cair da parede';}
  else{c.unconsciousUntil=city.minute+10+currentFloor*4;c.action=`Caiu do ${currentFloor}º andar (-${damage} saúde)`;}
  city.sanitation?.soilCitizen?.(c,'sangue',5+currentFloor*3,null,'legs');
  city.log?.(`${c.entity.properties.name} escorregou e caiu do ${currentFloor}º andar ao escalar para ${activity} (dano ${damage}).`,purpose==='graffiti'?'justice':'work',[c.id],{kind:purpose==='graffiti'?'graffiti-fall':'wall-installation-fall',floor:currentFloor,damage,height:fallHeight,...(purpose!=='graffiti'?{purpose}:{})});
  mission.accessFailed=true;return false;
 }
 if(c.climbing.phase==='up'&&c.climbing.z>=c.climbing.targetZ){c.climbing.phase='painting';return true;}
 if(c.climbing.phase==='down'&&c.climbing.z<=.02){clearWallClimbing(c);return true;}
 c.action=c.climbing.phase==='down'?`Descendo da parede após ${activity}`:`Escalando o ${currentFloor}º andar para ${activity}`;
 return false;
}
