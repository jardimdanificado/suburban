import {surfaceElevation} from './city_terrain.js?v=entrance-retaining-clearance-1';
import {modelSize,CITY_FLOOR_HEIGHT} from './city_building_geometry.js';

// Roofs and bridges are sparse city state. Cache their footprints until the
// structure or terrain changes; rain drops and exposed residents then share
// the same inexpensive coverage test.
const exposureIndexes=new WeakMap();

function exposureIndex(city){
  const world=city?.world,signature=`${city?.structureRevision||0}:${world?.topologyRevision??world?.revision??0}:${city?.buildings?.length||0}`;
  let index=exposureIndexes.get(city);if(index?.signature===signature)return index;
  const roofs=[];
  for(const building of city?.buildings||[]){
    if(building.entity?.destroyed||building.constructionKind==='open-air'||building.officeTenantOf!=null||!(building.floors>0))continue;
    const size=modelSize(building),base=building.terrain?.base??surfaceElevation(world,building.entity.x+size.width/2,building.entity.y+size.depth/2);
    roofs.push({x:building.entity.x,y:building.entity.y,width:size.width,depth:size.depth,top:base+building.floors*CITY_FLOOR_HEIGHT+1.15});
  }
  const bridges=[];
  for(const link of city?.skybridgeLinksForRevision?.()||[]){
    const building=city.building?.(link.aId);if(!building||building.entity?.destroyed)continue;
    bridges.push({x0:Math.min(link.start.x,link.end.x),x1:Math.max(link.start.x,link.end.x),y0:Math.min(link.start.y,link.end.y),y1:Math.max(link.start.y,link.end.y),axis:link.axis,top:(building.terrain?.base??surfaceElevation(world,building.entity.x,building.entity.y))+link.height+.12});
  }
  index={signature,roofs,bridges};exposureIndexes.set(city,index);return index;
}

/** Highest exposed surface beneath a rain drop at a world-space position. */
export function rainSurfaceHeight(city,x,y){
  const ground=surfaceElevation(city.world,x,y),index=exposureIndex(city);let height=ground;
  for(const roof of index.roofs)if(x>=roof.x-.03&&x<=roof.x+roof.width+.03&&y>=roof.y-.03&&y<=roof.y+roof.depth+.03&&roof.top>height)height=roof.top;
  for(const bridge of index.bridges){
    const onBridge=bridge.axis==='x'?x>=bridge.x0-.08&&x<=bridge.x1+.08&&Math.abs(y-(bridge.y0+bridge.y1)/2)<.43:y>=bridge.y0-.08&&y<=bridge.y1+.08&&Math.abs(x-(bridge.x0+bridge.x1)/2)<.43;
    if(onBridge&&bridge.top>height)height=bridge.top;
  }
  return height;
}

/** Returns whether rainfall reaches a point; a surface at roof level is exposed. */
export function rainExposed(city,x,y,height=surfaceElevation(city.world,x,y)){
  return rainSurfaceHeight(city,x,y)<=height+.28;
}
