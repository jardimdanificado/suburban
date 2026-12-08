import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isDirtRoad,dirtRoadGround,permanentRoadContacts} from '../js/dirt_road_visuals.js';
import {GrassWear,GRASS_TRACK_LIFE,SandCarry,TerrainTracks,createTerrainTrackUniforms,TERRAIN_TRACK_GLSL} from '../js/terrain_tracks.js';
import {TILE_FLOOR,TILE_HILL,TILE_SAND,TILE_ROAD_GRASS,TILE_ROAD_HILL,TILE_ROAD_SAND,TILE_ROAD_GRASS_STONE,TILE_WATER} from '../js/world_gen.js';
const stamp={x:1,z:1.5,width:.2,length:.22,angle:0,kind:-1};

test('dirt roads use their natural ground while paved roads keep their material',()=>{
  for(const [road,ground] of [[TILE_ROAD_GRASS,TILE_FLOOR],[TILE_ROAD_HILL,TILE_HILL],[TILE_ROAD_SAND,TILE_SAND]]){
    assert(isDirtRoad(road));assert.equal(dirtRoadGround(road),ground);
  }
  for(const tile of [TILE_FLOOR,TILE_ROAD_GRASS_STONE,TILE_WATER]){assert(!isDirtRoad(tile));assert.equal(dirtRoadGround(tile),tile);}
  const source=readFileSync(new URL('../js/renderer_3d.js',import.meta.url),'utf8');
  const start=source.indexOf('const visualType=dirtRoadGround(tType)'),end=source.indexOf('const bucket = tileMeshBuckets',start);
  assert(start>0&&end>start);
  const choose=new Function('dirtRoadGround','farmSurfaceTile','FARM_TILES','shouldRenderTerrainSprite','terrainTextureCategory','terrainTextureHash','tType','TILE_SAND',`
    const tx=1,ty=1,isSidewalk=false,isTreeSidewalk=false,detailBand=0;
    ${source.slice(start,end)}return {visualType,bucketKey};`);
  for(const [road,ground] of [[TILE_ROAD_GRASS,TILE_FLOOR],[TILE_ROAD_HILL,TILE_HILL],[TILE_ROAD_SAND,TILE_SAND]]){
    const selection=choose.call({_farmSoilCells:new Set()},dirtRoadGround,tile=>tile,new Set(),()=>false,()=>null,()=>0,road,TILE_SAND);
    assert.equal(selection.visualType,ground);assert.equal(selection.bucketKey,ground===TILE_SAND?'sandClean':ground);
  }
});

test('permanent contacts and residue stop at dirt-road borders',()=>{
  const world={width:4,height:4,getTile:x=>x===1?TILE_ROAD_GRASS:TILE_FLOOR};
  const marks=permanentRoadContacts([stamp,{...stamp,deposit:-.5}],world);
  assert.equal(marks.length,2);assert.deepEqual(marks[0].clip,[1,1,2,2]);assert.equal(marks[1].deposit,-.5);
  assert.deepEqual(permanentRoadContacts([stamp],{...world,getTile:()=>TILE_ROAD_GRASS_STONE}),[]);
  for(const tile of [TILE_ROAD_GRASS,TILE_ROAD_HILL,TILE_ROAD_SAND])assert(permanentRoadContacts([stamp],{...world,getTile:()=>tile}).length>0);
});

test('only trampled parts of dirt roads remain bare; natural grass still regrows and paving clears CPU wear',()=>{
  let road=TILE_ROAD_GRASS;
  const world={width:4,height:4,getTile:x=>x===1?road:TILE_FLOOR},wear=new GrassWear();
  assert.equal(wear.strength(1.03125,1.46875,world,0),0);
  wear.record([stamp],world,0);
  assert.equal(wear.strength(1.03125,1.46875,world,10000),1);
  assert.equal(wear.strength(.96875,1.46875,world,GRASS_TRACK_LIFE),0);
  assert.equal(wear.strength(1.8,1.8,world,10000),0);
  wear.prune(10000,1000,world);assert(wear.cells.size>0);
  road=TILE_ROAD_GRASS_STONE;wear.prune(10000,1000,world);assert.equal(wear.cells.size,0);
});

test('sand from imaginary roads still transfers to shoes',()=>{
  const carry=new SandCarry(),entity={},world={width:4,height:4,getTile:x=>x===0?TILE_ROAD_SAND:TILE_ROAD_GRASS_STONE};
  carry.contacts(entity,[{...stamp,x:.5}],world);
  const marks=carry.contacts(entity,[{...stamp,x:1.1},{...stamp,x:1.3},{...stamp,x:1.5}],world);
  assert(marks.length>0);assert(marks.every(mark=>mark.deposit>0));
});

