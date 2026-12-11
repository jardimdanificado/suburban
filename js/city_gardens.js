import { GRASS_TYPE_URBAN } from './grass_growth.js';

const GARDEN_SPECIES=['ixora','hibiscus','anthurium','caladium','prayer_plant','silver_vase_bromeliad'];
const MAX_GARDEN_PLANTS=2,SPACING_SQUARED=9;
const active=job=>job.kind==='gardening'&&['open','working'].includes(job.status);
export const gardenBuilding=(city,building)=>building?.officeTenantOf?city.building(building.officeTenantOf):building;
const nearBuilding=(plant,b)=>plant.x>=b.entity.x-2&&plant.x<=b.entity.x+b.width+1&&plant.y>=b.entity.y-2&&plant.y<=b.entity.y+b.depth+1;
const nearbyPlants=(city,b)=>[...city.nature.plants.values()].filter(p=>!p.entity.destroyed&&p.x>=b.entity.x-3&&p.x<=b.entity.x+b.width+2&&p.y>=b.entity.y-3&&p.y<=b.entity.y+b.depth+2);
const crowded=(plants,seeds,x,y)=>plants.some(p=>(p.x-x)**2+(p.y-y)**2<SPACING_SQUARED)||seeds.some(p=>(p.x-x)**2+(p.y-y)**2<SPACING_SQUARED);

export function gardenPoint(city,building,jobs){
 const b=gardenBuilding(city,building);if(!b||b.entity.destroyed||b.constructionKind==='open-air')return null;
 if(jobs.some(job=>active(job)&&gardenBuilding(city,city.building(job.buildingId))?.id===b.id))return null;
 const plants=nearbyPlants(city,b);if(plants.length>=MAX_GARDEN_PLANTS)return null;
 const species=GARDEN_SPECIES[(b.id+plants.length)%GARDEN_SPECIES.length],x=Math.floor(b.entity.x),y=Math.floor(b.entity.y),points=[];
 for(let px=x-1;px<=x+b.width;px++)points.push([px,y-1],[px,y+b.depth]);
 for(let py=y;py<y+b.depth;py++)points.push([x-1,py],[x+b.width,py]);
 for(const [gx,gy] of points)if(city.walkable(gx,gy)&&city.nature.available(gx,gy,species,b.id)&&!crowded(plants,city.nature.seeds,gx,gy))return {x:gx+.5,y:gy+.5,tileX:gx,tileY:gy,species};
 return null;
}

export function plantGarden(city,building,point){
 const b=gardenBuilding(city,building);if(!b||b.entity.destroyed||b.constructionKind==='open-air')return null;
 const plants=nearbyPlants(city,b),species=GARDEN_SPECIES.includes(point.species)?point.species:GARDEN_SPECIES[(b.id+plants.length)%GARDEN_SPECIES.length];
 if(plants.length>=MAX_GARDEN_PLANTS||crowded(plants,city.nature.seeds,point.tileX,point.tileY))return null;
 return city.nature.spawn(point.tileX,point.tileY,species,{buildingId:b.id});
}

export function mowPoint(city,building,jobs){
 const b=gardenBuilding(city,building),grass=city.nature?.grass;
 if(!b||!grass||b.entity.destroyed||(b.constructionKind==='open-air'&&b.type!=='park'))return null;
 if(jobs.some(job=>active(job)&&gardenBuilding(city,city.building(job.buildingId))?.id===b.id))return null;
 const x=Math.floor(b.entity.x),y=Math.floor(b.entity.y),points=[];
 if(b.type==='park'){
  for(let py=y;py<y+b.depth;py++)for(let px=x;px<x+b.width;px++)points.push([px,py]);
 }else{
  for(let px=x-1;px<=x+b.width;px++)points.push([px,y-1],[px,y+b.depth]);
  for(let py=y;py<y+b.depth;py++)points.push([x-1,py],[x+b.width,py]);
 }
 let best=null,bestH=0;
 for(const [gx,gy] of points){
  if(!city.walkable(gx,gy))continue;
  const h=city.nature.grassHeightAt?.(gx+.5,gy+.5)??0,type=city.nature.grassTypeAt?.(gx+.5,gy+.5)??0;
  if((h>=.42||(type!==GRASS_TYPE_URBAN&&h>=.34))&&h>bestH){bestH=h;best={x:gx+.5,y:gy+.5,tileX:gx,tileY:gy,mowOnly:true};}
 }
 return best;
}

/** Repair only the berry borders created by the old automatic gardening jobs. */
export function migrateLegacyGardens(gigs){
 const city=gigs.city,nature=city.nature;if(gigs.gardenPlantingVersion>=1||!nature?.plants)return;
 const groups=new Map();
 for(const plant of nature.plants.values()){
  if(plant.species!=='berry'||plant.buildingId==null||plant.entity.destroyed)continue;
  const b=gardenBuilding(city,city.building(plant.buildingId));if(!b||b.constructionKind==='open-air'||!nearBuilding(plant,b))continue;
  if(!groups.has(b.id))groups.set(b.id,{building:b,plants:[]});groups.get(b.id).plants.push(plant);
 }
 for(const {building,plants} of groups.values()){
  const legacy=new Set(plants.map(p=>p.id)),retained=nearbyPlants(city,building).filter(p=>!legacy.has(p.id));
  for(const plant of plants){
   if(retained.length>=MAX_GARDEN_PLANTS||crowded(retained,nature.seeds,plant.x,plant.y)){
    const sidewalk=city.world.hasSidewalk?.(plant.x,plant.y);nature.remove(plant,'excesso do antigo jardim automático removido');nature.lost++;if(sidewalk)city.world.setSidewalk?.(plant.x,plant.y);continue;
   }
   plant.species=GARDEN_SPECIES[(building.id+retained.length)%GARDEN_SPECIES.length];plant.buildingId=building.id;
   const spec=nature.normalizePlantSpecies(plant),progress=(city.minute-plant.plantedAt)/spec.grow;
   plant.form=spec.form||'flowering';plant.stage=progress>=1?'mature':progress>=.5?'young':'seedling';plant.entity.properties.render.size=plant.stage==='mature'?(spec.renderSize||1):plant.stage==='young'?.65:.3;
   nature.scheduleGrowth(plant);retained.push(plant);city.structureRevision++;
  }
 }
 gigs.gardenPlantingVersion=1;
}
