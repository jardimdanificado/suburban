import {baseTerrainTile} from './world_gen.js?v=terrain-generation-reset-2-map-default-128';
import {terrainTileHeight,terrainCornerHeight,terrainSurfaceElevation,roadRetainingFaces,streetSurfaceCorners,terrainTileSurfaceCorners,buildingLotHeight,engineeredSurfaceCorners} from './road_terrain_geometry.js?v=stone-road-edge-seam-1';
import {businessFloors} from './city_business_heights.js';
import {INITIAL_CYCLE_STAGES} from './city_cycle_startup.js?v=initial-cycle-ref-1';
import {buildingEntrance} from './city_building_geometry.js';
import {OFFICE_BUSINESSES} from './city_offices.js?v=office-demand-rollout-1';
import { TILE_FLOOR, TILE_SAND, TILE_HILL, TILE_STONE, TILE_WATER, TILE_VOID, TILE_ROAD_GRASS, TILE_ROAD_GRASS_STONE, TILE_ROAD_SAND, TILE_ROAD_SAND_STONE, TILE_ROAD_HILL, TILE_ROAD_HILL_STONE } from './world_gen.js?v=terrain-generation-reset-2-map-default-128';

export const ROAD_TILES = new Set([TILE_ROAD_GRASS, TILE_ROAD_GRASS_STONE, TILE_ROAD_SAND, TILE_ROAD_SAND_STONE, TILE_ROAD_HILL, TILE_ROAD_HILL_STONE]);
export const DIRT_ROAD_TILES = new Set([TILE_ROAD_GRASS,TILE_ROAD_SAND,TILE_ROAD_HILL]);
export const PAVED_ROAD_TILES = new Set([TILE_ROAD_GRASS_STONE,TILE_ROAD_SAND_STONE,TILE_ROAD_HILL_STONE]);
export const ROAD_RULES = Object.freeze({dirtCost:.8,pavedCost:.55,degradeAt:20,wearPerCell:.00065,randomWearChance:.008,randomWearAmount:1.75,hygienePerDirtCell:.025,moodPerDirtCell:.006});
const land = new Set([TILE_FLOOR, TILE_SAND, TILE_HILL, ...ROAD_TILES]);
export const tileKey = (x, y) => `${x},${y}`;
export const tileHeight = terrainTileHeight;
export function tileAt(world, x, y) { return x < 0 || y < 0 || x >= world.width || y >= world.height ? TILE_VOID : world.getTile(x, y); }
function entranceExitDirection(x,y,width,depth,door){
  const px=Math.floor(door.x),py=Math.floor(door.y),dx=px<x?-1:px>=x+width?1:0,dy=dx?0:py<y?-1:1;
  return [dx,dy];
}
function entranceApproachIsClear(world,door,dx,dy,occupied){
  const x=Math.floor(door.x),y=Math.floor(door.y),nx=x+dx,ny=y+dy;
  if(!terrainWalkable(world,nx,ny)||occupied.has(tileKey(nx,ny))||!canStep(world,x,y,nx,ny))return false;
  const side=dy<0?0:dx>0?1:dy>0?2:3,opposite=(side+2)%4;
  const wallOn=(tx,ty,edge)=>roadRetainingFaces(world,tx,ty).some(face=>face.side===edge&&Math.max(face.highA-face.lowA,face.highB-face.lowB)>.02);
  return !wallOn(x,y,side)&&!wallOn(nx,ny,opposite);
}
export function isRoadAt(world,x,y){return ROAD_TILES.has(tileAt(world,x,y));}
export function flagNightFactor(world){const hour=(world?.clock?.hour??12)+(world?.clock?.minute??0)/60;let glow=0;if(hour<5.5||hour>=19)glow=1;else if(hour<7)glow=1-(hour-5.5)/1.5;else if(hour>17.5)glow=(hour-17.5)/1.5;return 1-.82*Math.max(0,Math.min(1,glow));}
export function walkableTile(tile) { return land.has(baseTerrainTile(tile)); }
export function terrainWalkable(world, x, y) { return walkableTile(tileAt(world, x, y)); }
export function canStepBetweenTiles(from, to) { return walkableTile(to) && Math.abs(tileHeight(from)-tileHeight(to)) <= 1.25; }
export function canStep(world, x, y, nx, ny) { return canStepBetweenTiles(tileAt(world,x,y),tileAt(world,nx,ny)); }
export function roadFor(tile) {
  if ([TILE_FLOOR, TILE_ROAD_GRASS, TILE_ROAD_GRASS_STONE].includes(tile)) return TILE_ROAD_GRASS_STONE;
  if ([TILE_SAND, TILE_ROAD_SAND, TILE_ROAD_SAND_STONE].includes(tile)) return TILE_ROAD_SAND_STONE;
  if ([TILE_HILL, TILE_ROAD_HILL, TILE_ROAD_HILL_STONE].includes(tile)) return TILE_ROAD_HILL_STONE;
  return null;
}
export function dirtRoadFor(tile){
  if([TILE_FLOOR,TILE_ROAD_GRASS,TILE_ROAD_GRASS_STONE].includes(tile))return TILE_ROAD_GRASS;
  if([TILE_SAND,TILE_ROAD_SAND,TILE_ROAD_SAND_STONE].includes(tile))return TILE_ROAD_SAND;
  if([TILE_HILL,TILE_ROAD_HILL,TILE_ROAD_HILL_STONE].includes(tile))return TILE_ROAD_HILL;
  return null;
}
const computeRoadTravelCost = tile => PAVED_ROAD_TILES.has(tile)?ROAD_RULES.pavedCost:DIRT_ROAD_TILES.has(tile)?ROAD_RULES.dirtCost:baseTerrainTile(tile)===TILE_HILL?1.6:baseTerrainTile(tile)===TILE_SAND?1.2:1;
const tileCosts=(()=>{const values=new Float64Array(256);for(let tile=0;tile<values.length;tile++)values[tile]=computeRoadTravelCost(tile);return values;})();
export const roadTravelCost = tile => tileCosts[tile] || 1;
export function wearRoad(world,x,y,amount,tile=tileAt(world,x,y)){
  if(!PAVED_ROAD_TILES.has(tile)||!(amount>0))return;
  const key=tileKey(x,y),condition=Math.max(0,(world.roadCondition?.get(key)??100)-amount);
  const conditions=world.roadCondition??=new Map();
  if(condition<=ROAD_RULES.degradeAt){world.setTile(x,y,dirtRoadFor(tile));conditions.set(key,0);}
  else conditions.set(key,condition);
}
export function layDirtPath(world,path){
  for(const p of path){const x=Math.floor(p.x),y=Math.floor(p.y),tile=tileAt(world,x,y);if(ROAD_TILES.has(tile))continue;const road=dirtRoadFor(tile);if(road!==null)world.setTile(x,y,road);}
}
export const cornerHeight=terrainCornerHeight;
export { buildingLotHeight, engineeredSurfaceCorners };

