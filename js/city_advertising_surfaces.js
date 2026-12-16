import {CITY_FLOOR_HEIGHT,buildingFacadeBannerSupport} from './city_building_geometry.js';
import {nearbyGraffitiSurfaces,graffitiSurfaceExists,graffitiWallHasWindow,graffitiWallHasBalcony,graffitiWallHasDoor,canPosterCoverArtwork,surfacePatchesOverlap} from './city_graffiti_surfaces.js';
import {upperGraffitiSurfaceCandidates} from './city_graffiti_access.js';
import {surfaceElevation,terrainWalkable,isRoadAt} from './city_terrain.js';
import {surfaceOccupancyIndex} from './city_surface_occupancy.js';

const SIDES=['north','east','south','west'];
const wallSupport=support=>support?.kind==='facade-banner'?{...support,surface:'wall',side:SIDES.indexOf(support.side)}:support;
const live=building=>building?.entity&&!building.entity.destroyed;
const footprint=building=>({x:building.entity.x,y:building.entity.y,width:building.width,depth:building.depth,rotation:building.rotation||0});
const sameFootprint=(building,record)=>!record||Object.entries(footprint(building)).every(([key,value])=>record[key]===value);
const inside=(building,x,y)=>live(building)&&x>=building.entity.x&&x<building.entity.x+building.width&&y>=building.entity.y&&y<building.entity.y+building.depth;
const walkable=(city,point)=>Number.isFinite(point?.x)&&Number.isFinite(point?.y)&&city.walkable(Math.floor(point.x),Math.floor(point.y));

export function advertisementSurfaceLabel(support){
  if(support?.kind==='facade-banner')return 'Fachada de prédio';
  return ({wall:'Parede / pichação publicitária',ground:'Chão',retaining:'Arrimo',bench:'Encosto de banco',sign:'Placa de anúncio'})[support?.surface]||'Superfície urbana';
}

function clearSignSite(city,point){
  const x=Math.floor(point.x),y=Math.floor(point.y),key=`${x},${y}`;
  if(!walkable(city,point)||!terrainWalkable(city.world,x,y)||isRoadAt(city.world,x,y)||city.occupied?.has(key)||city.nature?.tiles?.has(key))return false;
  if(city.buildings.some(building=>inside(building,point.x,point.y)||live(building)&&building.door&&Math.hypot(building.door.x-point.x,building.door.y-point.y)<1.3))return false;
  return !(city.furniture?.benches||[]).some(bench=>Math.hypot(bench.x-point.x,bench.y-point.y)<.8);
}

function benchSurface(city,bench){
  if(bench.kind&&bench.kind!=='bench')return null;
  const angle=bench.angle||0,sin=Math.sin(angle),cos=Math.cos(angle),z=surfaceElevation(city.world,bench.x,bench.y);
  // Colonial street benches have their back slats at local z=-.145. The
  // poster sits on their rear face, clear of both seated people and the wood.
  return {kind:'street-graffiti',surface:'bench',key:`advertisement:bench:${bench.id}`,benchId:bench.id,
    position:{x:bench.x-sin*.171,y:bench.y-cos*.171,z:z+.53},
    approach:{x:bench.x-sin*.75,y:bench.y-cos*.75},rotation:angle+Math.PI,width:.56,height:.29,
    benchAnchor:{x:bench.x,y:bench.y,angle}};
}

