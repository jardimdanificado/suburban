import {CITY_FLOOR_HEIGHT,buildingEntranceDoor} from './city_building_geometry.js?v=banner-placement-2';
import {buildingLeisureSpaces} from './city_balconies.js?v=sertanejo-house-styles-1';
import {buildingFacadeWindowMask} from './city_facade_patterns.js';
import {surfaceElevation,tileAt,terrainWalkable,PAVED_ROAD_TILES,tileEdgeMaxElevation} from './city_terrain.js?v=entrance-retaining-clearance-1';
import {roadRetainingFaces} from './road_terrain_geometry.js?v=stone-road-edge-seam-1';
import {GRAFFITI_TILE_WIDTH,GRAFFITI_WALL_TILE_HEIGHT} from './city_graffiti_size.js';
import {surfaceOccupancyIndex} from './city_surface_occupancy.js';

export const graffitiCameraFocus=support=>support?.kind==='street-graffiti'?{zoom:8,...(support.surface!=='ground'?{yaw:support.rotation||0}:{})}:undefined;
export const graffitiSurfaceLabel=support=>({wall:'Muro / parede externa',ground:'Chão',retaining:'Arrimo'})[support?.surface]||'Superfície urbana';
// A wide piece covers as many adjacent wall tiles as share the same wall band
// (all solid or all below a window). Large lots also merge floor tiles into
// 2x2, 4x4, 7x9 and larger rectangles.
const MAX_WIDE_GRAFFITI_TILES=12;
const WALL_TILE_WIDTH=GRAFFITI_TILE_WIDTH;
const WIDE_WALL_PREFERENCE=1.4;