function tileEdgeCorners(world, tx, ty) {
  return streetSurfaceCorners(world, tx, ty) || terrainTileSurfaceCorners(world, tx, ty) || [
    cornerHeight(world, tx, ty),
    cornerHeight(world, tx + 1, ty),
    cornerHeight(world, tx + 1, ty + 1),
    cornerHeight(world, tx, ty + 1),
  ];
}
export function tileEdgeMaxElevation(world, tx, ty, bit) {
  const dx = bit === 8 ? 1 : bit === 4 ? -1 : 0, dy = bit === 2 ? 1 : bit === 1 ? -1 : 0;
  const nx = tx + dx, ny = ty + dy;
  if (!world || nx < 0 || ny < 0 || nx >= world.width || ny >= world.height) return -Infinity;
  const tile = tileAt(world, nx, ny);
  if (tile === TILE_WATER || tile === TILE_VOID) return -Infinity;
  const corners = engineeredSurfaceCorners(world, nx, ny) || tileEdgeCorners(world, nx, ny);
  const opposite = bit === 1 ? [3, 2] : bit === 2 ? [0, 1] : bit === 4 ? [1, 2] : [0, 3];
  return Math.max(corners[opposite[0]], corners[opposite[1]]);
}
export function buildingEntranceThresholdElevation(world, x, y, width, depth, entrance = null) {
  const door = entrance || buildingEntrance(x, y, width, depth);
  const doorTx = Math.floor(door.x), doorTy = Math.floor(door.y);
  if (doorTx < 0 || doorTy < 0 || doorTx >= world.width || doorTy >= world.height) {
    return surfaceElevation(world, door.x, door.y);
  }
  const corners = tileEdgeCorners(world, doorTx, doorTy);
  let edgeA, edgeB, t;
  if (doorTy < y) {
    edgeA = corners[3]; edgeB = corners[2]; t = door.x - doorTx;
  } else if (doorTx >= x + width) {
    edgeA = corners[0]; edgeB = corners[3]; t = door.y - doorTy;
  } else if (doorTy >= y + depth) {
    edgeA = corners[0]; edgeB = corners[1]; t = door.x - doorTx;
  } else if (doorTx < x) {
    edgeA = corners[1]; edgeB = corners[2]; t = door.y - doorTy;
  } else {
    return surfaceElevation(world, door.x, door.y);
  }
  const clamped = Math.max(0, Math.min(1, t));
  return edgeA + (edgeB - edgeA) * clamped;
}