function facadePlacement(city,building){
  if(!live(building)||building.constructionKind==='open-air'||!building.width||!building.depth)return null;
  // Building dimensions and its doorway already use world coordinates. The
  // placement helper must not rotate that footprint a second time.
  return buildingFacadeBannerSupport({...building,rotation:0},{isRoadAt:(x,y)=>isRoadAt(city.world,x,y)});
}
function facadeSurface(city,building,{checkApproach=true,placement=null,floor=placement?.floor??0}={}){
  if(!live(building)||building.constructionKind==='open-air'||!building.width||!building.depth)return null;
  if(!Number.isInteger(floor)||floor<0||floor>=(building.floors||1))return null;
  const banner=placement||facadePlacement(city,building);
  if(!banner)return null;
  const side=SIDES.indexOf(banner.side),normal={x:Math.sin(banner.rotation),y:Math.cos(banner.rotation)},
    approach={x:banner.position.x+normal.x*.55,y:banner.position.y+normal.y*.55},
    position={...banner.position,z:(building.terrain?.base??surfaceElevation(city.world,banner.position.x,banner.position.y))+floor*CITY_FLOOR_HEIGHT+1.59},
    horizontal=side%2===0,along=horizontal?position.x-building.entity.x:position.y-building.entity.y,
    units=(building.units||[]).filter(unit=>unit.z===floor&&(horizontal?(side===0?unit.y===0:unit.y===building.depth-1):(side===1?unit.x===building.width-1:unit.x===0))&&Math.abs((horizontal?unit.x:unit.y)+.5-along)<1.34),
    unitIds=units.map(unit=>unit.id),wall={kind:'street-graffiti',surface:'wall',side,floor,position,approach,unitIds};
  if(floor>0){
    for(let offset=Math.max(0,Math.floor(along-.84));offset<Math.min(horizontal?building.width:building.depth,Math.ceil(along+.84));offset++)if(!units.some(unit=>(horizontal?unit.x:unit.y)===offset))return null;
  }
  if(checkApproach&&!walkable(city,approach)||graffitiWallHasWindow(building,wall,city.world)||graffitiWallHasBalcony(building,wall)||graffitiWallHasDoor(building,wall))return null;
  return {...banner,key:`advertisement:facade:${building.id}:${banner.side}${floor?`:${floor}`:''}`,position,approach,width:1.68,height:.72,unitIds,buildingAnchor:footprint(building),
    ...(floor?{floor,accessPoint:{x:position.x-normal.x*.225,y:position.y-normal.y*.225,z:floor*CITY_FLOOR_HEIGHT}}:{})};
}

function signSurface(city,building){
  const facade=facadeSurface(city,building);
  if(!facade)return null;
  const sin=Math.sin(facade.rotation),cos=Math.cos(facade.rotation),
    position={x:facade.position.x+sin*.9,y:facade.position.y+cos*.9};
  if(!clearSignSite(city,position))return null;
  const approach={x:position.x+sin*.7,y:position.y+cos*.7};
  if(!walkable(city,approach))return null;
  return {kind:'street-graffiti',surface:'sign',key:`advertisement:sign:${building.id}:${facade.side}`,buildingId:building.id,
    position:{...position,z:surfaceElevation(city.world,position.x,position.y)+1.15},approach,
    rotation:facade.rotation,width:1.2,height:.65,buildingAnchor:footprint(building)};
}

function overlaps(a,b){
  if(!a?.position||!b?.position)return false;
  if(a.key&&a.key===b.key)return true;
  if(a.surface==='bench'||b.surface==='bench')return a.surface===b.surface&&a.benchId===b.benchId;
  if(a.surface==='ground'||b.surface==='ground')return a.surface===b.surface&&
    Math.abs(a.position.x-b.position.x)<((a.width||.86)+(b.width||.86))/2-.01&&
    Math.abs(a.position.y-b.position.y)<((a.height||.86)+(b.height||.86))/2-.01;
  const angle=a.rotation||0,dx=b.position.x-a.position.x,dy=b.position.y-a.position.y,
    samePlane=Math.abs(Math.sin(angle-(b.rotation||0)))<.01&&Math.abs(dx*Math.sin(angle)+dy*Math.cos(angle))<.16;
  return samePlane&&Math.abs(dx*Math.cos(angle)-dy*Math.sin(angle))<((a.width||1.68)+(b.width||1.68))/2-.01&&
    Math.abs((a.position.z||0)-(b.position.z||0))<((a.height||.72)+(b.height||.72))/2-.01;
}

function occupiedSupport(city,support){
  // Ordinary commissioned banners predate advertising and store only x/y.
  // Give them their rendered wall height before comparing occupied rectangles.
  if(support?.kind!=='facade-banner'||Number.isFinite(support.position?.z))return support;
  const building=city.building(support.buildingId);if(!building||!support.position)return support;
  return {...support,position:{...support.position,z:(building.terrain?.base??surfaceElevation(city.world,support.position.x,support.position.y))+1.59}};
}

