import {NormalMapControl} from './normal_map_control.js';
import {bindClothingPhotoCapture} from './city_clothing_photo_capture.js';
import {SelectionOutline} from './selection_outline.js';
import {terrainSurfaceNormals} from './terrain_surface_normals.js';
import {createFarmPlantGeometry} from './farm_plant_geometry.js?v=onion-model-1';
import {BOTANICAL_TREE_MODELS,botanicalTreeTextures,addBotanicalTreeWind,BotanicalTreeInstances,foliageDistanceBandGLSL,bindFoliageDistanceUniforms} from './botanical_trees.js?v=tree-canopy-8';
import {dirtRoadGround} from './dirt_road_visuals.js';
import {scheduleTerrainIdleWork,stopTerrainIdleWork} from './terrain_idle_work.js';
import {beginTerrainFade,finishTerrainFade,advanceTerrainFades,clearTerrainFadeMaterials} from './terrain_quality_fade.js';
import {syncCardboardGrass} from './cardboard_grass.js?v=batched-cutouts-1';
import {setWaterGeometryCacheEnabled} from './water_geometry_cache.js?v=terrain-revision-2';
import {GrassRootJobs} from './grass_root_jobs.js?v=worker-roots-11';
import {terrainZoomDetail} from './terrain_zoom_detail.js?v=zoom-density-4';
import {sandNormalField,sandSurfaceNormalSteps,addSandWetnessShader,createSandGrainTexture} from './sand_surface_lighting.js?v=sand-grain-4';
import {WATER_LEVEL,WATER_WAVE_GLSL,waterWaveHeight} from './water_surface.js?v=shore-runup-2';
import {sandShoreTileSurface,isSlopingBeachTile} from './sand_shore.js?v=zoom-coast-8';
import {createTravellerPalmGeometry} from './traveller_palm.js?v=ravenala-colors-3';
import {cursorLightPlacement} from './cursor_light.js?v=above-roofs-1';
import {createBeachShellMesh} from './beach_shells.js?v=filtered-roots-2';
import {floweringShrubSurfaceTextures,floweringShrubLeavesGeometry,floweringShrubFlowersGeometry} from './flowering_shrub_surface.js?v=leaf-bract-detail-2';
import {createGrassDetailsMesh,createTallMeadowDetailsMesh,grassDetailInstanceSteps,tallMeadowDetailInstances} from './grass_details.js?v=incremental-details-4';
import {packGrassFieldTextureData,GRASS_MAX_HEIGHT} from './grass_growth.js';
import {createGrassPaletteUniforms,syncGrassPalette,disposeGrassPalette,applyGrassPaletteToMaterial} from './grass_palette.js';
import {addShoreFoamShader,cachedShoreFoamTileSurface} from './water_foam.js?v=zoom-coast-12';
import {farmSurfaceTile} from './city_farm_ground.js?v=whole-farm-soil-1';
import {createTerrainTrackUniforms,addSandTracksToMaterial,addDirtTracksToMaterial,addGrassTracksToMaterial,addSandDepositsToMaterial,TerrainTracks} from './terrain_tracks.js?v=soil-footprints-3';
import {cachedConstructionFootprint,grassExclusionCells,grassExclusionSignature,grassChunkSignatures} from './city_site_footprints.js?v=local-chunk-mask-3';
import {batchGrassBlades,createVolumetricGrassMaterial,createVolumetricGrassMesh} from './volumetric_grass.js?v=field-capitula-1';
import {syncSubstanceSmoke} from './city_substance_smoke.js?v=active-substance-effects-1';
import {syncConstructionDust} from './city_construction_dust.js?v=grain-dust-8';
import {syncMovementDust} from './city_movement_dust.js?v=ground-dust-5';
import {syncTreeDirt} from './entity_dirt_renderer.js';
import {syncCityFavoriteMarkers} from './city_activity_renderer.js?v=favorite-player-marker-5';
import {FARM_TILES,baseTerrainTile} from './world_gen.js?v=terrain-generation-reset-2-map-default-128';
import {streetSurfaceTextures} from './street_surface_textures.js?v=ground-realism-2';
import {rockSurfaceTextures as buildRockSurfaceTextures} from './rock_surface_textures.js?v=cc0-rock-scans-1';
import {createRockSurfaceMaterial} from './rock_surface_material.js?v=cc0-rock-patches-2';
import {cc0SurfaceTextures,cc0GroundMaterial,addWorldSurfaceUV,cc0MaterialDetailTextures,addCottonWeave} from './cc0_surface_textures.js';
import {terrainTransitionTriangles,sampleTerrainQuad} from './terrain_transition_geometry.js';
import {addTerrainDitherToMaterial} from './terrain_transition_material.js';
import {waterPollutionAt,waterTint} from './city_water.js';
import {caribbeanBuildingSurfaceTextures,weatherPixelTexture} from './caribbean_pixel_materials.js?v=ground-realism-2';
// =============================================================================
// Brutopolis Chronicles - 3D Isometric Tycoon Engine (Volumetric 3D Models)
// =============================================================================

import * as THREE from "https://esm.sh/three@0.160.0";
import {NightLighting,hasOutdoorTorch} from "./night_lighting.js?v=building-occlusion-2";
import { CITY_FLOOR_HEIGHT,cityBuildingPickVerticalBounds,citizenBuildingSurfaceHeight,citizenStairSurfaceHeight } from "./city_building_geometry.js";
import { syncCityBuildings } from "./city_renderer_3d.js?v=stairs-height-1";
import {syncCityEventEffects,clearCityEventEffects} from './city_event_effects.js?v=event-dynamics-1';
import {syncCityWeatherRenderer,clearCityWeatherRenderer,addWeatherWetnessShader,cityWeatherVisualState} from './city_weather_renderer.js?v=rain-lines-puddles-1';
import { CityCitizenBatches } from './city_citizen_batches.js';
import {WHEELBARROW_BEHIND} from './city_wheelbarrow.js';
import {crowdDirection,crowdGroupKey} from './citizen_crowd.js?v=citizen-group-key-1';
import { CityCitizenModels, citizenIsSleeping } from './city_citizen_models.js?v=head-flag-crown-1';
import {indexWasteLoads} from './city_waste_cargo.js';
import { CityAnimalModels } from './city_animal_models.js?v=fauna-scale-2';
import { syncBirdNests } from './city_bird_nests.js';
import { syncCombatStains } from './city_stains_3d.js';
import { flagNightFactor } from './city_terrain.js?v=entrance-retaining-clearance-1';
import {partyFlagCanvas} from './city_party_flags.js?v=municipal-flag-quality-1-canvas-readback-1';
import {terrainTileHeight,terrainCornerHeight,terrainSurfaceElevation,terrainTileSurfaceCorners,terrainTileSurfaceVertices,terrainStoneSurface,terrainTileTouchesStone,terrainVertexOffset,streetSurfaceCorners,roadRetainingFaces,roadRailingAllowed,buildingLotHeight,buildingLotCorners,engineeredSurfaceCorners,lotRetainingFaces} from './road_terrain_geometry.js?v=layered-high-rock-ledges-4';
import { ASSET_DATA } from "./assets_data.js";
import {
  MAP_WIDTH,
  MAP_HEIGHT,
  TILE_FLOOR,
  TILE_MOUNTAIN,
  TILE_WATER,
  TILE_SAND,
  TILE_STONE,
  TILE_VOID,
  TILE_ROAD_GRASS,
  TILE_ROAD_SAND,
  TILE_ROAD_GRASS_STONE,
  TILE_HILL,
  TILE_PEAK,
  TILE_ROAD_SAND_STONE,
  TILE_ROAD_HILL,
  TILE_ROAD_HILL_STONE
} from "./world_gen.js?v=terrain-generation-reset-2-map-default-128";
import { globalWallCoords, resolveWallSkin, getEntitiesInViewport, getEntityById, getTileKey } from "./engine.js";

// Optional simulation hooks are deliberately empty in the base framework.
const getClanBlueprintTiles = () => [];
const currentZoneSize = 8;
const compareCrowdCitizenIds=(a,b)=>a.entity.id-b.entity.id;
const PAVED_ROAD_TILES=new Set([TILE_ROAD_GRASS_STONE,TILE_ROAD_SAND_STONE,TILE_ROAD_HILL_STONE]);
const ROAD_SURFACE_TILES=new Set([TILE_ROAD_GRASS,TILE_ROAD_SAND,TILE_ROAD_HILL,...PAVED_ROAD_TILES]);
function indoorCitizenVisibleFromOutside(renderer,location,position=location?.position){
  if(!location)return false;
  const city=renderer.cityDevelopment?.city,building=city?.building(location.buildingId),unit=location.unitId?city?.units?.get(location.unitId):null;
  if(!building||building.entity?.destroyed)return false;
  const shellId=building.officeTenantOf||building.id,facade=renderer.cityMeshes?.get(shellId);
  if(!facade?.visible)return false;
  // Agricultural galleries are open; their cutaway floors also govern walkers.
  if(building.type==='farm_tower'||building.type==='farm'&&building.constructionKind==='building'){
    const floor=position?.z==null?(location.floor??unit?.z??0):Math.max(0,Math.floor(position.z/CITY_FLOOR_HEIGHT+.001));
    return facade.userData.floorGroups?.[floor]?.visible===true;
  }
  if(location.exiting||location.path?.length)return false;
  if(location.roomType==='balcony'||location.roomType==='roof_terrace')return true;
  if(!unit)return false;
  const cellKey=`${unit.x},${unit.y},${unit.z}`;
  if(facade?.userData.balconyCellKeys?.has(cellKey))return true;
  if(!facade?.userData.windowCellKeys?.has(cellKey)||unit.windowStyle==='shuttered')return false;
  const floor=location.floor??unit.z;
  return !renderer.sleepingFloorsByBuilding?.get(location.buildingId)?.has(floor);
}
function citizenRenderIndoorLocation(citizen){
  return citizen?._renderInside===false?null:citizen?.indoorLocation;
}
function citizenHasUnresolvedIndoorPose(citizen){
  return citizen?._renderInside===true&&!citizen?.indoorLocation;
}
function citizenRenderIndoorPosition(citizen){
  // An explicit compact exit must not fall back to the older graph position.
  return citizen?._renderIndoorPosition===undefined?citizen?.indoorLocation?.position:citizen._renderIndoorPosition;
}
const roadRailingLayouts=new WeakMap();
const roadRailingFaceKey=(x,y,face)=>`${x},${y},${face.side},${face.from.toFixed(5)},${face.to.toFixed(5)}`;
const roadRailingNodeKey=(x,z)=>`${x.toFixed(5)},${z.toFixed(5)}`;
function roadRailingDoorApproaches(city){
  const byCell=new Map();
  for(const building of city?.buildings||[]){
    if(building.entity?.destroyed||!building.door||!building.entity||!building.units?.length)continue;
    const localX=Math.floor(building.door.x-building.entity.x),localY=Math.floor(building.door.y-building.entity.y),unit=building.units.find(candidate=>candidate.z===0&&Math.abs(localX-candidate.x)+Math.abs(localY-candidate.y)===1);if(!unit)continue;
    const dx=Math.sign(localX-unit.x),dy=Math.sign(localY-unit.y),approach={ax:building.door.x-dx*.5,ay:building.door.y-dy*.5,bx:building.door.x+dx*1.8,by:building.door.y+dy*1.8};
    for(let y=Math.floor(Math.min(approach.ay,approach.by)-.5);y<=Math.floor(Math.max(approach.ay,approach.by)+.5);y++)for(let x=Math.floor(Math.min(approach.ax,approach.bx)-.5);x<=Math.floor(Math.max(approach.ax,approach.bx)+.5);x++){const key=`${x},${y}`;let list=byCell.get(key);if(!list)byCell.set(key,list=[]);list.push(approach);}
  }
  return byCell;
}
function railingFaceBlocksDoor(face,doorApproaches){
  const mx=(face.ax+face.bx)/2,my=(face.ay+face.by)/2;
  for(let y=Math.floor(my)-1;y<=Math.floor(my)+1;y++)for(let x=Math.floor(mx)-1;x<=Math.floor(mx)+1;x++)for(const door of doorApproaches.get(`${x},${y}`)||[]){
    const cross=(ax,ay,bx,by,cx,cy)=>(bx-ax)*(cy-ay)-(by-ay)*(cx-ax),on=(ax,ay,bx,by,cx,cy)=>Math.abs(cross(ax,ay,bx,by,cx,cy))<1e-6&&cx>=Math.min(ax,bx)-1e-6&&cx<=Math.max(ax,bx)+1e-6&&cy>=Math.min(ay,by)-1e-6&&cy<=Math.max(ay,by)+1e-6;
    const a=cross(face.ax,face.ay,face.bx,face.by,door.ax,door.ay),b=cross(face.ax,face.ay,face.bx,face.by,door.bx,door.by),c=cross(door.ax,door.ay,door.bx,door.by,face.ax,face.ay),d=cross(door.ax,door.ay,door.bx,door.by,face.bx,face.by);
    if(a*b<0&&c*d<0||on(face.ax,face.ay,face.bx,face.by,door.ax,door.ay)||on(face.ax,face.ay,face.bx,face.by,door.bx,door.by)||on(door.ax,door.ay,door.bx,door.by,face.ax,face.ay)||on(door.ax,door.ay,door.bx,door.by,face.bx,face.by))return true;
  }
  return false;
}
function roadRailingFarmFenceCells(city){
  const byCell=new Map(),add=(building,x1,y1,x2,y2)=>{
    const mx=(x1+x2)/2,my=(y1+y2)/2;if(Math.hypot(mx-building.door.x,my-building.door.y)<1.35)return;
    const segment={ax:x1,ay:y1,bx:x2,by:y2};
    for(let y=Math.floor(Math.min(y1,y2)-.15);y<=Math.floor(Math.max(y1,y2)+.15);y++)for(let x=Math.floor(Math.min(x1,x2)-.15);x<=Math.floor(Math.max(x1,x2)+.15);x++){const key=`${x},${y}`;let list=byCell.get(key);if(!list)byCell.set(key,list=[]);list.push(segment);}
  };
  for(const building of city?.buildings||[]){if(building.type!=='farm'||building.constructionKind==='building'||building.entity?.destroyed||!building.door||!building.entity)continue;const {x,y}=building.entity;
    for(let along=0;along<building.width;along++){add(building,x+along+.04,y+.04,x+Math.min(building.width-.04,along+1+.04),y+.04);add(building,x+along+.04,y+building.depth-.04,x+Math.min(building.width-.04,along+1+.04),y+building.depth-.04);}
    for(let along=0;along<building.depth;along++){add(building,x+.04,y+along+.04,x+.04,y+Math.min(building.depth-.04,along+1+.04));add(building,x+building.width-.04,y+along+.04,x+building.width-.04,y+Math.min(building.depth-.04,along+1+.04));}
  }
  return byCell;
}
function railingFaceOverlapsFarmFence(face,fenceCells){
  const mx=(face.ax+face.bx)/2,my=(face.ay+face.by)/2;
  for(let y=Math.floor(my)-1;y<=Math.floor(my)+1;y++)for(let x=Math.floor(mx)-1;x<=Math.floor(mx)+1;x++)for(const fence of fenceCells.get(`${x},${y}`)||[]){
    const faceHorizontal=Math.abs(face.ay-face.by)<1e-5,fenceHorizontal=Math.abs(fence.ay-fence.by)<1e-5;
    if(faceHorizontal&&fenceHorizontal&&Math.abs(face.ay-fence.ay)<.1&&Math.min(Math.max(face.ax,face.bx),Math.max(fence.ax,fence.bx))-Math.max(Math.min(face.ax,face.bx),Math.min(fence.ax,fence.bx))>.08)return true;
    if(!faceHorizontal&&!fenceHorizontal&&Math.abs(face.ax-fence.ax)<.1&&Math.min(Math.max(face.ay,face.by),Math.max(fence.ay,fence.by))-Math.max(Math.min(face.ay,face.by),Math.min(fence.ay,fence.by))>.08)return true;
  }
  return false;
}
function cityGoverningParty(city){const mayor=city?.society?.citizen?.(city.economy?.mayorId),party=city?.politics?.party?.(mayor?.political?.partyId);return party?.active?party:null;}
function partyRailingStyle(party){if(!party)return null;const id=Number(party.id);return Number.isFinite(id)?((Math.max(1,Math.abs(id))-1)%3):[...String(party.id)].reduce((hash,char)=>(Math.imul(hash^char.charCodeAt(0),16777619)>>>0),2166136261)%3;}
function roadRailingLayout(world,city){
  const party=cityGoverningParty(city),partyId=party?.id??null,cached=roadRailingLayouts.get(world);if(cached?.map===world.map&&cached.revision===world.revision&&cached.city===city&&cached.structureRevision===city?.structureRevision&&cached.partyId===partyId)return cached;
  const faces=[],segments=new Map(),nodes=new Map(),doorApproaches=roadRailingDoorApproaches(city),farmFenceCells=roadRailingFarmFenceCells(city);
  for(let y=0;y<world.height;y++)for(let x=0;x<world.width;x++){
    if(!roadRailingAllowed(world,x,y))continue;
    const corners=streetSurfaceCorners(world,x,y);if(!corners)continue;
    for(const face of roadRetainingFaces(world,x,y,()=>true)){
      if(railingFaceBlocksDoor(face,doorApproaches)||railingFaceOverlapsFarmFence(face,farmFenceCells))continue;
      const edgeCorners=[[0,1],[1,2],[3,2],[0,3]][face.side],heightAt=t=>corners[edgeCorners[0]]+(corners[edgeCorners[1]]-corners[edgeCorners[0]])*t;
      const dropA=heightAt(face.from)-face.lowA,dropB=heightAt(face.to)-face.lowB;if(Math.max(dropA,dropB)<.02)continue;
      const key=roadRailingFaceKey(x,y,face),startNode=roadRailingNodeKey(face.ax,face.ay),endNode=roadRailingNodeKey(face.bx,face.by),segmentKey=[startNode,endNode].sort().join('|');
      let row=segments.get(segmentKey);
      if(row){row.faceKeys.push(key);continue;}
      row={key,faceKeys:[key],segmentKey,startNode,endNode,length:Math.hypot(face.bx-face.ax,face.by-face.ay),startHeight:heightAt(face.from),endHeight:heightAt(face.to)};segments.set(segmentKey,row);faces.push(row);
      for(const node of [startNode,endNode]){let incident=nodes.get(node);if(!incident)nodes.set(node,incident=[]);incident.push(row);}
    }
  }
  const styles=new Map(),terminalNodes=new Set(),postNodes=new Set(),cornerNodes=new Set(),seen=new Set();
  for(const row of faces){if(seen.has(row.key))continue;const component=[],queue=[row];seen.add(row.key);
    while(queue.length){const current=queue.pop();component.push(current);for(const node of [current.startNode,current.endNode])for(const neighbor of nodes.get(node)||[])if(!seen.has(neighbor.key)){seen.add(neighbor.key);queue.push(neighbor);}}
    const componentNodes=new Set(component.flatMap(item=>[item.startNode,item.endNode])),mandatory=new Set();
    const coords=node=>node.split(',').map(Number),otherNode=(row,node)=>row.startNode===node?row.endNode:row.startNode,heightAtNode=(row,node)=>row.startNode===node?row.startHeight:row.endHeight;
    for(const node of componentNodes){const incident=nodes.get(node)||[];if(incident.length!==2){mandatory.add(node);if(incident.length===1)terminalNodes.add(node);else cornerNodes.add(node);continue;}
      const [a,b]=incident,point=coords(node),pa=coords(otherNode(a,node)),pb=coords(otherNode(b,node)),va=[pa[0]-point[0],pa[1]-point[1]],vb=[pb[0]-point[0],pb[1]-point[1]],cross=va[0]*vb[1]-va[1]*vb[0];
      const slopeA=(heightAtNode(a,otherNode(a,node))-heightAtNode(a,node))/a.length,slopeB=(heightAtNode(b,otherNode(b,node))-heightAtNode(b,node))/b.length;
      if(Math.abs(cross)>1e-4){mandatory.add(node);cornerNodes.add(node);}else if(Math.abs(slopeA+slopeB)>.05)mandatory.add(node);
    }
    const first=component.map(item=>item.segmentKey).sort()[0],seed=Number(world.seed)||0;let hash=(2166136261^seed)>>>0;for(const char of first)hash=Math.imul(hash^char.charCodeAt(0),16777619)>>>0;const style=partyRailingStyle(party)??hash%3;
    for(const item of component)for(const key of item.faceKeys)styles.set(key,style);
    for(const node of mandatory)postNodes.add(node);
    const walked=new Set();
    for(const startNode of mandatory)for(const firstEdge of nodes.get(startNode)||[]){if(walked.has(firstEdge.segmentKey))continue;let node=startNode,edge=firstEdge,distance=0;
      while(edge&&!walked.has(edge.segmentKey)){walked.add(edge.segmentKey);const next=otherNode(edge,node);distance+=edge.length;if(mandatory.has(next))break;if(distance>=3){postNodes.add(next);distance=0;}
        const nextEdge=(nodes.get(next)||[]).find(candidate=>candidate.segmentKey!==edge.segmentKey&&!walked.has(candidate.segmentKey));node=next;edge=nextEdge;
      }
    }
  }
  const result={map:world.map,revision:world.revision,city,structureRevision:city?.structureRevision,partyId,styles,terminalNodes,postNodes,cornerNodes,doorApproaches,farmFenceCells};roadRailingLayouts.set(world,result);return result;
}
// Cache for raw asset images
const textureCache = new Map();
const billboardMatCache = new Map();
const depthMatCache = new Map();
const uiMatCache = new Map();
const partyFlagTextureCache=new Map();
const rawImages = new Map();

for (const item of ASSET_DATA) {
  const clean = item.filename.toLowerCase().replace(/\\/g, "/");
  const base = clean.split("/").pop();
  const img = new Image();
  img.src = `data:image/png;base64,${item.base64}`;
  rawImages.set(base, img);
  rawImages.set(clean, img);
}

// ---------------------------------------------------------------------------
// Smooth Day & Night Color Keyframes (Enhanced Night Visibility & Color Curve)
// ---------------------------------------------------------------------------

const DAY_NIGHT_KEYFRAMES = [
  { t: 0.0,  sun: 0x060a12, amb: 0x060a12, bg: 0x060a12, sunI: 0.05, ambI: 0.16 }, // Midnight
  { t: 4.5,  sun: 0x0a101d, amb: 0x0a101d, bg: 0x0a101d, sunI: 0.08, ambI: 0.18 }, // Pre-dawn
  { t: 5.5,  sun: 0xff7b39, amb: 0x7a4860, bg: 0x7a4860, sunI: 0.70, ambI: 0.45 }, // Sunrise start
  { t: 6.5,  sun: 0xffa048, amb: 0xb07882, bg: 0xb07882, sunI: 0.95, ambI: 0.60 }, // Golden dawn
  { t: 7.5,  sun: 0xffd285, amb: 0xd0b8ae, bg: 0xd0b8ae, sunI: 1.25, ambI: 0.75 }, // Early morning
  { t: 9.0,  sun: 0xfffaea, amb: 0xdde8f5, bg: 0xdde8f5, sunI: 1.40, ambI: 0.82 }, // Morning
  { t: 12.0, sun: 0xffffff, amb: 0xe5f0ff, bg: 0xe5f0ff, sunI: 1.55, ambI: 0.85 }, // Solar Noon
  { t: 15.5, sun: 0xfffaea, amb: 0xdde8f5, bg: 0xdde8f5, sunI: 1.40, ambI: 0.82 }, // Afternoon
  { t: 17.0, sun: 0xffab4c, amb: 0xb57870, bg: 0xb57870, sunI: 1.10, ambI: 0.68 }, // Sunset start
  { t: 18.2, sun: 0xff6a35, amb: 0x8a4565, bg: 0x8a4565, sunI: 0.80, ambI: 0.52 }, // Sunset golden hour
  { t: 19.5, sun: 0x5a346b, amb: 0x1c1228, bg: 0x1c1228, sunI: 0.32, ambI: 0.24 }, // Darkest dusk
  { t: 21.0, sun: 0x080e18, amb: 0x080e18, bg: 0x080e18, sunI: 0.015, ambI: 0.015 }, // Nightfall
  { t: 24.0, sun: 0x060a12, amb: 0x060a12, bg: 0x060a12, sunI: 0.015, ambI: 0.015 }  // Wrap to midnight
];

const STATIC_FOLIAGE_KEYS = [
  'oakLeaves', 'pineLeaves', 'cherryLeaves', 'birchLeaves',
  'mapleLeaves', 'botanicalTree', 'travellerPalm', 'palmLeaves', 'cactus', 'bushLeaves', 'bushBerries', 'roseLeaves', 'roseFlowers'
];
const TROPICAL_CANOPY_COLORS = {flamboyant:0xd46b38,sea_grape:0x557b3c,tropical_almond:0x71934c,mangrove:0x416f45,banana:0x4b8e3a,mango:0x6c9a43,guava:0x7b9d50,jackfruit:0x39764b,breadfruit:0x54864b,papaya:0x82a44d,avocado:0x466f3d,tamarind:0x8a9e5a,cacao:0x376e49,soursop:0x498153,ackee:0x71994a,lime:0x8ca442,allspice:0x527848,monstera:0x326c44,guaimbe:0x4b8150,pau_brasil:0x658348,yellow_ipe:0x78964a,quaresmeira:0x61804a,manaca_serra:0x69894d,sibipiruna:0x718b46,pau_ferro:0x527846,pitanga:0x4b7c3e,jabuticaba:0x486f3e,frangipani:0x76954b,clusia:0x4b7844};
const TROPICAL_CANOPY_ASPECT = {banana:[.82,1.18,.82],papaya:[.7,.82,.7],cacao:[.82,1.1,.82],guava:[.9,1.05,.9],mango:[1.16,.92,1.12],jackfruit:[1.13,1.02,1.13],breadfruit:[1.12,.94,1.12],soursop:[1.05,1,1.05],ackee:[.94,1.06,.94],lime:[.96,1,.96],tamarind:[1.2,.9,1.08],allspice:[.92,1.08,.92],monstera:[1.22,.78,1.22],guaimbe:[1.32,.88,1.15],pau_brasil:[1.12,1.03,1.12],yellow_ipe:[1.18,1,1.18],quaresmeira:[1.1,1.04,1.1],manaca_serra:[1.08,1,1.08],sibipiruna:[1.2,.96,1.2],pau_ferro:[1.06,1.08,1.06],pitanga:[.92,1.08,.92],jabuticaba:[1.04,1.08,1.04],frangipani:[1.04,.94,1.04],clusia:[1.12,.95,1.12]};
const TROPICAL_FRUIT_COLORS = {banana:0xe5c13b,mango:0xe6a43b,guava:0xc3b85e,jackfruit:0x83a72f,breadfruit:0x86a54b,papaya:0xe77c35,avocado:0x47713b,tamarind:0x85563d,cacao:0xa95f43,soursop:0x6d9d50,ackee:0xcf4e37,lime:0x9cab35,allspice:0x8e6042,pitanga:0xc63e39,jabuticaba:0x58385e,passionflower:0x7b704d};
const TROPICAL_FRUIT_OFFSETS = [[-.48,1.83,.06],[.43,1.91,.1],[.06,2.1,-.46]];
const BANANA_FRUIT_OFFSETS = [[.18,1.28,.1],[.28,1.2,.02],[.12,1.13,-.08]];
const TROPICAL_FLOWER_COLORS = {hibiscus:0xf24852,bougainvillea:0xbd3f9f,rose_bush:0xff4f72,heliconia_rostrata:0xe74632,red_ginger:0xd94c44,bird_of_paradise:0xf1a52d,torch_ginger:0xd94c59,silver_vase_bromeliad:0xe35b7a,anthurium:0xd94142,heliconia_bihai:0xe35e31,heliconia_psittacorum:0xe9a33c,ixora:0xd83d45,indian_shot:0xc24b38,jade_vine:0x4ba785,passionflower:0x73539a,allamanda:0xf0c337,canela_de_ema:0xe45c45,zebra_maranta:0x71945b,croton:0xc78539,watermelon_calathea:0x729453,imperial_bromeliad:0x9a684d,caladium:0xc1788a,prayer_plant:0x789053};
const TROPICAL_FOLIAGE_COLORS = {zebra_maranta:0x738c51,croton:0xd18b32,watermelon_calathea:0x687d4c,imperial_bromeliad:0x8e7252,caladium:0xc88192,prayer_plant:0x6b8254,water_lily:0x548a58};
const TROPICAL_TREE_BLOOM_COLORS = {flamboyant:0xe75036,pau_brasil:0xd84735,yellow_ipe:0xf1c544,quaresmeira:0x9a60b7,manaca_serra:0xd9a5ce,frangipani:0xf0d59a};

export const MIN_CAMERA_ZOOM = 0.30;
export const MAX_CAMERA_ZOOM = 12.0;

// ---------------------------------------------------------------------------
// Hash Functions for Procedural Terrain Variation
// ---------------------------------------------------------------------------

function shouldRenderTerrainSprite(x, y, tileType) {
  let hash = Math.imul(x ^ Math.imul(y, 374761393), 668265263);
  hash = Math.imul(hash ^ (hash >>> 13) ^ tileType, 1274126177) >>> 0;
  return hash % 100 < 18;
}

function shouldSpawnGrassTuft(x, y) {
  let hash = Math.imul(x ^ Math.imul(y, 198491317), 445582319);
  hash = Math.imul(hash ^ (hash >>> 11), 892341233) >>> 0;
  return hash % 100 < 20; // Small patches; the ground texture supplies the dense turf.
}

function terrainTextureHash(x, y, tileType) {
  let hash = Math.imul(x ^ Math.imul(y, 374761393), 668265263);
  hash = Math.imul(hash ^ (hash >>> 13) ^ Math.imul(tileType + 1, 1274126177), 2246822519) >>> 0;
  return hash;
}

function terrainTextureCategory(tileType) {
  if (tileType === TILE_STONE) return "rock";
  if (tileType === TILE_MOUNTAIN) return "mountain";
  if (tileType === TILE_PEAK) return "peak";
  if (tileType === TILE_ROAD_GRASS || tileType === TILE_ROAD_SAND || tileType === TILE_ROAD_HILL) return "dirtRoad";
  if (tileType === TILE_ROAD_GRASS_STONE || tileType === TILE_ROAD_SAND_STONE || tileType === TILE_ROAD_HILL_STONE) return "pavedRoad";
  return null;
}

function* smoothTerrainTopNormalSteps(THREE, geometry) {
  const geometries = Array.isArray(geometry) ? geometry : [geometry];
  const sums = new Map();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const ab = new THREE.Vector3(), ac = new THREE.Vector3(), face = new THREE.Vector3();
  const keyAt = (positions,index) => `${Math.round(positions.getX(index) * 10000)},${Math.round(positions.getY(index) * 10000)},${Math.round(positions.getZ(index) * 10000)}`;
  for(const current of geometries){
    const positions=current?.getAttribute('position');
    if(!positions)continue;
    for (let i = 0; i < positions.count; i += 3) {
      if(i%384===0)yield;
      a.fromBufferAttribute(positions, i); b.fromBufferAttribute(positions, i + 1); c.fromBufferAttribute(positions, i + 2);
      ab.subVectors(b, a); ac.subVectors(c, a); face.crossVectors(ab, ac).normalize();
      if (face.y < .35) continue;
      for (let j = 0; j < 3; j++) {
        const key = keyAt(positions,i + j), sum = sums.get(key) || [0, 0, 0];
        sum[0] += face.x; sum[1] += face.y; sum[2] += face.z; sums.set(key, sum);
      }
    }
  }
  for(const current of geometries){
    const positions=current?.getAttribute('position'),normals=current?.getAttribute('normal');
    if(!positions||!normals)continue;
    for (let i = 0; i < positions.count; i++) {
      if(i%512===0)yield;
      if (normals.getY(i) < .35) continue;
      const sum = sums.get(keyAt(positions,i));
      if (!sum) continue;
      const length = Math.hypot(sum[0], sum[1], sum[2]) || 1;
      normals.setXYZ(i, sum[0] / length, sum[1] / length, sum[2] / length);
    }
    normals.needsUpdate = true;
  }
}

function pushTerrainTileUvs(bucket, x, y, tileType, categoryOverride = null) {
  if (tileType === TILE_WATER) {
    const u0 = x / 8, u1 = (x + 1) / 8, v0 = y / 8, v1 = (y + 1) / 8;
    bucket.uvs.push(u0, v0, u0, v1, u1, v1, u0, v0, u1, v1, u1, v0);
    return;
  }
  const category = categoryOverride || terrainTextureCategory(tileType);
  if (!category && (tileType === TILE_FLOOR || tileType === TILE_HILL)) {
    const u0 = x / 8, u1 = (x + 1) / 8, v0 = y / 8, v1 = (y + 1) / 8;
    bucket.uvs.push(u0, v0, u0, v1, u1, v1, u0, v0, u1, v1, u1, v0);
    return;
  }
  if (!category && FARM_TILES.has(tileType)) {
    const u0 = x / 2, u1 = (x + 1) / 2, v0 = y / 2, v1 = (y + 1) / 2;
    bucket.uvs.push(u0, v0, u0, v1, u1, v1, u0, v0, u1, v1, u1, v0);
    return;
  }
  const corners = [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]];
  if (!category) {
    for (const point of corners) bucket.uvs.push(...point);
    return;
  }
  if(category==='pavedRoad'||category==='sidewalk'){
    for(const [u,v]of corners)bucket.uvs.push(x+u,y+v);
    return;
  }
  if(category==='rock'||category==='mountain'||category==='peak'){
    for(const [u,v]of corners)bucket.uvs.push((x+u)*.5,(y+v)*.5);
    return;
  }
  const hash = terrainTextureHash(x, y, tileType), orientation = hash & 7;
  const scale = .76 + ((hash >>> 4) & 3) * .16, offsetU = ((hash >>> 9) & 3) * .19, offsetV = ((hash >>> 11) & 3) * .19;
  for (const [u, v] of corners) {
    let point;
    switch (orientation) {
      case 1: point = [v, 1 - u]; break;
      case 2: point = [1 - u, 1 - v]; break;
      case 3: point = [1 - v, u]; break;
      case 4: point = [1 - u, v]; break;
      case 5: point = [u, 1 - v]; break;
      case 6: point = [v, u]; break;
      case 7: point = [1 - v, 1 - u]; break;
      default: point = [u, v];
    }
    bucket.uvs.push(point[0] * scale + offsetU, point[1] * scale + offsetV);
  }
}

function createTerrainSurfaceTexture(style, variant) {
  const size = 32, canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  let seed = Math.imul(variant + 1, 2654435761) ^ Math.imul(style.length, 2246822519);
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 0xffffffff; };
  const palettes = {
    rock: { base: "#383a38", stones: ["#777b73", "#96988b", "#b3aa94", "#595e59", "#826f5b"] },
    mountain: { base: "#292d2e", stones: ["#565d5b", "#7a8078", "#a29c8c", "#3e4848", "#68665d"] },
    peak: { base: "#45484b", stones: ["#92999a", "#c1c1b4", "#737e84", "#d1c9b6", "#a6a99f"] },
    dirtRoad: { base: "#77583b", stones: ["#a87b4b", "#c49a60", "#906443", "#b68a55", "#654a35"] },
    retainingWall: { base: "#4a5255", stones: ["#858f91", "#6e7a7e", "#a1a8a8", "#5e6a6e", "#929a99"] }
  }[style];
  ctx.fillStyle = palettes.base;
  ctx.fillRect(0, 0, size, size);
  if (style === "dirtRoad") {
    // Warm packed earth with two broken wheel tracks and scattered gravel.
    for (let y = 0; y < size; y += 4) {
      const sway = Math.sin(y * .19 + variant * 1.7) * 2;
      for (const track of [9, 22]) {
        ctx.fillStyle = y % 12 < 4 ? "#60472f" : "#9b7045";
        ctx.fillRect(track + sway, y, 2 + (y % 3), 4);
      }
    }
    for (let pebble = 0; pebble < 110; pebble++) {
      ctx.fillStyle = palettes.stones[Math.floor(random() * palettes.stones.length)];
      ctx.fillRect(Math.floor(random() * size), Math.floor(random() * size), 1 + Math.floor(random() * 3), 1 + (random() < .25 ? 1 : 0));
    }
    for (let patch = 0; patch < 14; patch++) {
      ctx.fillStyle = patch % 2 ? "#bd9259" : "#594431";
      ctx.fillRect(Math.floor(random() * size), Math.floor(random() * size), 3 + Math.floor(random() * 8), 1 + Math.floor(random() * 3));
    }
  } else if (style === "retainingWall") {
    // Seamless staggered courses let adjacent road-wall panels share one
    // world-space UV layout without revealing tile edges.
    const mortar = "#444b4d";
    ctx.fillStyle = mortar;
    ctx.fillRect(0, 0, size, size);
    for (let row = 0; row < 4; row++) {
      const y=row*8,offset=row%2?4:0;
      for(let column=-1;column<5;column++){
        const x=column*8-offset,wrapped=((column%4)+4)%4,stoneHash=terrainTextureHash(wrapped,row,variant+211),stone=palettes.stones[stoneHash%palettes.stones.length];
        ctx.fillStyle=stone;ctx.fillRect(x+1,y+1,6,6);
        ctx.fillStyle="rgba(232,238,236,.22)";ctx.fillRect(x+1,y+1,6,1);
        ctx.fillStyle="rgba(20,24,24,.24)";ctx.fillRect(x+1,y+6,6,1);
      }
    }
  } else {
    // Natural stone uses broken, irregular facets rather than rows of blocks.
    const cell = style === "peak" ? 10 : style === "mountain" ? 13 : 16;
    for (let cy = -1; cy < size / cell + 1; cy++) for (let cx = -1; cx < size / cell + 1; cx++) {
      const x = cx * cell + (random() - .5) * 5, y = cy * cell + (random() - .5) * 5;
      const w = cell * (.68 + random() * .42), h = cell * (.62 + random() * .40);
      const jag = style === "peak" ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(x + random() * jag, y + random() * jag);
      ctx.lineTo(x + w * .53, y - random() * jag);
      ctx.lineTo(x + w + random() * jag, y + h * .28);
      ctx.lineTo(x + w * .78, y + h + random() * jag);
      ctx.lineTo(x + random() * jag, y + h * .76);
      ctx.closePath();
      ctx.fillStyle = palettes.stones[Math.floor(random() * palettes.stones.length)];
      ctx.fill();
      if (style !== "rock" && random() > .48) {
        ctx.strokeStyle = "rgba(24,28,28,.45)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    // Small mineral flecks add texture without a costly high-resolution map.
    for (let fleck = 0; fleck < 70; fleck++) {
      ctx.fillStyle = fleck % 3 ? "rgba(220,210,185,.22)" : "rgba(20,24,24,.30)";
      ctx.fillRect(Math.floor(random() * size), Math.floor(random() * size), 1 + Math.floor(random() * 2), 1);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  applyTextureAnisotropy(texture);
  return texture;
}

function rockSurfaceTextures(style,variant){
 return buildRockSurfaceTextures(THREE,style,variant);
}

function createCaribbeanWaterTexture() {
  const size = 128, canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d"), image = ctx.createImageData(size, size), data = image.data;
  const hash = (x, y) => {
    let value = Math.imul(x ^ Math.imul(y, 374761393), 668265263);
    value = Math.imul(value ^ (value >>> 13), 1274126177) >>> 0;
    return value / 0xffffffff;
  };
  const noise = (x, y, cells) => {
    const gx = x / size * cells, gy = y / size * cells, ix = Math.floor(gx), iy = Math.floor(gy);
    const fx = gx - ix, fy = gy - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const wrap = value => (value % cells + cells) % cells;
    const a = hash(wrap(ix), wrap(iy)), b = hash(wrap(ix + 1), wrap(iy)), c = hash(wrap(ix), wrap(iy + 1)), d = hash(wrap(ix + 1), wrap(iy + 1));
    return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
  };
  const palette = [[27, 119, 130], [35, 151, 151], [55, 176, 163], [103, 204, 180], [185, 236, 212]];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const broad = noise(x, y, 4), patch = noise(x, y, 9), fine = noise(x, y, 17);
    const warpX = (noise(x + 37, y - 19, 3) - .5) * 34;
    const warpY = (noise(x - 53, y + 71, 4) - .5) * 34;
    const flow = Math.sin(((x + warpX) / size * 4 + (y + warpY) / size * 2) * Math.PI * 2 + (broad - .5) * 2.8);
    const crossFlow = Math.sin(((x - warpY) / size * 2 - (y + warpX) / size * 3) * Math.PI * 2 + (fine - .5) * 1.7);
    const crest = Math.pow(Math.max(0, flow*.7+crossFlow*.3),7);
    const bands = flow * .46 + crossFlow * .23 + (patch - .5) * .90 + (broad - .5) * .40 + crest*.92;
    const position = Math.max(0, Math.min(3.999, (bands + 1.55) / 3.1 * 4));
    const lower = Math.floor(position), fraction = position - lower;
    const blend = fraction * fraction * (3 - 2 * fraction);
    const i = (y * size + x) * 4, a = palette[lower], b = palette[lower + 1];
    data[i] = a[0] + (b[0] - a[0]) * blend;
    data[i + 1] = a[1] + (b[1] - a[1]) * blend;
    data[i + 2] = a[2] + (b[2] - a[2]) * blend;
    data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  // Short broken crests catch light without forming closed curls or loops.
  for (let i = 0; i < 28; i++) {
    const x = hash(i + 151, 19) * size, y = hash(i + 23, 97) * size;
    const length = 4 + hash(i + 3, 281) * 9, angle = (hash(i + 89, 311) - .5) * 1.15;
    const bend = (hash(i + 45, 7) - .5) * 3.2;
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
      if (x + ox + length < 0 || x + ox > size || y + oy + 5 < 0 || y + oy - 5 > size) continue;
      ctx.beginPath();
      ctx.moveTo(x + ox, y + oy);
      ctx.lineTo(x + ox + Math.cos(angle) * length * .48, y + oy + Math.sin(angle) * length * .48 + bend);
      ctx.lineTo(x + ox + Math.cos(angle) * length, y + oy + Math.sin(angle) * length);
      ctx.strokeStyle = i % 5 === 0 ? "#efffe8" : "#a8f4da";
      ctx.lineWidth = .8 + hash(i + 120, 41) * .8;
      ctx.lineCap = "butt";
      ctx.stroke();
    }
  }
  // Small scattered glints add highlights without making a repeated star pattern.
  for (let i = 0; i < 20; i++) {
    const x = Math.floor(hash(i + 321, 53) * size), y = Math.floor(hash(i + 16, 79) * size);
    ctx.fillStyle = i % 4 === 0 ? "#f2ffe9" : "#baf6de";
    ctx.fillRect(x, y, 1 + (i % 3 === 0 ? 1 : 0), 1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.colorSpace = THREE.SRGBColorSpace;
  applyTextureAnisotropy(texture);
  return texture;
}

// ---------------------------------------------------------------------------
// Entity Bounds Helper for Accurate 3D Picking & Hover
// ---------------------------------------------------------------------------

function getEntityBounds(e) {
  const r = e.properties?.render || {};
  const isItem = !e.properties?.life && (!!e.properties?.edible || !!e.properties?.resourceType || !!e.properties?.germination || e.properties?.species === "item" || !!e.properties?.weapon || !!e.properties?.armor || !!e.properties?.tool || !!e.properties?.material || !!e.properties?.lifespan);
  const isDoor = !!e.properties?.door;
  const isHouse = !e.properties.brain && (!!e.properties.house || !!e.properties.leaderHouse || r.skin === "Overworld_House.png" || e.properties.name?.includes("Casa") || e.properties.name?.includes("Manor") || e.properties.name?.includes("Villa") || e.properties.name?.includes("Chalet") || e.properties.name?.includes("Cottage") || e.properties.name?.includes("Cabin") || e.properties.name?.includes("Hut") || e.properties.name?.includes("Lodge") || e.properties.name?.includes("Ranch") || e.properties.name?.includes("Palácio") || e.properties.name?.includes("Castelo") || e.properties.name?.includes("Hall") || e.properties.name?.includes("Grange") || e.properties.name?.includes("Citadel"));
  const isWall = !isDoor && !isHouse && (e.properties?.structure || r?.skin?.startsWith("Wall_") || e.properties?.name?.includes("Muralha") || e.properties?.name?.includes("Wall"));
  const isPlantOrFlora = !e.properties?.brain && !e.properties?.mouth && !e.properties?.terrestrial && !e.properties?.edible && !e.properties?.resourceType && !e.properties?.item && !e.properties?.weapon && !e.properties?.armor && !e.properties?.material;
  const isCactus = isPlantOrFlora && (e.properties?.species === "cactus" || e.properties?.name?.toLowerCase().includes("cactus") || e.properties?.name?.toLowerCase().includes("cacto"));
  const isCherry = isPlantOrFlora && (e.properties?.species === "cherry_blossom" || e.properties?.name?.toLowerCase().includes("cerejeira") || e.properties?.name?.toLowerCase().includes("sakura"));
  const isBirch = isPlantOrFlora && (e.properties?.species === "birch" || e.properties?.name?.toLowerCase().includes("bétula") || e.properties?.name?.toLowerCase().includes("betula"));
  const isMaple = isPlantOrFlora && (e.properties?.species === "maple" || e.properties?.name?.toLowerCase().includes("bordo") || e.properties?.name?.toLowerCase().includes("maple"));
  const isBerryBush = isPlantOrFlora && (e.properties?.species === "berry" || e.properties?.name?.toLowerCase().includes("amora") || (e.properties?.species === "bush" && !e.properties?.name?.toLowerCase().includes("florido")));
  const isTropicalFoliage = isPlantOrFlora && e.properties?.cityPlant?.form === 'foliage';
  const isTropicalFlowering = isPlantOrFlora && e.properties?.cityPlant?.form === 'flowering';
  const isBroadLeafPlant = isPlantOrFlora && e.properties?.cityPlant?.form === 'broad_leaf';
  const isRoseBush = isPlantOrFlora && (['rose_bush','hibiscus','bougainvillea'].includes(e.properties?.species) || e.properties?.name?.toLowerCase().includes("florido") || e.properties?.name?.toLowerCase().includes("rose"));
  const isCrop = isPlantOrFlora && e.properties?.cityPlant?.form === 'crop';
  const isShrub = isPlantOrFlora && (e.properties?.species === "shrub" || e.properties?.name?.toLowerCase().includes("shrub") || e.properties?.name?.toLowerCase().includes("arbusto"));
  const isWaterLily = isPlantOrFlora && (e.properties?.species === "waterlily" || e.properties?.species === "water_lily" || e.properties?.name?.toLowerCase().includes("lily") || e.properties?.name?.toLowerCase().includes("vitória-régia") || e.properties?.name?.toLowerCase().includes("vitoria"));
  const isSeaweed = isPlantOrFlora && (e.properties?.species === "seaweed" || e.properties?.name?.toLowerCase().includes("seaweed") || e.properties?.name?.toLowerCase().includes("alga"));
  const isTree = !isCactus && !isBerryBush && !isRoseBush && !isTropicalFoliage && !isTropicalFlowering && !isBroadLeafPlant && !isCrop && !isShrub && !isWaterLily && !isSeaweed && (isCherry || isBirch || isMaple || e.properties?.species === "oak" || e.properties?.species === "pine" || e.properties?.species === "willow" || e.properties?.species === "tree" || !!e.properties?.tree || (r?.skin && r?.skin.toLowerCase().includes("tree")) || (e.properties?.photosynthesis && !e.properties?.life?.isDead));

  // Tree crowns are visually broad, but letting the whole crown act as a
  // collider made it possible to select a tree from several tiles away.
  // Keep selection close to the trunk while retaining enough vertical span
  // for the visible model.
  if (e.properties?.species === 'licuala_palm') return { radius: 0.38, h: 0.55, yBottom: 0.0 };
  if (isTree) {
    const sp = e.properties?.species === 'tree' ? 'oak' : e.properties?.species;
    const model = BOTANICAL_TREE_MODELS[sp];
    const h = model ? Math.max(0.55, model.height * 0.9) : 2.8;
    return { radius: 0.45, h, yBottom: 0.0 };
  }
  if (isBroadLeafPlant) return { radius: 0.40, h: 1.05, yBottom: 0.0 };
  if (isTropicalFlowering || isTropicalFoliage) {
    const model = BOTANICAL_TREE_MODELS[e.properties.species];
    return { radius: isTropicalFoliage ? .32 : .36, h: model?.height ?? (isTropicalFoliage ? .65 : 1.65), yBottom: 0 };
  }
  if (isCrop) {
    const sp = e.properties?.cityPlant?.species || e.properties?.species;
    const lowCrop = ['cebola', 'alface', 'coentro', 'peyote', 'cubensis', 'amanita', 'uva', 'agave', 'tomate', 'feijao', 'mandioca', 'flor_cannabis'].includes(sp);
    const tallCrop = ['milho', 'cana'].includes(sp);
    return lowCrop ? { radius: 0.28, h: 0.58, yBottom: 0.0 } : tallCrop ? { radius: 0.35, h: 1.15, yBottom: 0.0 } : { radius: 0.32, h: 0.85, yBottom: 0.0 };
  }
  if (isRoseBush || isBerryBush || isShrub) return { radius: 0.42, h: 0.62, yBottom: 0.0 };
  if (isWaterLily || isSeaweed) return { radius: 0.45, h: 0.35, yBottom: 0.0 };
  if (isHouse) {
    const floors = e.properties?.house?.maxFloors || e.properties?.house?.floors?.length || 2;
    const fpW = e.properties?.house?.footprintW || 1;
    const fpH = e.properties?.house?.footprintH || 1;
    const fpMax = Math.max(fpW, fpH);
    return { radius: Math.max(1.2, fpMax * 0.7 + floors * 0.2), h: 1.6 + floors * 1.25, yBottom: 0.0 };
  }
  if (isCactus) return { radius: 0.38, h: 1.85, yBottom: 0.0 };
  if (isWall) return { radius: 0.75, h: 1.5, yBottom: 0.0 };
  if (isItem) return { radius: 0.65, h: 0.9, yBottom: 0.0 }; // Generous 3D clickable radius for ground items
  return { radius: 0.55, h: 1.1, yBottom: 0.0 }; // Compact creatures
}

// ---------------------------------------------------------------------------
// Texture Registry & Anisotropic Filtering Engine
// ---------------------------------------------------------------------------

export const REGISTERED_TEXTURES = new Set();
let currentGlobalAnisotropy = 4;

export function applyTextureAnisotropy(tex, aniso = currentGlobalAnisotropy) {
  if (!tex || !tex.isTexture) return;
  REGISTERED_TEXTURES.add(tex);
  const level = Math.max(1, Math.min(16, typeof aniso === "number" ? aniso : parseInt(aniso, 10) || 1));
  tex.anisotropy = level;
  if (level > 1) {
    tex.generateMipmaps = true;
    tex.minFilter = THREE.NearestMipmapLinearFilter;
  } else {
    tex.generateMipmaps = false;
    tex.minFilter = THREE.NearestFilter;
  }
  tex.needsUpdate = true;
}

// ---------------------------------------------------------------------------
// Fast Pixel-Perfect Texture Generator
// ---------------------------------------------------------------------------

export function createTintedTexture(skinName, fgHex = 0xffffff, bgHex = 0x000000, bgAlpha = 0.0) {
  const cacheKey = `${skinName}_${fgHex}_${bgHex}_${bgAlpha}`;
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey);

  const clean = (skinName || "item_egg.png").toLowerCase().replace(/\\/g, "/");
  const base = clean.split("/").pop();

  let img = rawImages.get(base) || rawImages.get(clean);
  if (!img) {
    const baseNoExt = base.replace(/\.png$/, "");
    for (const [k, v] of rawImages.entries()) {
      if (k.includes(baseNoExt)) {
        img = v;
        break;
      }
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  const fgR = (fgHex >> 16) & 0xff;
  const fgG = (fgHex >> 8) & 0xff;
  const fgB = fgHex & 0xff;

  const bgR = (bgHex >> 16) & 0xff;
  const bgG = (bgHex >> 8) & 0xff;
  const bgB = bgHex & 0xff;

  const tex = new THREE.CanvasTexture(canvas);
  tex.userData.sourceSkin = base;
  tex.userData.hasSource = !!img;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = false;

  function drawTexture() {
    ctx.clearRect(0, 0, 16, 16);
    if (bgAlpha > 0) {
      ctx.fillStyle = `rgba(${bgR}, ${bgG}, ${bgB}, ${bgAlpha})`;
      ctx.fillRect(0, 0, 16, 16);
    }

    if (img && img.naturalWidth > 0) {
      const tempCanvas = document.createElement("canvas");
      tempCanvas.width = 16;
      tempCanvas.height = 16;
      const tempCtx = tempCanvas.getContext("2d");
      tempCtx.drawImage(img, 0, 0, 16, 16);
      const imgData = tempCtx.getImageData(0, 0, 16, 16);
      const data = imgData.data;

      for (let i = 0; i < data.length; i += 4) {
        const a = data[i + 3];
        if (a < 32) continue;

        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        if (r > 60 || g > 60 || b > 60) {
          data[i] = fgR;
          data[i + 1] = fgG;
          data[i + 2] = fgB;
          data[i + 3] = 255;
        } else if (bgAlpha > 0) {
          data[i] = bgR;
          data[i + 1] = bgG;
          data[i + 2] = bgB;
          data[i + 3] = Math.round(bgAlpha * 255);
        } else {
          data[i] = 0;
          data[i + 1] = 0;
          data[i + 2] = 0;
          data[i + 3] = 0;
        }
      }
      ctx.putImageData(imgData, 0, 0);
    }
    tex.needsUpdate = true;
  }

  if (img) {
    if (img.complete && img.naturalWidth > 0) {
      drawTexture();
    } else {
      drawTexture();
      img.addEventListener("load", drawTexture, { once: true });
    }
  } else {
    drawTexture();
  }

  applyTextureAnisotropy(tex);
  textureCache.set(cacheKey, tex);
  return tex;
}

// ---------------------------------------------------------------------------
// Retro Bayer Ordered Dithering on Color & 3D Lighting Edges
// ---------------------------------------------------------------------------

const retroDitherMaterials=new WeakSet();
const retroDitherPostUniform={value:0};
export function applyRetroDitherToMaterial(mat, steps = 24.0, intensity = 0.50) {
  if (!mat || retroDitherMaterials.has(mat)) return;
  retroDitherMaterials.add(mat);
  mat.dithering = true;
  const prevCompile = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader) => {
    if (prevCompile) prevCompile(shader);
    shader.uniforms.uPostDitherActive=retroDitherPostUniform;
    shader.fragmentShader = `
      uniform float uPostDitherActive;
      float getBayer4x4(vec2 p) {
        vec2 m = mod(floor(p), 4.0);
        int x = int(m.x);
        int y = int(m.y);
        if (y == 0) {
          if (x == 0) return 0.0 / 16.0;
          if (x == 1) return 8.0 / 16.0;
          if (x == 2) return 2.0 / 16.0;
          return 10.0 / 16.0;
        } else if (y == 1) {
          if (x == 0) return 12.0 / 16.0;
          if (x == 1) return 4.0 / 16.0;
          if (x == 2) return 14.0 / 16.0;
          return 6.0 / 16.0;
        } else if (y == 2) {
          if (x == 0) return 3.0 / 16.0;
          if (x == 1) return 11.0 / 16.0;
          if (x == 2) return 1.0 / 16.0;
          return 9.0 / 16.0;
        } else {
          if (x == 0) return 15.0 / 16.0;
          if (x == 1) return 7.0 / 16.0;
          if (x == 2) return 13.0 / 16.0;
          return 5.0 / 16.0;
        }
      }
    ` + shader.fragmentShader;

    const ditherCode = `
      if (uPostDitherActive < 0.5) {
        #include <dithering_fragment>
        float bayer = (getBayer4x4(gl_FragCoord.xy) - 0.5) * ${intensity.toFixed(2)};
        float dSteps = ${steps.toFixed(1)};
        gl_FragColor.rgb = floor(gl_FragColor.rgb * dSteps + bayer + 0.5) / dSteps;
      }
    `;

    if (shader.fragmentShader.includes('#include <dithering_fragment>')) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        ditherCode
      );
    } else if (shader.fragmentShader.includes('gl_FragColor = vec4( outgoingLight, diffuseColor.a );')) {
      shader.fragmentShader = shader.fragmentShader.replace(
        'gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
        `gl_FragColor = vec4( outgoingLight, diffuseColor.a );
        if (uPostDitherActive < 0.5) {
          float bayer = (getBayer4x4(gl_FragCoord.xy) - 0.5) * ${intensity.toFixed(2)};
          float dSteps = ${steps.toFixed(1)};
          gl_FragColor.rgb = floor(gl_FragColor.rgb * dSteps + bayer + 0.5) / dSteps;
        }`
      );
    }
  };
}

// The shared retro dither is disabled in perspective views (the post pass takes
// over) and its restrained luma shift leaves the water's specular sun glare a
// smooth gradient. Quantize only totalSpecular before it joins the diffuse
// color: dithering gl_FragColor instead turns the whole surface into a visible
// green mesh, day and night.
function addWaterDitherShader(material, steps = 7.0, intensity = 1.2, scale = 2.0, darkSteps = 24.0, darkIntensity = 0.4) {
  if (!material) return material;
  const prevCompile = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey?.bind(material);
  material.customProgramCacheKey = () => `${prevKey ? prevKey() : ''}:water-specular-dither-v5`;
  material.onBeforeCompile = shader => {
    if (prevCompile) prevCompile(shader);
    shader.vertexShader = `
      attribute float aWaterShoreMix;
      varying float vWaterShoreMix;
    ` + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n      vWaterShoreMix = aWaterShoreMix;'
    );
    shader.fragmentShader = `
      varying float vWaterShoreMix;
      float getWaterBayer4x4(vec2 p) {
        vec2 m = mod(floor(p), 4.0);
        int x = int(m.x), y = int(m.y);
        if (y == 0) { if (x == 0) return 0.0; if (x == 1) return 8.0; if (x == 2) return 2.0; return 10.0; }
        if (y == 1) { if (x == 0) return 12.0; if (x == 1) return 4.0; if (x == 2) return 14.0; return 6.0; }
        if (y == 2) { if (x == 0) return 3.0; if (x == 1) return 11.0; if (x == 2) return 1.0; return 9.0; }
        if (x == 0) return 15.0; if (x == 1) return 7.0; if (x == 2) return 13.0; return 5.0;
      }
    ` + shader.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\n      diffuseColor.a *= mix(0.58, 0.26, clamp(vWaterShoreMix, 0.0, 1.0));'
    );
    // Ramp with specular brightness: at night there is no glare to break up,
    // so leave the tiny ambient specular alone instead of adding noise to it.
    const specularDither = `float waterSpecLuma = dot(totalSpecular, vec3(0.2126, 0.7152, 0.0722));
      float waterGlare = smoothstep(0.02, 0.20, waterSpecLuma);
      float waterSteps = mix(${darkSteps.toFixed(1)}, ${steps.toFixed(1)}, waterGlare);
      float waterIntensity = mix(${darkIntensity.toFixed(2)}, ${intensity.toFixed(2)}, waterGlare);
      float waterBayer = (getWaterBayer4x4(gl_FragCoord.xy / ${scale.toFixed(1)}) / 16.0 - 0.5) * waterIntensity;
      totalSpecular = floor(totalSpecular * waterSteps + waterBayer + 0.5) / waterSteps;`;
    const outgoing = 'vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;';
    if (shader.fragmentShader.includes(outgoing)) {
      shader.fragmentShader = shader.fragmentShader.replace(outgoing, `${specularDither}\n      ${outgoing}`);
    }
  };
  return material;
}

export function applyWindFoliageShader(mat, deformScale = 0.20, rootHeight = 0.25) {
  if (!mat) return;
  mat.userData.foliageShader = null;
  const prevCompile = mat.onBeforeCompile;
  const hasBandScale = !!mat.userData.hasFoliageAnchorBand;
  const previousKey=mat.customProgramCacheKey?.()||'';
  mat.customProgramCacheKey=()=>`${previousKey}:foliage:${deformScale}:${rootHeight}`;
  mat.onBeforeCompile = (shader) => {
    if (prevCompile) prevCompile(shader);
    shader.uniforms.uSimTick = { value: 0.0 };
    mat.userData.foliageShader = shader;

    shader.vertexShader = `
      uniform float uSimTick;
    ` + shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `
      // Solid discrete shape morph / distortion on interval trigger
      #ifdef USE_INSTANCING
      vec4 worldInstPos = instanceMatrix * vec4(${hasBandScale ? 'transformed' : 'position'}, 1.0);
      #else
      vec4 worldInstPos = modelMatrix * vec4(${hasBandScale ? 'transformed' : 'position'}, 1.0);
      #endif
      float randSeed = fract(sin(dot(worldInstPos.xz, vec2(12.9898, 78.233))) * 43758.5453);
      
      // Variable interval of 15 to 25 simulation frames between shape changes
      float interval = 15.0 + floor(randSeed * 10.0);
      float localTick = uSimTick + randSeed * 100.0;
      
      // Determine which discrete epoch/state the tree is in
      float epoch = floor(localTick / interval);
      
      // Generate unique pseudo-random distortion parameters for each state
      float morphSeedA = fract(sin(dot(vec2(epoch, randSeed * 13.37), vec2(23.1406, 2.665))) * 43758.5453);
      float morphSeedB = fract(sin(dot(vec2(epoch, randSeed * 29.11), vec2(17.913, 9.441))) * 43758.5453);
      float morphSeedC = fract(sin(dot(vec2(epoch, randSeed * 47.19), vec2(31.415, 6.283))) * 43758.5453);
      
      // 3 distinct asymmetrical shape distortion profiles:
      // State 0: Lean and stretch East-West
      // State 1: Squash and bulge North-South
      // State 2: Puff / Expand top canopy
      int state = int(mod(epoch, 3.0));
      
      vec3 morphedPos = ${hasBandScale ? 'transformed' : 'position'};
      float heightFactor = max(0.0, morphedPos.y - ${rootHeight.toFixed(4)})${hasBandScale ? ' * foliageBandWindScale' : ''};
      
      if (state == 0) {
        // Skew & sideways stretch
        float dir = morphSeedA > 0.5 ? 1.0 : -1.0;
        morphedPos.x += dir * ${deformScale.toFixed(4)} * heightFactor;
        morphedPos.z += (morphSeedB - 0.5) * ${(deformScale * 0.8).toFixed(4)} * heightFactor;
        morphedPos.y += (morphSeedC - 0.5) * ${(deformScale * 0.4).toFixed(4)} * heightFactor;
      } else if (state == 1) {
        // Asymmetric squash & bulge
        morphedPos.x += (position.x > 0.0 ? 1.0 : -0.7) * ${(deformScale * 0.9).toFixed(4)} * heightFactor;
        morphedPos.z += (morphSeedA > 0.5 ? 1.0 : -1.0) * ${(deformScale * 0.9).toFixed(4)} * heightFactor;
        morphedPos.y -= ${(deformScale * 0.35).toFixed(4)} * heightFactor;
      } else {
        // Top canopy lift / puff
        morphedPos.y += ${(deformScale * 0.6).toFixed(4)} * heightFactor;
        morphedPos.x += (morphSeedB - 0.5) * ${(deformScale * 0.7).toFixed(4)} * heightFactor;
        morphedPos.z += (morphSeedC - 0.5) * ${(deformScale * 0.7).toFixed(4)} * heightFactor;
      }
      
      vec4 mvPosition = vec4( morphedPos, 1.0 );
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
      #endif
      mvPosition = modelViewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;
      `
    );
  };
}

function applyFoliageAnchorDistanceBand(mat, distanceBand = null, { isFlower = false } = {}) {
  if (!mat) return mat;
  const prevCompile = mat.onBeforeCompile;
  const previousKey = mat.customProgramCacheKey?.() || '';
  mat.defaultAttributeValues = { ...mat.defaultAttributeValues, foliageAnchor: [0, 0, 0, 0] };
  mat.userData.hasFoliageAnchorBand = true;
  mat.customProgramCacheKey = () => `${previousKey}:foliage-band:${isFlower ? 1 : 0}`;
  mat.onBeforeCompile = (shader) => {
    if (prevCompile) prevCompile(shader);
    bindFoliageDistanceUniforms(shader, distanceBand);
    shader.vertexShader = `
      attribute vec4 foliageAnchor;
      uniform float uFoliagePixelsPerTile;
      uniform float uFoliageZoom;
      uniform float uFoliagePerspective;
    ` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      if (abs(foliageAnchor.w) > 0.001) {
        #ifdef USE_INSTANCING
        vec3 fNormPivot = (modelMatrix * instanceMatrix * vec4(foliageAnchor.xyz, 1.0)).xyz;
        #else
        vec3 fNormPivot = (modelMatrix * vec4(foliageAnchor.xyz, 1.0)).xyz;
        #endif
        float fNormBand = ${foliageDistanceBandGLSL('fNormPivot', 8, 40)};
        if (fNormBand > 0.0) {
          objectNormal = normalize(mix(objectNormal, vec3(0.0, 1.0, 0.0), fNormBand * 0.65));
        }
      }
    `).replace('#include <begin_vertex>', `#include <begin_vertex>
      float foliageBandWindScale = 1.0;
      if (abs(foliageAnchor.w) > 0.001) {
        #ifdef USE_INSTANCING
        vec3 fWorldPivot = (modelMatrix * instanceMatrix * vec4(foliageAnchor.xyz, 1.0)).xyz;
        #else
        vec3 fWorldPivot = (modelMatrix * vec4(foliageAnchor.xyz, 1.0)).xyz;
        #endif
        float fBandT = ${foliageDistanceBandGLSL('fWorldPivot', 8, 40)};
        if (fBandT > 0.001) {
          float fFade = 1.0;
          float fScale = 1.0;
          if (foliageAnchor.w > 0.0) {
            float fKeep = mix(1.0, ${isFlower ? '0.24' : '0.20'}, fBandT);
            fFade = 1.0 - smoothstep(max(0.0, fKeep - 0.14), fKeep, foliageAnchor.w);
            fScale = mix(1.0, ${isFlower ? '4.2' : '3.5'}, fBandT) * fFade;
          } else {
            float fKeep = mix(1.0, 0.38, fBandT);
            fFade = 1.0 - smoothstep(max(0.0, fKeep - 0.14), fKeep, -foliageAnchor.w);
            fScale = mix(1.0, 1.85, fBandT) * fFade;
          }
          transformed = foliageAnchor.xyz + (transformed - foliageAnchor.xyz) * fScale;
          foliageBandWindScale = step(0.001, fFade) * mix(1.0, 0.45, fBandT);
        }
      }
    `);
  };
  return mat;
}

function applyPalmWindShader(mat, deformScale = 0.11) {
  if (!mat) return;
  mat.userData.foliageShader = null;
  const prevCompile = mat.onBeforeCompile;
  const previousKey=mat.customProgramCacheKey?.()||'';
  mat.customProgramCacheKey=()=>`${previousKey}:palm-foliage:${deformScale}`;
  mat.onBeforeCompile = (shader) => {
    if (prevCompile) prevCompile(shader);
    shader.uniforms.uSimTick = { value: 0.0 };
    mat.userData.foliageShader = shader;
    shader.vertexShader = `uniform float uSimTick;\n` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
      vec3 palmPos = position;
      float palmSeed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
      float frondReach = clamp(length(position.xz) / 2.1, 0.0, 1.0);
      float tipWeight = smoothstep(0.12, 0.82, frondReach);
      // Match the tree canopy cadence: hold each wind pose for a seeded
      // 15–24 simulation frames, then advance together on the next foliage tick.
      float interval = 15.0 + floor(palmSeed * 10.0);
      float windEpoch = floor((uSimTick + palmSeed * 100.0) / interval);
      float breeze = sin(windEpoch * 0.68 + palmSeed * 6.28318 + frondReach * 1.8);
      float crossBreeze = cos(windEpoch * 0.52 + palmSeed * 4.1 + frondReach * 1.3);
      palmPos.x += breeze * ${deformScale.toFixed(4)} * tipWeight;
      palmPos.z += crossBreeze * ${ (deformScale * 0.42).toFixed(4) } * tipWeight;
      palmPos.y -= abs(breeze) * ${ (deformScale * 0.12).toFixed(4) } * tipWeight;
      vec4 mvPosition = vec4(palmPos, 1.0);
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
      #endif
      mvPosition = modelViewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;
    `);
  };
}

// ---------------------------------------------------------------------------
// 3D Procedural Geometries (Saguaro Cactus, Natural Grass, Houses)
// ---------------------------------------------------------------------------

function mergeBufferGeometries(geometries) {
  const nonIndexed = geometries.map(g => (g && g.geo ? g.geo : g)).map(g => (g.index ? g.toNonIndexed() : g));

  let totalPos = 0;
  let totalUv = 0;
  for (const g of nonIndexed) {
    if (g.attributes && g.attributes.position) {
      totalPos += g.attributes.position.array.length;
    }
    if (g.attributes && g.attributes.uv) {
      totalUv += g.attributes.uv.array.length;
    }
  }

  const posArr = new Float32Array(totalPos);
  const uvArr = new Float32Array(totalUv || (totalPos * 2 / 3));
  let posOffset = 0;
  let uvOffset = 0;

  for (const g of nonIndexed) {
    if (g.attributes && g.attributes.position) {
      const p = g.attributes.position.array;
      posArr.set(p, posOffset);
      posOffset += p.length;

      if (g.attributes.uv) {
        const u = g.attributes.uv.array;
        uvArr.set(u, uvOffset);
        uvOffset += u.length;
      } else {
        const vertCount = p.length / 3;
        for (let v = 0; v < vertCount; v++) {
          uvArr[uvOffset++] = (v % 2);
          uvArr[uvOffset++] = Math.floor(v / 2) % 2;
        }
      }
    }
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.Float32BufferAttribute(posArr, 3));
  merged.setAttribute("uv", new THREE.Float32BufferAttribute(uvArr, 2));
  merged.computeVertexNormals();
  return merged;
}

function remapBotanicalAtlasUV(geometry, band = 'leaf') {
  const uv=geometry?.getAttribute?.('uv');
  if(!uv)return geometry;
  const start=band==='wood'?.022:.355,span=.285;
  for(let i=0;i<uv.count;i++)uv.array[i*2]=start+uv.array[i*2]*span;
  uv.needsUpdate=true;
  return geometry;
}

function createSaguaroCactusGeometry() {
  const geos = [];

  const trunk = new THREE.CylinderGeometry(0.18, 0.24, 2.05, 8);
  trunk.translate(0, 0.775, 0);
  geos.push(trunk);

  const armLH = new THREE.CylinderGeometry(0.11, 0.11, 0.38, 6);
  armLH.rotateZ(Math.PI / 2);
  armLH.translate(-0.26, 0.85, 0);
  geos.push(armLH);

  const armLV = new THREE.CylinderGeometry(0.11, 0.12, 0.60, 6);
  armLV.translate(-0.42, 1.12, 0);
  geos.push(armLV);

  const armRH = new THREE.CylinderGeometry(0.11, 0.11, 0.38, 6);
  armRH.rotateZ(Math.PI / 2);
  armRH.translate(0.26, 1.05, 0);
  geos.push(armRH);

  const armRV = new THREE.CylinderGeometry(0.11, 0.12, 0.70, 6);
  armRV.translate(0.42, 1.38, 0);
  geos.push(armRV);

  const merged = mergeBufferGeometries(geos);
  // Rotate +45 degrees so arms spread horizontally across isometric view
  merged.rotateY(Math.PI / 4);
  return merged;
}

function createPalmFrondsGeometry() {
  const positions = [], uvs = [], indices = [];
  const fronds = 9, segments = 16;
  const leafUv=(across,along)=>[.3551+Math.max(0,Math.min(1,across))*.2848,Math.max(0,Math.min(1,along))];
  for (let frond = 0; frond < fronds; frond++) {
    const angle = frond * Math.PI * 2 / fronds;
    const dx = Math.cos(angle), dz = Math.sin(angle), sideX = -dz, sideZ = dx;
    const centerline = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      centerline.push([0.48 + dx * (0.12 + t * 2.02), 4.14 + Math.sin(t * Math.PI) * 0.22 - t * 1.42, dz * (0.12 + t * 2.02)]);
    }
    // The central rib gives each leaf a strong, tapered silhouette.
    let ribStart = positions.length / 3;
    for (let i = 0; i <= segments; i++) {
      const [x, y, z] = centerline[i], t = i / segments;
      const halfWidth = 0.012 * (1 - t * 0.55);
      positions.push(x + sideX * halfWidth, y + 0.012, z + sideZ * halfWidth);
      positions.push(x - sideX * halfWidth, y + 0.012, z - sideZ * halfWidth);
      uvs.push(...leafUv(.47,t),...leafUv(.53,t));
    }
    for (let i = 0; i < segments; i++) {
      const a = ribStart + i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    // Narrow paired leaflets branch from both sides of the rib like a feather.
    for (let i = 2; i < 15; i++) {
      const t = i / segments, [x, y, z] = centerline[i];
      const length = Math.sin(Math.PI * t) * 0.54 + 0.08;
      for (const sign of [-1, 1]) {
        const start = positions.length / 3;
        const baseX = x + sideX * sign * 0.018, baseZ = z + sideZ * sign * 0.018;
        const backX = baseX - dx * 0.12, backZ = baseZ - dz * 0.12;
        const tipX = baseX + sideX * sign * length - dx * 0.12;
        const tipZ = baseZ + sideZ * sign * length - dz * 0.12;
        const tipY = y - 0.16 - length * 0.12;
        positions.push(backX, y + 0.008, backZ, tipX, tipY, tipZ, baseX, y, baseZ);
        const edge=sign>0?.86:.14;
        uvs.push(...leafUv(.5,.04),...leafUv(edge,.96),...leafUv(.5,.18));
        indices.push(start, start + 1, start + 2);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createBananaLeavesGeometry(){
  const positions=[],uvs=[],indices=[],leaves=9,segments=12;
  const leafUv=(across,along)=>[.3551+across*.2848,along];
  for(let leaf=0;leaf<leaves;leaf++){
    const angle=leaf*Math.PI*2/leaves+(leaf%2)*.12,dx=Math.cos(angle),dz=Math.sin(angle),sx=-dz,sz=dx,start=positions.length/3,length=1.12+(leaf%3)*.16;
    for(let row=0;row<=segments;row++){
      const t=row/segments,radius=.08+t*length,y=1.46+Math.sin(t*Math.PI*.86)*.76-t*.55,halfWidth=.015+Math.sin(Math.PI*t)*(.16+(leaf%3)*.012);
      const x=dx*radius,z=dz*radius;
      positions.push(x-sx*halfWidth,y-.025,z-sz*halfWidth,x,y+.035,z,x+sx*halfWidth,y-.025,z+sz*halfWidth);
      uvs.push(...leafUv(0,t),...leafUv(.5,t),...leafUv(1,t));
    }
    for(let row=0;row<segments;row++){
      const a=start+row*3,b=a+3;indices.push(a,a+1,b,a+1,b+1,b,a+1,a+2,b+1,a+2,b+2,b+1);
    }
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}

function createBananaBunchGeometry(){
  const pieces=[];
  for(let fruit=0;fruit<8;fruit++){
    const angle=fruit*Math.PI*2/8,reach=.15+(fruit%2)*.045,x=Math.cos(angle),z=Math.sin(angle),curve=new THREE.CatmullRomCurve3([
      new THREE.Vector3(x*.035,1.48,z*.035),new THREE.Vector3(x*reach*.55,1.37,z*reach*.55),new THREE.Vector3(x*reach,1.12,z*reach),new THREE.Vector3(x*reach*.82,1.02,z*reach*.82)
    ]);
    pieces.push(new THREE.TubeGeometry(curve,6,.045,5,false));
  }
  return mergeBufferGeometries(pieces);
}

function createPapayaLeavesGeometry(){
  const leaves=[];
  for(let frond=0;frond<7;frond++){
    const angle=frond*Math.PI*2/7,shape=new THREE.Shape(),cx=.62,cy=-.10;
    for(let point=0;point<=32;point++){
      const theta=point/32*Math.PI*2,lobe=.29*(1+.24*Math.cos(5*theta)),x=cx+Math.cos(theta)*lobe,y=cy+Math.sin(theta)*.34*(1+.12*Math.cos(5*theta));
      if(point===0)shape.moveTo(x,y);else shape.lineTo(x,y);
    }
    shape.closePath();
    const blade=new THREE.ShapeGeometry(shape,1);blade.rotateY(angle);leaves.push(blade);
    const petiole=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(.2,-.025,0),new THREE.Vector3(.46,-.08,0)]);
    const stem=new THREE.TubeGeometry(petiole,4,.018,4,false);stem.rotateY(angle);leaves.push(stem);
  }
  const geometry=mergeBufferGeometries(leaves);geometry.translate(0,2.04,0);return geometry;
}

function createPapayaFruitGeometry(){
  const fruits=[];
  for(let fruit=0;fruit<5;fruit++){
    const angle=fruit*2.399963,fruitGeo=new THREE.SphereGeometry(.16,7,5);fruitGeo.scale(.78,1.32,.78);fruitGeo.translate(Math.cos(angle)*.13,1.28+(fruit%3)*.25,Math.sin(angle)*.13);fruits.push(fruitGeo);
  }
  return mergeBufferGeometries(fruits);
}

function attachMergedPartAnchors(geometries, anchorForPiece) {
  const nonIndexed = geometries.map(g => (g && g.geo ? g.geo : g)).map(g => (g.index ? g.toNonIndexed() : g));
  const merged = mergeBufferGeometries(nonIndexed);
  const anchors = new Float32Array(merged.getAttribute('position').count * 4);
  let offset = 0;
  for (let idx = 0; idx < nonIndexed.length; idx++) {
    const count = nonIndexed[idx].getAttribute('position')?.count || 0;
    const anchor = anchorForPiece(idx);
    for (let v = 0; v < count; v++) anchors.set(anchor, (offset + v) * 4);
    offset += count;
  }
  merged.setAttribute('foliageAnchor', new THREE.Float32BufferAttribute(anchors, 4));
  return merged;
}

function createTropicalFoliageGeometry(){
  const leaves=[];
  for(let i=0;i<9;i++){
    const angle=i*Math.PI*2/9,leaf=new THREE.SphereGeometry(.5,6,4);
    leaf.scale(.19,.62,.075);leaf.rotateZ(-.24);leaf.rotateY(angle);leaf.translate(Math.cos(angle)*.2,.43+(i%3)*.035,Math.sin(angle)*.2);leaves.push(leaf);
  }
  const crown=new THREE.DodecahedronGeometry(.22,0);crown.scale(1,.48,1);crown.translate(0,.29,0);leaves.push(crown);
  return attachMergedPartAnchors(leaves,i=>i<9?[Math.cos(i*Math.PI*2/9)*.2,.43+(i%3)*.035,Math.sin(i*Math.PI*2/9)*.2,-(0.08+((i*0.6180339)%1)*0.86)]:[0,0,0,0]);
}

function createTropicalFlowerStemsGeometry(){
  const pieces=[];
  for(let i=0;i<4;i++){
    const angle=i*Math.PI*.5,dx=Math.cos(angle),dz=Math.sin(angle),curve=new THREE.CatmullRomCurve3([
      new THREE.Vector3(0,.04,0),new THREE.Vector3(dx*.16,.48,dz*.16),new THREE.Vector3(dx*.2,1.15,dz*.2),new THREE.Vector3(dx*.28,1.72+(i%2)*.13,dz*.28)
    ]);
    pieces.push(new THREE.TubeGeometry(curve,7,.035,5,false));
    for(const side of [-1,1]){
      const leaf=new THREE.SphereGeometry(.5,7,4);leaf.scale(.19,.48,.045);leaf.rotateZ(side*.92);leaf.rotateY(angle);leaf.translate(dx*.18,.48+(i%2)*.08,dz*.18);pieces.push(leaf);
    }
  }
  return mergeBufferGeometries(pieces);
}

function createTropicalFlowerHeadsGeometry(){
  const blooms=[];
  for(let i=0;i<4;i++){
    const angle=i*Math.PI*.5,dx=Math.cos(angle),dz=Math.sin(angle);
    // Each stalk carries a short, staggered spray of pointed bracts instead
    // of a ball of tiny flowers. The silhouette reads as heliconia/ginger.
    for(let bract=0;bract<3;bract++){
      const shape=new THREE.Shape();
      shape.moveTo(0,0);shape.quadraticCurveTo(.1,.16,.07,.42);shape.lineTo(.015,.33);shape.lineTo(-.045,.44);shape.quadraticCurveTo(-.16,.21,0,0);
      const leaf=new THREE.ShapeGeometry(shape,1),side=(bract%2?1:-1),offset=bract*.13;
      leaf.rotateZ(side*.18);leaf.rotateY(angle+side*.22);leaf.translate(dx*(.24+offset*.38),1.08+offset,dz*(.24+offset*.38));blooms.push(leaf);
    }
  }
  return attachMergedPartAnchors(blooms,idx=>{
    const i=Math.floor(idx/3),angle=i*Math.PI*.5;
    return [Math.cos(angle)*.28,1.21,Math.sin(angle)*.28,0.08+((i*0.6180339)%1)*0.88];
  });
}

// Victoria amazonica: giant floating pad with the classic V-notch cut and an
// upturned rim hugging the outer edge (the notch opens towards +x)
function createWaterLilyPadGeometry(){
  const pieces=[];
  const shape=new THREE.Shape(),R=.46,notch=.42;
  shape.moveTo(0,0);shape.absarc(0,0,R,notch,Math.PI*2-notch,false);shape.lineTo(0,0);
  const pad=new THREE.ExtrudeGeometry(shape,{depth:.035,bevelEnabled:false,curveSegments:12});
  pad.rotateX(-Math.PI/2);pad.translate(0,.055,0);pieces.push(pad);
  const arc=Math.PI*2-notch*2;
  for(let i=0;i<18;i++){
    const a=notch+arc*(i/17),seg=new THREE.BoxGeometry(.09,.07,.035);
    seg.rotateZ(-.14);seg.rotateY(-a);seg.translate(Math.cos(a)*R,.075,Math.sin(a)*R);pieces.push(seg);
  }
  return mergeBufferGeometries(pieces);
}

// Layered rose-pink bloom: 6 broad outer petals, 5 upright inner petals and a
// central bud, sitting on top of the pad
function createWaterLilyFlowerGeometry(){
  const pieces=[];
  const petal=(azimuth,ringRadius,baseY,len,rad,tilt)=>{
    const p=new THREE.ConeGeometry(rad,len,4);
    p.translate(0,len/2,0);p.rotateZ(-tilt);p.translate(ringRadius,baseY,0);p.rotateY(-azimuth);pieces.push(p);
  };
  for(let i=0;i<6;i++)petal(i*Math.PI*2/6,.055,.075,.17,.055,.95);
  for(let i=0;i<5;i++)petal(i*Math.PI*2/5+.35,.035,.10,.15,.048,.55);
  const bud=new THREE.ConeGeometry(.05,.12,5);bud.translate(0,.16,0);pieces.push(bud);
  const flower=attachMergedPartAnchors(pieces,()=>[0,.14,0,-0.15]);flower.translate(0,.02,0);
  return flower;
}

function createFanPalmFrondsGeometry(){
  const fronds=[];
  const leafUv=(across,along)=>[.3551+Math.max(0,Math.min(1,across))*.2848,Math.max(0,Math.min(1,along))];
  for(const angle of [-.62,0,.62]){
    const shape=new THREE.Shape();
    shape.moveTo(0,3.05);shape.quadraticCurveTo(-.16,3.42,-.47,3.64);shape.lineTo(-.66,4.02);shape.lineTo(-.43,3.94);shape.lineTo(-.48,4.33);shape.lineTo(-.25,4.18);shape.lineTo(0,4.56);shape.lineTo(.22,4.18);shape.lineTo(.48,4.32);shape.lineTo(.43,3.94);shape.lineTo(.66,4.01);shape.lineTo(.45,3.63);shape.quadraticCurveTo(.15,3.4,0,3.05);
    const leaf=new THREE.ShapeGeometry(shape,1),leafPositions=leaf.getAttribute('position'),leafUvs=new Float32Array(leafPositions.count*2);
    for(let vertex=0;vertex<leafPositions.count;vertex++){
      const across=(leafPositions.getX(vertex)+.66)/1.32,along=(leafPositions.getY(vertex)-3.05)/1.51;
      leafUvs.set(leafUv(across,along),vertex*2);
    }
    leaf.setAttribute('uv',new THREE.Float32BufferAttribute(leafUvs,2));leaf.rotateY(angle);fronds.push(leaf);
    const vein=new THREE.CatmullRomCurve3([new THREE.Vector3(0,3.06,0),new THREE.Vector3(0,3.7,0),new THREE.Vector3(0,4.55,0)]);const rib=new THREE.TubeGeometry(vein,7,.026,4,false),ribUvs=rib.getAttribute('uv');
    if(ribUvs){const mapped=new Float32Array(ribUvs.count*2);for(let vertex=0;vertex<ribUvs.count;vertex++)mapped.set(leafUv(.47+ribUvs.getX(vertex)*.06,ribUvs.getY(vertex)),vertex*2);rib.setAttribute('uv',new THREE.Float32BufferAttribute(mapped,2));}
    rib.rotateY(angle);fronds.push(rib);
  }
  const geometry=mergeBufferGeometries(fronds);geometry.translate(.48,0,0);return geometry;
}

function createMonsteraLeavesGeometry(){
  const pieces=[];
  for(let i=0;i<6;i++){
    const angle=i*Math.PI/3,shape=new THREE.Shape();
    shape.moveTo(0,0);shape.quadraticCurveTo(-.12,.32,-.36,.48);
    shape.lineTo(-.22,.49);shape.lineTo(-.43,.68);shape.lineTo(-.2,.66);
    shape.lineTo(-.31,.91);shape.lineTo(-.08,.83);shape.lineTo(0,1.18);
    shape.lineTo(.09,.84);shape.lineTo(.32,.93);shape.lineTo(.22,.66);
    shape.lineTo(.43,.69);shape.lineTo(.23,.48);shape.quadraticCurveTo(.1,.3,0,0);
    const leaf=new THREE.ShapeGeometry(shape,1);leaf.rotateY(angle);leaf.translate(Math.cos(angle)*.12,.48,Math.sin(angle)*.12);pieces.push(leaf);
    const vein=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.49,0),new THREE.Vector3(Math.cos(angle)*.16,.85,Math.sin(angle)*.16),new THREE.Vector3(Math.cos(angle)*.12,1.62,Math.sin(angle)*.12)]);
    pieces.push(new THREE.TubeGeometry(vein,6,.025,4,false));
  }
  return mergeBufferGeometries(pieces);
}

function createTropicalCanopyGeometry() {
  const lobes = [];
  const addLobe = (x, y, z, radius, sx, sy, sz, detail = 8) => {
    const lobe = new THREE.SphereGeometry(radius, detail, 6);
    lobe.scale(sx, sy, sz);
    lobe.translate(x, y, z);
    lobes.push(lobe);
  };
  addLobe(0, 1.93, 0, 0.75, 1.22, 0.64, 1.08, 10);
  addLobe(-0.54, 1.80, 0.08, 0.52, 1.04, 0.70, 1.0);
  addLobe(0.52, 1.82, -0.10, 0.54, 1.02, 0.72, 1.02);
  addLobe(0.04, 1.82, 0.53, 0.50, 1.00, 0.70, 1.0);
  addLobe(-0.06, 1.82, -0.52, 0.51, 1.00, 0.70, 1.0);
  addLobe(0.02, 2.22, 0.02, 0.48, 1.02, 0.74, 1.0);
  return mergeBufferGeometries(lobes);
}

function createTropicalTreeBloomGeometry(){
  const flowers=[];
  for(let i=0;i<14;i++){
    const angle=i*2.399963,ring=.24+(i%4)*.13,x=Math.cos(angle)*ring,z=Math.sin(angle)*ring,y=1.76+(i%3)*.19;
    const flower=new THREE.DodecahedronGeometry(.105,0);flower.scale(1,.72,1);flower.translate(x,y,z);flowers.push(flower);
  }
  return mergeBufferGeometries(flowers);
}

function createTropicalTrunkGeometry() {
  const pieces = [];
  const trunk = new THREE.CylinderGeometry(0.16, 0.25, 1.8, 7);
  trunk.translate(0, 0.7, 0);
  pieces.push(trunk);
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2 + Math.PI / 4;
    const branch = new THREE.CylinderGeometry(0.045, 0.11, 0.88, 5);
    branch.rotateZ(-0.62);
    branch.rotateY(angle);
    branch.translate(Math.cos(angle) * 0.16, 1.08, Math.sin(angle) * 0.16);
    pieces.push(branch);
  }
  return mergeBufferGeometries(pieces);
}

function getTreeVisualScale(entity) {
  const savedScale = entity.properties?.cityPlant?.visualScale;
  if (Number.isFinite(savedScale)) return savedScale;
  const species = entity.properties?.species || '';
  const seed = Math.abs(Math.sin(entity.x * 12.9898 + entity.y * 78.233 + species.length * 0.31) * 43758.5453) % 1;
  return 0.76 + seed * 0.52;
}

function createCherryBlossomTrunkGeometry() {
  const geos = [];
  const trunk = new THREE.CylinderGeometry(0.15, 0.25, 1.4, 6);
  trunk.translate(0, 0.50, 0);
  geos.push(trunk);

  const branchL = new THREE.CylinderGeometry(0.09, 0.12, 0.65, 5);
  branchL.rotateZ(Math.PI / 4.5);
  branchL.translate(-0.25, 1.15, 0);
  geos.push(branchL);

  const branchR = new THREE.CylinderGeometry(0.09, 0.12, 0.60, 5);
  branchR.rotateZ(-Math.PI / 4.5);
  branchR.translate(0.25, 1.10, 0);
  geos.push(branchR);

  return mergeBufferGeometries(geos);
}

function createCherryBlossomLeavesGeometry() {
  const geos = [];
  const c1 = new THREE.DodecahedronGeometry(0.70);
  c1.scale(1.2, 0.8, 1.2);
  c1.translate(0, 1.70, 0);
  geos.push(c1);

  const c2 = new THREE.DodecahedronGeometry(0.55);
  c2.scale(1.1, 0.75, 1.1);
  c2.translate(-0.45, 1.45, 0.1);
  geos.push(c2);

  const c3 = new THREE.DodecahedronGeometry(0.55);
  c3.scale(1.1, 0.75, 1.1);
  c3.translate(0.45, 1.40, -0.1);
  geos.push(c3);

  return mergeBufferGeometries(geos);
}

function createBirchTrunkGeometry() {
  const trunk = new THREE.CylinderGeometry(0.11, 0.17, 1.6, 6);
  trunk.translate(0, 0.60, 0);
  return trunk;
}

function createBirchLeavesGeometry() {
  const leaves = new THREE.DodecahedronGeometry(0.70);
  leaves.scale(0.85, 1.45, 0.85);
  leaves.translate(0, 1.70, 0);
  return leaves;
}

function createMapleTrunkGeometry() {
  const geos = [];
  const trunk = new THREE.CylinderGeometry(0.18, 0.28, 1.5, 6);
  trunk.translate(0, 0.55, 0);
  geos.push(trunk);

  const root1 = new THREE.CylinderGeometry(0.08, 0.14, 0.45, 4);
  root1.rotateZ(Math.PI / 4);
  root1.translate(-0.20, 0.15, 0);
  geos.push(root1);

  const root2 = new THREE.CylinderGeometry(0.08, 0.14, 0.45, 4);
  root2.rotateZ(-Math.PI / 4);
  root2.translate(0.20, 0.15, 0);
  geos.push(root2);

  return mergeBufferGeometries(geos);
}

function createMapleLeavesGeometry() {
  const geos = [];
  const topLobe = new THREE.DodecahedronGeometry(0.80);
  topLobe.scale(1.3, 0.9, 1.3);
  topLobe.translate(0, 1.75, 0);
  geos.push(topLobe);

  const leftLobe = new THREE.DodecahedronGeometry(0.60);
  leftLobe.translate(-0.45, 1.40, 0.2);
  geos.push(leftLobe);

  const rightLobe = new THREE.DodecahedronGeometry(0.60);
  rightLobe.translate(0.45, 1.40, -0.2);
  geos.push(rightLobe);

  return mergeBufferGeometries(geos);
}

function createBerryBushLeavesGeometry() {
  const geos = [];
  const d1 = new THREE.DodecahedronGeometry(0.38);
  d1.scale(1.2, 0.9, 1.2);
  d1.translate(0, 0.30, 0);
  geos.push(d1);

  const d2 = new THREE.DodecahedronGeometry(0.28);
  d2.translate(-0.22, 0.24, 0.12);
  geos.push(d2);

  const d3 = new THREE.DodecahedronGeometry(0.28);
  d3.translate(0.22, 0.24, -0.12);
  geos.push(d3);

  return mergeBufferGeometries(geos);
}

function createBerryBushOrnamentsGeometry() {
  const geos = [];
  const berryPositions = [
    [-0.20, 0.42, 0.15],
    [0.18, 0.45, -0.12],
    [-0.05, 0.50, 0.22],
    [0.10, 0.52, 0.18],
    [-0.25, 0.32, -0.15],
    [0.26, 0.35, 0.10]
  ];
  for (const [bx, by, bz] of berryPositions) {
    const s = new THREE.SphereGeometry(0.06, 4, 4);
    s.translate(bx, by, bz);
    geos.push(s);
  }
  return mergeBufferGeometries(geos);
}

function createRoseBushLeavesGeometry() {
  return floweringShrubLeavesGeometry(THREE);
}

function createRoseBushFlowersGeometry() {
  return floweringShrubFlowersGeometry(THREE);
}

function createPitchedRoofGeometry(width = 1.68, depth = 1.68, height = 0.78) {
  const hw = width / 2;
  const hd = depth / 2;
  const positions = [
    // Front face
    -hw, 0, hd,   hw, 0, hd,   hw, height, 0,
    -hw, 0, hd,   hw, height, 0,  -hw, height, 0,
    // Back face
    -hw, 0, -hd,  -hw, height, 0,  hw, height, 0,
    -hw, 0, -hd,  hw, height, 0,   hw, 0, -hd,
    // Left gable
    -hw, 0, -hd,  -hw, 0, hd,  -hw, height, 0,
    // Right gable
     hw, 0,  hd,   hw, 0, -hd,   hw, height, 0
  ];
  const uvs = [
    0, 0,  1, 0,  1, 1,
    0, 0,  1, 1,  0, 1,

    0, 0,  0, 1,  1, 1,
    0, 0,  1, 1,  1, 0,

    0, 0,  1, 0,  0.5, 1,
    0, 0,  1, 0,  0.5, 1
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

// Stage 0: Empty Clan Plot Pegs & Layout String (0 materials)
function createHousePegsGeometry() {
  const parts = [];
  const pegH = 0.35;
  const pegGeo = new THREE.CylinderGeometry(0.04, 0.05, pegH, 5);
  const px = 0.68;
  const pz = 0.68;

  const p1 = pegGeo.clone(); p1.translate(-px, pegH / 2, -pz); parts.push(p1);
  const p2 = pegGeo.clone(); p2.translate( px, pegH / 2, -pz); parts.push(p2);
  const p3 = pegGeo.clone(); p3.translate(-px, pegH / 2,  pz); parts.push(p3);
  const p4 = pegGeo.clone(); p4.translate( px, pegH / 2,  pz); parts.push(p4);

  const strX = new THREE.BoxGeometry(px * 2, 0.02, 0.02);
  const sx1 = strX.clone(); sx1.translate(0, pegH * 0.75, -pz); parts.push(sx1);
  const sx2 = strX.clone(); sx2.translate(0, pegH * 0.75,  pz); parts.push(sx2);

  const strZ = new THREE.BoxGeometry(0.02, 0.02, pz * 2);
  const sz1 = strZ.clone(); sz1.translate(-px, pegH * 0.75, 0); parts.push(sz1);
  const sz2 = strZ.clone(); sz2.translate( px, pegH * 0.75, 0); parts.push(sz2);

  return mergeBufferGeometries(parts);
}

// Stage 1: Foundation Slab + 4 Timber Corner Posts (1 to 15 materials)
function createHouseStage1Geometry() {
  const parts = [];
  const slab = new THREE.BoxGeometry(1.48, 0.25, 1.48);
  slab.translate(0, 0.125, 0);
  parts.push(slab);

  const postH = 2.20;
  const postGeo = new THREE.BoxGeometry(0.14, postH, 0.14);
  const px = 0.64;
  const pz = 0.64;

  const p1 = postGeo.clone(); p1.translate(-px, 0.25 + postH / 2, -pz); parts.push(p1);
  const p2 = postGeo.clone(); p2.translate( px, 0.25 + postH / 2, -pz); parts.push(p2);
  const p3 = postGeo.clone(); p3.translate(-px, 0.25 + postH / 2,  pz); parts.push(p3);
  const p4 = postGeo.clone(); p4.translate( px, 0.25 + postH / 2,  pz); parts.push(p4);

  return mergeBufferGeometries(parts);
}

// Stage 2: Foundation Slab + Posts + Top Cross Beams + Half Stone Masonry Walls (16 to 34 materials)
function createHouseStage2Geometry() {
  const parts = [];
  const slab = new THREE.BoxGeometry(1.48, 0.25, 1.48);
  slab.translate(0, 0.125, 0);
  parts.push(slab);

  const wallBase = new THREE.BoxGeometry(1.42, 1.10, 1.42);
  wallBase.translate(0, 0.25 + 0.55, 0);
  parts.push(wallBase);

  const postH = 2.20;
  const postGeo = new THREE.BoxGeometry(0.14, postH, 0.14);
  const px = 0.64;
  const pz = 0.64;

  const p1 = postGeo.clone(); p1.translate(-px, 0.25 + postH / 2, -pz); parts.push(p1);
  const p2 = postGeo.clone(); p2.translate( px, 0.25 + postH / 2, -pz); parts.push(p2);
  const p3 = postGeo.clone(); p3.translate(-px, 0.25 + postH / 2,  pz); parts.push(p3);
  const p4 = postGeo.clone(); p4.translate( px, 0.25 + postH / 2,  pz); parts.push(p4);

  const beamX = new THREE.BoxGeometry(1.40, 0.16, 0.16);
  const bx1 = beamX.clone(); bx1.translate(0, 0.25 + postH, -pz); parts.push(bx1);
  const bx2 = beamX.clone(); bx2.translate(0, 0.25 + postH,  pz); parts.push(bx2);

  const beamZ = new THREE.BoxGeometry(0.16, 0.16, 1.40);
  const bz1 = beamZ.clone(); bz1.translate(-px, 0.25 + postH, 0); parts.push(bz1);
  const bz2 = beamZ.clone(); bz2.translate( px, 0.25 + postH, 0); parts.push(bz2);

  return mergeBufferGeometries(parts);
}

// Stage 3: Full Stone Walls + Roof Timber Ridge & Rafter Framing Skeleton (35 to 49 materials)
function createHouseStage3Geometry() {
  const parts = [];
  const walls = new THREE.BoxGeometry(1.48, 2.40, 1.48);
  walls.translate(0, 1.20, 0);
  parts.push(walls);

  const postH = 2.40;
  const pz = 0.64;

  const ridge = new THREE.BoxGeometry(0.14, 0.14, 1.50);
  ridge.translate(0, postH + 1.10, 0);
  parts.push(ridge);

  const strutGeo = new THREE.BoxGeometry(0.10, 1.60, 0.10);
  const s1 = strutGeo.clone(); s1.rotateZ(0.68); s1.translate(-0.45, postH + 0.55, -pz); parts.push(s1);
  const s2 = strutGeo.clone(); s2.rotateZ(-0.68); s2.translate(0.45, postH + 0.55, -pz); parts.push(s2);
  const s3 = strutGeo.clone(); s3.rotateZ(0.68); s3.translate(-0.45, postH + 0.55,  pz); parts.push(s3);
  const s4 = strutGeo.clone(); s4.rotateZ(-0.68); s4.translate(0.45, postH + 0.55,  pz); parts.push(s4);

  return mergeBufferGeometries(parts);
}

// -----------------------------------------------------------------------------
// House Variational Geometries (Stone Castle Keep & Rustic Forest Wood Cabin)
// -----------------------------------------------------------------------------

// Stone Castle Keep House Walls (Square fortress tower with 4 corner bastion turrets & belt courses)
function createStoneCastleWallGeometry() {
  const parts = [];
  // Base fortified keep body
  const body = new THREE.BoxGeometry(1.58, 4.20, 1.58);
  body.translate(0, 2.10, 0);
  parts.push(body);

  // Intermediate stone string course / belt cornice (prevents vertical stretching look)
  const belt = new THREE.BoxGeometry(1.64, 0.18, 1.64);
  belt.translate(0, 2.10, 0);
  parts.push(belt);

  // 4 Corner Bastion Turrets
  const turretGeo = new THREE.BoxGeometry(0.42, 4.90, 0.42);
  const t1 = turretGeo.clone(); t1.translate(-0.72, 2.45, -0.72); parts.push(t1);
  const t2 = turretGeo.clone(); t2.translate( 0.72, 2.45, -0.72); parts.push(t2);
  const t3 = turretGeo.clone(); t3.translate(-0.72, 2.45,  0.72); parts.push(t3);
  const t4 = turretGeo.clone(); t4.translate( 0.72, 2.45,  0.72); parts.push(t4);

  return mergeBufferGeometries(parts);
}

// Stone Castle Keep Battlements & Roof Geometry (Parapets & Merlons)
function createStoneCastleRoofGeometry() {
  const parts = [];
  // Flat stone walkway slab
  const slab = new THREE.BoxGeometry(1.68, 0.25, 1.68);
  slab.translate(0, 4.20 + 0.125, 0);
  parts.push(slab);

  // Perimeter Crenellated Merlons
  const merlonX = new THREE.BoxGeometry(0.34, 0.55, 0.16);
  for (const x of [-0.48, 0, 0.48]) {
    const mf = merlonX.clone(); mf.translate(x, 4.45 + 0.275, 0.76); parts.push(mf);
    const mb = merlonX.clone(); mb.translate(x, 4.45 + 0.275, -0.76); parts.push(mb);
  }
  const merlonZ = new THREE.BoxGeometry(0.16, 0.55, 0.34);
  for (const z of [-0.32, 0.32]) {
    const ml = merlonZ.clone(); ml.translate(-0.76, 4.45 + 0.275, z); parts.push(ml);
    const mr = merlonZ.clone(); mr.translate( 0.76, 4.45 + 0.275, z); parts.push(mr);
  }

  // Central Flagpole Mast
  const mast = new THREE.CylinderGeometry(0.05, 0.05, 1.60, 5);
  mast.translate(0, 4.45 + 0.80, 0);
  parts.push(mast);

  return mergeBufferGeometries(parts);
}

// -----------------------------------------------------------------------------
// 10 Unique Residential Architectural Styles (Geometries)
// -----------------------------------------------------------------------------

// -----------------------------------------------------------------------------
// 10 Unique Residential Architectural Styles (Separate Wall & Roof Geometries)
// -----------------------------------------------------------------------------

// -----------------------------------------------------------------------------
// -----------------------------------------------------------------------------
// 10 Unique Multi-Story Residential Architectural Styles (True-Scale Geometries)
// -----------------------------------------------------------------------------

function createCleanPitchedRoof(w, d, h) {
  return createPitchedRoofGeometry(w, d, h);
}

// 0. Timber Cabin (2-Story, 2x1 Footprint: X [0.05..1.95], Z [0.05..0.95])
function createWoodCabinWallGeo() {
  const parts = [];
  const plinth = new THREE.BoxGeometry(1.90, 0.25, 0.90); plinth.translate(0, 0.125, 0); parts.push(plinth);
  const f1 = new THREE.BoxGeometry(1.85, 1.85, 0.85); f1.translate(0, 1.175, 0); parts.push(f1);
  const jetty = new THREE.BoxGeometry(1.92, 0.12, 0.92); jetty.translate(0, 2.16, 0); parts.push(jetty);
  const f2 = new THREE.BoxGeometry(1.88, 1.75, 0.88); f2.translate(0, 3.095, 0); parts.push(f2);
  const chimney = new THREE.BoxGeometry(0.40, 5.80, 0.40); chimney.translate(0.75, 2.90, -0.25); parts.push(chimney);
  return mergeBufferGeometries(parts);
}
function createWoodCabinRoofGeo() {
  const roof = createCleanPitchedRoof(1.94, 0.94, 1.45);
  roof.translate(0, 3.90, 0);
  return roof;
}

// 1. Stone Masonry Cottage (2-Story, 2x2 Footprint: X [0.05..1.95], Z [0.05..1.95])
function createStoneCottageWallGeo() {
  const parts = [];
  const plinth = new THREE.BoxGeometry(1.90, 0.25, 1.90); plinth.translate(0, 0.125, 0); parts.push(plinth);
  const f1 = new THREE.BoxGeometry(1.85, 1.85, 1.85); f1.translate(0, 1.175, 0); parts.push(f1);
  const belt = new THREE.BoxGeometry(1.92, 0.14, 1.92); belt.translate(0, 2.17, 0); parts.push(belt);
  const f2 = new THREE.BoxGeometry(1.82, 1.75, 1.82); f2.translate(0, 3.115, 0); parts.push(f2);
  const chimney = new THREE.BoxGeometry(0.45, 6.00, 0.45); chimney.translate(-0.70, 3.00, 0.65); parts.push(chimney);
  return mergeBufferGeometries(parts);
}
function createStoneCottageRoofGeo() {
  const roof = createCleanPitchedRoof(1.94, 1.94, 1.55, false);
  roof.translate(0, 3.95, 0);
  return roof;
}

// 2. Thatched Hut / Roundhouse (2-Story, 1x1x2 Footprint: X [0.05..0.95], Z [0.05..0.95])
function createThatchedHutWallGeo() {
  const parts = [];
  const footing = new THREE.CylinderGeometry(0.46, 0.48, 0.25, 16); footing.translate(0, 0.125, 0); parts.push(footing);
  const f1 = new THREE.CylinderGeometry(0.44, 0.46, 1.80, 16); f1.translate(0, 1.15, 0); parts.push(f1);
  const ring = new THREE.CylinderGeometry(0.47, 0.47, 0.14, 16); ring.translate(0, 2.12, 0); parts.push(ring);
  const f2 = new THREE.CylinderGeometry(0.42, 0.44, 1.70, 16); f2.translate(0, 3.04, 0); parts.push(f2);
  return mergeBufferGeometries(parts);
}
function createThatchedHutRoofGeo() {
  const roof = new THREE.ConeGeometry(0.58, 1.65, 16); roof.translate(0, 4.60, 0);
  return roof;
}

// 3. Heavy Log Lodge (3-Story, 2x2x3 Footprint: X [0.05..1.95], Z [0.05..1.95])
function createLogLodgeWallGeo() {
  const parts = [];
  const stoneBase = new THREE.BoxGeometry(1.90, 0.30, 1.90); stoneBase.translate(0, 0.15, 0); parts.push(stoneBase);
  const f1 = new THREE.BoxGeometry(1.86, 1.85, 1.86); f1.translate(0, 1.225, 0); parts.push(f1);
  const ledge1 = new THREE.BoxGeometry(1.92, 0.12, 1.92); ledge1.translate(0, 2.21, 0); parts.push(ledge1);
  const f2 = new THREE.BoxGeometry(1.84, 1.75, 1.84); f2.translate(0, 3.145, 0); parts.push(f2);
  const ledge2 = new THREE.BoxGeometry(1.88, 0.12, 1.88); ledge2.translate(0, 4.08, 0); parts.push(ledge2);
  const f3 = new THREE.BoxGeometry(1.72, 1.65, 1.72); f3.translate(0, 4.965, 0); parts.push(f3);
  const chim1 = new THREE.BoxGeometry(0.40, 7.80, 0.40); chim1.translate(0.70, 3.90, -0.45); parts.push(chim1);
  return mergeBufferGeometries(parts);
}
function createLogLodgeRoofGeo() {
  const roof = createCleanPitchedRoof(1.94, 1.94, 1.75, false);
  roof.translate(0, 5.70, 0);
  return roof;
}

// 4. Half-Timbered Tudor House (2-Story, 2x1x2 Footprint: X [0.05..1.95], Z [0.05..0.95])
function createHalfTimberedWallGeo() {
  const parts = [];
  const plinth = new THREE.BoxGeometry(1.90, 0.25, 0.90); plinth.translate(0, 0.125, 0); parts.push(plinth);
  const f1 = new THREE.BoxGeometry(1.85, 1.85, 0.85); f1.translate(0, 1.175, 0); parts.push(f1);
  const jetty = new THREE.BoxGeometry(1.95, 0.16, 0.95); jetty.translate(0, 2.18, 0); parts.push(jetty);
  const f2 = new THREE.BoxGeometry(1.90, 1.80, 0.90); f2.translate(0, 3.16, 0); parts.push(f2);
  const chimney = new THREE.BoxGeometry(0.40, 6.00, 0.40); chimney.translate(0.75, 3.00, 0); parts.push(chimney);
  return mergeBufferGeometries(parts);
}
function createHalfTimberedRoofGeo() {
  const roof = createCleanPitchedRoof(1.95, 0.95, 1.50);
  roof.translate(0, 3.98, 0);
  return roof;
}

// 5. Mud-Brick Adobe / Pueblo (2-Story, 2x2x2 Footprint: X [0.05..1.95], Z [0.05..1.95])
function createMudBrickAdobeWallGeo() {
  const parts = [];
  const f1 = new THREE.BoxGeometry(1.90, 2.10, 1.90); f1.translate(0, 1.05, 0); parts.push(f1);
  const f2 = new THREE.BoxGeometry(1.30, 1.85, 1.30); f2.translate(-0.25, 3.025, -0.25); parts.push(f2);
  for (let z = -0.70; z <= 0.70; z += 0.45) {
    const viga = new THREE.CylinderGeometry(0.04, 0.04, 2.05, 6);
    viga.rotateZ(Math.PI / 2);
    viga.translate(0, 1.95, z);
    parts.push(viga);
  }
  return mergeBufferGeometries(parts);
}
function createMudBrickAdobeRoofGeo() {
  const parts = [];
  const p1 = new THREE.BoxGeometry(1.94, 0.16, 1.94); p1.translate(0, 2.08, 0); parts.push(p1);
  const p2 = new THREE.BoxGeometry(1.34, 0.16, 1.34); p2.translate(-0.25, 3.90, -0.25); parts.push(p2);
  return mergeBufferGeometries(parts);
}

// 6. Alpine Stilt House (3-Story, 2x2x3 Footprint: X [0.05..1.95], Z [0.05..1.95])
function createMountainStiltWallGeo() {
  const parts = [];
  const stilt = new THREE.BoxGeometry(0.20, 2.10, 0.20);
  const s1 = stilt.clone(); s1.translate(-0.80, 1.05, -0.80); parts.push(s1);
  const s2 = stilt.clone(); s2.translate( 0.80, 1.05, -0.80); parts.push(s2);
  const s3 = stilt.clone(); s3.translate(-0.80, 1.05,  0.80); parts.push(s3);
  const s4 = stilt.clone(); s4.translate( 0.80, 1.05,  0.80); parts.push(s4);
  const deck = new THREE.BoxGeometry(1.94, 0.20, 1.94); deck.translate(0, 2.20, 0); parts.push(deck);
  const f2 = new THREE.BoxGeometry(1.72, 1.85, 1.72); f2.translate(0, 3.225, 0); parts.push(f2);
  const ledge = new THREE.BoxGeometry(1.80, 0.12, 1.80); ledge.translate(0, 4.21, 0); parts.push(ledge);
  const f3 = new THREE.BoxGeometry(1.78, 1.70, 1.78); f3.translate(0, 5.12, 0); parts.push(f3);
  return mergeBufferGeometries(parts);
}
function createMountainStiltRoofGeo() {
  const roof = createCleanPitchedRoof(1.95, 1.95, 1.75, false);
  roof.translate(0, 5.88, 0);
  return roof;
}

// 7. Nordic Viking Longhouse (2-Story Hall, 3x2x2 Footprint: X [0.05..2.95], Z [0.05..1.95])
function createLonghouseWallGeo() {
  const parts = [];
  const skirt = new THREE.BoxGeometry(2.90, 0.35, 1.90); skirt.translate(0, 0.175, 0); parts.push(skirt);
  const body = new THREE.BoxGeometry(2.85, 3.65, 1.85); body.translate(0, 2.175, 0); parts.push(body);
  const belt = new THREE.BoxGeometry(2.92, 0.14, 1.92); belt.translate(0, 2.15, 0); parts.push(belt);
  return mergeBufferGeometries(parts);
}
function createLonghouseRoofGeo() {
  const roof = createCleanPitchedRoof(2.94, 1.94, 1.85);
  roof.translate(0, 3.92, 0);
  return roof;
}

// 8. Ancient Bone Ossuary (3-Story, 2x2x3 Footprint: X [0.05..1.95], Z [0.05..1.95])
function createBoneOssuaryWallGeo() {
  const parts = [];
  const f1 = new THREE.BoxGeometry(1.90, 1.90, 1.90); f1.translate(0, 0.95, 0); parts.push(f1);
  const ledge1 = new THREE.BoxGeometry(1.94, 0.14, 1.94); ledge1.translate(0, 1.97, 0); parts.push(ledge1);
  const f2 = new THREE.BoxGeometry(1.75, 1.80, 1.75); f2.translate(0, 2.94, 0); parts.push(f2);
  const ledge2 = new THREE.BoxGeometry(1.80, 0.14, 1.80); ledge2.translate(0, 3.91, 0); parts.push(ledge2);
  const f3 = new THREE.BoxGeometry(1.15, 1.70, 1.15); f3.translate(0, 4.83, 0); parts.push(f3);
  return mergeBufferGeometries(parts);
}
function createBoneOssuaryRoofGeo() {
  const parts = [];
  const r1 = createCleanPitchedRoof(1.94, 1.94, 1.25, false); r1.translate(0, 3.86, 0); parts.push(r1);
  const spire = new THREE.ConeGeometry(0.60, 2.20, 8); spire.translate(0, 6.65, 0); parts.push(spire);
  return mergeBufferGeometries(parts);
}

// 9. Manor Villa (4-Story, 3x3x4 Footprint: X [0.05..2.95], Z [0.05..2.95])
function createWatchtowerVillaWallGeo() {
  const parts = [];
  const f1_a = new THREE.BoxGeometry(2.85, 1.00, 2.85); f1_a.translate(0, 0.50, 0); parts.push(f1_a);
  const f1_b = new THREE.BoxGeometry(2.85, 1.00, 2.85); f1_b.translate(0, 1.50, 0); parts.push(f1_b);
  const balc1 = new THREE.BoxGeometry(2.92, 0.15, 2.92); balc1.translate(0, 2.075, 0); parts.push(balc1);
  const f2_a = new THREE.BoxGeometry(2.65, 0.95, 2.65); f2_a.translate(0, 2.625, 0); parts.push(f2_a);
  const f2_b = new THREE.BoxGeometry(2.65, 0.95, 2.65); f2_b.translate(0, 3.575, 0); parts.push(f2_b);
  const balc2 = new THREE.BoxGeometry(2.72, 0.15, 2.72); balc2.translate(0, 4.125, 0); parts.push(balc2);
  const f3_a = new THREE.BoxGeometry(2.45, 0.90, 2.45); f3_a.translate(0, 4.65, 0); parts.push(f3_a);
  const f3_b = new THREE.BoxGeometry(2.45, 0.90, 2.45); f3_b.translate(0, 5.55, 0); parts.push(f3_b);
  const balc3 = new THREE.BoxGeometry(2.52, 0.15, 2.52); balc3.translate(0, 6.075, 0); parts.push(balc3);
  const f4_a = new THREE.BoxGeometry(2.15, 0.85, 2.15); f4_a.translate(0, 6.575, 0); parts.push(f4_a);
  const f4_b = new THREE.BoxGeometry(2.15, 0.85, 2.15); f4_b.translate(0, 7.425, 0); parts.push(f4_b);
  const chimney = new THREE.BoxGeometry(0.50, 9.50, 0.50); chimney.translate(0.95, 4.75, -0.75); parts.push(chimney);
  return mergeBufferGeometries(parts);
}
function createWatchtowerVillaRoofGeo() {
  const mainRoof = createCleanPitchedRoof(2.25, 2.25, 1.85, false);
  mainRoof.translate(0, 7.76, 0);
  return mainRoof;
}

// 10. Slender Timber Tower House (3-Story, 1x1x3 Footprint: X [0.05..0.95], Z [0.05..0.95])
function createTimberTowerWallGeo() {
  const parts = [];
  const base = new THREE.BoxGeometry(0.90, 0.25, 0.90); base.translate(0, 0.125, 0); parts.push(base);
  const f1_a = new THREE.BoxGeometry(0.85, 0.90, 0.85); f1_a.translate(0, 0.70, 0); parts.push(f1_a);
  const f1_b = new THREE.BoxGeometry(0.85, 0.90, 0.85); f1_b.translate(0, 1.60, 0); parts.push(f1_b);
  const ledge1 = new THREE.BoxGeometry(0.92, 0.12, 0.92); ledge1.translate(0, 2.11, 0); parts.push(ledge1);
  const f2_a = new THREE.BoxGeometry(0.88, 0.85, 0.88); f2_a.translate(0, 2.595, 0); parts.push(f2_a);
  const f2_b = new THREE.BoxGeometry(0.88, 0.85, 0.88); f2_b.translate(0, 3.445, 0); parts.push(f2_b);
  const ledge2 = new THREE.BoxGeometry(0.92, 0.12, 0.92); ledge2.translate(0, 3.93, 0); parts.push(ledge2);
  const f3_a = new THREE.BoxGeometry(0.82, 0.80, 0.82); f3_a.translate(0, 4.39, 0); parts.push(f3_a);
  const f3_b = new THREE.BoxGeometry(0.82, 0.80, 0.82); f3_b.translate(0, 5.19, 0); parts.push(f3_b);
  return mergeBufferGeometries(parts);
}
function createTimberTowerRoofGeo() {
  const roof = createCleanPitchedRoof(0.94, 0.94, 1.45, false);
  roof.translate(0, 5.48, 0);
  return roof;
}

// 11. Slender Stone Townhouse (3-Story, 1x1x3 Footprint: X [0.05..0.95], Z [0.05..0.95])
function createStoneTownhouseWallGeo() {
  const parts = [];
  const plinth = new THREE.BoxGeometry(0.92, 0.25, 0.92); plinth.translate(0, 0.125, 0); parts.push(plinth);
  const f1_a = new THREE.BoxGeometry(0.86, 0.90, 0.86); f1_a.translate(0, 0.70, 0); parts.push(f1_a);
  const f1_b = new THREE.BoxGeometry(0.86, 0.90, 0.86); f1_b.translate(0, 1.60, 0); parts.push(f1_b);
  const belt1 = new THREE.BoxGeometry(0.92, 0.12, 0.92); belt1.translate(0, 2.11, 0); parts.push(belt1);
  const f2_a = new THREE.BoxGeometry(0.84, 0.85, 0.84); f2_a.translate(0, 2.595, 0); parts.push(f2_a);
  const f2_b = new THREE.BoxGeometry(0.84, 0.85, 0.84); f2_b.translate(0, 3.445, 0); parts.push(f2_b);
  const belt2 = new THREE.BoxGeometry(0.90, 0.12, 0.90); belt2.translate(0, 3.93, 0); parts.push(belt2);
  const f3_a = new THREE.BoxGeometry(0.80, 0.80, 0.80); f3_a.translate(0, 4.39, 0); parts.push(f3_a);
  const f3_b = new THREE.BoxGeometry(0.80, 0.80, 0.80); f3_b.translate(0, 5.19, 0); parts.push(f3_b);
  return mergeBufferGeometries(parts);
}
function createStoneTownhouseRoofGeo() {
  const spire = new THREE.ConeGeometry(0.52, 1.85, 4);
  spire.rotateY(Math.PI / 4);
  spire.translate(0, 6.40, 0);
  return spire;
}

// 12. Stilt Watch-Shack (2-Story, 1x1x2 Footprint: X [0.05..0.95], Z [0.05..0.95])
function createStiltWatchShackWallGeo() {
  const parts = [];
  const stilt = new THREE.BoxGeometry(0.14, 2.00, 0.14);
  const s1 = stilt.clone(); s1.translate(-0.35, 1.00, -0.35); parts.push(s1);
  const s2 = stilt.clone(); s2.translate( 0.35, 1.00, -0.35); parts.push(s2);
  const s3 = stilt.clone(); s3.translate(-0.35, 1.00,  0.35); parts.push(s3);
  const s4 = stilt.clone(); s4.translate( 0.35, 1.00,  0.35); parts.push(s4);
  const deck = new THREE.BoxGeometry(0.94, 0.18, 0.94); deck.translate(0, 2.09, 0); parts.push(deck);
  const f2_a = new THREE.BoxGeometry(0.86, 0.875, 0.86); f2_a.translate(0, 2.6175, 0); parts.push(f2_a);
  const f2_b = new THREE.BoxGeometry(0.86, 0.875, 0.86); f2_b.translate(0, 3.4925, 0); parts.push(f2_b);
  return mergeBufferGeometries(parts);
}
function createStiltWatchShackRoofGeo() {
  const roof = createCleanPitchedRoof(0.95, 0.95, 1.25, false);
  roof.translate(0, 3.85, 0);
  return roof;
}

// 13. Plaster Steeple Townhouse (4-Story, 1x1x4 Footprint: X [0.05..0.95], Z [0.05..0.95])
function createPlasterSteepleWallGeo() {
  const parts = [];
  const plinth = new THREE.BoxGeometry(0.90, 0.25, 0.90); plinth.translate(0, 0.125, 0); parts.push(plinth);
  const f1_a = new THREE.BoxGeometry(0.86, 0.875, 0.86); f1_a.translate(0, 0.6875, 0); parts.push(f1_a);
  const f1_b = new THREE.BoxGeometry(0.86, 0.875, 0.86); f1_b.translate(0, 1.5625, 0); parts.push(f1_b);
  const ledge1 = new THREE.BoxGeometry(0.92, 0.10, 0.92); ledge1.translate(0, 2.05, 0); parts.push(ledge1);
  const f2_a = new THREE.BoxGeometry(0.88, 0.825, 0.88); f2_a.translate(0, 2.5125, 0); parts.push(f2_a);
  const f2_b = new THREE.BoxGeometry(0.88, 0.825, 0.88); f2_b.translate(0, 3.3375, 0); parts.push(f2_b);
  const ledge2 = new THREE.BoxGeometry(0.92, 0.10, 0.92); ledge2.translate(0, 3.80, 0); parts.push(ledge2);
  const f3_a = new THREE.BoxGeometry(0.82, 0.775, 0.82); f3_a.translate(0, 4.2375, 0); parts.push(f3_a);
  const f3_b = new THREE.BoxGeometry(0.82, 0.775, 0.82); f3_b.translate(0, 5.0125, 0); parts.push(f3_b);
  const ledge3 = new THREE.BoxGeometry(0.88, 0.10, 0.88); ledge3.translate(0, 5.45, 0); parts.push(ledge3);
  const f4_a = new THREE.BoxGeometry(0.76, 0.725, 0.76); f4_a.translate(0, 5.8625, 0); parts.push(f4_a);
  const f4_b = new THREE.BoxGeometry(0.76, 0.725, 0.76); f4_b.translate(0, 6.5875, 0); parts.push(f4_b);
  return mergeBufferGeometries(parts);
}
function createPlasterSteepleRoofGeo() {
  const spire = new THREE.ConeGeometry(0.48, 2.20, 8);
  spire.translate(0, 7.95, 0);
  return spire;
}

// 14. Single-Story Rustic Timber Ranch (1-Story, 2x1x1 Footprint: X [0.05..1.95], Z [0.05..0.95])
function createSingleCabinWallGeo() {
  const parts = []; 
  const porch = new THREE.BoxGeometry(1.90, 0.18, 0.90); porch.translate(0, 0.09, 0); parts.push(porch);
  const cabin = new THREE.BoxGeometry(1.82, 1.85, 0.82); cabin.translate(0, 1.105, 0); parts.push(cabin);
  const p1 = new THREE.BoxGeometry(0.10, 1.85, 0.10); p1.translate(-0.85, 1.105, 0.35); parts.push(p1);
  const p2 = new THREE.BoxGeometry(0.10, 1.85, 0.10); p2.translate( 0.85, 1.105, 0.35); parts.push(p2);
  const beam = new THREE.BoxGeometry(1.90, 0.12, 0.10); beam.translate(0, 2.09, 0.35); parts.push(beam);
  return mergeBufferGeometries(parts);
}
function createSingleCabinRoofGeo() {
  const roof = createCleanPitchedRoof(1.94, 0.94, 1.15);
  roof.translate(0, 2.05, 0);
  return roof;
}

// 15. Single-Story Stone Cottage (1-Story, 2x2x1 Footprint: X [0.05..1.95], Z [0.05..1.95])
function createSingleStoneCottageWallGeo() {
  const parts = []; 
  const plinth = new THREE.BoxGeometry(1.90, 0.25, 1.90); plinth.translate(0, 0.125, 0); parts.push(plinth);
  const body = new THREE.BoxGeometry(1.84, 1.85, 1.84); body.translate(0, 1.175, 0); parts.push(body);
  const chimney = new THREE.BoxGeometry(0.40, 3.80, 0.40); chimney.translate(0.65, 1.90, -0.65); parts.push(chimney);
  return mergeBufferGeometries(parts);
}
function createSingleStoneCottageRoofGeo() {
  const roof = createCleanPitchedRoof(1.94, 1.94, 1.25, false);
  roof.translate(0, 2.05, 0);
  return roof;
}

// 16. Fenced Ranch Compound (1-Story, 3x3x1 Footprint: centered at origin)
function createFencedRanchWallGeo() {
  const parts = []; 
  const wingBack = new THREE.BoxGeometry(2.80, 1.85, 1.25); wingBack.translate(0, 0.925, -0.65); parts.push(wingBack);
  const wingSide = new THREE.BoxGeometry(1.20, 1.80, 1.45); wingSide.translate(0.65, 0.90, 0.65); parts.push(wingSide);
  const fPost1 = new THREE.BoxGeometry(0.10, 0.90, 0.10); fPost1.translate(-1.35, 0.45, 1.35); parts.push(fPost1);
  const fPost2 = new THREE.BoxGeometry(0.10, 0.90, 0.10); fPost2.translate( 1.35, 0.45, 1.35); parts.push(fPost2);
  const fPost3 = new THREE.BoxGeometry(0.10, 0.90, 0.10); fPost3.translate( 1.35, 0.45, -0.10); parts.push(fPost3);
  const railFront = new THREE.BoxGeometry(2.70, 0.10, 0.08); railFront.translate(0, 0.75, 1.35); parts.push(railFront);
  const railSide = new THREE.BoxGeometry(0.08, 0.10, 1.45); railSide.translate(1.35, 0.75, 0.65); parts.push(railSide);
  return mergeBufferGeometries(parts);
}
function createFencedRanchRoofGeo() {
  const parts = [];
  const rBack = createCleanPitchedRoof(2.85, 1.30, 1.15); rBack.translate(0, 1.76, -0.65); parts.push(rBack);
  const rSide = createCleanPitchedRoof(1.25, 1.50, 1.10); rSide.translate(0.65, 1.72, 0.65); parts.push(rSide);
  return mergeBufferGeometries(parts);
}

// 17. Courtyard Hacienda Estate (1-Story Condominium Compound, 4x4x1 Footprint: centered at origin)
function createCourtyardHaciendaWallGeo() {
  const parts = []; 
  const wingN = new THREE.BoxGeometry(3.85, 1.85, 1.05); wingN.translate(0, 0.925, -1.40); parts.push(wingN);
  const wingS = new THREE.BoxGeometry(3.85, 1.85, 1.05); wingS.translate(0, 0.925, 1.40); parts.push(wingS);
  const wingE = new THREE.BoxGeometry(1.05, 1.85, 1.75); wingE.translate(1.40, 0.925, 0); parts.push(wingE);
  const wingW = new THREE.BoxGeometry(1.05, 1.85, 1.75); wingW.translate(-1.40, 0.925, 0); parts.push(wingW);
  const patio = new THREE.BoxGeometry(1.80, 0.10, 1.80); patio.translate(0, 0.05, 0); parts.push(patio);
  const fountain = new THREE.CylinderGeometry(0.40, 0.50, 0.55, 8); fountain.translate(0, 0.275, 0); parts.push(fountain);
  return mergeBufferGeometries(parts);
}
function createCourtyardHaciendaRoofGeo() {
  const parts = []; 
  const rN = createCleanPitchedRoof(3.90, 1.10, 1.10); rN.translate(0, 1.76, -1.40); parts.push(rN);
  const rS = createCleanPitchedRoof(3.90, 1.10, 1.10); rS.translate(0, 1.76, 1.40); parts.push(rS);
  const rE = createCleanPitchedRoof(1.10, 1.80, 1.10); rE.translate(1.40, 1.76, 0); parts.push(rE);
  const rW = createCleanPitchedRoof(1.10, 1.80, 1.10); rW.translate(-1.40, 1.76, 0); parts.push(rW);
  return mergeBufferGeometries(parts);
}

// 18. Single-Story Adobe Rancho (1-Story, 2x2x1 Footprint: X [0.05..1.95], Z [0.05..1.95])
function createAdobeRanchoWallGeo() {
  const parts = []; 
  const body = new THREE.BoxGeometry(1.85, 1.95, 1.85); body.translate(0, 0.975, 0); parts.push(body);
  const parapet = new THREE.BoxGeometry(1.90, 0.25, 1.90); parapet.translate(0, 2.075, 0); parts.push(parapet);
  const oven = new THREE.CylinderGeometry(0.40, 0.50, 0.85, 8); oven.translate(0.65, 0.425, 0.65); parts.push(oven);
  for (let z = -0.65; z <= 0.65; z += 0.45) {
    const viga = new THREE.CylinderGeometry(0.04, 0.04, 2.02, 6);
    viga.rotateZ(Math.PI / 2);
    viga.translate(0, 1.85, z);
    parts.push(viga);
  }
  return mergeBufferGeometries(parts);
}
function createAdobeRanchoRoofGeo() {
  const coping = new THREE.BoxGeometry(1.75, 0.12, 1.75);
  coping.translate(0, 2.10, 0);
  return coping;
}

// 19. Ground Thatched Croft (1-Story, 1x1x1 Footprint: X [0.05..0.95], Z [0.05..0.95])
function createGroundCroftWallGeo() {
  const parts = []; 
  const body = new THREE.BoxGeometry(0.85, 1.80, 0.85); body.translate(0, 0.90, 0); parts.push(body);
  return mergeBufferGeometries(parts);
}
function createGroundCroftRoofGeo() {
  const roof = createCleanPitchedRoof(0.94, 0.94, 1.20);
  roof.translate(0, 1.72, 0);
  return roof;
}

// 20. L-Shaped Courtyard Villa (3-Story, 3x3 Footprint: Main wing North, side wing West, open patio SE)
function createLShapedVillaWallGeo() {
  const parts = [];
  const nF1 = new THREE.BoxGeometry(2.80, 1.85, 1.05); nF1.translate(0, 0.925, -0.875); parts.push(nF1);
  const nF2 = new THREE.BoxGeometry(2.70, 1.75, 0.95); nF2.translate(0, 2.725, -0.875); parts.push(nF2);
  const nF3 = new THREE.BoxGeometry(2.55, 1.65, 0.85); nF3.translate(0, 4.425, -0.875); parts.push(nF3);
  const wF1 = new THREE.BoxGeometry(1.05, 1.85, 1.75); wF1.translate(-0.875, 0.925, 0.525); parts.push(wF1);
  const wF2 = new THREE.BoxGeometry(0.95, 1.75, 1.65); wF2.translate(-0.875, 2.725, 0.525); parts.push(wF2);
  const patio = new THREE.BoxGeometry(1.70, 0.15, 1.70); patio.translate(0.50, 0.075, 0.50); parts.push(patio);
  const post1 = new THREE.BoxGeometry(0.12, 2.00, 0.12); post1.translate(1.30, 1.00, 1.30); parts.push(post1);
  const post2 = new THREE.BoxGeometry(0.12, 2.00, 0.12); post2.translate(-0.25, 1.00, 1.30); parts.push(post2);
  const arborBeam = new THREE.BoxGeometry(1.65, 0.12, 0.12); arborBeam.translate(0.525, 1.95, 1.30); parts.push(arborBeam);
  return mergeBufferGeometries(parts);
}
function createLShapedVillaRoofGeo() {
  const parts = [];
  const rNorth = createCleanPitchedRoof(2.85, 1.10, 1.45); rNorth.translate(0, 5.15, -0.875); parts.push(rNorth);
  const rWest = createCleanPitchedRoof(1.10, 1.80, 1.35); rWest.translate(-0.875, 3.50, 0.525); parts.push(rWest);
  return mergeBufferGeometries(parts);
}

// 21. Stepped Ziggurat Pavilion (3-Story Terraced Pyramid, 3x3 Footprint)
function createSteppedSanctuaryWallGeo() {
  const parts = [];
  const t1 = new THREE.BoxGeometry(2.85, 1.25, 2.85); t1.translate(0, 0.625, 0); parts.push(t1);
  const ledge1 = new THREE.BoxGeometry(2.92, 0.12, 2.92); ledge1.translate(0, 1.31, 0); parts.push(ledge1);
  const t2 = new THREE.BoxGeometry(2.05, 1.35, 2.05); t2.translate(0, 2.045, 0); parts.push(t2);
  const ledge2 = new THREE.BoxGeometry(2.12, 0.12, 2.12); ledge2.translate(0, 2.78, 0); parts.push(ledge2);
  const t3 = new THREE.BoxGeometry(1.25, 1.40, 1.25); t3.translate(0, 3.54, 0); parts.push(t3);
  for (const bx of [-1.15, 1.15]) {
    for (const bz of [-1.15, 1.15]) {
      const bzPost = new THREE.CylinderGeometry(0.12, 0.16, 0.65, 6);
      bzPost.translate(bx, 1.585, bz);
      parts.push(bzPost);
    }
  }
  return mergeBufferGeometries(parts);
}
function createSteppedSanctuaryRoofGeo() {
  const cap = createCleanPitchedRoof(1.35, 1.35, 1.35, false);
  cap.translate(0, 4.14, 0);
  return cap;
}

// 22. Octagonal Millhouse Tower (4-Story, 2x2 Footprint)
function createOctagonalMillWallGeo() {
  const parts = [];
  const base = new THREE.CylinderGeometry(0.92, 0.95, 1.85, 8); base.translate(0, 0.925, 0); parts.push(base);
  const deck = new THREE.CylinderGeometry(1.05, 1.05, 0.15, 8); deck.translate(0, 1.925, 0); parts.push(deck);
  const mid = new THREE.CylinderGeometry(0.80, 0.90, 1.80, 8); mid.translate(0, 2.90, 0); parts.push(mid);
  const ledge = new THREE.CylinderGeometry(0.86, 0.86, 0.12, 8); ledge.translate(0, 3.86, 0); parts.push(ledge);
  const top = new THREE.CylinderGeometry(0.72, 0.78, 1.70, 8); top.translate(0, 4.77, 0); parts.push(top);
  return mergeBufferGeometries(parts);
}
function createOctagonalMillRoofGeo() {
  const cap = new THREE.ConeGeometry(0.85, 1.85, 8);
  cap.translate(0, 6.42, 0);
  return cap;
}

// 23. Cantilevered Alpine Chalet (3-Story T-Shape, 3x2 Footprint)
function createCantileverChaletWallGeo() {
  const parts = [];
  const core = new THREE.BoxGeometry(1.30, 1.85, 1.80); core.translate(0, 0.925, 0); parts.push(core);
  const bL = new THREE.BoxGeometry(0.18, 0.60, 1.70); bL.rotateZ(Math.PI / 6); bL.translate(-0.85, 1.65, 0); parts.push(bL);
  const bR = new THREE.BoxGeometry(0.18, 0.60, 1.70); bR.rotateZ(-Math.PI / 6); bR.translate(0.85, 1.65, 0); parts.push(bR);
  const floorDeck = new THREE.BoxGeometry(2.85, 0.18, 1.88); floorDeck.translate(0, 1.94, 0); parts.push(floorDeck);
  const f2 = new THREE.BoxGeometry(2.80, 1.80, 1.82); f2.translate(0, 2.93, 0); parts.push(f2);
  const f3 = new THREE.BoxGeometry(2.65, 1.70, 1.70); f3.translate(0, 4.68, 0); parts.push(f3);
  const chim = new THREE.BoxGeometry(0.40, 7.20, 0.40); chim.translate(0.50, 3.60, -0.65); parts.push(chim);
  return mergeBufferGeometries(parts);
}
function createCantileverChaletRoofGeo() {
  const roof = createCleanPitchedRoof(2.92, 1.90, 1.70);
  roof.translate(0, 5.42, 0);
  return roof;
}

// 24. Archway Bridgehouse (2-Story with tunnel arch, 3x1 Footprint)
function createBridgeHouseWallGeo() {
  const parts = [];
  const abutE = new THREE.BoxGeometry(0.80, 1.95, 0.90); abutE.translate(1.00, 0.975, 0); parts.push(abutE);
  const abutW = new THREE.BoxGeometry(0.80, 1.95, 0.90); abutW.translate(-1.00, 0.975, 0); parts.push(abutW);
  const archDeck = new THREE.BoxGeometry(2.85, 0.22, 0.92); archDeck.translate(0, 2.06, 0); parts.push(archDeck);
  const galleria = new THREE.BoxGeometry(2.80, 1.80, 0.86); galleria.translate(0, 3.07, 0); parts.push(galleria);
  return mergeBufferGeometries(parts);
}
function createBridgeHouseRoofGeo() {
  const roof = createCleanPitchedRoof(2.88, 0.94, 1.40);
  roof.translate(0, 3.87, 0);
  return roof;
}

// 25. Sunken Atrium Oasis Villa (2-Story Quad Villa, 3x3 Footprint)
function createSunkenAtriumVillaWallGeo() {
  const parts = [];
  const wN = new THREE.BoxGeometry(2.85, 1.85, 0.80); wN.translate(0, 0.925, -1.00); parts.push(wN);
  const wS = new THREE.BoxGeometry(2.85, 1.85, 0.80); wS.translate(0, 0.925,  1.00); parts.push(wS);
  const wE = new THREE.BoxGeometry(0.80, 1.85, 1.20); wE.translate(1.00, 0.925, 0); parts.push(wE);
  const wW = new THREE.BoxGeometry(0.80, 1.85, 1.20); wW.translate(-1.00, 0.925, 0); parts.push(wW);
  const basin = new THREE.CylinderGeometry(0.42, 0.48, 0.35, 8); basin.translate(0, 0.175, 0); parts.push(basin);
  return mergeBufferGeometries(parts);
}
function createSunkenAtriumVillaRoofGeo() {
  const parts = [];
  const rN = createCleanPitchedRoof(2.88, 0.86, 1.15); rN.translate(0, 1.76, -1.00); parts.push(rN);
  const rS = createCleanPitchedRoof(2.88, 0.86, 1.15); rS.translate(0, 1.76,  1.00); parts.push(rS);
  const rE = createCleanPitchedRoof(0.86, 1.25, 1.15); rE.translate(1.00, 1.76, 0); parts.push(rE);
  const rW = createCleanPitchedRoof(0.86, 1.25, 1.15); rW.translate(-1.00, 1.76, 0); parts.push(rW);
  return mergeBufferGeometries(parts);
}

// 26. Domed Spire Hermitage (5-Story Slender Round Tower, 1x1 Footprint)
function createMinaretHermitageWallGeo() {
  const parts = [];
  const b1 = new THREE.CylinderGeometry(0.42, 0.46, 2.00, 12); b1.translate(0, 1.00, 0); parts.push(b1);
  const r1 = new THREE.CylinderGeometry(0.48, 0.48, 0.12, 12); r1.translate(0, 2.06, 0); parts.push(r1);
  const b2 = new THREE.CylinderGeometry(0.38, 0.42, 2.00, 12); b2.translate(0, 3.12, 0); parts.push(b2);
  const r2 = new THREE.CylinderGeometry(0.44, 0.44, 0.12, 12); r2.translate(0, 4.18, 0); parts.push(r2);
  const b3 = new THREE.CylinderGeometry(0.34, 0.38, 2.00, 12); b3.translate(0, 5.24, 0); parts.push(b3);
  const r3 = new THREE.CylinderGeometry(0.40, 0.40, 0.12, 12); r3.translate(0, 6.30, 0); parts.push(r3);
  const b4 = new THREE.CylinderGeometry(0.30, 0.34, 1.60, 12); b4.translate(0, 7.16, 0); parts.push(b4);
  return mergeBufferGeometries(parts);
}
function createMinaretHermitageRoofGeo() {
  const dome = new THREE.SphereGeometry(0.38, 12, 8);
  dome.scale(1.0, 1.5, 1.0);
  dome.translate(0, 8.35, 0);
  return dome;
}

// 27. Twin-Tower Barbican Manor (3-Story Fortified Curtain Manor, 4x2 Footprint)
function createBarbicanManorWallGeo() {
  const parts = [];
  const twW = new THREE.BoxGeometry(0.95, 5.20, 1.85); twW.translate(-1.35, 2.60, 0); parts.push(twW);
  const crW = new THREE.BoxGeometry(1.05, 0.40, 1.95); crW.translate(-1.35, 5.40, 0); parts.push(crW);
  const twE = new THREE.BoxGeometry(0.95, 5.20, 1.85); twE.translate(1.35, 2.60, 0); parts.push(twE);
  const crE = new THREE.BoxGeometry(1.05, 0.40, 1.95); crE.translate(1.35, 5.40, 0); parts.push(crE);
  const hall = new THREE.BoxGeometry(1.75, 3.60, 1.70); hall.translate(0, 1.80, 0); parts.push(hall);
  const entryArch = new THREE.BoxGeometry(0.60, 1.60, 0.20); entryArch.translate(0, 0.80, 0.86); parts.push(entryArch);
  return mergeBufferGeometries(parts);
}
function createBarbicanManorRoofGeo() {
  const parts = [];
  const hallRoof = createCleanPitchedRoof(1.80, 1.75, 1.50); hallRoof.translate(0, 3.52, 0); parts.push(hallRoof);
  const capW = createCleanPitchedRoof(1.00, 1.90, 1.35, false); capW.translate(-1.35, 5.50, 0); parts.push(capW);
  const capE = createCleanPitchedRoof(1.00, 1.90, 1.35, false); capE.translate(1.35, 5.50, 0); parts.push(capE);
  return mergeBufferGeometries(parts);
}



// 29. Cruciform Cross Manor (3-Story Intersecting Wings, 3x3 Footprint)
function createCruciformGrangeWallGeo() {
  const parts = [];
  const nsWing1 = new THREE.BoxGeometry(1.20, 1.90, 2.85); nsWing1.translate(0, 0.95, 0); parts.push(nsWing1);
  const nsWing2 = new THREE.BoxGeometry(1.10, 1.80, 2.75); nsWing2.translate(0, 2.80, 0); parts.push(nsWing2);
  const ewWing1 = new THREE.BoxGeometry(2.85, 1.90, 1.20); ewWing1.translate(0, 0.95, 0); parts.push(ewWing1);
  const ewWing2 = new THREE.BoxGeometry(2.75, 1.80, 1.10); ewWing2.translate(0, 2.80, 0); parts.push(ewWing2);
  const tower = new THREE.BoxGeometry(1.30, 1.70, 1.30); tower.translate(0, 4.55, 0); parts.push(tower);
  const c1 = new THREE.BoxGeometry(0.35, 5.80, 0.35); c1.translate(-0.85, 2.90, 0); parts.push(c1);
  const c2 = new THREE.BoxGeometry(0.35, 5.80, 0.35); c2.translate(0.85, 2.90, 0); parts.push(c2);
  return mergeBufferGeometries(parts);
}
function createCruciformGrangeRoofGeo() {
  const parts = [];
  const rNS = createCleanPitchedRoof(1.15, 2.88, 1.35); rNS.translate(0, 3.62, 0); parts.push(rNS);
  const rEW = createCleanPitchedRoof(2.88, 1.15, 1.35); rEW.translate(0, 3.62, 0); parts.push(rEW);
  const rTower = createCleanPitchedRoof(1.35, 1.35, 1.35, false); rTower.translate(0, 5.32, 0); parts.push(rTower);
  return mergeBufferGeometries(parts);
}

// -----------------------------------------------------------------------------
// Leader House / Chieftain Palace 7 Variations (3x3 Footprint, 7 Stories Tall)
// -----------------------------------------------------------------------------

function pushSubdividedBox(parts, w, h, d, tx, ty, tz) {
  const segments = Math.ceil(h / 1.1);
  const segH = h / segments;
  const startY = ty - h / 2;
  for (let i = 0; i < segments; i++) {
    const geo = new THREE.BoxGeometry(w, segH, d);
    geo.translate(tx, startY + i * segH + segH / 2, tz);
    parts.push(geo);
  }
}

// 0: Citadel Palace (7 Stories)
function createLeaderCitadelWallGeo() {
  const parts = [];
  for (let i = 0; i < 7; i++) {
    const s = 2.70 - i * 0.22;
    pushSubdividedBox(parts, s, 1.70, s, 0, i * 1.70 + 0.85, 0);
    // Eave ledge / balustrade at each tier
    if (i < 6) {
      const ledge = new THREE.BoxGeometry(s + 0.12, 0.10, s + 0.12);
      ledge.translate(0, (i + 1) * 1.70, 0);
      parts.push(ledge);
    }
  }
  const tw = 0.55;
  for (const dx of [-1.15, 1.15]) {
    for (const dz of [-1.15, 1.15]) {
      pushSubdividedBox(parts, tw, 7.50, tw, dx, 3.75, dz);
    }
  }
  return mergeBufferGeometries(parts);
}
function createLeaderCitadelRoofGeo() {
  const parts = [];
  const roof = createCleanPitchedRoof(1.30, 1.30, 2.20, false);
  roof.translate(0, 11.90, 0);
  parts.push(roof);
  const twR = 0.65;
  for (const dx of [-1.15, 1.15]) {
    for (const dz of [-1.15, 1.15]) {
      const troof = createCleanPitchedRoof(twR, twR, 1.40, false);
      troof.translate(dx, 7.50, dz);
      parts.push(troof);
    }
  }
  return mergeBufferGeometries(parts);
}

// 1: Nordic Jarl High Long-Hall Tower (7 Stories)
function createLeaderJarlHallWallGeo() {
  const parts = [];
  pushSubdividedBox(parts, 2.90, 2.20, 1.80, 0, 1.10, 0);
  pushSubdividedBox(parts, 1.80, 2.20, 2.90, 0, 1.10, 0);
  for (let i = 1; i < 7; i++) {
    const s = 2.35 - i * 0.22;
    pushSubdividedBox(parts, s, 1.65, s, 0, 2.20 + (i - 1) * 1.65 + 0.825, 0);
    // Timber ledge band
    const ledge = new THREE.BoxGeometry(s + 0.12, 0.10, s + 0.12);
    ledge.translate(0, 2.20 + (i - 1) * 1.65 + 1.65, 0);
    parts.push(ledge);
  }
  return mergeBufferGeometries(parts);
}
function createLeaderJarlHallRoofGeo() {
  const parts = [];
  const r1 = createCleanPitchedRoof(3.00, 1.90, 1.40, false);
  r1.translate(0, 2.20, 0);
  parts.push(r1);
  const r2 = createCleanPitchedRoof(1.90, 3.00, 1.40, false);
  r2.translate(0, 2.20, 0);
  parts.push(r2);
  const roof = createCleanPitchedRoof(1.05, 1.05, 2.60, false);
  roof.translate(0, 12.10, 0);
  parts.push(roof);
  return mergeBufferGeometries(parts);
}

// 2: Stepped Ziggurat Palace (7 Stories)
function createLeaderZigguratWallGeo() {
  const parts = [];
  for (let i = 0; i < 7; i++) {
    const s = 2.90 - i * 0.26;
    const h = 1.60;
    pushSubdividedBox(parts, s, h, s, 0, i * 1.60 + 0.80, 0);
  }
  for (let s = 0; s < 16; s++) {
    const sh = (s+1)*0.36;
    pushSubdividedBox(parts, 1.00, sh, 0.20, 0, (s+1)*0.18, 1.45 - s*0.09);
  }
  return mergeBufferGeometries(parts);
}
function createLeaderZigguratRoofGeo() {
  const altarRoof = new THREE.BoxGeometry(1.20, 0.50, 1.20);
  altarRoof.translate(0, 7 * 1.60 + 0.25, 0);
  return altarRoof;
}

// 3: Chieftain Pagoda Spire (7 Stories)
function createLeaderPagodaWallGeo() {
  const parts = [];
  for (let i = 0; i < 7; i++) {
    const s = 2.50 - i * 0.18;
    const h = 1.60;
    pushSubdividedBox(parts, s, h, s - 0.40, 0, i * 1.60 + 0.80, 0);
    pushSubdividedBox(parts, s - 0.40, h, s, 0, i * 1.60 + 0.80, 0);
  }
  return mergeBufferGeometries(parts);
}
function createLeaderPagodaRoofGeo() {
  const parts = [];
  for (let i = 0; i < 7; i++) {
    const s = 2.90 - i * 0.18;
    const cap1 = new THREE.BoxGeometry(s, 0.22, s - 0.40);
    cap1.translate(0, (i + 1) * 1.60, 0);
    parts.push(cap1);
    const cap2 = new THREE.BoxGeometry(s - 0.40, 0.22, s);
    cap2.translate(0, (i + 1) * 1.60, 0);
    parts.push(cap2);
  }
  const topSpire = new THREE.ConeGeometry(0.30, 3.20, 8);
  topSpire.translate(0, 7 * 1.60 + 1.60, 0);
  parts.push(topSpire);
  return mergeBufferGeometries(parts);
}

// 4: Sanctuary Cathedral Keep (7 Stories)
function createLeaderSanctuaryWallGeo() {
  const parts = [];
  pushSubdividedBox(parts, 1.30, 11.50, 2.80, 0, 5.75, 0);
  pushSubdividedBox(parts, 2.80, 11.50, 1.30, 0, 5.75, 0);
  pushSubdividedBox(parts, 1.50, 13.80, 1.50, 0, 6.90, 0);
  return mergeBufferGeometries(parts);
}
function createLeaderSanctuaryRoofGeo() {
  const parts = [];
  const spire = new THREE.ConeGeometry(0.85, 3.80, 4);
  spire.translate(0, 13.80 + 1.90, 0);
  parts.push(spire);
  const r1 = createCleanPitchedRoof(1.40, 2.90, 1.40, false);
  r1.translate(0, 11.50, 0);
  parts.push(r1);
  const r2 = createCleanPitchedRoof(2.90, 1.40, 1.40, false);
  r2.translate(0, 11.50, 0);
  parts.push(r2);
  return mergeBufferGeometries(parts);
}

// 5: Basalt Monolith Castle (7 Stories)
function createLeaderMonolithWallGeo() {
  const parts = [];
  pushSubdividedBox(parts, 2.20, 12.60, 2.20, 0, 6.30, 0);
  for (const dx of [-1.10, 1.10]) {
    pushSubdividedBox(parts, 0.60, 10.00, 2.80, dx, 5.00, 0);
  }
  for (const dz of [-1.10, 1.10]) {
    pushSubdividedBox(parts, 2.80, 10.00, 0.60, 0, 5.00, dz);
  }
  return mergeBufferGeometries(parts);
}
function createLeaderMonolithRoofGeo() {
  const parts = [];
  const flat = new THREE.BoxGeometry(2.30, 0.30, 2.30);
  flat.translate(0, 12.60, 0);
  parts.push(flat);
  for (const dx of [-1.0, 0, 1.0]) {
    for (const dz of [-1.0, 0, 1.0]) {
      if (Math.abs(dx) === 1.0 || Math.abs(dz) === 1.0) {
        const bat = new THREE.BoxGeometry(0.40, 0.80, 0.40);
        bat.translate(dx, 12.60 + 0.40, dz);
        parts.push(bat);
      }
    }
  }
  return mergeBufferGeometries(parts);
}

// 6: Imperial Pavilion Palace (7 Stories)
function createLeaderImperialWallGeo() {
  const parts = [];
  pushSubdividedBox(parts, 2.80, 3.20, 1.10, 0, 1.60, -0.90);
  pushSubdividedBox(parts, 1.10, 3.20, 1.80, -0.90, 1.60, 0.50);
  pushSubdividedBox(parts, 1.10, 3.20, 1.80, 0.90, 1.60, 0.50);
  pushSubdividedBox(parts, 1.65, 12.50, 1.65, 0, 6.25, -0.60);
  return mergeBufferGeometries(parts);
}
function createLeaderImperialRoofGeo() {
  const parts = [];
  const rb = createCleanPitchedRoof(2.90, 1.20, 1.20, false);
  rb.translate(0, 3.20, -0.90);
  parts.push(rb);
  const rl = createCleanPitchedRoof(1.20, 1.90, 1.20, false);
  rl.translate(-0.90, 3.20, 0.50);
  parts.push(rl);
  const rr = createCleanPitchedRoof(1.20, 1.90, 1.20, false);
  rr.translate(0.90, 3.20, 0.50);
  parts.push(rr);
  const rt = createCleanPitchedRoof(1.85, 1.85, 2.20, false);
  rt.translate(0, 12.50, -0.60);
  parts.push(rt);
  return mergeBufferGeometries(parts);
}

// -----------------------------------------------------------------------------
// Industrial Buildings: Slaughterhouse, Kitchen, and Warehouses
// -----------------------------------------------------------------------------

// Timber Barn Warehouse (Var 0)
function createWarehouseWallGeo0() {
  const parts = [];
  const body = new THREE.BoxGeometry(1.82, 2.40, 1.82); body.translate(0, 1.20, 0); parts.push(body);
  const awning = new THREE.BoxGeometry(1.90, 0.18, 0.40); awning.translate(0, 2.40, 1.00); parts.push(awning);
  const post1 = new THREE.CylinderGeometry(0.08, 0.08, 2.40, 6); post1.translate(-0.85, 1.20, 1.05); parts.push(post1);
  const post2 = new THREE.CylinderGeometry(0.08, 0.08, 2.40, 6); post2.translate( 0.85, 1.20, 1.05); parts.push(post2);
  const crate1 = new THREE.BoxGeometry(0.45, 0.45, 0.45); crate1.translate(-1.02, 0.225, 0.20); parts.push(crate1);
  const crate2 = new THREE.BoxGeometry(0.38, 0.38, 0.38); crate2.translate(-1.02, 0.60, 0.20); parts.push(crate2);
  const mast = new THREE.CylinderGeometry(0.05, 0.05, 1.50, 5); mast.translate(0, 2.40 + 1.40 + 0.60, 0); parts.push(mast);
  return mergeBufferGeometries(parts);
}
function createWarehouseRoofGeo0() {
  const roof = createPitchedRoofGeometry(2.04, 2.04, 1.40);
  roof.translate(0, 2.40, 0);
  return roof;
}

// Stone Depot Vault Warehouse (Var 1)
function createWarehouseWallGeo1() {
  const parts = [];
  const body = new THREE.BoxGeometry(1.85, 2.40, 1.85); body.translate(0, 1.20, 0); parts.push(body);
  const vaultArch = new THREE.BoxGeometry(0.20, 1.85, 0.90); vaultArch.translate(0.95, 0.925, 0); parts.push(vaultArch);
  return mergeBufferGeometries(parts);
}
function createWarehouseRoofGeo1() {
  const roof = createPitchedRoofGeometry(2.05, 2.05, 1.50);
  roof.translate(0, 2.40, 0);
  return roof;
}

// Slaughterhouse Var 0: Timber Abatedouro
function createTimberAbatedouroWallGeo() {
  const parts = [];
  const body = new THREE.BoxGeometry(1.65, 2.20, 1.55); body.translate(0, 1.10, 0); parts.push(body);
  const slab = new THREE.BoxGeometry(0.60, 0.55, 0.45); slab.translate(-0.90, 0.275, 0.25); parts.push(slab);
  const rack = new THREE.BoxGeometry(0.10, 1.75, 0.75); rack.translate(0.90, 0.875, 0.25); parts.push(rack);
  return mergeBufferGeometries(parts);
}
function createTimberAbatedouroRoofGeo() {
  const roof = createPitchedRoofGeometry(1.85, 1.75, 1.30);
  roof.translate(0, 2.20, 0);
  return roof;
}

// Slaughterhouse Var 1: Stone Abattoir
function createStoneAbatedouroWallGeo() {
  const parts = [];
  const body = new THREE.BoxGeometry(1.70, 2.20, 1.60); body.translate(0, 1.10, 0); parts.push(body);
  const chimney = new THREE.BoxGeometry(0.40, 3.80, 0.40); chimney.translate(0.85, 1.90, -0.35); parts.push(chimney);
  return mergeBufferGeometries(parts);
}
function createStoneAbatedouroRoofGeo() {
  const roof = createPitchedRoofGeometry(1.90, 1.80, 1.35);
  roof.translate(0, 2.20, 0);
  return roof;
}

// Kitchen Var 0: Brick Oven Bakery & Kitchen
function createBrickOvenKitchenWallGeo() {
  const parts = [];
  const body = new THREE.BoxGeometry(1.60, 2.20, 1.60); body.translate(0, 1.10, 0); parts.push(body);
  const oven = new THREE.CylinderGeometry(0.48, 0.55, 1.05, 8); oven.translate(-0.92, 0.525, 0.25); parts.push(oven);
  const chimney = new THREE.BoxGeometry(0.38, 3.80, 0.38); chimney.translate(-0.92, 1.90, 0.25); parts.push(chimney);
  return mergeBufferGeometries(parts);
}
function createBrickOvenKitchenRoofGeo() {
  const roof = createPitchedRoofGeometry(1.82, 1.82, 1.30);
  roof.translate(0, 2.20, 0);
  return roof;
}

// Kitchen Var 1: Timber Smokery Kitchen
function createTimberSmokeryKitchenWallGeo() {
  const parts = [];
  const body = new THREE.BoxGeometry(1.55, 2.20, 1.55); body.translate(0, 1.10, 0); parts.push(body);
  const smokeStack = new THREE.BoxGeometry(0.45, 3.60, 0.45); smokeStack.translate(0.75, 1.80, -0.30); parts.push(smokeStack);
  const prepTable = new THREE.BoxGeometry(0.55, 0.65, 0.75); prepTable.translate(-0.88, 0.325, 0.20); parts.push(prepTable);
  return mergeBufferGeometries(parts);
}
function createTimberSmokeryKitchenRoofGeo() {
  const roof = createPitchedRoofGeometry(1.75, 1.75, 1.30);
  roof.translate(0, 2.20, 0);
  return roof;
}

// 3D Ancient Water Well with Stone Basin, Wooden Posts, and Tiled Roof Canopy
function createWaterWellBaseGeometry() {
  const parts = [];
  // 1. Chiseled Stone Basin / Well Rim (cylindrical base)
  const basin = new THREE.CylinderGeometry(0.58, 0.62, 0.60, 12);
  basin.translate(0, 0.30, 0);
  parts.push(basin);

  // 2. Interior dark water disk
  const water = new THREE.CylinderGeometry(0.44, 0.44, 0.05, 10);
  water.translate(0, 0.45, 0);
  parts.push(water);

  return mergeBufferGeometries(parts);
}

function createWaterWellWoodGeometry() {
  const parts = [];
  // Wooden Support Pillars (Left & Right)
  const postL = new THREE.CylinderGeometry(0.05, 0.05, 2.00, 6);
  postL.translate(-0.44, 1.25, 0);
  parts.push(postL);

  const postR = new THREE.CylinderGeometry(0.05, 0.05, 2.00, 6);
  postR.translate(0.44, 1.25, 0);
  parts.push(postR);

  // Wooden Crossbeam Axle
  const beam = new THREE.CylinderGeometry(0.04, 0.04, 0.96, 6);
  beam.rotateZ(Math.PI / 2);
  beam.translate(0, 2.10, 0);
  parts.push(beam);

  // Suspended Wooden Bucket
  const bucket = new THREE.CylinderGeometry(0.09, 0.07, 0.22, 6);
  bucket.translate(0, 1.10, 0);
  parts.push(bucket);

  return mergeBufferGeometries(parts);
}

function createWaterWellRoofGeometry() {
  const roof = createPitchedRoofGeometry(1.15, 1.05, 0.65);
  roof.translate(0, 2.20, 0);
  return roof;
}

// Bone Ossuary House Walls Geometry (Bone Pillars & Skull Corners)
function createBoneHouseWallGeometry() {
  const parts = [];
  const body = new THREE.BoxGeometry(1.50, 2.20, 1.50);
  body.translate(0, 1.10, 0);
  parts.push(body);

  // 4 Corner Skull & Bone Pillars
  const pillarGeo = new THREE.CylinderGeometry(0.12, 0.14, 2.60, 6);
  const p1 = pillarGeo.clone(); p1.translate(-0.70, 1.30, -0.70); parts.push(p1);
  const p2 = pillarGeo.clone(); p2.translate( 0.70, 1.30, -0.70); parts.push(p2);
  const p3 = pillarGeo.clone(); p3.translate(-0.70, 1.30,  0.70); parts.push(p3);
  const p4 = pillarGeo.clone(); p4.translate( 0.70, 1.30,  0.70); parts.push(p4);

  // Skull corner finials
  const skullGeo = new THREE.SphereGeometry(0.16, 6, 6);
  const sk1 = skullGeo.clone(); sk1.translate(-0.70, 2.75, -0.70); parts.push(sk1);
  const sk2 = skullGeo.clone(); sk2.translate( 0.70, 2.75, -0.70); parts.push(sk2);
  const sk3 = skullGeo.clone(); sk3.translate(-0.70, 2.75,  0.70); parts.push(sk3);
  const sk4 = skullGeo.clone(); sk4.translate( 0.70, 2.75,  0.70); parts.push(sk4);

  return mergeBufferGeometries(parts);
}

// Bone Ossuary House Roof Geometry (Rib Dome & Skull Pinnacle)
function createBoneHouseRoofGeometry() {
  const parts = [];
  // Rib dome roof
  const dome = createPitchedRoofGeometry(1.68, 1.68, 1.35);
  dome.translate(0, 2.20, 0);
  parts.push(dome);

  // Central Top Skull Totem
  const topSkull = new THREE.SphereGeometry(0.20, 6, 6);
  topSkull.translate(0, 2.20 + 1.35 + 0.25, 0);
  parts.push(topSkull);

  const mast = new THREE.CylinderGeometry(0.04, 0.04, 1.00, 5);
  mast.translate(0, 2.20 + 1.35 + 0.70, 0);
  parts.push(mast);

  return mergeBufferGeometries(parts);
}

// Bone Wall Geometry (Rib Cage Palisade with Impaled Skulls)
function createBoneWallGeometry() {
  const parts = [];
  const skirt = new THREE.BoxGeometry(1.02, 0.50, 0.40);
  skirt.translate(0, -0.12, 0);
  parts.push(skirt);

  // Vertical Bone Posts (height 1.85)
  for (let i = -1.5; i <= 1.5; i += 1.0) {
    const bone = new THREE.CylinderGeometry(0.10, 0.12, 1.85, 6);
    bone.translate(i * 0.25, 0.925, 0);
    parts.push(bone);

    // Skulls on top of center posts
    if (Math.abs(i) < 1.0) {
      const skull = new THREE.SphereGeometry(0.14, 6, 6);
      skull.translate(i * 0.25, 1.85 + 0.14, 0);
      parts.push(skull);
    }
  }
  return mergeBufferGeometries(parts);
}

// 3D Water Platform / Stilt Foundation Geometry for Houses & Buildings over water
function createWaterPlatformGeometry() {
  const parts = [];
  const deck = new THREE.BoxGeometry(1.68, 0.12, 1.68);
  deck.translate(0, 0.06, 0);
  parts.push(deck);

  const stilt = new THREE.CylinderGeometry(0.09, 0.09, 1.40, 6);
  const p1 = stilt.clone(); p1.translate(-0.72, -0.64, -0.72); parts.push(p1);
  const p2 = stilt.clone(); p2.translate( 0.72, -0.64, -0.72); parts.push(p2);
  const p3 = stilt.clone(); p3.translate(-0.72, -0.64,  0.72); parts.push(p3);
  const p4 = stilt.clone(); p4.translate( 0.72, -0.64,  0.72); parts.push(p4);

  return mergeBufferGeometries(parts);
}

// Fortified Stone Wall Geometry (Slope-Adaptive Base Skirt + Crenellated Battlements)
function createStoneWallGeometry() {
  const parts = [];
  // 1. Base skirt extending down to anchor into steep ground slopes
  const skirt = new THREE.BoxGeometry(1.02, 0.60, 0.90);
  skirt.translate(0, -0.15, 0);
  parts.push(skirt);

  // 2. Main solid wall body (height = 1.75)
  const body = new THREE.BoxGeometry(1.0, 1.75, 0.82);
  body.translate(0, 0.875, 0);
  parts.push(body);

  // 3. Merlons / Crenellations atop the wall
  const merlon1 = new THREE.BoxGeometry(0.38, 0.45, 0.86);
  merlon1.translate(-0.31, 1.75 + 0.225, 0);
  parts.push(merlon1);

  const merlon2 = new THREE.BoxGeometry(0.38, 0.45, 0.86);
  merlon2.translate(0.31, 1.75 + 0.225, 0);
  parts.push(merlon2);

  return mergeBufferGeometries(parts);
}

// Wooden Palisade Wall Geometry (Pointed Vertical Logs + Anchoring Skirt)
function createWoodPalisadeGeometry() {
  const parts = [];
  const skirt = new THREE.BoxGeometry(1.02, 0.50, 0.40);
  skirt.translate(0, -0.12, 0);
  parts.push(skirt);

  for (let i = -1.5; i <= 1.5; i += 1.0) {
    const log = new THREE.CylinderGeometry(0.11, 0.13, 1.85, 6);
    log.translate(i * 0.24, 0.925, 0);
    parts.push(log);
    const tip = new THREE.ConeGeometry(0.12, 0.35, 6);
    tip.translate(i * 0.24, 1.85 + 0.175, 0);
    parts.push(tip);
  }
  return mergeBufferGeometries(parts);
}

// Mixed Stone Foundation & Wooden Parapet Wall Geometry
function createMixedWallGeometry() {
  const parts = [];
  const skirt = new THREE.BoxGeometry(1.02, 0.50, 0.80);
  skirt.translate(0, -0.12, 0);
  parts.push(skirt);

  // Stone base (height 1.05)
  const stoneBase = new THREE.BoxGeometry(1.0, 1.05, 0.80);
  stoneBase.translate(0, 0.525, 0);
  parts.push(stoneBase);

  // Timber railing & posts
  const beam = new THREE.BoxGeometry(1.02, 0.16, 0.18);
  beam.translate(0, 1.65, 0);
  parts.push(beam);

  const post1 = new THREE.BoxGeometry(0.14, 0.65, 0.20);
  post1.translate(-0.35, 1.40, 0);
  parts.push(post1);

  const post2 = new THREE.BoxGeometry(0.14, 0.65, 0.20);
  post2.translate(0.35, 1.40, 0);
  parts.push(post2);

  return mergeBufferGeometries(parts);
}

// Stage 1: Wall Foundation Trench & Timber Scaffolding
function createWallStage1Geometry() {
  const parts = [];
  const trench = new THREE.BoxGeometry(1.04, 0.30, 0.94);
  trench.translate(0, 0.10, 0);
  parts.push(trench);

  const post = new THREE.BoxGeometry(0.08, 1.25, 0.08);
  const p1 = post.clone(); p1.translate(-0.45, 0.625, -0.40); parts.push(p1);
  const p2 = post.clone(); p2.translate( 0.45, 0.625, -0.40); parts.push(p2);
  const p3 = post.clone(); p3.translate(-0.45, 0.625,  0.40); parts.push(p3);
  const p4 = post.clone(); p4.translate( 0.45, 0.625,  0.40); parts.push(p4);

  return mergeBufferGeometries(parts);
}

// Fortified Wooden & Iron Gatehouse (Closed State)
function createGatehouseClosedGeometry() {
  const parts = [];
  // 1. Left & Right Heavy Timber/Stone Pillars (height = 2.40)
  const pillarGeo = new THREE.BoxGeometry(0.28, 2.40, 0.60);
  const leftPillar = pillarGeo.clone(); leftPillar.translate(-0.38, 1.20, 0); parts.push(leftPillar);
  const rightPillar = pillarGeo.clone(); rightPillar.translate( 0.38, 1.20, 0); parts.push(rightPillar);

  // 2. Top Architrave / Lintel Beam
  const lintel = new THREE.BoxGeometry(1.08, 0.36, 0.64);
  lintel.translate(0, 2.40 + 0.18, 0);
  parts.push(lintel);

  // 3. Merlons atop the Gatehouse
  const m1 = new THREE.BoxGeometry(0.28, 0.35, 0.66); m1.translate(-0.40, 2.76 + 0.175, 0); parts.push(m1);
  const m2 = new THREE.BoxGeometry(0.28, 0.35, 0.66); m2.translate( 0.40, 2.76 + 0.175, 0); parts.push(m2);

  // 4. Closed Double Wooden Doors with Iron Bracing
  const doorGeo = new THREE.BoxGeometry(0.50, 2.30, 0.12);
  doorGeo.translate(0, 1.15, 0);
  parts.push(doorGeo);

  // Iron Cross-brace
  const brace1 = new THREE.BoxGeometry(0.52, 0.10, 0.16); brace1.translate(0, 0.60, 0); parts.push(brace1);
  const brace2 = new THREE.BoxGeometry(0.52, 0.10, 0.16); brace2.translate(0, 1.70, 0); parts.push(brace2);

  return mergeBufferGeometries(parts);
}

// Fortified Wooden & Iron Gatehouse (Open State)
function createGatehouseOpenGeometry() {
  const parts = [];
  // 1. Left & Right Heavy Pillars (height = 2.40)
  const pillarGeo = new THREE.BoxGeometry(0.28, 2.40, 0.60);
  const leftPillar = pillarGeo.clone(); leftPillar.translate(-0.38, 1.20, 0); parts.push(leftPillar);
  const rightPillar = pillarGeo.clone(); rightPillar.translate( 0.38, 1.20, 0); parts.push(rightPillar);

  // 2. Top Architrave / Lintel Beam
  const lintel = new THREE.BoxGeometry(1.08, 0.36, 0.64);
  lintel.translate(0, 2.40 + 0.18, 0);
  parts.push(lintel);

  // 3. Merlons atop the Gatehouse
  const m1 = new THREE.BoxGeometry(0.28, 0.35, 0.66); m1.translate(-0.40, 2.76 + 0.175, 0); parts.push(m1);
  const m2 = new THREE.BoxGeometry(0.28, 0.35, 0.66); m2.translate( 0.40, 2.76 + 0.175, 0); parts.push(m2);

  // 4. Swung-Open Doors folded against the interior pillars
  const doorLeaf = new THREE.BoxGeometry(0.10, 2.25, 0.26);
  const leftDoor = doorLeaf.clone(); leftDoor.translate(-0.24, 1.125, 0.14); parts.push(leftDoor);
  const rightDoor = doorLeaf.clone(); rightDoor.translate( 0.24, 1.125, 0.14); parts.push(rightDoor);

  return mergeBufferGeometries(parts);
}

// Stage 1: Gate Foundation & Post Framing
function createGateStage1Geometry() {
  const parts = [];
  const postGeo = new THREE.BoxGeometry(0.18, 2.00, 0.18);
  const p1 = postGeo.clone(); p1.translate(-0.38, 1.00, 0); parts.push(p1);
  const p2 = postGeo.clone(); p2.translate( 0.38, 1.00, 0); parts.push(p2);
  const cross = new THREE.BoxGeometry(0.94, 0.12, 0.12); cross.translate(0, 1.90, 0); parts.push(cross);
  return mergeBufferGeometries(parts);
}

// Volumetric Felled Wood Log Pile 3D Geometry
function createWoodLogGeometry() {
  const parts = [];
  // Bottom log 1
  const log1 = new THREE.CylinderGeometry(0.12, 0.12, 0.68, 6);
  log1.rotateZ(Math.PI / 2);
  log1.translate(0, 0.12, -0.10);
  parts.push(log1);

  // Bottom log 2
  const log2 = new THREE.CylinderGeometry(0.11, 0.11, 0.64, 6);
  log2.rotateZ(Math.PI / 2);
  log2.translate(0.02, 0.11, 0.11);
  parts.push(log2);

  // Top stacked log 3
  const log3 = new THREE.CylinderGeometry(0.10, 0.10, 0.60, 6);
  log3.rotateZ(Math.PI / 2);
  log3.translate(-0.01, 0.28, 0.01);
  parts.push(log3);

  return mergeBufferGeometries(parts);
}

// Volumetric Chiseled Stone Block / Rubble 3D Geometry
function createStoneItemGeometry() {
  const parts = [];
  const b1 = new THREE.BoxGeometry(0.38, 0.22, 0.32);
  b1.translate(0, 0.11, 0);
  parts.push(b1);

  const b2 = new THREE.BoxGeometry(0.24, 0.16, 0.20);
  b2.translate(0.15, 0.24, -0.05);
  parts.push(b2);

  return mergeBufferGeometries(parts);
}

// Standing Outdoor Wood & Iron Torch Post Geometry
function createStandingTorchGeometry() {
  const parts = [];

  // 1. Wooden Stake Post (penetrates down to -0.2 into ground for solid anchor)
  const post = new THREE.CylinderGeometry(0.045, 0.065, 1.25, 6);
  post.translate(0, 0.425, 0); // Bottom is at y = -0.20, Top is at y = 1.05
  parts.push(post);

  // 2. Iron Top Basket / Ring
  const ironRing = new THREE.CylinderGeometry(0.08, 0.055, 0.16, 6);
  ironRing.translate(0, 0.98, 0);
  parts.push(ironRing);

  return mergeBufferGeometries(parts);
}

// Glowing Dynamic Torch Flame Geometry (Rendered with animated flame shader)
function createStandingTorchFlameGeometry() {
  const parts = [];
  const f1 = new THREE.OctahedronGeometry(0.12);
  f1.translate(0, 1.10, 0);
  parts.push(f1);

  const f2 = new THREE.OctahedronGeometry(0.075);
  f2.translate(0, 1.20, 0);
  parts.push(f2);

  return mergeBufferGeometries(parts);
}

// Unlit Standing Torch Post (Extinguished / No fuel)
function createStandingTorchUnlitGeometry() {
  const parts = [];
  const post = new THREE.CylinderGeometry(0.045, 0.065, 1.25, 6);
  post.translate(0, 0.425, 0);
  parts.push(post);

  const ironRing = new THREE.CylinderGeometry(0.08, 0.055, 0.16, 6);
  ironRing.translate(0, 0.98, 0);
  parts.push(ironRing);

  return mergeBufferGeometries(parts);
}



// Wood Campfire (Cross-Stacked Wood Logs)
function createWoodCampfireGeometry() {
  const parts = [];

  // Bottom Layer (2 Parallel Logs)
  const l1 = new THREE.CylinderGeometry(0.05, 0.05, 0.52, 6);
  l1.rotateZ(Math.PI / 2);
  l1.translate(0, 0.05, -0.12);
  parts.push(l1);

  const l2 = new THREE.CylinderGeometry(0.05, 0.05, 0.52, 6);
  l2.rotateZ(Math.PI / 2);
  l2.translate(0, 0.05, 0.12);
  parts.push(l2);

  // Top Layer (2 Perpendicular Cross Logs)
  const l3 = new THREE.CylinderGeometry(0.045, 0.045, 0.48, 6);
  l3.rotateX(Math.PI / 2);
  l3.translate(-0.10, 0.11, 0);
  parts.push(l3);

  const l4 = new THREE.CylinderGeometry(0.045, 0.045, 0.48, 6);
  l4.rotateX(Math.PI / 2);
  l4.translate(0.10, 0.11, 0);
  parts.push(l4);

  return mergeBufferGeometries(parts);
}

// Glowing Campfire Flame Geometry (Rendered when isLit === true)
function createCampfireFlameGeometry() {
  const parts = [];
  const f1 = new THREE.OctahedronGeometry(0.18);
  f1.translate(0, 0.22, 0);
  parts.push(f1);

  const f2 = new THREE.OctahedronGeometry(0.12);
  f2.translate(0, 0.34, 0);
  parts.push(f2);

  return mergeBufferGeometries(parts);
}

// ---------------------------------------------------------------------------
// Texture-Derived Normal Map Generator (Pixel-Perfect Alignment with Tile Art)
// ---------------------------------------------------------------------------
const normalMapCache = new Map();

export function createNormalMapFromTexture(skinName, intensity = 1.6) {
  const cacheKey = `${skinName}_${intensity}`;
  if (normalMapCache.has(cacheKey)) return normalMapCache.get(cacheKey);

  const clean = (skinName || "").toLowerCase().replace(/\\/g, "/");
  const base = clean.split("/").pop();

  let img = rawImages.get(base) || rawImages.get(clean);
  if (!img) {
    const baseNoExt = base.replace(/\.png$/, "");
    for (const [k, v] of rawImages.entries()) {
      if (k.includes(baseNoExt)) {
        img = v;
        break;
      }
    }
  }

  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  const heightMap = new Float32Array(size * size);

  if (img && img.naturalWidth > 0) {
    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = size;
    tempCanvas.height = size;
    const tempCtx = tempCanvas.getContext("2d");
    tempCtx.drawImage(img, 0, 0, size, size);
    const srcData = tempCtx.getImageData(0, 0, size, size).data;

    for (let i = 0; i < size * size; i++) {
      const r = srcData[i * 4];
      const g = srcData[i * 4 + 1];
      const b = srcData[i * 4 + 2];
      const a = srcData[i * 4 + 3] / 255.0;
      // Perceptual luminance height from the actual sprite pixels
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255.0;
      heightMap[i] = lum * a;
    }
  } else {
    // Organic subtle procedural height fallback for non-textured tiles
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        heightMap[y * size + x] = 0.5 + 0.25 * Math.sin(x * 1.8 + Math.sin(y * 1.2) * 2.0);
      }
    }
  }

  // 3x3 Sobel filter across sprite pixels for accurate surface relief
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const dX = (
        (heightMap[ym * size + xp] - heightMap[ym * size + xm]) * 1.0 +
        (heightMap[y  * size + xp] - heightMap[y  * size + xm]) * 2.0 +
        (heightMap[yp * size + xp] - heightMap[yp * size + xm]) * 1.0
      ) * (intensity / 4.0);

      const dY = (
        (heightMap[yp * size + xm] - heightMap[ym * size + xm]) * 1.0 +
        (heightMap[yp * size + x ] - heightMap[ym * size + x ]) * 2.0 +
        (heightMap[yp * size + xp] - heightMap[yp * size + xp]) * 1.0
      ) * (intensity / 4.0);

      let nx = -dX;
      let ny = -dY;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      nz /= len;

      const r = Math.round((nx * 0.5 + 0.5) * 255);
      const g = Math.round((ny * 0.5 + 0.5) * 255);
      const b = Math.round((nz * 0.5 + 0.5) * 255);

      const idx = (y * size + x) * 4;
      data[idx + 0] = Math.min(255, r);
      data[idx + 1] = Math.min(255, g);
      data[idx + 2] = Math.min(255, b);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  applyTextureAnisotropy(tex);
  normalMapCache.set(cacheKey, tex);
  return tex;
}

// ---------------------------------------------------------------------------
// Non-Repetitive Pixelated Water Normal Map Generator (1P & 3P Aquatic Waves)
// ---------------------------------------------------------------------------
function generateWaterNormalMap(intensity = 1.6) {
  const size = 96;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  const heightMap = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;

      // Multi-octave prime wave harmonics for rich, non-repetitive organic water ripples
      const w1 = Math.sin(u * 2.0 + v * 1.0);
      const w2 = Math.cos(u * 3.0 - v * 2.0 + 1.2);
      const w3 = Math.sin(u * 5.0 + v * 4.0 + 2.5);
      const w4 = Math.cos(u * 7.0 - v * 5.0 + 0.8);
      const w5 = Math.sin((u + v) * 4.0 + Math.sin(u * 3.0) * 1.5);

      const h = 0.5 + 0.20 * w1 + 0.15 * w2 + 0.10 * w3 + 0.08 * w4 + 0.12 * w5;
      heightMap[y * size + x] = h;
    }
  }

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const dX = (heightMap[y * size + xp] - heightMap[y * size + xm]) * intensity;
      const dY = (heightMap[yp * size + x] - heightMap[ym * size + x]) * intensity;

      let nx = -dX;
      let ny = -dY;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (y * size + x) * 4;
      data[idx + 0] = Math.round((nx * 0.5 + 0.5)*255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5)*255);
      data[idx + 2] = Math.round((nz * 0.5 + 0.5)*255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  applyTextureAnisotropy(tex);
  return tex;
}

// ---------------------------------------------------------------------------
// Procedural Pixelated Terrain Normal Map Generator (Grass & Sand)
// ---------------------------------------------------------------------------
function generateProceduralTerrainNormalMap(type, intensity = 0.45) {
  const size = type === "grass" || type === "sand" ? 128 : 32;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  const heightMap = new Float32Array(size * size);

  const hash=(px,py)=>{let h=Math.imul(px^Math.imul(py,374761393),668265263);h=Math.imul(h^(h>>>13),1274126177)>>>0;return h/0xffffffff;};
  const noise=(x,y,cells)=>{
    const gx=x/size*cells,gy=y/size*cells,ix=Math.floor(gx),iy=Math.floor(gy),fx=gx-ix,fy=gy-iy;
    const smooth=t=>t*t*(3-2*t),sx=smooth(fx),sy=smooth(fy),wrap=n=>(n%cells+cells)%cells;
    const a=hash(wrap(ix),wrap(iy)),b=hash(wrap(ix+1),wrap(iy)),c=hash(wrap(ix),wrap(iy+1)),d=hash(wrap(ix+1),wrap(iy+1));
    return (a+(b-a)*sx)*(1-sy)+(c+(d-c)*sx)*sy;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let h = 0.5;
      if (type === "grass") {
        h = 0.5 +(noise(x,y,4)-.5)*.20+(noise(x,y,11)-.5)*.13+(noise(x,y,23)-.5)*.08+(noise(x,y,37)-.5)*.04;
      } else if (type === "sand") {
        h = 0.5 +(noise(x,y,3)-.5)*.17+(noise(x,y,9)-.5)*.11+(noise(x,y,21)-.5)*.06+(noise(x,y,37)-.5)*.03;
      }
      heightMap[y * size + x] = h;
    }
  }

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const dX = (heightMap[y * size + xp] - heightMap[y * size + xm]) * (intensity * 1.0);
      const dY = (heightMap[yp * size + x] - heightMap[ym * size + x]) * (intensity * 1.0);

      let nx = -dX;
      let ny = -dY;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      nz /= len;

      const r = Math.round((nx * 0.5 + 0.5) * 255);
      const g = Math.round((ny * 0.5 + 0.5) * 255);
      const b = Math.round((nz * 0.5 + 0.5) * 255);

      const idx = (y * size + x) * 4;
      data[idx + 0] = Math.min(255, Math.max(0, r));
      data[idx + 1] = Math.min(255, Math.max(0, g));
      data[idx + 2] = Math.min(255, Math.max(0, b));
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if(type==="grass"||type==="sand"){
    tex.repeat.set(.125,.125);
    tex.magFilter=THREE.LinearFilter;
    tex.minFilter=THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps=true;
  }else{
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
  }
  applyTextureAnisotropy(tex);
  return tex;
}

function createCaribbeanGrassTexture() {
  const size = 256, canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d"), image = ctx.createImageData(size, size), data = image.data;
  const hash = (x, y) => {
    let value = Math.imul(x ^ Math.imul(y, 374761393), 668265263);
    value = Math.imul(value ^ (value >>> 13), 1274126177) >>> 0;
    return value / 0xffffffff;
  };
  const noise = (x, y, cells) => {
    const gx = x / size * cells, gy = y / size * cells, ix = Math.floor(gx), iy = Math.floor(gy);
    const fx = gx - ix, fy = gy - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const wrap = value => (value % cells + cells) % cells;
    const a = hash(wrap(ix), wrap(iy)), b = hash(wrap(ix + 1), wrap(iy)), c = hash(wrap(ix), wrap(iy + 1)), d = hash(wrap(ix + 1), wrap(iy + 1));
    return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
  };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const broad = noise(x, y, 3), patch = noise(x, y, 8), grain = noise(x, y, 21);
    const tone = Math.max(0, Math.min(1, broad * .58 + patch * .37 + grain * .05));
    const i = (y * size + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = 190 + tone * 58;
    data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  // Short overlapping tufts remain legible after mip filtering. The neutral
  // value texture leaves hue to the world palette and keeps earth brown.
  for(let i=0;i<1200;i++){
    const x=hash(i+91,17)*size,y=hash(i+37,83)*size,length=2+hash(i+7,211)*6;
    const angle=hash(i+41,23)*Math.PI*2,dx=Math.cos(angle)*length,dy=Math.sin(angle)*length;
    ctx.strokeStyle="rgba(45,45,45,.15)";ctx.lineWidth=2.4;
    for(const ox of [-size,0,size])for(const oy of [-size,0,size]){
      if(x+ox+9<0||x+ox-9>size||y+oy+9<0||y+oy-9>size)continue;
      ctx.beginPath();ctx.moveTo(x+ox,y+oy);ctx.quadraticCurveTo(x+ox+dx*.5,y+oy+dy*.4,x+ox+dx,y+oy+dy);ctx.stroke();
      ctx.strokeStyle=i%3?"rgba(255,255,255,.42)":"rgba(250,250,250,.20)";ctx.lineWidth=.8;
      for(let leaf=-1;leaf<=1;leaf++){
        ctx.beginPath();ctx.moveTo(x+ox,y+oy);ctx.quadraticCurveTo(x+ox+dx*.45-dy*leaf*.23,y+oy+dy*.45+dx*leaf*.23,x+ox+dx-dy*leaf*.30,y+oy+dy+dx*leaf*.30);ctx.stroke();
      }
      ctx.strokeStyle="rgba(45,45,45,.15)";ctx.lineWidth=2.4;
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.colorSpace = THREE.SRGBColorSpace;
  applyTextureAnisotropy(texture);
  return texture;
}

// ---------------------------------------------------------------------------
// Foliage & Plant Pixelated Normal Map Generator (Oak, Pine, Cactus)
// ---------------------------------------------------------------------------
function generateProceduralFoliageNormalMap(type, intensity = 1.6) {
  const size = 96;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  const heightMap = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let h = 0.5;
      if (type === "oak") {
        const l1 = Math.sin(x * 0.8 + Math.cos(y * 0.9) * 1.5);
        const l2 = Math.cos(x * 1.4 - y * 1.1);
        const l3 = Math.sin((x + y) * 2.1);
        h = 0.5 + 0.3 * l1 + 0.15 * l2 + 0.1 * l3;
      } else if (type === "pine") {
        const n1 = Math.sin(y * 2.8 + (x % 4) * 0.7);
        const n2 = Math.cos(x * 3.2);
        h = 0.5 + 0.35 * n1 + 0.15 * n2;
      } else if (type === "cactus") {
        const rib = Math.sin((x / size) * Math.PI * 8);
        const spine = ((x % 12 === 0) && (y % 18 === 0)) ? 0.9 : 0.0;
        h = 0.5 + 0.4 * rib + spine;
      }
      heightMap[y * size + x] = h;
    }
  }

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const dX = (heightMap[y * size + xp] - heightMap[y * size + xm]) * (intensity * 1.8);
      const dY = (heightMap[yp * size + x] - heightMap[ym * size + x]) * (intensity * 1.8);

      let nx = -dX;
      let ny = -dY;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      nz /= len;

      const r = Math.round((nx * 0.5 + 0.5) * 255);
      const g = Math.round((ny * 0.5 + 0.5) * 255);
      const b = Math.round((nz * 0.5 + 0.5) * 255);

      const idx = (y * size + x) * 4;
      data[idx + 0] = Math.min(255, r);
      data[idx + 1] = Math.min(255, g);
      data[idx + 2] = Math.min(255, b);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  applyTextureAnisotropy(tex);
  return tex;
}

// ---------------------------------------------------------------------------
// Heavy-Dithered Pixel Art Celestial Texture Generator (Sun & Moon)
// ---------------------------------------------------------------------------
function createDitheredCelestialTexture(type) {
  const size = 32;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  // 4x4 Bayer Dither Matrix
  const bayer4x4 = [
     0/16,  8/16,  2/16, 10/16,
    12/16,  4/16, 14/16,  6/16,
     3/16, 11/16,  1/16,  9/16,
    15/16,  7/16, 13/16,  5/16
  ];

  const cx = 15.5;
  const cy = 15.5;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);
      const bayerVal = bayer4x4[(y % 4) * 4 + (x % 4)];
      const idx = (y * size + x) * 4;

      if (type === "sun") {
        if (dist <= 4.2) {
          // Semi-translucent dithered sun core
          data[idx + 0] = 255;
          data[idx + 1] = 255;
          data[idx + 2] = 215;
          data[idx + 3] = (bayerVal < 0.82) ? 225 : 0;
        } else if (dist <= 7.0) {
          // Dithered golden rim
          const alpha = 0.85 * (1.0 - (dist - 4.2) / 2.8);
          if (alpha > bayerVal) {
            data[idx + 0] = 255;
            data[idx + 1] = 195;
            data[idx + 2] = 35;
            data[idx + 3] = 190;
          } else {
            data[idx + 3] = 0;
          }
        } else if (dist <= 15.5) {
          // Broad heavy dithered corona
          const alpha = 0.65 * (1.0 - (dist - 7.0) / 8.5);
          if (alpha > bayerVal) {
            data[idx + 0] = 255;
            data[idx + 1] = Math.floor(100 + alpha * 110);
            data[idx + 2] = 0;
            data[idx + 3] = 140;
          } else {
            data[idx + 3] = 0;
          }
        } else {
          data[idx + 3] = 0;
        }
      } else if (type === "moon") {
        if (dist <= 4.0) {
          const isCrater = ((x === 14 && y === 14) || (x === 16 && y === 16) || (x === 15 && y === 17));
          if (isCrater) {
            data[idx + 0] = 140;
            data[idx + 1] = 165;
            data[idx + 2] = 205;
            data[idx + 3] = (bayerVal < 0.70) ? 190 : 0;
          } else {
            data[idx + 0] = 225;
            data[idx + 1] = 238;
            data[idx + 2] = 255;
            data[idx + 3] = (bayerVal < 0.82) ? 210 : 0;
          }
        } else if (dist <= 6.8) {
          const alpha = 0.80 * (1.0 - (dist - 4.0) / 2.8);
          if (alpha > bayerVal) {
            data[idx + 0] = 150;
            data[idx + 1] = 185;
            data[idx + 2] = 240;
            data[idx + 3] = 175;
          } else {
            data[idx + 3] = 0;
          }
        } else if (dist <= 15.0) {
          const alpha = 0.55 * (1.0 - (dist - 6.8) / 8.2);
          if (alpha > bayerVal) {
            data[idx + 0] = 90;
            data[idx + 1] = 145;
            data[idx + 2] = 235;
            data[idx + 3] = 120;
          } else {
            data[idx + 3] = 0;
          }
        } else {
          data[idx + 3] = 0;
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  applyTextureAnisotropy(tex);
  return tex;
}

// ---------------------------------------------------------------------------
// Heavy-Dithered Pixel Art God Rays / Crepuscular Streaks Generator
// ---------------------------------------------------------------------------
function createDitheredGodRaysTexture(type = "sun") {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  const bayer4x4 = [
     0/16,  8/16,  2/16, 10/16,
    12/16,  4/16, 14/16,  6/16,
     3/16, 11/16,  1/16,  9/16,
    15/16,  7/16, 13/16,  5/16
  ];

  const cx = 31.5;
  const cy = 31.5;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      const bayerVal = bayer4x4[(y % 4) * 4 + (x % 4)];
      const idx = (y * size + x) * 4;

      if (dist > 2.0 && dist <= 31.5) {
        // 8 radiating crepuscular light streaks with organic harmonic modulations
        const beamPattern = Math.pow(Math.max(0.0, Math.cos(angle * 4.0 + 0.2)), 2.5) * 0.65 +
                            Math.pow(Math.max(0.0, Math.sin(angle * 6.0 - 0.4)), 3.0) * 0.45;
        const radialFalloff = Math.max(0.0, 1.0 - (dist - 2.0) / 29.5);
        const alpha = beamPattern * radialFalloff * 0.85;

        if (alpha > bayerVal) {
          if (type === "sun") {
            data[idx + 0] = 255;
            data[idx + 1] = Math.floor(180 + alpha * 70);
            data[idx + 2] = 40;
            data[idx + 3] = Math.floor(alpha * 190);
          } else {
            data[idx + 0] = 120;
            data[idx + 1] = 175;
            data[idx + 2] = 255;
            data[idx + 3] = Math.floor(alpha * 160);
          }
        } else {
          data[idx + 3] = 0;
        }
      } else {
        data[idx + 3] = 0;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  applyTextureAnisotropy(tex);
  return tex;
}

// ---------------------------------------------------------------------------
// Heavy-Dithered Pixel Art Lens Flare Optical Element Generator
// ---------------------------------------------------------------------------
function createDitheredLensFlareTexture(variant = 0) {
  const size = 32;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  const bayer4x4 = [
     0/16,  8/16,  2/16, 10/16,
    12/16,  4/16, 14/16,  6/16,
     3/16, 11/16,  1/16,  9/16,
    15/16,  7/16, 13/16,  5/16
  ];

  const cx = 15.5;
  const cy = 15.5;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);
      const bayerVal = bayer4x4[(y % 4) * 4 + (x % 4)];
      const idx = (y * size + x) * 4;

      if (variant === 0) {
        // Discreet Hexagonal Aperture Flare Disk
        const angle = Math.atan2(dy, dx);
        const hexR = dist * (Math.cos((((angle % (Math.PI / 3)) + (Math.PI / 3)) % (Math.PI / 3)) - Math.PI / 6));
        if (hexR <= 8.5) {
          const alpha = 0.32 * (1.0 - hexR / 8.5);
          if (alpha > bayerVal) {
            data[idx + 0] = 235;
            data[idx + 1] = 160;
            data[idx + 2] = 50;
            data[idx + 3] = 70;
          }
        }
      } else if (variant === 1) {
        // Discreet Pixel Ring Halo
        if (dist >= 5.5 && dist <= 10.5) {
          const ringDist = Math.abs(dist - 8.0);
          const alpha = 0.35 * (1.0 - ringDist / 2.5);
          if (alpha > bayerVal) {
            data[idx + 0] = 90;
            data[idx + 1] = 180;
            data[idx + 2] = 245;
            data[idx + 3] = 75;
          }
        }
      } else {
        // Discreet Anamorphic Star Burst
        if (dist <= 9.0) {
          const alpha = 0.28 * (1.0 - dist / 9.0);
          if (alpha > bayerVal) {
            data[idx + 0] = 245;
            data[idx + 1] = 210;
            data[idx + 2] = 100;
            data[idx + 3] = 60;
          }
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  applyTextureAnisotropy(tex);
  return tex;
}

// ---------------------------------------------------------------------------
// Dynamic Realistic Flame Shader Material (1P & 3P Modes)
// ---------------------------------------------------------------------------
export function createRealisticFlameMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0.0 },
      uCoreColor: { value: new THREE.Color(0xffffdd) },
      uMidColor: { value: new THREE.Color(0xff8811) },
      uEdgeColor: { value: new THREE.Color(0xcc1100) },
      uSmokeColor: { value: new THREE.Color(0x220500) }
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vNoise;

      void main() {
        vUv = uv;
        vec3 pos = position;

        float h = clamp(pos.y, 0.0, 1.5);
        float sway = sin(uTime * 12.0 + pos.y * 6.0) * 0.12 * h;
        float flutter = cos(uTime * 18.0 + pos.x * 8.0) * 0.08 * h;

        pos.x += sway;
        pos.z += flutter;
        pos.xz *= (1.0 - h * 0.45);

        vec4 worldInst = vec4(pos, 1.0);
        #ifdef USE_INSTANCING
          worldInst = instanceMatrix * worldInst;
        #endif

        vNoise = sway;
        gl_Position = projectionMatrix * viewMatrix * worldInst;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uCoreColor;
      uniform vec3 uMidColor;
      uniform vec3 uEdgeColor;
      uniform vec3 uSmokeColor;
      varying vec2 vUv;
      varying float vNoise;

      void main() {
        vec2 uv = vUv;
        float t = uTime * 6.0;

        float n1 = sin(uv.x * 12.0 + sin(uv.y * 14.0 - t * 1.5) * 4.0);
        float n2 = cos(uv.x * 20.0 - uv.y * 18.0 + t * 2.0);
        float noise = (n1 + n2) * 0.25;

        float centerDist = abs(uv.x - 0.5) * 2.0;
        float shape = (1.0 - centerDist) * (1.0 - uv.y * 0.85) + noise * (1.0 - uv.y);

        if (shape < 0.15) discard;

        vec3 col = uCoreColor;
        if (uv.y > 0.25) {
          float blend1 = smoothstep(0.25, 0.65, uv.y);
          col = mix(uCoreColor, uMidColor, blend1);
        }
        if (uv.y > 0.60) {
          float blend2 = smoothstep(0.60, 0.95, uv.y);
          col = mix(col, uEdgeColor, blend2);
        }
        if (uv.y > 0.90) {
          float blend3 = smoothstep(0.90, 1.0, uv.y);
          col = mix(col, uSmokeColor, blend3);
        }

        float alpha = clamp(shape * 1.8 * (1.0 - uv.y * 0.4), 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
}

// ---------------------------------------------------------------------------
// Main RCT 3D Renderer Class (Volumetric 3D Models + Shaded Terrain)
// ---------------------------------------------------------------------------

export class RCT3DRenderer {
  constructor(container) {
    this.mapWidth=MAP_WIDTH;this.mapHeight=MAP_HEIGHT;
    this.container = container;
    this.width = container.clientWidth || window.innerWidth;
    this.height = container.clientHeight || window.innerHeight;
    this.scaleFactor = 0.5; // Defaults directly to 50% Retro Pixel Mode

    // 1. Scene & Pure Black Void Background
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x000000);

    // 2. Fixed Isometric Camera (No Rotation - Locked 45 deg)
    const aspect = this.width / this.height;
    const viewSize = 30;
    this.camera = new THREE.OrthographicCamera(
      -viewSize * aspect,
      viewSize * aspect,
      viewSize,
      -viewSize,
      -300,
      600
    );

    this.fixedRotationY = Math.PI / 4;
    this.currentRotationY = Math.PI / 4;
    this.isometricAngleX = Math.atan(1 / Math.SQRT2); // 35.264°

    this.camX = 512.0;
    this.camY = 512.0;
    this.zoom = 1.2;
    this.selectedEntityId = -1;
    this.outlinedEntityId = -1;
    this.waterTime = 0;
    this.flameTime = 0;
    this.weatherWetnessUniform={value:0};
    this.isPaused = false;
    this.targetTps = 60;

    // 2.1 First-Person & Third-Person Perspective Cameras & Free Orbital Look
    this.isFirstPersonMode = false;
    this.isThirdPersonMode = false;
    this.fpCamera = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000);
    this.freeCamFov = this.fpCamera.fov;
    this.tpCameraPosition = new THREE.Vector3();
    this.tpCameraTarget = new THREE.Vector3();
    this.tpDesiredPosition = new THREE.Vector3();
    this.tpDesiredTarget = new THREE.Vector3();
    this.tpCameraInitialized = false;
    this.tpCameraAnglesInitialized = false;
    this.tpCameraYaw = 0;
    this.tpCameraPitch = 0;
    this.fpYaw = 0; // Horizontal rotation radians
    this.fpPitch = 0; // Vertical pitch radians
    this.fpEntityId = null;
    this.followCharacterId = null;
    this.freeCamX = this.camX;
    this.freeCamY = 14;
    this.freeCamZ = this.camY;
    this.tpDistance = 4.5; // Third-person orbital distance
    this.tpMinDistance = 1.2;
    this.tpMaxDistance = 24.0;
    this.fpAutoCam = false; // Auto-cam for 1P mode (optional, user-toggled)
    this.lastTargetPosX = null;
    this.lastTargetPosZ = null;

    // Temporary Colors for Lerping
    this.tempColor1 = new THREE.Color();
    this.tempColor2 = new THREE.Color();

    // Wireframe Mode: 0 = OFF, 1 = GRID (RCT Dark Quad Lines), 2 = FULL
    this.wireframeMode = 0;
    this.shadowsEnabled = true;
    this.mobilePerformanceMode = false;
    this.maxPresentationDpr = 2;
    this.renderFullWorld = false;
    this.lastBuiltFullWorld = false;
    this.terrainChunkSize = 32;
    this.terrainChunks = new Map();
    this._terrainTransitionMaterials=new WeakMap();
    this.visibleTerrainChunkKeys = new Set();
    this._terrainHasLocalInvalidation = false;

    // Current Rendered Terrain Bounds
    this.renderedMinTx = 0;
    this.renderedMaxTx = 0;
    this.renderedMinTy = 0;
    this.renderedMaxTy = 0;
    this.lastBuiltCamTileX = -9999;
    this.lastBuiltCamTileY = -9999;
    this.lastBuiltZoom = -9999;
    this.lastVisionZoneX = -9999;
    this.lastVisionZoneY = -9999;
    this.lastVisionKnownCount = 0;

    // 3. WebGL Renderer with Optional Downscaling
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    this.renderer.shadowMap.enabled = this.shadowsEnabled;
    // Static city geometry and citizen meshes do not need a new shadow map on
    // every display frame. Refresh it at a low cadence to reduce repeated
    // shadow-pass work on slower GPUs.
    this.renderer.shadowMap.autoUpdate = false;
    this._lastShadowRefreshAt = -Infinity;
    this._shadowFramesSinceRefresh = 0;
    this._lastShadowRefreshCamX = NaN;
    this._lastShadowRefreshCamY = NaN;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; // High quality smooth shadows
    this.renderer.setClearColor(0xdde8f5, 1.0);

    // 3.1 Post-Processing Pipeline (Ambient Occlusion, Depth of Field, Chromatic Aberration & Atmospheric Lens)
    this.postEffectsEnabled = true;
    this.renderTarget = new THREE.WebGLRenderTarget(Math.max(160, Math.floor(this.width * this.scaleFactor)), Math.max(120, Math.floor(this.height * this.scaleFactor)), {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      depthBuffer: true
    });
    this.renderTarget.depthTexture = new THREE.DepthTexture();
    this.renderTarget.depthTexture.format = THREE.DepthFormat;
    this.renderTarget.depthTexture.type = THREE.UnsignedIntType;

    this.postScene = new THREE.Scene();
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.postMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: this.renderTarget.texture },
        tDepth: { value: this.renderTarget.depthTexture },
        uChroma: { value: 1.0 },
        uDofStrength: { value: 1.0 },
        uAoEnabled: { value: 1.0 },
        uAoType: { value: 2 }, // 0 = CONTACT, 1 = CREVICE, 2 = SSAO, 3 = DEEP
        uAoIntensity: { value: 1.0 },
        uAoMaxRadius: { value: 36.0 },
        uBrightness: { value: 1.0 },
        uContrast: { value: 1.0 },
        uSaturation: { value: 1.0 },
        uBayerEnabled: { value: 0.0 },
        uAlpha: { value: 1.0 },
        uCameraNear: { value: 0.1 },
        uCameraFar: { value: 1000.0 },
        uResolution: { value: new THREE.Vector2(800, 600) }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform sampler2D tDepth;
        uniform float uChroma;
        uniform float uDofStrength;
        uniform float uAoEnabled;
        uniform int uAoType;
        uniform float uAoIntensity;
        uniform float uAoMaxRadius;
        uniform float uBrightness;
        uniform float uContrast;
        uniform float uSaturation;
        uniform float uBayerEnabled;
        uniform float uAlpha;
        uniform float uCameraNear;
        uniform float uCameraFar;
        uniform vec2 uResolution;
        varying vec2 vUv;

        float readLinearDepth(vec2 coord) {
          float depth = texture2D(tDepth, coord).x;
          if (depth >= 1.0) return uCameraFar;
          float z_ndc = depth * 2.0 - 1.0;
          return (2.0 * uCameraNear * uCameraFar) / (uCameraFar + uCameraNear - z_ndc * (uCameraFar - uCameraNear));
        }

        // Non-repeating screen-space noise avoids Bayer's visible 4x4 bands in SSAO.
        float interleavedGradientNoise(vec2 p) {
          return fract(52.9829189 * fract(0.06711056 * p.x + 0.00583715 * p.y));
        }

        float getPostBayer4x4(vec2 p) {
          vec2 m = mod(floor(p), 4.0);
          int x = int(m.x), y = int(m.y);
          if (y == 0) { if (x == 0) return 0.0/16.0; if (x == 1) return 8.0/16.0; if (x == 2) return 2.0/16.0; return 10.0/16.0; }
          if (y == 1) { if (x == 0) return 12.0/16.0; if (x == 1) return 4.0/16.0; if (x == 2) return 14.0/16.0; return 6.0/16.0; }
          if (y == 2) { if (x == 0) return 3.0/16.0; if (x == 1) return 11.0/16.0; if (x == 2) return 1.0/16.0; return 9.0/16.0; }
          if (x == 0) return 15.0/16.0; if (x == 1) return 7.0/16.0; if (x == 2) return 13.0/16.0; return 5.0/16.0;
        }

        float calculateAO(vec2 uv, float centerDepth) {
          if (centerDepth >= (uCameraFar * 0.95) || centerDepth < 0.05) return 1.0;

          // AO radius scaled by distance & AO type
          float baseRadius = 3.5;
          if (uAoType == 0) baseRadius = 1.8;       // CONTACT (Tight contact shadows around feet/bases)
          else if (uAoType == 1) baseRadius = 3.8;  // CREVICE (Foundations and wall crevices)
          else if (uAoType == 2) baseRadius = 7.0;  // SSAO (Balanced screen-space ambient occlusion)
          else if (uAoType == 3) baseRadius = 11.5; // DEEP (Deep ambient room and landscape occlusion)

          vec2 texel = 1.0 / max(uResolution, vec2(160.0, 120.0));
          float projRadius = clamp((baseRadius * 18.0) / max(centerDepth, 0.8), 1.5, uAoMaxRadius);

          float noise = interleavedGradientNoise(gl_FragCoord.xy);
          float angleBase = noise * 6.2831853;

          float occlusion = 0.0;
          const int TAPS = 8;

          for (int i = 0; i < TAPS; i++) {
            float fi = float(i);
            float angle = angleBase + fi * 2.3999632;
            float rNorm = (fi + 0.5) / float(TAPS);
            float dist = rNorm * projRadius;
            vec2 offset = vec2(cos(angle), sin(angle)) * dist * texel;

            float sampleDepth = readLinearDepth(uv + offset);
            float depthDelta = centerDepth - sampleDepth;

            float maxRange = clamp(centerDepth * 0.16 + 0.40, 0.20, 5.5);
            if (depthDelta > 0.02 && depthDelta < maxRange) {
              float weight = 1.0 - (depthDelta / maxRange);
              occlusion += weight * weight;
            }
          }

          occlusion = clamp(occlusion / float(TAPS), 0.0, 1.0);
          float ao = 1.0 - (occlusion * uAoIntensity);
          float distanceFade = smoothstep(12.0, 40.0, centerDepth);
          ao = mix(ao, 1.0, distanceFade);
          return clamp(ao, 0.0, 1.0);
        }

        void main() {
          vec2 uv = vUv;
          vec2 center = uv - 0.5;
          float dist = dot(center, center);

          // Chromatic aberration (RGB fringe towards screen edge)
          float chromaOffset = dist * (uChroma * 0.014);
          vec4 centerColor = texture2D(tDiffuse, uv);
          float r = centerColor.r;
          float b = centerColor.b;
          if (chromaOffset != 0.0) {
            r = texture2D(tDiffuse, uv + center * chromaOffset).r;
            b = texture2D(tDiffuse, uv - center * chromaOffset).b;
          }
          float g = centerColor.g;

          float a = centerColor.a;
          vec3 baseColor = vec3(r, g, b);

          // Ambient Occlusion Shading
          float ao = 1.0;
          if (uAoEnabled > 0.5 && uAoIntensity > 0.01) {
            float centerLinearZ = readLinearDepth(uv);
            ao = calculateAO(uv, centerLinearZ);
            baseColor *= ao;
          }

          // Multi-tap Golden-Angle Bokeh Depth of Field
          float blend = smoothstep(0.04, 0.38, dist);
          if (uDofStrength > 0.001 && blend > 0.0) {
            float blur = dist * uDofStrength * 0.0065;
            vec4 blurCol = vec4(0.0);
            // 8-tap circular bokeh disk
            blurCol += texture2D(tDiffuse, uv + vec2(-0.707, -0.707) * blur);
            blurCol += texture2D(tDiffuse, uv + vec2( 0.707, -0.707) * blur);
            blurCol += texture2D(tDiffuse, uv + vec2(-0.707,  0.707) * blur);
            blurCol += texture2D(tDiffuse, uv + vec2( 0.707,  0.707) * blur);
            blurCol += texture2D(tDiffuse, uv + vec2( 0.0,    -1.0)   * blur);
            blurCol += texture2D(tDiffuse, uv + vec2( 0.0,     1.0)   * blur);
            blurCol += texture2D(tDiffuse, uv + vec2(-1.0,     0.0)   * blur);
            blurCol += texture2D(tDiffuse, uv + vec2( 1.0,     0.0)   * blur);
            blurCol *= 0.125;

            // AO depends on the center pixel, so the same value also applies
            // to the blurred sample without repeating its depth taps.
            blurCol.rgb *= ao;

            vec3 finalCol = mix(baseColor, blurCol.rgb, blend * 0.65);
            // Apply Contrast and Brightness calibration
            finalCol = (finalCol - 0.5) * uContrast + 0.5;
            finalCol = max(finalCol * uBrightness, 0.0);
            float luminance = dot(finalCol, vec3(0.2126, 0.7152, 0.0722));
            finalCol = mix(vec3(luminance), finalCol, uSaturation);
            gl_FragColor = vec4(finalCol, a * uAlpha);
          } else {
            vec3 finalCol = (baseColor - 0.5) * uContrast + 0.5;
            finalCol = max(finalCol * uBrightness, 0.0);
            float luminance = dot(finalCol, vec3(0.2126, 0.7152, 0.0722));
            finalCol = mix(vec3(luminance), finalCol, uSaturation);
            gl_FragColor = vec4(finalCol, a * uAlpha);
          }
          // In 3P and freecam, apply a single restrained Bayer pass after
          // scaling the render target so the pattern stays at display-pixel size.
          if (uBayerEnabled > 0.5) {
            float luma = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));
            float bayer = (getPostBayer4x4(gl_FragCoord.xy) - 0.5) * 0.32;
            float steppedLuma = floor(luma * 32.0 + bayer + 0.5) / 32.0;
            float lumaShift = (steppedLuma - luma) * 0.55;
            gl_FragColor.rgb = max(gl_FragColor.rgb + vec3(lumaShift), 0.0);
          }
          // The render target is linear. Convert it once to display color,
          // matching the direct render output.
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
      depthTest: false,
      depthWrite: false,
      toneMapped: true
    });
    const postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMaterial);
    this.postScene.add(postQuad);

    // Keep the final low-resolution image intact when presenting on dense screens.
    this.presentationTarget = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: true
    });
    this.presentationScene = new THREE.Scene();
    this.presentationMaterial = new THREE.ShaderMaterial({
      uniforms: { tImage: { value: this.presentationTarget.texture } },
      vertexShader: `varying vec2 vUv;
        void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `uniform sampler2D tImage; varying vec2 vUv;
        void main() { gl_FragColor = texture2D(tImage, vUv); }`,
      depthTest: false,
      depthWrite: false,
      toneMapped: false
    });
    this.presentationScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.presentationMaterial));
    this.updateRendererResolution();

    const canvasDom = this.renderer.domElement;
    canvasDom.style.width = "100%";
    canvasDom.style.height = "100%";
    this.container.appendChild(canvasDom);

    // 4. Directional Sun & Ambient Lighting
    this.ambientLight = new THREE.AmbientLight(0xdde8f5, 0.90);
    this.scene.add(this.ambientLight);

    this.sunLight = new THREE.DirectionalLight(0xfffaea, 1.4);
    this.sunLight.position.set(40, 80, 50);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 512;
    this.sunLight.shadow.mapSize.height = 512;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 350;
    const sd = 60;
    this.sunLight.shadow.camera.left = -sd;
    this.sunLight.shadow.camera.right = sd;
    this.sunLight.shadow.camera.top = sd;
    this.sunLight.shadow.camera.bottom = -sd;
    this.sunLight.shadow.bias = -0.0001;
    this.sunLight.shadow.normalBias = 0.05;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Local night lights use texture-backed spatial bins. Retain the native
    // point-light path only on WebGL 1 devices without float textures.
    this.maxNightLights = 32;
    this.nightLighting=(this.renderer.capabilities.isWebGL2||this.renderer.extensions.has('OES_texture_float'))?new NightLighting(THREE):null;
    const gl=this.renderer.getContext(),uniformVectors=gl?Math.min(
      gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS)||1024,
      gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS)||1024
    ):1024;
    this.nightLightLimitCeiling=this.nightLighting?256:Math.max(32,Math.min(256,Math.floor((uniformVectors-96)/4)));
    this.maxShadowPointLights = 0; // Point lights do direct local shading; sun/moon provides directional shadows
    this.cursorLightAxis = new THREE.Vector3();
    this.cursorSpotlight = new THREE.SpotLight(0xffbc63,0,28,.4,.8,1.4);
    this.cursorSpotlight.castShadow=false;this.cursorSpotlight.visible=false;this.cursorSpotlightTarget=new THREE.Object3D();
    this.cursorSpotlight.target=this.cursorSpotlightTarget;this.scene.add(this.cursorSpotlight,this.cursorSpotlightTarget);
    this.nightLightPool = [];
    for (let i = 0; i < this.maxNightLights; i++) {
      const pl = new THREE.PointLight(0xffaa44, 0, 24, 1.2);
      pl.castShadow = false;
      pl.visible = false;
      if(!this.nightLighting)this.scene.add(pl);
      this.nightLightPool.push(pl);
    }
    this.followLight = new THREE.PointLight(0xffd36a, 1.8, 4.5, 1.8);
    this.followLight.castShadow = false;
    this.followLight.visible = false;
    this.scene.add(this.followLight);

    // Reusable Math and Transform objects for Zero-Alloc Rendering
    this._mMatrix = new THREE.Matrix4();
    this._scaleMatrix = new THREE.Matrix4();
    this._rotEuler = new THREE.Euler(0, 0, 0, "YXZ");
    this._tempVec = new THREE.Vector3();
    this._tempColor = new THREE.Color();

    // Reusable Light Candidate Structs (Zero GC during nighttime)
    this.lightCandidatesPool = [];
    for (let i = 0; i < 2048; i++) {
      this.lightCandidatesPool.push({
        x: 0,
        y: 0,
        z: 0,
        color: 0,
        distance: 0,
        decay: 0,
        intensity: 0,
        priority: 0,
        distSq: 0
      });
    }

    // 4.5 Graphic Options (Calibrated via in-game Settings Modal)
    this.normalMapControl = new NormalMapControl();
    this.graphicOptions = {
      normalMaps: true,
      moonlight: true,
      dofStrength: "HIGH",
      chroma: true,
      waterReflections: true,
      fog: "LIGHT",
      godRays: true,
      lensFlare: true,
      anisotropy: 4,
      brightness: 1.0,
      contrast: 1.0,
      alpha: 1.0,
      nightLightLimit: 32,
      dust: true
    };
    this._lastPerspState = null;
    // 4.6 Texture-Derived & Procedural Normal Maps
    const normGrass = generateProceduralTerrainNormalMap("grass", 0.90);
    const caribbeanGrass = createCaribbeanGrassTexture();
    const caribbeanWater = createCaribbeanWaterTexture(),waterRipples=generateWaterNormalMap(2.6);
    waterRipples.repeat.set(1.8,1.37);
    // Keep the water plane below the terrain as a horizon fill. It covers the
    // outside of the finite map when the camera looks past its edge.
    const seaGeometry = new THREE.PlaneGeometry(10000, 10000);
    seaGeometry.rotateX(-Math.PI / 2);
    this.infiniteSea = new THREE.Mesh(seaGeometry, new THREE.MeshLambertMaterial({
      color: 0x143746, side: THREE.DoubleSide, fog: true, depthWrite: true
    }));
    this.infiniteSea.position.y = WATER_LEVEL - 1.15;
    this.infiniteSea.renderOrder = -1;
    this.infiniteSea.receiveShadow = false;
    this.scene.add(this.infiniteSea);
    const normSand = generateProceduralTerrainNormalMap("sand", 0.72),sandGrainTexture=createSandGrainTexture(THREE);
    const normOak = generateProceduralFoliageNormalMap("oak", 1.0);
    const shrubLeaves=floweringShrubSurfaceTextures(THREE);
    const shrubBracts=floweringShrubSurfaceTextures(THREE,true);
    const normPine = generateProceduralFoliageNormalMap("pine", 1.0);
    const normCactus = generateProceduralFoliageNormalMap("cactus", 1.0);
    const normStoneB = createNormalMapFromTexture("Feature_Stone_B.png", 2.6);
    const normStoneC = createNormalMapFromTexture("Feature_Stone_C.png", 2.8);
    const normBrickA = createNormalMapFromTexture("Feature_Brick_A.png", 1.2);
    const normBrickB = createNormalMapFromTexture("Feature_Brick_B.png", 1.0);
    const normBrickC = createNormalMapFromTexture("Feature_Brick_C.png", 1.2);
    const normWood = createNormalMapFromTexture("Feature_Wood.png", 0.85);
    const normPebbles = createNormalMapFromTexture("Feature_Pebbles.png", 1.15);
    const normThatch = createNormalMapFromTexture("Feature_Grass.png", 0.8);

    const makeMat = (normalMapsEnabled, baseParams, normalMap = null, normalScale = 1.0, roughness = 0.65, metalness = 0.05) => {
      // This dictionary flag controls only whether surface normal maps are attached.
      if (!normalMapsEnabled || !normalMap) {
        return new THREE.MeshLambertMaterial(baseParams);
      }
      const params = Object.assign({}, baseParams, {
        normalMap: normalMap,
        normalScale: new THREE.Vector2(normalScale, normalScale)
      });
      // Lambert supports normal maps too. Keep the game's diffuse lighting
      // model so enabling surface detail does not switch the whole scene to
      // PBR and wash out its pixel-art colors.
      return new THREE.MeshLambertMaterial(params);
    };

    const waterMotionUniform = { value: 0 };
    const addWaterMotionShader = material => {
      material.onBeforeCompile = shader => {
        shader.uniforms.uCaribbeanWaterTime = waterMotionUniform;
        shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>
          uniform float uCaribbeanWaterTime;
          ${WATER_WAVE_GLSL}`);
        shader.vertexShader = shader.vertexShader.replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
          float waterNormalStep = 0.08;
          float waterDx = (caribbeanWaveHeight(position.xz + vec2(waterNormalStep, 0.0)) - caribbeanWaveHeight(position.xz - vec2(waterNormalStep, 0.0))) / (2.0 * waterNormalStep);
          float waterDz = (caribbeanWaveHeight(position.xz + vec2(0.0, waterNormalStep)) - caribbeanWaveHeight(position.xz - vec2(0.0, waterNormalStep))) / (2.0 * waterNormalStep);
          objectNormal = normalize(vec3(-waterDx, 1.0, -waterDz));`);
        shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
          transformed.y += caribbeanWaveHeight(position.xz);`);
        material.userData.caribbeanWaterShader = shader;
      };
      material.customProgramCacheKey = () => "caribbean-water-low-waves-v2";
      material.userData.caribbeanWaterTime = waterMotionUniform;
      return material;
    };
    const makeWaterMaterial = normalMapsEnabled => addWaterDitherShader(addWaterMotionShader(new THREE.MeshStandardMaterial({
      map: caribbeanWater, normalMap:normalMapsEnabled?waterRipples:null,normalScale:new THREE.Vector2(.57,.57),
      color: 0xffffff, vertexColors: true, roughness: 0.24, metalness: 0.03,
      transparent: true, opacity: 1.0, depthWrite: false, side: THREE.DoubleSide, dithering: true
    })));
    const makeFoamMaterial = () => {
      const material=addWaterMotionShader(new THREE.MeshLambertMaterial({
        vertexColors: true, transparent: true, opacity: 1.0, depthWrite: false, side: THREE.DoubleSide,
        emissive: 0x000000, emissiveIntensity: 0
      }));
      addShoreFoamShader(material);
      return material;
    };

    const terrainSurfaceMaterials = (normalMapsEnabled, category, style, normalMap, normalScale, roughness, metalness) => Object.fromEntries(
      Array.from({length:4},(_,variant)=>{
        const street=style==='pavedRoad'||style.startsWith('sidewalk');
        const stone=['rock','mountain','peak'].includes(style);
        const surface=street?streetSurfaceTextures(THREE,style,variant):stone?rockSurfaceTextures(style,0):style==='dirtRoad'?cc0SurfaceTextures(THREE,'dirt'):{map:createTerrainSurfaceTexture(style,variant),normalMap};
        const mat=stone?createRockSurfaceMaterial(THREE,surface,normalMapsEnabled,this.weatherWetnessUniform,style==='rock'?null:rockSurfaceTextures('rock',0)):style==='dirtRoad'?cc0GroundMaterial(THREE,'dirt',normalMapsEnabled):makeMat(normalMapsEnabled,{map:surface.map,color:0xffffff,dithering:true,vertexColors:true,side:THREE.DoubleSide},surface.normalMap,normalScale,roughness,metalness);
        return [`terrain${category}${variant}`,mat];
      })
    );

    const treeSurfaces=botanicalTreeTextures(THREE);
    const buildDict = (normalMapsEnabled) => ({
      ...terrainSurfaceMaterials(normalMapsEnabled,'Rock','rock',normStoneB,1.1,.70,.08),
      ...terrainSurfaceMaterials(normalMapsEnabled,'Mountain','mountain',normStoneC,1.25,.65,.10),
      ...terrainSurfaceMaterials(normalMapsEnabled,'Peak','peak',normStoneC,1.3,.60,.12),
      ...terrainSurfaceMaterials(normalMapsEnabled,'DirtRoad','dirtRoad',normSand,.9,.75,.05),
      ...terrainSurfaceMaterials(normalMapsEnabled,'PavedRoad','pavedRoad',normBrickA,.65,.92,.015),
      ...terrainSurfaceMaterials(normalMapsEnabled,'Sidewalk','sidewalk',normBrickA,.25,.95,0),
      ...terrainSurfaceMaterials(normalMapsEnabled,'SidewalkTree','sidewalkTree',normBrickA,.3,.94,0),
      ...terrainSurfaceMaterials(normalMapsEnabled,'RetainingWall','retainingWall',null,0,.78,.04),
      roadRailing:makeMat(normalMapsEnabled,{color:0xffffff,vertexColors:true,dithering:true,side:THREE.DoubleSide},null,0,.82,.02),
      farmSoil:cc0GroundMaterial(THREE,'farm',normalMapsEnabled),
      [TILE_FLOOR]: makeMat(normalMapsEnabled, { map: caribbeanGrass, color: 0xffffff, dithering: true, vertexColors: true, side: THREE.DoubleSide }, normGrass, 0.3, 0.95, 0),
      beachShells: new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true,side:THREE.DoubleSide,dithering:true}),
      shoreSand: cc0GroundMaterial(THREE,'sand',normalMapsEnabled),
      waterBed: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Pebbles.png", 0x5c4a2e, 0xcab070, 1.0), dithering: true, vertexColors: true, side: THREE.DoubleSide }, normSand, 0.45, 0.92, 0.01),
      sandClean: cc0GroundMaterial(THREE,'sand',normalMapsEnabled),
      [TILE_SAND]: cc0GroundMaterial(THREE,'sand',normalMapsEnabled),
      [TILE_HILL]: makeMat(normalMapsEnabled, { map: caribbeanGrass, color: 0xffffff, dithering: true, vertexColors: true, side: THREE.DoubleSide }, normGrass, 0.75, 0.82, 0.02),
      [TILE_STONE]: createRockSurfaceMaterial(THREE,rockSurfaceTextures('rock',0),normalMapsEnabled,this.weatherWetnessUniform),
      [TILE_MOUNTAIN]: createRockSurfaceMaterial(THREE,rockSurfaceTextures('mountain',0),normalMapsEnabled,this.weatherWetnessUniform,rockSurfaceTextures('rock',0)),
      [TILE_PEAK]: createRockSurfaceMaterial(THREE,rockSurfaceTextures('peak',0),normalMapsEnabled,this.weatherWetnessUniform,rockSurfaceTextures('rock',0)),
      [TILE_WATER]: makeWaterMaterial(normalMapsEnabled),
      waterFoam: makeFoamMaterial(),
      [TILE_ROAD_GRASS]: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Stone_B.png", 0xb6a98a, 0x5d5140, 1.0), dithering: true, vertexColors: true, side: THREE.DoubleSide }, normStoneB, 1.0, 0.72, 0.05),
      [TILE_ROAD_SAND]: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Stone_B.png", 0xb6a98a, 0x5d5140, 1.0), dithering: true, vertexColors: true, side: THREE.DoubleSide }, normStoneB, 1.0, 0.72, 0.05),
      [TILE_ROAD_HILL]: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Stone_B.png", 0xb6a98a, 0x5d5140, 1.0), dithering: true, vertexColors: true, side: THREE.DoubleSide }, normStoneB, 1.0, 0.72, 0.05),
      [TILE_ROAD_GRASS_STONE]: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0x909098, 0x383842, 1.0), dithering: true, vertexColors: true, side: THREE.DoubleSide }, normBrickA, 1.1, 0.65, 0.08),
      [TILE_ROAD_SAND_STONE]: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0x909098, 0x383842, 1.0), dithering: true, vertexColors: true, side: THREE.DoubleSide }, normBrickA, 1.1, 0.65, 0.08),
      [TILE_ROAD_HILL_STONE]: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0x909098, 0x383842, 1.0), dithering: true, vertexColors: true, side: THREE.DoubleSide }, normBrickA, 1.1, 0.65, 0.08),
      cliff: createRockSurfaceMaterial(THREE,rockSurfaceTextures('rock',0),normalMapsEnabled,this.weatherWetnessUniform),
      treeTrunk: makeMat(normalMapsEnabled, { map:treeSurfaces.map,color: 0x583c1e, dithering: true }, treeSurfaces.normalMap, 0.68, 0.92, 0),
      bananaStem: makeMat(normalMapsEnabled, { color: 0xffffff, dithering: true }, normWood, 0.24, 0.92, 0),
      oakLeaves: makeMat(normalMapsEnabled, { map:treeSurfaces.map,color: 0x3e8226, dithering: true }, treeSurfaces.normalMap, 0.68, 0.72, 0.01),
      tropicalFlora: makeMat(normalMapsEnabled, { color: 0xffffff, side: THREE.DoubleSide, dithering: true }, normOak, 0.72, 0.76, 0),
      botanicalTree: makeMat(normalMapsEnabled,{map:treeSurfaces.map,alphaTest:.5,color:0xffffff,vertexColors:true,side:THREE.DoubleSide,dithering:true},treeSurfaces.normalMap,.68,.92,0),
      travellerPalm: makeMat(normalMapsEnabled,{map:treeSurfaces.map,color:0xffffff,vertexColors:true,side:THREE.DoubleSide,dithering:true},treeSurfaces.normalMap,.55,.9,0),
      palmLeaves: makeMat(normalMapsEnabled, { map:treeSurfaces.map,color: 0x478d32, dithering: true, side: THREE.DoubleSide }, treeSurfaces.normalMap, 0.65, 0.82, 0.005),
      pineLeaves: makeMat(normalMapsEnabled, { map:treeSurfaces.map,color: 0x205222, dithering: true }, treeSurfaces.normalMap, 0.68, 0.72, 0.01),
      cactus: makeMat(normalMapsEnabled, { color: 0x3c7c2c, dithering: true }, normCactus, 1.2, 0.75, 0.02),
      cherryTrunk: makeMat(normalMapsEnabled, { color: 0x3e2418, dithering: true }, normWood, 0.42, 0.92, 0),
      cherryLeaves: makeMat(normalMapsEnabled, { map:treeSurfaces.map,color: 0xffb7c5, dithering: true }, treeSurfaces.normalMap, 0.58, 0.72, 0.005),
      birchTrunk: makeMat(normalMapsEnabled, { map:treeSurfaces.map,color: 0xeae6dc, dithering: true }, treeSurfaces.normalMap, 0.52, 0.92, 0),
      birchLeaves: makeMat(normalMapsEnabled, { map:treeSurfaces.map,color: 0xb5dc42, dithering: true }, treeSurfaces.normalMap, 0.68, 0.72, 0.01),
      mapleTrunk: makeMat(normalMapsEnabled, { map:treeSurfaces.map,color: 0x482c16, dithering: true }, treeSurfaces.normalMap, 0.68, 0.92, 0),
      mapleLeaves: makeMat(normalMapsEnabled, { map:treeSurfaces.map,color: 0xdc4820, dithering: true }, treeSurfaces.normalMap, 0.68, 0.72, 0.01),
      bushLeaves: makeMat(normalMapsEnabled, { color: 0x2e6c26, dithering: true }, normOak, 1.2, 0.65, 0.02),
      bushBerries: makeMat(normalMapsEnabled, { color: 0xd62246, dithering: true }, normOak, 1.0, 0.50, 0.02),
      roseLeaves: makeMat(normalMapsEnabled, { map:shrubLeaves.map,color:0x55923a,dithering:true,side:THREE.DoubleSide },shrubLeaves.normalMap,.85,.88,0),
      roseFlowers: makeMat(normalMapsEnabled, { map:shrubBracts.map,color:0xffffff,dithering:true,side:THREE.DoubleSide },shrubBracts.normalMap,.65,.90,0),
      houseWall: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xfffaea, 0x8a6242, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
      houseRoof: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xff6238, 0x941e0a, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
      woodHouseWall: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xc89858, 0x482c18, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
      woodHouseRoof: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Wood.png", 0xa67c52, 0x3b271a, 1.0), dithering: true, side: THREE.DoubleSide }, normWood, 0.42, 0.88, 0.01),
      stoneHouseWall: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xd8d7de, 0x3a3842, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.60, 0.06),
      stoneHouseRoof: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0x9098a8, 0x2d3748, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.50, 0.08),
      houseBlueprint: new THREE.MeshLambertMaterial({ map: createTintedTexture("Feature_Brick_B.png", 0xdfa052, 0x5a3418, 1.0), dithering: true, side: THREE.DoubleSide }),
      wall: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xd8d7de, 0x3a3842, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.60, 0.05),
      woodWall: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xc89858, 0x482c18, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
      mixedWall: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xdfd0b0, 0x3d3024, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
      wallBlueprint: new THREE.MeshLambertMaterial({ map: createTintedTexture("Feature_Brick_A.png", 0x9a8f82, 0x3d3024, 1.0), dithering: true, side: THREE.DoubleSide }),
      woodLog: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Wood.png", 0xc89858, 0x3d2210, 1.0), dithering: true, side: THREE.DoubleSide }, normWood, 0.42, 0.88, 0.01),
      stoneItem: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Stone_B.png", 0xd8d8e6, 0x3c3c46, 1.0), dithering: true, side: THREE.DoubleSide }, normStoneB, 1.0, 0.65, 0.05),
      gate: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Wood.png", 0xad7842, 0x3a2214, 1.0), dithering: true, side: THREE.DoubleSide }, normWood, 0.42, 0.88, 0.01),
      gateBlueprint: new THREE.MeshLambertMaterial({ map: createTintedTexture("Feature_Wood.png", 0xc89858, 0x482c18, 1.0), dithering: true, side: THREE.DoubleSide }),
      torchFlames: createRealisticFlameMaterial(),
      campfireLogs: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Wood.png", 0x8a5228, 0x2e1a0a, 1.0), dithering: true, side: THREE.DoubleSide }, normWood, 0.42, 0.88, 0.01),
      campfireFlames: createRealisticFlameMaterial(),
      warehouse: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xd4a373, 0x4a3525, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
      stoneWarehouse: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xd8d7de, 0x3a3842, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.60, 0.05),
      slaughterhouseTimber: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xc89858, 0x482c18, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
      slaughterhouseStone: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xd8d7de, 0x3a3842, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.60, 0.05),
      kitchenBrick: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xfffaea, 0x8a6242, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
      kitchenTimber: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xd4a373, 0x4a3525, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
      multiBuildingPalette: [
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xd8d7de, 0x3a3842, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xc89858, 0x482c18, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xfffaea, 0x8a6242, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0x4a2e18, 0x1a0f08, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xb87838, 0x3e1e0a, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        new THREE.MeshLambertMaterial({ color: 0x64c8ff, dithering: true, side: THREE.DoubleSide }),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xb44a2c, 0x4a180c, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.50, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xdb5832, 0x6a1c0c, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.50, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Grass.png", 0xd4a044, 0x583e10, 1.0), dithering: true, side: THREE.DoubleSide }, normThatch, 0.45, 0.9, 0),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0x4a5568, 0x1a202c, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.55, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xd49b6a, 0x4a2e1a, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xd4a040, 0x44260a, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Stone_C.png", 0x383842, 0x141418, 1.0), dithering: true, side: THREE.DoubleSide }, normStoneC, 0.4, 0.65, 0.08)
      ],
      warehouseWalls: [
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xd4a373, 0x4a3525, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xd8d7de, 0x3a3842, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.60, 0.05)
      ],
      warehouseRoofs: [
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08)
      ],
      slaughterhouseWalls: [
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xc89858, 0x482c18, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xd8d7de, 0x3a3842, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.60, 0.05)
      ],
      slaughterhouseRoofs: [
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08)
      ],
      kitchenWalls: [
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xfffaea, 0x8a6242, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xd4a373, 0x4a3525, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05)
      ],
      kitchenRoofs: [
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08)
      ],
      houseWallVariants: [
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xd4a373, 0x4a3525, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xd8d7de, 0x3a3842, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xfffaea, 0x8a6242, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xc89858, 0x482c18, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xfffaea, 0x8a6242, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xdfd0b0, 0x3d3024, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xd8d7de, 0x3a3842, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xd4a373, 0x4a3525, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xd8d7de, 0x3a3842, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xd8d7de, 0x3a3842, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xd4a373, 0x4a3525, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xd8d7de, 0x3a3842, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xa67c52, 0x3b271a, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xfffaea, 0x8a6242, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xd4a373, 0x4a3525, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xd8d7de, 0x3a3842, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xba8048, 0x3d2412, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xfffaea, 0x8a6242, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xdfd0b0, 0x3d3024, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xba8048, 0x3d2412, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        // Variants 20 - 29 (New Creative Styles)
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xf0e6d2, 0x4a3525, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xd2965a, 0x3a2214, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xc8c8c8, 0x383842, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0x8b5a2b, 0x2e1a0a, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xa06432, 0x3d2010, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xb47850, 0x3a2012, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xf5f5dc, 0x4a4538, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0x968278, 0x2a2420, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xcd853f, 0x482c18, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xf0e6d2, 0x3d3024, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05)
      ],
      houseRoofVariants: [
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Wood.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normWood, 0.42, 0.88, 0.01),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Wood.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normWood, 0.42, 0.88, 0.01),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Wood.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normWood, 0.42, 0.88, 0.01),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.55, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Wood.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normWood, 0.42, 0.88, 0.01),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.55, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Wood.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normWood, 0.42, 0.88, 0.01),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Wood.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normWood, 0.42, 0.88, 0.01),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Wood.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normWood, 0.42, 0.88, 0.01),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.55, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Wood.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normWood, 0.42, 0.88, 0.01),
        // Variants 20 - 29 (Roof Materials)
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.55, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.55, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08)
      ],
      leaderWallVariants: [
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xd8d7de, 0x3a3842, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xb87a40, 0x3a2214, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xdfd0b0, 0x3d3024, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xc89858, 0x482c18, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xfffaea, 0x8a6242, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.60, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Stone_C.png", 0x383842, 0x141418, 1.0), dithering: true, side: THREE.DoubleSide }, normStoneC, 1.1, 0.65, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xd8d7de, 0x3a3842, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.60, 0.05)
      ],
      leaderRoofVariants: [
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Wood.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normWood, 0.42, 0.88, 0.01),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_B.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickB, 0.4, 0.55, 0.05),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.55, 0.08),
        makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08)
      ],
      boneHouseWall: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Stone_B.png", 0xf5f3ea, 0x5a554a, 1.0), dithering: true, side: THREE.DoubleSide }, normStoneB, 1.0, 0.65, 0.05),
      boneHouseRoof: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Stone_B.png", 0xe6e2d3, 0x3d3830, 1.0), dithering: true, side: THREE.DoubleSide }, normStoneB, 1.0, 0.65, 0.05),
      boneWall: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Stone_B.png", 0xf5f3ea, 0x5a554a, 1.0), dithering: true, side: THREE.DoubleSide }, normStoneB, 1.0, 0.65, 0.05),
      road: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Stone_B.png", 0xb4a88b, 0x5c5141, 1.0), dithering: true, side: THREE.DoubleSide }, normStoneB, 1.0, 0.72, 0.05),
      roadSnap: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Pebbles.png", 0xd7c497, 0x79684d, 1.0), dithering: true, side: THREE.DoubleSide }, normPebbles, 0.38, 0.9, 0),
      waterWellBase: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_A.png", 0xd8d7de, 0x3a3842, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickA, 0.4, 0.60, 0.05),
      waterWellWood: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Wood.png", 0xd4a373, 0x4a3525, 1.0), dithering: true, side: THREE.DoubleSide }, normWood, 0.42, 0.88, 0.01),
      waterWellRoof: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Brick_C.png", 0xffffff, 0x888888, 1.0), dithering: true, side: THREE.DoubleSide }, normBrickC, 0.4, 0.45, 0.08),
      waterPlatform: makeMat(normalMapsEnabled, { map: createTintedTexture("Feature_Wood.png", 0x7c4c24, 0x2e1a0e, 1.0), dithering: true, side: THREE.DoubleSide }, normWood, 0.42, 0.88, 0.01)
    });

    this.materialsIso = buildDict(false);
    this.materialsPerspective = buildDict(true);
    const weatherMaterials = dict => {
      const replace = (material, kind, variant) => {
        if (!material?.map) return;
        material.map = weatherPixelTexture(THREE, material.map, kind, variant);
        material.needsUpdate = true;
      };
      for (const [key, kind] of Object.entries({
        houseWall:'plaster', stoneHouseWall:'stone', woodHouseWall:'wood',
        wall:'plaster', woodWall:'wood', mixedWall:'plaster', warehouse:'plaster',
        stoneWarehouse:'stone', slaughterhouseTimber:'wood', slaughterhouseStone:'stone',
        kitchenBrick:'plaster', kitchenTimber:'wood', boneHouseWall:'stone', boneWall:'stone'
      })) replace(dict[key], kind, key.length);
      for (const [key, kind] of Object.entries({houseRoof:'roof', woodHouseRoof:'wood', stoneHouseRoof:'stone', boneHouseRoof:'stone', waterWellRoof:'roof'})) {
        replace(dict[key], kind, key.length);
      }
      const wallArrays = ['houseWallVariants','leaderWallVariants','warehouseWalls','slaughterhouseWalls','kitchenWalls'];
      for (const key of wallArrays) dict[key]?.forEach((material,index)=>replace(material,'plaster',index));
      for (const key of ['houseRoofVariants','leaderRoofVariants','warehouseRoofs','slaughterhouseRoofs','kitchenRoofs']) {
        dict[key]?.forEach((material,index)=>{
          if(!material.map?.userData?.sourceSkin?.toLowerCase().includes('wood')) replace(material,'roof',index);
        });
      }
    };
    weatherMaterials(this.materialsIso);
    weatherMaterials(this.materialsPerspective);
    this.materials = Object.assign({}, this.materialsIso);

    for(const dict of [this.materialsIso,this.materialsPerspective]){
      for(const key of [TILE_SAND,'sandClean','shoreSand']){
        addSandWetnessShader(dict[key],sandGrainTexture);
      }
    }
    this.foliageDistanceBandUniforms = {
      pixelsPerTile: { value: 32 },
      zoom: { value: 1 },
      perspective: { value: 0 },
    };
    // Keep the photographic rock scans' continuous color and mineral detail.
    for (const dict of [this.materialsIso, this.materialsPerspective]) {
      for (const mat of Object.values(dict)) {
        if (Array.isArray(mat)) {
          for (const m of mat) if (!m?.userData?.naturalRock&&!m?.userData?.cc0Surface) applyRetroDitherToMaterial(m);
        } else {
          if (!mat?.userData?.naturalRock&&!mat?.userData?.cc0Surface) applyRetroDitherToMaterial(mat);
        }
      }
      addBotanicalTreeWind(dict.botanicalTree, this.foliageDistanceBandUniforms);
      applyFoliageAnchorDistanceBand(dict.tropicalFlora, this.foliageDistanceBandUniforms, { isFlower: true });
      applyWindFoliageShader(dict.oakLeaves, 0.055);
      applyPalmWindShader(dict.palmLeaves, 0.11);
      applyWindFoliageShader(dict.travellerPalm,.035,1.45);
      applyWindFoliageShader(dict.pineLeaves, 0.038);
      applyWindFoliageShader(dict.cherryLeaves, 0.050);
      applyWindFoliageShader(dict.birchLeaves, 0.052);
      applyWindFoliageShader(dict.mapleLeaves, 0.048);
      applyWindFoliageShader(dict.cactus, 0.020);
      applyWindFoliageShader(dict.bushLeaves, 0.035);
      applyWindFoliageShader(dict.bushBerries, 0.035);
      applyFoliageAnchorDistanceBand(dict.roseLeaves, this.foliageDistanceBandUniforms, { isFlower: false });
      applyFoliageAnchorDistanceBand(dict.roseFlowers, this.foliageDistanceBandUniforms, { isFlower: true });
      applyWindFoliageShader(dict.roseLeaves, 0.035);
      applyWindFoliageShader(dict.roseFlowers, 0.035);
    }

    this.grassWindTickUniform = {value: 0};
    const fallbackGrassTex = THREE.DataTexture ? new THREE.DataTexture(new Uint8Array([60, 1, 255, 255]), 1, 1, THREE.RGBAFormat) : null;
    if (fallbackGrassTex) {
      fallbackGrassTex.minFilter = THREE.NearestFilter;
      fallbackGrassTex.magFilter = THREE.NearestFilter;
      fallbackGrassTex.generateMipmaps = false;
      fallbackGrassTex.flipY = false;
      fallbackGrassTex.needsUpdate = true;
    }
    this.grassFieldUniforms = {
      map: {value: fallbackGrassTex},
      worldSize: {value: THREE.Vector2 ? new THREE.Vector2(128, 128) : {x: 128, y: 128, set(x, y) { this.x = x; this.y = y; }}},
      enabled: {value: 0},
      maxHeight: {value: GRASS_MAX_HEIGHT},
    };
    this.terrainTrackUniforms = createTerrainTrackUniforms(THREE);
    this.terrainTracks = new TerrainTracks(THREE,this.terrainTrackUniforms);
    this.carriedGroundSurfaces={sand:cc0SurfaceTextures(THREE,'sand'),dirt:cc0SurfaceTextures(THREE,'dirt')};
    this.grassPaletteUniforms = createGrassPaletteUniforms(THREE);
    for (const dict of [this.materialsIso, this.materialsPerspective]) {
      for(const tile of [TILE_FLOOR,TILE_HILL]){
        const base=dict[tile],compile=base.onBeforeCompile,key=base.customProgramCacheKey();
        const earth=cc0SurfaceTextures(THREE,'dirt');
        // Nearby gaps show brown earth; the distance shader represents the
        // unresolved canopy without enlarging individual blades.
        for(const band of [1,2]){
          const soil=base.clone();
          soil.map=earth.map;
          soil.normalMap=base.normalMap?earth.normalMap:null;
          soil.normalScale?.set(.35,.35);
          soil.color.setHex(0xffffff);
          soil.onBeforeCompile=compile;
          soil.customProgramCacheKey=()=>key+':soil-earth-cc0-v2';
          addWorldSurfaceUV(soil,earth.asset.worldSize);
          soil.userData.nightTerrainSlopeLighting=true;
          applyGrassPaletteToMaterial(soil,this.grassPaletteUniforms,{soil:true,distanceBand:this.foliageDistanceBandUniforms});
          addGrassTracksToMaterial(soil,this.terrainTrackUniforms,earth,this.carriedGroundSurfaces);
          dict[`grassSoil${tile}_${band}`]=soil;
        }
        applyGrassPaletteToMaterial(base,this.grassPaletteUniforms);
        addGrassTracksToMaterial(base,this.terrainTrackUniforms,earth,this.carriedGroundSurfaces);
      }
      addSandTracksToMaterial(dict[TILE_SAND],this.terrainTrackUniforms,this.carriedGroundSurfaces);
      addSandTracksToMaterial(dict.sandClean,this.terrainTrackUniforms,this.carriedGroundSurfaces);
      for(const [key,material] of Object.entries(dict)){
        const isTerrainSurface=/terrain(Rock|Mountain|Peak|DirtRoad|PavedRoad|Sidewalk)/.test(key)||key==='farmSoil'||key==='sandClean'||key==='shoreSand'||[TILE_FLOOR,TILE_HILL,TILE_SAND,TILE_STONE,TILE_MOUNTAIN,TILE_PEAK,TILE_ROAD_GRASS,TILE_ROAD_SAND,TILE_ROAD_HILL,TILE_ROAD_GRASS_STONE,TILE_ROAD_SAND_STONE,TILE_ROAD_HILL_STONE].includes(Number(key));
        if(isTerrainSurface)material.userData.nightTerrainSlopeLighting=true;
        if(key==='farmSoil'||key.startsWith('terrainDirtRoad')||[TILE_ROAD_GRASS,TILE_ROAD_SAND,TILE_ROAD_HILL].includes(Number(key)))addDirtTracksToMaterial(material,this.terrainTrackUniforms,this.carriedGroundSurfaces);
        else if(/terrain(Rock|Mountain|Peak|PavedRoad|Sidewalk)/.test(key)||[TILE_STONE,TILE_MOUNTAIN,TILE_PEAK,TILE_ROAD_GRASS_STONE,TILE_ROAD_SAND_STONE,TILE_ROAD_HILL_STONE].includes(Number(key)))addSandDepositsToMaterial(material,this.terrainTrackUniforms,this.carriedGroundSurfaces);
      }
      const weatherSurfaceKey=key=>/^(terrainRock|terrainMountain|terrainPeak|terrainDirtRoad|terrainPavedRoad|terrainSidewalk)/.test(key)||
        ['farmSoil','sandClean','shoreSand',String(TILE_FLOOR),String(TILE_HILL),String(TILE_SAND),String(TILE_STONE),String(TILE_MOUNTAIN),String(TILE_PEAK),String(TILE_ROAD_GRASS),String(TILE_ROAD_SAND),String(TILE_ROAD_HILL),String(TILE_ROAD_GRASS_STONE),String(TILE_ROAD_SAND_STONE),String(TILE_ROAD_HILL_STONE)].includes(key);
      for(const [key,value]of Object.entries(dict))if(weatherSurfaceKey(key))for(const material of Array.isArray(value)?value:[value])addWeatherWetnessShader(material,this.weatherWetnessUniform);
      dict.grassDetails = createVolumetricGrassMaterial(THREE,null,this.grassWindTickUniform,this.terrainTrackUniforms,{details:true,distanceBand:this.foliageDistanceBandUniforms,grassField:this.grassFieldUniforms,grassPalette:this.grassPaletteUniforms});
      dict.tallGrassDetails = createVolumetricGrassMaterial(THREE,null,this.grassWindTickUniform,this.terrainTrackUniforms,{details:true,tallMeadow:true,distanceBand:this.foliageDistanceBandUniforms,grassField:this.grassFieldUniforms,grassPalette:this.grassPaletteUniforms});
      dict.volumetricGrass = createVolumetricGrassMaterial(THREE, dict[TILE_FLOOR], this.grassWindTickUniform,this.terrainTrackUniforms,{distanceBand:this.foliageDistanceBandUniforms,grassField:this.grassFieldUniforms,grassPalette:this.grassPaletteUniforms});
      dict.volumetricHillGrass = createVolumetricGrassMaterial(THREE, dict[TILE_HILL], this.grassWindTickUniform,this.terrainTrackUniforms,{distanceBand:this.foliageDistanceBandUniforms,grassField:this.grassFieldUniforms,grassPalette:this.grassPaletteUniforms});
      for(const material of [dict.grassDetails,dict.tallGrassDetails,dict.volumetricGrass,dict.volumetricHillGrass])applyRetroDitherToMaterial(material);
    }
    this.materials.grassDetails = this.materialsIso.grassDetails;
    this.materials.tallGrassDetails = this.materialsIso.tallGrassDetails;
    this.materials.volumetricGrass = this.materialsIso.volumetricGrass;
    this.materials.volumetricHillGrass = this.materialsIso.volumetricHillGrass;

    // Dark Quad Grid Material (RCT Style)
    this.rctGridMaterial = new THREE.LineBasicMaterial({
      color: 0x050c14,
      transparent: true,
      opacity: 0.38,
      depthTest: true
    });

    // 6. Real Volumetric 3D Instanced Meshes
    this.maxInstances = 1200;

    // Oak Trees
    const oakTrunkGeo = remapBotanicalAtlasUV(createTropicalTrunkGeometry(),'wood');
    this.instOakTrunks = new THREE.InstancedMesh(oakTrunkGeo, this.materials.treeTrunk, this.maxInstances);
    this.instOakTrunks.castShadow = true;
    this.instOakTrunks.receiveShadow = true;

    const oakLeafGeo = remapBotanicalAtlasUV(createTropicalCanopyGeometry(),'leaf');
    this.instOakLeaves = new THREE.InstancedMesh(oakLeafGeo, this.materials.oakLeaves, this.maxInstances);
    this.instOakLeaves.castShadow = true;
    this.instOakLeaves.receiveShadow = true;
    this.instTropicalTreeBlooms=new THREE.InstancedMesh(createTropicalTreeBloomGeometry(),new THREE.MeshLambertMaterial({color:0xffffff}),this.maxInstances);
    this.instTropicalTreeBlooms.castShadow=true;this.instTropicalTreeBlooms.receiveShadow=true;this.instTropicalTreeBlooms.frustumCulled=false;

    // Caribbean palms: a tall narrow trunk and a crown of long, drooping fronds.
    const palmTrunkGeo = new THREE.CylinderGeometry(0.075, 0.17, 4.05, 7);
    palmTrunkGeo.translate(0, 2.025, 0);
    const palmTrunkPositions = palmTrunkGeo.attributes.position;
    for (let i = 0; i < palmTrunkPositions.count; i++) {
      const t = palmTrunkPositions.getY(i) / 4.05;
      palmTrunkPositions.setX(i, palmTrunkPositions.getX(i) + 0.48 * t * t);
    }
    palmTrunkPositions.needsUpdate = true;
    palmTrunkGeo.computeVertexNormals();
    remapBotanicalAtlasUV(palmTrunkGeo,'wood');
    this.instPalmTrunks = new THREE.InstancedMesh(palmTrunkGeo, this.materials.treeTrunk, this.maxInstances);
    this.instPalmTrunks.castShadow = true;
    this.instPalmTrunks.receiveShadow = true;
    const palmFrondsGeo = createPalmFrondsGeometry();
    this.instPalmFronds = new THREE.InstancedMesh(palmFrondsGeo, this.materials.palmLeaves, this.maxInstances);
    this.instPalmFronds.castShadow = true;
    this.instPalmFronds.receiveShadow = true;
    this.instFanPalmFronds = new THREE.InstancedMesh(createFanPalmFrondsGeometry(),this.materials.palmLeaves,this.maxInstances);
    this.instFanPalmFronds.castShadow=true;this.instFanPalmFronds.receiveShadow=true;this.instFanPalmFronds.frustumCulled=false;

    this.instTravellerPalms=new THREE.InstancedMesh(createTravellerPalmGeometry(THREE),this.materials.travellerPalm,this.maxInstances);
    this.instTravellerPalms.receiveShadow=true;this.instTravellerPalms.castShadow=false;this.instTravellerPalms.frustumCulled=false;

    const tropicalFruitGeo = new THREE.SphereGeometry(0.11, 7, 5);
    tropicalFruitGeo.scale(0.82, 1.28, 0.82);
    this.instTropicalFruits = new THREE.InstancedMesh(tropicalFruitGeo, new THREE.MeshLambertMaterial({color:0xffffff}), this.maxInstances * 4);
    this.instTropicalFruits.castShadow = true;
    this.instTropicalFruits.receiveShadow = true;

    const bananaStemGeo=new THREE.CylinderGeometry(.18,.27,1.52,7);bananaStemGeo.translate(0,.76,0);
    this.instBananaStems=new THREE.InstancedMesh(bananaStemGeo,this.materials.bananaStem,this.maxInstances);
    this.instBananaLeaves=new THREE.InstancedMesh(createBananaLeavesGeometry(),this.materials.oakLeaves,this.maxInstances);
    this.instBananaFruits=new THREE.InstancedMesh(createBananaBunchGeometry(),new THREE.MeshLambertMaterial({color:0xffffff}),this.maxInstances);
    for(const mesh of [this.instBananaStems,this.instBananaLeaves,this.instBananaFruits]){mesh.castShadow=true;mesh.receiveShadow=true;}
    const papayaTrunkGeo=new THREE.CylinderGeometry(.11,.17,2.25,7);papayaTrunkGeo.translate(0,1.125,0);remapBotanicalAtlasUV(papayaTrunkGeo,'wood');
    this.instPapayaTrunks=new THREE.InstancedMesh(papayaTrunkGeo,this.materials.treeTrunk,this.maxInstances);
    this.instPapayaLeaves=new THREE.InstancedMesh(remapBotanicalAtlasUV(createPapayaLeavesGeometry(),'leaf'),this.materials.oakLeaves,this.maxInstances);
    this.instPapayaFruits=new THREE.InstancedMesh(createPapayaFruitGeometry(),new THREE.MeshLambertMaterial({color:0xffffff}),this.maxInstances);
    for(const mesh of [this.instPapayaTrunks,this.instPapayaLeaves,this.instPapayaFruits]){mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;}

    const floraMaterial=this.materials.tropicalFlora;
    this.instBroadLeafPlants=new THREE.InstancedMesh(createMonsteraLeavesGeometry(),floraMaterial,this.maxInstances);
    this.instTropicalFoliage=new THREE.InstancedMesh(createTropicalFoliageGeometry(),floraMaterial,this.maxInstances);
    this.instTropicalFlowerStems=new THREE.InstancedMesh(createTropicalFlowerStemsGeometry(),this.materials.tropicalFlora,this.maxInstances);
    this.instTropicalFlowerHeads=new THREE.InstancedMesh(createTropicalFlowerHeadsGeometry(),floraMaterial,this.maxInstances);
    this.instWaterLilyPads=new THREE.InstancedMesh(createWaterLilyPadGeometry(),floraMaterial,this.maxInstances);
    this.instWaterLilyFlowers=new THREE.InstancedMesh(createWaterLilyFlowerGeometry(),floraMaterial,this.maxInstances);
    for(const mesh of [this.instBroadLeafPlants,this.instTropicalFoliage,this.instTropicalFlowerStems,this.instTropicalFlowerHeads,this.instWaterLilyPads,this.instWaterLilyFlowers]){mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;}
    // Leaf, bloom and fruit silhouettes add a second shadow draw for every
    // vegetation batch. Keep them lit by nearby shadows without making each
    // batch render into the shadow map; trunks and buildings still cast them.
    for(const mesh of [this.instOakLeaves,this.instTropicalTreeBlooms,this.instPalmFronds,this.instFanPalmFronds,this.instTropicalFruits,this.instBananaLeaves,this.instBananaFruits,this.instPapayaLeaves,this.instPapayaFruits,this.instBroadLeafPlants,this.instTropicalFoliage,this.instTropicalFlowerStems,this.instTropicalFlowerHeads,this.instWaterLilyPads,this.instWaterLilyFlowers])mesh.castShadow=false;

    // Pine Trees
    const pineTrunkGeo = new THREE.CylinderGeometry(0.12, 0.20, 1.25, 5);
    pineTrunkGeo.translate(0, 0.425, 0);
    remapBotanicalAtlasUV(pineTrunkGeo,'wood');
    this.instPineTrunks = new THREE.InstancedMesh(pineTrunkGeo, this.materials.treeTrunk, this.maxInstances);
    this.instPineTrunks.castShadow = true;
    this.instPineTrunks.receiveShadow = true;

    const pineLeafGeo = new THREE.ConeGeometry(0.85, 1.6, 5);
    pineLeafGeo.translate(0, 1.55, 0);
    remapBotanicalAtlasUV(pineLeafGeo,'leaf');
    this.instPineLeaves = new THREE.InstancedMesh(pineLeafGeo, this.materials.pineLeaves, this.maxInstances);
    this.instPineLeaves.castShadow = true;
    this.instPineLeaves.receiveShadow = true;

    // Cherry Blossom Trees (Sakura)
    const cherryTrunkGeo = remapBotanicalAtlasUV(createCherryBlossomTrunkGeometry(),'wood');
    this.instCherryTrunks = new THREE.InstancedMesh(cherryTrunkGeo, this.materials.cherryTrunk, this.maxInstances);
    this.instCherryTrunks.castShadow = true;
    this.instCherryTrunks.receiveShadow = true;

    const cherryLeavesGeo = remapBotanicalAtlasUV(createCherryBlossomLeavesGeometry(),'leaf');
    this.instCherryLeaves = new THREE.InstancedMesh(cherryLeavesGeo, this.materials.cherryLeaves, this.maxInstances);
    this.instCherryLeaves.castShadow = true;
    this.instCherryLeaves.receiveShadow = true;

    // Birch Trees (Bétula Dourada)
    const birchTrunkGeo = remapBotanicalAtlasUV(createBirchTrunkGeometry(),'wood');
    this.instBirchTrunks = new THREE.InstancedMesh(birchTrunkGeo, this.materials.birchTrunk, this.maxInstances);
    this.instBirchTrunks.castShadow = true;
    this.instBirchTrunks.receiveShadow = true;

    const birchLeavesGeo = remapBotanicalAtlasUV(createBirchLeavesGeometry(),'leaf');
    this.instBirchLeaves = new THREE.InstancedMesh(birchLeavesGeo, this.materials.birchLeaves, this.maxInstances);
    this.instBirchLeaves.castShadow = true;
    this.instBirchLeaves.receiveShadow = true;

    // Maple Trees (Bordo Carmesim)
    const mapleTrunkGeo = remapBotanicalAtlasUV(createMapleTrunkGeometry(),'wood');
    this.instMapleTrunks = new THREE.InstancedMesh(mapleTrunkGeo, this.materials.mapleTrunk, this.maxInstances);
    this.instMapleTrunks.castShadow = true;
    this.instMapleTrunks.receiveShadow = true;

    const mapleLeavesGeo = remapBotanicalAtlasUV(createMapleLeavesGeometry(),'leaf');
    this.instMapleLeaves = new THREE.InstancedMesh(mapleLeavesGeo, this.materials.mapleLeaves, this.maxInstances);
    this.instMapleLeaves.castShadow = true;
    this.instMapleLeaves.receiveShadow = true;

    // Berry Bushes (Arbusto de Amoras Silvestres)
    const berryBushGeo = createBerryBushLeavesGeometry();
    this.instBerryBushes = new THREE.InstancedMesh(berryBushGeo, this.materials.bushLeaves, this.maxInstances);
    this.instBerryBushes.castShadow = true;
    this.instBerryBushes.receiveShadow = true;

    const berryOrnamentsGeo = createBerryBushOrnamentsGeometry();
    this.instBerryOrnaments = new THREE.InstancedMesh(berryOrnamentsGeo, this.materials.bushBerries, this.maxInstances);
    this.instBerryOrnaments.castShadow = true;
    this.instBerryOrnaments.receiveShadow = true;

    // Rose Bushes (Arbusto Florido)
    const roseBushGeo = createRoseBushLeavesGeometry();
    this.instRoseBushes = new THREE.InstancedMesh(roseBushGeo, this.materials.roseLeaves, this.maxInstances);
    this.instRoseBushes.castShadow = true;
    this.instRoseBushes.receiveShadow = true;

    const roseFlowersGeo = createRoseBushFlowersGeometry();
    this.instRoseFlowers = new THREE.InstancedMesh(roseFlowersGeo, this.materials.roseFlowers, this.maxInstances);
    this.instRoseFlowers.castShadow = true;
    this.instRoseFlowers.receiveShadow = true;

    // Saguaro Cacti (Oriented +45° for perfect silhouette)
    const cactusGeo = createSaguaroCactusGeometry();
    this.instCacti = new THREE.InstancedMesh(cactusGeo, this.materials.cactus, this.maxInstances);
    this.instCacti.castShadow = true;
    this.instCacti.receiveShadow = true;

    // Stone Walls (Finished Stage & Stage 1 Foundation/Scaffolding)
    const wallGeo = createStoneWallGeometry();
    this.instWalls = new THREE.InstancedMesh(wallGeo, this.materials.wall, this.maxInstances);
    this.instWalls.castShadow = true;
    this.instWalls.receiveShadow = true;

    const woodPalGeo = createWoodPalisadeGeometry();
    this.instWoodWalls = new THREE.InstancedMesh(woodPalGeo, this.materials.woodWall, this.maxInstances);
    this.instWoodWalls.castShadow = true;
    this.instWoodWalls.receiveShadow = true;

    const mixedWallGeo = createMixedWallGeometry();
    this.instMixedWalls = new THREE.InstancedMesh(mixedWallGeo, this.materials.mixedWall, this.maxInstances);
    this.instMixedWalls.castShadow = true;
    this.instMixedWalls.receiveShadow = true;

    const wallSt1Geo = createWallStage1Geometry();
    this.instWallsStage1 = new THREE.InstancedMesh(wallSt1Geo, this.materials.wallBlueprint, this.maxInstances);
    this.instWallsStage1.castShadow = true;
    this.instWallsStage1.receiveShadow = true;

    // Fortified Gates (Closed, Open, and Stage 1 Foundation)
    const gateClosedGeo = createGatehouseClosedGeometry();
    this.instGatesClosed = new THREE.InstancedMesh(gateClosedGeo, this.materials.gate, 400);
    this.instGatesClosed.castShadow = true;
    this.instGatesClosed.receiveShadow = true;

    const gateOpenGeo = createGatehouseOpenGeometry();
    this.instGatesOpen = new THREE.InstancedMesh(gateOpenGeo, this.materials.gate, 400);
    this.instGatesOpen.castShadow = true;
    this.instGatesOpen.receiveShadow = true;

    const gateSt1Geo = createGateStage1Geometry();
    this.instGatesStage1 = new THREE.InstancedMesh(gateSt1Geo, this.materials.gateBlueprint, 400);
    this.instGatesStage1.count = 0;
    this.instGatesStage1.castShadow = true;
    this.instGatesStage1.receiveShadow = true;

    // 30 Distinct House Variations InstancedMeshes (Separate Walls & Roofs)
    const houseWallGeos = [
      createWoodCabinWallGeo(),
      createStoneCottageWallGeo(),
      createThatchedHutWallGeo(),
      createLogLodgeWallGeo(),
      createHalfTimberedWallGeo(),
      createMudBrickAdobeWallGeo(),
      createMountainStiltWallGeo(),
      createLonghouseWallGeo(),
      createBoneOssuaryWallGeo(),
      createWatchtowerVillaWallGeo(),
      createTimberTowerWallGeo(),
      createStoneTownhouseWallGeo(),
      createStiltWatchShackWallGeo(),
      createPlasterSteepleWallGeo(),
      createSingleCabinWallGeo(),
      createSingleStoneCottageWallGeo(),
      createFencedRanchWallGeo(),
      createCourtyardHaciendaWallGeo(),
      createAdobeRanchoWallGeo(),
      createGroundCroftWallGeo(),
      createLShapedVillaWallGeo(),
      createSteppedSanctuaryWallGeo(),
      createOctagonalMillWallGeo(),
      createCantileverChaletWallGeo(),
      createBridgeHouseWallGeo(),
      createSunkenAtriumVillaWallGeo(),
      createMinaretHermitageWallGeo(),
      createBarbicanManorWallGeo(),
      createCruciformGrangeWallGeo()
    ];
    const houseRoofGeos = [
      createWoodCabinRoofGeo(),
      createStoneCottageRoofGeo(),
      createThatchedHutRoofGeo(),
      createLogLodgeRoofGeo(),
      createHalfTimberedRoofGeo(),
      createMudBrickAdobeRoofGeo(),
      createMountainStiltRoofGeo(),
      createLonghouseRoofGeo(),
      createBoneOssuaryRoofGeo(),
      createWatchtowerVillaRoofGeo(),
      createTimberTowerRoofGeo(),
      createStoneTownhouseRoofGeo(),
      createStiltWatchShackRoofGeo(),
      createPlasterSteepleRoofGeo(),
      createSingleCabinRoofGeo(),
      createSingleStoneCottageRoofGeo(),
      createFencedRanchRoofGeo(),
      createCourtyardHaciendaRoofGeo(),
      createAdobeRanchoRoofGeo(),
      createGroundCroftRoofGeo(),
      createLShapedVillaRoofGeo(),
      createSteppedSanctuaryRoofGeo(),
      createOctagonalMillRoofGeo(),
      createCantileverChaletRoofGeo(),
      createBridgeHouseRoofGeo(),
      createSunkenAtriumVillaRoofGeo(),
      createMinaretHermitageRoofGeo(),
      createBarbicanManorRoofGeo(),
      createCruciformGrangeRoofGeo()
    ];

    this.instHouseWallVariants = houseWallGeos.map((geo, idx) => {
      const mesh = new THREE.InstancedMesh(geo, this.materials.houseWallVariants[idx], 200);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      return mesh;
    });

    this.instHouseRoofVariants = houseRoofGeos.map((geo, idx) => {
      const mesh = new THREE.InstancedMesh(geo, this.materials.houseRoofVariants[idx], 200);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      return mesh;
    });

    // 7 Distinct Leader House / Chieftain Palace Variations (3x3 Footprint, 7 Stories)
    const leaderWallGeos = [
      createLeaderCitadelWallGeo(),
      createLeaderJarlHallWallGeo(),
      createLeaderZigguratWallGeo(),
      createLeaderPagodaWallGeo(),
      createLeaderSanctuaryWallGeo(),
      createLeaderMonolithWallGeo(),
      createLeaderImperialWallGeo()
    ];
    const leaderRoofGeos = [
      createLeaderCitadelRoofGeo(),
      createLeaderJarlHallRoofGeo(),
      createLeaderZigguratRoofGeo(),
      createLeaderPagodaRoofGeo(),
      createLeaderSanctuaryRoofGeo(),
      createLeaderMonolithRoofGeo(),
      createLeaderImperialRoofGeo()
    ];

    this.instLeaderHouseWallVariants = leaderWallGeos.map((geo, idx) => {
      const mesh = new THREE.InstancedMesh(geo, this.materials.leaderWallVariants[idx], 50);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      return mesh;
    });

    this.instLeaderHouseRoofVariants = leaderRoofGeos.map((geo, idx) => {
      const mesh = new THREE.InstancedMesh(geo, this.materials.leaderRoofVariants[idx], 50);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      return mesh;
    });

    // Fallback House Geometries for Backward-Compatibility
    const houseWallGeo = new THREE.BoxGeometry(1.5, 1.2, 1.5); houseWallGeo.translate(0, 0.6, 0);
    this.instHouseWalls = new THREE.InstancedMesh(houseWallGeo, this.materials.houseWall, 100);
    this.instHouseRoofs = new THREE.InstancedMesh(createPitchedRoofGeometry(1.68, 1.68, 0.78), this.materials.houseRoof, 100);
    this.instWoodHouseWalls = this.instHouseWallVariants[0];
    this.instWoodHouseRoofs = this.instHouseRoofVariants[0];
    this.instStoneHouseWalls = this.instHouseWallVariants[1];
    this.instStoneHouseRoofs = this.instHouseRoofVariants[1];
    this.instBoneHouseWalls = this.instHouseWallVariants[8];
    this.instBoneHouseRoofs = this.instHouseRoofVariants[8];

    // Bone Wall (Rib Fence + Skulls)
    const boneWallGeo = createBoneWallGeometry();
    this.instBoneWalls = new THREE.InstancedMesh(boneWallGeo, this.materials.boneWall, this.maxInstances);
    this.instBoneWalls.castShadow = true;
    this.instBoneWalls.receiveShadow = true;

    // 2 Variations of Clan Stockpile Warehouses (Timber Barn vs Stone Depot)
    const whWallGeos = [createWarehouseWallGeo0(), createWarehouseWallGeo1()];
    const whRoofGeos = [createWarehouseRoofGeo0(), createWarehouseRoofGeo1()];
    this.instWarehouseWalls = whWallGeos.map((geo, idx) => {
      const mesh = new THREE.InstancedMesh(geo, this.materials.warehouseWalls[idx], 100);
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
      return mesh;
    });
    this.instWarehouseRoofs = whRoofGeos.map((geo, idx) => {
      const mesh = new THREE.InstancedMesh(geo, this.materials.warehouseRoofs[idx], 100);
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
      return mesh;
    });
    this.instWarehouses = this.instWarehouseWalls; // Backward compatibility

    // 2 Variations of Slaughterhouses (Timber vs Stone)
    const shWallGeos = [createTimberAbatedouroWallGeo(), createStoneAbatedouroWallGeo()];
    const shRoofGeos = [createTimberAbatedouroRoofGeo(), createStoneAbatedouroRoofGeo()];
    this.instSlaughterhouseWalls = shWallGeos.map((geo, idx) => {
      const mesh = new THREE.InstancedMesh(geo, this.materials.slaughterhouseWalls[idx], 100);
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
      return mesh;
    });
    this.instSlaughterhouseRoofs = shRoofGeos.map((geo, idx) => {
      const mesh = new THREE.InstancedMesh(geo, this.materials.slaughterhouseRoofs[idx], 100);
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
      return mesh;
    });
    this.instSlaughterhouses = this.instSlaughterhouseWalls; // Backward compatibility

    // 2 Variations of Kitchens (Brick Oven vs Timber Smokery)
    const kitWallGeos = [createBrickOvenKitchenWallGeo(), createTimberSmokeryKitchenWallGeo()];
    const kitRoofGeos = [createBrickOvenKitchenRoofGeo(), createTimberSmokeryKitchenRoofGeo()];
    this.instKitchenWalls = kitWallGeos.map((geo, idx) => {
      const mesh = new THREE.InstancedMesh(geo, this.materials.kitchenWalls[idx], 100);
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
      return mesh;
    });
    this.instKitchenRoofs = kitRoofGeos.map((geo, idx) => {
      const mesh = new THREE.InstancedMesh(geo, this.materials.kitchenRoofs[idx], 100);
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
      return mesh;
    });
    this.instKitchens = this.instKitchenWalls; // Backward compatibility

    // 3D Ancient Stone Water Well with Timber Frame & Terracotta Roof Canopy
    const wellBaseGeo = createWaterWellBaseGeometry();
    const wellWoodGeo = createWaterWellWoodGeometry();
    const wellRoofGeo = createWaterWellRoofGeometry();
    this.instWaterWellBase = new THREE.InstancedMesh(wellBaseGeo, this.materials.waterWellBase, 200);
    this.instWaterWellWood = new THREE.InstancedMesh(wellWoodGeo, this.materials.waterWellWood, 200);
    this.instWaterWellRoof = new THREE.InstancedMesh(wellRoofGeo, this.materials.waterWellRoof, 200);
    for (const wMesh of [this.instWaterWellBase, this.instWaterWellWood, this.instWaterWellRoof]) {
      wMesh.castShadow = true;
      wMesh.receiveShadow = true;
      wMesh.frustumCulled = false;
    }

    // Progressive Construction Stages
    // Stage 0: Pegs & String Layout (0 materials)
    const pegsGeo = createHousePegsGeometry();
    this.instHousePegs = new THREE.InstancedMesh(pegsGeo, this.materials.houseBlueprint, 400);
    this.instHousePegs.castShadow = true;

    // Stage 1: Foundation Slab + 4 Posts (1 to 15 materials)
    const st1Geo = createHouseStage1Geometry();
    this.instHouseStage1 = new THREE.InstancedMesh(st1Geo, this.materials.houseBlueprint, 400);
    this.instHouseStage1.castShadow = true;
    this.instHouseStage1.receiveShadow = true;

    // Stage 2: Foundation + Posts + Cross Beams + Half Stone Walls (16 to 34 materials)
    const st2Geo = createHouseStage2Geometry();
    this.instHouseStage2 = new THREE.InstancedMesh(st2Geo, this.materials.houseBlueprint, 400);
    this.instHouseStage2.castShadow = true;
    this.instHouseStage2.receiveShadow = true;

    // Stage 3: Full Stone Walls + Roof Rafter Skeleton (35 to 49 materials)
    const st3Geo = createHouseStage3Geometry();
    this.instHouseStage3 = new THREE.InstancedMesh(st3Geo, this.materials.houseBlueprint, 400);
    this.instHouseStage3.castShadow = true;
    this.instHouseStage3.receiveShadow = true;

    // 3D Volumetric Resource Items (Wood Logs and Stone Blocks)
    const woodLogGeo = createWoodLogGeometry();
    this.instWoodLogs = new THREE.InstancedMesh(woodLogGeo, this.materials.woodLog, this.maxInstances);
    this.instWoodLogs.castShadow = true;
    this.instWoodLogs.receiveShadow = true;

    const stoneItemGeo = createStoneItemGeometry();
    this.instStoneItems = new THREE.InstancedMesh(stoneItemGeo, this.materials.stoneItem, this.maxInstances);
    this.instStoneItems.castShadow = true;
    this.instStoneItems.receiveShadow = true;

    // 3D Standing Torches (Lit & Unlit Posts + Flames)
    const standingTorchGeo = createStandingTorchGeometry();
    this.instTorches = new THREE.InstancedMesh(standingTorchGeo, this.materials.woodWall, 600);
    this.instTorches.castShadow = true;
    this.instTorches.receiveShadow = true;

    const standingTorchUnlitGeo = createStandingTorchUnlitGeometry();
    this.instTorchesUnlit = new THREE.InstancedMesh(standingTorchUnlitGeo, this.materials.woodWall, 600);
    this.instTorchesUnlit.castShadow = true;
    this.instTorchesUnlit.receiveShadow = true;

    const torchFlameGeo = createStandingTorchFlameGeometry();
    this.instTorchFlames = new THREE.InstancedMesh(torchFlameGeo, this.materials.torchFlames, 600);

    // 3D Wood Campfires & Flames
    const woodCampfireGeo = createWoodCampfireGeometry();
    this.instWoodCampfires = new THREE.InstancedMesh(woodCampfireGeo, this.materials.woodWall, 600);
    this.instWoodCampfires.castShadow = true;
    this.instWoodCampfires.receiveShadow = true;

    const campfireFlameGeo = createCampfireFlameGeometry();
    this.instCampfireFlames = new THREE.InstancedMesh(campfireFlameGeo, this.materials.campfireFlames, 600);

    // 3D Roads & Snap Points (Paved Flat Mud / Dirt Path Slabs & Cobblestone Snap Points)
    const roadGeo = new THREE.BoxGeometry(0.96, 0.04, 0.96);
    roadGeo.translate(0, 0.02, 0);
    this.instRoads = new THREE.InstancedMesh(roadGeo, this.materials.road, 1600);
    this.instRoads.receiveShadow = true;

    const roadSnapGeo = new THREE.BoxGeometry(0.96, 0.05, 0.96);
    roadSnapGeo.translate(0, 0.025, 0);
    this.instRoadSnaps = new THREE.InstancedMesh(roadSnapGeo, this.materials.roadSnap, 1600);
    this.instRoadSnaps.receiveShadow = true;

    // 3D Water Stilt Platform Foundation for Houses & Buildings over water
    const waterPlatformGeo = createWaterPlatformGeometry();
    this.instWaterPlatforms = new THREE.InstancedMesh(waterPlatformGeo, this.materials.waterPlatform, 800);
    this.instWaterPlatforms.count = 0;
    this.instWaterPlatforms.receiveShadow = true;
    this.instWaterPlatforms.castShadow = true;

    // Disable Frustum Culling on Instanced Meshes (Manual Viewport Spatial Grid Culling is active)
    this.instOakTrunks.frustumCulled = false;
    this.instOakLeaves.frustumCulled = false;
    this.instPalmTrunks.frustumCulled = false;
    this.instPalmFronds.frustumCulled = false;
    this.instTropicalFruits.frustumCulled = false;
    this.instBananaStems.frustumCulled=false;this.instBananaLeaves.frustumCulled=false;this.instBananaFruits.frustumCulled=false;
    this.instPapayaTrunks.frustumCulled=false;this.instPapayaLeaves.frustumCulled=false;this.instPapayaFruits.frustumCulled=false;
    this.instPineTrunks.frustumCulled = false;
    this.instPineLeaves.frustumCulled = false;
    this.instCacti.frustumCulled = false;
    this.instWalls.frustumCulled = false;
    this.instWoodWalls.frustumCulled = false;
    this.instMixedWalls.frustumCulled = false;
    this.instBoneWalls.frustumCulled = false;
    this.instWallsStage1.frustumCulled = false;
    this.instGatesClosed.frustumCulled = false;
    this.instGatesOpen.frustumCulled = false;
    this.instGatesStage1.frustumCulled = false;
    for (const w of this.instWarehouseWalls) w.frustumCulled = false;
    for (const w of this.instWarehouseRoofs) w.frustumCulled = false;
    for (const s of this.instSlaughterhouseWalls) s.frustumCulled = false;
    for (const s of this.instSlaughterhouseRoofs) s.frustumCulled = false;
    for (const k of this.instKitchenWalls) k.frustumCulled = false;
    for (const k of this.instKitchenRoofs) k.frustumCulled = false;
    this.instWaterWellBase.frustumCulled = false;
    this.instWaterWellWood.frustumCulled = false;
    this.instWaterWellRoof.frustumCulled = false;
    for (const hw of this.instHouseWallVariants) hw.frustumCulled = false;
    for (const hr of this.instHouseRoofVariants) hr.frustumCulled = false;
    this.instHouseWalls.frustumCulled = false;
    this.instOakTrunks.frustumCulled = false;
    this.instOakLeaves.frustumCulled = false;
    this.instPineTrunks.frustumCulled = false;
    this.instPineLeaves.frustumCulled = false;
    this.instCherryTrunks.frustumCulled = false;
    this.instCherryLeaves.frustumCulled = false;
    this.instBirchTrunks.frustumCulled = false;
    this.instBirchLeaves.frustumCulled = false;
    this.instMapleTrunks.frustumCulled = false;
    this.instMapleLeaves.frustumCulled = false;
    this.instBerryBushes.frustumCulled = false;
    this.instBerryOrnaments.frustumCulled = false;
    this.instRoseBushes.frustumCulled = false;
    this.instRoseFlowers.frustumCulled = false;
    this.instCacti.frustumCulled = false;
    this.instWalls.frustumCulled = false;
    this.instWoodWalls.frustumCulled = false;
    this.instMixedWalls.frustumCulled = false;
    this.instBoneWalls.frustumCulled = false;
    this.instWallsStage1.frustumCulled = false;
    this.instGatesClosed.frustumCulled = false;
    this.instGatesOpen.frustumCulled = false;
    this.instGatesStage1.frustumCulled = false;
    for (const ww of this.instWarehouseWalls) ww.frustumCulled = false;
    for (const wr of this.instWarehouseRoofs) wr.frustumCulled = false;
    for (const sw of this.instSlaughterhouseWalls) sw.frustumCulled = false;
    for (const sr of this.instSlaughterhouseRoofs) sr.frustumCulled = false;
    for (const kw of this.instKitchenWalls) kw.frustumCulled = false;
    for (const kr of this.instKitchenRoofs) kr.frustumCulled = false;
    this.instWaterWellBase.frustumCulled = false;
    this.instWaterWellWood.frustumCulled = false;
    this.instWaterWellRoof.frustumCulled = false;
    for (const hw of this.instHouseWallVariants) hw.frustumCulled = false;
    for (const hr of this.instHouseRoofVariants) hr.frustumCulled = false;
    this.instHouseWalls.frustumCulled = false;
    this.instHouseRoofs.frustumCulled = false;
    this.instHousePegs.frustumCulled = false;
    this.instHouseStage1.frustumCulled = false;
    this.instHouseStage2.frustumCulled = false;
    this.instHouseStage3.frustumCulled = false;
    for (const hw of this.instLeaderHouseWallVariants) hw.frustumCulled = false;
    for (const hr of this.instLeaderHouseRoofVariants) hr.frustumCulled = false;
    this.instWoodLogs.frustumCulled = false;
    this.instStoneItems.frustumCulled = false;
    this.instTorches.frustumCulled = false;
    this.instTorchesUnlit.frustumCulled = false;
    this.instTorchFlames.frustumCulled = false;
    this.instWoodCampfires.frustumCulled = false;
    this.instCampfireFlames.frustumCulled = false;
    this.instRoads.frustumCulled = false;
    this.instRoadSnaps.frustumCulled = false;
    this.instWaterPlatforms.frustumCulled = false;

    this.instancedGroup = new THREE.Group();
    this.instancedGroup.add(
      this.instOakTrunks, this.instOakLeaves,this.instTropicalTreeBlooms,
      this.instPalmTrunks, this.instPalmFronds,this.instFanPalmFronds,this.instTravellerPalms,
      this.instTropicalFruits,
      this.instBananaStems,this.instBananaLeaves,this.instBananaFruits,
      this.instPapayaTrunks,this.instPapayaLeaves,this.instPapayaFruits,
      this.instBroadLeafPlants,this.instTropicalFoliage,this.instTropicalFlowerStems,this.instTropicalFlowerHeads,this.instWaterLilyPads,this.instWaterLilyFlowers,
      this.instPineTrunks, this.instPineLeaves,
      this.instCherryTrunks, this.instCherryLeaves,
      this.instBirchTrunks, this.instBirchLeaves,
      this.instMapleTrunks, this.instMapleLeaves,
      this.instBerryBushes, this.instBerryOrnaments,
      this.instRoseBushes, this.instRoseFlowers,
      this.instCacti, this.instWalls, this.instWoodWalls, this.instMixedWalls, this.instBoneWalls, this.instWallsStage1,
      this.instGatesClosed, this.instGatesOpen, this.instGatesStage1,
      ...this.instWarehouseWalls, ...this.instWarehouseRoofs,
      ...this.instSlaughterhouseWalls, ...this.instSlaughterhouseRoofs,
      ...this.instKitchenWalls, ...this.instKitchenRoofs,
      this.instWaterWellBase, this.instWaterWellWood, this.instWaterWellRoof,
      ...this.instHouseWallVariants,
      ...this.instHouseRoofVariants,
      ...this.instLeaderHouseWallVariants,
      ...this.instLeaderHouseRoofVariants,
      this.instHouseWalls, this.instHouseRoofs,
      this.instHousePegs, this.instHouseStage1,
      this.instHouseStage2, this.instHouseStage3,
      this.instWoodLogs, this.instStoneItems,
      this.instTorches, this.instTorchesUnlit, this.instTorchFlames,
      this.instWoodCampfires, this.instCampfireFlames,
      this.instRoads, this.instRoadSnaps,
      this.instWaterPlatforms
    );
    this.wildCrops=new BotanicalTreeInstances(THREE,this.instancedGroup,this.materials.botanicalTree,this.maxInstances,createFarmPlantGeometry);
    this.botanicalTrees=new BotanicalTreeInstances(THREE,this.instancedGroup,this.materials.botanicalTree,this.maxInstances);
    this.scene.add(this.instancedGroup);

    // Dynamic Billboard Entities (Creatures, Humanoids, Items)
    this.billboardGeo = new THREE.PlaneGeometry(1.0, 1.0);
    this.billboardGeo.translate(0, 0.50, 0);
    this.entityGroup = new THREE.Group();
    this.scene.add(this.entityGroup);
    this.entitySprites = new Map();
    this.cityCitizenBatches=new CityCitizenBatches(THREE,this.entityGroup,this.billboardGeo);
    this.cityCitizenModels=new CityCitizenModels(THREE,this.entityGroup,{lazySecondaryClips:true,decorateMaterial:material=>{
      this.normalMapControl.register(material);
      const cacheKey=material.customProgramCacheKey.bind(material);
      applyRetroDitherToMaterial(material,32,1.0);
      material.customProgramCacheKey=()=>`${cacheKey()}:citizen-smooth-dither-1`;
    }});
    this.cityCitizenModels.clothingPhotoHost=this;
    this.cityAnimalModels=new CityAnimalModels(THREE,this.entityGroup,{decorateMaterial:material=>{
      const cacheKey=material.customProgramCacheKey.bind(material);
      applyRetroDitherToMaterial(material,32,1.0);
      material.customProgramCacheKey=()=>`${cacheKey()}:animal-smooth-dither-1`;
    }});
    this.selectionOutline=new SelectionOutline(THREE,this.entityGroup);
    this._outlineResVec=new THREE.Vector2();
    this.citizenViewProjection=new THREE.Vector3();

    // Floating UI Group (Emotes, Held Items & Clan House Flags)
    this.uiIconGeo = new THREE.PlaneGeometry(0.40, 0.40);
    this.uiIconGeo.translate(0, 0.20, 0);

    this.flagGeo = new THREE.PlaneGeometry(0.70, 0.50);
    this.flagGeo.translate(0.35, 0.25, 0);

    this.floatingUiGroup = new THREE.Group();
    this.floatingUiGroup.visible = true; // Rendered directly in 3D scene (scaled with resolution scale)
    this.scene.add(this.floatingUiGroup);
    this.floatingUiSprites = new Map();

    // Terrain & Water Groups
    this.terrainGroup = new THREE.Group();
    this.scene.add(this.terrainGroup);

    this.waterGroup = new THREE.Group();
    this.scene.add(this.waterGroup);

    // RCT Dark Quad Line Overlay Group (for GRID mode)
    this.rctGridLineGroup = new THREE.Group();
    this.rctGridLineGroup.visible = false;
    this.scene.add(this.rctGridLineGroup);

    // Claimed Clan Territory 3D Overlay Group
    this.territoryGroup = new THREE.Group();
    this.scene.add(this.territoryGroup);
    this.lastVisualizedGroupId = null;

    // 3D Editor Selection Cursor (Terrain draped polygon + outline)
    this.editorCursorGeo = new THREE.BufferGeometry();
    this.editorCursorMat = new THREE.MeshBasicMaterial({
      color: 0xffe600,
      transparent: true,
      opacity: 0.45,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -4.0,
      polygonOffsetUnits: -4.0
    });
    this.editorCursorMesh = new THREE.Mesh(this.editorCursorGeo, this.editorCursorMat);
    this.editorCursorMesh.renderOrder = 999;
    this.editorCursorMesh.frustumCulled = false;
    this.editorCursorMesh.visible = false;
    this.scene.add(this.editorCursorMesh);

    this.editorCursorLineGeo = new THREE.BufferGeometry();
    this.editorCursorLineMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      linewidth: 2,
      transparent: true,
      opacity: 0.95,
      depthTest: true,
      depthWrite: false
    });
    this.editorCursorLine = new THREE.LineSegments(this.editorCursorLineGeo, this.editorCursorLineMat);
    this.editorCursorLine.renderOrder = 1000;
    this.editorCursorLine.frustumCulled = false;
    this.editorCursorLine.visible = false;
    this.scene.add(this.editorCursorLine);

    // Raycaster & Ground Plane
    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    // Persistent reusable collections to eliminate per-frame GC allocations
    this._activeIds = new Set();
    this._activeUiIds = new Set();
    this._occupiedHouseTiles = new Set();
    this._clanGroups = new Map();
    this._knownZones = new Set();
    this._visibleEntitiesArray = [];
    this._mMatrix = new THREE.Matrix4();
    this._scaleMatrix = new THREE.Matrix4();
    this._platMat = new THREE.Matrix4();
    this.tempColor1 = new THREE.Color();
    this._warehouseCounts = [0, 0];
    this._slaughterhouseCounts = [0, 0];
    this._kitchenCounts = [0, 0];
    this._houseVariantCounts = new Array(30).fill(0);
    this._leaderVariantCounts = new Array(7).fill(0);

    this.lastInstCamTileX = -9999;
    this.lastInstCamTileY = -9999;
    this.lastInstZoom = -1;
    this.lastInstVisibleCount = -1;
    this._forceInstUpdate = true;

    // 3D Procedural Sky Clouds (High altitude layer)
    const cloudGeo = new THREE.PlaneGeometry(1600, 1600, 16, 16);
    cloudGeo.rotateX(-Math.PI / 2);
    this.cloudMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0.0 },
        uFade: { value: 0.0 },
        uSunColor: { value: new THREE.Color(1.0, 1.0, 1.0) },
        uAmbColor: { value: new THREE.Color(0.6, 0.7, 0.8) }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uFade;
        uniform vec3 uSunColor;
        uniform vec3 uAmbColor;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i + vec2(0.0,0.0)), hash(i + vec2(1.0,0.0)), u.x),
                     mix(hash(i + vec2(0.0,1.0)), hash(i + vec2(1.0,1.0)), u.x), u.y);
        }
        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; ++i) {
            v += a * noise(p);
            p *= 2.05;
            a *= 0.5;
          }
          return v;
        }

        const mat4 bayerMatrix = mat4(
          0.0/16.0,  8.0/16.0,  2.0/16.0, 10.0/16.0,
          12.0/16.0, 4.0/16.0, 14.0/16.0,  6.0/16.0,
          3.0/16.0, 11.0/16.0,  1.0/16.0,  9.0/16.0,
          15.0/16.0, 7.0/16.0, 13.0/16.0,  5.0/16.0
        );

        void main() {
          if (uFade <= 0.01) discard;

          // Scaled up vUv for smaller, more numerous clouds
          vec2 uv = vUv * 28.0 + vec2(uTime * 0.002, uTime * 0.001);
          float n = fbm(uv);
          // Increased density by lowering the thresholds
          float density = smoothstep(0.40, 0.70, n);

          float effectiveAlpha = density * uFade;

          // Clean empty areas BEFORE dithering to prevent stray dots on 0.0 threshold
          if (effectiveAlpha <= 0.02) {
            discard; 
          }

          ivec2 pixelCoord = ivec2(mod(gl_FragCoord.xy, 4.0));
          float ditherThreshold = bayerMatrix[pixelCoord.x][pixelCoord.y];

          if (effectiveAlpha < ditherThreshold) {
            discard;
          }

          vec3 cloudCol = mix(uAmbColor, uSunColor, density);
          gl_FragColor = vec4(cloudCol, 1.0);
        }
      `,
      depthWrite: false,
      depthTest: true,
      side: THREE.DoubleSide
    });
    this.cloudMesh = new THREE.Mesh(cloudGeo, this.cloudMat);
    this.cloudMesh.position.set(512, 55.0, 512);
    this.cloudMesh.renderOrder = 500;
    this.cloudMesh.frustumCulled = false;
    this.scene.add(this.cloudMesh);

    // 3D Celestial Orbit Group (Sun, Moon & God Rays in Perspective Mode)
    this.celestialGroup = new THREE.Group();
    this.scene.add(this.celestialGroup);

    // 1. Pixelated & Heavy-Dithered Sun Billboard + God Rays
    const sunTex = createDitheredCelestialTexture("sun");
    const sunGeo = new THREE.PlaneGeometry(18, 18);
    const sunMat = new THREE.MeshBasicMaterial({
      map: sunTex,
      transparent: true,
      alphaTest: 0.02,
      depthWrite: false,
      depthTest: true,
      fog: false,
      side: THREE.DoubleSide
    });
    this.sunMesh = new THREE.Mesh(sunGeo, sunMat);
    this.sunMesh.renderOrder = 400;

    const sunGodRaysTex = createDitheredGodRaysTexture("sun");
    const sunGodRaysGeo = new THREE.PlaneGeometry(42, 42);
    const sunGodRaysMat = new THREE.MeshBasicMaterial({
      map: sunGodRaysTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      fog: false,
      side: THREE.DoubleSide
    });
    this.sunGodRaysMesh = new THREE.Mesh(sunGodRaysGeo, sunGodRaysMat);
    this.sunGodRaysMesh.renderOrder = 405;
    this.sunMesh.add(this.sunGodRaysMesh);
    this.celestialGroup.add(this.sunMesh);

    // 2. Pixelated & Heavy-Dithered Moon Billboard + God Rays
    const moonTex = createDitheredCelestialTexture("moon");
    const moonGeo = new THREE.PlaneGeometry(15, 15);
    const moonMat = new THREE.MeshBasicMaterial({
      map: moonTex,
      transparent: true,
      alphaTest: 0.02,
      depthWrite: false,
      depthTest: true,
      fog: false,
      side: THREE.DoubleSide
    });
    this.moonMesh = new THREE.Mesh(moonGeo, moonMat);
    this.moonMesh.renderOrder = 400;

    const moonGodRaysTex = createDitheredGodRaysTexture("moon");
    const moonGodRaysGeo = new THREE.PlaneGeometry(36, 36);
    const moonGodRaysMat = new THREE.MeshBasicMaterial({
      map: moonGodRaysTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      fog: false,
      side: THREE.DoubleSide
    });
    this.moonGodRaysMesh = new THREE.Mesh(moonGodRaysGeo, moonGodRaysMat);
    this.moonGodRaysMesh.renderOrder = 405;
    this.moonMesh.add(this.moonGodRaysMesh);
    this.celestialGroup.add(this.moonMesh);
    this.celestialGroup.visible = false;

    // 3. Pixel-Dithered Optical Lens Flare System (1P/3P)
    this.lensFlareGroup = new THREE.Group();
    this.scene.add(this.lensFlareGroup);
    this.lensFlareElements = [];

    const flareConfigs = [
      { variant: 0, scale: 0.09, factor: 0.35, color: 0xcc8833 },
      { variant: 1, scale: 0.14, factor: 0.70, color: 0x4488cc },
      { variant: 0, scale: 0.06, factor: 1.10, color: 0xccaa44 },
      { variant: 2, scale: 0.10, factor: -0.25, color: 0xcc6622 }
    ];

    for (const cfg of flareConfigs) {
      const fTex = createDitheredLensFlareTexture(cfg.variant);
      const fGeo = new THREE.PlaneGeometry(1.0, 1.0);
      const fMat = new THREE.MeshBasicMaterial({
        map: fTex,
        color: cfg.color,
        transparent: true,
        opacity: 0.40,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: false,
        fog: false,
        side: THREE.DoubleSide
      });
      const fMesh = new THREE.Mesh(fGeo, fMat);
      fMesh.renderOrder = 999;
      this.lensFlareGroup.add(fMesh);
      this.lensFlareElements.push({ mesh: fMesh, cfg: cfg });
    }
    this.lensFlareGroup.visible = false;
  }

  // ---------------------------------------------------------------------------
  // Resolution Downscaling (50% Retro Pixel -> 75% Balanced -> 100% Native HD)
  // ---------------------------------------------------------------------------

  updateRendererResolution() {
    const internalW = Math.max(160, Math.floor(this.width * this.scaleFactor));
    const internalH = Math.max(120, Math.floor(this.height * this.scaleFactor));
    const rawDpr = Math.max(1, Number(globalThis.window?.devicePixelRatio) || 1);
    const maxDpr = this.maxPresentationDpr ?? (this.mobilePerformanceMode ? 1 : 2);
    const dpr = Math.min(rawDpr, maxDpr);
    this.pixelPresentationEnabled = dpr > 1;
    // Render the scene at the selected scale, but copy its pixels to a native
    // framebuffer. CSS fractional upscaling can soften pixels on Android.
    this.renderer.setPixelRatio(1.0);
    this.renderer.setSize(
      this.pixelPresentationEnabled ? Math.round(this.width * dpr) : internalW,
      this.pixelPresentationEnabled ? Math.round(this.height * dpr) : internalH,
      false
    );
    this.presentationTarget?.setSize(internalW, internalH);
    if (this.renderTarget) {
      this.renderTarget.setSize(internalW, internalH);
    }

    const canvasDom = this.renderer.domElement;
    if (canvasDom) {
      canvasDom.style.imageRendering = this.scaleFactor < 1.0 ? "pixelated" : "auto";
    }
  }

  presentPixels() {
    if (!this.pixelPresentationEnabled) return;
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.presentationScene, this.postCamera);
  }

  setMobilePerformanceMode(enabled) {
    enabled = !!enabled;
    const changed = this.mobilePerformanceMode !== enabled;
    this.mobilePerformanceMode = enabled;
    this.maxPresentationDpr = enabled ? 1 : 2;
    this.botanicalTrees?.setMobileMode?.(enabled);
    this.wildCrops?.setMobileMode?.(enabled);
    this.updateRendererResolution();
    if (changed) {
      this._terrainViewportCache && (this._terrainViewportCache.camera = null);
      this.invalidateTerrainAt(NaN, NaN);
      this.forceStaticInstanceUpdate();
    }
  }

  setTerrainOptimizations(enabled) {
    enabled=!!enabled;
    if((this.terrainOptimizationsEnabled!==false)===enabled)return;
    this.terrainOptimizationsEnabled=enabled;
    stopTerrainIdleWork(this);
    this.invalidateTerrainAt(NaN,NaN);
  }

  setResolutionScale(factor) {
    this.scaleFactor = Math.max(0.25, Math.min(2.0, Number(factor) || 1.0));
    this.updateRendererResolution();
  }

  get resolutionScale() {
    return this.scaleFactor;
  }

  set resolutionScale(val) {
    this.setResolutionScale(val);
  }

  toggleResolution() {
    if (this.scaleFactor === 0.25) {
      this.scaleFactor = 1.0;
    } else if (this.scaleFactor === 0.5) {
      this.scaleFactor = 0.25;
    } else if (this.scaleFactor === 0.75) {
      this.scaleFactor = 0.5;
    } else {
      this.scaleFactor = 0.75;
    }
    this.updateRendererResolution();
    return this.getResolutionName();
  }

  getResolutionName() {
    if (this.scaleFactor === 0.75) return "75%";
    if (this.scaleFactor === 0.5) return "50%";
    if (this.scaleFactor === 0.25) return "25%";
    return "100%";
  }

  // ---------------------------------------------------------------------------
  // Wireframe Mode Cycling (OFF -> GRID -> FULL -> OFF)
  // ---------------------------------------------------------------------------

  toggleWireframe() {
    this.wireframeMode = (this.wireframeMode + 1) % 3;
    this.invalidateTerrainAt(NaN, NaN);
    
    if (this.wireframeMode === 0) {
      this.rctGridLineGroup.visible = false;
      for (const mat of Object.values(this.materials)) {
        if (mat) mat.wireframe = false;
      }
    } else if (this.wireframeMode === 1) {
      this.rctGridLineGroup.visible = true;
      for (const mat of Object.values(this.materials)) {
        if (mat) mat.wireframe = false;
      }
    } else if (this.wireframeMode === 2) {
      this.rctGridLineGroup.visible = false;
      for (const mat of Object.values(this.materials)) {
        if (mat) mat.wireframe = true;
      }
    }

    return this.getWireframeModeName();
  }

  getWireframeModeName() {
    if (this.wireframeMode === 1) return "GRID";
    if (this.wireframeMode === 2) return "FULL";
    return "OFF";
  }

  toggleShadows() {
    this.shadowsEnabled = !this.shadowsEnabled;
    this.renderer.shadowMap.enabled = this.shadowsEnabled;
    this.sunLight.castShadow = this.shadowsEnabled;
    if(this.shadowsEnabled){this.renderer.shadowMap.needsUpdate=true;this._lastShadowRefreshAt=performance.now();this._shadowFramesSinceRefresh=0;this._lastShadowRefreshCamX=this.camX;this._lastShadowRefreshCamY=this.camY;}
    this.scene.traverse((obj) => {
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach(m => m.needsUpdate = true);
        else obj.material.needsUpdate = true;
      }
    });
    return this.getShadowsModeName();
  }

  getShadowsModeName() {
    return this.shadowsEnabled ? "ON" : "OFF";
  }

  setShadowQuality(res = 2048) {
    if (!this.sunLight || !this.sunLight.shadow) return;
    this.sunLight.shadow.mapSize.width = res;
    this.sunLight.shadow.mapSize.height = res;
    if (this.sunLight.shadow.map) {
      this.sunLight.shadow.map.dispose();
      this.sunLight.shadow.map = null;
    }
  }

  isShadowsActive() {
    return this.shadowsEnabled;
  }

  forceStaticInstanceUpdate() {
    this._forceInstUpdate = true;
  }

  applyAnisotropyForMode(isPersp = this.isPerspectiveActive()) {
    const effectsEnabledForView = isPersp;
    const aniso = effectsEnabledForView ? (this.graphicOptions.anisotropy || 4) : 1;
    currentGlobalAnisotropy = aniso;

    for (const tex of REGISTERED_TEXTURES) {
      applyTextureAnisotropy(tex, aniso);
    }

    const scanDict = (dict) => {
      if (!dict) return;
      for (const val of Object.values(dict)) {
        if (Array.isArray(val)) {
          for (const m of val) scanMat(m);
        } else {
          scanMat(val);
        }
      }
    };

    const scanMat = (mat) => {
      if (!mat) return;
      if (mat.map) applyTextureAnisotropy(mat.map, aniso);
      if (mat.normalMap) applyTextureAnisotropy(mat.normalMap, aniso);
      if (mat.roughnessMap) applyTextureAnisotropy(mat.roughnessMap, aniso);
      if (mat.metalnessMap) applyTextureAnisotropy(mat.metalnessMap, aniso);
      if (mat.alphaMap) applyTextureAnisotropy(mat.alphaMap, aniso);
    };

    scanDict(this.materialsIso);
    scanDict(this.materialsPerspective);
  }

  setAnisotropy(level) {
    const maxAniso = this.renderer?.capabilities?.getMaxAnisotropy ? this.renderer.capabilities.getMaxAnisotropy() : 16;
    let aniso = 1;
    if (typeof level === "number") {
      aniso = Math.max(1, Math.min(level, maxAniso));
    } else if (level === "2X" || level === 2) {
      aniso = Math.min(2, maxAniso);
    } else if (level === "4X" || level === 4) {
      aniso = Math.min(4, maxAniso);
    } else if (level === "8X" || level === 8) {
      aniso = Math.min(8, maxAniso);
    } else if (level === "16X" || level === 16) {
      aniso = Math.min(16, maxAniso);
    } else {
      aniso = 1;
    }

    this.graphicOptions.anisotropy = aniso;
    this.applyAnisotropyForMode(this.isPerspectiveActive());
  }

  setGraphicOptions(opts) {
    if (!opts) return;
    if(opts.normalMaps!==undefined&&(opts.normalMaps!==false)!==this.normalMapControl.enabled){
      // Visit existing meshes only when settings change; new groups register at creation.
      this.normalMapControl.registerGroup(this.scene);
      this.normalMapControl.setEnabled(opts.normalMaps);
    }
    Object.assign(this.graphicOptions, opts);
    if(opts.nightLightLimit!==undefined)this.setNightLightLimit(opts.nightLightLimit);
    if (opts.anisotropy !== undefined) {
      this.setAnisotropy(opts.anisotropy);
    }
    this.syncActiveMaterials(this.isPerspectiveActive());
  }

  setNightLightLimit(value){
    const next=Math.max(32,Math.min(this.nightLightLimitCeiling,Math.floor(Number(value)||32)));
    if(next===this.maxNightLights)return;
    while(this.nightLightPool.length<next){
      const light=new THREE.PointLight(0xffaa44,0,24,1.2);light.castShadow=false;light.visible=false;if(!this.nightLighting)this.scene.add(light);this.nightLightPool.push(light);
    }
    while(this.nightLightPool.length>next){const light=this.nightLightPool.pop();light.visible=false;this.scene.remove(light);}
    this.maxNightLights=next;
    if(this.graphicOptions)this.graphicOptions.nightLightLimit=next;
  }

  terrainTransitionMaterial(baseMaterial,side){
    if(!baseMaterial)return null;
    let variants=this._terrainTransitionMaterials.get(baseMaterial);
    if(!variants){variants=[];this._terrainTransitionMaterials.set(baseMaterial,variants);}
    return variants[side]||=addTerrainDitherToMaterial(baseMaterial,side);
  }

  _addTallMeadowDetails(grass, chunk, zoomDetail) {
    if (!this.materials?.tallGrassDetails || !grass?.geometry?.getAttribute('grassRoot')?.count) return;
    const roots = grass.geometry.getAttribute('grassRoot').array;
    const shades = grass.geometry.getAttribute('grassShade').array;
    const prepared = tallMeadowDetailInstances(roots, shades, { densityBoost: zoomDetail?.detailDensityBoost || 1 });
    const tall = createTallMeadowDetailsMesh(THREE, grass, this.materials.tallGrassDetails, prepared);
    if (tall) chunk.terrain.add(tall);
  }

  syncGrassFieldTexture(world, city) {
    const uniforms = this.grassFieldUniforms;
    if (!uniforms) return;
    const field = city?.nature?.grass;
    if (!field?.heights?.length || !field.width || !field.height) {
      uniforms.enabled.value = 0;
      return;
    }
    city?.nature?.syncGrassFixtures?.();
    const revision = field.revision || 1;
    uniforms.worldSize.value.set(field.width, field.height);
    if (this._grassFieldRef === field && this._grassFieldTextureRevision === revision && uniforms.map.value?.image?.width === field.width && uniforms.map.value?.image?.height === field.height) {
      uniforms.enabled.value = 1;
      return;
    }
    let tex = this._grassFieldTexture;
    if (!tex || tex.image.width !== field.width || tex.image.height !== field.height) {
      if (tex) tex.dispose();
      const data = packGrassFieldTextureData(field);
      tex = new THREE.DataTexture(data, field.width, field.height, THREE.RGBAFormat);
      tex.minFilter = THREE.NearestFilter;
      tex.magFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      tex.flipY = false;
      this._grassFieldTexture = tex;
      this._grassFieldTextureData = data;
      uniforms.map.value = tex;
    } else {
      packGrassFieldTextureData(field, this._grassFieldTextureData);
    }
    tex.needsUpdate = true;
    this._grassFieldRef = field;
    this._grassFieldTextureRevision = revision;
    uniforms.enabled.value = 1;
  }

  syncActiveMaterials(isPersp = this.isPerspectiveActive()) {
    this.applyAnisotropyForMode(isPersp);

    const useNormalMaps = this.graphicOptions.normalMaps !== false;
    const activeDict = useNormalMaps ? this.materialsPerspective : this.materialsIso;

    for (const [k, mat] of Object.entries(activeDict)) {
      this.materials[k] = mat;
    }
    for (const chunk of this.terrainChunks?.values() || []) {
      for (const mesh of chunk.terrain.children) {
        if (!mesh.isMesh) continue;
        const key = mesh.userData.terrainMaterialKey;
        if(key?.startsWith('terrainBlend:')){const[,baseKey,side]=key.split(':');if(activeDict[baseKey])mesh.material=this.terrainTransitionMaterial(activeDict[baseKey],Number(side));}
        else if (key && activeDict[key]) mesh.material = activeDict[key];
      }
    }

    if (this.instHouseWalls && activeDict.houseWall) this.instHouseWalls.material = activeDict.houseWall;
    if (this.instHouseRoofs && activeDict.houseRoof) this.instHouseRoofs.material = activeDict.houseRoof;
    if (this.instHouseWallVariants) {
      for (let i = 0; i < this.instHouseWallVariants.length; i++) {
        if (this.instHouseWallVariants[i] && activeDict.houseWallVariants[i]) {
          this.instHouseWallVariants[i].material = activeDict.houseWallVariants[i];
        }
      }
    }
    if (this.instHouseRoofVariants) {
      for (let i = 0; i < this.instHouseRoofVariants.length; i++) {
        if (this.instHouseRoofVariants[i] && activeDict.houseRoofVariants[i]) {
          this.instHouseRoofVariants[i].material = activeDict.houseRoofVariants[i];
        }
      }
    }
    if (this.instLeaderHouseWallVariants) {
      for (let i = 0; i < this.instLeaderHouseWallVariants.length; i++) {
        if (this.instLeaderHouseWallVariants[i] && activeDict.leaderWallVariants[i]) {
          this.instLeaderHouseWallVariants[i].material = activeDict.leaderWallVariants[i];
        }
      }
    }
    if (this.instLeaderHouseRoofVariants) {
      for (let i = 0; i < this.instLeaderHouseRoofVariants.length; i++) {
        if (this.instLeaderHouseRoofVariants[i] && activeDict.leaderRoofVariants[i]) {
          this.instLeaderHouseRoofVariants[i].material = activeDict.leaderRoofVariants[i];
        }
      }
    }
    if (this.instWarehouseWalls) {
      for (let i = 0; i < this.instWarehouseWalls.length; i++) {
        if (this.instWarehouseWalls[i] && activeDict.warehouseWalls[i]) {
          this.instWarehouseWalls[i].material = activeDict.warehouseWalls[i];
        }
      }
    }
    if (this.instWarehouseRoofs) {
      for (let i = 0; i < this.instWarehouseRoofs.length; i++) {
        if (this.instWarehouseRoofs[i] && activeDict.warehouseRoofs[i]) {
          this.instWarehouseRoofs[i].material = activeDict.warehouseRoofs[i];
        }
      }
    }
    if (this.instSlaughterhouseWalls) {
      for (let i = 0; i < this.instSlaughterhouseWalls.length; i++) {
        if (this.instSlaughterhouseWalls[i] && activeDict.slaughterhouseWalls[i]) {
          this.instSlaughterhouseWalls[i].material = activeDict.slaughterhouseWalls[i];
        }
      }
    }
    if (this.instSlaughterhouseRoofs) {
      for (let i = 0; i < this.instSlaughterhouseRoofs.length; i++) {
        if (this.instSlaughterhouseRoofs[i] && activeDict.slaughterhouseRoofs[i]) {
          this.instSlaughterhouseRoofs[i].material = activeDict.slaughterhouseRoofs[i];
        }
      }
    }
    if (this.instBoneWalls && activeDict.boneWall) this.instBoneWalls.material = activeDict.boneWall;
    if (this.instOakTrunks && activeDict.treeTrunk) this.instOakTrunks.material = activeDict.treeTrunk;
    if (this.instOakLeaves && activeDict.oakLeaves) this.instOakLeaves.material = activeDict.oakLeaves;
    if (this.instPalmTrunks && activeDict.treeTrunk) this.instPalmTrunks.material = activeDict.treeTrunk;
    if (this.instPalmFronds && activeDict.palmLeaves) this.instPalmFronds.material = activeDict.palmLeaves;
    if(activeDict.botanicalTree){this.botanicalTrees?.setMaterial(activeDict.botanicalTree);this.wildCrops?.setMaterial(activeDict.botanicalTree);}
    if(this.instTravellerPalms&&activeDict.travellerPalm)this.instTravellerPalms.material=activeDict.travellerPalm;
    if (this.instFanPalmFronds && activeDict.palmLeaves) this.instFanPalmFronds.material = activeDict.palmLeaves;
    if (this.instPapayaTrunks && activeDict.treeTrunk) this.instPapayaTrunks.material = activeDict.treeTrunk;
    if (this.instPapayaLeaves && activeDict.oakLeaves) this.instPapayaLeaves.material = activeDict.oakLeaves;
    if (this.instBananaStems && activeDict.bananaStem) this.instBananaStems.material = activeDict.bananaStem;
    if (this.instBananaLeaves && activeDict.oakLeaves) this.instBananaLeaves.material = activeDict.oakLeaves;
    if (this.instBroadLeafPlants && activeDict.tropicalFlora) this.instBroadLeafPlants.material = activeDict.tropicalFlora;
    if (this.instTropicalFoliage && activeDict.tropicalFlora) this.instTropicalFoliage.material = activeDict.tropicalFlora;
    if (this.instTropicalFlowerStems && activeDict.oakLeaves) this.instTropicalFlowerStems.material = activeDict.oakLeaves;
    if (this.instTropicalFlowerHeads && activeDict.tropicalFlora) this.instTropicalFlowerHeads.material = activeDict.tropicalFlora;
    if (this.instWaterLilyPads && activeDict.tropicalFlora) this.instWaterLilyPads.material = activeDict.tropicalFlora;
    if (this.instWaterLilyFlowers && activeDict.tropicalFlora) this.instWaterLilyFlowers.material = activeDict.tropicalFlora;
    if (this.instPineTrunks && activeDict.treeTrunk) this.instPineTrunks.material = activeDict.treeTrunk;
    if (this.instPineLeaves && activeDict.pineLeaves) this.instPineLeaves.material = activeDict.pineLeaves;
    if (this.instCherryTrunks && activeDict.cherryTrunk) this.instCherryTrunks.material = activeDict.cherryTrunk;
    if (this.instCherryLeaves && activeDict.cherryLeaves) this.instCherryLeaves.material = activeDict.cherryLeaves;
    if (this.instBirchTrunks && activeDict.birchTrunk) this.instBirchTrunks.material = activeDict.birchTrunk;
    if (this.instBirchLeaves && activeDict.birchLeaves) this.instBirchLeaves.material = activeDict.birchLeaves;
    if (this.instMapleTrunks && activeDict.mapleTrunk) this.instMapleTrunks.material = activeDict.mapleTrunk;
    if (this.instMapleLeaves && activeDict.mapleLeaves) this.instMapleLeaves.material = activeDict.mapleLeaves;
    if (this.instRoseBushes && activeDict.roseLeaves) this.instRoseBushes.material = activeDict.roseLeaves;
    if (this.instRoseFlowers && activeDict.roseFlowers) this.instRoseFlowers.material = activeDict.roseFlowers;
    if (this.instCacti && activeDict.cactus) this.instCacti.material = activeDict.cactus;
    if (this.instCampfireFlames && activeDict.campfireFlames) this.instCampfireFlames.material = activeDict.campfireFlames;
    if (this.instTorchFlames && activeDict.torchFlames) this.instTorchFlames.material = activeDict.torchFlames;

    // Reset camera tile marker so terrain chunks re-bind with active materials
    this.lastBuiltCamTileX = -9999;
  }

  toggleFullWorld() {
    this.setFullWorld(!this.renderFullWorld);
    return this.renderFullWorld;
  }


  setMousePos(x, y) {
    if(x!==this.mouseX||y!==this.mouseY)this.mouseLightTerrainCache=null;
    this.mouseX = x;
    this.mouseY = y;
  }

  setFullWorld(enabled) {
    this.renderFullWorld = !!enabled;
    this.lastBuiltCamTileX = -9999;
    this.lastBuiltCamTileY = -9999;
    this.invalidateTerrainAt(NaN, NaN);
  }

  beginTerrainTransition(old,next){return beginTerrainFade(this,old,next);}

  disposeTerrainChunk(chunk) {
    if (!chunk) return;
    chunk.disposed=true;
    finishTerrainFade(this,chunk._terrainFade);
    for (const group of [chunk.terrain, chunk.water, chunk.grid]) {
      if (!group) continue;
      for (const object of [...group.children]) {
        group.remove(object);
        if (!object.userData?.sharedTerrainGeometry) object.geometry?.dispose();
      }
      group.parent?.remove(group);
    }
  }

  invalidateTerrainAt(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      for(const key of this._terrainBuildJobs?.keys()||[])this.cancelTerrainBuild(key);
      this._terrainChunkVersions=new Map();this.grassRootJobs?.clear();
      for (const chunk of this.terrainChunks?.values() || []) this.disposeTerrainChunk(chunk);
      this.terrainChunks?.clear();
      clearTerrainFadeMaterials(this);
      this.visibleTerrainChunkKeys?.clear();
      this._terrainHasLocalInvalidation = false;
      this.terrainDirty = true;
      return;
    }
    const size = this.terrainChunkSize || 16;
    // Beach sampling, shared normals and road banks read at most eight tiles
    // around an edit. Do not restart an entire 3-by-3 block neighborhood.
    const radius=8;
    for(let cy=Math.max(0,Math.floor((y-radius)/size));cy<=Math.floor((y+radius)/size);cy++)
      for(let cx=Math.max(0,Math.floor((x-radius)/size));cx<=Math.floor((x+radius)/size);cx++){
        const key=`${cx},${cy}`;
        // Keep current work progressing. New edits are coalesced into the
        // next replacement rather than repeatedly restarting a visible block.
        const versions=this._terrainChunkVersions??=new Map();
        versions.set(key,(versions.get(key)||0)+1);
      }
    this._terrainHasLocalInvalidation = true;
    this.terrainDirty = true;
  }

  terrainViewportBounds() {
    const camera = this.isPerspectiveActive() ? this.fpCamera : this.camera;
    if (!camera) return { minTx: 0, maxTx: this.mapWidth - 1, minTy: 0, maxTy: this.mapHeight - 1 };
    camera.updateMatrixWorld(true);
    const perspective=this.isPerspectiveActive();
    const reach=perspective?Math.min(camera.far||120,this.scene.fog?.far||camera.far||120,this.mobilePerformanceMode?60:Infinity):Infinity;
    const cache=this._terrainViewportCache??={raycaster:new THREE.Raycaster(),plane:new THREE.Plane(new THREE.Vector3(0,1,0),0),ndc:new THREE.Vector2(),point:new THREE.Vector3(),worldMatrix:new Float64Array(16),projection:new Float64Array(16),corners:[[-1,-1],[-1,1],[1,-1],[1,1]]};
    const worldMatrix=camera.matrixWorld.elements,projection=camera.projectionMatrix.elements;
    let changed=cache.camera!==camera||cache.width!==this.mapWidth||cache.height!==this.mapHeight||cache.reach!==reach||cache.perspective!==perspective;
    for(let i=0;i<16;i++)if(cache.worldMatrix[i]!==worldMatrix[i]||cache.projection[i]!==projection[i]){changed=true;break;}
    if(!changed)return cache.bounds;
    cache.camera=camera;cache.width=this.mapWidth;cache.height=this.mapHeight;cache.reach=reach;cache.perspective=perspective;
    cache.worldMatrix.set(worldMatrix);cache.projection.set(projection);
    const {raycaster,plane,ndc,point}=cache;
    let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
    for(const [x,y] of cache.corners){
      raycaster.setFromCamera(ndc.set(x,y),camera);
      if(raycaster.ray.intersectPlane(plane,point)){
        if(Number.isFinite(reach)&&point.distanceTo(raycaster.ray.origin)>reach)raycaster.ray.at(reach,point);
      }else if(Number.isFinite(reach))raycaster.ray.at(reach,point);
      else continue;
      minX=Math.min(minX,point.x);maxX=Math.max(maxX,point.x);minZ=Math.min(minZ,point.z);maxZ=Math.max(maxZ,point.z);
    }
    if(minX===Infinity)return cache.bounds={minTx:0,maxTx:this.mapWidth-1,minTy:0,maxTy:this.mapHeight-1};
    // Perspective views can show elevated parts of buildings and people whose
    // ground point is outside the corner-ray footprint. Keep a generous
    // loading/rendering apron for third-person and free-camera views.
    const margin=this.mobilePerformanceMode?(perspective?2:1):(perspective?8:4);
    const clampX=value=>Math.max(0,Math.min(this.mapWidth-1,value));
    const clampY=value=>Math.max(0,Math.min(this.mapHeight-1,value));
    return cache.bounds={minTx:clampX(Math.floor(minX)-margin),maxTx:clampX(Math.ceil(maxX)+margin),minTy:clampY(Math.floor(minZ)-margin),maxTy:clampY(Math.ceil(maxZ)+margin)};
  }

  getFullWorldModeName() {
    return this.renderFullWorld ? "FULL" : "CHUNK";
  }

  setTps(tps) { this.targetTps = tps; }
  getTps() { return this.targetTps; }
  createCityBuildingMaterial(kind,color,variant=0){
    variant=(variant>>>0)%32;
    const surface=kind==='wall'?'plaster':kind==='roof'?'clay':kind;
    const {map,normalMap}=cc0MaterialDetailTextures(THREE,surface)||caribbeanBuildingSurfaceTextures(THREE,surface==='wood'?'wood':'plaster',variant%8);
    const material=this.normalMapControl.register(new THREE.MeshLambertMaterial({color,map,normalMap,side:THREE.DoubleSide}));
    const relief={wood:.30,clay:.38,corrugated:.32,brick:.25,concrete:.20,pavers:.28,cotton:.15,plaster:.19}[surface]??.19;
    if(normalMap)material.normalScale?.setScalar(relief);
    applyRetroDitherToMaterial(material,kind==='wall'?40:60,kind==='wall'?.24:.14);
    return material;
  }
  registerSurfaceMaterials(group){this.normalMapControl.registerGroup(group);}
  decorateCityMaterials(group){this.registerSurfaceMaterials(group);group.traverse(object=>{for(const material of [object.material].flat())if(material?.isMeshLambertMaterial)applyRetroDitherToMaterial(material);});}
  setPaused(p) { this.isPaused = !!p; }
  isSimPaused() { return this.isPaused; }

  clear() {
    clearCityEventEffects(this);
    clearCityWeatherRenderer(this);
    if(this.grassPaletteUniforms)disposeGrassPalette(this.grassPaletteUniforms);
    stopTerrainIdleWork(this);
    this._terrainChunkVersions=new Map();this.grassRootJobs?.clear();
    for(const key of this._terrainBuildJobs?.keys()||[])this.cancelTerrainBuild(key);
    this.terrainTracks?.clear();
    for (const chunk of this.terrainChunks?.values() || []) this.disposeTerrainChunk(chunk);
    this.terrainChunks?.clear();
    clearTerrainFadeMaterials(this);
    this.visibleTerrainChunkKeys?.clear();
    this.cityCitizenBatches?.clear();
    this.cityCitizenModels?.clear();
    this.cityAnimalModels?.clear();
    this.lastBuiltCamTileX = -9999;
    this.lastBuiltCamTileY = -9999;
    this.lastInstCamTileX = -9999;
    this.lastInstCamTileY = -9999;
    this._forceInstUpdate = true;
    
    // Clear all children from Terrain and Water groups
    while(this.terrainGroup.children.length > 0){ 
      const m = this.terrainGroup.children[0];
      this.terrainGroup.remove(m); 
      if (m.geometry) m.geometry.dispose();
    }
    while(this.waterGroup.children.length > 0){ 
      const m = this.waterGroup.children[0];
      this.waterGroup.remove(m); 
      if (m.geometry) m.geometry.dispose();
    }

    this.botanicalTrees?.clear();this.wildCrops?.clear();
    if(this.mobilityBatches){for(const b of this.mobilityBatches.values()){this.scene.remove(b.mesh);b.mesh.dispose();b.geometry.dispose();b.material.dispose();}this.mobilityBatches.clear();this.mobilityTemplates?.clear();this.mobilityStreetStamp=null;}
    if (this.entitySprites) {
      for (const spr of this.entitySprites.values()) {
        this.entityGroup.remove(spr);
      }
      this.entitySprites.clear();
    }
    
    if (this.floatingUiSprites) {
      for (const spr of this.floatingUiSprites.values()) {
        this.floatingUiGroup.remove(spr);
      }
      this.floatingUiSprites.clear();
    }
  }

  setCamera(x, y, zoom) {
    if (typeof x === "number" && !isNaN(x)) {
      this.camX = Math.max(0, Math.min(this.mapWidth, x));
    }
    if (typeof y === "number" && !isNaN(y)) {
      this.camY = Math.max(0, Math.min(this.mapHeight, y));
    }
    if (typeof zoom === "number" && !isNaN(zoom)) {
      this.zoom = Math.max(MIN_CAMERA_ZOOM, Math.min(MAX_CAMERA_ZOOM, zoom));
    }
  }

  getCameraX() { return this.camX; }
  getCameraY() { return this.camY; }
  getCameraZoom() { return this.zoom; }

  getViewportBounds() {
    if (this.isPerspectiveActive()) return null;
    return {
      minTx: this.renderedMinTx,
      maxTx: this.renderedMaxTx,
      minTy: this.renderedMinTy,
      maxTy: this.renderedMaxTy
    };
  }

  selectEntity(id) { this.selectedEntityId = id; }

  setThirdPersonMode(enabled, entityId = null) {
    this.fpCamera.fov=75;this.fpCamera.updateProjectionMatrix();
    this.thirdPersonFreeTarget=null;
    this.isThirdPersonMode = !!enabled;
    if (!enabled) this.followCharacterId = null;
    this.isFirstPersonMode = false;
    if (enabled) {
      this.followCharacterId = null;
    }
    this.fpEntityId = enabled && entityId !== null && entityId !== undefined ? Number(entityId) : null;
    if (enabled && entityId !== null && entityId !== undefined) {
      this.selectedEntityId = Number(entityId);
      this.tpCameraInitialized = false;
      this.tpCameraAnglesInitialized = false;
      this.fpYaw = 0;
      this.fpPitch = 0.35; // Default angled down view towards creature
      this.tpDistance = 4.5;
      this.lastBuiltCamTileX = -9999;
      this.lastBuiltCamTileY = -9999;
    }
  }

  setFreeCameraMode(enabled = true) {
    if (!enabled) {
      this.freeCamFov=this.fpCamera.fov;this.fpCamera.fov=75;this.fpCamera.updateProjectionMatrix();
      this.isFirstPersonMode = false;
      this.isThirdPersonMode = false;
      this.fpEntityId = null;
      return;
    }
    this.isFirstPersonMode = true;
    this.isThirdPersonMode = false;
    this.fpEntityId = null;
    this.followCharacterId = null;
    this.freeCamX = this.camX;
    this.freeCamY = Math.max(8, this.currentMap ? this.getSurfaceElevation(this.currentMap, this.camX, this.camY) + 8 : 12);
    this.freeCamZ = this.camY;
    this.fpCamera.fov=this.freeCamFov;this.fpCamera.updateProjectionMatrix();
    this.fpYaw = 0;
    this.fpPitch = -0.18;
  }

  setFollowCharacter(entityId = null) {
    this.fpCamera.fov=75;this.fpCamera.updateProjectionMatrix();
    this.isFirstPersonMode = false;
    this.isThirdPersonMode = false;
    this.fpEntityId = null;
    this.followCharacterId = entityId == null ? null : Number(entityId);
    if (this.followCharacterId !== null) this.selectedEntityId = this.followCharacterId;
  }

  isFirstPersonActive() {
    return this.isFirstPersonMode;
  }

  isThirdPersonActive() {
    return this.isThirdPersonMode && this.fpEntityId !== null && this.fpEntityId !== undefined;
  }

  isPerspectiveActive() {
    return this.isFirstPersonActive() || this.isThirdPersonActive();
  }

  moveFreeCamera(dx, dy, dz, speed) {
    if (this.isFirstPersonActive() && (this.fpEntityId === null || this.fpEntityId === undefined)) {
      const sinYaw=Math.sin(this.fpYaw),cosYaw=Math.cos(this.fpYaw),cosPitch=Math.cos(this.fpPitch),sinPitch=Math.sin(this.fpPitch);
      // Forward follows the viewing direction; strafing stays level.
      this.freeCamX+=(sinYaw*cosPitch*dz-cosYaw*dx)*speed;
      this.freeCamY+=(sinPitch*dz+dy)*speed;
      this.freeCamZ+=(cosYaw*cosPitch*dz+sinYaw*dx)*speed;
    }
  }

  findCameraEntity(id, entities) {
    let entity = entities ? entities.find(e => e && Number(e.id) === Number(id)) : null;
    if (!entity && typeof getEntityById === "function") entity = getEntityById(id);
    return entity && !entity.destroyed && (!entity.properties?.life || !entity.properties.life.isDead) ? entity : null;
  }

  rotateIsometricCamera(dYaw){
    if(!Number.isFinite(dYaw))return;
    this.fixedRotationY=((this.fixedRotationY+dYaw)%(Math.PI*2)+Math.PI*2)%(Math.PI*2);
  }

  rotatePerspectiveCamera(dYaw, dPitch) {
    if (this.isThirdPersonActive()) {
      // 3P uses inverted vertical drag: dragging down raises the orbit, dragging up lowers it.
      this.fpYaw = (this.fpYaw - dYaw) % (Math.PI * 2);
      if (this.fpYaw < 0) this.fpYaw += Math.PI * 2;
      this.fpPitch = Math.max(-Math.PI * 0.15, Math.min(Math.PI * 0.45, this.fpPitch - dPitch));
    } else {
      // 1P First Person Camera: Dragging right turns right, dragging up looks up
      this.fpYaw = (this.fpYaw + dYaw) % (Math.PI * 2);
      if (this.fpYaw < 0) this.fpYaw += Math.PI * 2;
      this.fpPitch = Math.max(-Math.PI * 0.35, Math.min(Math.PI * 0.35, this.fpPitch + dPitch));
    }
  }

  rotateFirstPersonCamera(dYaw, dPitch) {
    this.rotatePerspectiveCamera(dYaw, dPitch);
  }

  toggleFirstPersonAutoCam() {
    this.fpAutoCam = !this.fpAutoCam;
    return this.fpAutoCam;
  }

  setFirstPersonAutoCam(enabled) {
    this.fpAutoCam = !!enabled;
  }

  isFirstPersonAutoCam() {
    return !!this.fpAutoCam;
  }

  adjustThirdPersonDistance(delta) {
    this.tpDistance = Math.max(this.tpMinDistance, Math.min(this.tpMaxDistance, this.tpDistance + delta));
  }

  adjustFreeCameraFov(delta) {
    if(!this.isFirstPersonActive()||this.fpEntityId!=null)return;
    this.fpCamera.fov=Math.max(35,Math.min(100,this.fpCamera.fov+delta));
    this.freeCamFov=this.fpCamera.fov;
    this.fpCamera.updateProjectionMatrix();
  }

  thirdPersonBuildingIndex(city){
    if(!city)return null;
    const revision=`${city.structureRevision||0}:${city.buildings.length}`;
    if(this._thirdPersonCollisionCity===city&&this._thirdPersonCollisionRevision===revision)return this._thirdPersonBuildingCells;
    const cells=new Map();
    for(const b of city.buildings){
      if(b.entity.destroyed||b.constructionKind==='open-air')continue;
      for(let y=Math.floor(b.entity.y);y<Math.ceil(b.entity.y+b.depth);y++)for(let x=Math.floor(b.entity.x);x<Math.ceil(b.entity.x+b.width);x++)cells.set(`${x},${y}`,b);
    }
    this._thirdPersonCollisionCity=city;this._thirdPersonCollisionRevision=revision;this._thirdPersonBuildingCells=cells;return cells;
  }

  resolveThirdPersonCamera(target,desired,city,insideBuildingId=null){
    const dx=desired.x-target.x,dy=desired.y-target.y,dz=desired.z-target.z,distance=Math.hypot(dx,dy,dz);
    if(distance<.001)return desired;
    const world=this.currentWorld,map=this.currentMap,revision=world?.revision,structure=city?.structureRevision;
    const cacheable=(!map||world?.map===map&&Number.isFinite(revision))&&(!city||Number.isFinite(structure));
    const cached=this._thirdPersonCameraCollision;
    if(cacheable&&cached&&cached.world===world&&cached.map===map&&cached.width===world?.width&&cached.height===world?.height&&cached.revision===revision&&cached.city===city&&cached.structure===structure&&cached.buildings===city?.buildings.length&&cached.inside===insideBuildingId&&cached.tx===target.x&&cached.ty===target.y&&cached.tz===target.z&&cached.dx===desired.x&&cached.dy===desired.y&&cached.dz===desired.z)return cached.position;
    const buildings=this.thirdPersonBuildingIndex(city),steps=Math.max(1,Math.ceil(distance/.18));let safeDistance=distance;
    for(let i=1;i<=steps;i++){
      const along=distance*i/steps,x=target.x+dx*along/distance,y=target.y+dy*along/distance,z=target.z+dz*along/distance;
      if(this.currentMap&&y<this.getSurfaceElevation(this.currentMap,x,z)+.28){safeDistance=Math.max(0,along-.2);break;}
      const building=buildings?.get(`${Math.floor(x)},${Math.floor(z)}`);
      if(building&&building.id!==insideBuildingId){
        const base=building.terrain?.base??(this.currentMap?this.getSurfaceElevation(this.currentMap,x,z):0),roof=base+Math.max(1,building.floors||1)*CITY_FLOOR_HEIGHT+1;
        if(y>base+.12&&y<roof){safeDistance=Math.max(0,along-.24);break;}
      }
    }
    const position=new THREE.Vector3(target.x+dx*safeDistance/distance,target.y+dy*safeDistance/distance,target.z+dz*safeDistance/distance);
    if(this.currentMap)position.y=Math.max(position.y,this.getSurfaceElevation(this.currentMap,position.x,position.z)+.3);
    const enclosing=buildings?.get(`${Math.floor(position.x)},${Math.floor(position.z)}`);
    if(enclosing){
      const base=enclosing.terrain?.base??(map?this.getSurfaceElevation(map,position.x,position.z):0),roof=base+Math.max(1,enclosing.floors||1)*CITY_FLOOR_HEIGHT+1;
      if(position.y>base-.1&&position.y<roof+.28)position.y=roof+.3;
    }
    if(cacheable)this._thirdPersonCameraCollision={world,map,width:world?.width,height:world?.height,revision,city,structure,buildings:city?.buildings.length,inside:insideBuildingId,tx:target.x,ty:target.y,tz:target.z,dx:desired.x,dy:desired.y,dz:desired.z,position};
    return position;
  }

  getSelectedId() { return this.selectedEntityId; }

  getTileBaseHeight(tileType) {
    return terrainTileHeight(tileType);
  }

  getCornerHeight(map, vx, vy) {
    if(this.currentWorld?.map===map)return terrainCornerHeight(this.currentWorld,vx,vy);
    const cacheable=Number.isInteger(vx)&&Number.isInteger(vy)&&vx>=0&&vy>=0&&vx<=this.mapWidth&&vy<=this.mapHeight;
    let cache=this._cornerHeightCache,index;
    if(cacheable){
      if(!cache||cache.map!==map){const size=(this.mapWidth+1)*(this.mapHeight+1);cache=this._cornerHeightCache={map,revision:this.currentWorldRevision,generation:1,values:new Float64Array(size),marks:new Uint32Array(size)};}
      if(cache.revision!==this.currentWorldRevision){cache.revision=this.currentWorldRevision;cache.generation=(cache.generation+1)>>>0;if(!cache.generation){cache.marks.fill(0);cache.generation=1;}}
      index=vy*(this.mapWidth+1)+vx;
      if(cache.marks[index]===cache.generation)return cache.values[index];
    }
    const t00 = this.getTileTypeAt(map, vx - 1, vy - 1);
    const t10 = this.getTileTypeAt(map, vx, vy - 1);
    const t01 = this.getTileTypeAt(map, vx - 1, vy);
    const t11 = this.getTileTypeAt(map, vx, vy);

    if (t00 === TILE_WATER && t10 === TILE_WATER && t01 === TILE_WATER && t11 === TILE_WATER) {
      if(cacheable){cache.values[index]=0;cache.marks[index]=cache.generation;}
      return 0.0;
    }

    let sum = 0.0;
    let count = 0;
    if (t00 !== TILE_WATER && t00 !== TILE_VOID) { sum += this.getTileBaseHeight(t00); count++; }
    if (t10 !== TILE_WATER && t10 !== TILE_VOID) { sum += this.getTileBaseHeight(t10); count++; }
    if (t01 !== TILE_WATER && t01 !== TILE_VOID) { sum += this.getTileBaseHeight(t01); count++; }
    if (t11 !== TILE_WATER && t11 !== TILE_VOID) { sum += this.getTileBaseHeight(t11); count++; }

    const height=count > 0 ? (sum / count) : 0.0;
    if(cacheable){cache.values[index]=height;cache.marks[index]=cache.generation;}
    return height;
  }

  // ---------------------------------------------------------------------------
  // Procedural Contact Ambient Occlusion (Zero Runtime GPU Cost)
  // ---------------------------------------------------------------------------

  getCornerAO(map, vx, vy) {
    const t00 = this.getTileTypeAt(map, vx - 1, vy - 1);
    const t10 = this.getTileTypeAt(map, vx, vy - 1);
    const t01 = this.getTileTypeAt(map, vx - 1, vy);
    const t11 = this.getTileTypeAt(map, vx, vy);

    let higherNeighbors = 0;
    if (t00 === TILE_MOUNTAIN || t00 === TILE_PEAK || t00 === TILE_STONE || t00 === TILE_HILL) higherNeighbors++;
    if (t10 === TILE_MOUNTAIN || t10 === TILE_PEAK || t10 === TILE_STONE || t10 === TILE_HILL) higherNeighbors++;
    if (t01 === TILE_MOUNTAIN || t01 === TILE_PEAK || t01 === TILE_STONE || t01 === TILE_HILL) higherNeighbors++;
    if (t11 === TILE_MOUNTAIN || t11 === TILE_PEAK || t11 === TILE_STONE || t11 === TILE_HILL) higherNeighbors++;

    // Inward crevice / base of cliff receives natural ambient occlusion shading
    if (higherNeighbors >= 3) return 0.82;
    if (higherNeighbors === 2) return 0.89;
    if (higherNeighbors === 1) return 0.95;
    return 1.0;
  }

  getTileTypeAt(map, x, y) {
    if (x < 0 || x >= this.mapWidth || y < 0 || y >= this.mapHeight) return TILE_WATER;
    return map[y * this.mapWidth + x];
  }

  getTileSurfaceHeight(map, tx, ty, fpW = 1, fpH = 1) {
    let minH = Infinity;
    for (let dy = 0; dy <= fpH; dy++) {
      for (let dx = 0; dx <= fpW; dx++) {
        const cx = tx + dx;
        const cy = ty + dy;
        const t = this.getTileTypeAt(map, Math.min(cx, tx + fpW - 1), Math.min(cy, ty + fpH - 1));
        if (t === TILE_WATER) {
          minH = Math.min(minH, 0.08);
        } else {
          const h = this.getCornerHeight(map, cx, cy);
          minH = Math.min(minH, h);
        }
      }
    }
    return Number.isFinite(minH) ? minH : 0.0;
  }

  getSurfaceElevation(map, x, y) {
    if(this.currentWorld?.map===map)return terrainSurfaceElevation(this.currentWorld,x,y);
    const tx = Math.floor(x);
    const ty = Math.floor(y);
    const t = this.getTileTypeAt(map, tx, ty);
    if (t === TILE_WATER) return WATER_LEVEL;

    const u = x - tx;
    const v = y - ty;

    const h00 = this.getCornerHeight(map, tx, ty);
    const h10 = this.getCornerHeight(map, tx + 1, ty);
    const h11 = this.getCornerHeight(map, tx + 1, ty + 1);
    const h01 = this.getCornerHeight(map, tx, ty + 1);

    return (1 - u) * (1 - v) * h00 + u * (1 - v) * h10 + u * v * h11 + (1 - u) * v * h01;
  }

  // ---------------------------------------------------------------------------
  // 100% Reliable Pixel-Perfect 3D Entity Picking
  // ---------------------------------------------------------------------------

  selectAt(screenX, screenY, entities, world = null) {
    const id = this.getEntityAtScreen(screenX, screenY, entities, world);
    this.selectEntity(id);
    return id;
  }

  getEntityAtScreen(screenX, screenY, entities, world = null) {
    const rect = this.container.getBoundingClientRect();
    const w = rect.width || this.width;
    const h = rect.height || this.height;
    const ndcX = ((screenX - rect.left) / w) * 2 - 1;
    const ndcY = -((screenY - rect.top) / h) * 2 + 1;

    this.raycaster.setFromCamera({ x: ndcX, y: ndcY }, this.isPerspectiveActive()?this.fpCamera:this.camera);
    const ray = this.raycaster.ray;
    this.selectedCityUnitId = null;
    this.selectedWorldVessel = null;

    const map = (world && world.map) ? world.map : this.currentMap;

    let bestEntId = -1;
    let closestDist = Infinity;

    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (!e || e.destroyed || !e.properties || (!e.properties.render&&!e.properties.cityUrbanArt&&!e.properties.campaignDecoration) || e.properties.species === "effect") continue;

      if(e.properties.cityBuilding?.officeTenantOf)continue;
      if(e.properties.cityVehicle){
        const boat=e.properties.cityVehicle;
        if(boat.boatClass){
          const visual=this.portVesselVisuals?.get(`city-vehicle:${boat.id}`);
          if(visual?.visible){visual.updateWorldMatrix(true,true);const hit=this.raycaster.intersectObject(visual,true).find(item=>!item.object.userData.worldVesselSelectionRing);if(hit&&hit.distance<closestDist){closestDist=hit.distance;bestEntId=e.id;this.selectedCityUnitId=null;}}
          continue;
        }

        const v=e.properties.cityVehicle,h=v.altitude??1,length=v.boatClass?(v.pickLength||2)/2:(v.good==='carrinho'?.71:v.good==='bicicleta_carga'?1:v.good==='bicicleta'?.72:.55),halfWidth=v.boatClass?(v.pickWidth||.8)/2:(v.good==='carrinho'||v.good==='bicicleta_carga'?.4:.24),sin=Math.abs(Math.sin(v.angle||0)),cos=Math.abs(Math.cos(v.angle||0)),ex=sin*length+cos*halfWidth,ez=cos*length+sin*halfWidth;
        const box=new THREE.Box3(new THREE.Vector3(e.x-ex,h,e.y-ez),new THREE.Vector3(e.x+ex,h+(v.pickHeight||.95),e.y+ez)),hit=ray.intersectBox(box,new THREE.Vector3());
        if(hit){const d=ray.origin.distanceTo(hit);if(d<closestDist){closestDist=d;bestEntId=e.id;this.selectedCityUnitId=null;}}continue;
      }
      if(e.properties.campaignDecoration){
        const decoration=e.properties.campaignDecoration;
        for(const group of [this.campaignMeshes?.get(e.id),this.urbanArtMeshes?.get(decoration.urbanArtId)]){
          if(!group?.visible)continue;
          group.updateWorldMatrix(true,true);
          const hit=this.raycaster.intersectObject(group,true).find(item=>{for(let object=item.object;object;object=object.parent){if(object.visible===false)return false;if(object===group)break;}return true;});
          if(hit&&hit.distance<closestDist){closestDist=hit.distance;bestEntId=e.id;this.selectedCityUnitId=null;}
        }
        // Facade paint belongs to the building surface, never a generic item on the sidewalk.
        continue;
      }
      if(e.properties.cityUrbanArt){
        const group=this.urbanArtMeshes?.get(e.properties.cityUrbanArt.id);
        if(group?.visible){group.updateWorldMatrix(true,true);const hit=this.raycaster.intersectObject(group,true)[0];if(hit&&hit.distance<closestDist){closestDist=hit.distance;bestEntId=e.id;this.selectedCityUnitId=null;}}
        continue;
      }
      if (e.properties.cityAnimal) {
        const animal = e.properties.cityAnimal, size = e.properties.render?.size || 1, rad = Math.max(0.55, 0.65 * size);
        const baseH = map ? this.getSurfaceElevation(map, e.x, e.y) : 1.0;
        const h = baseH + (animal.altitude || 0) - (animal.species === 'jacare' && animal.altitude === 0 ? 0.15 : 0);
        const box = new THREE.Box3(new THREE.Vector3(e.x - rad, h - 0.15, e.y - rad), new THREE.Vector3(e.x + rad, h + Math.max(0.75, 1.2 * size), e.y + rad));
        const hit = ray.intersectBox(box, new THREE.Vector3());
        if (hit) { const d = ray.origin.distanceTo(hit); if (d < closestDist) { closestDist = d; bestEntId = e.id; this.selectedCityUnitId = null; } }
        continue;
      }
      if (e.properties.cityNest) {
        const nest = e.properties.cityNest, h = (map ? this.getSurfaceElevation(map, e.x, e.y) : 1.0) + (nest.z || 0);
        const box = new THREE.Box3(new THREE.Vector3(e.x - 0.45, h - 0.1, e.y - 0.45), new THREE.Vector3(e.x + 0.45, h + 0.45, e.y + 0.45));
        const hit = ray.intersectBox(box, new THREE.Vector3());
        if (hit) { const d = ray.origin.distanceTo(hit); if (d < closestDist) { closestDist = d; bestEntId = e.id; this.selectedCityUnitId = null; } }
        continue;
      }
      if (e.properties.cityBuilding) {
        const b = e.properties.cityBuilding;
        const openAir=b.constructionKind==='open-air',centerX=e.x+b.width/2,centerY=e.y+b.depth/2;
        const terrainBase=b.terrain?.base ?? (map ? this.getTileSurfaceHeight(map,e.x,e.y) : 1),surfaceBase=map?this.getSurfaceElevation(map,centerX,centerY):b.terrain?.base??0;
        const {base,top}=cityBuildingPickVerticalBounds({constructionKind:b.constructionKind,type:b.type,floors:b.floors,base:terrainBase,surfaceBase});
        const box = new THREE.Box3(new THREE.Vector3(e.x, base, e.y), new THREE.Vector3(e.x + b.width, top, e.y + b.depth));
        const hit = ray.intersectBox(box, new THREE.Vector3());
        if (hit) {
          let distance = ray.origin.distanceTo(hit),targetId=e.id;
          const paint=b.campaignPaint,group=this.cityMeshes?.get(e.id);
          if(paint?.entity&&!paint.entity.destroyed&&group?.visible&&group.userData.facade?.visible!==false){
            group.updateWorldMatrix(true,true);
            const surface=this.raycaster.intersectObject(group,true).find(item=>{for(let object=item.object;object;object=object.parent){if(object.visible===false)return false;if(object===group)break;}return true;}),cells=group.userData.cellMeshes||(group.userData.cells?[group.userData.cells]:[]),colors=surface?.object.geometry?.attributes?.color;
            if(surface?.face&&Math.abs(surface.face.normal.y)<.5&&cells.includes(surface.object)&&colors){
              const ink=new THREE.Color(paint.color),painted=['a','b','c'].every(vertex=>{const i=surface.face[vertex];return Math.abs(colors.getX(i)-ink.r)<.00001&&Math.abs(colors.getY(i)-ink.g)<.00001&&Math.abs(colors.getZ(i)-ink.b)<.00001;});
              if(painted){distance=surface.distance;targetId=paint.entity.id;}
            }
          }
          if (distance < closestDist) {
            closestDist = distance; bestEntId = targetId;
            if(targetId!==e.id){this.selectedCityUnitId=null;continue;}
            hit.addScaledVector(ray.direction, .001);
            const x = Math.max(0, Math.min(b.width - 1, Math.floor(hit.x - e.x)));
            const y = Math.max(0, Math.min(b.depth - 1, Math.floor(hit.z - e.y)));
            const z = Math.max(0, Math.min(b.floors - 1, Math.floor((hit.y - base)/CITY_FLOOR_HEIGHT)));
            const unitId = `${b.id}:${x}:${y}:${z}`; this.selectedCityUnitId = b.units.some(u => u.id === unitId) ? unitId : null;
          }
        }
        continue;
      }

      const citizen=e.properties.citizen;
      if(citizen){
        if(citizenHasUnresolvedIndoorPose(citizen))continue;
        const location=citizenRenderIndoorLocation(citizen),building=location&&this.cityDevelopment?.city?.building(location.buildingId);
        const point=citizenRenderIndoorPosition(citizen);
        if(location&&!indoorCitizenVisibleFromOutside(this,location,point))continue;
        const crowdOffset=this._citizenRenderOffsets?.get(e.id),x=(point?.x??e.x)+(crowdOffset?.x||0),y=(point?.y??e.y)+(crowdOffset?.y||0),z=(point?.z||0)+(citizen.ridingVehicleId&&citizen.ridingVehicleKind!=='carrinho' ? .18 : 0);
        const surface=location&&building?(building.terrain?.base??(map?this.getSurfaceElevation(map,x,y):0)):(map?this.getSurfaceElevation(map,x,y):0);
        const size=Math.max(.65,Math.min(1.2,e.properties.render.size||1)),radius=.19*size;
        const box=new THREE.Box3(new THREE.Vector3(x-radius,surface+z,y-radius),new THREE.Vector3(x+radius,surface+z+1.08*size,y+radius));
        const hit=ray.intersectBox(box,new THREE.Vector3());
        if(hit){const distance=ray.origin.distanceTo(hit);if(distance<closestDist){closestDist=distance;bestEntId=e.id;this.selectedCityUnitId=null;}}
        continue;
      }

      const r = e.properties.render;
      const isRoad = !e.properties.brain && (!!e.properties.road || e.properties.name?.includes("Estrada") || e.properties.name?.includes("Rua") || e.properties.name?.includes("Encaixe"));
      const isCampfire = !e.properties.brain && !isRoad && (!!e.properties.campfire || e.properties.name?.includes("Campfire") || e.properties.name?.includes("Fogueira"));
      const isTorch = !e.properties.brain && !isRoad && !isCampfire && (!!e.properties.torch || e.properties.name?.includes("Torch") || e.properties.name?.includes("Tocha"));
      const isWarehouse = !e.properties.brain && !isRoad && (!!e.properties.warehouse || e.properties.name?.includes("Armazém") || e.properties.name?.includes("Depósito"));
      const isSlaughterhouse = !e.properties.brain && !isRoad && !isWarehouse && (!!e.properties.slaughterhouse || e.properties.name?.includes("Abatedouro"));
      const isKitchen = !e.properties.brain && !isRoad && !isWarehouse && !isSlaughterhouse && (!!e.properties.kitchen || e.properties.name?.includes("Cozinha"));
      const isWell = !e.properties.brain && !isRoad && !isWarehouse && !isSlaughterhouse && !isKitchen && (!!e.properties.well || !!e.properties.isWell || e.properties.name?.includes("Poço") || e.properties.name?.includes("Well"));
      const isArtisanHut = !e.properties.brain && !isRoad && !isWarehouse && !isSlaughterhouse && !isKitchen && !isWell && (!!e.properties.artisan_hut || e.properties.name?.includes("Artesão") || e.properties.name?.includes("Cabana do Construtor"));
      const isDoor = !e.properties.brain && !isWarehouse && !isSlaughterhouse && !isKitchen && !isWell && !isArtisanHut && !isTorch && !isCampfire && !isRoad && !!e.properties.door;

      const isPlantOrFlora = !e.properties.brain && !e.properties.mouth && !e.properties.terrestrial && !e.properties.edible && !e.properties.resourceType && !e.properties.item && !e.properties.weapon && !e.properties.armor && !e.properties.material;
      const isCactus = isPlantOrFlora && (e.properties.species === "cactus" || e.properties.name?.toLowerCase().includes("cactus") || e.properties.name?.toLowerCase().includes("cacto"));
      const isCherry = isPlantOrFlora && (e.properties.species === "cherry_blossom" || e.properties.name?.toLowerCase().includes("cerejeira") || e.properties.name?.toLowerCase().includes("sakura"));
      const isBirch = isPlantOrFlora && (e.properties.species === "birch" || e.properties.name?.toLowerCase().includes("bétula") || e.properties.name?.toLowerCase().includes("betula"));
      const isMaple = isPlantOrFlora && (e.properties.species === "maple" || e.properties.name?.toLowerCase().includes("bordo") || e.properties.name?.toLowerCase().includes("maple"));
      const isBerryBush = isPlantOrFlora && (e.properties.species === "berry" || e.properties.name?.toLowerCase().includes("amora") || (e.properties.species === "bush" && !e.properties.name?.toLowerCase().includes("florido")));
      const isTropicalFoliage = isPlantOrFlora && e.properties.cityPlant?.form === 'foliage';
      const isTropicalFlowering = isPlantOrFlora && e.properties.cityPlant?.form === 'flowering';
      const isBroadLeafPlant = isPlantOrFlora && e.properties.cityPlant?.form === 'broad_leaf';
      const isCrop = isPlantOrFlora && e.properties.cityPlant?.form === 'crop';
      const isRoseBush = isPlantOrFlora && (['rose_bush','hibiscus','bougainvillea'].includes(e.properties.species) || e.properties.name?.toLowerCase().includes("florido") || e.properties.name?.toLowerCase().includes("rose"));
      const isShrub = isPlantOrFlora && (e.properties.species === "shrub" || e.properties.name?.toLowerCase().includes("shrub") || e.properties.name?.toLowerCase().includes("arbusto"));
      const isWaterLily = isPlantOrFlora && (e.properties.species === "waterlily" || e.properties.species === "water_lily" || e.properties.name?.toLowerCase().includes("lily") || e.properties.name?.toLowerCase().includes("vitória-régia") || e.properties.name?.toLowerCase().includes("vitoria"));
      const isSeaweed = isPlantOrFlora && (e.properties.species === "seaweed" || e.properties.name?.toLowerCase().includes("seaweed") || e.properties.name?.toLowerCase().includes("alga"));
      const isTree = !isCactus && !isBerryBush && !isRoseBush && !isTropicalFoliage && !isTropicalFlowering && !isBroadLeafPlant && !isCrop && !isShrub && !isWaterLily && !isSeaweed && (isCherry || isBirch || isMaple || e.properties.species === "oak" || e.properties.species === "pine" || e.properties.species === "willow" || e.properties.species === "tree" || !!e.properties.tree || (r.skin && r.skin.toLowerCase().includes("tree")) || (e.properties.photosynthesis && !e.properties.life?.isDead));
      const isFlora = isTree || isCactus || isBerryBush || isRoseBush || isTropicalFoliage || isTropicalFlowering || isBroadLeafPlant || isCrop || isShrub || isWaterLily || isSeaweed;

      const isWoodLog = !e.properties.brain && !isDoor && !isWarehouse && !isSlaughterhouse && !isKitchen && !isArtisanHut && !isTorch && !isCampfire && !isRoad && (e.properties.resourceType === "wood" || e.properties.name?.includes("Wood Log") || e.properties.name?.includes("Madeira") || r.skin === "Item_Wood.png");
      const isStoneItem = !e.properties.brain && !isDoor && !isWarehouse && !isSlaughterhouse && !isKitchen && !isArtisanHut && !isTorch && !isCampfire && !isRoad && (e.properties.resourceType === "stone" || e.properties.name?.includes("Stone Block") || e.properties.name?.includes("Pedra"));
      const isHouse = !e.properties.brain && !isWoodLog && !isStoneItem && !isFlora && !isWarehouse && !isSlaughterhouse && !isKitchen && !isWell && !isArtisanHut && !isTorch && !isCampfire && !isRoad && (!!e.properties.house || !!e.properties.leaderHouse || (e.properties.species === "structure" && (r.skin === "Overworld_House.png" || e.properties.name?.includes("Casa") || e.properties.name?.includes("Manor") || e.properties.name?.includes("Villa") || e.properties.name?.includes("Chalet") || e.properties.name?.includes("Cottage") || e.properties.name?.includes("Cabin") || e.properties.name?.includes("Hut") || e.properties.name?.includes("Lodge") || e.properties.name?.includes("Ranch") || e.properties.name?.includes("Hacienda") || e.properties.name?.includes("Hall") || e.properties.name?.includes("Grange") || e.properties.name?.includes("Hermitage") || e.properties.name?.includes("Ossuário") || e.properties.name?.includes("Palácio") || e.properties.name?.includes("Castelo"))));
      const isWall = !e.properties.brain && !isDoor && !isHouse && !isWarehouse && !isSlaughterhouse && !isKitchen && !isWell && !isArtisanHut && !isTorch && !isCampfire && !isRoad && !isWoodLog && !isStoneItem && !isFlora && (r.skin?.startsWith("Wall_") || e.properties.name?.includes("Muralha") || e.properties.name?.includes("Paliçada") || e.properties.name?.includes("Muro") || (e.properties.structure && !e.properties.edible && !e.properties.resourceType));

      const isBuilding = isHouse || isWall || isDoor || isWarehouse || isSlaughterhouse || isKitchen || isWell || isArtisanHut;
      const isItem = !e.properties.brain && !isBuilding && !isFlora && !isWoodLog && !isStoneItem && !isTorch && !isCampfire && !isRoad;
      const isPlantOrItem = isFlora || isWoodLog || isStoneItem || isTorch || isCampfire || isRoad || isItem;

      // Multi-tile footprint for buildings
      let fpW = 1, fpH = 1;
      if (isHouse && e.properties.house) {
        fpW = e.properties.house.footprintW || (e.properties.house.footprint ? Number(e.properties.house.footprint.split("x")[0]) : 1) || 1;
        fpH = e.properties.house.footprintH || (e.properties.house.footprint ? Number(e.properties.house.footprint.split("x")[1]) : 1) || 1;
      } else if (e.properties.leaderHouse) {
        fpW = 3; fpH = 3;
      } else if (isWarehouse || isSlaughterhouse || isKitchen || isArtisanHut) {
        fpW = 2; fpH = 2;
      }

      const posX = (isBuilding || isPlantOrItem) ? e.x + fpW * 0.5 : e.x;
      const posY = (isBuilding || isPlantOrItem) ? e.y + fpH * 0.5 : e.y;

      const bounds = getEntityBounds(e);
      const surfaceH = map
        ? (isBuilding ? this.getTileSurfaceHeight(map, Math.floor(e.x), Math.floor(e.y)) : this.getSurfaceElevation(map, posX, posY))
        : 1.0;

      if (isBuilding || isFlora) {
        const boxMinX = isFlora ? posX - bounds.radius : e.x;
        const boxMaxX = isFlora ? posX + bounds.radius : e.x + fpW;
        const boxMinZ = isFlora ? posY - bounds.radius : e.y;
        const boxMaxZ = isFlora ? posY + bounds.radius : e.y + fpH;
        const floraScale=isFlora&&e.properties.cityPlant?Math.max(.05,r.size??1):1;
        const floraHeight=bounds.h;
        const box = new THREE.Box3(
          new THREE.Vector3(isFlora?posX-bounds.radius*floraScale:boxMinX, surfaceH - 0.1, isFlora?posY-bounds.radius*floraScale:boxMinZ),
          new THREE.Vector3(isFlora?posX+bounds.radius*floraScale:boxMaxX, surfaceH + (isFlora?floraHeight*floraScale:Math.max(1.0,bounds.h)), isFlora?posY+bounds.radius*floraScale:boxMaxZ)
        );
        const intersect = new THREE.Vector3();
        if (ray.intersectBox(box, intersect)) {
          const t = ray.origin.distanceTo(intersect);
          if (t < closestDist) {
            closestDist = t;
            bestEntId = e.id;
          }
        }
      } else if(!isRoad) {
        // Use a compact volume around the visible object. The old ray-distance
        // fallback selected nearby entities through empty space and through
        // foreground objects, which made the clickable area feel arbitrary.
        const radius=isItem?Math.min(.32,bounds.radius*.55):Math.min(.38,bounds.radius*.7);
        const height=isItem ? .52 : Math.max(.55,bounds.h*.72);
        const box=new THREE.Box3(new THREE.Vector3(posX-radius,surfaceH+bounds.yBottom,posY-radius),new THREE.Vector3(posX+radius,surfaceH+height,posY+radius));
        const hit=ray.intersectBox(box,new THREE.Vector3());
        if(hit){const distance=ray.origin.distanceTo(hit);if(distance<closestDist){closestDist=distance;bestEntId=e.id;}}
      }
    }

    let vesselHit=null,vesselDistance=Infinity;
    for(const group of this.portVesselVisuals?.values?.()||[]){const selection=group.userData.worldVesselSelection;if(!group.visible||!selection)continue;group.updateWorldMatrix(true,true);const hit=this.raycaster.intersectObject(group,true).find(item=>!item.object.userData.worldVesselSelectionRing);if(hit&&hit.distance<vesselDistance){vesselDistance=hit.distance;vesselHit=selection;}}
    if(vesselHit&&vesselDistance<closestDist){this.selectedWorldVessel=vesselHit;return -1;}
    if (bestEntId !== -1) return bestEntId;
    return -1;
  }

  getTileAtScreen(screenX, screenY, world = null) {
    const ndcX = (screenX / this.width) * 2 - 1;
    const ndcY = -(screenY / this.height) * 2 + 1;

    this.raycaster.setFromCamera({ x: ndcX, y: ndcY }, this.isPerspectiveActive()?this.fpCamera:this.camera);
    const ray = this.raycaster.ray;

    const map = world?.map || this.currentWorld?.map || this.currentMap;
    if (map && Math.abs(ray.direction.y) > 0.0001) {
      // Raymarch through terrain elevation range (y: 8.0 down to -0.5)
      const tMaxY = (8.0 - ray.origin.y) / ray.direction.y;
      const tMinY = (-0.5 - ray.origin.y) / ray.direction.y;
      const tStart = Math.max(0, Math.min(tMaxY, tMinY));
      const tEnd = Math.max(tMaxY, tMinY);
      if(tEnd<=tStart)return null;

      const steps = 80;
      const dt = (tEnd - tStart) / steps;
      let prevT = tStart;

      for (let i = 1; i <= steps; i++) {
        const t = tStart + i * dt;
        const rx = ray.origin.x + t * ray.direction.x;
        const ry = ray.origin.y + t * ray.direction.y;
        const rz = ray.origin.z + t * ray.direction.z;
        const surfH = this.getSurfaceElevation(map, rx, rz);

        if (ry <= surfH) {
          // Binary search refinement
          let low = prevT;
          let high = t;
          for (let b = 0; b < 8; b++) {
            const mid = (low + high) * 0.5;
            const mx = ray.origin.x + mid * ray.direction.x;
            const my = ray.origin.y + mid * ray.direction.y;
            const mz = ray.origin.z + mid * ray.direction.z;
            if (my <= this.getSurfaceElevation(map, mx, mz)) {
              high = mid;
            } else {
              low = mid;
            }
          }
          const exactX = ray.origin.x + low * ray.direction.x;
          const exactZ = ray.origin.z + low * ray.direction.z;
          const exactY = this.getSurfaceElevation(map, exactX, exactZ);
          const hitX = Math.floor(exactX);
          const hitY = Math.floor(exactZ);
          return {
            x: Math.max(0, Math.min(this.mapWidth - 1, hitX)),
            y: Math.max(0, Math.min(this.mapHeight - 1, hitY)),
            exactX,
            exactY,
            exactZ
          };
        }
        prevT = t;
      }
    }

    // Fallback: intersect with flat ground plane at Y=0.0
    const intersectPoint = new THREE.Vector3();
    this.groundPlane.constant = 0.0;
    if (this.raycaster.ray.intersectPlane(this.groundPlane, intersectPoint)) {
      const tx = Math.floor(intersectPoint.x);
      const ty = Math.floor(intersectPoint.z);
      return {
        x: Math.max(0, Math.min(this.mapWidth - 1, tx)),
        y: Math.max(0, Math.min(this.mapHeight - 1, ty)),
        exactX: intersectPoint.x,
        exactY: 0.0,
        exactZ: intersectPoint.z
      };
    }
    return { x: Math.floor(this.camX), y: Math.floor(this.camY), exactX: this.camX, exactY: 0.0, exactZ: this.camY };
  }

  setEditorCursor(world, tileX, tileY, brushSize = 1, toolColorHex = 0xffe600) {
    if (!world || !world.map) {
      this.hideEditorCursor();
      return;
    }
    const map = world.map;
    const half = Math.floor(brushSize / 2);
    const minTx = Math.max(0, tileX - half);
    const maxTx = Math.min(this.mapWidth - 1, tileX + half);
    const minTy = Math.max(0, tileY - half);
    const maxTy = Math.min(this.mapHeight - 1, tileY + half);

    const posArray = [];
    const lineArray = [];

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const h00 = this.getCornerHeight(map, tx, ty) + 0.08;
        const h10 = this.getCornerHeight(map, tx + 1, ty) + 0.08;
        const h11 = this.getCornerHeight(map, tx + 1, ty + 1) + 0.08;
        const h01 = this.getCornerHeight(map, tx, ty + 1) + 0.08;

        // Triangle 1: (tx, ty), (tx+1, ty), (tx+1, ty+1)
        posArray.push(tx, h00, ty);
        posArray.push(tx + 1, h10, ty);
        posArray.push(tx + 1, h11, ty + 1);

        // Triangle 2: (tx, ty), (tx+1, ty+1), (tx, ty+1)
        posArray.push(tx, h00, ty);
        posArray.push(tx + 1, h11, ty + 1);
        posArray.push(tx, h01, ty + 1);

        // Outer Boundary Outline Lines
        if (ty === minTy) {
          lineArray.push(tx, h00 + 0.02, ty, tx + 1, h10 + 0.02, ty);
        }
        if (tx === maxTx) {
          lineArray.push(tx + 1, h10 + 0.02, ty, tx + 1, h11 + 0.02, ty + 1);
        }
        if (ty === maxTy) {
          lineArray.push(tx + 1, h11 + 0.02, ty + 1, tx, h01 + 0.02, ty + 1);
        }
        if (tx === minTx) {
          lineArray.push(tx, h01 + 0.02, ty + 1, tx, h00 + 0.02, ty);
        }
      }
    }

    this.editorCursorGeo.setAttribute('position', new THREE.Float32BufferAttribute(posArray, 3));
    this.editorCursorGeo.computeVertexNormals();
    this.editorCursorGeo.computeBoundingSphere();

    this.editorCursorLineGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineArray, 3));
    this.editorCursorLineGeo.computeBoundingSphere();

    this.editorCursorMat.color.set(toolColorHex);
    this.editorCursorMesh.visible = true;
    this.editorCursorLine.visible = true;
  }

  hideEditorCursor() {
    if (this.editorCursorMesh) this.editorCursorMesh.visible = false;
    if (this.editorCursorLine) this.editorCursorLine.visible = false;
  }

  updateCamera(entities = null, dt = 0.016) {
    this.followLight.visible = false;
    if (this.isPerspectiveActive()) {
      const targetEnt = this.findCameraEntity(this.fpEntityId, entities);

      if (targetEnt) {
        const citizen=targetEnt.properties?.citizen,indoorLocation=citizenRenderIndoorLocation(citizen),inside=citizenRenderIndoorPosition(citizen);
        const indoorBuilding=indoorLocation?this.cityDevelopment?.city?.building(indoorLocation.buildingId):null;
        const anchor=this.isThirdPersonActive()?this.thirdPersonFreeTarget:null;
        const eyeX = anchor?.x??inside?.x??targetEnt.x;
        const eyeZ = anchor?.z??inside?.y??targetEnt.y;
        const surfaceH = this.currentMap ? this.getSurfaceElevation(this.currentMap, eyeX, eyeZ) : 1.0;
        const eyeY = anchor?.y??((indoorBuilding?.terrain?.base??surfaceH) + (inside?.z??citizen?.skybridgeZ??0) + 0.65);

        this.camX = eyeX;
        this.camY = eyeZ;

        // Auto-Cam for 1P: automatically align fpYaw with creature movement direction
        if (this.isFirstPersonActive() && this.fpAutoCam) {
          if (this.lastTargetPosX !== null && this.lastTargetPosZ !== null) {
            const dx = eyeX - this.lastTargetPosX;
            const dz = eyeZ - this.lastTargetPosZ;
            const moveDist = Math.hypot(dx, dz);
            if (moveDist > 0.002) {
              const moveYaw = Math.atan2(dx, dz);
              let diff = (moveYaw - this.fpYaw) % (Math.PI * 2);
              if (diff > Math.PI) diff -= Math.PI * 2;
              if (diff < -Math.PI) diff += Math.PI * 2;
              const step = Math.min(1.0, (dt || 0.016) * 7.5);
              this.fpYaw = (this.fpYaw + diff * step) % (Math.PI * 2);
              if (this.fpYaw < 0) this.fpYaw += Math.PI * 2;
            }
          }
          this.lastTargetPosX = eyeX;
          this.lastTargetPosZ = eyeZ;
        } else {
          this.lastTargetPosX = eyeX;
          this.lastTargetPosZ = eyeZ;
        }

        const aspect = this.width / this.height;
        this.fpCamera.aspect = aspect;
        this.fpCamera.near = 0.05;
        this.fpCamera.far = 800;
        this.fpCamera.updateProjectionMatrix();

        const cosPitch = Math.cos(this.fpPitch);
        const sinPitch = Math.sin(this.fpPitch);
        const sinYaw = Math.sin(this.fpYaw);
        const cosYaw = Math.cos(this.fpYaw);

        if (this.isThirdPersonActive()) {
          const followSmoothing=1-Math.exp(-Math.max(0.001,dt||0.016)*7.5);
          if(!this.tpCameraAnglesInitialized){this.tpCameraYaw=this.fpYaw;this.tpCameraPitch=this.fpPitch;this.tpCameraAnglesInitialized=true;}
          else {
            const yawDelta=Math.atan2(Math.sin(this.fpYaw-this.tpCameraYaw),Math.cos(this.fpYaw-this.tpCameraYaw));
            this.tpCameraYaw+=yawDelta*followSmoothing;
            this.tpCameraPitch+=(this.fpPitch-this.tpCameraPitch)*followSmoothing;
          }
          const orbitCosPitch=Math.cos(this.tpCameraPitch),orbitSinPitch=Math.sin(this.tpCameraPitch),orbitSinYaw=Math.sin(this.tpCameraYaw),orbitCosYaw=Math.cos(this.tpCameraYaw);
          let desiredCamera, lookTarget;
          const city=this.cityDevelopment?.city;
          if(indoorBuilding&&!anchor){
            const b=indoorBuilding,centerX=b.entity.x+b.width/2,centerZ=b.entity.y+b.depth/2,base=b.terrain?.base??surfaceH;
            const yaw=Math.atan2((b.door?.x??centerX)-centerX,(b.door?.y??centerZ)-centerZ)+this.tpCameraYaw;
            const radius=Math.hypot(b.width/2,b.depth/2)+Math.max(3,this.tpDistance);
            lookTarget={x:centerX,y:base+Math.max(1.2,Math.min(3,b.floors*.55)),z:centerZ};
            desiredCamera=this.resolveThirdPersonCamera(lookTarget,{x:centerX+Math.sin(yaw)*radius,y:base+Math.max(2.5,Math.min(5,b.floors*1.2)),z:centerZ+Math.cos(yaw)*radius},city,b.officeTenantOf||b.id);
          }else{
            const desired={x:eyeX-orbitSinYaw*orbitCosPitch*this.tpDistance,y:eyeY+orbitSinPitch*this.tpDistance,z:eyeZ-orbitCosYaw*orbitCosPitch*this.tpDistance};
            lookTarget={x:eyeX,y:eyeY,z:eyeZ};desiredCamera=this.resolveThirdPersonCamera(lookTarget,desired,city,null);
          }
          const interiorKey=indoorBuilding?`${indoorBuilding.id}:${indoorLocation.floor}`:null;
          if(this.tpInteriorKey!==interiorKey){this.tpCameraInitialized=false;this.tpInteriorKey=interiorKey;}
          if (!this.tpCameraInitialized||indoorBuilding&&!anchor) {
            this.tpCameraPosition.set(desiredCamera.x,desiredCamera.y,desiredCamera.z);
            this.tpCameraTarget.set(lookTarget.x,lookTarget.y,lookTarget.z);
            this.tpCameraInitialized=true;
          } else {
            this.tpDesiredPosition.set(desiredCamera.x,desiredCamera.y,desiredCamera.z);
            this.tpDesiredTarget.set(lookTarget.x,lookTarget.y,lookTarget.z);
            this.tpCameraPosition.lerp(this.tpDesiredPosition,followSmoothing);
            this.tpCameraTarget.lerp(this.tpDesiredTarget,followSmoothing);
          }
          const safeCamera=this.resolveThirdPersonCamera(lookTarget,this.tpCameraPosition,city,indoorBuilding&&!anchor?(indoorBuilding.officeTenantOf||indoorBuilding.id):null);
          this.tpCameraPosition.copy(safeCamera);
          this.fpCamera.position.copy(this.tpCameraPosition);
          this.fpCamera.lookAt(this.tpCameraTarget);

        } else {
          // 1P First Person Camera: Position at creature eyes and look forward
          this.fpCamera.position.set(eyeX, eyeY, eyeZ);

          const lookDist = 20.0;
          const targetX = eyeX + sinYaw * cosPitch * lookDist;
          const targetY = eyeY + sinPitch * lookDist;
          const targetZ = eyeZ + cosYaw * cosPitch * lookDist;

          this.fpCamera.lookAt(targetX, targetY, targetZ);
        }
        return;
      } else if (this.isFirstPersonActive() && (this.fpEntityId === null || this.fpEntityId === undefined)) {
        // Free 1P Mode
        const aspect = this.width / this.height;
        this.fpCamera.aspect = aspect;
        this.fpCamera.near = 0.05;
        this.fpCamera.far = 800;
        this.fpCamera.updateProjectionMatrix();

        const cosPitch = Math.cos(this.fpPitch);
        const sinPitch = Math.sin(this.fpPitch);
        const sinYaw = Math.sin(this.fpYaw);
        const cosYaw = Math.cos(this.fpYaw);

        this.fpCamera.position.set(this.freeCamX, this.freeCamY, this.freeCamZ);

        const lookDist = 20.0;
        const targetX = this.freeCamX + sinYaw * cosPitch * lookDist;
        const targetY = this.freeCamY + sinPitch * lookDist;
        const targetZ = this.freeCamZ + cosYaw * cosPitch * lookDist;

        this.fpCamera.lookAt(targetX, targetY, targetZ);
        
        // sync main camera pos so chunks around free flight load correctly
        this.camX = this.freeCamX;
        this.camY = this.freeCamZ;
        return;
      } else {
        this.isFirstPersonMode = false;
        this.isThirdPersonMode = false;
        this.fpEntityId = null;
      }
    }

    let followHeight=1;
    if (this.followCharacterId !== null) {
      const target=this.findCameraEntity(this.followCharacterId,entities);
      if (target) {
        const citizen=target.properties?.citizen,location=citizenRenderIndoorLocation(citizen);
        const point=citizenRenderIndoorPosition(citizen);
        this.camX=point?.x??target.x; this.camY=point?.y??target.y;
        const building=location?this.cityDevelopment?.city?.building(location.buildingId):null;
        const surface=this.currentMap?this.getSurfaceElevation(this.currentMap,this.camX,this.camY):1;
        followHeight=(building?.terrain?.base??surface)+(point?.z??citizen?.skybridgeZ??0)+0.65;
      }
      else this.followCharacterId=null;
    }

    const aspect = this.width / this.height;
    const viewSize = (28 / this.zoom);
    this.camera.left = -viewSize * aspect;
    this.camera.right = viewSize * aspect;
    this.camera.top = viewSize;
    this.camera.bottom = -viewSize;
    this.camera.near = -2000;
    this.camera.far = 4000;
    this.camera.updateProjectionMatrix();

    const distance = Math.max(100, viewSize * 2.0);
    const cosY = Math.cos(this.fixedRotationY);
    const sinY = Math.sin(this.fixedRotationY);
    const cosX = Math.cos(this.isometricAngleX);
    const sinX = Math.sin(this.isometricAngleX);

    this.camera.position.set(
      this.camX + distance * sinY * cosX,
      distance * sinX + followHeight - 1,
      this.camY + distance * cosY * cosX
    );
    this.camera.lookAt(this.camX, followHeight, this.camY);
  }

  // ---------------------------------------------------------------------------
  // Smooth Day & Night Transitions
  // ---------------------------------------------------------------------------

  updateDayNightLighting(world) {
    const clock = world?.clock;
    if (!clock) return 0.0;

    const hour = clock.hour !== undefined ? clock.hour : 12;
    const minute = clock.minute !== undefined ? clock.minute : 0;
    const timeOfDay = hour + minute / 60.0;
    const clouds=cityWeatherVisualState(this.cityDevelopment?.city).clouds;
    const smooth01=value=>{const t=Math.max(0,Math.min(1,value));return t*t*(3-2*t);};
    let moonlightHold=0;
    if(this.graphicOptions?.moonlight===true){
      if(timeOfDay>=19.5||timeOfDay<4.5)moonlightHold=1;
      else if(timeOfDay<5.5)moonlightHold=1-smooth01(timeOfDay-4.5);
    }

    let k1 = DAY_NIGHT_KEYFRAMES[0];
    let k2 = DAY_NIGHT_KEYFRAMES[1];

    for (let i = 0; i < DAY_NIGHT_KEYFRAMES.length - 1; i++) {
      if (timeOfDay >= DAY_NIGHT_KEYFRAMES[i].t && timeOfDay <= DAY_NIGHT_KEYFRAMES[i + 1].t) {
        k1 = DAY_NIGHT_KEYFRAMES[i];
        k2 = DAY_NIGHT_KEYFRAMES[i + 1];
        break;
      }
    }

    const span = Math.max(0.001, k2.t - k1.t);
    let alpha = (timeOfDay - k1.t) / span;
    alpha = Math.max(0.0, Math.min(1.0, alpha));
    const sAlpha = alpha * alpha * (3 - 2 * alpha); // Smoothstep curve

    this.tempColor1.setHex(k1.sun);
    this.tempColor2.setHex(k2.sun);
    this.tempColor1.lerp(this.tempColor2, sAlpha);
    if(moonlightHold>0)this.tempColor1.lerp(this.tempColor2.setHex(0x5a346b),moonlightHold);
    this.tempColor1.lerp(this.tempColor2.setHex(0xb8c7ca),clouds*.12);
    this.sunLight.color.copy(this.tempColor1);

    this.tempColor1.setHex(k1.amb);
    this.tempColor2.setHex(k2.amb);
    this.tempColor1.lerp(this.tempColor2, sAlpha);
    if(moonlightHold>0)this.tempColor1.lerp(this.tempColor2.setHex(0x1c1228),moonlightHold);
    this.tempColor1.lerp(this.tempColor2.setHex(0x9aaeb4),clouds*.055);
    this.ambientLight.color.copy(this.tempColor1);

    // Atmospheric sky background & ambient fog (eliminates black void outside map)
    this.tempColor1.setHex(k1.bg);
    this.tempColor2.setHex(k2.bg);
    this.tempColor1.lerp(this.tempColor2, sAlpha);
    this.tempColor1.lerp(this.tempColor2.setHex(0xa5b8bd),clouds*.16);
    if (!this.scene.background) this.scene.background = new THREE.Color();
    this.scene.background.copy(this.tempColor1);
    this.renderer.setClearColor(this.tempColor1, 1.0);

    const isPersp = this.isPerspectiveActive();
    const isNight = timeOfDay < 5.0 || timeOfDay > 19.5;

    if (isPersp) {
      const fogOpt = this.graphicOptions.fog || "LIGHT";
      let fogNear = 18;
      let fogFar = 70;

      if (fogOpt === "OFF") {
        fogNear = 90;
        fogFar = 120;
      } else if (fogOpt === "DENSE") {
        fogNear = isNight ? 4 : 8;
        fogFar = isNight ? 28 : 38;
      } else if (fogOpt === "MIST") {
        fogNear = isNight ? 2 : 4;
        fogFar = isNight ? 18 : 24;
      } else if (fogOpt === "SILENT HILL") {
        fogNear = 1;
        fogFar = isNight ? 10 : 14;
      } else {
        // LIGHT
        fogNear = isNight ? 10 : 18;
        fogFar = isNight ? 48 : 65;
      }

      if (!this.scene.fog || !(this.scene.fog instanceof THREE.Fog)) {
        this.scene.fog = new THREE.Fog(this.tempColor1.getHex(), fogNear, fogFar);
      } else {
        this.scene.fog.color.copy(this.tempColor1);
        this.scene.fog.near = fogNear;
        this.scene.fog.far = fogFar;
      }
    } else {
      // Isometric view: absolutely NO fog!
      this.scene.fog = null;
    }

    const baseSunIntensity=k1.sunI+(k2.sunI-k1.sunI)*sAlpha,baseAmbientIntensity=k1.ambI+(k2.ambI-k1.ambI)*sAlpha;
    const thirdPerson = this.isThirdPersonActive();
    const sunIntensity = (baseSunIntensity+(0.32-baseSunIntensity)*moonlightHold) * (1-clouds*.20) * (isPersp ? (thirdPerson ? 1.08 : 1.25) : 1.0);
    const ambIntensity = (baseAmbientIntensity+(0.24-baseAmbientIntensity)*moonlightHold) * (1+clouds*.035) * (isPersp ? (thirdPerson ? 1.04 : 1.15) : 1.0);

    this.sunLight.intensity = sunIntensity;
    this.ambientLight.intensity = ambIntensity;

    // --- Dynamic 24-Hour Solar / Lunar Celestial Orbit ---
    // Smooth 360-degree celestial path dipping below ground horizon and rising opposite
    // 06:00 -> theta = 0 (Sunrise, East)
    // 12:00 -> theta = PI/2 (Noon, Zenith overhead)
    // 18:00 -> theta = PI (Sunset, West)
    // 24:00 -> theta = 3*PI/2 (Midnight, Nadir below earth)
    const celestialAngle = ((timeOfDay - 6.0) / 24.0) * Math.PI * 2;
    const orbitRadius = 140.0;
    const orbitDistanceZ = 45.0;

    const sunOrbitX = -Math.cos(celestialAngle) * orbitRadius;
    const sunOrbitY = Math.sin(celestialAngle) * orbitRadius;
    const sunOrbitZ = Math.cos(celestialAngle) * 30.0 + orbitDistanceZ;

    const moonOrbitX = -sunOrbitX;
    const moonOrbitY = -sunOrbitY;
    const moonOrbitZ = -Math.cos(celestialAngle) * 30.0 + orbitDistanceZ;

    const isSunUp = sunOrbitY >= -5.0;
    const activeOrbitX = isSunUp ? sunOrbitX : moonOrbitX;
    const activeOrbitY = Math.max(12.0, isSunUp ? sunOrbitY : moonOrbitY);
    const activeOrbitZ = isSunUp ? sunOrbitZ : moonOrbitZ;

    this.sunLight.position.set(this.camX + activeOrbitX * 0.65, activeOrbitY * 0.65, this.camY + activeOrbitZ * 0.65);
    this.sunLight.target.position.set(this.camX, 0, this.camY);
    this.sunLight.target.updateMatrixWorld();

    // Position and Orient 3D Sun & Moon in Sky Dome during 1P/3P Perspective Mode
    if (this.celestialGroup) {
      if (isPersp) {
        this.celestialGroup.visible = true;
        const activeCam = isPersp ? this.fpCamera : this.camera;
        const enableGodRays = this.graphicOptions.godRays !== false;

        // Sun passes above and below the earth horizon continuously
        this.sunMesh.visible = true;
        this.sunMesh.position.set(this.camX + sunOrbitX, sunOrbitY, this.camY + sunOrbitZ);
        if (activeCam) {
          this.sunMesh.lookAt(activeCam.position);
        }
        if (this.sunGodRaysMesh) {
          this.sunGodRaysMesh.visible = enableGodRays && sunOrbitY > 0;
          if (this.sunGodRaysMesh.visible) this.sunGodRaysMesh.rotation.z += 0.001;
        }

        // Moon is 180 degrees opposite on celestial sphere, rising from under the earth as sun sets
        this.moonMesh.visible = true;
        this.moonMesh.position.set(this.camX + moonOrbitX, moonOrbitY, this.camY + moonOrbitZ);
        if (activeCam) {
          this.moonMesh.lookAt(activeCam.position);
        }
        if (this.moonGodRaysMesh) {
          this.moonGodRaysMesh.visible = enableGodRays && moonOrbitY > 0;
          if (this.moonGodRaysMesh.visible) this.moonGodRaysMesh.rotation.z += 0.0008;
        }

        // 3D Optical Lens Flare Projection along Screen Light Vector
        if (this.lensFlareGroup && activeCam) {
          const enableFlare = this.graphicOptions.lensFlare !== false;
          const activeCelestial = isSunUp ? this.sunMesh : this.moonMesh;
          const isAboveGround = (isSunUp ? sunOrbitY : moonOrbitY) > 2.0;
          const scr = this._tempVec.copy(activeCelestial.position).project(activeCam);
          const onScreen = enableFlare && isAboveGround && scr.z < 1.0 && Math.abs(scr.x) < 1.30 && Math.abs(scr.y) < 1.30;

          if (onScreen) {
            this.lensFlareGroup.visible = true;
            const rayX = -scr.x;
            const rayY = -scr.y;
            const planeDist = 1.8;
            const halfH = activeCam.isPerspectiveCamera
              ? Math.tan((activeCam.fov * Math.PI) / 360.0) * planeDist
              : (activeCam.top - activeCam.bottom) / 2;
            const halfW = halfH * activeCam.aspect;

            for (const elem of this.lensFlareElements) {
              const factor = elem.cfg.factor;
              const lx = (scr.x + rayX * factor) * halfW;
              const ly = (scr.y + rayY * factor) * halfH;
              const lz = -planeDist;

              elem.mesh.position.set(lx, ly, lz);
              const sz = elem.cfg.scale * halfH;
              elem.mesh.scale.set(sz, sz, 1.0);
              elem.mesh.rotation.z = (scr.x + scr.y) * 1.6;
            }
            this.lensFlareGroup.position.copy(activeCam.position);
            this.lensFlareGroup.quaternion.copy(activeCam.quaternion);
          } else {
            this.lensFlareGroup.visible = false;
          }
        }
      } else {
        this.celestialGroup.visible = false;
        if (this.lensFlareGroup) this.lensFlareGroup.visible = false;
      }
    }

    // Update directional shadow camera frustum to encompass viewport
    const aspect = this.width / this.height;
    const viewSize = (28 / this.zoom);
    const maxSd = Math.max(55, viewSize * Math.max(aspect, 1.0) * 1.5);
    this.sunLight.shadow.camera.left = -maxSd;
    this.sunLight.shadow.camera.right = maxSd;
    this.sunLight.shadow.camera.top = maxSd;
    this.sunLight.shadow.camera.bottom = -maxSd;
    this.sunLight.shadow.camera.updateProjectionMatrix();

    // Calculate Night Darkness Factor (0.0 = daytime, 1.0 = deep night)
    let nightGlow = 0.0;
    if (timeOfDay >= 19.0 || timeOfDay < 5.5) {
      nightGlow = 1.0;
    } else if (timeOfDay >= 17.5 && timeOfDay < 19.0) {
      nightGlow = (timeOfDay - 17.5) / 1.5;
    } else if (timeOfDay >= 5.5 && timeOfDay < 7.0) {
      nightGlow = 1.0 - (timeOfDay - 5.5) / 1.5;
    }

    return nightGlow;
  }

  // ---------------------------------------------------------------------------
  // Cached Terrain Mesh Builder (Supports Contact AO & Zone Vision)
  // ---------------------------------------------------------------------------

  rebuildTerrainIfNeeded(world, minTx, maxTx, minTy, maxTy, visionTarget = null, preparationStart=performance.now()) {
    // Stable, bounded chunks avoid a large synchronous rebuild when zoom crosses a threshold.
    const nextChunkSize = this.terrainOptimizationsEnabled===false?32:16;
    if (this.terrainChunkSize !== nextChunkSize) {
      for (const chunk of this.terrainChunks.values()) this.disposeTerrainChunk(chunk);
      for(const key of this._terrainBuildJobs?.keys()||[])this.cancelTerrainBuild(key);
      this.terrainChunks.clear();
      this.visibleTerrainChunkKeys.clear();
      this.terrainChunkSize = nextChunkSize;
    }
    const chunkSize = this.terrainChunkSize;
    if (this.terrainDirty && !this._terrainHasLocalInvalidation) {
      for (const chunk of this.terrainChunks.values()) this.disposeTerrainChunk(chunk);
      for(const key of this._terrainBuildJobs?.keys()||[])this.cancelTerrainBuild(key);
      this.terrainChunks.clear();
    }
    this.terrainDirty = false;
    this._terrainHasLocalInvalidation = false;

    const known = new Set();
    if (visionTarget && !visionTarget.destroyed) {
      known.add(`${Math.floor(visionTarget.x / 8)}_${Math.floor(visionTarget.y / 8)}`);
      for (const key of Object.keys(visionTarget.properties.brain?.geoMemory || {})) known.add(key.replace(',', '_'));
      for (const key of visionTarget.properties.group?.claimedZones || []) known.add(key.replace(',', '_'));
    }
    const visionSignature = visionTarget && !visionTarget.destroyed ? [...known].sort().join(';') : 'all';
    const gridEnabled = this.wireframeMode === 1 && this.zoom >= 0.45;
    // Frame duration must not invalidate all cached chunks. Detail remains
    // stable for the same view/zoom and explicit terrain setting.
    const detailTier = this.terrainDetailTier ?? 2;
    const zoomDetail = terrainZoomDetail(this.zoom, this.isPerspectiveActive() || this.terrainOptimizationsEnabled === false,
      this.mobilePerformanceMode, this.terrainPixelsPerTile);
    const city=this.cityDevelopment?.city,party=cityGoverningParty(city),farmSignatureCache=this._terrainFarmSignatureCache;
    if(!farmSignatureCache||farmSignatureCache.city!==city||farmSignatureCache.structureRevision!==(city?.structureRevision||0)){
      this._terrainFarmSignatureCache={city,structureRevision:city?.structureRevision||0,grassValue:grassExclusionSignature(city?.buildings||[])};
    }
    const footprint=cachedConstructionFootprint(this,this.cityDevelopment),siteCells=footprint.cells;
    const artRev=city?.justice?.artRevision??0,artLen=city?.justice?.art?.length??0;
    let groundPaint=this._terrainGroundPaintCache?.value;
    if(!this._terrainGroundPaintCache||this._terrainGroundPaintCache.city!==city||this._terrainGroundPaintCache.rev!==artRev||this._terrainGroundPaintCache.len!==artLen){
      groundPaint=(city?.justice?.art||[]).filter(piece=>!piece.entity.destroyed&&piece.support?.kind==='street-graffiti'&&piece.support.surface==='ground').flatMap(piece=>{
        const cells=[],largura=Math.max(1,piece.support.tileWidth||1),altura=Math.max(1,piece.support.tileHeight||1);
        for(let dy=0;dy<altura;dy++)for(let dx=0;dx<largura;dx++)cells.push(`${piece.support.tileX+dx},${piece.support.tileY+dy}`);
        return cells;
      }).sort();
      this._terrainGroundPaintCache={city,rev:artRev,len:artLen,value:groundPaint};
    }
    const grassSignature=`${this._terrainFarmSignatureCache.grassValue}|sites:${footprint.signature}|paint:${groundPaint.join(';')}|graze:${city?.fauna?.grazeRevision||0}`;
    if(this._grassCoverageCity!==city||this._grassCoverageSignature!==grassSignature){
      this._grassCoverageCity=city;this._grassCoverageSignature=grassSignature;
      this._grassExclusionCells=grassExclusionCells(city?.buildings||[],siteCells);
      for(const cell of groundPaint)this._grassExclusionCells.add(cell);
      this._grazedCircles=[...(city?.fauna?.grazedTiles?.values?.()||[])].filter(p=>p&&Number.isFinite(p.x));
      this._farmSoilCells=grassExclusionCells((city?.buildings||[]).filter(b=>b.type==='farm'&&b.constructionKind!=='building'),[]);
      this._grassChunkSignatures=null;this._farmChunkSignatures=null;
    }
    if(!this._grassChunkSignatures||this._grassChunkSignatureSize!==chunkSize){
      this._grassChunkSignatures=grassChunkSignatures(this._grassExclusionCells,chunkSize,this.mapWidth,this.mapHeight);
      this._farmChunkSignatures=grassChunkSignatures(this._farmSoilCells,chunkSize,this.mapWidth,this.mapHeight);
      this._grassChunkSignatureSize=chunkSize;
    }
    const railingSignature=`party:${party?.id??'none'}`;
    const signature = `${visionSignature}|${this.isPerspectiveActive() ? 'p' : 'i'}|${gridEnabled ? 1 : 0}|d${detailTier}|z${zoomDetail.band}:${zoomDetail.grassAxis}|${railingSignature}`;
    const visible = new Set();
    const x0 = Math.max(0, Math.floor(minTx / chunkSize)), x1 = Math.floor(Math.min(this.mapWidth - 1, maxTx) / chunkSize);
    const y0 = Math.max(0, Math.floor(minTy / chunkSize)), y1 = Math.floor(Math.min(this.mapHeight - 1, maxTy) / chunkSize);
    const build = new Set();
    for (let cy = y0 - 1; cy <= y1 + 1; cy++) for (let cx = x0 - 1; cx <= x1 + 1; cx++) {
      if (cx < 0 || cy < 0 || cx * chunkSize >= this.mapWidth || cy * chunkSize >= this.mapHeight) continue;
      const key = `${cx},${cy}`;
      const isVisible = cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1;
      if (isVisible) visible.add(key);
      build.add(key);
      // Camera motion alone must not invalidate an existing terrain mesh.
      // Fine texture variants follow the zoom band, not the moving chunk center.
      const chunkDetailBand = zoomDetail.band;
      const chunkSignature = `${signature}|c${chunkDetailBand}|grass:${this._grassChunkSignatures.get(key)||''}|soil:${this._farmChunkSignatures?.get(key)||''}|r${this._terrainChunkVersions?.get(key)||0}`;
      let chunk = this.terrainChunks.get(key);
      // Zooming back to the displayed profile can make a queued replacement obsolete.
      if(chunk?.signature===chunkSignature && this._terrainBuildJobs?.has(key))this.cancelTerrainBuild(key);
      if(!chunk||chunk.signature!==chunkSignature){
        if(!isVisible&&(this.terrainOptimizationsEnabled===false||typeof this.buildTerrainChunkSteps!=='function'))continue;
        if(this.terrainOptimizationsEnabled===false||typeof this.buildTerrainChunkSteps!=='function'){
          if(chunk)this.disposeTerrainChunk(chunk);
          chunk=this.buildTerrainChunk(world,cx*chunkSize,Math.min(this.mapWidth-1,(cx+1)*chunkSize-1),cy*chunkSize,Math.min(this.mapHeight-1,(cy+1)*chunkSize-1),visionTarget,chunkSignature,chunkDetailBand,visible,zoomDetail);
          this.terrainChunks.set(key,chunk);
        }else{
          const jobs=this._terrainBuildJobs??=new Map(),pending=jobs.get(key);
          const layout=value=>value.replace(/\|grass:[^|]*/,'').replace(/\|soil:[^|]*/,'').replace(/\|r\d+$/,'');
          if(pending&&(layout(pending.signature)!==layout(chunkSignature)||pending.world!==world))this.cancelTerrainBuild(key);
          if(!jobs.has(key))jobs.set(key,{key,world,signature:chunkSignature,steps:this.buildTerrainChunkSteps(world,cx*chunkSize,Math.min(this.mapWidth-1,(cx+1)*chunkSize-1),cy*chunkSize,Math.min(this.mapHeight-1,(cy+1)*chunkSize-1),visionTarget,chunkSignature,chunkDetailBand,visible,zoomDetail)});
          if(!chunk&&isVisible){chunk=this.buildTerrainPlaceholder(world,cx*chunkSize,Math.min(this.mapWidth-1,(cx+1)*chunkSize-1),cy*chunkSize,Math.min(this.mapHeight-1,(cy+1)*chunkSize-1));this.terrainChunks.set(key,chunk);}
        }
      }
      if(!chunk)continue;
      chunk.lastUsed = performance.now();
      if (isVisible) {
        if (!chunk.terrain.parent) this.terrainGroup.add(chunk.terrain);
        if (!chunk.water.parent) this.waterGroup.add(chunk.water);
        if (gridEnabled && chunk.grid.children.length && !chunk.grid.parent) this.rctGridLineGroup.add(chunk.grid);
        if (!gridEnabled && chunk.grid.parent) this.rctGridLineGroup.remove(chunk.grid);
      }
    }
    this._terrainPrefetchKeys=build;
    // Terrain and installation share one allowance. Worker generation must
    // not leave the former 3 ms root reservation unused each frame.
    this.advanceTerrainBuilds?.(world,visible,gridEnabled,Math.max(.5,7-(performance.now()-preparationStart)));
    for (const key of this.visibleTerrainChunkKeys) {
      if (visible.has(key)) continue;
      const chunk = this.terrainChunks.get(key);
      if (!chunk) continue;
      chunk.terrain.parent?.remove(chunk.terrain);
      chunk.water.parent?.remove(chunk.water);
      chunk.grid.parent?.remove(chunk.grid);
    }
    this.visibleTerrainChunkKeys = visible;
    if (this.terrainChunks.size > 64) {
      const unused = [...this.terrainChunks.entries()].filter(([key]) => !build.has(key)).sort((a, b) => a[1].lastUsed - b[1].lastUsed);
      while (this.terrainChunks.size > 64 && unused.length) {
        const [key, chunk] = unused.shift();
        this.disposeTerrainChunk(chunk);
        this.terrainChunks.delete(key);
      }
    }
    this.renderedMinTx = Math.max(0, minTx); this.renderedMaxTx = Math.min(this.mapWidth - 1, maxTx);
    this.renderedMinTy = Math.max(0, minTy); this.renderedMaxTy = Math.min(this.mapHeight - 1, maxTy);
  }

  cancelTerrainBuild(key){
    const job=this._terrainBuildJobs?.get(key);if(!job)return;
    if(job.partial)this.disposeTerrainChunk(job.partial);
    job.steps.return?.();this._terrainBuildJobs.delete(key);
  }

  advanceTerrainBuilds(world,visible,gridEnabled,budgetMs=4){
    const jobs=this._terrainBuildJobs;if(!jobs?.size)return;
    const deadline=performance.now()+budgetMs;
    for(const [key,job]of jobs)if(job.world!==world||!visible.has(key)&&!this._terrainPrefetchKeys?.has(key))this.cancelTerrainBuild(key);
    const ordered=[...jobs],size=this.terrainChunkSize||16;
    let pendingVisible=0;
    for(const entry of ordered){
      const key=entry[0],comma=key.indexOf(','),x=Number(key.slice(0,comma)),y=Number(key.slice(comma+1));
      entry[2]=Number(visible.has(key));pendingVisible+=entry[2];
      entry[3]=(x*size+size/2-this.camX)**2+(y*size+size/2-this.camY)**2;
    }
    ordered.sort((a,b)=>b[2]-a[2]||a[3]-b[3]);
    for(const [key,job]of ordered){
      // Waiting for visible grass is still foreground work. Do not spend its
      // frame budget constructing or queuing more off-screen grass.
      if(!visible.has(key)&&pendingVisible>0)break;
      while(performance.now()<deadline){
        const step=job.steps.next();
        if(step.value?.terrain)job.partial=step.value;
        if(step.value?.waitingForRoots)break;
        if(!step.done)continue;
        const chunk=step.value,old=this.terrainChunks.get(key);
        if(old&&!this.beginTerrainTransition?.(old,chunk))this.disposeTerrainChunk(old);
        this.terrainChunks.set(key,chunk);chunk.lastUsed=performance.now();jobs.delete(key);
        if(visible.has(key))pendingVisible--;
        if(visible.has(key)){
          this.terrainGroup.add(chunk.terrain);this.waterGroup.add(chunk.water);
          if(gridEnabled&&chunk.grid.children.length)this.rctGridLineGroup.add(chunk.grid);
        }
        break;
      }
      if(performance.now()>=deadline)break;
    }
  }

  buildTerrainPlaceholder(world,minX,maxX,minY,maxY){
    const chunk={signature:'pending',terrain:new THREE.Group(),water:new THREE.Group(),grid:new THREE.Group()},buckets=new Map();
    for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
      const tile=world.getTile(x,y);if(tile===TILE_VOID)continue;
      const key=FARM_TILES.has(tile)?'farmSoil':baseTerrainTile(tile);let positions=buckets.get(key);if(!positions)buckets.set(key,positions=[]);
      const water=tile===TILE_WATER,lot=buildingLotCorners(world,x,y),street=!lot&&streetSurfaceCorners(world,x,y);
      const corners=[[x,y],[x,y+1],[x+1,y+1],[x+1,y]];
      const heights=water?[WATER_LEVEL,WATER_LEVEL,WATER_LEVEL,WATER_LEVEL]:lot?[lot[0],lot[3],lot[2],lot[1]]:street?[street[0],street[3],street[2],street[1]]:corners.map(([vx,vy])=>terrainCornerHeight(world,vx,vy));
      for(const i of [0,1,2,0,2,3])positions.push(corners[i][0],heights[i],corners[i][1]);
    }
    for(const [key,positions]of buckets){
      const geometry=new THREE.BufferGeometry(),uv=[],colors=[];
      for(let i=0;i<positions.length;i+=3){uv.push(positions[i]/8,positions[i+2]/8);colors.push(1,1,1);}
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
      const mesh=new THREE.Mesh(geometry,this.materials[key]||this.materials[TILE_FLOOR]);mesh.receiveShadow=true;
      (key===TILE_WATER?chunk.water:chunk.terrain).add(mesh);
    }
    return chunk;
  }

  buildTerrainChunk(...args) {
    const previous=this._terrainSynchronousBuild;this._terrainSynchronousBuild=true;
    try{
      const steps=this.buildTerrainChunkSteps(...args);let step=steps.next();
      while(!step.done){if(step.value?.waitingForRoots)this.grassRootJobs?.advance(1000);step=steps.next();}
      return step.value;
    }finally{this._terrainSynchronousBuild=previous;}
  }

  *buildTerrainChunkSteps(world, minTx, maxTx, minTy, maxTy, visionTarget, signature, detailBand = 2, visibleChunkKeys = null,
    zoomDetail = terrainZoomDetail(this.zoom, this.isPerspectiveActive() || this.terrainOptimizationsEnabled === false,
      this.mobilePerformanceMode, this.terrainPixelsPerTile)) {
    const gridEnabled = this.wireframeMode === 1 && this.zoom >= 0.45;
    const curTileX = Math.floor(this.camX);
    const curTileY = Math.floor(this.camY);
    const curZoom = Math.round(this.zoom * 8);

    const zoneSz = 8;
    const chunkSize=this.terrainChunkSize||32,currentChunkX=Math.floor(minTx/chunkSize),currentChunkY=Math.floor(minTy/chunkSize),currentChunkKey=`${currentChunkX},${currentChunkY}`;
    let curVisionZx = -9999;
    let curVisionZy = -9999;
    let knownZones = null;
    let knownCount = 0;

    if (visionTarget && !visionTarget.destroyed) {
      knownZones = new Set();
      curVisionZx = Math.floor(visionTarget.x / zoneSz);
      curVisionZy = Math.floor(visionTarget.y / zoneSz);
      knownZones.add(`${curVisionZx}_${curVisionZy}`);

      if (visionTarget.properties.brain?.geoMemory) {
        for (const k of Object.keys(visionTarget.properties.brain.geoMemory)) {
          knownZones.add(k);
        }
      }
      if (visionTarget.properties.group?.claimedZones) {
        for (const zk of visionTarget.properties.group.claimedZones) {
          const p = zk.includes("_") ? zk.split("_") : zk.split(",");
          knownZones.add(`${p[0]}_${p[1]}`);
        }
      }
      knownCount = knownZones.size;
    }

    this.lastBuiltCamTileX = curTileX;
    this.lastBuiltCamTileY = curTileY;
    this.lastBuiltZoom = curZoom;
    this.lastVisionZoneX = curVisionZx;
    this.lastVisionZoneY = curVisionZy;
    this.lastVisionKnownCount = knownCount;
    this.lastBuiltFullWorld = this.renderFullWorld;

    const chunk = { signature, lastUsed: performance.now(), terrain: new THREE.Group(), water: new THREE.Group(), grid: new THREE.Group() };

    yield chunk;
    const map = world.map;
    const tileMeshBuckets = {
      farmSoil:{pos:[],uvs:[],colors:[]},
      [TILE_FLOOR]: { pos: [], uvs: [], colors: [] },
      [TILE_SAND]: { pos: [], uvs: [], colors: [] },
      sandClean: { pos: [], uvs: [], colors: [] },
      shoreSand: {pos:[],uvs:[],colors:[]},
      waterBed: {pos:[],uvs:[],colors:[]},
      [TILE_HILL]: { pos: [], uvs: [], colors: [] },
      [TILE_STONE]: { pos: [], uvs: [], colors: [] },
      [TILE_MOUNTAIN]: { pos: [], uvs: [], colors: [] },
      [TILE_PEAK]: { pos: [], uvs: [], colors: [] },
      [TILE_WATER]: { pos: [], uvs: [], colors: [], waterCells: [], waterLights: [], waterShoreMix: [] },
      [TILE_ROAD_GRASS]: { pos: [], uvs: [], colors: [] },
      [TILE_ROAD_SAND]: { pos: [], uvs: [], colors: [] },
      [TILE_ROAD_HILL]: { pos: [], uvs: [], colors: [] },
      [TILE_ROAD_GRASS_STONE]: { pos: [], uvs: [], colors: [] },
      [TILE_ROAD_SAND_STONE]: { pos: [], uvs: [], colors: [] },
      [TILE_ROAD_HILL_STONE]: { pos: [], uvs: [], colors: [] },
    };
    const roadRailingBucket={pos:[],colors:[],posts:new Set()};
    const addRailingBeam=(a,b,width,depth,color)=>{
      const axis=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],length=Math.hypot(...axis)||1;for(let i=0;i<3;i++)axis[i]/=length;
      const ref=Math.abs(axis[1])>.92?[1,0,0]:[0,1,0],cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],normalize=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n);},side=normalize(cross(axis,ref)),normal=normalize(cross(axis,side)),corners=[];
      for(const p of [a,b])for(const s of [-1,1])for(const n of [-1,1])corners.push([p[0]+side[0]*s*width/2+normal[0]*n*depth/2,p[1]+side[1]*s*width/2+normal[1]*n*depth/2,p[2]+side[2]*s*width/2+normal[2]*n*depth/2]);
      const rgb=[(color>>16&255)/255,(color>>8&255)/255,(color&255)/255];
      for(const face of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])for(const i of [0,1,2,0,2,3]){roadRailingBucket.pos.push(...corners[face[i]]);roadRailingBucket.colors.push(...rgb);}
    };
    const addRailingRoundPost=(a,b,radius,color)=>{
      const rgb=[(color>>16&255)/255,(color>>8&255)/255,(color&255)/255],sides=6,lower=[],upper=[];
      for(let i=0;i<sides;i++){const angle=Math.PI*2*i/sides;lower.push([a[0]+Math.cos(angle)*radius,a[1],a[2]+Math.sin(angle)*radius]);upper.push([b[0]+Math.cos(angle)*radius,b[1],b[2]+Math.sin(angle)*radius]);}
      const triangle=(p1,p2,p3)=>{for(const p of [p1,p2,p3]){roadRailingBucket.pos.push(...p);roadRailingBucket.colors.push(...rgb);}};
      for(let i=0;i<sides;i++){const next=(i+1)%sides;triangle(lower[i],lower[next],upper[next]);triangle(lower[i],upper[next],upper[i]);triangle(a,lower[next],lower[i]);triangle(b,upper[i],upper[next]);}
    };
    const addRailingPointCap=(center,color)=>{
      const rgb=[(color>>16&255)/255,(color>>8&255)/255,(color&255)/255],half=.055,baseY=center[1]-.045,apex=[center[0],center[1]+.055,center[2]],corners=[[center[0]-half,baseY,center[2]-half],[center[0]+half,baseY,center[2]-half],[center[0]+half,baseY,center[2]+half],[center[0]-half,baseY,center[2]+half]];
      for(let i=0;i<4;i++)for(const p of [corners[i],corners[(i+1)%4],apex]){roadRailingBucket.pos.push(...p);roadRailingBucket.colors.push(...rgb);}
    };
    const waterFoamBucket = { pos: [], uvs: [], colors: [], inward: [], beachSlope: [] };
    for (const category of ['Rock','Mountain','Peak','DirtRoad','PavedRoad','Sidewalk','SidewalkTree','RetainingWall']) for (let variant=0;variant<4;variant++) {
      tileMeshBuckets[`terrain${category}${variant}`]={pos:[],uvs:[],colors:[]};
    }
    const terrainBlendBuckets=new Map();
    const terrainTransitionMaterialKeys=new Set([String(TILE_FLOOR),String(TILE_HILL),String(TILE_SAND),'sandClean']);
    const getTerrainBlendBucket=(materialKey,side)=>{
      const key=`${materialKey}:${side}`;let bucket=terrainBlendBuckets.get(key);
      if(!bucket){bucket={materialKey,side,pos:[],uvs:[],colors:[],surfaceTiles:[],blendRatio:[]};terrainBlendBuckets.set(key,bucket);}
      return bucket;
    };
    const gridLinePositions = [];


    const clampedMinTx = Math.max(0, Math.min(this.mapWidth - 1, minTx));
    const clampedMaxTx = Math.max(0, Math.min(this.mapWidth - 1, maxTx));
    const clampedMinTy = Math.max(0, Math.min(this.mapHeight - 1, minTy));
    const clampedMaxTy = Math.max(0, Math.min(this.mapHeight - 1, maxTy));

    const lineElevOffset = 0.006;
    const chunkMinTx = clampedMinTx, chunkMaxTx = clampedMaxTx;
    const chunkMinTy = clampedMinTy, chunkMaxTy = clampedMaxTy;
    const railingLayout=roadRailingLayout(world,this.cityDevelopment?.city);

    const isWaterAt = (tx, ty) => {
      if (tx < 0 || tx >= this.mapWidth || ty < 0 || ty >= this.mapHeight) return true;
      return map[ty * this.mapWidth + tx] === TILE_WATER;
    };
    const waterTopoRev = `${world.waterTopologyRevision || 0}:${this.mapWidth}:${this.mapHeight}`;
    if (!this._waterLandDistCache || this._waterLandDistCache.rev !== waterTopoRev) {
      const mw = this.mapWidth, mh = this.mapHeight, dist = new Uint8Array(mw * mh);
      dist.fill(255);
      const q = [];
      for (let y = 0; y < mh; y++) {
        for (let x = 0; x < mw; x++) {
          const idx = y * mw + x;
          if (map[idx] !== TILE_WATER) { dist[idx] = 0; continue; }
          if ((x > 0 && map[idx - 1] !== TILE_WATER) || (x + 1 < mw && map[idx + 1] !== TILE_WATER) || (y > 0 && map[idx - mw] !== TILE_WATER) || (y + 1 < mh && map[idx + mw] !== TILE_WATER)) {
            dist[idx] = 1; q.push(idx);
          }
        }
      }
      for (let head = 0; head < q.length; head++) {
        const cur = q[head], d = dist[cur];
        if (d >= 5) continue;
        const cx = cur % mw, cy = (cur - cx) / mw, nd = d + 1;
        if (cx > 0 && dist[cur - 1] > nd) { dist[cur - 1] = nd; q.push(cur - 1); }
        if (cx + 1 < mw && dist[cur + 1] > nd) { dist[cur + 1] = nd; q.push(cur + 1); }
        if (cy > 0 && dist[cur - mw] > nd) { dist[cur - mw] = nd; q.push(cur - mw); }
        if (cy + 1 < mh && dist[cur + mw] > nd) { dist[cur + mw] = nd; q.push(cur + mw); }
      }
      this._waterLandDistCache = { rev: waterTopoRev, dist };
    }
    const waterLandDist = this._waterLandDistCache.dist;
    const isDropAt = (tx,ty) => {
      if(tx<0||tx>=this.mapWidth||ty<0||ty>=this.mapHeight)return true;
      const tile=map[ty*this.mapWidth+tx];return tile===TILE_WATER||tile===TILE_VOID;
    };
    const waterCornerMix = (cx, cy) => {
      let landTouches = 0;
      for (let dy = -1; dy <= 0; dy++) for (let dx = -1; dx <= 0; dx++) {
        if (!isWaterAt(cx + dx, cy + dy)) landTouches++;
      }
      return landTouches * 0.15;
    };
    // Run-up water and foam share ownership on dry beach tiles too. The sand
    // depth, rather than the tile boundary, clips the advancing wave.
    const addWaterTile=(tx,ty,zoneMult,coastal=false)=>{
      const bucket=tileMeshBuckets[TILE_WATER];
          // Four smaller quads per tile give the animated vertex waves enough geometry to bend.
          const tint = waterTint(waterPollutionAt(world, tx, ty));
          const cornerMixes = [waterCornerMix(tx,ty),waterCornerMix(tx,ty+1),waterCornerMix(tx+1,ty+1),waterCornerMix(tx+1,ty)];
          const waterVertex = (px, pz, fx, fy) => {
            const mix=cornerMixes[0]*(1-fx)*(1-fy)+cornerMixes[1]*(1-fx)*fy+cornerMixes[2]*fx*fy+cornerMixes[3]*fx*(1-fy);
            const color=tint.map((value,i)=>{const bright=0.58+value*0.42,shallow=[0.76,0.98,0.86][i];return (bright*(1-mix)+shallow*mix)*zoneMult;});
            bucket.pos.push(px,WATER_LEVEL,pz);bucket.uvs.push(px/8,pz/8);bucket.colors.push(...color);
            bucket.waterCells.push(ty*this.mapWidth+tx);bucket.waterLights.push(zoneMult);bucket.waterShoreMix.push(mix);
          };
          const steps=coastal?zoomDetail.coastSteps:zoomDetail.waterSteps;
          for (let gy=0;gy<steps;gy++) for(let gx=0;gx<steps;gx++) {
            const x0=gx/steps,x1=(gx+1)/steps,y0=gy/steps,y1=(gy+1)/steps;
            for(const [fx,fy] of [[x0,y0],[x0,y1],[x1,y1],[x0,y0],[x1,y1],[x1,y0]]) waterVertex(tx+fx,ty+fy,fx,fy);
          }
    };
    const deepBedSample = (px, pz) => {
      const cx = Math.floor(px), cz = Math.floor(pz);
      const cellDist = (cx >= 0 && cx < this.mapWidth && cz >= 0 && cz < this.mapHeight) ? waterLandDist[cz * this.mapWidth + cx] : 5;
      if (cellDist >= 5) {
        const y = WATER_LEVEL - 0.90 + Math.sin(px * 0.65) * Math.cos(pz * 0.55) * 0.03;
        return { y, depthFactor: 1 };
      }
      let minLandDist = 4.2;
      const r = Math.min(4, cellDist);
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (!isWaterAt(cx + dx, cz + dy)) {
            const clampedX = Math.max(cx + dx, Math.min(cx + dx + 1, px));
            const clampedZ = Math.max(cz + dy, Math.min(cz + dy + 1, pz));
            const d = Math.hypot(px - clampedX, pz - clampedZ);
            if (d < minLandDist) minLandDist = d;
          }
        }
      }
      const depthFactor = Math.max(0, Math.min(1, (minLandDist - 0.8) / 3.2));
      const y = WATER_LEVEL - 0.32 - depthFactor * 0.58 + Math.sin(px * 0.65) * Math.cos(pz * 0.55) * 0.03;
      return { y, depthFactor };
    };
    const waterBedSample = (px, pz, localProfile = null) => {
      const deep = deepBedSample(px, pz);
      if (localProfile) {
        const s = localProfile.sample(px, pz);
        const blend = Math.max(0, Math.min(1, (s.distance - 2.9) / 0.8));
        const y = s.height * (1 - blend) + deep.y * blend;
        const depthFactor = Math.max(0, Math.min(1, (WATER_LEVEL - y) / 0.85));
        const wet = 0.75 * (1 - blend) + (0.75 - depthFactor * 0.32) * blend;
        return { y, depthFactor, wet };
      }
      return { y: deep.y, depthFactor: deep.depthFactor, wet: 0.75 - deep.depthFactor * 0.32 };
    };
    const addWaterBedTile = (tx, ty, zoneMult) => {
      const bed = tileMeshBuckets.shoreSand;
      const localProfile = sandShoreTileSurface(world, tx, ty, { profileOnly: true });
      const cellDist = waterLandDist[ty * this.mapWidth + tx];
      const steps = (localProfile || cellDist < 5) ? zoomDetail.beachSteps : 1;
      const grid = [];
      for (let gz = 0; gz <= steps; gz++) {
        for (let gx = 0; gx <= steps; gx++) {
          const px = tx + gx / steps, pz = ty + gz / steps;
          grid.push({ px, pz, ...waterBedSample(px, pz, localProfile) });
        }
      }
      for (let gz = 0; gz < steps; gz++) {
        for (let gx = 0; gx < steps; gx++) {
          const a = gz * (steps + 1) + gx, b = a + steps + 1;
          for (const idx of [a, b, b + 1, a, b + 1, a + 1]) {
            const p = grid[idx];
            bed.pos.push(p.px, p.y, p.pz);
            bed.uvs.push(p.px / 8, p.pz / 8);
            const shade = p.wet * zoneMult;
            bed.colors.push(shade, shade, shade);
          }
        }
      }
    };
    const addWaterBoundaryWalls = (tx, ty, zoneMult, beach) => {
      const waterBucket = tileMeshBuckets[TILE_WATER];
      const bedBucket = tileMeshBuckets.shoreSand;
      const localProfile = beach || sandShoreTileSurface(world, tx, ty, { profileOnly: true });
      const bedAt = (px, pz) => beach ? beach.sample(px, pz).height : waterBedSample(px, pz, localProfile).y;
      const tint = waterTint(waterPollutionAt(world, tx, ty));
      const waterColor = tint.map(value => (0.58 + value * 0.42) * zoneMult * 0.88);
      const pushSide = (ax, az, bx, bz, steps) => {
        for (let i = 0; i < steps; i++) {
          const t0 = i / steps, t1 = (i + 1) / steps;
          const x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0;
          const x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
          const b0 = bedAt(x0, z0), b1 = bedAt(x1, z1);
          const wLo0 = Math.min(WATER_LEVEL, b0), wLo1 = Math.min(WATER_LEVEL, b1);
          if (wLo0 < WATER_LEVEL - 1e-4 || wLo1 < WATER_LEVEL - 1e-4) {
            const waterPts = [
              [x0, wLo0, z0], [x1, wLo1, z1], [x1, WATER_LEVEL, z1],
              [x0, wLo0, z0], [x1, WATER_LEVEL, z1], [x0, WATER_LEVEL, z0],
            ];
            for (const [px, py, pz] of waterPts) {
              waterBucket.pos.push(px, py, pz);
              waterBucket.uvs.push((px + pz) / 8, py / 2);
              waterBucket.colors.push(...waterColor);
              waterBucket.waterCells.push(ty * this.mapWidth + tx);
              waterBucket.waterLights.push(zoneMult);
              waterBucket.waterShoreMix.push(0.22);
            }
          }
          const lo0 = Math.min(0.0, b0 - 0.08), lo1 = Math.min(0.0, b1 - 0.08);
          const bedPts = [
            [x0, lo0, z0], [x1, lo1, z1], [x1, b1, z1],
            [x0, lo0, z0], [x1, b1, z1], [x0, b0, z0],
          ];
          for (let k = 0; k < 6; k++) {
            const [px, py, pz] = bedPts[k];
            bedBucket.pos.push(px, py, pz);
            bedBucket.uvs.push((px + pz) / 8, py * 0.5);
            const shade = (k === 0 || k === 1 || k === 3 ? 0.42 : 0.68) * zoneMult;
            bedBucket.colors.push(shade, shade, shade);
          }
        }
      };
      const steps = beach ? zoomDetail.beachSteps : zoomDetail.coastSteps;
      if (ty === this.mapHeight - 1) pushSide(tx, ty + 1, tx + 1, ty + 1, steps);
      if (ty === 0) pushSide(tx + 1, ty, tx, ty, steps);
      if (tx === this.mapWidth - 1) pushSide(tx + 1, ty + 1, tx + 1, ty, steps);
      if (tx === 0) pushSide(tx, ty, tx, ty + 1, steps);
    };
    const addWaterFoamTile = (tx, ty, beach) => {
      const foam=cachedShoreFoamTileSurface(world,tx,ty,isWaterAt,beach,(x,z)=>isSlopingBeachTile(world,x,z)&&!this._farmSoilCells?.has(`${x},${z}`),{steps:zoomDetail.foamSteps});
      if(!foam)return;
      waterFoamBucket.pos.push(...foam.positions);
      waterFoamBucket.uvs.push(...foam.uvs);
      waterFoamBucket.inward.push(...foam.inward);waterFoamBucket.beachSlope.push(...foam.beachSlope);
      for(let i=0;i<foam.positions.length/3;i++)waterFoamBucket.colors.push(1,1,.97);
      return true;
    };

    for (let ty = clampedMinTy; ty <= clampedMaxTy; ty++) {
      yield;
      const yOffset = ty * this.mapWidth;
      const zY = Math.floor(ty / zoneSz);

      for (let tx = clampedMinTx; tx <= clampedMaxTx; tx++) {
        if((tx-clampedMinTx)%4===0)yield;
        const tType = map[yOffset + tx];
        if (tType === undefined || tType === TILE_VOID) continue;

        const zX = Math.floor(tx / zoneSz);
        const zk = `${zX}_${zY}`;

        // Creature Vision: If creature does not know this zone, DO NOT RENDER IT AT ALL!
        if (knownZones && !knownZones.has(zk)) {
          continue;
        }

        const isCurrentZone = (zX === curVisionZx && zY === curVisionZy);

        // Base Brightness: Current Zone = 1.0 (bright & full colors), other known explored zones = 0.32 (dimmed fog memory)
        let zoneMult = 1.0;
        if (knownZones && !isCurrentZone) {
          zoneMult = 0.32;
        }

        const lotCorners=buildingLotCorners(world,tx,ty);
        const sidewalkKey=yOffset+tx,pavedSidewalk=!lotCorners&&!!world.hasSidewalk?.(tx,ty),isSidewalk=!!lotCorners||pavedSidewalk,isTreeSidewalk=pavedSidewalk&&world.sidewalkTreeTiles?.has(sidewalkKey);
        const adjacentPavedRoads=[];
        if(pavedSidewalk&&!isTreeSidewalk)for(const edge of [{dx:0,dy:-1},{dx:1,dy:0},{dx:0,dy:1},{dx:-1,dy:0}]){
          const rx=tx+edge.dx,ry=ty+edge.dy,roadType=world.getTile?.(rx,ry);
          if(PAVED_ROAD_TILES.has(roadType))adjacentPavedRoads.push({...edge,x:rx,y:ry,type:roadType});
        }
        const visualType=dirtRoadGround(tType),surfaceType=farmSurfaceTile(visualType,!!this._farmSoilCells?.has(`${tx},${ty}`)),isFarmSoil=FARM_TILES.has(surfaceType);
        const hasSprite = detailBand === 2 && !isSidewalk && !isFarmSoil&&shouldRenderTerrainSprite(tx, ty, visualType);
        const textureCategory=isTreeSidewalk?'sidewalkTree':isSidewalk?'sidewalk':isFarmSoil?null:terrainTextureCategory(visualType);
        let bucketKey = isSidewalk?`terrainSidewalk${terrainTextureHash(tx,ty,tType)&3}`:isFarmSoil?"farmSoil":visualType;
        if (!isSidewalk && surfaceType === TILE_SAND && !hasSprite) bucketKey = "sandClean";
        if (textureCategory) {
          const materialCategory={rock:'Rock',mountain:'Mountain',peak:'Peak',dirtRoad:'DirtRoad',pavedRoad:'PavedRoad',sidewalk:'Sidewalk',sidewalkTree:'SidewalkTree'}[textureCategory];
          const variant=['rock','mountain','peak'].includes(textureCategory)?0:terrainTextureHash(tx,ty,tType)&3;
          bucketKey=`terrain${materialCategory}${variant}`;
        }

        const bucket = tileMeshBuckets[bucketKey] || tileMeshBuckets[tType] || tileMeshBuckets[TILE_FLOOR];
        if (!bucket) continue;

        const streetCorners=lotCorners?null:streetSurfaceCorners(world,tx,ty);
        const stoneShelf=(lotCorners||streetCorners)?null:terrainTileSurfaceCorners(world,tx,ty),stoneVertices=stoneShelf?terrainTileSurfaceVertices(world,tx,ty):null;
        let terrainVertices=stoneVertices;
        if(!terrainVertices&&!lotCorners&&!streetCorners&&!isSidewalk&&tType!==TILE_WATER&&terrainTileTouchesStone(world,tx,ty)){
          const positions=[[tx,ty],[tx+1,ty],[tx+1,ty+1],[tx,ty+1]],heights=[terrainCornerHeight(world,tx,ty),terrainCornerHeight(world,tx+1,ty),terrainCornerHeight(world,tx+1,ty+1),terrainCornerHeight(world,tx,ty+1)];
          terrainVertices=positions.map(([vx,vz],index)=>{const offset=terrainVertexOffset(world,vx,vz);return [vx+offset.x,heights[index],vz+offset.z];});
        }
        let h00 = lotCorners?lotCorners[0]:streetCorners?streetCorners[0]:stoneShelf?.[0]??terrainCornerHeight(world,tx,ty);
        let h10 = lotCorners?lotCorners[1]:streetCorners?streetCorners[1]:stoneShelf?.[1]??terrainCornerHeight(world,tx+1,ty);
        let h11 = lotCorners?lotCorners[2]:streetCorners?streetCorners[2]:stoneShelf?.[2]??terrainCornerHeight(world,tx+1,ty+1);
        let h01 = lotCorners?lotCorners[3]:streetCorners?streetCorners[3]:stoneShelf?.[3]??terrainCornerHeight(world,tx,ty+1);

        // Procedural Contact Ambient Occlusion for each corner
        const ao00 = this.getCornerAO(map, tx, ty);
        const ao10 = this.getCornerAO(map, tx + 1, ty);
        const ao11 = this.getCornerAO(map, tx + 1, ty + 1);
        const ao01 = this.getCornerAO(map, tx, ty + 1);

        // Cut each half-band out of the original two ground triangles.
        // No raised quad: the diagonal, height and winding stay identical.
        if(!lotCorners&&!streetCorners&&!stoneShelf&&!isSidewalk&&!terrainTileTouchesStone(world,tx,ty)){
          const currentKey=String(bucketKey);
          if(terrainTransitionMaterialKeys.has(currentKey))for(const edge of [
            {dx:1,dy:0,axis:0,boundary:tx+1},
            {dx:0,dy:1,axis:2,boundary:ty+1},
          ]){
            const nx=tx+edge.dx,ny=ty+edge.dy,neighborType=this.getTileTypeAt(map,nx,ny);
            if(neighborType===tType||world.hasSidewalk?.(nx,ny)||engineeredSurfaceCorners(world,nx,ny)||terrainTileTouchesStone(world,nx,ny))continue;
            const neighborHasSprite=detailBand===2&&shouldRenderTerrainSprite(nx,ny,neighborType);
            const neighborIsFarm=FARM_TILES.has(farmSurfaceTile(neighborType,!!this._farmSoilCells?.has(`${nx},${ny}`)));
            const neighborKey=neighborIsFarm?'farmSoil':neighborType===TILE_SAND&&!neighborHasSprite?'sandClean':String(neighborType);
            if(!terrainTransitionMaterialKeys.has(neighborKey))continue;
            // Fade across a quarter tile on each side, with a rounded profile.
            const width=.25;
            const currentCorners=[[tx,h00,ty],[tx+1,h10,ty],[tx+1,h11,ty+1],[tx,h01,ty+1]];
            const neighborCorners=[[nx,terrainCornerHeight(world,nx,ny),ny],[nx+1,terrainCornerHeight(world,nx+1,ny),ny],[nx+1,terrainCornerHeight(world,nx+1,ny+1),ny+1],[nx,terrainCornerHeight(world,nx,ny+1),ny+1]];
            const halves=[
              {x:tx,y:ty,corners:currentCorners,ao:[ao00,ao10,ao11,ao01],min:edge.boundary-width,max:edge.boundary},
              {x:nx,y:ny,corners:neighborCorners,ao:[this.getCornerAO(map,nx,ny),this.getCornerAO(map,nx+1,ny),this.getCornerAO(map,nx+1,ny+1),this.getCornerAO(map,nx,ny+1)],min:edge.boundary,max:edge.boundary+width},
            ];
            for(const half of halves)for(const triangle of terrainTransitionTriangles(half.corners,edge.axis,half.min,half.max)){
              for(const [materialKey,side,tileX,tileY,tileType]of [[currentKey,0,tx,ty,tType],[neighborKey,1,nx,ny,neighborType]]){
                const out=getTerrainBlendBucket(materialKey,side),grass=tileType===TILE_FLOOR||tileType===TILE_HILL;
                for(const point of triangle){
                  const shade=zoneMult*sampleTerrainQuad(half.ao,point[0]-half.x,point[2]-half.y);
                  out.pos.push(...point);
                  out.uvs.push(grass?point[0]/8:point[0]-tileX,grass?point[2]/8:point[2]-tileY);
                  out.colors.push(shade,shade,shade);
                  out.surfaceTiles.push(half.x,half.y);
                  out.blendRatio.push(Math.max(0,Math.min(1,(point[edge.axis]-edge.boundary+width)/(width*2))));
                }
              }
            }
          }
        }

        if (tType === TILE_WATER) {
          h00 = h10 = h11 = h01 = WATER_LEVEL;
        }

        const ownsRetainingBoundary=(nx,ny)=>{
          const neighborZone=`${Math.floor(nx/zoneSz)}_${Math.floor(ny/zoneSz)}`;
          if(knownZones&&!knownZones.has(neighborZone))return true;
          const neighborChunkKey=`${Math.floor(nx/chunkSize)},${Math.floor(ny/chunkSize)}`;
          if(neighborChunkKey!==currentChunkKey&&visibleChunkKeys){
            const currentVisible=visibleChunkKeys.has(currentChunkKey),neighborVisible=visibleChunkKeys.has(neighborChunkKey);
            if(currentVisible!==neighborVisible)return currentVisible;
            if(currentChunkKey!==neighborChunkKey)return currentChunkKey<neighborChunkKey;
          }
          return ny*this.mapWidth+nx>=ty*this.mapWidth+tx;
        };
        const addRetainingFace=face=>{
          const variant=face.side,wall=tileMeshBuckets[`terrainRetainingWall${variant}`],tone=zoneMult*.92;
          const ox=(face.sunkenDx||0)*.004,oz=(face.sunkenDz||0)*.004;
          const a=[face.ax+ox,face.lowA,face.ay+oz],b=[face.bx+ox,face.lowB,face.by+oz],c=[face.bx+ox,face.highB,face.by+oz],d=[face.ax+ox,face.highA,face.ay+oz];
          // World-space UVs keep both stone blocks and courses aligned across
          // neighboring panels, including the split faces at slope crossings.
          const along=face.side===0||face.side===2?point=>point[0]:point=>point[2];
          // The north and east edge corner order runs opposite their outward
          // normal. Reverse those triangles so lighting treats every retaining
          // face consistently, including the split panels where street grades cross.
          const facePoints=face.side===0||face.side===1?[a,c,b,a,d,c]:[a,b,c,a,c,d];
          for(const point of facePoints){
            const u=along(point);
            wall.pos.push(...point);wall.uvs.push(u,point[1]);wall.colors.push(tone,tone,tone);
          }
        };
        if(streetCorners)for(const face of roadRetainingFaces(world,tx,ty,ownsRetainingBoundary))addRetainingFace(face);
        if(lotCorners)for(const face of lotRetainingFaces(world,tx,ty,ownsRetainingBoundary))addRetainingFace(face);
        if(streetCorners&&roadRailingAllowed(world,tx,ty))for(const face of roadRetainingFaces(world,tx,ty,()=>true)){
          if(railingFaceBlocksDoor(face,railingLayout.doorApproaches)||railingFaceOverlapsFarmFence(face,railingLayout.farmFenceCells))continue;
          const edgeCorners=[[0,1],[1,2],[3,2],[0,3]][face.side],roadHeight=t=>streetCorners[edgeCorners[0]]+(streetCorners[edgeCorners[1]]-streetCorners[edgeCorners[0]])*t;
          const drops=[roadHeight(face.from)-face.lowA,roadHeight(face.to)-face.lowB];
          if(Math.max(...drops)<.02)continue;
          const start=face.from,end=face.to,startNode=roadRailingNodeKey(face.ax,face.ay),endNode=roadRailingNodeKey(face.bx,face.by),startTangent=railingLayout.cornerNodes.has(startNode)||railingLayout.terminalNodes.has(startNode),endTangent=railingLayout.cornerNodes.has(endNode)||railingLayout.terminalNodes.has(endNode),faceKey=roadRailingFaceKey(tx,ty,face),style=railingLayout.styles.get(faceKey)??0;
          const inward=[[0,.035],[-.035,0],[0,-.035],[.035,0]][face.side],point=(t,heightOffset=0,post=false)=>{
            const fraction=(t-face.from)/(face.to-face.from||1),tangent=post?(Math.abs(t)<1e-5?.035:Math.abs(t-1)<1e-5?-.035:0):0,x=face.ax+(face.bx-face.ax)*fraction,z=face.ay+(face.by-face.ay)*fraction;
            return [x+inward[0]+(face.side===0||face.side===2?tangent:0),roadHeight(t)+heightOffset,z+inward[1]+(face.side===1||face.side===3?tangent:0)];
          };
          const palette=[
            {rail:0x9b7950,post:0x82583d,cap:0xe3d5b8,railWidth:.055,railDepth:.055},
            {rail:0xbdb092,post:0xbdb092,cap:0xf0e5c8,railWidth:.05,railDepth:.05},
            {rail:0x5e7960,post:0x82583d,cap:0xe3d5b8,railWidth:.055,railDepth:.055,stone:0x777d78},
          ][style];
          for(const [index,t] of [start,end].entries()){
            const node=index===0?startNode:endNode,tangent=index===0?startTangent:endTangent,base=point(t,0,tangent),terminal=railingLayout.terminalNodes.has(node),drop=index===0?drops[0]:drops[1],buriedBase=terminal?point(t,-drop-.3,tangent):base,key=`${base[0].toFixed(3)},${base[2].toFixed(3)}`;
            if(railingLayout.postNodes.has(node)&&!roadRailingBucket.posts.has(key)){roadRailingBucket.posts.add(key);if(style===1)addRailingRoundPost(buriedBase,point(t,.7,tangent),.055,palette.post);else addRailingBeam(buriedBase,point(t,.7,tangent),style===2?.085:.075,style===2?.085:.075,palette.post);const cap=point(t,style===1?.755:.75,tangent);if(style===1)addRailingPointCap(cap,palette.cap);else addRailingBeam(point(t,.71,tangent),point(t,.79,tangent),.12,.12,palette.cap);}
          }
          if(style===2)addRailingBeam(point(start,.13,startTangent),point(end,.13,endTangent),.18,.15,palette.stone);
          for(const height of [.25,.55])addRailingBeam(point(start,height,startTangent),point(end,height,endTangent),palette.railWidth,palette.railDepth,palette.rail);
        }

        // Bridge stone boundaries to lower terrain. Stone vertices are shared
        // by world-grid coordinate, so neighboring stone tops remain one surface.
        if(stoneShelf&&!streetCorners){
          const edges=[
            {side:0,a:[tx,ty],b:[tx+1,ty],highA:h00,highB:h10,pointA:stoneVertices[0],pointB:stoneVertices[1]},
            {side:1,a:[tx+1,ty],b:[tx+1,ty+1],highA:h10,highB:h11,pointA:stoneVertices[1],pointB:stoneVertices[2]},
            {side:2,a:[tx,ty+1],b:[tx+1,ty+1],highA:h01,highB:h11,pointA:stoneVertices[3],pointB:stoneVertices[2]},
            {side:3,a:[tx,ty],b:[tx,ty+1],highA:h00,highB:h01,pointA:stoneVertices[0],pointB:stoneVertices[3]},
          ];
          const neighborEdgeIndices=[[3,2],[0,3],[0,1],[1,2]];
          const lerpPoint=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
          for(const edge of edges){
            const nx=tx+([0,1,0,-1][edge.side]),ny=ty+([-1,0,1,0][edge.side]),neighbor=this.getTileTypeAt(map,nx,ny);
            if(neighbor===TILE_VOID||neighbor===TILE_WATER)continue;
            const neighborIsStone=[TILE_STONE,TILE_MOUNTAIN,TILE_PEAK].includes(baseTerrainTile(neighbor));
            if(neighborIsStone&&ny*this.mapWidth+nx<ty*this.mapWidth+tx)continue;
            const otherStone=neighborIsStone?terrainTileSurfaceVertices(world,nx,ny):null;
            const otherSurface=otherStone?null:engineeredSurfaceCorners(world,nx,ny);
            // Streets and sidewalk shelves own the complete retaining panel here.
            if(otherSurface)continue;
            const [otherIndexA,otherIndexB]=neighborEdgeIndices[edge.side];
            const offsetA=otherSurface?{x:0,z:0}:terrainVertexOffset(world,...edge.a),offsetB=otherSurface?{x:0,z:0}:terrainVertexOffset(world,...edge.b);
            const lowA=otherStone?.[otherIndexA]||[edge.a[0]+offsetA.x,otherSurface?otherSurface[otherIndexA]:terrainCornerHeight(world,...edge.a),edge.a[1]+offsetA.z];
            const lowB=otherStone?.[otherIndexB]||[edge.b[0]+offsetB.x,otherSurface?otherSurface[otherIndexB]:terrainCornerHeight(world,...edge.b),edge.b[1]+offsetB.z];
            const highA=edge.pointA,highB=edge.pointB,diffA=highA[1]-lowA[1],diffB=highB[1]-lowB[1];
            const cuts=diffA*diffB<0?[0,diffA/(diffA-diffB),1]:[0,1];
            const wall=tileMeshBuckets.terrainRock0;
            const along=point=>edge.side===0||edge.side===2?point[0]:point[2];
            const cornerMid=(lower,upper,gridPt)=>{
              const gx=gridPt[0],gz=gridPt[1];
              let ox=0,oz=0,nearStreet=false;
              for(let dy=-1;dy<=0;dy++)for(let dx=-1;dx<=0;dx++){
                const tx0=gx+dx,tz0=gz+dy,t=this.getTileTypeAt(map,tx0,tz0);
                if(streetSurfaceCorners(world,tx0,tz0)||world.hasSidewalk?.(tx0,tz0))nearStreet=true;
                if(t!==TILE_VOID&&baseTerrainTile(t)!==TILE_STONE){ox+=dx+.5;oz+=dy+.5;}
              }
              const len=Math.hypot(ox,oz)||1;
              const h1=terrainTextureHash(gx,gz,TILE_STONE+0x1357);
              const h2=terrainTextureHash(gx,gz,TILE_STONE+0x2468);
              const t=.42+((h1&15)/15)*.18;
              const drop=Math.max(0,upper[1]-lower[1]);
              const jut=nearStreet?0:(.07+((h2&15)/15)*.12)*Math.min(1,drop*.6);
              return [
                lower[0]+(upper[0]-lower[0])*t+(ox/len)*jut,
                lower[1]+(upper[1]-lower[1])*t,
                lower[2]+(upper[2]-lower[2])*t+(oz/len)*jut,
              ];
            };
            const pushCliffQuad=(qL0,qU0,qU1,qL1,shadeLo,shadeHi)=>{
              const facePoints=edge.side===0||edge.side===1?[qL0,qU0,qU1,qL0,qU1,qL1]:[qL0,qU1,qU0,qL0,qL1,qU1];
              const shades=edge.side===0||edge.side===1?[shadeLo,shadeHi,shadeHi,shadeLo,shadeHi,shadeLo]:[shadeLo,shadeHi,shadeHi,shadeLo,shadeLo,shadeHi];
              for(let k=0;k<6;k++){const pt=facePoints[k],s=shades[k];wall.pos.push(...pt);wall.uvs.push(along(pt)*.5,pt[1]*.5);wall.colors.push(s,s,s);}
            };
            for(let i=1;i<cuts.length;i++){
              const from=cuts[i-1],to=cuts[i],upperA0=lerpPoint(highA,highB,from),upperA1=lerpPoint(highA,highB,to),lowerA0=lerpPoint(lowA,lowB,from),lowerA1=lerpPoint(lowA,lowB,to);
              const currentIsHigher=diffA+(diffB-diffA)*(from+to)*.5>=0;
              const upper0=currentIsHigher?upperA0:lowerA0,upper1=currentIsHigher?upperA1:lowerA1,lower0=currentIsHigher?lowerA0:upperA0,lower1=currentIsHigher?lowerA1:upperA1;
              const drop0=Math.hypot(upper0[0]-lower0[0],upper0[1]-lower0[1],upper0[2]-lower0[2]);
              const drop1=Math.hypot(upper1[0]-lower1[0],upper1[1]-lower1[1],upper1[2]-lower1[2]);
              if(Math.max(drop0,drop1)<.005)continue;
              if(Math.max(drop0,drop1)>.45){
                const g0=from===0?edge.a:[Math.round(upper0[0]),Math.round(upper0[2])];
                const g1=to===1?edge.b:[Math.round(upper1[0]),Math.round(upper1[2])];
                const mid0=from===0?cornerMid(lower0,upper0,g0):lerpPoint(lower0,upper0,.5);
                const mid1=to===1?cornerMid(lower1,upper1,g1):lerpPoint(lower1,upper1,.5);
                pushCliffQuad(lower0,mid0,mid1,lower1,zoneMult*.86,zoneMult*.94);
                pushCliffQuad(mid0,upper0,upper1,mid1,zoneMult*.94,zoneMult);
              }else{
                pushCliffQuad(lower0,upper0,upper1,lower1,zoneMult*.88,zoneMult);
              }
            }
          }
        }

        if (tType === TILE_WATER) {
          const beach=sandShoreTileSurface(world,tx,ty,{steps:zoomDetail.beachSteps});
          addWaterTile(tx,ty,zoneMult,!!beach);
          if(beach){
            const shore=tileMeshBuckets.shoreSand;shore.pos.push(...beach.positions);shore.uvs.push(...beach.uvs);
            for(let i=0;i<beach.positions.length;i+=3){
              const x=beach.positions[i],z=beach.positions[i+2],tx0=Math.floor(x),tz0=Math.floor(z),u=x-tx0,v=z-tz0;
              const shade=zoneMult*sampleTerrainQuad([this.getCornerAO(map,tx0,tz0),this.getCornerAO(map,tx0+1,tz0),this.getCornerAO(map,tx0+1,tz0+1),this.getCornerAO(map,tx0,tz0+1)],u,v);
              shore.colors.push(shade,shade,shade);
            }
          } else {
            addWaterBedTile(tx, ty, zoneMult);
          }
          if (tx === 0 || tx === this.mapWidth - 1 || ty === 0 || ty === this.mapHeight - 1) {
            addWaterBoundaryWalls(tx, ty, zoneMult, beach);
          }
          addWaterFoamTile(tx,ty,beach);
        } else if(adjacentPavedRoads.length){
          const regions=[[0,0,.5,.5],[.5,0,1,.5],[0,.5,.5,1],[.5,.5,1,1]],ao=(u,v)=>ao00*(1-u)*(1-v)+ao10*u*(1-v)+ao11*u*v+ao01*(1-u)*v;
          const height=(u,v)=>u<=v?h00*(1-v)+h01*(v-u)+h11*u:h00*(1-u)+h10*(u-v)+h11*v;
          const addRegion=(target,u0,v0,u1,v1,tone)=>{
            for(const [u,v]of [[u0,v0],[u0,v1],[u1,v1],[u0,v0],[u1,v1],[u1,v0]]){
              target.pos.push(tx+u,height(u,v),ty+v);target.uvs.push(tx+u,ty+v);const shade=zoneMult*ao(u,v)*tone;target.colors.push(shade,shade,shade);
            }
          };
          for(let region=0;region<regions.length;region++){
            const [u0,v0,u1,v1]=regions[region],road=adjacentPavedRoads.find(edge=>edge.dy<0&&region<2||edge.dy>0&&region>=2||edge.dx<0&&(region===0||region===2)||edge.dx>0&&(region===1||region===3));
            if(road){const variant=terrainTextureHash(road.x,road.y,road.type)&3,toneHash=terrainTextureHash(road.x,road.y,road.type)>>>8,tone=.96+(toneHash%9)/100;addRegion(tileMeshBuckets[`terrainPavedRoad${variant}`],u0,v0,u1,v1,tone);}
            else addRegion(bucket,u0,v0,u1,v1,1);
          }
        } else if(stoneShelf&&!lotCorners&&!streetCorners&&!isSidewalk){
          const {ring,center}=terrainStoneSurface(world,tx,ty);
          for(let face=0;face<ring.length;face++){
            const tone=1;
            // Clockwise winding keeps the coarse facets facing upward.
            for(const point of [center,ring[(face+1)%ring.length],ring[face]]){
              bucket.pos.push(...point);bucket.uvs.push(point[0]*.5,point[2]*.5);
              const u=Math.max(0,Math.min(1,point[0]-tx)),v=Math.max(0,Math.min(1,point[2]-ty));
              const shade=zoneMult*tone*(ao00*(1-u)*(1-v)+ao10*u*(1-v)+ao11*u*v+ao01*(1-u)*v);
              bucket.colors.push(shade,shade,shade);
            }
          }
        } else {
          const p00=terrainVertices?.[0]||[tx,h00,ty],p10=terrainVertices?.[1]||[tx+1,h10,ty],p11=terrainVertices?.[2]||[tx+1,h11,ty+1],p01=terrainVertices?.[3]||[tx,h01,ty+1];
          bucket.pos.push(
            ...p00,
            ...p01,
            ...p11,

            ...p00,
            ...p11,
            ...p10
          );
          pushTerrainTileUvs(bucket, tx, ty, surfaceType,(lotCorners||isSidewalk)?'sidewalk':null);
          const toneHash=terrainTextureHash(tx,ty,tType)>>>8;
          const textureTone=(lotCorners||isSidewalk)?1:textureCategory==='pavedRoad'?(.96+(toneHash%9)/100):(textureCategory==='mountain'||textureCategory==='peak')?1:textureCategory?(.82+(toneHash%33)/100):1;
          // Triangle 1: (0,0), (0,1), (1,1)
          bucket.colors.push(zoneMult * ao00 * textureTone, zoneMult * ao00 * textureTone, zoneMult * ao00 * textureTone);
          bucket.colors.push(zoneMult * ao01 * textureTone, zoneMult * ao01 * textureTone, zoneMult * ao01 * textureTone);
          bucket.colors.push(zoneMult * ao11 * textureTone, zoneMult * ao11 * textureTone, zoneMult * ao11 * textureTone);
          bucket.colors.push(zoneMult * ao00 * textureTone, zoneMult * ao00 * textureTone, zoneMult * ao00 * textureTone);
          bucket.colors.push(zoneMult * ao11 * textureTone, zoneMult * ao11 * textureTone, zoneMult * ao11 * textureTone);
          bucket.colors.push(zoneMult * ao10 * textureTone, zoneMult * ao10 * textureTone, zoneMult * ao10 * textureTone);
        }

        if (tType !== TILE_WATER && gridEnabled) {
          const g00=terrainVertices?.[0]||[tx,h00,ty],g10=terrainVertices?.[1]||[tx+1,h10,ty],g11=terrainVertices?.[2]||[tx+1,h11,ty+1],g01=terrainVertices?.[3]||[tx,h01,ty+1];
          gridLinePositions.push(
            g00[0], g00[1] + lineElevOffset, g00[2],
            g10[0], g10[1] + lineElevOffset, g10[2]
          );
          gridLinePositions.push(
            g00[0], g00[1] + lineElevOffset, g00[2],
            g01[0], g01[1] + lineElevOffset, g01[2]
          );
          if (ty === this.mapHeight - 1) {
            gridLinePositions.push(
              g01[0], g01[1] + lineElevOffset, g01[2],
              g11[0], g11[1] + lineElevOffset, g11[2]
            );
          }
          if (tx === this.mapWidth - 1) {
            gridLinePositions.push(
              g10[0], g10[1] + lineElevOffset, g10[2],
              g11[0], g11[1] + lineElevOffset, g11[2]
            );
          }
        }

        if(!isFarmSoil&&isSlopingBeachTile(world,tx,ty)){
          const profile=sandShoreTileSurface(world,tx,ty,{profileOnly:true});
          addWaterFoamTile(tx,ty,profile);
          if(profile&&Math.min(h00,h10,h11,h01)<=WATER_LEVEL+.10)addWaterTile(tx,ty,zoneMult,true);
        }

        // 4-Sided Cliff Drop-walls (South, East, North, West) for full 360-degree visibility
        // Streets and sidewalks already receive their complete edge walls from
        // roadRetainingFaces above. Adding the natural cliff sheet here too
        // overlaps those panels (notably at water and void edges), producing
        // z-fighting triangles and apparent holes in the retaining texture.
        if (tType !== TILE_WATER && !streetCorners && !lotCorners) {
          const naturalDrop=(x,y)=>isDropAt(x,y)&&!(!isFarmSoil&&isSlopingBeachTile(world,tx,ty)&&this.getTileTypeAt(map,x,y)===TILE_WATER);
          const baseH = 0.0;
          const cliffBaseAO = 0.65 * zoneMult;
          const cliffTopAO = 0.95 * zoneMult;
          const cliffVertices=terrainVertices||[[tx,h00,ty],[tx+1,h10,ty],[tx+1,h11,ty+1],[tx,h01,ty+1]];
          const cliffBucket=side=>streetCorners?tileMeshBuckets[`terrainRetainingWall${terrainTextureHash(tx,ty,tType+side)&3}`]:bucket;
          // 1. South Face (+Y, at ty + 1, facing +Z)
          if (ty === this.mapHeight - 1 || naturalDrop(tx, ty + 1)) {
            const wallBucket=cliffBucket(2);
            wallBucket.pos.push(
              cliffVertices[3][0], baseH, cliffVertices[3][2],
              cliffVertices[2][0], baseH, cliffVertices[2][2],
              ...cliffVertices[2],

              cliffVertices[3][0], baseH, cliffVertices[3][2],
              ...cliffVertices[2],
              ...cliffVertices[3]
            );
            wallBucket.uvs.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
            wallBucket.colors.push(
              cliffBaseAO, cliffBaseAO, cliffBaseAO,
              cliffBaseAO, cliffBaseAO, cliffBaseAO,
              cliffTopAO, cliffTopAO, cliffTopAO,
              cliffBaseAO, cliffBaseAO, cliffBaseAO,
              cliffTopAO, cliffTopAO, cliffTopAO,
              cliffTopAO, cliffTopAO, cliffTopAO
            );
          }

          // 2. East Face (+X, at tx + 1, facing +X)
          if (tx === this.mapWidth - 1 || naturalDrop(tx + 1, ty)) {
            const wallBucket=cliffBucket(1);
            wallBucket.pos.push(
              cliffVertices[2][0], baseH, cliffVertices[2][2],
              cliffVertices[1][0], baseH, cliffVertices[1][2],
              ...cliffVertices[1],

              cliffVertices[2][0], baseH, cliffVertices[2][2],
              ...cliffVertices[1],
              ...cliffVertices[2]
            );
            wallBucket.uvs.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
            wallBucket.colors.push(
              cliffBaseAO, cliffBaseAO, cliffBaseAO,
              cliffBaseAO, cliffBaseAO, cliffBaseAO,
              cliffTopAO, cliffTopAO, cliffTopAO,
              cliffBaseAO, cliffBaseAO, cliffBaseAO,
              cliffTopAO, cliffTopAO, cliffTopAO,
              cliffTopAO, cliffTopAO, cliffTopAO
            );
          }

          // 3. North Face (-Y, at ty, facing -Z)
          if (ty === 0 || naturalDrop(tx, ty - 1)) {
            const wallBucket=cliffBucket(0);
            wallBucket.pos.push(
              cliffVertices[1][0], baseH, cliffVertices[1][2],
              cliffVertices[0][0], baseH, cliffVertices[0][2],
              ...cliffVertices[0],

              cliffVertices[1][0], baseH, cliffVertices[1][2],
              ...cliffVertices[0],
              ...cliffVertices[1]
            );
            wallBucket.uvs.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
            wallBucket.colors.push(
              cliffBaseAO, cliffBaseAO, cliffBaseAO,
              cliffBaseAO, cliffBaseAO, cliffBaseAO,
              cliffTopAO, cliffTopAO, cliffTopAO,
              cliffBaseAO, cliffBaseAO, cliffBaseAO,
              cliffTopAO, cliffTopAO, cliffTopAO,
              cliffTopAO, cliffTopAO, cliffTopAO
            );
          }

          // 4. West Face (-X, at tx, facing -X)
          if (tx === 0 || naturalDrop(tx - 1, ty)) {
            const wallBucket=cliffBucket(3);
            wallBucket.pos.push(
              cliffVertices[0][0], baseH, cliffVertices[0][2],
              cliffVertices[3][0], baseH, cliffVertices[3][2],
              ...cliffVertices[3],

              cliffVertices[0][0], baseH, cliffVertices[0][2],
              ...cliffVertices[3],
              ...cliffVertices[0]
            );
            wallBucket.uvs.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
            wallBucket.colors.push(
              cliffBaseAO, cliffBaseAO, cliffBaseAO,
              cliffBaseAO, cliffBaseAO, cliffBaseAO,
              cliffTopAO, cliffTopAO, cliffTopAO,
              cliffBaseAO, cliffBaseAO, cliffBaseAO,
              cliffTopAO, cliffTopAO, cliffTopAO,
              cliffTopAO, cliffTopAO, cliffTopAO
            );
          }
        }
      }
    }

    // Cache the tile colors once; roots only interpolate four numeric samples.
    // This keeps blending continuous without allocating arrays per blade.
    const tintGrass=(mesh,from=0,to=Infinity)=>{
      const roots=mesh.geometry.getAttribute('grassRoot'),tints=mesh.geometry.getAttribute('grassTint');
      const base=mesh.material.color,width=maxTx-minTx+3,height=maxTy-minTy+3;
      const cache=mesh.userData??={};
      let colors=cache.grassTintSamples;
      if(!colors){
        colors=cache.grassTintSamples=new Float64Array(width*height*3);
        const fallbackR=base.r/.82,fallbackG=base.g/.82,fallbackB=base.b/.82;
        for(let y=0;y<height;y++)for(let x=0;x<width;x++){
          const tile=dirtRoadGround(world.getTile(minTx-1+x,minTy-1+y));
          const tint=(tile===TILE_FLOOR||tile===TILE_HILL)?this.materials[tile].color:null,offset=(y*width+x)*3;
          colors[offset]=tint?tint.r:fallbackR;colors[offset+1]=tint?tint.g:fallbackG;colors[offset+2]=tint?tint.b:fallbackB;
        }
      }
      for(let i=from;i<Math.min(roots.count,to);i++){
        const x=roots.getX(i)-.5,z=roots.getZ(i)-.5,tx=Math.floor(x),tz=Math.floor(z),u=x-tx,v=z-tz;
        const a=u*u*(3-2*u),b=v*v*(3-2*v),w00=(1-a)*(1-b),w10=a*(1-b),w01=(1-a)*b,w11=a*b;
        const p00=((tz-minTy+1)*width+tx-minTx+1)*3,p10=p00+3,p01=p00+width*3,p11=p01+3;
        tints.setXYZ(i,
          (colors[p00]*w00+colors[p10]*w10+colors[p01]*w01+colors[p11]*w11)*.82/base.r,
          (colors[p00+1]*w00+colors[p10+1]*w10+colors[p01+1]*w01+colors[p11+1]*w11)*.82/base.g,
          (colors[p00+2]*w00+colors[p10+2]*w10+colors[p01+2]*w01+colors[p11+2]*w11)*.82/base.b);
      }
      tints.needsUpdate=true;
      if(to>=roots.count)delete cache.grassTintSamples;
      return {colors,width,minTx,minTy,base:[base.r,base.g,base.b]};
    };
    // High minerals fade into the foothill scan at the shared boundary.
    const highRockBlends=new Map();
    const highRockBlendAt=(x,z,type)=>{
      const key=`${type}:${x}:${z}`;
      if(highRockBlends.has(key))return highRockBlends.get(key);
      let distance=1.1;
      for(let ty=Math.floor(z)-2;ty<=Math.floor(z)+2;ty++)for(let tx=Math.floor(x)-2;tx<=Math.floor(x)+2;tx++){
        if(baseTerrainTile(this.getTileTypeAt(map,tx,ty))===type)continue;
        distance=Math.min(distance,Math.hypot(Math.max(tx-x,0,x-tx-1),Math.max(ty-z,0,z-ty-1)));
      }
      const t=Math.min(1,distance/1.1),blend=t*t*(3-2*t)*(type===TILE_MOUNTAIN?.32:.42);
      highRockBlends.set(key,blend);return blend;
    };
    const terrainSurfaceGeometries=[],naturalGroundGeometries=[];
    for (const [matKey, bucket] of Object.entries(tileMeshBuckets)) {
      yield;
      if (bucket.pos.length === 0) continue;
      const geom = new THREE.BufferGeometry();
      geom.setAttribute("position", new THREE.Float32BufferAttribute(bucket.pos, 3));
      geom.setAttribute("uv", new THREE.Float32BufferAttribute(bucket.uvs, 2));
      geom.setAttribute("color", new THREE.Float32BufferAttribute(bucket.colors, 3));
      const highType=matKey.startsWith('terrainMountain')||matKey===String(TILE_MOUNTAIN)?TILE_MOUNTAIN:matKey.startsWith('terrainPeak')||matKey===String(TILE_PEAK)?TILE_PEAK:null;
      if(highType!==null){
        const blends=[];for(let i=0;i<bucket.pos.length;i+=3)blends.push(highRockBlendAt(bucket.pos[i],bucket.pos[i+2],highType));
        geom.setAttribute('rockBlend',new THREE.Float32BufferAttribute(blends,1));
      }
      geom.computeVertexNormals();
      geom.userData.shoreApron=matKey==='shoreSand';
      geom.userData.sandSurface=matKey===String(TILE_SAND)||matKey==='sandClean'||matKey==='shoreSand';
      terrainSurfaceGeometries.push(geom);
      if(terrainTransitionMaterialKeys.has(matKey))naturalGroundGeometries.push(geom);

      const groundKey=zoomDetail.band>0&&(matKey===String(TILE_FLOOR)||matKey===String(TILE_HILL))?`grassSoil${matKey}_${zoomDetail.band}`:matKey;
      const mat = this.materials[groundKey] || this.materials[TILE_FLOOR];
      const mesh = new THREE.Mesh(geom, mat);
      mesh.userData.terrainMaterialKey = groundKey;
      mesh.receiveShadow = true;
      mesh.castShadow = false;

      if (matKey === String(TILE_WATER)) {
        geom.setAttribute("aWaterShoreMix", new THREE.Float32BufferAttribute(bucket.waterShoreMix, 1));
        mesh.renderOrder = 1;
        mesh.userData.waterCells=bucket.waterCells;mesh.userData.waterLights=bucket.waterLights;mesh.userData.waterShoreMix=bucket.waterShoreMix;chunk.water.add(mesh);
      } else {
        chunk.terrain.add(mesh);
        if(zoomDetail.band===2&&(matKey===String(TILE_SAND)||matKey==='sandClean')){
          const shells=createBeachShellMesh(THREE,geom,this.materials.beachShells,this._grassExclusionCells);
          if(shells)chunk.terrain.add(shells);
        }
        if (zoomDetail.grassAxis&&(matKey === String(TILE_FLOOR) || matKey === String(TILE_HILL))) {
          const materialKey=matKey===String(TILE_HILL)?'volumetricHillGrass':'volumetricGrass';
          if(this.terrainOptimizationsEnabled===false||this._terrainSynchronousBuild){
            const grass=createVolumetricGrassMesh(THREE,geom,this.materials[materialKey],{excludedCells:this._grassExclusionCells,excludedCircles:this._grazedCircles,materialKey,bladesPerAxis:zoomDetail.grassAxis,segments:zoomDetail.band===2?3:1});
            tintGrass(grass);chunk.terrain.add(grass);
            if(zoomDetail.smallDetails){const details=createGrassDetailsMesh(THREE,grass,this.materials.grassDetails);if(details)chunk.terrain.add(details);this._addTallMeadowDetails?.(grass,chunk,zoomDetail);}
          }else{
          const emptyRoots={roots:new Float32Array(),shapes:new Float32Array(),shades:new Float32Array()};
          const jobs=this.grassRootJobs??=new GrassRootJobs();
          let grass;
          const grassDetailsMaterial=this.materials.grassDetails,tallMeadowMaterial=this.materials.tallGrassDetails,grassMaterial=this.materials[materialKey];
          const detailOptions=zoomDetail.smallDetails?(zoomDetail.detailDensityBoost?{densityBoost:zoomDetail.detailDensityBoost}:true):false;
          const install=function*(data){
            if(chunk.disposed)return;
            // A new instanced geometry also refreshes Three's cached instance
            // capacity after the initially empty mesh has reached the GPU.
            const readyMesh=createVolumetricGrassMesh(THREE,geom,grassMaterial,{materialKey,rootData:data,segments:zoomDetail.band===2?3:1});
            grass.geometry.dispose();grass.geometry=readyMesh.geometry;
            yield;
            if(!data.tints)for(let from=0;from<data.roots.length/3;from+=2048){
              tintGrass(grass,from,from+2048);yield;
            }
            if(zoomDetail.smallDetails){
              const prepared=data.details??(yield* grassDetailInstanceSteps(data.roots,data.shades,typeof detailOptions==='object'?detailOptions:undefined));
              const details=createGrassDetailsMesh(THREE,grass,grassDetailsMaterial,prepared);if(details)chunk.terrain.add(details);
              if(tallMeadowMaterial&&data.roots?.length){const tallPrepared=tallMeadowDetailInstances(data.roots,data.shades,{densityBoost:zoomDetail.detailDensityBoost||1});const tall=createTallMeadowDetailsMesh(THREE,grass,tallMeadowMaterial,tallPrepared);if(tall)chunk.terrain.add(tall);}
            }
            chunk.pendingRoots--;
          };
          const rootKey=`${minTx},${maxTx},${minTy},${maxTy}:${materialKey}:${signature}`;
          const rootChunkKey=`${Math.floor(minTx/this.terrainChunkSize)},${Math.floor(minTy/this.terrainChunkSize)}`;
          const tint=tintGrass({material:grassMaterial,geometry:{getAttribute:key=>key==='grassRoot'?{count:0}:{}},userData:{}});
          const ready=jobs.request(world,rootKey,geom,this._grassExclusionCells,zoomDetail.grassAxis,()=>!chunk.disposed,install,()=>this.visibleTerrainChunkKeys.has(rootChunkKey)?1:0,{details:detailOptions,tint,excludedCircles:this._grazedCircles});
          if(!ready)chunk.pendingRoots=(chunk.pendingRoots||0)+1;
          grass=createVolumetricGrassMesh(THREE,geom,this.materials[materialKey],{excludedCells:this._grassExclusionCells,excludedCircles:this._grazedCircles,materialKey,bladesPerAxis:zoomDetail.grassAxis,rootData:ready??emptyRoots,segments:zoomDetail.band===2?3:1});
          if(!ready?.tints)tintGrass(grass);chunk.terrain.add(grass);
          if(ready&&zoomDetail.smallDetails){const details=createGrassDetailsMesh(THREE,grass,this.materials.grassDetails,ready.details);if(details)chunk.terrain.add(details);this._addTallMeadowDetails(grass,chunk,zoomDetail);}
          }
        }
      }
    }
    if(roadRailingBucket.pos.length){
      const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(roadRailingBucket.pos,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(roadRailingBucket.colors,3));geometry.computeVertexNormals();
      const railing=new THREE.Mesh(geometry,this.materials.roadRailing);railing.userData.terrainMaterialKey='roadRailing';railing.castShadow=false;railing.receiveShadow=true;railing.frustumCulled=false;chunk.terrain.add(railing);
    }
    // The apron receives analytic world-space sand normals immediately below.
    // Do not hash and average its dense triangles only to overwrite them.
    yield* smoothTerrainTopNormalSteps(THREE,terrainSurfaceGeometries.filter(geometry=>!geometry.userData.shoreApron));
    const sandNormalAt=sandNormalField(world);
    for(const geometry of terrainSurfaceGeometries)if(geometry.userData.sandSurface)yield* sandSurfaceNormalSteps(geometry,sandNormalAt);
    const groundNormalField=new Map();
    for(const geometry of naturalGroundGeometries){
      const positions=geometry.getAttribute('position'),normals=geometry.getAttribute('normal');
      for(let i=0;i<positions.count;i++){
        const x=positions.getX(i),z=positions.getZ(i);
        if(normals.getY(i)<.35||Math.abs(x-Math.round(x))>1e-5||Math.abs(z-Math.round(z))>1e-5)continue;
        groundNormalField.set(`${Math.round(x)},${Math.round(z)}`,[normals.getX(i),normals.getY(i),normals.getZ(i)]);
      }
    }
    const groundNormalAt=(x,z)=>{
      const key=`${x},${z}`;let normal=groundNormalField.get(key);
      if(!normal){const dx=(terrainCornerHeight(world,x+1,z)-terrainCornerHeight(world,x-1,z))*.5,dz=(terrainCornerHeight(world,x,z+1)-terrainCornerHeight(world,x,z-1))*.5,length=Math.hypot(dx,1,dz);normal=[-dx/length,1/length,-dz/length];groundNormalField.set(key,normal);}
      return normal;
    };
    for(const bucket of terrainBlendBuckets.values()){
      if(!bucket.pos.length)continue;
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(bucket.pos,3));
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute(bucket.uvs,2));
      geometry.setAttribute('color',new THREE.Float32BufferAttribute(bucket.colors,3));
      geometry.setAttribute('blendRatio',new THREE.Float32BufferAttribute(bucket.blendRatio,1));
      const normalValues=[];
      for(let i=0;i<bucket.pos.length/3;i++){
        const x=bucket.surfaceTiles[i*2],z=bucket.surfaceTiles[i*2+1],u=bucket.pos[i*3]-x,v=bucket.pos[i*3+2]-z;
        const corners=[groundNormalAt(x,z),groundNormalAt(x+1,z),groundNormalAt(x+1,z+1),groundNormalAt(x,z+1)];
        const normal=[0,1,2].map(component=>sampleTerrainQuad(corners.map(value=>value[component]),u,v)),length=Math.hypot(...normal)||1;
        normalValues.push(normal[0]/length,normal[1]/length,normal[2]/length);
      }
      geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normalValues,3));
      const blendKey=zoomDetail.band>0&&(String(bucket.materialKey)===String(TILE_FLOOR)||String(bucket.materialKey)===String(TILE_HILL))?`grassSoil${bucket.materialKey}_${zoomDetail.band}`:bucket.materialKey;
      const mesh=new THREE.Mesh(geometry,this.terrainTransitionMaterial(this.materials[blendKey],bucket.side));
      mesh.userData.terrainMaterialKey=`terrainBlend:${blendKey}:${bucket.side}`;
      mesh.receiveShadow=true;mesh.castShadow=false;
      chunk.terrain.add(mesh);
    }

    if (waterFoamBucket.pos.length) {
      const foamGeometry = new THREE.BufferGeometry();
      foamGeometry.setAttribute("position", new THREE.Float32BufferAttribute(waterFoamBucket.pos, 3));
      foamGeometry.setAttribute("uv", new THREE.Float32BufferAttribute(waterFoamBucket.uvs, 2));
      foamGeometry.setAttribute("foamInward", new THREE.Float32BufferAttribute(waterFoamBucket.inward, 2));
      foamGeometry.setAttribute("foamBeachSlope", new THREE.Float32BufferAttribute(waterFoamBucket.beachSlope, 1));
      foamGeometry.setAttribute("color", new THREE.Float32BufferAttribute(waterFoamBucket.colors, 3));
      foamGeometry.computeVertexNormals();
      const foamMesh = new THREE.Mesh(foamGeometry, this.materials.waterFoam);
      foamMesh.renderOrder = 2;
      foamMesh.visible = true;
      foamMesh.userData.terrainMaterialKey = "waterFoam";
      foamMesh.receiveShadow = false;
      foamMesh.castShadow = false;
      chunk.water.add(foamMesh);
    }

    if (gridLinePositions.length > 0) {
      const gridGeom = new THREE.BufferGeometry();
      gridGeom.setAttribute("position", new THREE.Float32BufferAttribute(gridLinePositions, 3));
      const lineSegments = new THREE.LineSegments(gridGeom, this.rctGridMaterial);
      chunk.grid.add(lineSegments);
    }
    // Publish once, with the complete lawn. Never swap a finished-looking
    // terrain mesh in first and add blades several frames later.
    while(chunk.pendingRoots>0)yield {waitingForRoots:true};
    if (this.terrainOptimizationsEnabled !== false) {
      for (const mesh of chunk.terrain.children) {
        const key = mesh.userData.terrainMaterialKey;
        if (key !== 'volumetricGrass' && key !== 'volumetricHillGrass') continue;
        if (batchGrassBlades(THREE, mesh)) yield;
      }
    }
    return chunk;
  }

  syncWaterPollution(world){
    const revision=world.waterPollutionRevision||0;if(this.lastWaterPollutionRevision===revision)return;
    const width=world.width;
    for(const chunk of this.terrainChunks.values())for(const mesh of chunk.water.children){
      const cells=mesh.userData.waterCells,colors=mesh.geometry?.attributes?.color,mixes=mesh.userData.waterShoreMix,lights=mesh.userData.waterLights;
      if(!cells||!colors)continue;
      for(let i=0;i<cells.length;i++){
        const cell=cells[i],cx=cell%width,cy=(cell-cx)/width;
        const tint=waterTint(waterPollutionAt(world,cx,cy)),light=lights[i];
        const mix=mixes?.[i]||0,invMix=1-mix;
        const r=((0.58+tint[0]*0.42)*invMix+0.76*mix)*light;
        const g=((0.58+tint[1]*0.42)*invMix+0.98*mix)*light;
        const b=((0.58+tint[2]*0.42)*invMix+0.86*mix)*light;
        colors.setXYZ(i,r,g,b);
      }
      colors.needsUpdate=true;
    }
    this.lastWaterPollutionRevision=revision;
  }

  // ---------------------------------------------------------------------------
  // 3D Claimed Clan Territory Overlay Builder
  // ---------------------------------------------------------------------------

  rebuildTerritoryOverlayIfNeeded(world, clanGroups, visualizedGroupId) {
    if (visualizedGroupId === this.lastVisualizedGroupId) {
      return;
    }
    this.lastVisualizedGroupId = visualizedGroupId;

    while (this.territoryGroup.children.length > 0) {
      const m = this.territoryGroup.children[0];
      this.territoryGroup.remove(m);
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        if (Array.isArray(m.material)) m.material.forEach(mat => mat.dispose());
        else m.material.dispose();
      }
    }

    if (!visualizedGroupId || !clanGroups.has(visualizedGroupId) || !world?.map) {
      return;
    }

    const g = clanGroups.get(visualizedGroupId);
    if (!g || !g.claimedZones) return;

    const map = world.map;
    const zoneSz = 8;
    const lineElevOffset = 0.04;
    const fillElevOffset = 0.02;

    const positions = [];
    const colors = [];
    const linePositions = [];

    const groupCol = new THREE.Color(g.color !== undefined ? g.color : 0xffd700);

    for (const zk of g.claimedZones) {
      const p = zk.includes("_") ? zk.split("_") : zk.split(",");
      const zx = parseInt(p[0], 10);
      const zy = parseInt(p[1], 10);
      if (isNaN(zx) || isNaN(zy)) continue;

      const minX = zx * zoneSz;
      const maxX = minX + zoneSz;
      const minY = zy * zoneSz;
      const maxY = minY + zoneSz;

      // Fill quads on each tile
      for (let ty = minY; ty < maxY; ty++) {
        for (let tx = minX; tx < maxX; tx++) {
          if (tx < 0 || tx >= this.mapWidth || ty < 0 || ty >= this.mapHeight) continue;
          const h00 = this.getCornerHeight(map, tx, ty) + fillElevOffset;
          const h10 = this.getCornerHeight(map, tx + 1, ty) + fillElevOffset;
          const h11 = this.getCornerHeight(map, tx + 1, ty + 1) + fillElevOffset;
          const h01 = this.getCornerHeight(map, tx, ty + 1) + fillElevOffset;

          positions.push(
            tx, h00, ty,
            tx, h01, ty + 1,
            tx + 1, h11, ty + 1,

            tx, h00, ty,
            tx + 1, h11, ty + 1,
            tx + 1, h10, ty
          );

          for (let k = 0; k < 6; k++) {
            colors.push(groupCol.r, groupCol.g, groupCol.b);
          }
        }
      }

      // Outer Perimeter Grid Lines of the Zone
      for (let tx = minX; tx < maxX; tx++) {
        const hA = this.getCornerHeight(map, tx, minY) + lineElevOffset;
        const hB = this.getCornerHeight(map, tx + 1, minY) + lineElevOffset;
        linePositions.push(tx, hA, minY, tx + 1, hB, minY);

        const hC = this.getCornerHeight(map, tx, maxY) + lineElevOffset;
        const hD = this.getCornerHeight(map, tx + 1, maxY) + lineElevOffset;
        linePositions.push(tx, hC, maxY, tx + 1, hD, maxY);
      }

      for (let ty = minY; ty < maxY; ty++) {
        const hA = this.getCornerHeight(map, minX, ty) + lineElevOffset;
        const hB = this.getCornerHeight(map, minX, ty + 1) + lineElevOffset;
        linePositions.push(minX, hA, ty, minX, hB, ty + 1);

        const hC = this.getCornerHeight(map, maxX, ty) + lineElevOffset;
        const hD = this.getCornerHeight(map, maxX, ty + 1) + lineElevOffset;
        linePositions.push(maxX, hC, ty, maxX, hD, ty + 1);
      }

      // 4 Corner Glowing Boundary Beacons / Obelisks
      const cornerCoords = [
        [minX, minY],
        [maxX, minY],
        [minX, maxY],
        [maxX, maxY]
      ];
      for (const [cx, cy] of cornerCoords) {
        const cH = this.getCornerHeight(map, cx, cy);
        const beaconGeo = new THREE.CylinderGeometry(0.12, 0.18, 1.8, 6);
        beaconGeo.translate(0, 0.9, 0);
        const beaconMat = new THREE.MeshLambertMaterial({
          color: 0xffd700,
          emissive: 0xffa800,
          emissiveIntensity: 0.9
        });
        const beaconMesh = new THREE.Mesh(beaconGeo, beaconMat);
        beaconMesh.position.set(cx, cH, cy);
        this.territoryGroup.add(beaconMesh);
      }
    }

    if (positions.length > 0) {
      const fillGeo = new THREE.BufferGeometry();
      fillGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      fillGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      fillGeo.computeVertexNormals();

      const fillMat = new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1.5,
        polygonOffsetUnits: -1.5,
        side: THREE.DoubleSide
      });
      const fillMesh = new THREE.Mesh(fillGeo, fillMat);
      fillMesh.renderOrder = 2;
      this.territoryGroup.add(fillMesh);
    }

    if (linePositions.length > 0) {
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(linePositions, 3));
      const lineMat = new THREE.LineBasicMaterial({
        color: 0xffd700,
        linewidth: 3,
        transparent: true,
        opacity: 0.95
      });
      const lineSegments = new THREE.LineSegments(lineGeo, lineMat);
      lineSegments.renderOrder = 3;
      this.territoryGroup.add(lineSegments);
    }
  }

  render(world, entities, time, dt, simSpeed = 1.0, visionCreature = null, visualizedGroupId = null) {
    if (!this.width || !this.height || !world) return;
    const profileStart = this.profileFrame ? performance.now() : 0;
    const profileCitizenDetails = this.profileFrame && this.profileCitizenDetails === true;
    // All render calls below belong to this logical frame, including atlas,
    // portrait, shadow, post-processing and presentation passes.
    this.renderer.info.autoReset=false;
    this.renderer.info.reset();
    this.mapWidth=world.width;this.mapHeight=world.height;
    this.currentWorld = world;
    this.currentMap = world.map;
    this.currentWorldRevision = world.revision;
    syncGrassPalette(THREE,this.grassPaletteUniforms,world);

    const isPersp = this.isPerspectiveActive();
    if (this._lastPerspState !== isPersp) {
      this._lastPerspState = isPersp;
      this.syncActiveMaterials(isPersp);
    }

    const effectiveSpeed = (this.isPaused || simSpeed <= 0) ? 0.0 : simSpeed;
    this.weatherSpeed=effectiveSpeed;
    // Keep water animation on the same fixed simulation frames as foliage sway.
    // The fallback preserves standalone renderer use when no simulation tick is supplied.
    if (Number.isFinite(this.simTick)) this.waterTime = this.simTick / 60;
    else if (effectiveSpeed > 0) this.waterTime += dt * effectiveSpeed;
    for (const dict of [this.materials, this.materialsIso, this.materialsPerspective]) {
      const uniform = dict?.[TILE_WATER]?.userData?.caribbeanWaterTime;
      if (uniform) uniform.value = this.waterTime;
    }
    const foamMat = this.materials.waterFoam;
    const daylight = flagNightFactor(world);
    const daylightChanged = this._lastWaterDaylight !== daylight;
    const foamOpacity = 1;
    if (foamMat && daylightChanged) {
      foamMat.color.setScalar(Math.max(.45,daylight));
      foamMat.opacity = foamOpacity;
    }
    const foamVisible = foamOpacity > 0;
    if (this._waterFoamVisible !== foamVisible) {
      for (const chunk of this.terrainChunks?.values() || []) {
        for (const mesh of chunk.water.children) {
          if (mesh.userData.terrainMaterialKey === "waterFoam") mesh.visible = foamVisible;
        }
      }
      this._waterFoamVisible = foamVisible;
    }
    this._lastWaterDaylight = daylight;
    for (const dict of [this.materials, this.materialsIso, this.materialsPerspective]) {
      const mat = dict?.[TILE_WATER];
      if (!mat) continue;
      // Let scene lighting and shadows control the water brightness naturally.
      mat.color.setScalar(1);
    }
    const waterMat = this.materials[TILE_WATER];
    if (waterMat) {
      if (waterMat.map) {
        waterMat.map.offset.x = (this.waterTime * 0.035) % 1;
        waterMat.map.offset.y = (this.waterTime * 0.022) % 1;
      }
      if(waterMat.normalMap)waterMat.normalMap.offset.set((this.waterTime*-.062)%1,(this.waterTime*.047)%1);
    }
    this.waterGroup.position.y = Math.sin(this.waterTime * 2.8) * 0.005;
    if (effectiveSpeed > 0) {
      this.flameTime += dt * effectiveSpeed;

      // Update GPU Wind Vertex Sway on all tree species, cacti, bushes, roses and grass
      const currentTickVal = this.simTick || 0;
      this.foliageAnimationTick = currentTickVal;
      if (this.grassWindTickUniform) this.grassWindTickUniform.value = currentTickVal;
      for (const dict of [this.materials, this.materialsIso, this.materialsPerspective]) {
        if (!dict) continue;
        for (const k of STATIC_FOLIAGE_KEYS) {
          if (dict[k]?.userData?.foliageShader?.uniforms?.uSimTick) {
            dict[k].userData.foliageShader.uniforms.uSimTick.value = currentTickVal;
          }
        }
      }
    }

    // Animated realistic flame shaders for campfires and torches (freeze completely when paused)
    for (const dict of [this.materials, this.materialsIso, this.materialsPerspective]) {
      if (dict && dict.campfireFlames?.uniforms?.uTime) {
        dict.campfireFlames.uniforms.uTime.value = this.flameTime;
      }
      if (dict && dict.torchFlames?.uniforms?.uTime) {
        dict.torchFlames.uniforms.uTime.value = this.flameTime;
      }
    }

    this.updateCamera(entities, dt);
    const nightGlow = this.updateDayNightLighting(world);

    const bounds = this.terrainViewportBounds();
    const minTx = this.renderFullWorld ? 0 : bounds.minTx;
    const maxTx = this.renderFullWorld ? this.mapWidth - 1 : bounds.maxTx;
    const minTy = this.renderFullWorld ? 0 : bounds.minTy;
    const maxTy = this.renderFullWorld ? this.mapHeight - 1 : bounds.maxTy;

    // The orthographic camera spans this many world units vertically. Use the
    // internal framebuffer so a change in resolution also changes the mesh budget.
    this.terrainPixelsPerTile = this.renderTarget.height / (this.camera.top - this.camera.bottom);
    const optimized=this.terrainOptimizationsEnabled!==false;
    if (this.foliageDistanceBandUniforms) {
      const pxPerTile = Number.isFinite(this.terrainPixelsPerTile) ? this.terrainPixelsPerTile : 32;
      this.foliageDistanceBandUniforms.pixelsPerTile.value = optimized ? pxPerTile : 32;
      this.foliageDistanceBandUniforms.zoom.value = optimized ? (this.zoom || 1) : 1.5;
      this.foliageDistanceBandUniforms.perspective.value = this.isPerspectiveActive() ? 1 : 0;
    }
    if(this._terrainCacheWorld!==world||this._terrainCacheEnabled!==optimized){
      setWaterGeometryCacheEnabled(world,optimized);
      this._terrainCacheWorld=world;this._terrainCacheEnabled=optimized;
    }
    advanceTerrainFades(this);
    const terrainPreparationStart=performance.now();
    if(this.grassRootJobs?.running?.result)this.grassRootJobs.advance(2);
    this.rebuildTerrainIfNeeded(world, minTx, maxTx, minTy, maxTy, visionCreature,terrainPreparationStart);
    // Share the existing 4 ms terrain + 3 ms roots allowance (tighter on mobile).
    const terrainBudget = this.mobilePerformanceMode ? 2.5 : 7;
    this.grassRootJobs?.advance(Math.max(.5,terrainBudget-(performance.now()-terrainPreparationStart)));
    scheduleTerrainIdleWork(this,world);
    this.syncWaterPollution(world);
    const profileTerrain = this.profileFrame ? performance.now() : 0;

    // Current Vision Zone
    const zoneSz = 8;
    let curVisionZx = -9999;
    let curVisionZy = -9999;
    let knownZones = null;

    if (visionCreature && !visionCreature.destroyed) {
      this._knownZones.clear();
      knownZones = this._knownZones;
      curVisionZx = Math.floor(visionCreature.x / zoneSz);
      curVisionZy = Math.floor(visionCreature.y / zoneSz);
      knownZones.add(`${curVisionZx}_${curVisionZy}`);

      if (visionCreature.properties.brain?.geoMemory) {
        for (const k of Object.keys(visionCreature.properties.brain.geoMemory)) {
          knownZones.add(k);
        }
      }
      if (visionCreature.properties.group?.claimedZones) {
        for (const zk of visionCreature.properties.group.claimedZones) {
          const p = zk.includes("_") ? zk.split("_") : zk.split(",");
          knownZones.add(`${p[0]}_${p[1]}`);
        }
      }
    }

    this.cityAnimationTime=(this.cityAnimationTime||0)+dt*effectiveSpeed;
    syncCityBuildings(this, THREE, entities, world, dt);
    syncCityEventEffects(this,THREE,this.cityDevelopment?.city,world,effectiveSpeed>0?dt:0);
    syncCityWeatherRenderer(this,THREE,this.cityDevelopment?.city,world,effectiveSpeed>0?dt:0);
    syncCardboardGrass(this,THREE,this.cityDevelopment?.city);
    const profileCity = this.profileFrame ? performance.now() : 0;

    // Render 3D Volumetric Instanced Entities
    const map = world.map;
    const visibleEntities = getEntitiesInViewport(this.renderedMinTx, this.renderedMaxTx, this.renderedMinTy, this.renderedMaxTy, this.mobilePerformanceMode ? 2 : 8, this._visibleEntitiesArray);
    this._activeIds.clear();
    this._activeUiIds.clear();
    const activeIds = this._activeIds;
    const activeUiIds = this._activeUiIds;
    this.cityCitizenBatches.begin();
    const cargoCity=this.cityDevelopment?.city;
    if(this._wasteCargoCity!==cargoCity||this._wasteCargoMinute!==cargoCity?.minute){
      this._wasteCargoCity=cargoCity;
      this._wasteCargoMinute=cargoCity?.minute;
      this.cityCitizenModels.wasteLoads=indexWasteLoads(cargoCity,this.cityCitizenModels.wasteLoads);
    }
    this.cityCitizenModels.begin(dt,effectiveSpeed,this.simTick);
    this.cityAnimalModels.begin(dt,effectiveSpeed);
    this.selectionOutline.begin();
    const perspectiveActive=this.isPerspectiveActive(),firstPersonActive=this.isFirstPersonActive(),thirdPersonActive=this.isThirdPersonActive();
    const activeElection=this.cityDevelopment?.city?.politics?.active;
    const activeElectionId=activeElection?.id,activeElectionStatus=activeElection?.status;
    const citizenModelOptions={hidden:false,dimmed:false,perspective:perspectiveActive,smoothMovement:thirdPersonActive,vehicleAngle:null,visualOffset:null,activeCampaignElectionId:activeElectionId,activeCampaignStatus:activeElectionStatus,mobileMode:this.mobilePerformanceMode};
    const movingCitizenGroups=this._movingCitizenGroups??=new Map(),movementGroupPool=this._movementGroupPool??=[],movementItemPool=this._movementItemPool??=[];
    const citizenRenderOffsets=this._citizenRenderOffsets??=new Map(),citizenRenderOffsetPool=this._citizenRenderOffsetPool??=[];
    for(const offset of citizenRenderOffsets.values())citizenRenderOffsetPool.push(offset);
    citizenRenderOffsets.clear();
    for(const group of movingCitizenGroups.values()){for(const item of group)movementItemPool.push(item);group.length=0;movementGroupPool.push(group);}
    movingCitizenGroups.clear();
    for(const entity of visibleEntities){const citizen=entity?.properties?.citizen,path=citizen?.path;if(!citizen||entity.destroyed||citizen.ridingVehicleId||(!path?.length&&!citizen._renderPathActive))continue;const motion=this.cityCitizenModels.motion.get(entity);let dx=path?.length?path[0].x-entity.x:entity.x-(motion?.x??entity.x),dy=path?.length?path[0].y-entity.y:entity.y-(motion?.y??entity.y),lengthSquared=dx*dx+dy*dy;if(lengthSquared<1e-10&&motion){dx=entity.x-motion.x;dy=entity.y-motion.y;lengthSquared=dx*dx+dy*dy;}if(lengthSquared<1e-10)continue;const length=Math.sqrt(lengthSquared),direction=crowdDirection(dx,dy),tileX=Math.floor(entity.x),tileY=Math.floor(entity.y),key=crowdGroupKey(tileX,tileY,direction);let group=movingCitizenGroups.get(key);if(!group){group=movementGroupPool.pop()||[];movingCitizenGroups.set(key,group);}const item=movementItemPool.pop()||{};item.entity=entity;item.dx=dx/length;item.dy=dy/length;group.push(item);}
    for(const group of movingCitizenGroups.values()){if(group.length>1)group.sort(compareCrowdCitizenIds);const columns=Math.ceil(Math.sqrt(group.length)),rows=Math.ceil(group.length/columns),pitch=Math.min(.12,.28/Math.max(.5,Math.hypot((columns-1)/2,(rows-1)/2)));for(let index=0;index<group.length;index++){const item=group[index],{entity,dx,dy}=item,lateral=index%columns-(columns-1)/2,longitudinal=Math.floor(index/columns)-(rows-1)/2,sideX=dy,sideY=-dx,x=(sideX*lateral+dx*longitudinal)*pitch,y=(sideY*lateral+dy*longitudinal)*pitch,offset=citizenRenderOffsetPool.pop()||{};offset.x=x;offset.y=y;citizenRenderOffsets.set(entity.id,offset);}}
    let selectedPos = null;

    const curCamTileX = Math.floor(this.camX);
    const curCamTileY = Math.floor(this.camY);
    const distInstCamX = Math.abs(curCamTileX - (this.lastInstCamTileX ?? -9999));
    const distInstCamY = Math.abs(curCamTileY - (this.lastInstCamTileY ?? -9999));
    const zoomDelta = Math.abs(this.zoom - (this.lastInstZoom ?? -1));
    const worldRevChanged = (world.revision ?? 0) !== (this._lastInstWorldRev ?? -1);
    const structureRevChanged = (this.cityDevelopment?.city?.structureRevision ?? 0) !== (this._lastInstStructureRev ?? -1);
    const staticHour = world?.clock ? (world.clock.hour + (world.clock.minute || 0) / 60) : 12;
    const staticIsNight = staticHour >= 17.5 || staticHour < 5.8;
    const compactTrees = this.mobilePerformanceMode || (optimized && !isPersp && this.terrainPixelsPerTile < 16);
    const staticContextChanged = compactTrees !== this._lastCompactTrees || this._lastInstIsNight !== staticIsNight || this._lastInstIsPersp !== isPersp;
    const shouldUpdateStaticInstances = distInstCamX >= 2 || distInstCamY >= 2 || zoomDelta > 0.04 || worldRevChanged || structureRevChanged || staticContextChanged || this._forceInstUpdate;
    let staticSeenCount = 0;

    let oakCount = 0;
    let tropicalTreeBloomCount=0;
    if(shouldUpdateStaticInstances){this.botanicalTrees?.begin();this.wildCrops?.begin();}
    let palmCount = 0,palmFrondCount=0,fanPalmCount=0,travellerPalmCount=0;
    let tropicalFruitCount = 0;
    let bananaCount=0,bananaFruitCount=0,papayaCount=0,papayaFruitCount=0,broadLeafCount=0,tropicalFoliageCount=0,tropicalFlowerCount=0,waterLilyCount=0;
    let pineCount = 0;
    let cherryCount = 0;
    let birchCount = 0;
    let mapleCount = 0;
    let berryBushCount = 0;
    let roseBushCount = 0;
    let cactusCount = 0;
    let woodLogCount = 0;
    let stoneItemCount = 0;
    let wallCount = 0;
    let woodWallCount = 0;
    let mixedWallCount = 0;
    let boneWallCount = 0;
    let wallStage1Count = 0;
    let gateClosedCount = 0;
    let gateOpenCount = 0;
    let gateStage1Count = 0;
    const warehouseCounts = this._warehouseCounts;
    warehouseCounts[0] = 0; warehouseCounts[1] = 0;
    const slaughterhouseCounts = this._slaughterhouseCounts;
    slaughterhouseCounts[0] = 0; slaughterhouseCounts[1] = 0;
    const kitchenCounts = this._kitchenCounts;
    kitchenCounts[0] = 0; kitchenCounts[1] = 0;
    const houseVariantCounts = this._houseVariantCounts;
    houseVariantCounts.fill(0);
    const leaderVariantCounts = this._leaderVariantCounts;
    leaderVariantCounts.fill(0);
    let warehouseCount = 0;
    let waterWellCount = 0;
    let houseCount = 0;
    let woodHouseCount = 0;
    let stoneHouseCount = 0;
    let boneHouseCount = 0;
    let pegsCount = 0;
    let stage1Count = 0;
    let stage2Count = 0;
    let stage3Count = 0;
    let torchCount = 0;
    let torchUnlitCount = 0;
    let torchFlameCount = 0;
    let woodCampfireCount = 0;
    let campfireFlameCount = 0;
    let roadCount = 0;
    let roadSnapCount = 0;
    let waterPlatformCount = 0;

    const mMatrix = this._mMatrix;
    const scaleMatrix = this._scaleMatrix;
    const hoverTime = (time || 0) * 3.5;
    const floatBob = Math.sin(hoverTime) * 0.04;

    this._occupiedHouseTiles.clear();
    this._clanGroups.clear();
    const occupiedHouseTiles = this._occupiedHouseTiles;
    const clanGroups = this._clanGroups;
    const entityRenderClasses=this._entityRenderClasses??=new WeakMap();
    const entityCullMargin=perspectiveActive?4:0;

    if (world?.groups && Array.isArray(world.groups)) {
      for (let i = 0; i < world.groups.length; i++) {
        const g = world.groups[i];
        if (g && g.id) clanGroups.set(g.id, g);
      }
    }

    let profileCitizenClass = 0, profileCitizenSurface = 0, profileCitizenBody = 0;
    for (let i = 0; i < visibleEntities.length; i++) {
      const e = visibleEntities[i];
      if (!e || e.destroyed || !e.properties?.render || e.properties.cityBuilding||e.properties.cityVehicle||e.properties.cityNest||e.properties.campaignDecoration) continue;
      const cachedClass=entityRenderClasses.get(e);
      if(cachedClass?.static)staticSeenCount++;
      if(!shouldUpdateStaticInstances&&cachedClass?.static&&cachedClass.properties===e.properties&&cachedClass.render===e.properties.render){
        if(e.x<this.renderedMinTx-entityCullMargin||e.x>this.renderedMaxTx+.99+entityCullMargin||e.y<this.renderedMinTy-entityCullMargin||e.y>this.renderedMaxTy+.99+entityCullMargin)continue;
        if(knownZones&&!knownZones.has(`${Math.floor(e.x/zoneSz)}_${Math.floor(e.y/zoneSz)}`))continue;
        if(this.selectedEntityId&&e.id===this.selectedEntityId){
          const h=e.properties.house,fpW=cachedClass.isHouse?(h?.footprintW||1):1,fpH=cachedClass.isHouse?(h?.footprintH||1):1;
          const calcElev=map?(cachedClass.isHouse?this.getTileSurfaceHeight(map,Math.floor(e.x),Math.floor(e.y),fpW,fpH):this.getSurfaceElevation(map,cachedClass.isPlantOrItem?e.x+.5:e.x,cachedClass.isPlantOrItem?e.y+.5:e.y)):.1;
          selectedPos={x:e.x+(fpW-1)*.5,y:calcElev,z:e.y+(fpH-1)*.5,fpW,fpH};
        }
        continue;
      }
      const profileCitizenStart = profileCitizenDetails && e.properties.citizen ? performance.now() : 0;
      const cityCitizen=e.properties.citizen,indoorLocation=citizenRenderIndoorLocation(cityCitizen);
      const interiorPosition=citizenRenderIndoorPosition(cityCitizen);
      if(citizenHasUnresolvedIndoorPose(cityCitizen))continue;
      if(indoorLocation&&!indoorCitizenVisibleFromOutside(this,indoorLocation,interiorPosition))continue;
      const vehicleAngle=cityCitizen?.ridingVehicleId?this.cityDevelopment?.city?.vehicles?.units.get(cityCitizen.ridingVehicleId)?.angle:null;
      const pushing=cityCitizen?.ridingVehicleKind==='carrinho'&&cityCitizen.ridingVehicleId&&!cityCitizen.boatClass;
      let pusherOffset=null;
      if(pushing){
        // The simulated vehicle and driver share a position. Keep the offset
        // in the same map used for drawing and picking the citizen.
        const behind=this._wheelbarrowBehind?.get(cityCitizen.id)??WHEELBARROW_BEHIND;
        pusherOffset=citizenRenderOffsetPool.pop()||{};
        pusherOffset.x=-Math.sin(vehicleAngle||0)*behind;
        pusherOffset.y=-Math.cos(vehicleAngle||0)*behind;
        citizenRenderOffsets.set(e.id,pusherOffset);
      }
      const renderElevated=!!(cityCitizen&&!indoorLocation&&(interiorPosition?.z>0||cityCitizen.skybridgeZ>0)),renderAtInterior=!!(cityCitizen&&indoorLocation&&interiorPosition),renderX=renderElevated||renderAtInterior?(interiorPosition?.x??e.x):e.x+(pusherOffset?.x||0),renderY=renderElevated||renderAtInterior?(interiorPosition?.y??e.y):e.y+(pusherOffset?.y||0);

      if (renderX < this.renderedMinTx-entityCullMargin || renderX > this.renderedMaxTx + 0.99+entityCullMargin ||
          renderY < this.renderedMinTy-entityCullMargin || renderY > this.renderedMaxTy + 0.99+entityCullMargin) {
        continue;
      }

      if (knownZones) {
        const zk = `${Math.floor(renderX / zoneSz)}_${Math.floor(renderY / zoneSz)}`;
        if (!knownZones.has(zk)) {
          continue; // Entity is in an unknown zone -> completely hidden
        }
      }

      const interiorBuilding=indoorLocation&&this.cityDevelopment?.city?.building(indoorLocation.buildingId);
      const r = e.properties.render;
      let classification=cachedClass?.properties===e.properties&&cachedClass.render===r?cachedClass:null;
      if(!classification){
        const isRoad = !e.properties.brain && (!!e.properties.road || e.properties.name?.includes("Estrada") || e.properties.name?.includes("Rua") || e.properties.name?.includes("Encaixe"));
        const isCampfire = !e.properties.brain && !isRoad && (!!e.properties.campfire || e.properties.name?.includes("Campfire") || e.properties.name?.includes("Fogueira"));
        const isTorch = !e.properties.brain && !isRoad && !isCampfire && (!!e.properties.torch || e.properties.name?.includes("Torch") || e.properties.name?.includes("Tocha"));
        const isWarehouse = !e.properties.brain && !isRoad && (!!e.properties.warehouse || e.properties.name?.includes("Armazém") || e.properties.name?.includes("Depósito"));
        const isSlaughterhouse = !e.properties.brain && !isRoad && !isWarehouse && (!!e.properties.slaughterhouse || e.properties.name?.includes("Abatedouro"));
        const isKitchen = !e.properties.brain && !isRoad && !isWarehouse && !isSlaughterhouse && (!!e.properties.kitchen || e.properties.name?.includes("Cozinha"));
        const isWell = !e.properties.brain && !isRoad && !isWarehouse && !isSlaughterhouse && !isKitchen && (!!e.properties.well || !!e.properties.isWell || e.properties.name?.includes("Poço") || e.properties.name?.includes("Well"));
        const isArtisanHut = !e.properties.brain && !isRoad && !isWarehouse && !isSlaughterhouse && !isKitchen && !isWell && (!!e.properties.artisan_hut || e.properties.name?.includes("Artesão") || e.properties.name?.includes("Cabana do Construtor"));
        const isDoor = !e.properties.brain && !isWarehouse && !isSlaughterhouse && !isKitchen && !isWell && !isArtisanHut && !isTorch && !isCampfire && !isRoad && !!e.properties.door;
        const isPlantOrFlora = !e.properties.brain && !e.properties.mouth && !e.properties.terrestrial && !e.properties.edible && !e.properties.resourceType && !e.properties.item && !e.properties.weapon && !e.properties.armor && !e.properties.material;
        const isCactus = isPlantOrFlora && (e.properties.species === "cactus" || e.properties.name?.toLowerCase().includes("cactus") || e.properties.name?.toLowerCase().includes("cacto"));
        const isCherry = isPlantOrFlora && (e.properties.species === "cherry_blossom" || e.properties.name?.toLowerCase().includes("cerejeira") || e.properties.name?.toLowerCase().includes("sakura"));
        const isBirch = isPlantOrFlora && (e.properties.species === "birch" || e.properties.name?.toLowerCase().includes("bétula") || e.properties.name?.toLowerCase().includes("betula"));
        const isMaple = isPlantOrFlora && (e.properties.species === "maple" || e.properties.name?.toLowerCase().includes("bordo") || e.properties.name?.toLowerCase().includes("maple"));
        const isBerryBush = isPlantOrFlora && (e.properties.species === "berry" || e.properties.name?.toLowerCase().includes("amora") || (e.properties.species === "bush" && !e.properties.name?.toLowerCase().includes("florido")));
        const isTropicalFoliage = isPlantOrFlora && e.properties.cityPlant?.form === 'foliage';
      const isTropicalFlowering = isPlantOrFlora && e.properties.cityPlant?.form === 'flowering';
      const isWaterLily = isPlantOrFlora && (e.properties.species === "waterlily" || e.properties.species === "water_lily" || e.properties.name?.toLowerCase().includes("lily") || e.properties.name?.toLowerCase().includes("vitória-régia") || e.properties.name?.toLowerCase().includes("vitoria"));
      const isBroadLeafPlant = isPlantOrFlora && e.properties.cityPlant?.form === 'broad_leaf';
        const isRoseBush = isPlantOrFlora && (['rose_bush','hibiscus','bougainvillea'].includes(e.properties.species) || e.properties.name?.toLowerCase().includes("florido") || e.properties.name?.toLowerCase().includes("rose"));
        const isTree = !cityCitizen && !isCactus && !isBerryBush && !isRoseBush && !isTropicalFoliage && !isTropicalFlowering && !isBroadLeafPlant && (isCherry || isBirch || isMaple || e.properties.species === "oak" || e.properties.species === "pine" || e.properties.species === "willow" || e.properties.species === "tree" || !!e.properties.tree || (r.skin && r.skin.toLowerCase().includes("tree")));
        const isPine = isTree && (e.properties.species === "pine" || (r.skin && r.skin.toLowerCase().includes("pine")));
        const isPalm = isTree && (e.properties.species === "coconut_palm" || e.properties.species === "royal_palm" || ['palm','fan_palm'].includes(e.properties.cityPlant?.form));
        const isWoodLog = !e.properties.brain && !isDoor && !isWarehouse && !isSlaughterhouse && !isKitchen && !isArtisanHut && !isTorch && !isCampfire && !isRoad && (e.properties.resourceType === "wood" || e.properties.name?.includes("Wood Log") || e.properties.name?.includes("Madeira") || r.skin === "Item_Wood.png");
        const isStoneItem = !e.properties.brain && !isDoor && !isWarehouse && !isSlaughterhouse && !isKitchen && !isArtisanHut && !isTorch && !isCampfire && !isRoad && (e.properties.resourceType === "stone" || e.properties.name?.includes("Stone Block") || e.properties.name?.includes("Pedra"));
        const isHouse = !e.properties.brain && !isWoodLog && !isStoneItem && !isTree && !isCactus && !isBerryBush && !isRoseBush && !isTropicalFoliage && !isTropicalFlowering && !isBroadLeafPlant && !isWarehouse && !isSlaughterhouse && !isKitchen && !isWell && !isArtisanHut && !isTorch && !isCampfire && !isRoad && (!!e.properties.house || !!e.properties.leaderHouse || (e.properties.species === "structure" && (r.skin === "Overworld_House.png" || e.properties.name?.includes("Casa") || e.properties.name?.includes("Manor") || e.properties.name?.includes("Villa") || e.properties.name?.includes("Chalet") || e.properties.name?.includes("Cottage") || e.properties.name?.includes("Cabin") || e.properties.name?.includes("Hut") || e.properties.name?.includes("Lodge") || e.properties.name?.includes("Ranch") || e.properties.name?.includes("Hacienda") || e.properties.name?.includes("Hall") || e.properties.name?.includes("Grange") || e.properties.name?.includes("Hermitage") || e.properties.name?.includes("Palácio") || e.properties.name?.includes("Ossuário") || e.properties.name?.includes("Castelo"))));
        const isLeaderHouse = isHouse && (!!e.properties.leaderHouse || !!e.properties.house?.isLeaderHouse || e.properties.name?.includes("Palácio") || e.properties.name?.includes("Citadel"));
        const isWall = !e.properties.brain && !isDoor && !isHouse && !isWarehouse && !isSlaughterhouse && !isKitchen && !isWell && !isArtisanHut && !isTorch && !isCampfire && !isRoad && !isWoodLog && !isStoneItem && !isTree && !isCactus && !isBerryBush && !isRoseBush && !isTropicalFoliage && !isTropicalFlowering && !isBroadLeafPlant && (r.skin?.startsWith("Wall_") || e.properties.name?.includes("Muralha") || e.properties.name?.includes("Paliçada") || e.properties.name?.includes("Muro") || (e.properties.structure && !e.properties.edible && !e.properties.resourceType));
        const isBuilding = isHouse || isWall || isDoor || isWarehouse || isSlaughterhouse || isKitchen || isWell || isArtisanHut;
        const isPlantOrItem = isTree || isCactus || isBerryBush || isRoseBush || isTropicalFoliage || isTropicalFlowering || isBroadLeafPlant || isWoodLog || isStoneItem || isTorch || isCampfire || isRoad;
        const isItem = !e.properties.brain && !isBuilding && !isTree && !isCactus && !isBerryBush && !isRoseBush && !isTropicalFoliage && !isTropicalFlowering && !isBroadLeafPlant && !isWoodLog && !isStoneItem && !isTorch && !isCampfire && !isRoad;
        classification={properties:e.properties,render:r,isRoad,isCampfire,isTorch,isWarehouse,isSlaughterhouse,isKitchen,isWell,isArtisanHut,isDoor,isPlantOrFlora,isCactus,isCherry,isBirch,isMaple,isBerryBush,isRoseBush,isTropicalFoliage,isTropicalFlowering,isBroadLeafPlant,isWaterLily,isTree,isPine,isPalm,isWoodLog,isStoneItem,isHouse,isLeaderHouse,isWall,isBuilding,isPlantOrItem,isItem,static:(isBuilding||isPlantOrItem)&&!isDoor};
        entityRenderClasses.set(e,classification);
      }
      const {isRoad,isCampfire,isTorch,isWarehouse,isSlaughterhouse,isKitchen,isWell,isArtisanHut,isDoor,isPlantOrFlora,isCactus,isCherry,isBirch,isMaple,isBerryBush,isRoseBush,isTropicalFoliage,isTropicalFlowering,isBroadLeafPlant,isWaterLily,isTree,isPine,isPalm,isWoodLog,isStoneItem,isHouse,isLeaderHouse,isWall,isBuilding,isPlantOrItem,isItem}=classification;
      const profileAfterClass = profileCitizenStart ? performance.now() : 0;

      const isStaticEntity = isBuilding || isPlantOrItem;
      if (isStaticEntity && !isDoor && !shouldUpdateStaticInstances) {
        if (this.selectedEntityId && e.id === this.selectedEntityId) {
          const fpW = isHouse ? (e.properties?.house?.footprintW || 1) : 1;
          const fpH = isHouse ? (e.properties?.house?.footprintH || 1) : 1;
          const calcElev = map ? (isHouse ? this.getTileSurfaceHeight(map, Math.floor(e.x), Math.floor(e.y), fpW, fpH) : this.getSurfaceElevation(map, isPlantOrItem ? e.x + 0.5 : e.x, isPlantOrItem ? e.y + 0.5 : e.y)) : 0.1;
          selectedPos = { x: e.x + (fpW - 1) * 0.5, y: calcElev, z: e.y + (fpH - 1) * 0.5, fpW, fpH };
        }
        continue;
      }
      let surfaceH;
      if (isHouse) {
        const h = e.properties?.house;
        const isLeaderHouse = !!e.properties?.leaderHouse || !!h?.isLeaderHouse;
        const fpW = h?.footprintW || (isLeaderHouse ? 3 : (h?.footprint ? Number(h.footprint.split("x")[0]) : 1)) || 1;
        const fpH = h?.footprintH || (isLeaderHouse ? 3 : (h?.footprint ? Number(h.footprint.split("x")[1]) : 1)) || 1;
        surfaceH = this.getTileSurfaceHeight(map, Math.floor(e.x), Math.floor(e.y), fpW, fpH);
      } else if (isWarehouse || isSlaughterhouse || isKitchen || isArtisanHut) {
        surfaceH = this.getTileSurfaceHeight(map, Math.floor(e.x), Math.floor(e.y), 2, 2);
      } else if (isBuilding) {
        surfaceH = this.getTileSurfaceHeight(map, Math.floor(e.x), Math.floor(e.y), 1, 1);
      } else {
        if(cityCitizen&&indoorLocation&&interiorBuilding){
          const shell=this.cityMeshes?.get(interiorBuilding.officeTenantOf??interiorBuilding.entity.id);
          // Keep the citizen on the outdoor slope until they cross the doorway;
          // the raised foundation only applies to positions inside the shell.
          // Occupied rooms also include balconies outside the shell footprint.
          const graded=buildingLotHeight(world,Math.floor(interiorBuilding.entity.x),Math.floor(interiorBuilding.entity.y))!==null;
          surfaceH=citizenBuildingSurfaceHeight(interiorBuilding,indoorLocation,{x:renderX,y:renderY},this.getSurfaceElevation(map,renderX,renderY),shell?.position.y??interiorBuilding.terrain?.base,graded);
        }
        else if(pushing)surfaceH=this.getSurfaceElevation(map,renderX,renderY);
        else if(cityCitizen){
          const cache=this._entitySurfaceCache??=new WeakMap(),cached=cache.get(e);
          if(cached&&cached.x===e.x&&cached.y===e.y&&cached.revision===world.revision)surfaceH=cached.height;
          else{surfaceH=this.getSurfaceElevation(map,e.x,e.y);cache.set(e,{x:e.x,y:e.y,revision:world.revision,height:surfaceH});}
          const cityRef=this.cityDevelopment?.city,buildings=cityRef?.buildings;
          if(buildings?.length){
            const structRev=cityRef.structureRevision||0;
            let doorIndex=this._doorBuildingsCache;
            if(!doorIndex||doorIndex.rev!==structRev||doorIndex.len!==buildings.length||doorIndex.arr!==buildings){
              const cells=new Map();
              for(let bi=0;bi<buildings.length;bi++){
                const b=buildings[bi];
                if(!b.door||b.entity?.destroyed||b.constructionKind==='open-air'||b.type==='quarry')continue;
                const k=Math.floor(b.door.x*.5)+Math.floor(b.door.y*.5)*65536;
                let bucket=cells.get(k);if(!bucket){bucket=[];cells.set(k,bucket);}
                bucket.push(b);
              }
              doorIndex=this._doorBuildingsCache={rev:structRev,len:buildings.length,arr:buildings,cells};
            }
            const cx2=Math.floor(renderX*.5),cy2=Math.floor(renderY*.5),stairPt=this._stairQueryPt??={x:0,y:0};
            stairPt.x=renderX;stairPt.y=renderY;
            for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
              const bucket=doorIndex.cells.get((cx2+dx)+(cy2+dy)*65536);if(!bucket)continue;
              for(let bi=0;bi<bucket.length;bi++){
                const b=bucket[bi];
                if(Math.abs(b.door.x-renderX)>1.1||Math.abs(b.door.y-renderY)>1.1)continue;
                if(buildingLotHeight(world,Math.floor(b.entity.x),Math.floor(b.entity.y))!==null)continue;
                const shell=this.cityMeshes?.get(b.officeTenantOf??b.entity.id);
                const stairH=citizenStairSurfaceHeight(b,stairPt,surfaceH,shell?.position.y??b.terrain?.base);
                if(stairH>surfaceH)surfaceH=stairH;
              }
            }
          }
        }else surfaceH = this.getSurfaceElevation(map, isPlantOrItem ? e.x + 0.5 : e.x, isPlantOrItem ? e.y + 0.5 : e.y);
      }
      const renderSurfaceH=surfaceH+((renderAtInterior||renderElevated)?(interiorPosition?.z??cityCitizen?.skybridgeZ??0):0)+(cityCitizen?.climbing?.z||0);
      const profileAfterSurface = profileCitizenStart ? performance.now() : 0;
      if(cityCitizen&&e.id!==this.selectedEntityId&&e.id!==this.outlinedEntityId&&!this.citizenVisibleInView(renderX,renderY,renderSurfaceH+(cityCitizen.bodyHeightCm||170)/200))continue;

      // --- 3D WOOD LOGS (Volumetric Stacked Timber Logs) ---
      if (isWoodLog && woodLogCount < this.maxInstances) {
        const rotY = (((Math.imul(Math.floor(e.x * 10) ^ Math.imul(Math.floor(e.y * 10), 12345), 987654321) >>> 0) % 628) / 100.0);
        mMatrix.makeRotationY(rotY);
        mMatrix.setPosition(e.x + 0.5, surfaceH, e.y + 0.5);
        this.instWoodLogs.setMatrixAt(woodLogCount++, mMatrix);
      }
      // --- 3D STONE BLOCKS (Volumetric Chiseled Blocks) ---
      else if (isStoneItem && stoneItemCount < this.maxInstances) {
        const rotY = (((Math.imul(Math.floor(e.x * 10) ^ Math.imul(Math.floor(e.y * 10), 54321), 123456789) >>> 0) % 628) / 100.0);
        mMatrix.makeRotationY(rotY);
        mMatrix.setPosition(e.x + 0.5, surfaceH, e.y + 0.5);
        this.instStoneItems.setMatrixAt(stoneItemCount++, mMatrix);
      }
      // Species geometry is shared by planted, wild and legacy tree entities.
      // Keep the recently revised coconut, water lily and Ravenala routes intact.
      else if(e.properties.cityPlant?.form==='crop'){
        const growth=r.size||1;mMatrix.makeRotationY(e.id*2.4);scaleMatrix.makeScale(growth,growth,growth);mMatrix.multiply(scaleMatrix);mMatrix.setPosition(e.x+.5,surfaceH,e.y+.5);
        this.wildCrops.add(e.properties.cityPlant.species,mMatrix,growth);
      }
      else if((isTree||isBerryBush||isBroadLeafPlant||isTropicalFlowering||isTropicalFoliage)&&BOTANICAL_TREE_MODELS[e.properties.species==='tree'?'oak':e.properties.species]){
        const rotation=(((Math.imul(Math.floor(e.x)^Math.imul(Math.floor(e.y),9187),982451653)>>>0)%628)/100);
        const growth=r.size||1,size=growth*(isBroadLeafPlant?(e.properties.cityPlant?.visualScale||1):getTreeVisualScale(e));
        mMatrix.makeRotationY(rotation);scaleMatrix.makeScale(size,size,size);mMatrix.multiply(scaleMatrix);
        mMatrix.setPosition(e.x+.5,surfaceH,e.y+.5);
        // Stable across zoom, growth, reload and batches. A morph is still the same species.
        const variant=(Math.imul(e.x,31)^Math.imul(e.y,13))%3===0;
        this.botanicalTrees.add(e.properties.species,mMatrix,growth,compactTrees,variant);
      }
      // --- 3D CHERRY BLOSSOM TREES (Sakura) ---
      else if (isCherry && cherryCount < this.maxInstances) {
        const rotY = (((Math.imul(Math.floor(e.x) ^ Math.imul(Math.floor(e.y), 62917), 982451653) >>> 0) % 628) / 100.0);
        mMatrix.makeRotationY(rotY);
        if (e.properties.cityPlant) { const size=r.size||1; scaleMatrix.makeScale(size,size,size);mMatrix.multiply(scaleMatrix); }
        mMatrix.setPosition(e.x + 0.5, surfaceH, e.y + 0.5);
        this.instCherryTrunks.setMatrixAt(cherryCount, mMatrix);
        this.instCherryLeaves.setMatrixAt(cherryCount, mMatrix);
        cherryCount++;
      }
      // --- 3D BIRCH TREES (Bétula Dourada) ---
      else if (isBirch && birchCount < this.maxInstances) {
        const rotY = (((Math.imul(Math.floor(e.x) ^ Math.imul(Math.floor(e.y), 31849), 428931173) >>> 0) % 628) / 100.0);
        mMatrix.makeRotationY(rotY);
        if (e.properties.cityPlant) { const size=r.size||1; scaleMatrix.makeScale(size,size,size);mMatrix.multiply(scaleMatrix); }
        mMatrix.setPosition(e.x + 0.5, surfaceH, e.y + 0.5);
        this.instBirchTrunks.setMatrixAt(birchCount, mMatrix);
        this.instBirchLeaves.setMatrixAt(birchCount, mMatrix);
        birchCount++;
      }
      // --- 3D MAPLE TREES (Bordo Carmesim) ---
      else if (isMaple && mapleCount < this.maxInstances) {
        const rotY = (((Math.imul(Math.floor(e.x) ^ Math.imul(Math.floor(e.y), 82349), 619284711) >>> 0) % 628) / 100.0);
        mMatrix.makeRotationY(rotY);
        if (e.properties.cityPlant) { const size=r.size||1; scaleMatrix.makeScale(size,size,size);mMatrix.multiply(scaleMatrix); }
        mMatrix.setPosition(e.x + 0.5, surfaceH, e.y + 0.5);
        this.instMapleTrunks.setMatrixAt(mapleCount, mMatrix);
        this.instMapleLeaves.setMatrixAt(mapleCount, mMatrix);
        mapleCount++;
      }
      // --- 3D BERRY BUSHES ---
      else if (isBerryBush && berryBushCount < this.maxInstances) {
        const rotY = (((Math.imul(Math.floor(e.x) ^ Math.imul(Math.floor(e.y), 19849), 2654435761) >>> 0) % 628) / 100.0);
        mMatrix.makeRotationY(rotY);
        if (e.properties.cityPlant) { const size=r.size||1; scaleMatrix.makeScale(size,size,size);mMatrix.multiply(scaleMatrix); }
        mMatrix.setPosition(e.x + 0.5, surfaceH, e.y + 0.5);
        this.instBerryBushes.setMatrixAt(berryBushCount, mMatrix);
        this.instBerryOrnaments.setMatrixAt(berryBushCount, mMatrix);
        berryBushCount++;
      }
      // --- 3D ROSE BUSHES ---
      else if (isRoseBush && roseBushCount < this.maxInstances) {
        const rotY = (((Math.imul(Math.floor(e.x) ^ Math.imul(Math.floor(e.y), 44558), 198491317) >>> 0) % 628) / 100.0);
        mMatrix.makeRotationY(rotY);
        if (e.properties.cityPlant) { const size=r.size||1; scaleMatrix.makeScale(size,size,size);mMatrix.multiply(scaleMatrix); }
        mMatrix.setPosition(e.x + 0.5, surfaceH, e.y + 0.5);
        this.instRoseBushes.setMatrixAt(roseBushCount, mMatrix);
        this.instRoseFlowers.setMatrixAt(roseBushCount, mMatrix);
        this.instRoseFlowers.setColorAt(roseBushCount,this.tempColor1.setHex(TROPICAL_FLOWER_COLORS[e.properties.species]||0xff3366));
        roseBushCount++;
      }
      else if(e.properties.species==='papaya'&&papayaCount<this.maxInstances){
        const rotY=(((Math.imul(Math.floor(e.x)^Math.imul(Math.floor(e.y),4871),982451653)>>>0)%628)/100),size=(r.size||1)*getTreeVisualScale(e);
        mMatrix.makeRotationY(rotY);scaleMatrix.makeScale(size,size,size);mMatrix.multiply(scaleMatrix);mMatrix.setPosition(e.x+.5,surfaceH,e.y+.5);
        this.instPapayaTrunks.setMatrixAt(papayaCount,mMatrix);this.instPapayaLeaves.setMatrixAt(papayaCount,mMatrix);
        this.instPapayaTrunks.setColorAt(papayaCount,this.tempColor1.setHex(0x7c6948));this.instPapayaLeaves.setColorAt(papayaCount,this.tempColor1.setHex(0x6f9848));
        if(r.size>=.8){this.instPapayaFruits.setMatrixAt(papayaFruitCount,mMatrix);this.instPapayaFruits.setColorAt(papayaFruitCount,this.tempColor1.setHex(0xd98938));papayaFruitCount++;}
        papayaCount++;
      }
      else if(isBroadLeafPlant&&broadLeafCount<this.maxInstances){
        const isGuaimbe=e.properties.species==='guaimbe',rotY=(((Math.imul(Math.floor(e.x)^Math.imul(Math.floor(e.y),5371),982451653)>>>0)%628)/100),size=(r.size||1)*(isGuaimbe?.92:1.08)*(isGuaimbe?(e.properties.cityPlant?.visualScale||1):1);
        mMatrix.makeRotationY(rotY);scaleMatrix.makeScale(size,size,size);mMatrix.multiply(scaleMatrix);mMatrix.setPosition(e.x+.5,surfaceH-(isGuaimbe?.46*size:0),e.y+.5);
        this.instBroadLeafPlants.setMatrixAt(broadLeafCount,mMatrix);this.instBroadLeafPlants.setColorAt(broadLeafCount,this.tempColor1.setHex(e.properties.species==='monstera'?0x3f8049:0x568b4d));broadLeafCount++;
      }
      else if(isTropicalFoliage&&tropicalFoliageCount<this.maxInstances){
        const rotY=(((Math.imul(Math.floor(e.x)^Math.imul(Math.floor(e.y),2243),982451653)>>>0)%628)/100),size=(r.size||1)*(e.properties.species==='imperial_bromeliad'?1.22:1);
        mMatrix.makeRotationY(rotY);scaleMatrix.makeScale(size,size,size);mMatrix.multiply(scaleMatrix);mMatrix.setPosition(e.x+.5,surfaceH,e.y+.5);
        this.instTropicalFoliage.setMatrixAt(tropicalFoliageCount,mMatrix);this.instTropicalFoliage.setColorAt(tropicalFoliageCount,this.tempColor1.setHex(TROPICAL_FOLIAGE_COLORS[e.properties.species]||0x68894e));tropicalFoliageCount++;
      }
      // Giant Amazonian water lily: floating pad with V-notch and a layered
      // pink bloom, sitting directly on the water surface (shared water level)
      else if(isWaterLily&&waterLilyCount<this.maxInstances){
        const rotY=(((Math.imul(Math.floor(e.x)^Math.imul(Math.floor(e.y),9157),982451653)>>>0)%628)/100),size=(r.size||1);
        mMatrix.makeRotationY(rotY);scaleMatrix.makeScale(size,size,size);mMatrix.multiply(scaleMatrix);mMatrix.setPosition(e.x+.5,surfaceH,e.y+.5);
        this.instWaterLilyPads.setMatrixAt(waterLilyCount,mMatrix);this.instWaterLilyPads.setColorAt(waterLilyCount,this.tempColor1.setHex(0x46a558));
        this.instWaterLilyFlowers.setMatrixAt(waterLilyCount,mMatrix);this.instWaterLilyFlowers.setColorAt(waterLilyCount,this.tempColor1.setHex(0xff8fc4));
        waterLilyCount++;
      }
      else if(isTropicalFlowering&&tropicalFlowerCount<this.maxInstances){
        const rotY=(((Math.imul(Math.floor(e.x)^Math.imul(Math.floor(e.y),9157),982451653)>>>0)%628)/100),size=(r.size||1)*(e.properties.species==='heliconia_psittacorum'?.8:1);
        mMatrix.makeRotationY(rotY);scaleMatrix.makeScale(size,size,size);mMatrix.multiply(scaleMatrix);mMatrix.setPosition(e.x+.5,surfaceH,e.y+.5);
        this.instTropicalFlowerStems.setMatrixAt(tropicalFlowerCount,mMatrix);this.instTropicalFlowerHeads.setMatrixAt(tropicalFlowerCount,mMatrix);this.instTropicalFlowerHeads.setColorAt(tropicalFlowerCount,this.tempColor1.setHex(TROPICAL_FLOWER_COLORS[e.properties.species]||0xe95042));tropicalFlowerCount++;
      }
      // Broad paddle leaves give giant tropical foliage plants a stronger
      // silhouette than the generic rounded tree canopy.
      else if(isTree&&(e.properties.species==='banana'||e.properties.cityPlant?.form==='broad_leaf')&&bananaCount<this.maxInstances){
        const rotY=(((Math.imul(Math.floor(e.x)^Math.imul(Math.floor(e.y),5371),982451653)>>>0)%628)/100),size=(r.size||1)*getTreeVisualScale(e);
        mMatrix.makeRotationY(rotY);scaleMatrix.makeScale(size,size,size);mMatrix.multiply(scaleMatrix);mMatrix.setPosition(e.x+.5,surfaceH,e.y+.5);
        this.instBananaStems.setMatrixAt(bananaCount,mMatrix);this.instBananaLeaves.setMatrixAt(bananaCount,mMatrix);this.instBananaStems.setColorAt(bananaCount,this.tempColor1.setHex(0x668f49));this.instBananaLeaves.setColorAt(bananaCount,this.tempColor1.setHex(0xffffff));
        if(e.properties.species==='banana'&&r.size>=.8){this.instBananaFruits.setMatrixAt(bananaFruitCount,mMatrix);this.instBananaFruits.setColorAt(bananaFruitCount,this.tempColor1.setHex(0xf0d246));bananaFruitCount++;}bananaCount++;
      }
      // --- 3D OAK TREES (Natural Random Rotation) ---
      else if(e.properties.species==='traveller_palm'&&travellerPalmCount<this.maxInstances){
        const rotation=(((Math.imul(Math.floor(e.x)^Math.imul(Math.floor(e.y),9187),982451653)>>>0)%628)/100),size=(r.size||1)*getTreeVisualScale(e);
        mMatrix.makeRotationY(rotation);scaleMatrix.makeScale(size,size,size);mMatrix.multiply(scaleMatrix);mMatrix.setPosition(e.x+.5,surfaceH,e.y+.5);
        this.instTravellerPalms.setMatrixAt(travellerPalmCount++,mMatrix);
      }
      else if (isPalm && palmCount < this.maxInstances) {
        const rotY = (((Math.imul(Math.floor(e.x) ^ Math.imul(Math.floor(e.y), 9187), 982451653) >>> 0) % 628) / 100.0);
        mMatrix.makeRotationY(rotY);
        const size = (r.size || 1) * getTreeVisualScale(e) * (e.properties.species === 'royal_palm' ? 1.08 : 1);
        const lowFanPalm=e.properties.species==='licuala_palm';
        scaleMatrix.makeScale(size, size*(lowFanPalm?.08:1), size);
        mMatrix.multiply(scaleMatrix);
        mMatrix.setPosition(e.x + 0.5, surfaceH, e.y + 0.5);
        this.instPalmTrunks.setMatrixAt(palmCount, mMatrix);
        if(lowFanPalm){
          // Keep broad upright fans on a short basal stem, including plants loaded from old saves.
          mMatrix.makeRotationY(rotY);scaleMatrix.makeScale(size,size*.45,size);mMatrix.multiply(scaleMatrix);
          mMatrix.setPosition(e.x+.5,surfaceH-size*1.05,e.y+.5);
        }
        if(e.properties.cityPlant?.form==='fan_palm')this.instFanPalmFronds.setMatrixAt(fanPalmCount++,mMatrix);
        else this.instPalmFronds.setMatrixAt(palmFrondCount++,mMatrix);
        palmCount++;
      }
      else if (isTree && !isPine && !isPalm && oakCount < this.maxInstances) {
        const rotY = (((Math.imul(Math.floor(e.x) ^ Math.imul(Math.floor(e.y), 45211), 982451653) >>> 0) % 628) / 100.0);
        const treeSize = (r.size || 1) * getTreeVisualScale(e);
        mMatrix.makeRotationY(rotY);scaleMatrix.makeScale(treeSize,treeSize,treeSize);mMatrix.multiply(scaleMatrix);
        mMatrix.setPosition(e.x + 0.5, surfaceH, e.y + 0.5);
        this.instOakTrunks.setMatrixAt(oakCount, mMatrix);
        const aspect=TROPICAL_CANOPY_ASPECT[e.properties.species]||[1,1,1];
        mMatrix.makeRotationY(rotY);scaleMatrix.makeScale(treeSize*aspect[0],treeSize*aspect[1],treeSize*aspect[2]);mMatrix.multiply(scaleMatrix);
        mMatrix.setPosition(e.x + 0.5, surfaceH, e.y + 0.5);
        this.instOakLeaves.setMatrixAt(oakCount, mMatrix);
        this.instOakLeaves.setColorAt(oakCount, this.tempColor1.setHex(TROPICAL_CANOPY_COLORS[e.properties.species] || 0x78a94e));
        const fruitColor=TROPICAL_FRUIT_COLORS[e.properties.species];
        if(fruitColor&&r.size>=.8){
          const fruitOffsets=e.properties.species==='banana'?BANANA_FRUIT_OFFSETS:TROPICAL_FRUIT_OFFSETS;
          for(const [fx,fy,fz]of fruitOffsets){
            const wx=e.x+.5+(fx*Math.cos(rotY)+fz*Math.sin(rotY))*treeSize,wz=e.y+.5+(-fx*Math.sin(rotY)+fz*Math.cos(rotY))*treeSize;
            mMatrix.makeRotationY(rotY);scaleMatrix.makeScale(treeSize,treeSize,treeSize);mMatrix.multiply(scaleMatrix);mMatrix.setPosition(wx,surfaceH+fy*treeSize,wz);
            this.instTropicalFruits.setMatrixAt(tropicalFruitCount,mMatrix);this.instTropicalFruits.setColorAt(tropicalFruitCount,this.tempColor1.setHex(fruitColor));tropicalFruitCount++;
          }
        }
        const bloomColor=TROPICAL_TREE_BLOOM_COLORS[e.properties.species];
        if(bloomColor&&r.size>=.65){
          mMatrix.makeRotationY(rotY);scaleMatrix.makeScale(treeSize,treeSize,treeSize);mMatrix.multiply(scaleMatrix);mMatrix.setPosition(e.x+.5,surfaceH,e.y+.5);
          this.instTropicalTreeBlooms.setMatrixAt(tropicalTreeBloomCount,mMatrix);this.instTropicalTreeBlooms.setColorAt(tropicalTreeBloomCount,this.tempColor1.setHex(bloomColor));tropicalTreeBloomCount++;
        }
        oakCount++;
      }
      // --- 3D PINE TREES (Natural Random Rotation) ---
      else if (isPine && pineCount < this.maxInstances) {
        const rotY = (((Math.imul(Math.floor(e.x) ^ Math.imul(Math.floor(e.y), 73819), 428931173) >>> 0) % 628) / 100.0);
        mMatrix.makeRotationY(rotY);
        if (e.properties.cityPlant) { const size=r.size||1; scaleMatrix.makeScale(size,size,size);mMatrix.multiply(scaleMatrix); }
        mMatrix.setPosition(e.x + 0.5, surfaceH, e.y + 0.5);
        this.instPineTrunks.setMatrixAt(pineCount, mMatrix);
        this.instPineLeaves.setMatrixAt(pineCount, mMatrix);
        pineCount++;
      }
      // --- 3D SAGUARO CACTI (Natural Random Rotation) ---
      else if (isCactus && cactusCount < this.maxInstances) {
        const rotY = (((Math.imul(Math.floor(e.x) ^ Math.imul(Math.floor(e.y), 31849), 619284711) >>> 0) % 4)) * (Math.PI / 2) + Math.PI / 4;
        mMatrix.makeRotationY(rotY);
        mMatrix.setPosition(e.x + 0.5, surfaceH, e.y + 0.5);
        this.instCacti.setMatrixAt(cactusCount, mMatrix);
        cactusCount++;
      }
      // --- 3D STANDING TORCHES (Lit vs Unlit Post + Dynamic Flame in 1P/3P Night) ---
      else if (isTorch) {
        const curHour = world?.clock ? (world.clock.hour + (world.clock.minute || 0) / 60) : 12;
        const isNight = (curHour >= 17.5 || curHour < 5.8);
        const hasFuel = (e.properties?.torch?.fuel || 0) > 0;
        const isLit = e.properties?.torch?.isLit !== false && hasFuel;
        mMatrix.identity();
        mMatrix.setPosition(e.x + 0.5, surfaceH, e.y + 0.5);
        if (isLit && torchCount < 600) {
          this.instTorches.setMatrixAt(torchCount++, mMatrix);
          if (isPersp && isNight && torchFlameCount < 600) {
            this.instTorchFlames.setMatrixAt(torchFlameCount++, mMatrix);
          }
        } else if (!isLit && torchUnlitCount < 600) {
          this.instTorchesUnlit.setMatrixAt(torchUnlitCount++, mMatrix);
        }
      }
      // --- 3D WOOD CAMPFIRE (Cross-Stacked Wood Logs + Dynamic Flame in 1P/3P Night) ---
      else if (isCampfire) {
        const curHour = world?.clock ? (world.clock.hour + (world.clock.minute || 0) / 60) : 12;
        const isNight = (curHour >= 17.5 || curHour < 5.8);
        const hasFuel = (e.properties?.campfire?.fuel || 0) > 0;
        const isLit = isNight && e.properties?.campfire?.isLit && hasFuel;
        mMatrix.identity();
        mMatrix.setPosition(e.x + 0.5, surfaceH, e.y + 0.5);
        if (woodCampfireCount < 600) {
          this.instWoodCampfires.setMatrixAt(woodCampfireCount++, mMatrix);
        }
        if (isPersp && isLit && campfireFlameCount < 600) {
          this.instCampfireFlames.setMatrixAt(campfireFlameCount++, mMatrix);
        }
      }
      // --- 3D PAVED ROADS & SNAP POINTS (Adaptive Slopes & Ramps) ---
      // --- 3D PAVED ROADS & SNAP POINTS (Adaptive Slopes & Natural Ramps across Land) ---
      else if (isRoad) {
        const tx = Math.floor(e.x);
        const ty = Math.floor(e.y);
        const tileType = map?.getTile ? map.getTile(tx, ty) : 0;
        if (tileType !== 2 && tileType !== 5) {
          // Adaptive slope & ramp rotation for natural hill grades
          const h00 = map?.getElevation ? map.getElevation(tx, ty) : surfaceH;
          const h10 = map?.getElevation ? map.getElevation(tx + 1, ty) : surfaceH;
          const h01 = map?.getElevation ? map.getElevation(tx, ty + 1) : surfaceH;
          const h11 = map?.getElevation ? map.getElevation(tx + 1, ty + 1) : surfaceH;
          const slopeX = (h10 + h11 - h00 - h01) * 0.5;
          const slopeZ = (h01 + h11 - h00 - h10) * 0.5;

          mMatrix.identity();
          this._rotEuler.set(-slopeZ * 0.45, 0, slopeX * 0.45, "YXZ");
          mMatrix.makeRotationFromEuler(this._rotEuler);
          mMatrix.setPosition(e.x + 0.5, surfaceH + 0.02, e.y + 0.5);

          const isSnap = !!e.properties?.road?.isSnapPoint || e.properties?.name?.includes("Encaixe") || e.properties?.name?.includes("Snap");
          if (isSnap && roadSnapCount < 1600) {
            this.instRoadSnaps.setMatrixAt(roadSnapCount++, mMatrix);
          } else if (!isSnap && roadCount < 1600) {
            this.instRoads.setMatrixAt(roadCount++, mMatrix);
          }
        }
      }
      // --- 3D WALLS (Stone, Wood, Mixed & Slope/Ramp Adaptive) ---
      else if (isWall) {
        const isCompleted = e.isConstructed !== false;
        const tx = Math.floor(e.x);
        const ty = Math.floor(e.y);
        const h00 = map?.getElevation ? map.getElevation(tx, ty) : surfaceH;
        const h10 = map?.getElevation ? map.getElevation(tx + 1, ty) : surfaceH;
        const h01 = map?.getElevation ? map.getElevation(tx, ty + 1) : surfaceH;
        const h11 = map?.getElevation ? map.getElevation(tx + 1, ty + 1) : surfaceH;
        const slopeX = (h10 + h11 - h00 - h01) * 0.5;
        const slopeZ = (h01 + h11 - h00 - h10) * 0.5;

        mMatrix.identity();
        this._rotEuler.set(-slopeZ * 0.40, 0, slopeX * 0.40, "YXZ");
        mMatrix.makeRotationFromEuler(this._rotEuler);
        mMatrix.setPosition(e.x + 0.5, surfaceH, e.y + 0.5);

        const wallStyle = e.wallStyle || e.properties?.wallStyle || "stone";
        if (isCompleted) {
          if (wallStyle === "bone" && boneWallCount < this.maxInstances) {
            this.instBoneWalls.setMatrixAt(boneWallCount++, mMatrix);
          } else if (wallStyle === "wood" && woodWallCount < this.maxInstances) {
            this.instWoodWalls.setMatrixAt(woodWallCount++, mMatrix);
          } else if (wallStyle === "mixed" && mixedWallCount < this.maxInstances) {
            this.instMixedWalls.setMatrixAt(mixedWallCount++, mMatrix);
          } else if (wallCount < this.maxInstances) {
            this.instWalls.setMatrixAt(wallCount++, mMatrix);
          }
        } else if (!isCompleted && wallStage1Count < this.maxInstances) {
          this.instWallsStage1.setMatrixAt(wallStage1Count++, mMatrix);
        }
      }
      // --- 3D CENTRAL CLAN WAREHOUSE (Stockpile Building: 2 Variants) ---
      else if (isWarehouse) {
        occupiedHouseTiles.add(`${Math.floor(e.x)}_${Math.floor(e.y)}`);
        const isCompleted = e.properties?.warehouse ? (e.properties.warehouse.isCompleted !== false) : true;
        const whVar = (e.properties?.warehouse?.variant || 0) % 2;
        mMatrix.identity();
        mMatrix.makeRotationY(0);
        mMatrix.setPosition(e.x + 1.0, surfaceH, e.y + 1.0);

        if (isCompleted && warehouseCounts[whVar] < 100) {
          let bClan = e.properties?.group;
          if (!bClan && e.properties?.groupId) bClan = clanGroups.get(e.properties.groupId);
          const clanColor = (bClan && bClan.color !== undefined ? bClan.color : (e.properties?.render?.color || 0xd95738)) & 0xffffff;
          this.instWarehouseWalls[whVar].setMatrixAt(warehouseCounts[whVar], mMatrix);
          this.instWarehouseRoofs[whVar].setMatrixAt(warehouseCounts[whVar], mMatrix);
          this.instWarehouseRoofs[whVar].setColorAt(warehouseCounts[whVar], this.tempColor1.setHex(clanColor));
          warehouseCounts[whVar]++;
        } else if (!isCompleted && stage2Count < 400) {
          this.instHouseStage2.setMatrixAt(stage2Count++, mMatrix);
        }
      }
      // --- 3D VILLAGE SLAUGHTERHOUSE (Abatedouro: 2 Variants) ---
      else if (isSlaughterhouse) {
        occupiedHouseTiles.add(`${Math.floor(e.x)}_${Math.floor(e.y)}`);
        const isCompleted = e.properties?.slaughterhouse ? (e.properties.slaughterhouse.isCompleted !== false) : true;
        const shVar = (e.properties?.slaughterhouse?.variant || 0) % 2;
        mMatrix.identity();
        mMatrix.makeRotationY(0);
        mMatrix.setPosition(e.x + 1.0, surfaceH, e.y + 1.0);

        if (isCompleted && slaughterhouseCounts[shVar] < 100) {
          let bClan = e.properties?.group;
          if (!bClan && e.properties?.groupId) bClan = clanGroups.get(e.properties.groupId);
          const clanColor = (bClan && bClan.color !== undefined ? bClan.color : (e.properties?.render?.color || 0x8a3324)) & 0xffffff;
          this.instSlaughterhouseWalls[shVar].setMatrixAt(slaughterhouseCounts[shVar], mMatrix);
          this.instSlaughterhouseRoofs[shVar].setMatrixAt(slaughterhouseCounts[shVar], mMatrix);
          this.instSlaughterhouseRoofs[shVar].setColorAt(slaughterhouseCounts[shVar], this.tempColor1.setHex(clanColor));
          slaughterhouseCounts[shVar]++;
        } else if (!isCompleted && stage2Count < 400) {
          this.instHouseStage2.setMatrixAt(stage2Count++, mMatrix);
        }
      }
      // --- 3D VILLAGE KITCHEN & BAKERY (Cozinha: 2 Variants) ---
      else if (isKitchen) {
        occupiedHouseTiles.add(`${Math.floor(e.x)}_${Math.floor(e.y)}`);
        const isCompleted = e.properties?.kitchen ? (e.properties.kitchen.isCompleted !== false) : true;
        const kitVar = (e.properties?.kitchen?.variant || 0) % 2;
        mMatrix.identity();
        mMatrix.makeRotationY(0);
        mMatrix.setPosition(e.x + 1.0, surfaceH, e.y + 1.0);

        if (isCompleted && kitchenCounts[kitVar] < 100) {
          let bClan = e.properties?.group;
          if (!bClan && e.properties?.groupId) bClan = clanGroups.get(e.properties.groupId);
          const clanColor = (bClan && bClan.color !== undefined ? bClan.color : (e.properties?.render?.color || 0xc45e28)) & 0xffffff;
          this.instKitchenWalls[kitVar].setMatrixAt(kitchenCounts[kitVar], mMatrix);
          this.instKitchenRoofs[kitVar].setMatrixAt(kitchenCounts[kitVar], mMatrix);
          this.instKitchenRoofs[kitVar].setColorAt(kitchenCounts[kitVar], this.tempColor1.setHex(clanColor));
          kitchenCounts[kitVar]++;
        } else if (!isCompleted && stage2Count < 400) {
          this.instHouseStage2.setMatrixAt(stage2Count++, mMatrix);
        }
      }
      // --- 3D ANCIENT STONE WATER WELL ---
      else if (isWell) {
        occupiedHouseTiles.add(`${Math.floor(e.x)}_${Math.floor(e.y)}`);
        const isCompleted = e.properties?.well ? (e.properties.well.isCompleted !== false) : true;
        mMatrix.identity();
        mMatrix.setPosition(e.x + 0.5, surfaceH, e.y + 0.5);

        if (isCompleted && waterWellCount < 200) {
          let bClan = e.properties?.group;
          if (!bClan && e.properties?.groupId) bClan = clanGroups.get(e.properties.groupId);
          const clanColor = (bClan && bClan.color !== undefined ? bClan.color : (e.properties?.render?.color || 0x2e86ab)) & 0xffffff;
          this.instWaterWellBase.setMatrixAt(waterWellCount, mMatrix);
          this.instWaterWellWood.setMatrixAt(waterWellCount, mMatrix);
          this.instWaterWellRoof.setMatrixAt(waterWellCount, mMatrix);
          this.instWaterWellRoof.setColorAt(waterWellCount, this.tempColor1.setHex(clanColor));
          waterWellCount++;
        } else if (!isCompleted && stage1Count < 400) {
          this.instHouseStage1.setMatrixAt(stage1Count++, mMatrix);
        }
      }
      // --- 3D ARTISAN & BUILDER WORKSHOP HUT (2x2 Footprint) ---
      else if (isArtisanHut) {
        occupiedHouseTiles.add(`${Math.floor(e.x)}_${Math.floor(e.y)}`);
        const isCompleted = e.properties?.artisan_hut ? (e.properties.artisan_hut.isCompleted !== false) : true;
        mMatrix.identity();
        mMatrix.setPosition(e.x + 1.0, surfaceH, e.y + 1.0);

        if (isCompleted && warehouseCounts[0] < 100) {
          let bClan = e.properties?.group;
          if (!bClan && e.properties?.groupId) bClan = clanGroups.get(e.properties.groupId);
          const clanColor = (bClan && bClan.color !== undefined ? bClan.color : (e.properties?.render?.color || 0xd95738)) & 0xffffff;
          this.instWarehouseWalls[0].setMatrixAt(warehouseCounts[0], mMatrix);
          this.instWarehouseRoofs[0].setMatrixAt(warehouseCounts[0], mMatrix);
          this.instWarehouseRoofs[0].setColorAt(warehouseCounts[0], this.tempColor1.setHex(clanColor));
          warehouseCounts[0]++;
        } else if (!isCompleted && stage2Count < 400) {
          this.instHouseStage2.setMatrixAt(stage2Count++, mMatrix);
        }
      }
      // --- 3D FORTIFIED GATES (Wood & Iron Archway + Open/Closed States) ---
      else if (isDoor) {
        const isCompleted = e.isConstructed !== false;
        const isOpen = !!e.properties?.door?.isOpen;
        const tx = Math.floor(e.x);
        const ty = Math.floor(e.y);

        let gateRotY = 0;
        const kLeft = getTileKey(tx - 1, ty);
        const kRight = getTileKey(tx + 1, ty);
        const kTop = getTileKey(tx, ty - 1);
        const kBottom = getTileKey(tx, ty + 1);
        const hasLeftWall = globalWallCoords?.has?.(kLeft) || globalWallCoords?.has?.(`${tx - 1},${ty}`);
        const hasRightWall = globalWallCoords?.has?.(kRight) || globalWallCoords?.has?.(`${tx + 1},${ty}`);
        const hasTopWall = globalWallCoords?.has?.(kTop) || globalWallCoords?.has?.(`${tx},${ty - 1}`);
        const hasBottomWall = globalWallCoords?.has?.(kBottom) || globalWallCoords?.has?.(`${tx},${ty + 1}`);

        if ((hasTopWall || hasBottomWall) && !(hasLeftWall || hasRightWall)) {
          gateRotY = Math.PI / 2;
        }

        mMatrix.identity();
        mMatrix.makeRotationY(gateRotY);
        mMatrix.setPosition(e.x + 0.5, surfaceH, e.y + 0.5);

        if (!isCompleted && gateStage1Count < 400) {
          this.instGatesStage1.setMatrixAt(gateStage1Count, mMatrix);
          gateStage1Count++;
        } else if (isOpen && gateOpenCount < 400) {
          this.instGatesOpen.setMatrixAt(gateOpenCount, mMatrix);
          gateOpenCount++;
        } else if (gateClosedCount < 400) {
          this.instGatesClosed.setMatrixAt(gateClosedCount, mMatrix);
          gateClosedCount++;
        }
      }
      // --- 3D HOUSES, LEADER PALACES & 14 ARCHITECTURAL VARIATIONS ---
      else if (isHouse) {
        const h = e.properties.house;
        const isLeaderHouse = !!e.properties.leaderHouse || !!h?.isLeaderHouse;
        const fpW = h?.footprintW || (isLeaderHouse ? 3 : (h?.footprint ? Number(h.footprint.split("x")[0]) : 1)) || 1;
        const fpH = h?.footprintH || (isLeaderHouse ? 3 : (h?.footprint ? Number(h.footprint.split("x")[1]) : 1)) || 1;
        for (let fx = 0; fx < fpW; fx++) {
          for (let fy = 0; fy < fpH; fy++) {
            occupiedHouseTiles.add(`${Math.floor(e.x + fx)}_${Math.floor(e.y + fy)}`);
          }
        }

        const isCompleted = h ? (h.isCompleted !== false) : true;
        const totalCost = (h?.woodCost || 3) + (h?.stoneCost || 2) + (h?.boneCost || 0);
        const curMaterials = (h?.woodCurrent || 0) + (h?.stoneCurrent || 0) + (h?.boneCurrent || 0);
        const progress = isCompleted ? 1.0 : (curMaterials / Math.max(1, totalCost));

        // 90° Cardinal Rotation (0 = 0°, 1 = 90°, 2 = 180°, 3 = 270°)
        const rot = h?.rotation || 0;
        const rotAngle = -rot * (Math.PI / 2);

        mMatrix.identity();
        mMatrix.makeRotationY(rotAngle);
        mMatrix.setPosition(e.x + fpW * 0.5, surfaceH, e.y + fpH * 0.5);

        const htx = Math.floor(e.x);
        const hty = Math.floor(e.y);
        const isHouseOverWater = (map?.getTile ? map.getTile(htx, hty) === 2 : false) || (!!h?.isPlatform);
        if (isHouseOverWater && waterPlatformCount < 800) {
          const platMat = new THREE.Matrix4();
          platMat.setPosition(e.x + fpW * 0.5, WATER_LEVEL, e.y + fpH * 0.5);
          this.instWaterPlatforms.setMatrixAt(waterPlatformCount++, platMat);
        }

        if (isCompleted) {
          let houseClan = e.properties.group;
          if (!houseClan && h?.ownerId) {
            for (const g of clanGroups.values()) {
              if (g.id === e.properties.groupId || g.members?.includes(h.ownerId) || g.members?.includes(Number(h.ownerId))) {
                houseClan = g;
                break;
              }
            }
          }
          const clanColor = (houseClan && houseClan.color !== undefined ? houseClan.color : (e.properties.render?.color || 0xffd700)) & 0xffffff;

          if (isLeaderHouse) {
            let lVar = 0;
            if (h && h.houseVariant !== undefined) {
              lVar = Math.abs(h.houseVariant) % 7;
            } else if (e.properties.leaderHouse?.variant !== undefined) {
              lVar = Math.abs(e.properties.leaderHouse.variant) % 7;
            } else {
              lVar = Math.abs(htx * 5 + hty * 11) % 7;
            }

            const wallMesh = this.instLeaderHouseWallVariants[lVar] || this.instLeaderHouseWallVariants[0];
            const roofMesh = this.instLeaderHouseRoofVariants[lVar] || this.instLeaderHouseRoofVariants[0];
            if (leaderVariantCounts[lVar] < 50) {
              wallMesh.setMatrixAt(leaderVariantCounts[lVar], mMatrix);
              roofMesh.setMatrixAt(leaderVariantCounts[lVar], mMatrix);
              roofMesh.setColorAt(leaderVariantCounts[lVar], this.tempColor1.setHex(clanColor));
              leaderVariantCounts[lVar]++;
            }
          } else {
            let hVar = 0;
            const numHVariants = this.instHouseWallVariants ? this.instHouseWallVariants.length : 30;
            if (h && h.houseVariant !== undefined) {
              hVar = Math.abs(h.houseVariant) % numHVariants;
            } else {
              hVar = (Math.abs(htx * 7 + hty * 13)) % numHVariants;
            }

            const wallMesh = this.instHouseWallVariants[hVar] || this.instHouseWallVariants[0];
            const roofMesh = this.instHouseRoofVariants[hVar] || this.instHouseRoofVariants[0];
            if (houseVariantCounts[hVar] < 200) {
              wallMesh.setMatrixAt(houseVariantCounts[hVar], mMatrix);
              roofMesh.setMatrixAt(houseVariantCounts[hVar], mMatrix);
              roofMesh.setColorAt(houseVariantCounts[hVar], this.tempColor1.setHex(clanColor));
              houseVariantCounts[hVar]++;
            }
          }

          // Hoist Clan Flag Banner atop the Roof Apex
          const flagKey = `${e.id}_house_flag`;
          activeUiIds.add(flagKey);

          const flagSkin = houseClan?.flagSkin || "Feature_Flower.png";
          const fgHex = clanColor;
          const bgHex = (houseClan && houseClan.backcolor !== undefined ? houseClan.backcolor : 0x1e1e28) & 0xffffff;
          const flagTex = createTintedTexture(flagSkin, fgHex, bgHex, 1.0);
          const flagMatKey = flagTex.uuid;

          let flagMesh = this.floatingUiSprites.get(flagKey);
          if (!flagMesh) {
            let flagMat = uiMatCache.get(flagMatKey);
            if (!flagMat) {
              flagMat = new THREE.MeshLambertMaterial({
                map: flagTex,
                transparent: true,
                alphaTest: 0.05,
                depthTest: true,
                side: THREE.DoubleSide
              });
              addCottonWeave(THREE,flagMat);uiMatCache.set(flagMatKey, flagMat);
            }
            flagMesh = new THREE.Mesh(this.flagGeo, flagMat);
            flagMesh.renderOrder = 30;
            this.floatingUiGroup.add(flagMesh);
            this.floatingUiSprites.set(flagKey, flagMesh);
          } else if (flagMesh.material !== uiMatCache.get(flagMatKey) || flagMesh.material.map !== flagTex) {
            let flagMat = uiMatCache.get(flagMatKey);
            if (!flagMat) {
              flagMat = new THREE.MeshLambertMaterial({
                map: flagTex,
                transparent: true,
                alphaTest: 0.05,
                depthTest: true,
                side: THREE.DoubleSide
              });
              addCottonWeave(THREE,flagMat);uiMatCache.set(flagMatKey, flagMat);
            }
            flagMesh.material = flagMat;
          }
          flagMesh.material.color.setScalar(flagNightFactor(world));

          const numFloors = h?.maxFloors || h?.floors?.length || (isLeaderHouse ? 7 : 2);
          const peakY = surfaceH + (1.20 + numFloors * 1.85) + 0.40;
          flagMesh.position.set(e.x + fpW * 0.5, peakY, e.y + fpH * 0.5);
          flagMesh.rotation.y = this.fixedRotationY;
        } else if (!isCompleted) {
          if (progress < 0.32 && stage1Count < 400) {
            // Stage 1: Foundation + 4 corner posts
            this.instHouseStage1.setMatrixAt(stage1Count++, mMatrix);
          } else if (progress < 0.68 && stage2Count < 400) {
            // Stage 2: Foundation + posts + half walls
            this.instHouseStage2.setMatrixAt(stage2Count++, mMatrix);
          } else if (stage3Count < 400) {
            // Stage 3: Full walls + roof rafters
            this.instHouseStage3.setMatrixAt(stage3Count++, mMatrix);
          }
        }
      }
      // --- DYNAMIC BILLBOARDS (Creatures, Humanoids, Items, Doors) ---
      else {
        const billboardRotY = perspectiveActive ? (this.fpYaw + Math.PI) : this.fixedRotationY;
        const isPossessed = firstPersonActive && Number(e.id) === Number(this.fpEntityId);
        const isConsciousCreature = !isItem && !isDoor && !!e.properties?.brain;
        const inCurZone = !knownZones || (Math.floor(e.x / zoneSz) === curVisionZx && Math.floor(e.y / zoneSz) === curVisionZy);
        const renderOffset=cityCitizen?citizenRenderOffsets.get(e.id)||null:null;
        const sampleX=e.x+(renderOffset?.x||0),sampleY=e.y+(renderOffset?.y||0);
        const cx=Math.floor(sampleX),cy=Math.floor(sampleY),citizenTile=cityCitizen&&world?(world.getTile?world.getTile(cx,cy):world.map?.[cy]?.[cx]):null;
        const citizenOnWater=!!(cityCitizen&&!cityCitizen.indoorLocation&&!cityCitizen.boatClass&&!(cityCitizen.skybridgeZ>0)&&citizenTile===TILE_WATER);
        let waterGroundH=surfaceH;
        if(citizenOnWater){
          const beach=sandShoreTileSurface(world,cx,cy,{profileOnly:true});
          if(beach){
            waterGroundH=beach.sample(sampleX,sampleY).groundHeight;
          }else{
            const bedY=(px,pz)=>{
              const bx=Math.floor(px),bz=Math.floor(pz);
              let minLandDist=4.2;
              for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
                const tx=bx+dx,tz=bz+dy;
                if(tx<0||tz<0||tx>=this.mapWidth||tz>=this.mapHeight||(world.getTile?world.getTile(tx,tz):world.map?.[tz]?.[tx])!==TILE_WATER){
                  const clampedX=Math.max(tx,Math.min(tx+1,px)),clampedZ=Math.max(tz,Math.min(tz+1,pz));
                  const d=Math.hypot(px-clampedX,pz-clampedZ);if(d<minLandDist)minLandDist=d;
                }
              }
              const depthFactor=Math.max(0,Math.min(1,(minLandDist-0.8)/3.2));
              return WATER_LEVEL-0.32-depthFactor*0.58+Math.sin(px*0.65)*Math.cos(pz*0.55)*0.03;
            };
            waterGroundH=bedY(sampleX,sampleY);
          }
        }
        const inDeepWater=citizenOnWater&&waterGroundH<WATER_LEVEL-0.28;
        const waterTime=this.materials?.[TILE_WATER]?.userData?.caribbeanWaterTime?.value??0;
        const waveY=inDeepWater?waterWaveHeight(sampleX,sampleY,waterTime):0;
        const citizenSkyZ=cityCitizen&&!cityCitizen.indoorLocation&&(cityCitizen.skybridgeZ>0)?cityCitizen.skybridgeZ:0;
        const citizenSurfaceH=citizenOnWater?(inDeepWater?WATER_LEVEL+waveY-0.32:waterGroundH):surfaceH+citizenSkyZ;
        citizenModelOptions.hidden=isPossessed;citizenModelOptions.dimmed=!inCurZone;citizenModelOptions.vehicleAngle=vehicleAngle;citizenModelOptions.visualOffset=renderOffset;citizenModelOptions.inWater=inDeepWater;citizenModelOptions.waterSurfaceY=inDeepWater?WATER_LEVEL+waveY:null;citizenModelOptions.waterBedY=citizenOnWater?waterGroundH:null;
        citizenModelOptions.indoorBounds=interiorBuilding&&interiorBuilding.constructionKind!=='open-air'?{minX:interiorBuilding.entity.x,maxX:interiorBuilding.entity.x+interiorBuilding.width,minY:interiorBuilding.entity.y,maxY:interiorBuilding.entity.y+interiorBuilding.depth}:null;
        const animal=e.properties?.cityAnimal;
        const ax=Math.floor(e.x),ay=Math.floor(e.y),animalTile=animal&&world?(world.getTile?world.getTile(ax,ay):world.map?.[ay]?.[ax]):null;
        const animalSurfaceH=(animal&&animalTile===TILE_WATER?WATER_LEVEL-(animal.species==='jacare'?.17:animal.species==='capivara'?.14:.06):surfaceH)+(animal?.altitude||0);
        const outlined = this.outlinedEntityId === e.id ? this.selectionOutline : null;
        citizenModelOptions.outline = outlined;
        const useBillboardMobile = this.mobilePerformanceMode && !perspectiveActive && this.zoom < 0.55 && !isPossessed && this.selectedEntityId !== e.id && !outlined;
        const modelRendered=(!useBillboardMobile && cityCitizen && this.cityCitizenModels.add(e,citizenSurfaceH,citizenModelOptions))||(animal&&this.cityAnimalModels.add(e,animalSurfaceH,{perspective:perspectiveActive,selected:this.selectedEntityId===e.id,outline:outlined}));
        if(modelRendered){
          activeIds.add(e.id);const previous=this.entitySprites.get(e.id);if(previous)previous.visible=false;
        }else{
        activeIds.add(e.id);
        let skinName = r.skin;
        if (!skinName) {
          skinName = isItem ? "Item_Nugget.png" : (e.properties?.brain ? "Human_Knight_M.png" : "Item_Nugget.png");
        }
        if (isDoor) {
          skinName = e.properties.door.isOpen ? "Feature_Door_Open.png" : "Feature_Door_Closed.png";
        }

        const entFg = r.color !== undefined ? r.color : 0xffffff;
        const tex = createTintedTexture(skinName, entFg, 0x000000, 0.0);
        // tex.uuid can be used as cache key since createTintedTexture returns a cached texture instance
        const matKey = tex.uuid;

        let sprite = this.entitySprites.get(e.id);
        if (!sprite) {
          let mat = billboardMatCache.get(matKey);
          if (!mat) {
            mat = new THREE.MeshLambertMaterial({
              map: tex,
              dithering: true,
              transparent: true,
              alphaTest: 0.08,
              side: THREE.DoubleSide
            });
            applyRetroDitherToMaterial(mat);
            billboardMatCache.set(matKey, mat);
          }
          
          let depthMat = depthMatCache.get(matKey);
          if (!depthMat) {
            depthMat = new THREE.MeshDepthMaterial({
              depthPacking: THREE.RGBADepthPacking,
              map: tex,
              alphaTest: 0.08
            });
            depthMatCache.set(matKey, depthMat);
          }

          sprite = new THREE.Mesh(this.billboardGeo, mat);
          const shouldCastShadow = !isItem && (!!e.properties?.brain || !!e.properties?.life || isDoor);
          sprite.castShadow = shouldCastShadow;
          sprite.receiveShadow = true;
          sprite.customDepthMaterial = depthMat;
          sprite.renderOrder = 10;
          sprite.userData = { entityId: e.id };
          this.entityGroup.add(sprite);
          this.entitySprites.set(e.id, sprite);
        } else if (sprite.material !== billboardMatCache.get(matKey) || sprite.material.map !== tex) {
          let mat = billboardMatCache.get(matKey);
          if (!mat) {
            mat = new THREE.MeshLambertMaterial({
              map: tex,
              dithering: true,
              transparent: true,
              alphaTest: 0.08,
              side: THREE.DoubleSide
            });
            applyRetroDitherToMaterial(mat);
            billboardMatCache.set(matKey, mat);
          }
          sprite.material = mat;
          
          let depthMat = depthMatCache.get(matKey);
          if (!depthMat) {
            depthMat = new THREE.MeshDepthMaterial({
              depthPacking: THREE.RGBADepthPacking,
              map: tex,
              alphaTest: 0.08
            });
            depthMatCache.set(matKey, depthMat);
          }
          sprite.customDepthMaterial = depthMat;
        }

        const isSleeping = cityCitizen ? citizenIsSleeping(cityCitizen) : !!e.properties?.life?.isSleeping && !!e.properties?.brain;
        const isStandingTorch = !!e.properties?.torch;

        if (isPossessed) {
          sprite.visible = false;
        } else {
          sprite.visible = true;
        }

        if (isStandingTorch) {
          sprite.scale.set(0.68, 0.68, 0.68);
          sprite.position.set(renderX + 0.5, renderSurfaceH, renderY + 0.5);
          sprite.rotation.y = billboardRotY;
          sprite.rotation.z = 0;
          sprite.castShadow = false; // Do not occlude own light source
          sprite.receiveShadow = false;
        } else if (isItem) {
          sprite.scale.set(0.48, 0.48, 0.48);
          sprite.position.set(renderX, renderSurfaceH, renderY);
          sprite.rotation.y = billboardRotY;
          sprite.rotation.z = 0;
          sprite.castShadow = true;
          sprite.receiveShadow = true;
        } else if (isSleeping) {
          // Lying down flat on the ground while sleeping
          sprite.scale.set(0.65, 0.65, 0.65);
          sprite.position.set(renderX, renderSurfaceH + 0.10, renderY);
          sprite.rotation.y = billboardRotY;
          sprite.rotation.z = Math.PI / 2;
        } else {
          // Compact scale for creatures with subtle elevation in 1P/3P mode so they don't clip ground
          const cScale = (perspectiveActive ? 0.82 : 0.72) * (r.size || 1);
          const cElev = perspectiveActive ? 0.04 : 0.0;
          sprite.scale.set(cScale, cScale, cScale);
          sprite.position.set(renderX, renderSurfaceH + cElev, renderY);
          sprite.rotation.y = billboardRotY;
          sprite.rotation.z = 0;
        }

        // Dimming in Vision Mode outside current zone

        if (e.combatFlash > 0) {
          sprite.material.color.setHex(0xff3333);
        } else if (!inCurZone) {
          sprite.material.color.setHex(0x555555); // Dimmed
        } else if (perspectiveActive && isConsciousCreature) {
          sprite.material.color.setHex(0xffffff); // Crisp and vibrant in perspective
        } else {
          sprite.material.color.setHex(0xffffff); // Full bright
        }

        if(e.properties?.playerItem)syncTreeDirt(THREE,sprite,e,{height:.48});
        if(e.properties?.citizen)this.cityCitizenBatches.add(sprite);

        }

        // --- 3D FLOATING EMOTES & HELD ITEMS / BACKPACKS PER HAND (STRICTLY CONSCIOUS CREATURES) ---
        if (isConsciousCreature && !e.properties?.citizen?.indoorLocation) {
          const campaign=e.properties?.citizen?.campaign;
          if(campaign?.flag && e.properties.citizen.task==='campaign'&&!e.properties.citizen.ridingVehicleId) {
            const flag=campaign.flag,uiKey=`${e.id}_campaign_flag`;
            activeUiIds.add(uiKey);
            const flagKey=JSON.stringify(flag);let tex=partyFlagTextureCache.get(flagKey);if(!tex){let texture;const canvas=partyFlagCanvas(flag,()=>{if(texture)texture.needsUpdate=true;});texture=new THREE.CanvasTexture(canvas);texture.magFilter=THREE.NearestFilter;texture.minFilter=THREE.NearestFilter;texture.generateMipmaps=false;texture.colorSpace=THREE.SRGBColorSpace;tex=texture;partyFlagTextureCache.set(flagKey,tex);}
            let mat=uiMatCache.get(tex.uuid);
            if(!mat){mat=new THREE.MeshLambertMaterial({map:tex,transparent:true,alphaTest:.05,depthTest:true,side:THREE.DoubleSide});addCottonWeave(THREE,mat);uiMatCache.set(tex.uuid,mat);}
            mat.color.setScalar(flagNightFactor(world));
            let mesh=this.floatingUiSprites.get(uiKey);
            if(!mesh){mesh=new THREE.Mesh(this.flagGeo,mat);mesh.renderOrder=25;this.floatingUiGroup.add(mesh);this.floatingUiSprites.set(uiKey,mesh);}
            mesh.material=mat;mesh.position.set(e.x+.18,surfaceH+1.2,e.y);mesh.rotation.y=billboardRotY;
          }
          const heldItems = [];

          if (e.properties?.backpack) {
            heldItems.push({
              name: "Mochila",
              skin: "Item_Bag.png",
              resourceType: "backpack",
              tint: 0xd4a373
            });
          }

          const ep = e.properties || {};
          if(!cityCitizen)for (const k in ep) {
            const p = ep[k];
            if ((k.includes("arm") || k.includes("hand") || k.includes("Arm") || k.includes("Hand")) && p && p.heldItem) {
              heldItems.push(p.heldItem);
            }
          }
          if (e.properties?.heldItem) heldItems.push(e.properties.heldItem);
          if (e.properties?.equipment?.mainHand) heldItems.push(e.properties.equipment.mainHand);
          if (e.properties?.equipment?.offHand) heldItems.push(e.properties.equipment.offHand);
          const weapon=e.properties?.citizen?.equipment?.weapon;if(weapon)heldItems.push({name:weapon.name,skin:weapon.good==='porrete'?'Item_Wood.png':'Item_Nugget.png',resourceType:'weapon',tint:weapon.good==='porrete'?0xffffff:weapon.kind==='firearm'?0x4a4f57:0x9aa4ab});

          const totalIcons = heldItems.length;
          if (totalIcons > 0) {
            const headY = surfaceH + (modelRendered?1.25:.90) + floatBob;
            const iconSpacing = 0.32;
            const startOffset = -((totalIcons - 1) * iconSpacing) / 2;

            // Camera right vector in 45° view: (1/sqrt(2), 0, -1/sqrt(2))
            const rx = 0.70710678;
            const rz = -0.70710678;


            for (let h = 0; h < heldItems.length; h++) {
              const it = heldItems[h];
              const uiKey = `${e.id}_held_${h}`;
              activeUiIds.add(uiKey);

              let skinName = it.skin || it.render?.skin;
              if (!skinName) {
                if (it.resourceType === "basket" || it.name?.includes("Cesto") || it.name?.includes("Basket")) skinName = "Item_Bag.png";
                else if (it.resourceType === "backpack" || it.name?.includes("Mochila") || it.name?.includes("Bolsa")) skinName = "Item_Bag.png";
                else if (it.resourceType === "wood") skinName = "Item_Wood.png";
                else if (it.resourceType === "stone") skinName = "Feature_Boulders.png";
                else if (it.resourceType === "meat") skinName = "Item_Steak.png";
                else if (it.resourceType === "food") skinName = "Item_Vegetable.png";
                else skinName = (typeof it === "string" ? it : it.name) || "Item_Nugget.png";
              }
              const tintColor = it.tint || (it.resourceType === "basket" ? 0xffd28c : (it.resourceType === "backpack" ? 0xcc8844 : 0xffffff));
              const itTex = createTintedTexture(skinName, tintColor, 0x000000, 0.0);
              const itMatKey = itTex.uuid;

              let itMesh = this.floatingUiSprites.get(uiKey);
              if (!itMesh) {
                let itMat = uiMatCache.get(itMatKey);
                if (!itMat) {
                  itMat = new THREE.MeshBasicMaterial({
                    map: itTex,
                    transparent: true,
                    alphaTest: 0.1,
                    depthTest: true,
                    side: THREE.DoubleSide
                  });
                  uiMatCache.set(itMatKey, itMat);
                }
                itMesh = new THREE.Mesh(this.uiIconGeo, itMat);
                itMesh.renderOrder = 25;
                this.floatingUiGroup.add(itMesh);
                this.floatingUiSprites.set(uiKey, itMesh);
              } else if (itMesh.material !== uiMatCache.get(itMatKey) || itMesh.material.map !== itTex) {
                let itMat = uiMatCache.get(itMatKey);
                if (!itMat) {
                  itMat = new THREE.MeshBasicMaterial({
                    map: itTex,
                    transparent: true,
                    alphaTest: 0.1,
                    depthTest: true,
                    side: THREE.DoubleSide
                  });
                  uiMatCache.set(itMatKey, itMat);
                }
                itMesh.material = itMat;
              }

              const offset = startOffset + h * iconSpacing;
              itMesh.position.set(e.x + offset * rx, headY, e.y + offset * rz);
              itMesh.rotation.y = this.fixedRotationY;
            }
          }
        }
      }

      if (e.id === this.selectedEntityId) {
        // Compute footprint for reticle scaling
        let selFpW = 1, selFpH = 1;
        if (isHouse && e.properties.house) {
          selFpW = e.properties.house.footprintW || 1;
          selFpH = e.properties.house.footprintH || 1;
        } else if (isLeaderHouse || e.properties.leaderHouse) {
          selFpW = 3; selFpH = 3;
        } else if (isWarehouse || isSlaughterhouse || isKitchen || isArtisanHut) {
          selFpW = 2; selFpH = 2;
        }

        const isTileAligned = isTree || isHouse || isLeaderHouse || isWall || isCactus || isWarehouse || isSlaughterhouse || isKitchen || isArtisanHut || isWell || isCampfire || isRoad;

        selectedPos = {
          x: isTileAligned ? Math.floor(e.x) + selFpW * 0.5 : pushing ? renderX : e.x,
          y: surfaceH + 0.02,
          z: isTileAligned ? Math.floor(e.y) + selFpH * 0.5 : pushing ? renderY : e.y,
          fpW: selFpW,
          fpH: selFpH
        };
      }
      if(profileCitizenStart){profileCitizenClass+=profileAfterClass-profileCitizenStart;profileCitizenSurface+=profileAfterSurface-profileAfterClass;profileCitizenBody+=performance.now()-profileAfterSurface;}
    }

    // --- RENDER UNSTARTED CLAN HOUSE PLOTS (STAGE 0: PEGS & BOUNDARY STRINGS) ---
    const profileEntityLoop = this.profileFrame ? performance.now() : 0;
    if (clanGroups.size > 0 && pegsCount < 400) {
      for (const group of clanGroups.values()) {
        if (!group || !group.claimedZones) continue;
        const bpTiles = getClanBlueprintTiles(group);
        for (let b = 0; b < bpTiles.length; b++) {
          const bp = bpTiles[b];
          if (bp.type === "house" && pegsCount < 400) {
            if (bp.x >= this.renderedMinTx && bp.x <= this.renderedMaxTx &&
                bp.y >= this.renderedMinTy && bp.y <= this.renderedMaxTy) {
              const tileKey = `${bp.x}_${bp.y}`;
              if (!occupiedHouseTiles.has(tileKey)) {
                if (knownZones) {
                  const zk = `${Math.floor(bp.x / zoneSz)}_${Math.floor(bp.y / zoneSz)}`;
                  if (!knownZones.has(zk)) continue;
                }
                const bpH = this.getTileSurfaceHeight(map, bp.x, bp.y);
                const houseRot = (((Math.imul(Math.floor(bp.x) ^ Math.imul(Math.floor(bp.y), 32452843), 8253729) >>> 0) % 4)) * (Math.PI / 2);
                mMatrix.makeRotationY(houseRot);
                mMatrix.setPosition(bp.x + 0.5, bpH, bp.y + 0.5);
                this.instHousePegs.setMatrixAt(pegsCount++, mMatrix);
                occupiedHouseTiles.add(tileKey);
              }
            }
          }
        }
      }
    }

    // Resolve the cursor tile once; the actual cursor illumination joins the
    // same point-light pool and uses the same warm falloff as a street lamp.
    let cursorTile=null,lightIdx=0;
    if(!this.isPerspectiveActive()&&this.mouseX!==undefined&&this.mouseY!==undefined){
      const camera=this.camera,cache=this.mouseLightTerrainCache,valid=cache&&cache.x===this.mouseX&&cache.y===this.mouseY&&cache.map===map&&cache.cameraX===camera.position.x&&cache.cameraY===camera.position.y&&cache.cameraZ===camera.position.z&&cache.cameraRX===camera.rotation.x&&cache.cameraRY===camera.rotation.y&&cache.zoom===this.zoom;
      cursorTile=valid?cache.tile:this.getTileAtScreen(this.mouseX,this.mouseY,world);
      if(!valid)this.mouseLightTerrainCache={x:this.mouseX,y:this.mouseY,map,cameraX:camera.position.x,cameraY:camera.position.y,cameraZ:camera.position.z,cameraRX:camera.rotation.x,cameraRY:camera.rotation.y,zoom:this.zoom,tile:cursorTile};
    }
    const cursorLightActive=!!cursorTile&&nightGlow>.015;
    this.cursorSpotlight.visible=cursorLightActive;
    if(cursorLightActive){
      const x=cursorTile.exactX!==undefined?cursorTile.exactX:cursorTile.x+.5,z=cursorTile.exactZ!==undefined?cursorTile.exactZ:cursorTile.y+.5,sH=cursorTile.exactY!==undefined?cursorTile.exactY:this.getSurfaceElevation(map,cursorTile.x,cursorTile.y);
      this.camera.getWorldDirection(this.cursorLightAxis);
      const city=this.cityDevelopment?.city,cache=this._cursorRoofCache;
      if(!cache||cache.city!==city||cache.revision!==city?.structureRevision||cache.terrainRevision!==this.currentWorldRevision){
        let top=0;
        for(const b of city?.buildings||[]){
          if(!b.entity||b.entity.destroyed||b.officeTenantOf)continue;
          const base=b.terrain?.base??this.getSurfaceElevation(map,b.entity.x,b.entity.y);
          top=Math.max(top,base+Math.max(1,b.floors||1)*CITY_FLOOR_HEIGHT+3);
        }
        this._cursorRoofCache={city,revision:city?.structureRevision,terrainRevision:this.currentWorldRevision,top};
      }
      const light=cursorLightPlacement(x,sH,z,this.cursorLightAxis,this._cursorRoofCache.top);
      this.cursorSpotlight.position.set(light.x,light.y,light.z);this.cursorSpotlightTarget.position.set(x,sH,z);
      this.cursorSpotlight.distance=light.distance;this.cursorSpotlight.angle=light.angle;this.cursorSpotlight.intensity=nightGlow*light.intensity;
    }else this.cursorSpotlight.intensity=0;
    if (nightGlow > 0.02) {
      let candidateCount = 0;
      const focusX = (this.selectedEntityId > 0 && selectedPos) ? selectedPos.x : this.camX;
      const focusY = (this.selectedEntityId > 0 && selectedPos) ? selectedPos.z : this.camY;
      let maxPool = this.lightCandidatesPool.length;

      // City lamps fill the bounded night-light pool directly.
      const cityLights=this.cityNightLights||[];
      const cityLightCount=Math.min(cityLights.length,this.maxNightLights);
      const selectedCityLights=cityLightCount===cityLights.length?cityLights:cityLights.slice().sort((a,b)=>a.distSq-b.distSq||a.priority-b.priority).slice(0,cityLightCount);
      for(let i=0;i<selectedCityLights.length&&candidateCount<maxPool;i++){
        const source=selectedCityLights[i],c=this.lightCandidatesPool[candidateCount++];
        c.x=source.x;c.y=source.y;c.z=source.z;c.color=source.color;c.distance=source.distance;c.decay=source.decay;c.intensity=source.intensity;c.priority=source.priority;c.distSq=source.distSq;
      }

      for (let i = 0; i < visibleEntities.length && candidateCount < maxPool; i++) {
        const e = visibleEntities[i];
        if (!e || e.destroyed) continue;

        const isPersp = this.isPerspectiveActive();
        const sz = currentZoneSize || 8;

        // 1. Standing Furniture Torches on Ground
        const isStandingTorch = !!e.properties?.torch;
        if (isStandingTorch && e.properties?.torch?.isLit !== false && (e.properties?.torch?.fuel || 0) > 0) {
          const sH = this.getSurfaceElevation(map, e.x + 0.5, e.y + 0.5);
          const dx = (e.x + 0.5) - focusX;
          const dy = (e.y + 0.5) - focusY;
          if (candidateCount < maxPool) {
            const c = this.lightCandidatesPool[candidateCount++];
            c.x = e.x + 0.5;
            c.y = sH + 1.20;
            c.z = e.y + 0.5;
            c.color = 0xffa040;
            c.distance = isPersp ? 18.0 : Math.max(2.5, sz * 0.38);
            c.decay = isPersp ? 1.15 : 1.4;
            c.intensity = isPersp ? nightGlow * 2.4 : nightGlow * 1.8;
            c.priority = 1; // Top priority for placed torches
            c.distSq = dx * dx + dy * dy;
          }
          continue;
        }

        // 2. Wood Campfire (Warm Radiant Firelight with atmospheric reach and balanced brightness)
        const isCampfire = !!e.properties?.campfire;
        if (isCampfire && e.properties?.campfire?.isLit && (e.properties?.campfire?.fuel || 0) > 0) {
          const sH = this.getSurfaceElevation(map, e.x + 0.5, e.y + 0.5);
          const dx = (e.x + 0.5) - focusX;
          const dy = (e.y + 0.5) - focusY;
          if (candidateCount < maxPool) {
            const c = this.lightCandidatesPool[candidateCount++];
            c.x = e.x + 0.5;
            c.y = sH + 0.50;
            c.z = e.y + 0.5;
            c.color = 0xff7b18;
            c.distance = isPersp ? 34.0 : Math.max(8.0, sz * 1.45);
            c.decay = isPersp ? 1.0 : 1.0;
            c.intensity = isPersp ? nightGlow * 6.8 : nightGlow * 6.5;
            c.priority = 0; // Highest priority for central campfires
            c.distSq = dx * dx + dy * dy;
          }
          continue;
        }

        // 3. Torches Carried by Intelligent Creatures
        const isIntelligent = !!e.properties?.brain || !!e.properties?.group_member || !!e.properties?.citizen;
        if (isIntelligent && !e.properties?.citizen?.indoorLocation) {
          if (hasOutdoorTorch(e)) {
            const sH = this.getSurfaceElevation(map, e.x, e.y);
            const dx = e.x - focusX;
            const dy = e.y - focusY;
            if (candidateCount < maxPool) {
              const c = this.lightCandidatesPool[candidateCount++];
              c.x = e.x;
              c.y = sH + 0.95;
              c.z = e.y;
              c.color = 0xffaa44;
              c.distance = isPersp ? 16.0 : Math.max(2.2, sz * 0.32);
              c.decay = isPersp ? 1.2 : 1.5;
              c.intensity = isPersp ? nightGlow * 2.2 : nightGlow * 1.6;
              c.priority = e.id === this.selectedEntityId ? 0 : 2;
              c.distSq = dx * dx + dy * dy;
            }
          }
          continue;
        }

        // 4. Wall Torches / Watchtower Torch Brackets
        const isWall = e.properties?.structure && !e.properties?.house && !e.properties?.door && !!e.properties?.torch;
        if (isWall) {
          const sH = this.getTileSurfaceHeight(map, Math.floor(e.x), Math.floor(e.y), 1, 1);
          const dx = (e.x + 0.5) - focusX;
          const dy = (e.y + 0.5) - focusY;
          if (candidateCount < maxPool) {
            const c = this.lightCandidatesPool[candidateCount++];
            c.x = e.x + 0.5;
            c.y = sH + 1.60;
            c.z = e.y + 0.5;
            c.color = 0xffb555;
            c.distance = isPersp ? 20.0 : 10.0;
            c.decay = isPersp ? 1.2 : 1.6;
            c.intensity = isPersp ? nightGlow * 2.6 : nightGlow * 2.0;
            c.priority = 3;
            c.distSq = dx * dx + dy * dy;
          }
          continue;
        }

      }

      // Sort candidate lights in-place up to candidateCount
      const activeCandidates = this.lightCandidatesPool.slice(0, candidateCount);
      activeCandidates.sort((a, b) => {
        if (a.priority !== b.priority) return a.priority - b.priority;
        return a.distSq - b.distSq;
      });

      for (let i = 0; i < activeCandidates.length && lightIdx < this.maxNightLights; i++) {
        const c = activeCandidates[i];
        const pl = this.nightLightPool[lightIdx];
        pl.color.setHex(c.color);
        pl.distance = c.distance;
        pl.decay = c.decay;
        pl.intensity = c.intensity;
        pl.position.set(c.x, c.y, c.z);
        pl.visible = true;
        lightIdx++;
      }
    }

    // Turn off unused lights in pool
    while (lightIdx < this.maxNightLights) {
      const pl = this.nightLightPool[lightIdx++];
      pl.intensity = 0;
      pl.visible = false;
    }

    if (shouldUpdateStaticInstances) {
      this.botanicalTrees?.end();this.wildCrops?.end();
      // Flush Instanced Counts to GPU
      this.instOakTrunks.count = oakCount;
      this.instOakTrunks.instanceMatrix.needsUpdate = true;
    this.instOakLeaves.count = oakCount;
    this.instOakLeaves.instanceMatrix.needsUpdate = true;
    if (this.instOakLeaves.instanceColor) this.instOakLeaves.instanceColor.needsUpdate = true;
    const commitInst=(mesh,count,withColor=false)=>{mesh.count=count;mesh.visible=count>0;if(count>0){mesh.instanceMatrix.needsUpdate=true;if(withColor&&mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}};
    const skipMobileOrnaments = this.mobilePerformanceMode && !perspectiveActive;
    commitInst(this.instTropicalTreeBlooms,skipMobileOrnaments?0:tropicalTreeBloomCount,true);
    commitInst(this.instPalmTrunks,palmCount);
    commitInst(this.instPalmFronds,palmFrondCount);
    commitInst(this.instTravellerPalms,travellerPalmCount);
    commitInst(this.instFanPalmFronds,fanPalmCount);
    commitInst(this.instTropicalFruits,skipMobileOrnaments?0:tropicalFruitCount,true);
    for(const [mesh,count]of [[this.instBananaStems,bananaCount],[this.instBananaLeaves,bananaCount],[this.instBananaFruits,skipMobileOrnaments?0:bananaFruitCount]])commitInst(mesh,count,true);
    for(const [mesh,count]of [[this.instPapayaTrunks,papayaCount],[this.instPapayaLeaves,papayaCount],[this.instPapayaFruits,skipMobileOrnaments?0:papayaFruitCount]])commitInst(mesh,count,true);
    for(const [mesh,count]of [[this.instBroadLeafPlants,broadLeafCount],[this.instTropicalFoliage,tropicalFoliageCount],[this.instTropicalFlowerStems,tropicalFlowerCount],[this.instTropicalFlowerHeads,skipMobileOrnaments?0:tropicalFlowerCount],[this.instWaterLilyPads,waterLilyCount],[this.instWaterLilyFlowers,skipMobileOrnaments?0:waterLilyCount]])commitInst(mesh,count,true);

    commitInst(this.instPineTrunks,pineCount);
    commitInst(this.instPineLeaves,pineCount);
    commitInst(this.instCherryTrunks,cherryCount);
    commitInst(this.instCherryLeaves,cherryCount);
    commitInst(this.instBirchTrunks,birchCount);
    commitInst(this.instBirchLeaves,birchCount);
    commitInst(this.instMapleTrunks,mapleCount);
    commitInst(this.instMapleLeaves,mapleCount);
    commitInst(this.instBerryBushes,berryBushCount);
    commitInst(this.instBerryOrnaments,skipMobileOrnaments?0:berryBushCount);
    commitInst(this.instRoseBushes,roseBushCount);
    commitInst(this.instRoseFlowers,skipMobileOrnaments?0:roseBushCount,true);
    commitInst(this.instCacti,cactusCount);
    commitInst(this.instWoodLogs,woodLogCount);
    commitInst(this.instStoneItems,stoneItemCount);
    commitInst(this.instWalls,wallCount);
    commitInst(this.instWoodWalls,woodWallCount);
    commitInst(this.instMixedWalls,mixedWallCount);
    commitInst(this.instBoneWalls,boneWallCount);
    commitInst(this.instWallsStage1,wallStage1Count);
    commitInst(this.instGatesClosed,gateClosedCount);
    commitInst(this.instGatesOpen,gateOpenCount);
    commitInst(this.instGatesStage1,gateStage1Count);
    for (let w = 0; w < 2; w++) {
      commitInst(this.instWarehouseWalls[w],warehouseCounts[w]);
      commitInst(this.instWarehouseRoofs[w],warehouseCounts[w],true);
    }

    for (let s = 0; s < 2; s++) {
      commitInst(this.instSlaughterhouseWalls[s], slaughterhouseCounts[s]);
      commitInst(this.instSlaughterhouseRoofs[s], slaughterhouseCounts[s], true);
    }

    for (let k = 0; k < 2; k++) {
      commitInst(this.instKitchenWalls[k], kitchenCounts[k]);
      commitInst(this.instKitchenRoofs[k], kitchenCounts[k], true);
    }

    commitInst(this.instWaterWellBase, waterWellCount);
    commitInst(this.instWaterWellWood, waterWellCount);
    commitInst(this.instWaterWellRoof, waterWellCount, true);

    for (let h = 0; h < this.instHouseWallVariants.length; h++) {
      commitInst(this.instHouseWallVariants[h], houseVariantCounts[h]);
      commitInst(this.instHouseRoofVariants[h], houseVariantCounts[h], true);
    }

    for (let l = 0; l < 7; l++) {
      commitInst(this.instLeaderHouseWallVariants[l], leaderVariantCounts[l]);
      commitInst(this.instLeaderHouseRoofVariants[l], leaderVariantCounts[l], true);
    }

    commitInst(this.instHouseWalls, houseCount);
    commitInst(this.instHouseRoofs, houseCount);
    commitInst(this.instHousePegs, pegsCount);
    commitInst(this.instHouseStage1, stage1Count);
    commitInst(this.instHouseStage2, stage2Count);
    commitInst(this.instHouseStage3, stage3Count);
    commitInst(this.instTorches, torchCount);
    commitInst(this.instTorchesUnlit, torchUnlitCount);
    commitInst(this.instTorchFlames, torchFlameCount);
    commitInst(this.instWoodCampfires, woodCampfireCount);
    commitInst(this.instCampfireFlames, campfireFlameCount);
    commitInst(this.instRoads, roadCount);
    commitInst(this.instRoadSnaps, roadSnapCount);
    commitInst(this.instWaterPlatforms, waterPlatformCount);

    this.lastInstCamTileX = curCamTileX;
    this.lastInstCamTileY = curCamTileY;
    this.lastInstZoom = this.zoom;
    this._lastInstWorldRev = world.revision ?? 0;
    this._lastInstStructureRev = this.cityDevelopment?.city?.structureRevision ?? 0;
    this._lastInstStaticCount = staticSeenCount;
    this._lastInstIsNight = staticIsNight;
    this._lastInstIsPersp = isPersp;
    this._lastCompactTrees = compactTrees;
    this._forceInstUpdate = false;
  } else if (staticSeenCount !== (this._lastInstStaticCount ?? -1)) {
    this._forceInstUpdate = true;
  }
    this.lastInstVisibleCount = visibleEntities.length;

    this.cityCitizenBatches.end();
    this.cityCitizenModels.end();
    this.cityAnimalModels.end();
    syncBirdNests(THREE,this,this.cityDevelopment?.city?.fauna,map);
    syncCombatStains(THREE,this,this.cityDevelopment?.city,map);
    syncSubstanceSmoke(THREE,this,this.cityDevelopment?.city,time);
    syncConstructionDust(THREE,this,this.cityDevelopment,time,false);
    // Clean inactive dynamic billboards
    for (const [id, spr] of this.entitySprites.entries()) {
      if (!activeIds.has(id)) {
        this.entityGroup.remove(spr);
        this.entitySprites.delete(id);
      }
    }

    // Clean inactive floating UI icons & house flags
    for (const [key, spr] of this.floatingUiSprites.entries()) {
      if (!activeUiIds.has(key)) {
        this.floatingUiGroup.remove(spr);
        if (spr.userData?.ownedOverheadMaterial) spr.material?.dispose();
        this.floatingUiSprites.delete(key);
      }
    }

    // Update Claimed Territory 3D Overlay
    this.rebuildTerritoryOverlayIfNeeded(world, clanGroups, visualizedGroupId);

    // Update 3D Atmosphere Clouds (Visible in 1P & 3P modes during daytime, and at high altitude zoom in isometric)
    if (this.cloudMesh && this.cloudMat) {
      const isNightTime = (world?.clock) ? (world.clock.hour < 5 || world.clock.hour >= 20) : false;
      if (!isNightTime && this.isPerspectiveActive()) {
        this.cloudMesh.visible = true;
        this.cloudMesh.position.set(this.camX, 42.0, this.camY);
        this.cloudMat.uniforms.uTime.value = performance.now() * 0.001;
        const fade = this.isPerspectiveActive() ? 0.95 : Math.min(1.0, (0.38 - this.zoom) / 0.18);
        this.cloudMat.uniforms.uFade.value = fade;
        this.cloudMat.uniforms.uSunColor.value.copy(this.sunLight.color);
        this.cloudMat.uniforms.uAmbColor.value.copy(this.ambientLight.color);
      } else {
        this.cloudMesh.visible = false;
      }
    }


    syncCityFavoriteMarkers(this,THREE,this.cityDevelopment?.city,world);

    // Draw WebGL Frame with Depth of Field & Chromatic Aberration in Perspective Modes
    const profilePrepared = this.profileFrame ? performance.now() : 0;
    if (!(this.mobilePerformanceMode && this.graphicOptions?.dust === false)) {
      this.terrainTracks.update(this.renderer,world,entities,dt*effectiveSpeed,this.cityCitizenModels,citizenRenderOffsets,this,this.cityDevelopment?.city);
    } else {
      this.terrainTracks.ensureWorld(this.renderer,world);
      this.terrainTracks.flushErases(this.renderer,this.cityDevelopment?.city);
    }
    syncMovementDust(THREE,this,world,entities,citizenRenderOffsets,dt*effectiveSpeed,this.graphicOptions?.dust!==false);
    const activeCam = this.isPerspectiveActive() ? this.fpCamera : this.camera;
    const simCity=this.cityDevelopment?.city;
    this.syncGrassFieldTexture(world, simCity);
    const blockerRev=`${simCity?.structureRevision||0}:${simCity?.buildings?.length||0}:${world?.revision||0}`;
    if(!this._lightBlockersCache||this._lightBlockersCache.rev!==blockerRev){
      const blockers=[];
      for(const b of simCity?.buildings||[]){
        if(b.entity.destroyed||b.constructionKind==='open-air'||b.type==='quarry')continue;
        const x=b.entity.x,z=b.entity.y,base=b.terrain?.base??this.getSurfaceElevation(map,x,z);
        blockers.push({min:[x,base,z],max:[x+b.width,base+(b.floors||1)*CITY_FLOOR_HEIGHT,z+b.depth]});
      }
      this._lightBlockersCache={rev:blockerRev,blockers};
    }
    const sceneRev=`${this.scene.children.length}:${this.cityMeshVisualRevision||0}:${simCity?.structureRevision||0}:${this.terrainChunks?.size||0}`;
    this.nightLighting?.update(this.nightLightPool,activeCam,this.scene,this._lightBlockersCache.blockers,blockerRev,sceneRev);
    const shadowNow=performance.now(),shadowCameraDx=this.camX-this._lastShadowRefreshCamX,shadowCameraDy=this.camY-this._lastShadowRefreshCamY;
    this._shadowFramesSinceRefresh++;
    // A time-only cadence can refresh every single frame when rendering itself
    // takes longer than the interval. Keep normal one-second updates, but
    // require a dozen frames between passes on a slow device; a substantial
    // camera move still refreshes the map immediately.
    const shadowCameraMoved=!Number.isFinite(this._lastShadowRefreshCamX)||shadowCameraDx*shadowCameraDx+shadowCameraDy*shadowCameraDy>=9;
    const watercraftShadowReady=this.watercraftShadowDirty&&shadowNow-this._lastShadowRefreshAt>=250&&this._shadowFramesSinceRefresh>=4;
    if(this.shadowsEnabled&&(watercraftShadowReady||shadowCameraMoved||shadowNow-this._lastShadowRefreshAt>=1000&&this._shadowFramesSinceRefresh>=12)){
      this.renderer.shadowMap.needsUpdate=true;this.watercraftShadowDirty=false;this._lastShadowRefreshAt=shadowNow;this._shadowFramesSinceRefresh=0;this._lastShadowRefreshCamX=this.camX;this._lastShadowRefreshCamY=this.camY;
    }
    const dofOpt=this.graphicOptions?.dofStrength||"HIGH";
    const dofRequested=['LOW','MED','HIGH'].includes(dofOpt);
    const chromaRequested=this.graphicOptions?.chroma!==false;
    const colorAdjustmentRequested=(this.graphicOptions?.brightness??1)!==1||(this.graphicOptions?.contrast??1)!==1;
    const postProcessingRequested=dofRequested||chromaRequested||colorAdjustmentRequested;
    if ((this.isPerspectiveActive() && this.postEffectsEnabled && this.renderTarget && postProcessingRequested)) {
      const postBayerActive=!!(this.isThirdPersonActive?.() ||
        (this.isFirstPersonActive?.() && this.fpEntityId == null));
      retroDitherPostUniform.value=postBayerActive?1:0;
      this.renderer.setRenderTarget(this.renderTarget);
      this.selectionOutline.setResolution(this.renderTarget.width, this.renderTarget.height);
      this.renderer.render(this.scene, activeCam);
      this.renderer.setRenderTarget(this.pixelPresentationEnabled ? this.presentationTarget : null);
      this.postMaterial.uniforms.tDiffuse.value = this.renderTarget.texture;
      this.postMaterial.uniforms.uBayerEnabled.value=postBayerActive?1:0;

      let dofVal = 0.0;
      const dofEnabledForView=this.isPerspectiveActive()&&this.postEffectsEnabled;
      if (dofEnabledForView && dofOpt === "LOW") dofVal = 0.85;
      else if (dofEnabledForView && dofOpt === "MED") dofVal = 1.45;
      else if (dofEnabledForView && dofOpt === "HIGH") dofVal = this.isFirstPersonActive() ? 2.1 : 1.35;
      this.postMaterial.uniforms.uDofStrength.value = dofVal;

      this.postMaterial.uniforms.uChroma.value = dofEnabledForView && this.graphicOptions?.chroma !== false ? 1.0 : 0.0;

      // Screen-space ambient occlusion created visible bands in close perspective views.
      this.postMaterial.uniforms.uAoEnabled.value=0;
      this.postMaterial.uniforms.uAoIntensity.value=0;
      this.postMaterial.uniforms.uBrightness.value = this.postEffectsEnabled && (typeof this.graphicOptions?.brightness === "number") ? this.graphicOptions.brightness : 1.0;
      this.postMaterial.uniforms.uContrast.value = this.postEffectsEnabled && (typeof this.graphicOptions?.contrast === "number") ? this.graphicOptions.contrast : 1.0;
      this.postMaterial.uniforms.uSaturation.value = 1.0;
      this.postMaterial.uniforms.uAlpha.value = (typeof this.graphicOptions?.alpha === "number") ? this.graphicOptions.alpha : 1.0;
      this.postMaterial.uniforms.uCameraNear.value = activeCam.near || 0.05;
      this.postMaterial.uniforms.uCameraFar.value = activeCam.far || 800.0;
      this.postMaterial.uniforms.uResolution.value.set(
        Math.max(160, Math.floor(this.width * this.scaleFactor)),
        Math.max(120, Math.floor(this.height * this.scaleFactor))
      );

      this.renderer.render(this.postScene, this.postCamera);
    } else {
      retroDitherPostUniform.value=0;
      this.postMaterial.uniforms.uBayerEnabled.value=0;
      this.renderer.setRenderTarget(this.pixelPresentationEnabled ? this.presentationTarget : null);
      if (this.pixelPresentationEnabled && this.presentationTarget) {
        this.selectionOutline.setResolution(this.presentationTarget.width, this.presentationTarget.height);
      } else {
        const db = this.renderer.getDrawingBufferSize(this._outlineResVec);
        this.selectionOutline.setResolution(db.x, db.y);
      }
      this.renderer.render(this.scene, activeCam);
    }
    bindClothingPhotoCapture(this,THREE,simCity,activeCam);
    this.presentPixels();
    if (this.profileFrame) this.frameProfile = {terrain:profileTerrain-profileStart,city:profileCity-profileTerrain,entities:profilePrepared-profileCity,entityLoop:profileEntityLoop-profileCity,entityRest:profilePrepared-profileEntityLoop,citizenDetails:profileCitizenDetails,citizenClass:profileCitizenDetails?profileCitizenClass:null,citizenSurface:profileCitizenDetails?profileCitizenSurface:null,citizenBody:profileCitizenDetails?profileCitizenBody:null,webgl:performance.now()-profilePrepared};
  }

  projectWorldToScreen(worldX, worldY, elevation = 0) {
    const activeCam = this.isPerspectiveActive() ? this.fpCamera : this.camera;
    if (!activeCam) return null;
    const v = new THREE.Vector3(worldX, elevation, worldY);
    v.project(activeCam);
    const sw = (typeof CANVAS_WIDTH !== "undefined" && CANVAS_WIDTH > 0) ? CANVAS_WIDTH : (this.width || 800);
    const sh = (typeof CANVAS_HEIGHT !== "undefined" && CANVAS_HEIGHT > 0) ? CANVAS_HEIGHT : (this.height || 600);
    const sx = (v.x * 0.5 + 0.5) * sw;
    const sy = (-(v.y * 0.5) + 0.5) * sh;
    return {
      x: sx,
      y: sy,
      visible: v.z < 1.0 && sx >= -100 && sx <= sw + 100 && sy >= -100 && sy <= sh + 100
    };
  }

  cityEventEffectScenePoint(location,point){
    if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y))return null;
    const city=this.cityDevelopment?.city,building=city?.building(location?.buildingId);
    if(!building||building.entity?.destroyed)return null;
    const unit=location.unitId?city.units?.get(location.unitId):null;
    const floor=location.floor??unit?.z??0,z=point.z??floor*CITY_FLOOR_HEIGHT;
    const at={x:point.x,y:point.y,z},room={...location,floor,roomType:location.roomType??unit?.roomType};
    if(!indoorCitizenVisibleFromOutside(this,room,at))return null;
    const ground=this.currentMap?this.getSurfaceElevation(this.currentMap,at.x,at.y):0;
    const shell=this.cityMeshes?.get(building.officeTenantOf??building.entity.id);
    const graded=buildingLotHeight(this.currentWorld,Math.floor(building.entity.x),Math.floor(building.entity.y))!==null;
    const base=citizenBuildingSurfaceHeight(building,room,at,ground,shell?.position.y??building.terrain?.base,graded);
    return {x:at.x,y:at.y,height:base-ground+z};
  }

  citizenVisibleInView(worldX,worldY,elevation=0){
    const camera=this.isPerspectiveActive()?this.fpCamera:this.camera;
    if(!camera)return true;
    const point=this.citizenViewProjection.set(worldX,elevation,worldY).project(camera),sw=(typeof CANVAS_WIDTH!=="undefined"&&CANVAS_WIDTH>0)?CANVAS_WIDTH:(this.width||800),sh=(typeof CANVAS_HEIGHT!=="undefined"&&CANVAS_HEIGHT>0)?CANVAS_HEIGHT:(this.height||600),sx=(point.x*.5+.5)*sw,sy=(-point.y*.5+.5)*sh;
    return point.z>=-1&&point.z<=1&&sx>=-100&&sx<=sw+100&&sy>=-100&&sy<=sh+100;
  }

  resize(w, h) {
    this.width = w;
    this.height = h;
    this.updateRendererResolution();

    const aspect = w / h;
    const viewSize = 28 / this.zoom;
    this.camera.left = -viewSize * aspect;
    this.camera.right = viewSize * aspect;
    this.camera.top = viewSize;
    this.camera.bottom = -viewSize;
    this.camera.updateProjectionMatrix();
    this.lastBuiltCamTileX = -9999;
  }
}