export function surfaceBounds(world, x, y, width, depth) {
  let min = Infinity, max = -Infinity;
  for (let yy = y; yy <= y + depth; yy++) for (let xx = x; xx <= x + width; xx++) {
    const height = cornerHeight(world, xx, yy); min = Math.min(min, height); max = Math.max(max, height);
  }
  return { min, max, variation: max - min, base: max + .06 };
}
export const surfaceElevation=terrainSurfaceElevation;
/** A saleable plot has one elevation, including its interpolated surface and entrance. */
export function flatSiteLevel(world, x, y, width, depth) {
  const level = tileHeight(tileAt(world, x, y));
  for (let yy = y; yy < y + depth; yy++) for (let xx = x; xx < x + width; xx++) {
    if (!terrainWalkable(world, xx, yy) || tileHeight(tileAt(world, xx, yy)) !== level) return null;
  }
  const surface = surfaceBounds(world, x, y, width, depth);
  const doorLevel = tileHeight(tileAt(world, x + Math.floor(width / 2), y + depth));
  return surface.variation < .001 && Math.abs(surface.min - level) < .001 && doorLevel === level ? level : null;
}
export function buildingGround(world, x, y, width, depth, entrance = null) {
  const terrain = surfaceBounds(world, x, y, width, depth);
  const door = entrance||buildingEntrance(x,y,width,depth);
  return { ...terrain, base: buildingEntranceThresholdElevation(world, x, y, width, depth, door), door };
}
export function setBuildingLot(world, x, y, width, depth, elevation, { silent = false } = {}) {
  if (!world || !Number.isInteger(world.width) || !Number.isInteger(world.height) || !Number.isFinite(elevation)) return false;
  const lots = world.buildingLotTiles ??= new Map();
  let changed = false;
  const changedTiles = [];
  for (let ty = Math.max(0, y); ty < Math.min(world.height, y + depth); ty++) {
    for (let tx = Math.max(0, x); tx < Math.min(world.width, x + width); tx++) {
      const key = ty * world.width + tx;
      if (lots.get(key) === elevation && !world.sidewalkTiles?.has(key)) continue;
      lots.set(key, elevation);
      world.sidewalkTiles?.delete(key);
      world.sidewalkTreeTiles?.delete(key);
      changed = true;
      if (!silent) changedTiles.push([tx, ty]);
    }
  }
  if (!changed) return false;
  if (!silent) {
    world.revision = (world.revision || 0) + 1;
    world.topologyRevision = (world.topologyRevision || 0) + 1;
    if (typeof world.onTileChange === 'function') {
      for (const [tx, ty] of changedTiles) world.onTileChange(tx, ty, world.getTile(tx, ty));
    }
  }
  return true;
}
export function clearBuildingLot(world, x, y, width, depth) {
  if (!world?.buildingLotTiles?.size || !Number.isInteger(world.width) || !Number.isInteger(world.height)) return false;
  let changed = false;
  const changedTiles = [];
  for (let ty = Math.max(0, y); ty < Math.min(world.height, y + depth); ty++) {
    for (let tx = Math.max(0, x); tx < Math.min(world.width, x + width); tx++) {
      if (!world.buildingLotTiles.delete(ty * world.width + tx)) continue;
      changed = true;
      changedTiles.push([tx, ty]);
    }
  }
  if (!changed) return false;
  world.revision = (world.revision || 0) + 1;
  world.topologyRevision = (world.topologyRevision || 0) + 1;
  if (typeof world.onTileChange === 'function') {
    for (const [tx, ty] of changedTiles) world.onTileChange(tx, ty, world.getTile(tx, ty));
  }
  return true;
}
export function syncBuildingTerrain(world, building, options = {}) {
  if (!world || !building?.entity) return false;
  const next = buildingGround(world, building.entity.x, building.entity.y, building.width, building.depth, building.door);
  const baseChanged = !building.terrain || Math.abs((building.terrain.base ?? 0) - next.base) > 1e-9;
  if (building.terrain) Object.assign(building.terrain, next);
  else building.terrain = next;
  if (building.constructionKind !== 'open-air' && !building.officeTenantOf) {
    return setBuildingLot(world, building.entity.x, building.entity.y, building.width, building.depth, next.base, options) || baseChanged;
  }
  return baseChanged;
}
// One synchronous investment round often tests the same lot for many trades.
// Keep this scratch state outside the city graph and discard it after the round.
const buildingSiteSearches=new WeakMap();
export function beginBuildingSiteSearch(city,stats=null){
  const previous=buildingSiteSearches.get(city),search={signature:null,orientations:new Map(),blocked:new Map(),stats};
  buildingSiteSearches.set(city,search);
  return ()=>{if(previous)buildingSiteSearches.set(city,previous);else buildingSiteSearches.delete(city);};
}
const copyBuildingSite=site=>({...site,...(site.door?{door:{...site.door}}:{}),...(site.access?{access:site.access.map(p=>({...p}))}:{})});
export function markPlotCells(grid,world,x,y,width,depth,value=1){
  const left=Math.max(0,x),right=Math.min(world.width,x+width);
  if(left>=right)return;
  for(let row=Math.max(0,y);row<Math.min(world.height,y+depth);row++)grid.fill(value,row*world.width+left,row*world.width+right);
}
export function plotAccessGrid(city,plots,exceptId){
  const {world,occupied}=city,grid=new Uint8Array(world.width*world.height);
  for(const cell of occupied){
    const comma=cell.indexOf(','),x=Number(cell.slice(0,comma)),y=Number(cell.slice(comma+1));
    if(x>=0&&y>=0&&x<world.width&&y<world.height)grid[y*world.width+x]=1;
  }
  for(const p of plots)if(exceptId===undefined||p.id!==exceptId)markPlotCells(grid,world,p.x,p.y,p.width,p.depth);
  return grid;
}
export function chooseBuildingSite(city,x,y,width,depth,{plotId=null,type=null,rotation=null}={}){
  if(rotation!==null&&(!Number.isInteger(rotation)||rotation<0||rotation>3))return {error:'Rotação inválida.'};
  const first=rotation??Math.floor(city.random()*4),hub=city.buildings.find(b=>!b.entity.destroyed)?.door;
  const search=buildingSiteSearches.get(city);
  if(search?.stats)search.stats.calls=(search.stats.calls||0)+1;
  if(search){
    const signature=`${city.world.revision||0}:${city.obstacleRevision||0}:${city.occupied.size}:${city.world.parkingTiles?.size||0}:${city.world.width}:${city.world.height}:${hub?.x}:${hub?.y}:`+city.development.plots.map(p=>`${p.id},${p.x},${p.y},${p.width},${p.depth}`).join(';');
    if(signature!==search.signature){search.signature=signature;search.orientations.clear();search.blocked.clear();}
  }
  const footprint=`${x},${y},${width},${depth},${plotId}`,category=['quarry','iron_mine','bauxite_mine'].includes(type)?'quarry':type==='farm'?'farm':'building';
  let error='Nenhuma orientação permite acesso ao terreno.',accessBlocked=search?.blocked.get(footprint)||null;
  for(let attempt=0;attempt<(rotation===null?4:1);attempt++){
    const turn=(first+attempt)%4,key=`${footprint}:${category}:${turn}`,cached=search?.orientations.get(key);
    if(cached){if(search.stats)search.stats.orientationHits=(search.stats.orientationHits||0)+1;if(cached.inaccessible)continue;if(cached.error){error=cached.error;continue;}return copyBuildingSite(cached);}
    if(search?.stats)search.stats.inspections=(search.stats.inspections||0)+1;
    const site=inspectBuildingSite(city,x,y,width,depth,{plotId,type,rotation:turn});
    if(site.error){error=site.error;search?.orientations.set(key,site);continue;}
    if(typeof city.walkable==='function'&&!city.walkable(Math.floor(site.door.x),Math.floor(site.door.y))){error='A entrada precisa ficar livre de árvores e obstáculos.';search?.orientations.set(key,{error});continue;}
    if(hub&&!accessBlocked){
      // Plot boundaries are fixed throughout this search. Rasterize once instead
      // of scanning every registered plot for every neighbor visited by A*.
      accessBlocked=plotAccessGrid(city,city.development.plots,plotId);
      markPlotCells(accessBlocked,city.world,x,y,width,depth);
      search?.blocked.set(footprint,accessBlocked);
    }
    if(hub&&search?.stats)search.stats.pathSearches=(search.stats.pathSearches||0)+1;
    const access=hub?findTerrainPath(city.world,site.door,hub,city.occupied,{blockedGrid:accessBlocked,preferRoads:false,allowDiagonal:false}):[];
    if(access!==null){const result={...site,access};search?.orientations.set(key,result);return search?copyBuildingSite(result):result;}
    search?.orientations.set(key,{inaccessible:true});
  }
  return {error};
}

