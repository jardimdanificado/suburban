import {TerrainTrackMotion,animalTrackProfile} from './terrain_tracks.js';
import {DIRT_COLORS,soilDirt,washDirt} from './city_dirt.js';
import {surfaceElevation} from './city_terrain.js';
import {BOAT_HULL_DIMENSIONS,BOAT_CLASSES} from './boat_types.js';
import {baseTerrainTile,TILE_WATER,TILE_VOID,TILE_SAND,TILE_ROAD_SAND,TILE_FLOOR,TILE_HILL,TILE_ROAD_GRASS,TILE_ROAD_HILL,FARM_TILES} from './world_gen.js';
import {grassDirtMultiplier} from './grass_growth.js';
import {artworkTrafficFace} from './city_artwork_durability.js';

// Only physical dirt/load lives in the state graph. All indexes and sampling
// history stay local to the authoritative city and never enlarge snapshots.
const local=new WeakMap(),sourceCaches=new WeakMap();
const BUCKET=2,SPLASH_RADIUS=1.1;
// Signed bucket coordinates include the small margin around the map edges.
const bucketKey=(bx,by)=>bx*65536+by;
const key=(x,y)=>bucketKey(Math.floor(x/BUCKET),Math.floor(y/BUCKET));
const tileAt=(world,x,y)=>x<0||y<0||x>=world.width||y>=world.height?TILE_VOID:world.getTile?world.getTile(x,y):world.map?.[y*world.width+x];
const clamp01=n=>Math.max(0,Math.min(1,n));
function addBucket(grid,item,minX=item.x,minY=item.y,maxX=item.x,maxY=item.y){
  for(let y=Math.floor(minY/BUCKET);y<=Math.floor(maxY/BUCKET);y++)for(let x=Math.floor(minX/BUCKET);x<=Math.floor(maxX/BUCKET);x++){const k=bucketKey(x,y);let list=grid.get(k);if(!list)grid.set(k,list=[]);list.push(item);}
}
function sourceIndex(city){
  const sanitation=city.sanitation,art=city.justice?.art;
  const signature=`${city.minute}:${sanitation?.stainRevision||0}:${sanitation?.fecesRevision||0}:${sanitation?.stains?.size||0}:${sanitation?.streetFeces?.size||0}:${city.justice?.artRevision||0}:${art?.length||0}`;
  let cache=sourceCaches.get(city);if(cache?.signature===signature)return cache.grid;
  const grid=new Map();
  const add=(x,y,width,height,kind,color,amount,priority)=>{if(!Number.isFinite(x)||!Number.isFinite(y))return;const source={x,y,width,height,kind,color,amount:clamp01(amount),priority};addBucket(grid,source,x-width/2,y-height/2,x+width/2,y+height/2);};
  for(const stain of sanitation?.stains?.values()||[])if(stain.scope==='street'&&stain.amount>0){const kind=stain.kind==='blood'?'sangue':stain.kind==='mud'?'barro':stain.kind==='paint'?'tinta':stain.kind;if(DIRT_COLORS[kind]!=null)add(stain.x,stain.y,(stain.radius||.35)*2,(stain.radius||.35)*2,kind,stain.color??DIRT_COLORS[kind],kind==='tinta'?Math.min(.06,.02+stain.amount*.01):Math.min(1,.3+stain.amount*.25),kind==='barro'?2:4);}
  for(const [cell,pile]of sanitation?.streetFeces||[])if(pile.amount>0){const comma=cell.indexOf(','),x=Number(cell.slice(0,comma))+.5,y=Number(cell.slice(comma+1))+.5;add(x,y,.7,.7,'bosta',DIRT_COLORS.bosta,Math.min(1,.5+pile.amount*.15),5);}
  // Only the visible, traffic-susceptible face can transfer loose pigment.
  // Legacy smudges on the protected commercial base remain saved but inert.
  for(const piece of art||[]){const face=artworkTrafficFace(piece);if(piece.entity?.destroyed||!face||piece.support?.kind!=='street-graffiti'||piece.support.surface!=='ground'||(face.wearProgress||0)>=1)continue;const support=piece.support,feces=face===piece&&piece.materialUsed==='fezes',colorFace=piece.layers?.at(-1)||piece,color=face===piece?(piece.renderedInkColor??colorFace.color??piece.color):(face.renderedInkColor??face.color??piece.renderedInkColor??piece.color);add(support.position?.x??piece.entity.x,support.position?.y??piece.entity.y,support.width||.86,support.height||.86,feces?'bosta':'tinta',color??DIRT_COLORS.tinta,feces?.85:.04,4);}
  sourceCaches.set(city,{signature,grid});return grid;
}

