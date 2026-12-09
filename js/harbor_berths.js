import {terrainWalkable} from './city_terrain.js?v=entrance-retaining-clearance-1';
import {TILE_WATER} from './world_gen.js?v=terrain-generation-reset-2-map-default-128';
function failedSearches(world,cache){
 if(!cache)return null;
 if(!Number.isFinite(world.revision)){cache.world=null;return null;}
 if(cache.world!==world||cache.map!==world.map||cache.getTile!==world.getTile||cache.revision!==world.revision||cache.topologyRevision!==world.topologyRevision||cache.waterTopologyRevision!==world.waterTopologyRevision||cache.width!==world.width||cache.height!==world.height){
  Object.assign(cache,{world,map:world.map,getTile:world.getTile,revision:world.revision,topologyRevision:world.topologyRevision,waterTopologyRevision:world.waterTopologyRevision,width:world.width,height:world.height,failures:new Map()});
 }return cache.failures;
}
export function mooringPosition(world,berth,occupied=[],radius=1,cache=null){
 if(!world?.getTile||!berth)return null;
 const failures=failedSearches(world,cache),failed=failures?.get(radius);
 // Only exhaustive failures are reusable. Copy occupancy so moving boats and
 // newly freed slots retry even when callers mutate their existing objects.
 if(failed&&failed.x===berth.x&&failed.y===berth.y&&failed.occupied.length===occupied.length&&failed.occupied.every((other,i)=>other.x===occupied[i].x&&other.y===occupied[i].y&&other.radius===occupied[i].radius))return null;
 const queue=[{x:Math.floor(berth.x),y:Math.floor(berth.y)}],seen=new Set();
 for(let head=0;head<queue.length;head++){
  const p=queue[head],key=`${p.x},${p.y}`;if(seen.has(key))continue;seen.add(key);
  if(p.x<0||p.y<0||p.x>=world.width||p.y>=world.height||world.getTile(p.x,p.y)!==TILE_WATER)continue;
  const point={x:p.x+.5,y:p.y+.5};
  if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>terrainWalkable(world,p.x+dx,p.y+dy))&&Math.hypot(point.x-berth.x-.5,point.y-berth.y-.5)>=radius+2&&occupied.every(other=>Math.hypot(point.x-other.x,point.y-other.y)>=radius+(other.radius||1)+1))return point;
  for(const [dx,dy]of [[1,0],[0,1],[-1,0],[0,-1]])queue.push({x:p.x+dx,y:p.y+dy});
 }
 if(failures){
  if(failures.size>=8&&!failures.has(radius))failures.clear();
  failures.set(radius,{x:berth.x,y:berth.y,occupied:occupied.map(other=>({x:other.x,y:other.y,radius:other.radius}))});
 }return null;
}