export function inspectBuildingSite(city, x, y, width, depth, { plotId = null, type = null, rotation = 0 } = {}) {
  if (city.development?.overlaps(x, y, width, depth, plotId)) return { error: 'Este espaço já pertence a um terreno cadastrado.' };
  const { world, occupied } = city;
  const quarry = type === 'quarry' || type === 'iron_mine' || type === 'bauxite_mine';
  for (let yy = y - 1; yy <= y + depth; yy++) for (let xx = x - 1; xx <= x + width; xx++) {
    if (occupied.has(tileKey(xx, yy))) return { error: 'Deixe uma célula livre entre os prédios.' };
    if (xx >= x && xx < x + width && yy >= y && yy < y + depth) {
      if (!terrainWalkable(world, xx, yy) && !(quarry && tileAt(world, xx, yy) === TILE_STONE)) return { error: 'O prédio precisa caber em terra firme, fora da água e das encostas rochosas.' };
      if (ROAD_TILES.has(tileAt(world, xx, yy))||world.parkingTiles?.has(tileKey(xx,yy))) return { error: 'A construção não pode ocupar uma rua.' };
    }
  }
  let door = buildingEntrance(x,y,width,depth,rotation);
  if (quarry || type === 'farm') {
    if (quarry && world.map && !quarryDeposits(world, x, y, width, depth).length) return { error: 'A mina precisa ter uma tile de rocha preta adjacente.' };
    const doors = [door];
    for (let dx = 0; dx < width; dx++) { doors.push({ x: x + dx + .5, y: y + depth + .5 }, { x: x + dx + .5, y: y - .5 }); }
    for (let dy = 0; dy < depth; dy++) { doors.push({ x: x - .5, y: y + dy + .5 }, { x: x + width + .5, y: y + dy + .5 }); }
    door = doors.find(p => {
      const px=Math.floor(p.x),py=Math.floor(p.y),[dx,dy]=entranceExitDirection(x,y,width,depth,p);
      return terrainWalkable(world,px,py)&&!occupied.has(tileKey(px,py))&&entranceApproachIsClear(world,p,dx,dy,occupied);
    });
    if (!door) return { error: quarry ? 'A pedreira precisa de uma entrada acessível junto às rochas.' : 'A fazenda precisa de uma entrada acessível em terra firme.' };
  }
  if (!terrainWalkable(world, Math.floor(door.x), Math.floor(door.y))) return { error: 'A entrada precisa ter acesso por terra firme.' };
  if(type==='townhall'){
    const [dx,dy]=entranceExitDirection(x,y,width,depth,door);
    if(!entranceApproachIsClear(world,door,dx,dy,occupied))return {error:'A saída da prefeitura precisa ter acesso livre, sem pedra ou arrimo à frente.'};
  }
  const terrain = buildingGround(world, x, y, width, depth,door);
  const doorTileBase = tileHeight(tileAt(world, Math.floor(door.x), Math.floor(door.y)));
  const maxRetaining = Math.max(terrain.max - terrain.base, terrain.base - terrain.min, Math.abs(terrain.base - doorTileBase));
  if (!quarry && type !== 'farm' && (terrain.variation > 1.3 || maxRetaining > 1.65)) return { error: 'Encosta muito íngreme. Escolha um lote menor ou outro trecho do terreno.' };
  return { ...terrain, door, rotation };
}

const pathWorkspaces = new WeakMap();
const pathTerrainGrids = new WeakMap();
const pathDx = [1, 0, -1, 0, 1, -1, -1, 1], pathDy = [0, 1, 0, -1, 1, 1, -1, -1];
const octileDistance=(dx,dy)=>Math.max(dx,dy)+(Math.SQRT2-1)*Math.min(dx,dy);
// Both side cells must allow both cardinal legs: never clip an obstacle or cliff corner.
function diagonalClear(terrain,from,to,a,b,isBlocked,roadOnly=false){
  for(let i=0;i<2;i++){
    const side=i===0?a:b;
    if(!terrain.walkable[side]||isBlocked(side)||roadOnly&&!terrain.roads[side])return false;
    if(Math.abs(terrain.elevations[from]-terrain.elevations[side])>1.25||Math.abs(terrain.elevations[to]-terrain.elevations[side])>1.25)return false;
  }
  return true;
}
export function terrainPathGrid(world){
  const rev=world.topologyRevision??world.revision??0;
  let grid=pathTerrainGrids.get(world);if(grid&&grid.revision===rev&&grid.source===world.map&&grid.width===world.width&&grid.height===world.height)return grid;
  const size=world.width*world.height,tiles=new Uint8Array(size),walkable=new Uint8Array(size),roads=new Uint8Array(size),elevations=new Float32Array(size),source=world.map;
  let minCost=Infinity;
  for(let i=0;i<size;i++){const tile=baseTerrainTile(source?source[i]:world.getTile(i%world.width,Math.floor(i/world.width)));tiles[i]=tile;walkable[i]=land.has(tile)?1:0;roads[i]=ROAD_TILES.has(tile)?1:0;elevations[i]=tileHeight(tile);if(walkable[i])minCost=Math.min(minCost,roads[i]?ROAD_RULES.pavedCost:tileCosts[tile]);}
  grid={revision:rev,source,width:world.width,height:world.height,tiles,walkable,roads,elevations,minCost};pathTerrainGrids.set(world,grid);return grid;
}
function heapPush(w,node,cost,score){
  let cap=w.heapNodes.length;if(w.heapLength===cap){cap=Math.max(64,cap*2);const nodes=new Int32Array(cap),costs=new Float64Array(cap),scores=new Float64Array(cap);nodes.set(w.heapNodes);costs.set(w.heapCosts);scores.set(w.heapScores);w.heapNodes=nodes;w.heapCosts=costs;w.heapScores=scores;}
  const nodes=w.heapNodes,costs=w.heapCosts,scores=w.heapScores;let i=w.heapLength++;
  while(i>0){const p=(i-1)>>1;if(scores[p]<=score)break;nodes[i]=nodes[p];costs[i]=costs[p];scores[i]=scores[p];i=p;}
  nodes[i]=node;costs[i]=cost;scores[i]=score;
}
function heapPop(w){
  const nodes=w.heapNodes,costs=w.heapCosts,scores=w.heapScores,first=nodes[0];w.poppedCost=costs[0];const last=w.heapLength-1;w.heapLength=last;if(!last)return first;
  const node=nodes[last],cost=costs[last],score=scores[last];let i=0;
  while(i*2+1<last){let child=i*2+1;if(child+1<last&&scores[child+1]<scores[child])child++;if(scores[child]>=score)break;nodes[i]=nodes[child];costs[i]=costs[child];scores[i]=scores[child];i=child;}
  nodes[i]=node;costs[i]=cost;scores[i]=score;return first;
}