function seededUnitRandom(seed=1){
  let state=(Math.imul(Math.floor(Number(seed)||0)^0x9e3779b9,0x85ebca6b)>>>0)||1;
  return ()=>{
    state=(state+0x6d2b79f5)>>>0;
    let t=Math.imul(state^(state>>>15),1|state);
    t=(t+Math.imul(t^(t>>>7),61|t))^t;
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}

/** Order painted graffiti strictly below posters (>= 31) while layering newer paint over older paint. */
export function streetGraffitiRenderOrder(support,createdAt=0,id=0){
  if(!support?.paint)return 30;
  const time=Math.max(0,Number(createdAt)||0),item=Math.max(0,Number(id)||0);
  return 30+Math.min(.99,Math.log1p(time+item/(item+1)+1)/25);
}

/** Measures physical and age wear so overpainting targets worn pixos before fresh ones. */
export function streetGraffitiWearScore(city,piece){
  if(!piece)return 0;
  const faces=Array.isArray(piece.faces)&&piece.faces.length?piece.faces:[piece];
  const faceWear=faces.reduce((best,face)=>Math.max(best,Number(face?.rainWear)||0,Number(face?.cleaningProgress)||0),0);
  const physicalWear=Math.max(0,Math.min(1,Math.max(faceWear,Number(piece.rainWear)||0,Number(piece.wearProgress)||0,Number(piece.cleaningProgress)||0)));
  const ageMinutes=Math.max(0,(Number(city?.minute)??Number(piece.createdAt)??0)-(Number(piece.createdAt)||0));
  const ageFactor=Math.min(.2,ageMinutes/(14*1440)*.2);
  const commercialPenalty=piece.commercial?.15:0;
  return physicalWear+ageFactor-commercialPenalty;
}

export function streetGraffitiOverlapWearScore(city,pieces){
  if(!Array.isArray(pieces)||!pieces.length)return 0;
  let minWear=Infinity,sum=0;
  for(const piece of pieces){
    const score=streetGraffitiWearScore(city,piece);
    if(score<minWear)minWear=score;
    sum+=score;
  }
  return minWear+(sum/pieces.length)*.05;
}

function surfacePatchBox(support){
  if(!support?.position)return null;
  const patch=support.paint||support.paper;
  const a=patch?.angle||0,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
  if(support.surface==='ground'){
    const w=Number(patch?.width??support.width)||WALL_TILE_WIDTH,h=Number(patch?.height??support.height)||WALL_TILE_WIDTH;
    return {surface:'ground',cx:support.position.x+(patch?.offsetX||0),cy:support.position.y+(patch?.offsetY??patch?.offsetZ??0),hx:(w*c+h*s)/2,hy:(w*s+h*c)/2};
  }
  const rot=support.rotation||0,tx=Math.cos(rot),tz=-Math.sin(rot);
  const w=Number(patch?.width??support.width)||WALL_TILE_WIDTH,h=Number(patch?.height??support.height)||(support.surface==='wall'?GRAFFITI_WALL_TILE_HEIGHT:.65);
  const p=support.position;
  return {
    surface:support.surface,buildingId:support.buildingId??null,side:support.side??null,rot,px:p.x,py:p.y,
    cu:p.x*tx+p.y*tz+(patch?.offsetX||0),cv:(p.z??0)+(patch?.offsetZ||0),
    hu:(w*c+h*s)/2,hv:(w*s+h*c)/2,
  };
}

export function surfacePatchesOverlap(a,b){
  if(!a||!b||a.surface!==b.surface)return false;
  if(a.key&&b.key&&a.key===b.key&&!a.paint&&!a.paper&&!b.paint&&!b.paper)return true;
  const ba=surfacePatchBox(a),bb=surfacePatchBox(b);
  if(!ba||!bb)return false;
  if(ba.surface==='ground')return Math.abs(ba.cx-bb.cx)<ba.hx+bb.hx-.01&&Math.abs(ba.cy-bb.cy)<ba.hy+bb.hy-.01;
  if(ba.buildingId!=null&&bb.buildingId!=null&&(ba.buildingId!==bb.buildingId||ba.side!==bb.side))return false;
  if(Math.cos(ba.rot-bb.rot)<=.99)return false;
  const normalDist=Math.abs((ba.px-bb.px)*Math.sin(ba.rot)+(ba.py-bb.py)*Math.cos(ba.rot));
  if(normalDist>=.25)return false;
  return Math.abs(ba.cu-bb.cu)<ba.hu+bb.hu-.01&&Math.abs(ba.cv-bb.cv)<ba.hv+bb.hv-.01;
}

/** Adds randomized size, in-plane rotation, and offset bounded inside a street-graffiti support. */
export function streetGraffitiPaintSupport(support,seed=1,{maxTilt=null,minWidth=null,keepFull=false,preferCompact=false,preferWide=false,overlapTargets=null}={}){
  if(!support||support.kind!=='street-graffiti'||support.paper)return support;
  const base={...support};
  delete base._overlapWear;
  delete base._overlapCount;
  delete base._overlapTargets;
  const availW=Math.max(.2,Number(support.width)||WALL_TILE_WIDTH);
  const availH=Math.max(.2,Number(support.height)||(support.surface==='wall'?GRAFFITI_WALL_TILE_HEIGHT:WALL_TILE_WIDTH));
  if(keepFull){
    return {...base,paint:{angle:0,width:availW,height:availH,offsetX:0,offsetZ:0,...(support.surface==='ground'?{offsetY:0}:{})}};
  }
  const rand=seededUnitRandom(seed);
  const limitW=Math.max(.18,Math.min(availW*.96,availW-.03));
  const limitH=Math.max(.18,Math.min(availH*.96,availH-.03));
  const supportsLarge=(limitW>=2.42&&limitH>=1.42)||(limitW>=1.52&&limitH>=2.42&&limitW*limitH>=4.55);
  const supportsMedium=limitW>=1.52&&limitH>=1.22&&limitW*limitH>=2.52;
  const tiltCap=maxTilt??(support.surface==='ground'?Math.PI:.61);
  const targets=Array.isArray(overlapTargets)&&overlapTargets.length?overlapTargets.map(t=>surfacePatchBox(t)).filter(Boolean):[];
  const me=targets.length?surfacePatchBox({...support,paint:null}):null;
  const favorHorizontal=preferWide&&support.surface==='wall'&&limitW>=1.52&&!targets.length;
  let pw,ph,angle,tierMinW=0,tierMinH=0,tierMinArea=0;
  const roll=rand();
  if(!preferCompact&&!targets.length&&supportsLarge&&roll<(favorHorizontal?.68:.46)){
    const verticalLarge=!(limitW>=2.42&&limitH>=1.42);
    tierMinW=verticalLarge?1.52:2.42;
    tierMinH=verticalLarge?2.42:1.42;
    tierMinArea=verticalLarge?4.55:0;
    pw=tierMinW+(limitW-tierMinW)*(.25+.75*rand());
    ph=tierMinH+(limitH-tierMinH)*(.3+.7*rand());
    angle=(rand()-.5)*2*Math.min(tiltCap,.22);
  }else if(!preferCompact&&supportsMedium&&roll<(targets.length?.42:supportsLarge?favorHorizontal?.92:.72:favorHorizontal?.8:.55)){
    tierMinW=1.52;tierMinH=1.22;tierMinArea=2.52;
    pw=Math.min(limitW,tierMinW+Math.min(limitW-tierMinW,.86)*(.25+.75*rand()));
    ph=Math.max(tierMinH,Math.min(limitH,tierMinArea/pw+.02+(limitH-Math.max(tierMinH,tierMinArea/pw+.02))*rand()));
    angle=(rand()-.5)*2*Math.min(tiltCap,.32);
  }else{
    const maxCompactW=targets.length?limitW*(.52+.3*rand()):supportsLarge||supportsMedium?Math.min(limitW,1.35):limitW;
    const maxCompactH=targets.length?limitH*(.52+.3*rand()):supportsLarge||supportsMedium?Math.min(limitH,1.28):limitH;
    const floorW=Math.max(.26,Math.min(maxCompactW,minWidth||Math.min(maxCompactW*.48,Math.max(.34,maxCompactW*.38))));
    const floorH=Math.max(.22,Math.min(maxCompactH,maxCompactH*.46));
    pw=floorW+(maxCompactW-floorW)*rand();
    ph=floorH+(maxCompactH-floorH)*rand();
    angle=support.surface==='ground'&&maxTilt==null?(rand()-.5)*Math.PI*2:(rand()-.5)*2*tiltCap;
  }
  const fitsRotated=ang=>{
    const c=Math.abs(Math.cos(ang)),s=Math.abs(Math.sin(ang));
    return pw*c+ph*s<=limitW+1e-6&&pw*s+ph*c<=limitH+1e-6;
  };
  if(!fitsRotated(angle)){
    if(tierMinW>0){
      let lo=0,hi=Math.abs(angle),sign=angle<0?-1:1;
      for(let k=0;k<12;k++){
        const mid=(lo+hi)/2;
        if(fitsRotated(sign*mid))lo=mid;else hi=mid;
      }
      angle=sign*lo;
    }
    if(!fitsRotated(angle)){
      const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
      const scale=Math.min(limitW/(pw*c+ph*s),limitH/(pw*s+ph*c));
      pw*=scale;ph*=scale;
    }
  }
  if(tierMinArea>0&&pw*ph<tierMinArea){
    pw=Math.min(limitW,Math.max(pw,tierMinW));
    ph=Math.min(limitH,Math.max(ph,tierMinH));
    angle=0;
  }
  const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
  const spanX=pw*c+ph*s,spanY=pw*s+ph*c;
  const slackX=Math.max(0,limitW-spanX),slackY=Math.max(0,limitH-spanY);
  let offsetX=(rand()-.5)*slackX,offsetY=(rand()-.5)*slackY;
  // When overlapping an existing piece, shift toward an edge/half so both remain partly visible.
  if(me&&targets.length){
    const target=targets[Math.floor(rand()*targets.length)%targets.length];
    const relX=support.surface==='ground'?target.cx-me.cx:target.cu-me.cu;
    const relY=support.surface==='ground'?target.cy-me.cy:target.cv-me.cv;
    const tw=support.surface==='ground'?target.hx*2:target.hu*2;
    const th=support.surface==='ground'?target.hy*2:target.hv*2;
    const maxOffX=slackX/2,maxOffY=slackY/2;
    const clampAxis=(v,lim)=>Math.max(-lim,Math.min(lim,v));
    const roomLeft=relX+maxOffX,roomRight=maxOffX-relX;
    const dirX=roomLeft>roomRight*1.2?-1:roomRight>roomLeft*1.2?1:(rand()<.5?-1:1);
    const shiftX=Math.min((spanX+tw)*.36,Math.min(tw,spanX)*(.32+.28*rand())+Math.abs(tw-spanX)*.18);
    const roomDown=relY+maxOffY,roomUp=maxOffY-relY;
    const dirY=roomDown>roomUp*1.2?-1:roomUp>roomDown*1.2?1:(rand()<.5?-1:1);
    const shiftY=Math.min((spanY+th)*.34,Math.min(th,spanY)*(.28+.28*rand())+Math.abs(th-spanY)*.15);
    offsetX=clampAxis(relX+dirX*shiftX,maxOffX);
    offsetY=clampAxis(relY+dirY*shiftY,maxOffY);
  }
  const round=v=>Math.round(v*1000)/1000;
  return {
    ...base,
    paint:{
      angle:round(angle),
      width:round(pw),
      height:round(ph),
      offsetX:round(offsetX),
      offsetZ:support.surface==='ground'?0:round(offsetY),
      ...(support.surface==='ground'?{offsetY:round(offsetY)}:{}),
    },
  };
}
// Formatos procurados em cada canto superior esquerdo. Retângulos maiores que
// o formato máximo continuam sendo oferecidos pelo retângulo máximo do lote.
const GROUND_SHAPES=[[1,1],[2,2],[3,3],[4,4],[5,5],[6,6],[7,9],[9,7],[7,7],[8,8],[9,9]];
const edges=[{dx:0,dy:-1,rotation:Math.PI},{dx:1,dy:0,rotation:Math.PI/2},{dx:0,dy:1,rotation:0},{dx:-1,dy:0,rotation:-Math.PI/2}];
const inside=(b,x,y)=>!b.entity.destroyed&&x>=b.entity.x&&x<b.entity.x+b.width&&y>=b.entity.y&&y<b.entity.y+b.depth;
const publicGround=(city,x,y)=>terrainWalkable(city.world,x,y)&&!city.buildings.some(b=>inside(b,x+.5,y+.5));

/** Paper can cover painted masonry without replacing the artwork underneath. */
export function canPosterCoverArtwork(piece,support){
  const painted=piece?.support;
  if(support?.kind==='facade-banner')support={...support,kind:'street-graffiti',surface:'wall',side:['north','east','south','west'].indexOf(support.side)};
  if(!['painting','graffiti'].includes(piece?.kind)||piece.materialUsed==='panfletos'||piece.campaignDecorationId!=null||painted?.paper||
    support?.kind!=='street-graffiti'||painted?.kind!=='street-graffiti'||!['wall','retaining'].includes(support.surface)||painted.surface!==support.surface)return false;
  if(support.surface==='wall')return painted.buildingId===support.buildingId&&painted.side===support.side;
  return ['tileX','tileY','side','from','to'].every(key=>painted[key]===support[key])&&Math.cos((painted.rotation||0)-(support.rotation||0))>.99;
}

// Facade searches query the same floor plan for each possible span. Index
// geometry only: window and balcony state is still checked at use time.
const facadeLayouts=new WeakMap();
function facadeLayout(b){
  const old=facadeLayouts.get(b),units=b.units,halls=b.circulation;
  if(old&&old.revision===b.layoutRevision&&old.units===units&&old.count===units?.length&&
    old.halls===halls&&old.hallCount===halls?.length)return old;
  const byId=new Map(),byCell=new Map(),occupied=new Set();
  for(const u of units||[]){
    const key=`${u.x},${u.y},${u.z}`;
    byId.set(u.id,u);byCell.set(key,u);occupied.add(key);
  }
  for(const u of halls||[])occupied.add(`${u.x},${u.y},${u.z}`);
  const layout={revision:b.layoutRevision,units,count:units?.length,halls,hallCount:halls?.length,byId,byCell,occupied};
  facadeLayouts.set(b,layout);return layout;
}
export function graffitiWallHasWindow(building,support,world=null){
  const layout=facadeLayout(building),floor=support.floor??0;
  let found=false;
  if(Array.isArray(support.unitIds))for(const id of support.unitIds){
    const unit=layout.byId.get(id);if(!unit)continue;
    found=true;
    if(wallUnitHasWindow(building,unit,support.side,floor,world,layout))return true;
  }
  if(found)return false;
  const edge=edges[support.side],p=support.position,
    x=Math.floor(p.x-building.entity.x-edge.dx*.05),y=Math.floor(p.y-building.entity.y-edge.dy*.05),
    unit=layout.byCell.get(`${x},${y},${floor}`);
  return wallUnitHasWindow(building,unit,support.side,floor,world,layout);
}

function wallUnitHasWindow(building,unit,side,floor,world,layout){
  if(!unit?.hasWindow)return false;
  if(floor===0&&buildingEntranceDoor(building)?.unitId===unit.id)return false;
  // Only the four neighbors on this floor can block the opening.
  const {x,y,z}=unit,{occupied}=layout;
  let safe=15;
  if(occupied.has(`${x},${y-1},${z}`))safe&=~1;
  if(occupied.has(`${x},${y+1},${z}`))safe&=~2;
  if(occupied.has(`${x-1},${y},${z}`))safe&=~4;
  if(occupied.has(`${x+1},${y},${z}`))safe&=~8;
  if(world&&floor===0&&building.entity){
    const base=building.terrain?.base??surfaceElevation(world,building.entity.x+unit.x+.5,building.entity.y+unit.y+.5);
    for(const bit of [1,2,4,8])if(tileEdgeMaxElevation(world,building.entity.x+unit.x,building.entity.y+unit.y,bit)>base+.48)safe&=~bit;
  }
  for(const space of buildingLeisureSpaces(building))if(space.kind==='balcony'&&space.unitId===unit.id)safe&=~space.doorBit;
  const opening=buildingFacadeWindowMask(building,unit,safe);
  return !!(opening&[1,8,2,4][side]);
}

export function graffitiWallHasBalcony(building,support){
  const floor=support?.floor??0,sideBit=[1,8,2,4][support?.side];
  const ids=Array.isArray(support?.unitIds)?support.unitIds:support?.unitId!=null?[support.unitId]:[];
  const spaces=buildingLeisureSpaces(building).filter(s=>s.kind==='balcony');
  if(!spaces.length)return false;
  // Unit ids identify the floor already; a merged piece can include several.
  if(ids.some(id=>spaces.some(s=>s.unitId===id&&(s.doorBit==null||s.doorBit===sideBit))))return true;
  const edge=edges[support?.side],p=support?.position;
  if(!edge||!p)return false;
  const x=Math.floor(p.x-building.entity.x-edge.dx*.05),y=Math.floor(p.y-building.entity.y-edge.dy*.05);
  const unit=facadeLayout(building).byCell.get(`${x},${y},${floor}`);
  return !!unit&&spaces.some(s=>s.unitId===unit.id&&(s.doorBit==null||s.doorBit===sideBit));
}

export function graffitiWallHasDoor(building,support){
  if((support?.floor??0)!==0)return false;
  const p=support?.position,a=support?.approach;
  if(building.door){
    if(a&&Math.hypot(a.x-building.door.x,a.y-building.door.y)<1.05)return true;
    if(p&&Math.hypot(p.x-building.door.x,p.y-building.door.y)<1.05)return true;
  }
  const entrance=buildingEntranceDoor(building);
  if(!entrance)return false;
  const sideBit=[1,8,2,4][support?.side];
  const ids=Array.isArray(support?.unitIds)?support.unitIds:support?.unitId!=null?[support.unitId]:[];
  if(ids.includes(entrance.unitId)&&entrance.bit===sideBit)return true;
  const edge=edges[support?.side];
  if(!edge||!p)return false;
  const x=Math.floor(p.x-building.entity.x-edge.dx*.05),y=Math.floor(p.y-building.entity.y-edge.dy*.05);
  const unit=facadeLayout(building).byCell.get(`${x},${y},0`);
  return unit?.id===entrance.unitId&&entrance.bit===sideBit;
}

// Use the full wall unless its actual opening needs clearance.
export function fitGraffitiToWall(city,support){
  if(support?.kind!=='street-graffiti'||support.surface!=='wall')return false;
  // A merged piece already carries the height of every floor it covers.
  if((support.tileHeight||1)>1||(support.floorSpan||1)>1)return false;
  const b=city.building(support.buildingId);if(!b||b.entity.destroyed)return false;
  const base=b.terrain?.base??surfaceElevation(city.world,support.position.x,support.position.y),window=graffitiWallHasWindow(b,support),z=base+(support.floor??0)*CITY_FLOOR_HEIGHT+(window ? .25 : .9),height=window ? .42 : 1.64;
  if(support.position.z===z&&support.height===height)return false;
  support.position={...support.position,z};support.height=height;return true;
}

// Search only nearby surfaces. Every candidate includes a separate standing point:
// paint belongs on the surface, while the person must remain on reachable ground.
export function nearbyGraffitiSurfaces(city,c,radius=4,{allowPaintedWalls=false,allowOverlap=false,surface:requestedSurface=null,groundRectangles=true,visit=null,occupancy=null,buildingId=null,includeBuilding=null}={}){
  const candidates=[],cx=Math.floor(c.entity.x),cy=Math.floor(c.entity.y),world=city.world;
  if(!world?.getTile||!Number.isFinite(world.width)||!Number.isFinite(world.height))return candidates;
  const inspectSurface=(surface,key,position,approach,extra={})=>{
    if(!city.walkable(Math.floor(approach.x),Math.floor(approach.y)))return null;
    const width=extra.width||.86,height=extra.height||.86;
    const sameWallHeight=(other)=>surface!=='wall'||!Number.isFinite(other?.position?.z)||!Number.isFinite(position.z)||
      Math.abs(other.position.z-position.z)<(height+(other.height||1.64))/2-.01;
    // Ground paint is an axis-aligned rectangle; wall paint is a strip along a
    // facade. Both must reject any piece or reserved mission that intersects.
    const overlaps=(other)=>{
      if(!other||other.surface!==surface)return false;
      if(other.paint||other.paper||extra.paint)return surfacePatchesOverlap({surface,key,position,rotation:extra.rotation,buildingId:extra.buildingId,side:extra.side,width,height,paint:extra.paint},other);
      if(other.key===key)return true;
      if(surface==='ground'){
        const ow=other.width||.86,oh=other.height||.86;
        return Math.abs(other.position.x-position.x)<(width+ow)/2-.01&&Math.abs(other.position.y-position.y)<(height+oh)/2-.01;
      }
      if(!sameWallHeight(other))return false;
      return (width>WALL_TILE_WIDTH+.001||(other.width||.86)>WALL_TILE_WIDTH+.001)&&
        Math.hypot(other.position.x-position.x,other.position.y-position.y)<(width+(other.width||.86))/2-.01;
    };
    const support={kind:'street-graffiti',surface,key,position,approach,...extra};
    occupancy??=surfaceOccupancyIndex(city);
    const overlappedArt=[];
    for(const record of occupancy(support)){
      const {kind,value,support:reserved}=record;
      if(kind==='art'){
        if(allowPaintedWalls&&canPosterCoverArtwork(value,support))continue;
        const patchCheck=!!(reserved?.paint||extra.paint);
        const intersects=patchCheck
          ? (reserved?surfacePatchesOverlap(support,reserved):(!reserved||reserved.surface===surface&&sameWallHeight(reserved))&&Math.hypot(value.entity.x-position.x,value.entity.y-position.y)<1.1)
          : (overlaps(reserved)||(!reserved||reserved.surface===surface&&sameWallHeight(reserved))&&Math.hypot(value.entity.x-position.x,value.entity.y-position.y)<1.1);
        if(!intersects)continue;
        if(!allowOverlap)return null;
        if(value.campaignDecorationId!=null||value.support?.kind!=='street-graffiti'||value.support?.paper||value.materialUsed==='panfletos')return null;
        overlappedArt.push(value);
      }
      if(kind==='graffiti'&&overlaps(reserved))return null;
      if(kind==='job'&&reserved?.position){
        const sameWall=reserved.kind==='facade-banner'?{...reserved,surface:'wall'}:reserved;
        if(overlaps(sameWall)||!(reserved.paint||extra.paint)&&sameWallHeight(sameWall)&&Math.hypot(reserved.position.x-position.x,reserved.position.y-position.y)<1.1)return null;
      }
    }
    if(overlappedArt.length){
      support._overlapCount=overlappedArt.length;
      support._overlapWear=streetGraffitiOverlapWearScore(city,overlappedArt);
      support._overlapTargets=overlappedArt.map(art=>art.support).filter(Boolean);
    }
    return support;
  };
  const add=(surface,key,position,approach,extra={})=>{
    if(Math.hypot(approach.x-c.entity.x,approach.y-c.entity.y)>radius)return false;
    const support=inspectSurface(surface,key,position,approach,extra);
    if(!support)return false;
    fitGraffitiToWall(city,support);if(visit)visit(support);else candidates.push(support);return true;
  };
  const groundTiles=[],groundEligible=new Set();
  if(!requestedSurface||requestedSurface==='ground'||requestedSurface==='retaining'){
  for(let y=Math.max(0,cy-radius);y<=Math.min(world.height-1,cy+radius);y++)for(let x=Math.max(0,cx-radius);x<=Math.min(world.width-1,cx+radius);x++){
    if((!requestedSurface||requestedSurface==='ground')&&publicGround(city,x,y)&&PAVED_ROAD_TILES.has(tileAt(world,x,y))){
      groundTiles.push({x,y});groundEligible.add(`${x},${y}`);
    }
    if(requestedSurface&&requestedSurface!=='retaining')continue;
    for(const face of roadRetainingFaces(world,x,y)){
      const edge=edges[face.side],mx=(face.ax+face.bx)/2,my=(face.ay+face.by)/2,low=Math.max(face.lowA,face.lowB),high=Math.min(face.highA,face.highB),length=Math.hypot(face.bx-face.ax,face.by-face.ay);
      if(high-low<.35||length<.45)continue;
      for(const direction of [1,-1]){
        const approach={x:mx+edge.dx*.5*direction,y:my+edge.dy*.5*direction};
        if(!publicGround(city,Math.floor(approach.x),Math.floor(approach.y)))continue;
        const standing=surfaceElevation(world,approach.x,approach.y),height=Math.min(.65,high-low-.08),z=Math.max(low+.04+height/2,Math.min(standing+.7,high-.04-height/2));
        if(z+height/2>high-.02||z-standing>1.4||z-standing<.15)continue;
        add('retaining',`retaining:${x},${y}:${face.side}:${face.from}:${face.to}`,{x:mx+edge.dx*.012*direction,y:my+edge.dy*.012*direction,z},approach,{tileX:x,tileY:y,side:face.side,from:face.from,to:face.to,rotation:edge.rotation+(direction<0?Math.PI:0),width:Math.min(.86,length-.08),height});
      }
    }
  }
  }
  // Each top-left corner of a paved block grows one rectangle. The preset
  // shapes keep 4x4 and 7x9 available; the maximal rectangle covers larger lots.
  const span=Math.max(1,2*radius+1);
  // Advertising accepts only 1x1 paint, including the original corner key.
  if(!groundRectangles)for(const {x,y} of groundTiles){
    if(groundEligible.has(`${x-1},${y}`)||groundEligible.has(`${x},${y-1}`))continue;
    add('ground',`ground:${x},${y}:1x1`,{x:x+.5,y:y+.5,z:surfaceElevation(world,x+.5,y+.5)},{x:x+.5,y:y+.5},{tileX:x,tileY:y,tileWidth:1,tileHeight:1,width:WALL_TILE_WIDTH,height:WALL_TILE_WIDTH});
  }
  if(groundRectangles)for(const {x,y} of groundTiles){
    if(groundEligible.has(`${x-1},${y}`)||groundEligible.has(`${x},${y-1}`))continue;
    let maxW=0;while(maxW<span&&groundEligible.has(`${x+maxW},${y}`))maxW++;
    let maxH=0;
    grow:while(maxH<span){
      for(let dx=0;dx<maxW;dx++)if(!groundEligible.has(`${x+dx},${y+maxH}`))break grow;
      maxH++;
    }
    if(!maxW||!maxH)continue;
    const shapes=GROUND_SHAPES.slice();
    if(!shapes.some(([w,h])=>w===maxW&&h===maxH))shapes.push([maxW,maxH]);
    for(const [w,h] of shapes){
      if(w>maxW||h>maxH)continue;
      const position={x:x+w/2,y:y+h/2,z:surfaceElevation(world,x+w/2,y+h/2)};
      let approach={x:x+.5,y:y+.5},best=Infinity;
      for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++){
        const px=x+dx+.5,py=y+dy+.5,distance=Math.hypot(px-c.entity.x,py-c.entity.y);
        if(distance<best){best=distance;approach={x:px,y:py};}
      }
      add('ground',`ground:${x},${y}:${w}x${h}`,position,approach,{tileX:x,tileY:y,tileWidth:w,tileHeight:h,width:w*WALL_TILE_WIDTH,height:h*WALL_TILE_WIDTH});
    }
  }
  // Single tiles remain available when a mural rectangle is blocked by art.
  for(const {x,y} of groundTiles){
    add('ground',`ground:${x},${y}`,{x:x+.5,y:y+.5,z:surfaceElevation(world,x+.5,y+.5)},{x:x+.5,y:y+.5},{tileX:x,tileY:y,tileWidth:1,tileHeight:1,width:WALL_TILE_WIDTH,height:WALL_TILE_WIDTH});
  }
  const wallBuildings=buildingId==null?city.buildings:typeof city.building==='function'?[city.building(buildingId)].filter(Boolean):city.buildings.filter(b=>b.id===buildingId);
  if(!requestedSurface||requestedSurface==='wall')for(const b of wallBuildings){
    if(b.entity.destroyed||b.constructionKind==='open-air'||b.active===false||buildingId==null&&b.officeTenantOf||!b.width||!b.depth)continue;
    if(b.entity.x>cx+radius+1||b.entity.y>cy+radius+1||b.entity.x+b.width<cx-radius||b.entity.y+b.depth<cy-radius)continue;
    if(includeBuilding&&!includeBuilding(b))continue;
    for(let side=0;side<4;side++){
      const edge=edges[side],horizontal=side%2===0,length=horizontal?b.width:b.depth,segments=[];
      for(let offset=.5;offset<length;offset++){
        const x=b.entity.x+(horizontal?offset:side===1?b.width:0),y=b.entity.y+(horizontal?side===2?b.depth:0:offset),approach={x:x+edge.dx*.5,y:y+edge.dy*.5};
        if(b.door&&Math.hypot(approach.x-b.door.x,approach.y-b.door.y)<1.05)continue;
        if(!publicGround(city,Math.floor(approach.x),Math.floor(approach.y)))continue;
        const base=b.terrain?.base??surfaceElevation(world,x,y),standing=surfaceElevation(world,approach.x,approach.y),z=base+.25;
        if(z-standing<.05||z-standing>1.4)continue;
        const position={x:x+edge.dx*.025,y:y+edge.dy*.025,z},key=`wall:${b.id}:${side}:${offset}`,
          unit=(b.units||[]).find(u=>u.z===0&&u.x===Math.floor(position.x-b.entity.x-edge.dx*.05)&&u.y===Math.floor(position.y-b.entity.y-edge.dy*.05)),
          probe={kind:'street-graffiti',surface:'wall',key,buildingId:b.id,side,rotation:edge.rotation,position,approach,width:WALL_TILE_WIDTH,height:.42,...(unit?{unitIds:[unit.id]}:{})};
        if(graffitiWallHasWindow(b,probe,city.world)||graffitiWallHasBalcony(b,probe)||graffitiWallHasDoor(b,probe))continue;
        fitGraffitiToWall(city,probe);
        const extra={buildingId:b.id,side,rotation:edge.rotation,width:WALL_TILE_WIDTH,height:probe.height,tileWidth:1,tileHeight:1,...(unit?{unitIds:[unit.id]}:{})};
        const inspected=inspectSurface('wall',key,probe.position,approach,extra);
        const available=!!inspected&&!inspected._overlapCount;
        const segment={offset,position:probe.position,approach,key,height:probe.height,unitId:unit?.id??null,available,overlappable:!!inspected};
        segments.push(segment);
        if(inspected&&Math.hypot(approach.x-c.entity.x,approach.y-c.entity.y)<=radius){
          fitGraffitiToWall(city,inspected);if(visit)visit(inspected);else candidates.push(inspected);
        }
      }
      // Merge 2..MAX_WIDE_GRAFFITI_TILES neighbours whose wall band is identical, so multi-tile
      // pieces never cross a window line or a terrain step.
      for(let span=2;span<=Math.min(MAX_WIDE_GRAFFITI_TILES,segments.length);span++){
        for(let i=0;i+span<=segments.length;i++){
          const slice=segments.slice(i,i+span);
          if(slice.some(s=>allowOverlap?!s.overlappable:!s.available))continue;
          const first=slice[0];
          let contiguous=true,closest=first,bestDist=Math.hypot(first.approach.x-c.entity.x,first.approach.y-c.entity.y);
          for(let k=1;k<slice.length;k++){
            if(Math.abs(slice[k].offset-slice[k-1].offset-1)>1e-6||Math.abs(slice[k].position.z-first.position.z)>.001||Math.abs(slice[k].height-first.height)>.001){contiguous=false;break;}
            const d=Math.hypot(slice[k].approach.x-c.entity.x,slice[k].approach.y-c.entity.y);
            if(d<bestDist){bestDist=d;closest=slice[k];}
          }
          if(!contiguous||bestDist>radius)continue;
          const unitIds=slice.map(s=>s.unitId).filter((id,index,list)=>id!=null&&list.indexOf(id)===index);
          const avg=fn=>slice.reduce((sum,s)=>sum+fn(s),0)/span;
          add('wall',`wall:${b.id}:${side}:${slice.map(s=>s.offset).join('+')}`,
            {x:avg(s=>s.position.x),y:avg(s=>s.position.y),z:first.position.z},
            closest.approach,
            {buildingId:b.id,side,rotation:edge.rotation,width:WALL_TILE_WIDTH*span,height:first.height,tileWidth:span,tileHeight:1,...(unitIds.length?{unitIds}:{})});
        }
      }
    }
  }
  // Prefer full-height multi-tile walls (wider wins over single tiles); deprioritize low below-window strips.
  const rank=s=>{
    const tiles=Math.max(1,Math.round((s.width||WALL_TILE_WIDTH)/WALL_TILE_WIDTH)),distance=Math.hypot(s.approach.x-c.entity.x,s.approach.y-c.entity.y);
    if(s.surface==='ground')return distance-Math.sqrt((s.width||WALL_TILE_WIDTH)*(s.height||WALL_TILE_WIDTH))*.35;
    return distance-(s.surface==='wall'?(tiles-1)*WIDE_WALL_PREFERENCE:0)+(s.surface==='wall'&&(s.height||1)<1?2.5:0);
  };
  return candidates.sort((a,b)=>{
    if(allowOverlap){
      const oa=a._overlapCount?1:0,ob=b._overlapCount?1:0;
      if(oa!==ob)return oa-ob;
      if(oa&&ob){
        const diff=(b._overlapWear??0)-(a._overlapWear??0);
        if(Math.abs(diff)>.01)return diff;
      }
    }
    return Number(a.surface==='ground')-Number(b.surface==='ground')||rank(a)-rank(b);
  });
}