/** Prevalent loose material at one ground contact. Clean paving has none. */
export function groundDirtAt(city,x,y){
  return contactDirtAt(city,x,y,null);
}
function contactDirtAt(city,x,y,sources,sampledTile){
  const world=city?.world;if(!world)return null;
  const tile=sampledTile??tileAt(world,Math.floor(x),Math.floor(y));if(tile===TILE_WATER||tile===TILE_VOID)return null;
  let best=null;
  for(const source of (sources||sourceIndex(city)).get(key(x,y))||[]){if(Math.abs(x-source.x)>source.width/2||Math.abs(y-source.y)>source.height/2)continue;if(!best||source.priority>best.priority||source.priority===best.priority&&source.amount>best.amount)best=source;}
  if(best)return {kind:best.kind,color:best.color,amount:best.amount};
  if(tile===TILE_SAND||tile===TILE_ROAD_SAND)return {kind:'areia',color:DIRT_COLORS.areia,amount:.16};
  if(tile===TILE_ROAD_GRASS||tile===TILE_ROAD_HILL)return {kind:'barro',color:DIRT_COLORS.barro,amount:city.weather?.wetness>.35?.32:.25};
  if(FARM_TILES.has(tile))return {kind:'barro',color:DIRT_COLORS.barro,amount:.28};
  if(baseTerrainTile(tile)===TILE_FLOOR||baseTerrainTile(tile)===TILE_HILL)return {kind:'terra',color:DIRT_COLORS.terra,amount:Math.min(.22,.08*grassDirtMultiplier(city.nature?.grass,world,x,y,tile))};
  return null;
}