// Many residents travel to the same few doors. Expand a reverse shortest-path
// tree once per popular destination, then reuse its next steps for each origin.
// One-off requests keep A*. Destination and origin caches have separate cell budgets.
const sharedDestinations=new WeakMap();
function makeSharedField(size,root,requests=0){
  const field={requests,costs:new Float64Array(size),next:new Int32Array(size),closed:new Uint8Array(size),heapNodes:new Int32Array(512),heapCosts:new Float64Array(512),heapScores:new Float64Array(512),heapLength:0};
  field.costs.fill(Infinity);field.next.fill(-1);field.costs[root]=0;heapPush(field,root,0,0);return field;
}
function countRouteRequest(requests,key){
  const count=(requests.get(key)||0)+1;
  if(requests.size>=512&&!requests.has(key))requests.delete(requests.keys().next().value);
  requests.set(key,count);return count;
}
export function findSharedTerrainPath(city,start,goal,blockedGrid){
  const world=city.world,width=world.width,height=world.height,size=width*height;
  const sx=Math.floor(start.x),sy=Math.floor(start.y),gx=Math.floor(goal.x),gy=Math.floor(goal.y);
  if(sx<0||sy<0||gx<0||gy<0||sx>=width||gx>=width||sy>=height||gy>=height)return null;
  const origin=sy*width+sx,destination=gy*width+gx,terrain=terrainPathGrid(world);
  if(blockedGrid[origin])return undefined;
  if(!terrain.walkable[origin]||!terrain.walkable[destination]||blockedGrid[destination])return null;
  const revision=`${world.topologyRevision??world.revision??0}:${city.obstacleRevision||0}:${city.occupied.size}:${width}:${height}`,profile=city._pathSearchProfile;
  let cache=sharedDestinations.get(city);
  if(!cache||cache.revision!==revision){
    cache={revision,requests:new Map(),sourceRequests:new Map(),fields:new Map(),sources:new Map()};sharedDestinations.set(city,cache);
    if(profile)profile.fieldResets=(profile.fieldResets||0)+1;
  }
  const sourceRequests=countRouteRequest(cache.sourceRequests,origin);
  let field=cache.fields.get(destination),reverse=true;
  if(field)field.requests++;
  else{
    field=cache.sources.get(origin);
    if(field){reverse=false;cache.sources.delete(origin);cache.sources.set(origin,field);}
  }
  if(!field){
    const requests=countRouteRequest(cache.requests,destination);
    if(requests>=4){
      const capacity=Math.max(1,Math.min(16,Math.floor(1048576/size)));
      let admit=cache.fields.size<capacity;
      if(!admit){
        let victim=null,fewest=Infinity;for(const [key,item]of cache.fields)if(item.requests<fewest){victim=key;fewest=item.requests;}
        if(requests>fewest+4){cache.fields.delete(victim);admit=true;}
      }
      if(admit){field=makeSharedField(size,destination,requests);cache.fields.set(destination,field);if(profile)profile.destinationFields=(profile.destinationFields||0)+1;}
    }
    // A citizen comparing many services (or bridge entrances) also repeats one
    // origin with different goals. Reuse that forward search even when none of
    // those destinations qualifies for the popular-destination cache.
    if(!field&&sourceRequests>=3){
      const capacity=Math.max(1,Math.min(4,Math.floor(262144/size)));
      if(cache.sources.size>=capacity)cache.sources.delete(cache.sources.keys().next().value);
      field=makeSharedField(size,origin);cache.sources.set(origin,field);reverse=false;if(profile)profile.sourceFields=(profile.sourceFields||0)+1;
    }
  }
  if(!field)return undefined;
  const target=reverse?origin:destination,isBlocked=index=>blockedGrid[index];
  let expansions=0;
  while(!field.closed[target]&&field.heapLength&&expansions++<8000){
    const current=heapPop(field),cost=field.poppedCost;
    if(field.closed[current]||cost!==field.costs[current])continue;
    field.closed[current]=1;
    const x=current%width,y=Math.floor(current/width),heightHere=terrain.elevations[current];
    const enteringCost=terrain.roads[current]?ROAD_RULES.pavedCost:tileCosts[terrain.tiles[current]];
    for(let direction=0;direction<8;direction++){
      const nx=x+pathDx[direction],ny=y+pathDy[direction];if(nx<0||ny<0||nx>=width||ny>=height)continue;
      const neighbor=ny*width+nx,climb=Math.abs(heightHere-terrain.elevations[neighbor]);
      if(field.closed[neighbor]||!terrain.walkable[neighbor]||blockedGrid[neighbor]||climb>1.25)continue;
      if(direction>=4&&!diagonalClear(terrain,current,neighbor,y*width+nx,ny*width+x,isBlocked))continue;
      const edgeCost=reverse?enteringCost:terrain.roads[neighbor]?ROAD_RULES.pavedCost:tileCosts[terrain.tiles[neighbor]],candidate=cost+edgeCost*(direction>=4?Math.SQRT2:1)+climb*.7;
      if(candidate>=field.costs[neighbor])continue;
      field.costs[neighbor]=candidate;field.next[neighbor]=current;heapPush(field,neighbor,candidate,candidate);
    }
  }
  if(!field.closed[target])return field.heapLength?undefined:null;
  const path=[];
  if(reverse){for(let current=origin;current!==destination;){current=field.next[current];path.push({x:current%width+.5,y:Math.floor(current/width)+.5});}}
  else{for(let current=destination;current!==origin;current=field.next[current])path.push({x:current%width+.5,y:Math.floor(current/width)+.5});path.reverse();}
  return path;
}