export function graffitiSurfaceExists(city,support){
  if(support?.kind!=='street-graffiti')return false;
  if(support.surface==='wall'){
    const b=city.building(support.buildingId),floors=b?.floors||1,topo=(support.floor??0)+(support.tileHeight||1)-1;
    if(!b||b.entity.destroyed||(support.floor??0)>=floors||topo>=floors)return false;
    const {byId}=facadeLayout(b);
    if(support.unitId!=null&&!byId.has(support.unitId)||support.unitIds?.some(id=>!byId.has(id)))return false;
    if(graffitiWallHasWindow(b,support)||graffitiWallHasBalcony(b,support)||graffitiWallHasDoor(b,support))return false;
    const edge=edges[support.side],boundary=support.side===0?b.entity.y:support.side===1?b.entity.x+b.width:support.side===2?b.entity.y+b.depth:b.entity.x;
    return Math.abs((support.side%2?support.position.x-edge.dx*.025:support.position.y-edge.dy*.025)-boundary)<.01;
  }
  if(support.surface==='ground'){
    if(support.tileX==null||support.tileY==null){
      const tx=Math.floor(support.position?.x??0),ty=Math.floor(support.position?.y??0);
      return publicGround(city,tx,ty);
    }
    const largura=Math.max(1,support.tileWidth||1),altura=Math.max(1,support.tileHeight||1);
    for(let dy=0;dy<altura;dy++)for(let dx=0;dx<largura;dx++){
      const x=support.tileX+dx,y=support.tileY+dy;
      if(!PAVED_ROAD_TILES.has(tileAt(city.world,x,y))||tileAt(city.world,x,y)===undefined||!publicGround(city,x,y))return false;
    }
    return true;
  }
  return roadRetainingFaces(city.world,support.tileX,support.tileY).some(face=>face.side===support.side&&Math.abs(face.from-support.from)<.001&&Math.abs(face.to-support.to)<.001&&support.position.z-support.height/2>=Math.max(face.lowA,face.lowB)&&support.position.z+support.height/2<=Math.min(face.highA,face.highB));
}

