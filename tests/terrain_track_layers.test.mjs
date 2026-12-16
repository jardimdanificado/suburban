import test from 'node:test';
import assert from 'node:assert/strict';
import {TerrainTracks,createTerrainTrackUniforms} from '../js/terrain_tracks.js';
import {TILE_FLOOR,TILE_ROAD_GRASS,TILE_ROAD_GRASS_STONE} from '../js/world_gen.js';
import {terrainTrackRenderer} from './helpers/terrain_track_renderer.mjs';

function setup(tile=TILE_FLOOR){
  const fixture=terrainTrackRenderer(),uniforms=createTerrainTrackUniforms(fixture.THREE),tracks=new TerrainTracks(fixture.THREE,uniforms);
  const world={width:128,height:128,revision:0,getTile:()=>tile};
  return {...fixture,uniforms,tracks,world};
}
const contact={x:3,z:3,width:.1,length:.22,angle:0,kind:1};

test('paused and empty running worlds keep all atlas samplers on the empty texture',()=>{
  const f=setup(),empty=f.uniforms.terrainTrackMap.value;
  f.tracks.update(f.renderer,f.world,[],0);
  f.tracks.update(f.renderer,f.world,[],.1);
  assert.equal(f.targets.length,0);assert.equal(f.clears.length,0);assert.equal(f.draws.length,0);
  for(const k of ['terrainTrackMap','terrainPermanentTrackMap','terrainPaintMap'])assert.equal(f.uniforms[k].value,empty);
  assert.deepEqual({...f.uniforms.terrainTrackWorldSize.value},{x:128,y:128});
  assert.deepEqual({...f.uniforms.terrainTrackTexel.value},{x:1/32,y:1/32});
});

test('regular, permanent and paint layers allocate independently at unchanged quality',()=>{
  for(const first of ['regular','permanent','paint']){
    const f=setup(),empty=f.uniforms.terrainTrackMap.value;f.tracks.ensureWorld(f.renderer,f.world);
    const paint=kind=>kind==='paint'?f.tracks.paintPaint(f.renderer,[{...contact,paintColor:0xff0000,paintLoad:.5}]):f.tracks.paint(f.renderer,[contact],kind==='permanent'?f.tracks.permanentTarget:undefined,kind==='permanent'?1:0);
    paint(first);assert.equal(f.targets.length,1);assert.equal(f.clears.length,1);
    const key={regular:'terrainTrackMap',permanent:'terrainPermanentTrackMap',paint:'terrainPaintMap'}[first];
    assert.equal(f.uniforms[key].value,f.targets[0].texture);
    for(const other of ['terrainTrackMap','terrainPermanentTrackMap','terrainPaintMap'].filter(k=>k!==key))assert.equal(f.uniforms[other].value,empty);
    for(const kind of ['regular','permanent','paint'].filter(k=>k!==first))paint(kind);
    assert.equal(f.targets.length,3);
    for(const t of f.targets){assert.equal(t.width,4096);assert.equal(t.height,4096);assert.equal(t.options.depthBuffer,false);assert.equal(t.options.stencilBuffer,false);}
    assert.equal(f.tracks.permanentTarget.options.format,f.THREE.RedFormat);
    const count=f.targets.length;paint(first);assert.equal(f.targets.length,count,'same layer is reused');
    assert.equal(f.renderer.getRenderTarget(),null);assert.equal(f.renderer.getClearAlpha(),.7);assert.equal(f.renderer.getClearColor().value,0x123456);
    assert.equal(f.renderer.autoClear,true);assert.deepEqual(f.renderer.shadowMap,{autoUpdate:true,needsUpdate:true});
  }
});