// Reachability does not need a shortest path for every pair of businesses.
// Label the settlement's walkable components once per obstacle/terrain change.
// Cardinal connectivity is equivalent: every allowed diagonal has clear cardinal legs.
// A component touching the edge may connect outside the window: fall back to A*.
const settlementComponents = new WeakMap();
export function settlementConnected(city, a, b) {
  const world=city.world,terrain=terrainPathGrid(world),blockedGrid=city._ensureBlockedGrid?city._ensureBlockedGrid():null;
  const revision=`${terrain.revision}:${city.obstacleRevision||0}:${city.occupied.size}:${city.nature?.plants.size||0}:${city.furniture?.benches.length||0}:${blockedGrid?1:0}`;
  let cache=settlementComponents.get(city);
  if(!cache||cache.revision!==revision){
    const fullMap=world.width*world.height<=262144;
    let x0=0,y0=0,x1=world.width-1,y1=world.height-1;
    if(!fullMap){
      x0=world.width-1;y0=world.height-1;x1=0;y1=0;
      for(const building of city.buildings){if(building.entity.destroyed)continue;const {x,y}=building.door;x0=Math.min(x0,Math.floor(x));y0=Math.min(y0,Math.floor(y));x1=Math.max(x1,Math.floor(x));y1=Math.max(y1,Math.floor(y));}
      x0=Math.max(0,x0-24);y0=Math.max(0,y0-24);x1=Math.min(world.width-1,x1+24);y1=Math.min(world.height-1,y1+24);
    }
    const width=x1-x0+1,height=y1-y0+1,size=width*height;
    cache={revision,x0,y0,x1,y1,width,height,labels:size<=262144?new Uint32Array(size):null,queue:size<=262144?new Int32Array(size):null,sealed:[false],next:1};
    settlementComponents.set(city,cache);
  }
  const {x0,y0,x1,y1,width,labels,queue}=cache;
  if(!labels)return null;
  const worldW=world.width,tWalk=terrain.walkable,tElev=terrain.elevations;
  const isWalk=(x,y)=>blockedGrid?tWalk[y*worldW+x]&&!blockedGrid[y*worldW+x]:city.walkable(x,y);
  const point=p=>{const x=Math.floor(p.x),y=Math.floor(p.y);return x<x0||y<y0||x>x1||y>y1||!isWalk(x,y)?null:{x,y,index:(y-y0)*width+x-x0};};
  const start=point(a),goal=point(b);if(!start||!goal)return null;
  function component(p){
    if(labels[p.index])return labels[p.index];
    const label=cache.next++;let tail=0;queue[tail++]=p.index;labels[p.index]=label;let sealed=true;
    for(let head=0;head<tail;head++){
      const index=queue[head],x=index%width+x0,y=((index/width)|0)+y0,wi=y*worldW+x,elev=blockedGrid?tElev[wi]:0;
      if(x===x0&&x0>0||y===y0&&y0>0||x===x1&&x1<world.width-1||y===y1&&y1<world.height-1)sealed=false;
      for(let direction=0;direction<4;direction++){
        const nx=x+pathDx[direction],ny=y+pathDy[direction];
        if(nx<x0||ny<y0||nx>x1||ny>y1)continue;
        const ni=(ny-y0)*width+nx-x0;
        if(labels[ni])continue;
        if(blockedGrid){const nwi=ny*worldW+nx;if(!tWalk[nwi]||blockedGrid[nwi]||Math.abs(elev-tElev[nwi])>1.25)continue;}
        else if(!city.walkable(nx,ny)||!canStep(world,x,y,nx,ny))continue;
        labels[ni]=label;queue[tail++]=ni;
      }
    }
    cache.sealed[label]=sealed;return label;
  }
  const ac=component(start),bc=component(goal);
  return ac===bc?true:cache.sealed[ac]||cache.sealed[bc]?false:null;
}

// Only callers replacing the obstacle grid on every change may share exits.
// The low eight bits preserve A* direction order. Bit 8 marks a known dead end too.
const pathExits=new WeakMap();
function cachedExits(terrain,blockedGrid,allowWater,roadOnly){
  const size=terrain.tiles.length;
  if(size>1048576)return null;
  let entry=pathExits.get(blockedGrid);
  if(entry?.terrain!==terrain){entry={terrain,modes:[]};pathExits.set(blockedGrid,entry);}
  const mode=(allowWater?1:0)|(roadOnly?2:0);
  return entry.modes[mode]??=new Uint16Array(size);
}

export function findTerrainPath(world, start, goal, blocked = new Set(), { limit = 15000, extraBlocked = null,preferRoads=true,roadOnly=false,blockedGrid=null,allowDiagonal=true,allowWater=false,waterCost=2.2,cacheExits=false } = {}) {
  const sx = Math.floor(start.x), sy = Math.floor(start.y), gx = Math.floor(goal.x), gy = Math.floor(goal.y);
  if(sx<0||sy<0||gx<0||gy<0||sx>=world.width||gx>=world.width||sy>=world.height||gy>=world.height)return null;
  const terrain=terrainPathGrid(world),width=world.width,startKey=sy*width+sx,goalKey=gy*width+gx;
  const isGoalBlocked = blockedGrid ? blockedGrid[goalKey] !== 0 : blocked.has(tileKey(gx, gy));
  if ((!terrain.walkable[startKey]&&!(allowWater&&terrain.tiles[startKey]===TILE_WATER)) || !terrain.walkable[goalKey] || isGoalBlocked || extraBlocked?.(gx, gy)) return null;
  if (startKey === goalKey) return [];
  const hasExit = (cx, cy, key) => {
    const h = terrain.elevations[key], curW = terrain.tiles[key] === TILE_WATER;
    for (let d = 0; d < (allowDiagonal ? 8 : 4); d++) {
      const nx = cx + pathDx[d], ny = cy + pathDy[d];
      if (nx < 0 || ny < 0 || nx >= width || ny >= world.height) continue;
      const nk = ny * width + nx, isW = terrain.tiles[nk] === TILE_WATER;
      if (!terrain.walkable[nk] && !(allowWater && isW)) continue;
      if (!(curW || isW) && Math.abs(h - terrain.elevations[nk]) > 1.25) continue;
      if ((blockedGrid ? blockedGrid[nk] !== 0 : blocked.has(tileKey(nx, ny))) || extraBlocked?.(nx, ny)) continue;
      return true;
    }
    return false;
  };
  if (!hasExit(gx, gy, goalKey) || !hasExit(sx, sy, startKey)) return null;
  // Search the much smaller street network first. Keep off-road shortcuts when
  // following the streets would cost more than a near-direct walk on flat land.
  if(preferRoads&&!extraBlocked&&terrain.roads[startKey]&&terrain.roads[goalKey]){
    const direct=allowDiagonal?octileDistance(Math.abs(gx-sx),Math.abs(gy-sy)):Math.abs(gx-sx)+Math.abs(gy-sy),roadPath=findTerrainPath(world,start,goal,blocked,{limit:Math.min(limit,Math.max(128,direct*24)),preferRoads:false,roadOnly:true,blockedGrid,allowDiagonal,cacheExits});
    if(roadPath){let cost=0,previous=startKey;for(const p of roadPath){const x=Math.floor(p.x),y=Math.floor(p.y),key=y*world.width+x,tile=terrain.tiles[key];cost+=(terrain.roads[key]?ROAD_RULES.pavedCost:tileCosts[tile])*Math.hypot(x-previous%world.width,y-Math.floor(previous/world.width))+Math.abs(terrain.elevations[key]-terrain.elevations[previous])*.7;previous=key;}
      if(cost<=direct*1.05)return roadPath;
    }
  }
  const size = width * world.height;
  const exits=cacheExits&&blockedGrid&&!extraBlocked&&allowDiagonal?cachedExits(terrain,blockedGrid,allowWater,roadOnly):null;
  const isBlocked=index=>(blockedGrid?blockedGrid[index]!==0:blocked.has(tileKey(index%width,Math.floor(index/width))))||extraBlocked?.(index%width,Math.floor(index/width));
  let workspace = pathWorkspaces.get(world);
  if (!workspace || workspace.costs.length !== size) {
    workspace = { costs: new Float64Array(size), parents: new Int32Array(size), marks: new Uint32Array(size), generation: 0,heapNodes:new Int32Array(512),heapCosts:new Float64Array(512),heapScores:new Float64Array(512),heapLength:0 };
    pathWorkspaces.set(world, workspace);
  }
  workspace.generation = (workspace.generation + 1) >>> 0;
  if (!workspace.generation) { workspace.marks.fill(0); workspace.generation = 1; }
  const { costs, parents, marks, generation } = workspace;
  workspace.heapLength=0;costs[startKey] = 0; marks[startKey] = generation;
  heapPush(workspace,startKey,0,0);
  let visited = 0;
  const maxVisited = allowWater && limit === 15000 ? Math.max(limit, Math.min(size, 65536)) : limit;
  while (workspace.heapLength && visited++ < maxVisited) {
    const k=heapPop(workspace),currentCost=workspace.poppedCost;
    if (marks[k] !== generation || currentCost !== costs[k]) continue;
    if (k === goalKey) {
      const path = []; let step = goalKey;
      while (step !== startKey) { path.push({ x: step % width + .5, y: Math.floor(step / width) + .5 }); step = parents[step]; }
      return path.reverse();
    }
    const currentHeight=terrain.elevations[k],cx=k%width,cy=Math.floor(k/width),curWater=terrain.tiles[k]===TILE_WATER;
    const known=exits?.[k]||0;
    let valid=256;
    for (let direction=0;direction<(allowDiagonal?8:4);direction++) {
      if(known&&!(known&(1<<direction)))continue;
      const x=cx+pathDx[direction],y=cy+pathDy[direction];
      if(!known&&(x<0||y<0||x>=width||y>=world.height))continue;
      const nextKey=y*width+x,tile=terrain.tiles[nextKey],isWater=tile===TILE_WATER;
      const climb=(curWater||isWater)?0:Math.abs(currentHeight-terrain.elevations[nextKey]);
      if(!known){
        if(!terrain.walkable[nextKey]&&!(allowWater&&isWater))continue;
        if (climb>1.25 || (blockedGrid?blockedGrid[nextKey]!==0:blocked.has(tileKey(x, y))) || extraBlocked?.(x, y)) continue;
        if(roadOnly&&!terrain.roads[nextKey])continue;
        if(direction>=4&&((curWater||isWater)||!diagonalClear(terrain,k,nextKey,cy*width+x,y*width+cx,isBlocked,roadOnly)))continue;
        valid|=1<<direction;
      }
      const stepBase=isWater?waterCost:(terrain.roads[nextKey]?ROAD_RULES.pavedCost:tileCosts[tile]);
      const cost = currentCost + stepBase * (direction>=4?Math.SQRT2:1) + climb * .7 + (!curWater&&isWater?2.5:0);
      if (marks[nextKey] === generation && cost >= costs[nextKey]) continue;
      marks[nextKey] = generation; costs[nextKey] = cost; parents[nextKey] = k;
      heapPush(workspace,nextKey,cost,cost+(allowDiagonal?octileDistance(Math.abs(gx-x),Math.abs(gy-y))*terrain.minCost:(Math.abs(gx-x)+Math.abs(gy-y))*.55));
    }
    if(exits&&!known)exits[k]=valid;
  }
  return null;
}

