// Atlas storage and contact-buffer comparison, without a GPU or FPS claim.
// Optional argument selects a baseline checkout; use the same script for both.
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {terrainTrackRenderer} from '../tests/helpers/terrain_track_renderer.mjs';
const root=resolve(process.argv[2]||fileURLToPath(new URL('../',import.meta.url)));
const {TerrainTracks,createTerrainTrackUniforms}=await import(pathToFileURL(resolve(root,'js/terrain_tracks.js')).href);
const {TILE_FLOOR,TILE_ROAD_GRASS}=await import(pathToFileURL(resolve(root,'js/world_gen.js')).href);
const scenarios=[];
for(const mode of ['paused','empty','stationary','temporary','paint-only','permanent','all-layers']){
  const f=terrainTrackRenderer(),uniforms=createTerrainTrackUniforms(f.THREE),tracks=new TerrainTracks(f.THREE,uniforms);
  const road=mode==='permanent'||mode==='all-layers',world={width:128,height:128,revision:0,getTile:()=>road?TILE_ROAD_GRASS:TILE_FLOOR};
  const entity={id:1,x:3,y:3,properties:{citizen:{}}};
  const stains=new Map(mode==='paint-only'||mode==='all-layers'?[[1,{scope:'street',kind:'blood',x:4,y:4,radius:.4,amount:1}]]:[]);
  const city={sanitation:{stains,stainRevision:1}},entities=['stationary','temporary','permanent','all-layers'].includes(mode)?[entity]:[];
  for(let i=0;i<120;i++){
    if(['temporary','permanent','all-layers'].includes(mode))entity.y+=.03;
    tracks.update(f.renderer,world,entities,mode==='paused'?0:1/60,null,null,null,city);
  }
  const bytes=t=>t.width*t.height*(t.options.format===f.THREE.RedFormat?1:4);
  const drawPayload=f.draws.map(({target,...draw})=>({...draw,target:{width:target.width,height:target.height,format:target.options.format||f.THREE.RGBAFormat}}));
  scenarios.push({mode,frames:120,allocatedLayers:f.targets.length,colorBytes:f.targets.reduce((n,t)=>n+bytes(t),0),clearCalls:f.clears.length,
    drawCalls:f.draws.length,drawChecksum:createHash('sha256').update(JSON.stringify(drawPayload)).digest('hex'),
    layers:['target','permanentTarget','paintTarget'].filter(k=>tracks[k]).map(k=>({kind:k,width:tracks[k].width,height:tracks[k].height,format:tracks[k].options.format||f.THREE.RGBAFormat}))});
  tracks.clear();if(f.targets.some(t=>!t.disposed))throw Error('Atlas not retired');
}
console.log(JSON.stringify({root,node:process.version,scope:'Real TerrainTracks.update; fake WebGL boundary. Color payload derived from RGBA8/R8 descriptors. Draw hashes cover all submitted contact attributes, destination dimensions/format, blending and pass. No actual VRAM, GPU timing or FPS.',scenarios},null,2));