test('ordinary walking allocates only temporary marks; dirt roads additionally allocate permanent marks and can be paved',()=>{
  for(const tile of [TILE_FLOOR,TILE_ROAD_GRASS]){
    const f=setup(tile),entity={id:1,x:3,y:3,properties:{citizen:{}}};
    f.tracks.update(f.renderer,f.world,[entity],.1);assert.equal(f.targets.length,0,'recording initial position paints nothing');
    entity.y+=.5;f.tracks.update(f.renderer,f.world,[entity],.1);
    assert.equal(f.targets.length,tile===TILE_FLOOR?1:2);
    assert.equal(!!f.tracks.permanentTarget,tile===TILE_ROAD_GRASS);
    if(tile===TILE_ROAD_GRASS){
      const permanent=f.tracks.permanentTarget;f.world.getTile=()=>TILE_ROAD_GRASS_STONE;f.world.revision++;
      f.tracks.update(f.renderer,f.world,[],.1);
      assert.equal(f.draws.at(-1).target,permanent);assert.equal(f.draws.at(-1).pass,2);
      assert.equal(f.tracks.permanentRoadTiles.size,0);assert.equal(f.targets.length,2);
    }
  }
});

for(const [label,properties]of [['footsteps',{citizen:{}}],['wheels',{cityVehicle:{good:'bicicleta'}}]])test(`commercial ground advertisements do not smudge under ${label}`,()=>{
  const run=commercial=>{
    const f=setup(),piece={id:1,commercial,entity:{x:3,y:3},support:{kind:'street-graffiti',surface:'ground',position:{x:3,y:3},width:2,height:2},color:0x3570ad},
      city={justice:{art:[piece]}},entity={id:2,x:3,y:3,properties};
    f.tracks.update(f.renderer,f.world,[entity],.1,null,null,null,city);
    entity.y=3.25;f.tracks.update(f.renderer,f.world,[entity],.1,null,null,null,city);
    const firstWear=piece.wearProgress;
    for(let i=1;i<40;i++){
      entity.y=i%2?3:3.25;f.tracks.update(f.renderer,f.world,[entity],.1,null,null,null,city);
    }
    return {piece,firstWear};
  };
  const graffiti=run(false),advertisement=run(true);
  assert(graffiti.firstWear>0);assert.equal(advertisement.firstWear,undefined);
  assert.equal(graffiti.piece.wearProgress,1);
  assert.equal(advertisement.piece.wearProgress,undefined);
  assert.equal(advertisement.piece.groundSmudges,undefined);
});

for(const [label,properties]of [['footsteps',{citizen:{}}],['wheels',{cityVehicle:{good:'bicicleta'}}]])test(`${label} carry no ink away from commercial ground advertisements`,()=>{
  const carry=commercial=>{
    const f=setup(),piece={id:1,commercial,entity:{x:3,y:3},support:{kind:'street-graffiti',surface:'ground',position:{x:3,y:3},width:2,height:2},color:0x3570ad},
      entity={id:2,x:3,y:3,properties},city={justice:{art:[piece]}};
    f.tracks.update(f.renderer,f.world,[entity],.1,null,null,null,city);
    entity.y=3.5;f.tracks.update(f.renderer,f.world,[entity],.1,null,null,null,city);
    entity.y=4.5;f.tracks.update(f.renderer,f.world,[entity],.1,null,null,null,city);
    return f.draws.filter(draw=>draw.pass==='paint').flatMap(draw=>draw.attributes.paintRgba.filter((_,i)=>i%4===3));
  };
  const graffiti=carry(false),advertisement=carry(true);
  assert(graffiti.length>0);assert.deepEqual(advertisement,[]);
});