export function hasSettlementAccess(world, door, x, y, width, depth) {
  const start = [Math.floor(door.x), Math.floor(door.y)], queue = [start], seen = new Set([tileKey(...start)]);
  for (let head = 0; head < queue.length && seen.size < 256; head++) {
    const [cx, cy] = queue[head];
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy, key = tileKey(nx, ny);
      if (seen.has(key) || (nx >= x && nx < x + width && ny >= y && ny < y + depth) || !canStep(world, cx, cy, nx, ny)) continue;
      seen.add(key); queue.push([nx, ny]);
    }
  }
  return seen.size >= 256;
}

export function pavePath(world, path, blockedTiles = null, treeTiles = null, onPaveTile = null) {
  for (const p of path) {
    const x = Math.floor(p.x), y = Math.floor(p.y), key=tileKey(x,y), tile = tileAt(world, x, y), road = roadFor(tile);
    if (road !== null && road !== tile) {world.setTile(x, y, road);(world.roadCondition??=new Map()).set(key,100);}
    if (ROAD_TILES.has(tileAt(world,x,y))) onPaveTile?.(x,y,'road');
  }
  const route=path.map(p=>({x:Math.floor(p.x),y:Math.floor(p.y)})),sidewalks=new Set();
  const addSideCells=(x,y,dx,dy)=>{if(dx)for(const sideY of [-1,1])sidewalks.add(`${x},${y+sideY}`);else if(dy)for(const sideX of [-1,1])sidewalks.add(`${x+sideX},${y}`);else for(const [sideX,sideY]of [[1,0],[-1,0],[0,1],[0,-1]])sidewalks.add(`${x+sideX},${y+sideY}`);};
  for(let i=0;i<route.length;i++){
    const point=route[i],previous=route[i-1],next=route[i+1];
    if(previous)addSideCells(point.x,point.y,point.x-previous.x,point.y-previous.y);
    if(next)addSideCells(point.x,point.y,next.x-point.x,next.y-point.y);
    if(!previous&&!next)addSideCells(point.x,point.y,0,0);
  }
  for(const key of sidewalks){const comma=key.indexOf(','),x=Number(key.slice(0,comma)),y=Number(key.slice(comma+1)),tree=treeTiles?.has(key)||false,blocked=typeof blockedTiles==='function'?blockedTiles(x,y,key):blockedTiles?.has(key);if(blocked)continue;const tile=tileAt(world,x,y);if(tile===TILE_FLOOR||tile===TILE_HILL||tile===TILE_SAND){world.setSidewalk?.(x,y,{tree});onPaveTile?.(x,y,'sidewalk');}}
}

export const SETTLEMENT_PRESETS = Object.freeze({
  frontier: { id: 'frontier', label: 'Desbravamento (sem casas)' },
  minimal: { id: 'minimal', label: 'Núcleo mínimo' },
  growing: { id: 'growing', label: 'Cidade em crescimento' },
  developed: { id: 'developed', label: 'Cidade estruturada' },
});