// Installed paper remains underneath a new sheet; active installations still
// reserve their working area. Keep this allowance local to advertising searches.
function canPosterCoverInstalledArtwork(piece,support){
  if(canPosterCoverArtwork(piece,support))return true;
  const target=wallSupport(support),previous=wallSupport(piece?.support);
  if(!(previous?.paper||piece?.materialUsed==='panfletos'||piece?.format==='poster')||
    !['wall','retaining'].includes(target?.surface)||previous?.surface!==target.surface||!target.position||!previous.position)return false;
  const angle=target.rotation||0,dx=previous.position.x-target.position.x,dy=previous.position.y-target.position.y;
  if(Math.cos(angle-(previous.rotation||0))<.99||Math.abs(dx*Math.sin(angle)+dy*Math.cos(angle))>=.16)return false;
  return target.surface==='wall'?previous.buildingId===target.buildingId&&previous.side===target.side:
    ['tileX','tileY','side','from','to'].every(key=>previous[key]===target[key]);
}

function installedPosterOverlapCount(city,support,occupancy){
  const target=wallSupport(support);
  if(!['wall','retaining'].includes(target.surface))return 0;
  let count=0;
  for(const {kind,value,support:reserved} of occupancy(support)){
    if(kind!=='art'||!(reserved?.paper||value.materialUsed==='panfletos'||value.format==='poster')||!canPosterCoverInstalledArtwork(value,support))continue;
    // Count the visible sheet, including tilt and offsets, rather than its
    // entire structural wall band. Paint underneath does not crowd out paper.
    if(surfacePatchesOverlap(target,wallSupport(occupiedSupport(city,reserved))))count++;
  }
  return count;
}

export function advertisementSurfaceAvailable(city,support,{jobId=null,artId=null,format=null,campaignMissionId=null,occupancy=null}={}){
  if(!support?.position)return false;
  const poster=format==='poster'||format==null&&!!support.paper;
  for(const {kind,value,support:reserved} of (occupancy||surfaceOccupancyIndex(city,support))(support)){
    if(kind==='art'&&value.id!==artId&&!(poster&&canPosterCoverInstalledArtwork(value,support))&&overlaps(support,occupiedSupport(city,reserved)))return false;
    if(kind==='graffiti'&&overlaps(support,reserved))return false;
    if(kind==='campaign'&&value.id!==campaignMissionId&&overlaps(support,reserved))return false;
    if(kind==='job'&&value.id!==jobId&&(value.status==='open'||value.status==='working')&&overlaps(support,occupiedSupport(city,reserved)))return false;
  }
  return true;
}