// World-space vertices make ground paint follow the same terrain triangles as
// the street. Vertical paint sits just outside its wall, without a display stand.
export function graffitiSurfaceVertices(world,support){
  const {position:p,width:w,height:h}=support;
  const paint=support.paint;
  const pw=paint?.width??w,ph=paint?.height??h,angle=paint?.angle||0,ox=paint?.offsetX||0;
  const cos=Math.cos(angle),sin=Math.sin(angle);
  if(support.surface==='ground'){
    const oy=paint?.offsetY??paint?.offsetZ??0;
    return [[-pw/2,-ph/2],[pw/2,-ph/2],[pw/2,ph/2],[-pw/2,ph/2]].flatMap(([u,v])=>{
      const x=p.x+ox+u*cos-v*sin,y=p.y+oy+u*sin+v*cos;
      return [x,surfaceElevation(world,x,y)+.018,y];
    });
  }
  const oz=paint?.offsetZ||0;
  const tx=Math.cos(support.rotation||0),tz=-Math.sin(support.rotation||0);
  return [[-pw/2,-ph/2],[pw/2,-ph/2],[pw/2,ph/2],[-pw/2,ph/2]].flatMap(([u,v])=>{
    const ru=ox+u*cos-v*sin,rv=oz+u*sin+v*cos;
    return [p.x+tx*ru,p.z+rv,p.y+tz*ru];
  });
}