export function generateSettlement(city) {
  const { world } = city;
  const origin = { ...world.spawnCenter };
  let hub = null;
  const hallFloors=Math.min(8,Math.max(2,Math.ceil((city.initialPopulation||0)/80)));
  const preset = SETTLEMENT_PRESETS[city.settlementPreset] ? city.settlementPreset : 'minimal';
  let officeTypes, specs;
  if (preset === 'developed') {
    officeTypes=['builder','bank','carrier','newsroom','research_institute','research_institute','publisher'].filter(type=>OFFICE_BUSINESSES.has(type));
    const starterHousing=Array.from({length:Math.max(1,Math.ceil((city.initialPopulation||0)/110))},()=>['super_popular_housing',6,6,4]);
    specs = [['townhall', 4, 4, hallFloors], ['office_tower', 4, 4, officeTypes.length+5], ['quarry', 4, 4, 1], ['mint', 3, 3, 1], ['farm', 10, 10, 1], ['bike_rack',4,2,1], ['cycle_assembler',3,3,businessFloors('cycle_assembler','startup')], ['bike_rack',4,2,1], ['public_toilet',4,4,4], ['popular_refectory',4,4,4], ...starterHousing, ['cleaner',3,3,businessFloors('cleaner','startup')]];
  } else if (preset === 'frontier') {
    officeTypes=['builder','bank','carrier'].filter(type=>OFFICE_BUSINESSES.has(type));
    specs = [['townhall', 4, 4, hallFloors], ['office_tower', 4, 4, officeTypes.length + 1], ['quarry', 4, 4, 1]];
  } else if (preset === 'growing') {
    officeTypes=['builder','bank','carrier'].filter(type=>OFFICE_BUSINESSES.has(type));
    const starterHousing=Array.from({length:Math.max(2,Math.ceil((city.initialPopulation||0)/160))},()=>['super_popular_housing',6,6,3]);
    specs = [['townhall', 4, 4, hallFloors], ['office_tower', 4, 4, officeTypes.length+3], ['quarry', 4, 4, 1], ['popular_refectory',4,4,4], ['public_toilet',4,4,4], ...starterHousing];
  } else {
    officeTypes=['builder','bank','carrier'].filter(type=>OFFICE_BUSINESSES.has(type));
    specs = [['townhall', 4, 4, hallFloors], ['office_tower', 4, 4, officeTypes.length + 1], ['quarry', 4, 4, 1], ['super_popular_housing', 6, 6, 2]];
  }
  for (const [type, w, d, h] of specs) {
    const angle = city.random() * Math.PI * 2, radius = hub ? (type==='bike_rack'?4+city.random()*3:type==='quarry'?30+city.random()*10:8+city.random()*13) : 0;
    const preferred = { x: (hub?.x ?? origin.x) + Math.cos(angle) * radius, y: (hub?.y ?? origin.y) + Math.sin(angle) * radius };
    let placed = null;
    for (const searchRadius of type==='quarry'?[96]:[24,48,96]) {
      const candidates = [];
      const center = hub || origin;
      for (let y = Math.max(1, Math.floor(center.y - searchRadius)); y < Math.min(world.height - d - 1, center.y + searchRadius); y++) for (let x = Math.max(1, Math.floor(center.x - searchRadius)); x < Math.min(world.width - w - 1, center.x + searchRadius); x++) {
        if(type==='quarry'&&world.map&&!quarryDeposits(world,x,y,w,d).length)continue;
        const rotations=type==='townhall'?[0,1,2,3]:[0];
        for(const rotation of rotations){
          const site = inspectBuildingSite(city, x, y, w, d, { type,rotation });
          if (site.error) continue;
          const fromCenter=Math.hypot(x-center.x,y-center.y),centerPenalty=type==='quarry'?Math.max(0,38-fromCenter)*9+Math.max(0,fromCenter-58)*2:0;
          const score = (type==='quarry'?centerPenalty+Math.hypot(x-preferred.x,y-preferred.y)*.2:Math.hypot(x-preferred.x,y-preferred.y)) + site.variation * 8 + city.random() * 3 + (flatSiteLevel(world, x, y, w, d) === null ? 10000 : 0);
          candidates.push({ x, y, rotation, score });
        }
      }
      candidates.sort((a, b) => a.score - b.score);
      for (const candidate of candidates.slice(0, 100)) {
        placed = city.addBuilding(type, candidate.x, candidate.y, { width: w, depth: d, floors: h, free: true,rotation:type==='townhall'?candidate.rotation:null });
        if (placed) break;
      }
      if (placed) break;
    }
    if(!placed&&INITIAL_CYCLE_STAGES.includes(type)){(city.initialCycleSitesMissing??=[]).push(type);continue;}
    if(placed&&INITIAL_CYCLE_STAGES.includes(type))placed.initialCycleChain=true;
    if(placed&&type==='office_tower')placed.initialOfficeTypes=officeTypes;
    if (!placed) throw new Error(`Não há terreno acessível para ${type}. Experimente outra semente.`);
    if (!hub) { hub = { ...placed.door }; city.spawn = { ...hub }; }
  }
  const xs = city.buildings.map(b => b.entity.x + b.width / 2), ys = city.buildings.map(b => b.entity.y + b.depth / 2);
  world.spawnCenter = { x: Math.round(xs.reduce((a, b) => a + b) / xs.length), y: Math.round(ys.reduce((a, b) => a + b) / ys.length) };
  city.bounds = { minX: Math.min(...xs) - 12, maxX: Math.max(...xs) + 12, minY: Math.min(...ys) - 12, maxY: Math.max(...ys) + 12 };
}

// Extraction is tied to rocky tiles inside the quarry footprint.
export function quarryDeposits(world, x, y, width, depth) {
  const deposits = [];
  // The mine occupies usable ground; extraction deposits sit just outside its footprint.
  for (let xx = x; xx < x + width; xx++) {
    if (tileAt(world, xx, y - 1) === TILE_STONE) deposits.push({ x: xx, y: y - 1 });
    if (tileAt(world, xx, y + depth) === TILE_STONE) deposits.push({ x: xx, y: y + depth });
  }
  for (let yy = y; yy < y + depth; yy++) {
    if (tileAt(world, x - 1, yy) === TILE_STONE) deposits.push({ x: x - 1, y: yy });
    if (tileAt(world, x + width, yy) === TILE_STONE) deposits.push({ x: x + width, y: yy });
  }
  return deposits;
}