function groundHeight(city,x,y){return surfaceElevation(city.world,x,y);}
function aboveGround(city,subject,type,x,y){
  // Fauna altitude is relative to the surface; the other subjects only need a
  // terrain sample when they have an explicit absolute altitude.
  if(type==='animal')return Math.abs(subject.altitude||0)>.65;
  const height=Number.isFinite(subject.entity?.altitude)?subject.entity.altitude:subject.altitude;
  return Number.isFinite(height)&&Math.abs(height-groundHeight(city,x,y))>.65;
}
function outdoors(subject,type){
  if(subject.destroyed||subject.dead||subject.entity?.destroyed||subject.indoorLocation||subject.skybridgeZ>0||subject.climbing?.z>.12)return false;
  if(type==='animal')return !(subject.altitude>.12);
  if(type==='vehicle')return !subject.scrapped&&!subject.ferrying&&(!subject.boatClass||!!subject.towedByVehicleId)&&!Number.isInteger(subject.displayFloor);
  return true;
}
function boundsOf(building){return {x:building.entity?.x??building.x,y:building.entity?.y??building.y,width:building.width||1,depth:building.depth||1};}
function wallPoint(building,x,y){
  const b=boundsOf(building),px=Math.max(b.x,Math.min(b.x+b.width,x)),py=Math.max(b.y,Math.min(b.y+b.depth,y));
  if(x>=b.x&&x<=b.x+b.width&&y>=b.y&&y<=b.y+b.depth)return null;
  return {x:px,y:py,side:x<b.x?3:x>b.x+b.width?1:y<b.y?0:2};
}
function pointInside(rect,x,y){return x>rect.x+.015&&x<rect.x+rect.width-.015&&y>rect.y+.015&&y<rect.y+rect.depth-.015;}
function clearLine(index,x,y,tx,ty,ignoredBuilding=null){
  const steps=Math.max(1,Math.ceil(Math.hypot(tx-x,ty-y)/.12));
  for(let i=1;i<steps;i++){const ratio=i/steps,px=x+(tx-x)*ratio,py=y+(ty-y)*ratio;for(const item of index.walls.get(key(px,py))||[]){if(item.subject===ignoredBuilding)continue;if(pointInside(item.rect,px,py))return false;}}
  return true;
}
function targetIndex(city){
  const targets=new Map(),walls=new Map();
  // Eligibility and elevation are only needed for targets within splash range.
  const add=(subject,type,x,y)=>{
    if(!Number.isFinite(x)||!Number.isFinite(y))return;
    const k=key(x,y),item={subject,type,x,y};
    const list=targets.get(k);
    if(list)list.push(item);else targets.set(k,[item]);
  };
  for(const c of city.citizens||[])add(c,'citizen',c.entity?.x,c.entity?.y);
  for(const a of city.fauna?.animals?.values()||[])add(a,'animal',a.entity?.x??a.x,a.entity?.y??a.y);
  for(const v of city.vehicles?.units?.values()||[])add(v,'vehicle',v.entity?.x??v.x,v.entity?.y??v.y);
  for(const bench of city.furniture?.benches||[])add(bench,'object',bench.x,bench.y);
  for(const entity of city.playerGroundItems||[])add(entity,'object',entity.x,entity.y);
  for(const b of city.buildings||[]){if(b.entity?.destroyed||b.constructionKind==='open-air')continue;const rect=boundsOf(b),item={subject:b,type:'building',rect};addBucket(walls,item,rect.x,rect.y,rect.x+rect.width,rect.y+rect.depth);addBucket(targets,item,rect.x,rect.y,rect.x+rect.width,rect.y+rect.depth);}
  return {targets,walls};
}
function splash(city,index,vehicle,stamp,source,distance,speed){
  if(!source||source.kind==='tinta'||distance<=0)return;
  const x=stamp.x,y=stamp.z,height=groundHeight(city,x,y),seen=new Set(),radius=SPLASH_RADIUS;
  const amount=distance*source.amount*Math.min(1.5,.35+speed*.15)*(source.kind==='terra'?.35:1);
  for(let gy=Math.floor((y-radius)/BUCKET);gy<=Math.floor((y+radius)/BUCKET);gy++)for(let gx=Math.floor((x-radius)/BUCKET);gx<=Math.floor((x+radius)/BUCKET);gx++)for(const target of index.targets.get(bucketKey(gx,gy))||[]){
    const subject=target.subject;if(subject===vehicle||seen.has(subject))continue;seen.add(subject);
    let px=target.x,py=target.y,targetHeight=target.height;
    if(target.type==='building'){const point=wallPoint(subject,x,y);if(!point)continue;px=point.x;py=point.y;targetHeight=subject.terrain?.base??groundHeight(city,px,py);}
    const separation=Math.hypot(px-x,py-y);if(separation>radius)continue;
    if(target.type!=='building'&&targetHeight===undefined){
      const afloat=target.type==='vehicle'&&subject.boatClass&&!subject.scrapped&&!subject.ferrying&&!subject.entity?.destroyed&&!Number.isInteger(subject.displayFloor);
      if(!afloat&&!outdoors(subject,target.type))continue;
      const altitude=Number.isFinite(subject.entity?.altitude)?subject.entity.altitude:subject.altitude;
      target.height=targetHeight=target.type==='animal'?groundHeight(city,px,py)+(subject.altitude||0):Number.isFinite(altitude)?altitude:groundHeight(city,px,py);
    }
    if(Math.abs(targetHeight-height)>.65||!clearLine(index,x,y,px,py,target.type==='building'?subject:null))continue;
    const dose=amount*(1-separation/(radius+.1));if(dose<=0)continue;
    const interiorCleanliness=target.type==='building'?subject.cleanliness:null;
    soilDirt(subject,source.kind,dose,source.color,target.type==='citizen'||target.type==='animal'?'legs':'side');
    if(target.type==='building'){
      if(interiorCleanliness!=null)subject.cleanliness=interiorCleanliness;
      subject.frontageCleanliness=Math.max(0,(subject.frontageCleanliness??100)-dose);
      // Facade grime belongs to the existing frontage-cleaning work. Creating a
      // separate stain per wheel sample would duplicate that work and reindex
      // every ground source repeatedly during the same movement update.
    }
  }
}
function rinse(city,subject,x,y,fraction,washBody=true){
  const removed=washBody&&(subject.dirtSources||subject.dirtZones||subject.wardrobe||Number.isFinite(subject.cleanliness))?washDirt(subject,fraction):0;
  if(washBody&&subject.needs&&Number.isFinite(subject.needs.hygiene))subject.needs.hygiene=Math.min(100,subject.needs.hygiene+fraction*35);
  const loads=subject.dirtContactLoads;
  if(loads)for(const key in loads){
    if(!Object.hasOwn(loads,key))continue;
    const load=loads[key];if(!load)continue;
    const old=load.amount||0;
    load.amount=old*(1-fraction);load.remaining=0;
    if(old>0)city.water?.polluteAt?.(x,y,old*fraction);
  }
  if(removed>0)city.water?.polluteAt?.(x,y,removed*1.4);
}
function contactsFor(state,entity,subject,options,dt,previous,distance){
  // Subdivision avoids the renderer's teleport guard rejecting ordinary fast
  // simulation steps. Implausible jumps still discard contact history.
  if(previous&&distance>Math.max(3,dt*18)){state.motion.reset(entity);delete subject.dirtContactLoads;state.motion.move(entity,options,state.time);return [];}
  if(previous&&state.time-previous.time>1)previous.time=state.time-.001;
  if(!previous||distance<=2.5)return state.motion.move(entity,options,state.time,previous,distance);
  const {x,z:y,angle}=options;
  const stamps=[],steps=Math.ceil(distance/2),turn=Math.atan2(Math.sin(angle-previous.angle),Math.cos(angle-previous.angle));
  for(let i=1;i<=steps;i++){const ratio=i/steps;stamps.push(...state.motion.move(entity,{...options,x:previous.x+(x-previous.x)*ratio,z:previous.z+(y-previous.z)*ratio,angle:previous.angle+turn*ratio},state.time));}
  return stamps;
}