test('a graffiti overlay wears independently of legacy commercial base smudges and removal stops fresh pickup',()=>{
  const f=setup(TILE_ROAD_GRASS_STONE),layer={id:2,kind:'graffiti',color:0x0987ab},oldSmudges=[{u:.4,v:.5,strength:.25}],
    piece={id:1,commercial:true,wearProgress:1,groundSmudges:oldSmudges,renderedInkColor:0xff0000,
      entity:{x:3,y:3},support:{kind:'street-graffiti',surface:'ground',position:{x:3,y:3},width:2,height:2},layers:[layer]},
    city={justice:{art:[piece],artRevision:1}},entity={id:2,x:3,y:3,properties:{citizen:{}}};
  f.tracks.update(f.renderer,f.world,[entity],.1,null,null,null,city);
  entity.y=3.5;f.tracks.update(f.renderer,f.world,[entity],.1,null,null,null,city);
  assert(layer.wearProgress>0,'visible graffiti takes contact wear even when the legacy base had worn fully');
  assert(layer.groundSmudges.length>0);
  assert(layer.groundSmudges.every(smudge=>smudge.strength===1),'ordinary overlay pigment retains normal transfer strength');
  assert(piece.smudgeRevision>0,'the parent artwork still invalidates its visual cache');
  assert.equal(piece.wearProgress,1,'the old saved base is not rewritten');
  assert.equal(piece.groundSmudges,oldSmudges);
  const loads=[...f.tracks.paintCarry.history.get(entity).values()];
  assert(loads.every(load=>load.color===layer.color&&load.load===1),'the overlay transfers its own pigment');

  piece.layers.pop();city.justice.artRevision++;
  const fresh={id:3,x:3,y:3,properties:{citizen:{}}};
  f.tracks.update(f.renderer,f.world,[fresh],.1,null,null,null,city);
  fresh.y=3.5;f.tracks.update(f.renderer,f.world,[fresh],.1,null,null,null,city);
  assert.equal(f.tracks.paintCarry.history.has(fresh),false,'the uncovered advertisement supplies no new pigment');
  assert.equal(piece.wearProgress,1);
  assert.equal(piece.groundSmudges,oldSmudges);
});

test('paint erasure cannot allocate an empty layer and still clears an existing paint atlas',()=>{
  const f=setup();f.tracks.ensureWorld(f.renderer,f.world);
  f.tracks.erasePaint(f.renderer,[{x:3,y:3,radius:.5}]);assert.equal(f.targets.length,0);
  f.tracks.paintPaint(f.renderer,[contact]);const paint=f.tracks.paintTarget;
  f.tracks.erasePaint(f.renderer,[{x:3,y:3,radius:.5}]);
  assert.equal(f.targets.length,1);assert.equal(f.draws.at(-1).target,paint);assert.equal(f.draws.at(-1).blending,f.THREE.NoBlending);
  assert.deepEqual(f.draws.at(-1).attributes.paintRgba,[0,0,0,0]);
});

test('switching worlds and clearing retire only allocated layers and restore empty uniforms',()=>{
  const f=setup(),empty=f.uniforms.terrainTrackMap.value;f.tracks.ensureWorld(f.renderer,f.world);f.tracks.paintPaint(f.renderer,[contact]);
  const old=f.tracks.paintTarget;f.tracks.update(f.renderer,{width:256,height:256,revision:0},[],0);
  assert.equal(old.disposed,true);assert.equal(f.targets.length,1);
  for(const k of ['terrainTrackMap','terrainPermanentTrackMap','terrainPaintMap'])assert.equal(f.uniforms[k].value,empty);
  f.tracks.clear();f.tracks.clear();assert.equal(f.targets.length,1);
});

test('lazy layers preserve device texture limits and WebGL1 RGBA fallback',()=>{
  const f=setup();f.renderer.capabilities={maxTextureSize:2048,isWebGL2:false};
  f.tracks.ensureWorld(f.renderer,f.world);assert.equal(f.targets.length,0);
  f.tracks.paint(f.renderer,[contact]);f.tracks.paint(f.renderer,[contact],f.tracks.permanentTarget,1);f.tracks.paintPaint(f.renderer,[contact]);
  for(const t of f.targets){assert.equal(t.width,2048);assert.equal(t.height,2048);assert.equal(t.options.format,f.THREE.RGBAFormat);}
  assert.deepEqual({...f.uniforms.terrainTrackTexel.value},{x:1/16,y:1/16});
});