/** Candidate surfaces include a reachable standing point, separate from the artwork. */
function searchAdvertisementSurfaces(city,company,{surface='wall',radius=18,areaBuildingId=null,format=null,buildingId=null,preferWideWalls=format==='poster',occupancy:sharedOccupancy=null}={},selection=null){
  const area=areaBuildingId==null?company:city.building(areaBuildingId);
  if(areaBuildingId!=null&&!live(area))return [];
  const origin=area?.door||area?.entity;
  if(!Number.isFinite(origin?.x)||!Number.isFinite(origin?.y)||!Number.isFinite(radius)||radius<0)return [];
  const supports=[];
  let occupancy=sharedOccupancy;
  const nearbyOccupancy=support=>(occupancy??=surfaceOccupancyIndex(city))(support);
  // The street graffiti search also reserves distance around an artwork's
  // anchor. An installation on another floor does not occupy that ground wall.
  const groundOccupancy=support=>[...nearbyOccupancy(support)].filter(({kind,value,support:reserved})=>{
    if(format==='poster'&&kind==='art'&&canPosterCoverInstalledArtwork(value,support))return false;
    const occupied=occupiedSupport(city,reserved);
    return support.surface!=='wall'||!occupied?.position||occupied.key===support.key||
      Math.abs((support.position.z||0)-(occupied.position.z||0))<((support.height||.86)+(occupied.height||.72))/2-.01;
  });
  // Bound the standing point outside the footprint, including center snapping.
  // Even the widest poster earns at most 1.6 tiles.
  const margin=surface==='sign'?2:1,bonus=surface==='wall'&&preferWideWalls?1.6:0;
  const includeBuilding=b=>{
    if(!b.width||!b.depth)return true;
    const dx=Math.max(0,b.entity.x-origin.x-margin,origin.x-b.entity.x-b.width-margin);
    const dy=Math.max(0,b.entity.y-origin.y-margin,origin.y-b.entity.y-b.depth-margin);
    const lowerBound=Math.hypot(dx,dy);
    return lowerBound<=radius&&(!selection?.best||selection.key!=null||selection.best.paperOverlaps>0||lowerBound-bonus<=selection.best.score);
  };
  const add=support=>{
    if(!support||selection?.key!=null&&support.key!==selection.key)return;
    // Routes stop at tile centers; the center of an even-width wall band can
    // fall between them, outside the installer's working reach.
    if(format==='poster'&&preferWideWalls&&support?.surface==='wall'&&(support.tileWidth||1)>1)support={...support,approach:{x:Math.floor(support.approach.x)+.5,y:Math.floor(support.approach.y)+.5}};
    const distance=Math.hypot(support.approach.x-origin.x,support.approach.y-origin.y);
    if(distance>radius)return;
    const score=surfaceScore(support,distance,preferWideWalls);
    const best=selection?.key==null?selection?.best:null;
    if(best?.paperOverlaps===0&&(score>best.score||score===best.score&&support.key.localeCompare(best.support.key)>=0))return;
    if(support.surface==='wall'&&support.floor>0&&!advertisementSurfaceExists(city,support))return;
    if(!walkable(city,support.approach)||!advertisementSurfaceAvailable(city,support,{format,occupancy:nearbyOccupancy}))return;
    if(support.buildingId!=null){const b=city.building(support.buildingId);if(b)support.buildingAnchor=footprint(b);}
    const candidate={support,score,paperOverlaps:format==='poster'?installedPosterOverlapCount(city,support,nearbyOccupancy):0};
    if(selection){
      if(!selection.best||compareAdvertisementCandidates(candidate,selection.best)<0)selection.best=candidate;
    }else supports.push(candidate);
  };
  if(['wall','ground','retaining'].includes(surface)){
    nearbyGraffitiSurfaces(city,{entity:origin},Math.floor(radius),{allowPaintedWalls:format==='poster',surface,groundRectangles:false,visit:add,occupancy:groundOccupancy,buildingId,includeBuilding});
    if(surface==='wall')for(const support of upperGraffitiSurfaceCandidates(city,{entity:origin},radius,{ignoreOccupancy:true,buildingId,singleFloorOnly:true,includeBuilding})){
      add({...support,unitIds:support.unitIds||[support.unitId]});
    }
  }else if(surface==='bench')for(const bench of city.furniture?.benches||[])add(benchSurface(city,bench));
  else if(surface==='facade'||surface==='sign'){
    const buildings=buildingId==null?city.buildings:typeof city.building==='function'?[city.building(buildingId)].filter(Boolean):city.buildings.filter(b=>b.id===buildingId);
    for(const building of buildings)if(building.active!==false&&live(building)&&includeBuilding(building)){
      if(surface==='sign')add(signSurface(city,building));
      else{
        const placement=facadePlacement(city,building);if(!placement)continue;
        for(let floor=0;floor<(building.floors||1);floor++)add(facadeSurface(city,building,{floor,placement}));
      }
    }
  }
  return supports.sort(compareAdvertisementCandidates).map(candidate=>candidate.support);
}

function surfaceScore(s,distance,preferWideWalls){
  return distance-(preferWideWalls&&s.surface==='wall'?Math.min(2,Math.max(0,(s.width||.86)-.86))*.8:0);
}
function compareAdvertisementCandidates(a,b){
  // Fill unused wall space first, then spread additional layers across the
  // least crowded supports. Explicit support keys can still select any layer.
  return a.paperOverlaps-b.paperOverlaps||a.score-b.score||a.support.key.localeCompare(b.support.key);
}