/** Called once after authoritative citizen/vehicle/fauna movement, even offscreen. */
export function updateEnvironmentalDirt(city,dt,activeCitizens=null){
  if(!(dt>0)||!Number.isFinite(dt)||!city?.world)return;
  let state=local.get(city);
  if(!state){
    state={time:0,step:0,motion:new TerrainTrackMotion(),deposited:new Map(),citizenAuditMinute:null,wetCitizens:new Map()};
    local.set(city,state);
  }
  state.time+=dt;
  state.step++;
  const terrainRevision=city.fastForward&&Number.isFinite(city.world.revision)?city.world.revision:null;
  let index=null,sources=null,pendingDeposits=null;
  const update=(subject,type)=>{
    const entity=subject.entity||subject,x=entity.x,y=entity.y;
    if(!Number.isFinite(x)||!Number.isFinite(y)){if(type==='citizen')state.wetCitizens.delete(subject);return;}
    // Afloat boats wash even while stationary. Other ineligible subjects do
    // not need a terrain lookup, but must still discard their contact history.
    const afloat=type==='vehicle'&&subject.boatClass&&!subject.scrapped&&!subject.ferrying;
    let tile=afloat?tileAt(city.world,Math.floor(x),Math.floor(y)):null;
    if(afloat&&tile===TILE_WATER){rinse(city,subject,x,y,Math.min(1,dt*1.2));state.motion.reset(entity);return;}
    if(!outdoors(subject,type)||type==='citizen'&&(subject.ridingVehicleId||subject.ridingAnimalId||subject.boatClass||subject.seated||subject.furnitureUse?.pose==='lying')){if(type==='citizen')state.wetCitizens.delete(subject);state.motion.reset(entity);return;}
    const previous=state.motion.history.get(entity);
    // Dry, stationary pedestrians keep their previous stride. Wet contacts
    // must still rinse every step, including when the map has not changed.
    if(terrainRevision!==null&&type==='citizen'&&previous?.dryWorld===city.world&&previous.dryRevision===terrainRevision&&
       previous.x===x&&previous.z===y&&(subject.angle??previous.angle)===previous.angle){
      previous.time=state.time;return;
    }
    tile??=tileAt(city.world,Math.floor(x),Math.floor(y));
    if(type==='citizen'&&tile!==TILE_WATER&&state.wetCitizens.size)state.wetCitizens.delete(subject);
    const travel=!previous?0:previous.x===x?Math.abs(y-previous.z):previous.z===y?Math.abs(x-previous.x):Math.hypot(x-previous.x,y-previous.z);
    if(previous&&travel<1e-6&&tile!==TILE_WATER&&Math.abs((subject.angle??previous.angle)-previous.angle)<.001){
      if(terrainRevision!==null&&type==='citizen'&&previous.x===x&&previous.z===y){previous.dryWorld=city.world;previous.dryRevision=terrainRevision;}
      previous.time=state.time;return;
    }
    if(previous?.dryRevision!=null)previous.dryRevision=null;
    if(aboveGround(city,subject,type,x,y)){if(type==='citizen')state.wetCitizens.delete(subject);state.motion.reset(entity);return;}
    if(tile===TILE_WATER){
      if(type==='citizen')state.wetCitizens.set(subject,state.step);
      rinse(city,subject,x,y,Math.min(1,travel*1.2+dt*.3),type!=='citizen'||!subject.swimming);
      state.motion.move(entity,{x,z:y,angle:subject.angle||0,vehicle:type==='vehicle'?subject.good:null},state.time,previous,travel);
      return;
    }
    const vehicle=type==='vehicle'?subject.good:null,animalProfile=type==='animal'?animalTrackProfile(subject.species):null;
    const options={x,z:y,angle:subject.angle??previous?.angle??0,vehicle,animalProfile,hull:null};
    const dimensions=type==='vehicle'&&subject.towedByVehicleId&&BOAT_HULL_DIMENSIONS[subject.boatClass];
    if(dimensions){
      const scale=subject.boatClass==='canoe'?1:BOAT_CLASSES[subject.boatClass].scale;
      options.hull={width:dimensions.width*scale,length:dimensions.length*scale};
    }
    const stamps=contactsFor(state,entity,subject,options,dt,previous,travel);if(!stamps.length)return;
    let lastX=previous?.x??x,lastY=previous?.z??y;
    for(const stamp of stamps){
      const sx=Math.floor(stamp.x),sy=Math.floor(stamp.z);
      const stampTile=sx===Math.floor(x)&&sy===Math.floor(y)?tile:tileAt(city.world,sx,sy);
      if(stampTile===TILE_WATER){rinse(city,subject,stamp.x,stamp.z,1);continue;}
      const walking=Math.abs(stamp.kind)===1,contact=walking?(stamp.kind<0?'left':'right'):`wheel:${stamp.carryContact??0}`,distance=walking?(animalProfile?.stride??.25):(stamp.carryDistance||Math.hypot(stamp.x-lastX,stamp.z-lastY));
      lastX=stamp.x;lastY=stamp.z;
      const source=contactDirtAt(city,stamp.x,stamp.z,sources??=sourceIndex(city),stampTile);let loads=subject.dirtContactLoads;
      if(!source&&!loads)continue;
      loads??=subject.dirtContactLoads={};const old=loads[contact];
      if(source){
        // The strongest material wins while the current charge is retained.
        const maxRemain=source.kind==='tinta'?(walking?1.5:.2):(walking?3:.75);
        if(old&&old.kind===source.kind){old.color=source.color;old.amount=source.amount;old.remaining=maxRemain;}
        else if(!old||old.remaining<=0||source.amount>=old.amount*.75)loads[contact]={kind:source.kind,color:source.color,amount:source.amount,remaining:maxRemain};
      }
      const load=loads[contact];if(!load||load.remaining<=0)continue;
      const capacity=load.kind==='tinta'?(walking?1.5:.2):(walking?3:.75),carried=load.remaining>=capacity?load:{kind:load.kind,color:load.color,amount:load.amount*(load.remaining/capacity)};
      const soilFactor=type==='vehicle'?1.15:type==='citizen'?.25:1.4;
      soilDirt(subject,carried.kind,distance*carried.amount*soilFactor,carried.color,'feet');
      if(type==='vehicle'&&distance>0&&carried.kind!=='tinta'){index??=targetIndex(city);splash(city,index,subject,stamp,carried,distance,travel/dt);}
      if(!source&&(type==='vehicle'||carried.amount>=.25)&&['barro','terra'].includes(carried.kind)){
        const depositKey=`${Math.floor(stamp.x)},${Math.floor(stamp.z)}`;
        if(state.time-(state.deposited.get(depositKey)??-Infinity)>20){pendingDeposits??=new Map();const previousDeposit=pendingDeposits.get(depositKey);pendingDeposits.set(depositKey,{x:stamp.x,y:stamp.z,color:carried.color,amount:(previousDeposit?.amount||0)+distance*carried.amount*(type==='vehicle'?.45:.3)});}
      }
      if(!source||source.kind!==load.kind)load.remaining=Math.max(0,load.remaining-(walking?1:distance));
    }
  };
  const allCitizens=city.citizens||[];
  const fullCitizenAudit=activeCitizens==null||state.citizenAuditMinute!==city.minute;
  const citizens=fullCitizenAudit?allCitizens:activeCitizens;
  state.citizenAuditMinute=city.minute;
  for(const citizen of citizens)update(citizen,'citizen');
  // Water needs continuous washing. Visit only bathers missed by the moving
  // list. A full audit also retires anyone who has left the city.
  for(const [citizen,lastWetStep] of state.wetCitizens){
    if(lastWetStep===state.step)continue;
    if(fullCitizenAudit)state.wetCitizens.delete(citizen);
    else update(citizen,'citizen');
  }
  for(const animal of city.fauna?.animals?.values()||[])update(animal,'animal');
  for(const vehicle of city.vehicles?.units?.values()||[])update(vehicle,'vehicle');
  // Batch physical deposits after all contacts so a wheel cannot immediately
  // reload the dirt it just shed, and ground-source indexes stay stable.
  if(pendingDeposits)for(const [cell,deposit]of pendingDeposits){if(deposit.amount<.025)continue;city.sanitation?.addStain?.({kind:'mud',scope:'street',...deposit,radius:.18});state.deposited.set(cell,state.time);}
  if(state.deposited.size>1024)for(const [cell,time]of state.deposited)if(state.time-time>20)state.deposited.delete(cell);
}