test('permanent contacts and residues use ordered codes without erasing earlier deposits',()=>{
  class Attribute{constructor(array,itemSize){Object.assign(this,{array,itemSize});}setUsage(){return this;}setXYZW(i,...v){this.array.set(v,i*4);}setXY(i,...v){this.array.set(v,i*2);}setX(i,v){this.array[i]=v;}}
  class Geometry{constructor(){this.attributes={};}setAttribute(k,v){this.attributes[k]=v;}getAttribute(k){return this.attributes[k];}setIndex(){}dispose(){}}
  class Scene{add(){}remove(){}}
  class Color{clone(){return this;}}
  class Target{constructor(width,height,options){Object.assign(this,{width,height,options,texture:{}});}clone(){return new Target(this.width,this.height,this.options);}dispose(){this.disposed=true;}}
  class Vector{set(){}}
  const THREE={DataTexture:class{},Vector2:Vector,Scene,Camera:class{},Color,ShaderMaterial:class{constructor(options){Object.assign(this,options);}},WebGLRenderTarget:Target,
    InstancedBufferGeometry:Geometry,Float32BufferAttribute:Attribute,InstancedBufferAttribute:Attribute,Mesh:class{constructor(geometry,material){Object.assign(this,{geometry,material});}},RedFormat:'red',RGBAFormat:'rgba',NoBlending:0,CustomBlending:5,MaxEquation:104};
  const passes=[],clears=[],renderer={capabilities:{maxTextureSize:4096,isWebGL2:true},autoClear:true,shadowMap:{autoUpdate:true,needsUpdate:false},target:null,
    getRenderTarget(){return this.target;},setRenderTarget(target){this.target=target;},getClearColor:()=>new Color(),getClearAlpha:()=>1,setClearColor(){},clear(){clears.push(this.target);},
    readRenderTargetPixels(){throw Error('GPU readback forbidden');},render(){passes.push({target:this.target,pass:tracks.material.uniforms.permanentPass.value,blending:tracks.material.blending});}};
  const world={width:4,height:4,getTile:()=>TILE_ROAD_GRASS},uniforms=createTerrainTrackUniforms(THREE),tracks=new TerrainTracks(THREE,uniforms);
  tracks.ensureWorld(renderer,world);
  assert.equal(tracks.permanentTarget,null,'an untouched road layer stays empty');
  tracks.paint(renderer,[stamp]);tracks.paint(renderer,permanentRoadContacts([stamp],world),tracks.permanentTarget,1);
  const permanent=tracks.permanentTarget;
  assert.equal(permanent.options.format,'red');assert.equal(uniforms.terrainPermanentTrackMap.value,permanent.texture);
  tracks.paint(renderer,[{...stamp,deposit:-.5}]);
  tracks.paint(renderer,permanentRoadContacts([{...stamp,deposit:-.5}],world),permanent,1);
  assert.deepEqual(passes.map(pass=>pass.pass),[0,1,0,1]);assert.equal(passes[1].blending,THREE.CustomBlending);assert.equal(passes[3].blending,THREE.CustomBlending);
  assert(tracks.material.fragmentShader.includes('vDeposit>0.0?.3+.2*vDeposit'));
  assert(tracks.material.fragmentShader.includes('vDeposit<0.0?.6+.14*abs(vDeposit):.2'));
  const expression=tracks.material.fragmentShader.match(/float mark=(.*);/)[1],encode=new Function('vDeposit',`const abs=Math.abs;return ${expression};`);
  assert.equal(encode(0),.2);assert.equal(encode(1),.5);assert.equal(encode(-1),.74);
  assert.equal(Math.max(encode(-.5),encode(0)),encode(-.5),'later footprints cannot erase soil');
  assert.equal(Math.max(encode(1),encode(0)),encode(1),'later footprints cannot erase sand');
  assert.equal(tracks.material.blending,THREE.NoBlending,'temporary stamps retain their original blending');
assert.notEqual(passes[2].target,permanent);
  assert(TERRAIN_TRACK_GLSL.includes('max(step(.1,texture2D(terrainPermanentTrackMap, uv).r),'));
  assert(tracks.material.fragmentShader.includes('greaterThanEqual(vContactWorld,vContactClip.zw)'));
  tracks.permanentRoadTiles.set(5,{x:1,z:1});
  world.getTile=()=>TILE_ROAD_GRASS_STONE;world.revision=1;
  tracks.update(renderer,world,[],.1);
  assert.equal(passes.at(-1).pass,2,'paving removes the old permanent mask');
  assert.equal(tracks.permanentRoadTiles.size,0);
  tracks.paintPaint(renderer,[]);tracks.erasePaint(renderer,[{x:1,y:1}]);
  assert.equal(tracks.paintTarget,null);
  assert.equal(uniforms.terrainPaintMap.value,tracks.empty);
  tracks.paintPaint(renderer,[{...stamp,paintColor:0xff0000}]);
  const paint=tracks.paintTarget;
  assert.equal(uniforms.terrainPaintMap.value,paint.texture);
  assert.equal(paint.width,tracks.target.width);assert.equal(paint.height,tracks.target.height);
  assert.notEqual(paint.texture,tracks.target.texture);assert.equal(passes.at(-1).target,paint);
  tracks.paintPaint(renderer,[stamp]);tracks.erasePaint(renderer,[{x:1,y:1}]);
  assert.equal(passes.at(-1).target,paint);assert.equal(clears.filter(target=>target===paint).length,1);
  assert.equal(renderer.getRenderTarget(),null);assert.equal(renderer.autoClear,true);
  tracks.ensureWorld(renderer,{...world});
  assert(paint.disposed);assert.equal(tracks.paintTarget,null);assert.equal(uniforms.terrainPaintMap.value,tracks.empty);
  tracks.clear();assert(permanent.disposed);assert.equal(uniforms.terrainPermanentTrackMap.value,tracks.empty);
});