export function advertisementSurfaces(city,company,options={}){
  return searchAdvertisementSurfaces(city,company,options);
}

/** Automatic orders need one winner, without retaining and sorting every candidate. */
export function selectAdvertisementSurface(city,company,options={},supportKey=null){
  const selection={key:supportKey,best:null};
  searchAdvertisementSurfaces(city,company,options,selection);
  return selection.best?.support??null;
}

/** Structural validation deliberately ignores the artwork/job occupying this support. */
export function advertisementSurfaceExists(city,support){
  if(!support?.position)return false;
  const building=support.buildingId!=null?city.building(support.buildingId):null;
  if(support.buildingId!=null&&(!live(building)||!sameFootprint(building,support.buildingAnchor)))return false;
  if((support.floor??0)>0){
    const ids=support.unitIds?.length?support.unitIds:support.unitId!=null?[support.unitId]:[];
    if(!Number.isInteger(support.floor)||!ids.length||ids.some(id=>!building?.units?.some(unit=>unit.id===id&&unit.z===support.floor)))return false;
  }
  if(support.surface==='bench'){
    const bench=(city.furniture?.benches||[]).find(b=>b.id===support.benchId),expected=bench&&benchSurface(city,bench);
    return !!expected&&['x','y','z'].every(axis=>Math.abs(expected.position[axis]-support.position[axis])<.01)&&Math.abs(expected.rotation-(support.rotation||0))<.01;
  }
  if(support.surface==='sign')return !!building&&clearSignSite(city,support.position)&&Math.abs(support.position.z-surfaceElevation(city.world,support.position.x,support.position.y)-1.15)<.01;
  if(support.kind==='facade-banner'){
    const side=SIDES.indexOf(support.side);if(side<0)return false;
    const {width,depth}=building,p=support.position,
      boundary=side===0?building.entity.y-.025:side===1?building.entity.x+width+.025:side===2?building.entity.y+depth+.025:building.entity.x-.025,
      along=side%2?p.y-building.entity.y:p.x-building.entity.x,length=side%2?depth:width;
    if(Math.abs((side%2?p.x:p.y)-boundary)>.01||along<0||along>length||support.unitIds?.some(id=>!building.units?.some(unit=>unit.id===id)))return false;
    // Road paving can change which facade the placement search prefers. An
    // installed banner keeps its original wall until that wall itself changes.
    const expected=facadeSurface(city,building,{checkApproach:false,placement:support});
    return !!expected&&(!Number.isFinite(p.z)||Math.abs(p.z-expected.position.z)<.01)&&
      (!(support.floor>0)||expected.unitIds.length===(support.unitIds?.length||0)&&expected.unitIds.every(id=>support.unitIds.includes(id)));
  }
  return ['wall','ground','retaining'].includes(support.surface)&&graffitiSurfaceExists(city,support);
}

/** Rent follows legal owners of the covered rooms, never their tenants. */
export function advertisementOwners(city,support){
  const building=support?.buildingId!=null?city.building(support.buildingId):null;
  if(!building||building.municipal)return [{accountId:'treasury',share:1}];
  const ids=support.unitIds?.length?support.unitIds:support.unitId!=null?[support.unitId]:null,
    units=ids?building.units?.filter(unit=>ids.includes(unit.id)):building.units,
    fallback=city.society?.citizen(building.ownerId)?.accountId||building.accountId,
    owners=(units||[]).map(unit=>unit.ownerId||fallback).filter(Boolean);
  if(!owners.length&&fallback)owners.push(fallback);
  if(!owners.length)return [];
  const counts=new Map();for(const accountId of owners)counts.set(accountId,(counts.get(accountId)||0)+1);
  return [...counts].map(([accountId,count])=>({accountId,share:count/owners.length})).sort((a,b)=>a.accountId.localeCompare(b.accountId));
}
