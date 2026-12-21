import test from 'node:test';
import assert from 'node:assert/strict';
import {TerrainTrackMotion,animalTrackProfile,SandCarry,VEHICLE_CONTACTS,trackStrength,GRASS_TRACK_HOLD,GRASS_TRACK_LIFE,SAND_TRACK_HOLD,SAND_TRACK_LIFE,addSandTracksToMaterial} from '../js/terrain_tracks.js';
import {createVolumetricGrassMaterial} from '../js/volumetric_grass.js';

test('footprints alternate left/right at fixed stride without depending on frame rate',()=>{
  const walk=steps=>{const motion=new TerrainTrackMotion(),entity={},stamps=[];motion.move(entity,{x:5,z:0},0);for(let i=1;i<=steps;i++)stamps.push(...motion.move(entity,{x:5,z:i/steps},i/steps));return stamps;};
  const a=walk(4),b=walk(60);assert.equal(a.length,4);assert.equal(b.length,4);
  a.forEach((s,i)=>{assert.ok(Math.abs(s.x-b[i].x)<1e-8);assert.ok(Math.abs(s.z-b[i].z)<1e-8);assert.equal(s.width,.1);assert.equal(s.length,.22);});
  assert.deepEqual(a.map(s=>s.kind),[-1,1,-1,1]);assert.equal(a[0].x,4.925);assert.equal(a[1].x,5.075);
});
test('reusing short motion samples preserves strides through turns, stops and jumps',()=>{
  for(const animalProfile of [null,animalTrackProfile('boi'),animalTrackProfile('coelho')]){
    const cached=new TerrainTrackMotion(),reference=new TerrainTrackMotion(),entity={};
    let x=0,z=0,time=0,count=0;
    for(let i=0;i<80;i++){
      const angle=i*.13,step=i===40?5:i%7===0?0:.045;
      x+=Math.sin(angle)*step;z+=Math.cos(angle)*step;time+=i===60?2:.03;
      const options={x,z,angle,animalProfile},previous=cached.history.get(entity);
      const travel=previous?Math.hypot(x-previous.x,z-previous.z):0;
      const stamps=cached.move(entity,options,time,previous,travel);
      assert.deepEqual(stamps,reference.move(entity,options,time));
      assert.deepEqual(cached.history.get(entity),reference.history.get(entity));
      count+=stamps.length;
    }
    assert(count>0);
  }
});
test('stationary entities, teleports and boarding never paint connecting lines',()=>{
  const motion=new TerrainTrackMotion(),entity={};motion.move(entity,{x:0,z:0},0);
  assert.deepEqual(motion.move(entity,{x:0,z:0},.1),[]);
  assert.deepEqual(motion.move(entity,{x:40,z:0},.2),[]);
  assert.deepEqual(motion.move(entity,{x:40,z:0,vehicle:'bicicleta'},.3),[]);
  motion.reset(entity);assert.deepEqual(motion.move(entity,{x:20,z:20},.4),[]);
});
test('the wheelbarrow leaves one centered track ahead of the tray',()=>{
  assert.deepEqual(VEHICLE_CONTACTS.carrinho,[[0,.45,.09]]);
  const motion=new TerrainTrackMotion(),entity={};motion.move(entity,{x:4,z:4,vehicle:'carrinho'},0);
  const stamps=motion.move(entity,{x:4,z:4.6,vehicle:'carrinho'},.1);
  assert.ok(stamps.length>=10);
  assert.ok(stamps.every(s=>s.x===4&&s.width===.09&&s.kind===0&&s.carryContact===0));
  assert.ok(Math.abs(stamps[0].z-4.45)<.04&&Math.abs(stamps.at(-1).z-5.05)<.04);
});
test('the wheelbarrow front tire traces a quarter circle when turning in place',()=>{
  const motion=new TerrainTrackMotion(),entity={};motion.move(entity,{x:4,z:4,vehicle:'carrinho'},0);
  const stamps=motion.move(entity,{x:4,z:4,angle:Math.PI/2,vehicle:'carrinho'},.1);
  assert.ok(stamps.length>10);
  assert.ok(stamps.every(s=>Math.abs(Math.hypot(s.x-4,s.z-4)-.45)<.001));
  assert.ok(stamps[0].z>4.44&&stamps.at(-1).x>4.44);
  assert.ok(stamps.every(s=>s.angle>Math.PI/2&&s.angle<Math.PI));
  assert.equal(VEHICLE_CONTACTS.skate.length,4);assert.equal(VEHICLE_CONTACTS.patins,undefined);
});
test('grass regrows and sand tracks vanish smoothly at their own deadlines',()=>{
  for(const [hold,life]of [[GRASS_TRACK_HOLD,GRASS_TRACK_LIFE],[SAND_TRACK_HOLD,SAND_TRACK_LIFE]]){
    assert.equal(trackStrength(0,hold,life),1);assert.equal(trackStrength(hold,hold,life),1);
    assert.equal(trackStrength((hold+life)/2,hold,life),.5);assert.equal(trackStrength(life,hold,life),0);assert.equal(trackStrength(1e6,hold,life),0);
  }
});
test('sand preserves its existing material hook; grass shares the same timestamp atlas',()=>{
  const uniforms={terrainTrackMap:{value:{}},terrainTrackTime:{value:0}};
  const sand={onBeforeCompile(shader){shader.uniforms.original={value:1};},customProgramCacheKey(){return 'sand-original';}};
  addSandTracksToMaterial(sand,uniforms);
  const shader={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>'};sand.onBeforeCompile(shader);
  assert.equal(shader.uniforms.original.value,1);assert.equal(shader.uniforms.terrainTrackMap,uniforms.terrainTrackMap);assert.ok(sand.customProgramCacheKey().includes('sand-original'));
  class Material{constructor(options){Object.assign(this,options);}}
  const grass=createVolumetricGrassMaterial({MeshLambertMaterial:Material,DoubleSide:2},null,{value:0},uniforms);
  const g={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>\n#include <normal_fragment_begin>'};grass.onBeforeCompile(g);
  assert.equal(g.uniforms.terrainTrackMap,uniforms.terrainTrackMap);assert.ok(g.vertexShader.includes('transformed = grassRoot + (transformed - grassRoot) * recovery;'));
});

test('a fresh footstep darkens fully worn earth before grass grows back',async()=>{
  const {addDirtTracksToMaterial,addGrassTracksToMaterial,addSandDepositsToMaterial,TerrainTracks,createTerrainTrackUniforms}=await import('../js/terrain_tracks.js');
  const {terrainTrackRenderer}=await import('./helpers/terrain_track_renderer.mjs');
  const {THREE}=terrainTrackRenderer(),uniforms=createTerrainTrackUniforms(THREE),earth={map:{},asset:{worldSize:1.3}};
  const writer=new TerrainTracks(THREE,uniforms).material.fragmentShader;
  const code=new Function('vContactKind','abs','return '+writer.match(/float contactCode=([^;]+);/u)[1]);
  const step=(edge,value)=>Number(value>=edge),smoothstep=(start,end,value)=>1-trackStrength(value,start,end);
  for(const hook of [addDirtTracksToMaterial,addGrassTracksToMaterial,addSandTracksToMaterial,addSandDepositsToMaterial]){
    const material={map:earth.map,customProgramCacheKey:()=>''};
    hook(material,uniforms,hook===addGrassTracksToMaterial?earth:null);
    const shader={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>'};
    material.onBeforeCompile(shader);
    const fragment=shader.fragmentShader,strength=fragment.match(/float freshStep = ([^;]+);/u);
    if(hook===addSandTracksToMaterial||hook===addSandDepositsToMaterial){
      assert.equal(strength,null,'sand and paving keep their own shading');
      continue;
    }
    assert(!fragment.includes('texture2D(terrainTrackEarthMap,'),'keep the shaded earth texel');
    const factor=fragment.match(/diffuseColor\.rgb \*= ([^;]*freshStep[^;]*);/u)[1];
    const shade=new Function('deposit','depositBorn','terrainTrackTime','step','smoothstep','imprint','permanentDeposit',
      'const freshStep = '+strength[1]+'; return '+factor);
    const brightness=(kind,age)=>shade({a:code(kind,Math.abs)},100-age,100,step,smoothstep,1,.2);
    for(const foot of [-1,1]){
      assert(brightness(foot,0)>.8,'new steps must stay visible without making trampled ground too dark');
      assert(brightness(foot,0)<brightness(foot,8)&&brightness(foot,8)<1);
      assert.equal(brightness(foot,GRASS_TRACK_HOLD),1,'fresh shading fades before grass recovers');
    }
    for(const kind of [0,2])assert.equal(brightness(kind,0),1,'wheels and hulls keep their own marks');
  }
});

test('render tracking falls back to entity positions until a body transform exists, and freezes when paused',async()=>{
  const {TerrainTracks}=await import('../js/terrain_tracks.js');
  const tracker=Object.create(TerrainTracks.prototype),entity={id:1,x:3,y:3,properties:{citizen:{}}};
  let painted=[];Object.assign(tracker,{time:0,motion:new TerrainTrackMotion(),sandCarry:new SandCarry(),dirtCarry:new SandCarry(),uniforms:{terrainTrackTime:{value:0}},ensureWorld(){},paint(_renderer,stamps){painted.push(...stamps);}});
  const models={motion:new WeakMap([[entity,{renderAngle:Math.PI/2}]])};
  tracker.update({}, {}, [entity],.1,models);entity.x+=.5;tracker.update({}, {}, [entity],.1,models);
  assert.equal(painted.length,2);assert.ok(painted.every(s=>Number.isFinite(s.x)&&Number.isFinite(s.z)));
  const time=tracker.time;painted=[];entity.x+=.5;tracker.update({}, {}, [entity],0,models);
  assert.equal(tracker.time,time);assert.equal(painted.length,0);
  entity.properties.citizen.indoorLocation={};tracker.update({}, {}, [entity],.1,models);
  delete entity.properties.citizen.indoorLocation;entity.x+=.5;tracker.update({}, {}, [entity],.1,models);assert.equal(painted.length,0);
});

test('ground-floor indoor render poses do not leave tracks while the building snapshot catches up',async()=>{
  const {TerrainTracks}=await import('../js/terrain_tracks.js');
  const citizen={_renderInside:true,_renderIndoorPosition:{x:3,y:3,z:0}},entity={id:2,x:3,y:3,properties:{citizen}};
  const painted=[];const tracker=Object.create(TerrainTracks.prototype);
  Object.assign(tracker,{time:0,motion:new TerrainTrackMotion(),sandCarry:new SandCarry(),dirtCarry:new SandCarry(),uniforms:{terrainTrackTime:{value:0}},ensureWorld(){},paint(_renderer,stamps){painted.push(...stamps);}});
  tracker.update({}, {}, [entity],.1);entity.x+=.5;tracker.update({}, {}, [entity],.1);
  assert.equal(painted.length,0,'the interpolated indoor flag suppresses ground contacts even at z=0');
  citizen.indoorLocation={buildingId:1};citizen._renderInside=false;tracker.update({}, {}, [entity],.1);entity.x+=.5;tracker.update({}, {}, [entity],.1);
  assert(painted.length>0,'an explicit exit can leave tracks before the older building snapshot is replaced');
});

test('sand carried per shoe fades over three contacts and water washes it off',async()=>{
  const {SandCarry}=await import('../js/terrain_tracks.js');
  const carry=new SandCarry(),entity={},world={width:20,height:4,getTile(x){return x===0?3:x===8?2:8;}};
  const step=(x,kind=-1)=>({x,z:1,kind,width:.1,length:.22,angle:0});
  carry.contacts(entity,[step(.5),step(.5,1)],world);
  const marks=carry.contacts(entity,[step(1.1),step(1.3),step(1.5),step(1.7)],world);
  assert.ok(marks.length>0);assert.ok(marks.every(s=>s.deposit>0&&s.deposit<=1));
  assert.deepEqual(carry.contacts(entity,[step(2.1)],world),[]);
  carry.contacts(entity,[step(8.1,1)],world);
  assert.deepEqual(carry.contacts(entity,[step(9.1,1)],world),[]);
  carry.contacts(entity,[step(.5)],world);carry.reset(entity);
  assert.deepEqual(carry.contacts(entity,[step(1.1)],world),[]);
});

test('dragged hulls leave broad pointed contacts matching the canoe and reset when afloat',async()=>{
 const {TerrainTracks}=await import('../js/terrain_tracks.js');
 const {BOAT_HULL_DIMENSIONS}=await import('../js/boat_types.js');
 const tracker=Object.create(TerrainTracks.prototype),boat={id:21,x:5,y:5,properties:{cityVehicle:{good:'canoe',boatClass:'canoe',towedByVehicleId:3}}};
 const painted=[];Object.assign(tracker,{time:0,motion:new TerrainTrackMotion(),sandCarry:new SandCarry(),dirtCarry:new SandCarry(),uniforms:{terrainTrackTime:{value:0}},ensureWorld(){},paint(_renderer,stamps){painted.push(...stamps);}});
 tracker.update({}, {}, [boat],.1);boat.y+=.5;tracker.update({}, {}, [boat],.1);
 assert(painted.length>0);assert(painted.every(s=>s.kind===2&&s.width===BOAT_HULL_DIMENSIONS.canoe.width&&s.length===BOAT_HULL_DIMENSIONS.canoe.length));
 const count=painted.length;boat.properties.cityVehicle.towedByVehicleId=null;boat.y+=.5;tracker.update({}, {}, [boat],.1);assert.equal(painted.length,count);
 boat.properties.cityVehicle.towedByVehicleId=3;tracker.update({}, {}, [boat],.1);assert.equal(painted.length,count);
});

test('CPU wear samples individual feet, follows regrowth and cleans expired entries with bounded work',async()=>{
  const {GrassWear}=await import('../js/terrain_tracks.js');
  const wear=new GrassWear(),world={width:8,height:8},stamp={x:2.5,z:2.5,width:.1,length:.22,angle:0,kind:-1};
  assert.equal(wear.coverage(stamp,world,0),0);
  wear.record([stamp],world,0);
  assert(wear.coverage(stamp,world,0)>0);
  assert.equal(wear.strength(2.8,2.5,world,0),0,'nearby grass in the same tile remains intact');
  const full=wear.coverage(stamp,world,0),middle=(GRASS_TRACK_HOLD+GRASS_TRACK_LIFE)/2;
  assert(Math.abs(wear.coverage(stamp,world,middle)-full*.5)<1e-6);
  assert.equal(wear.coverage(stamp,world,GRASS_TRACK_LIFE),0);
  const size=wear.cells.size;wear.prune(GRASS_TRACK_LIFE,1);assert.equal(wear.cells.size,size-1);
  wear.prune(GRASS_TRACK_LIFE,100);assert.equal(wear.cells.size,0);
});

test('soil carried from worn grass is proportional; intact grass carries none and bare roads retain full pickup',()=>{
  const world={width:20,height:4,getTile:x=>x===0?0:8},step=x=>({x,z:1,kind:-1,width:.1,length:.22,angle:0});
  const pickup=strength=>{
    const carry=new SandCarry(),entity={};carry.contacts(entity,[step(.5)],world,[0],'dirt',()=>strength);
    return carry.contacts(entity,[step(1.1),step(1.3),step(1.5)],world,[0],'dirt');
  };
  assert.deepEqual(pickup(0),[]);
  const full=pickup(1),half=pickup(.5);assert(full.length>0);assert.equal(full.length,half.length);
  full.forEach((mark,i)=>assert.equal(half[i].deposit,mark.deposit*.5));
});

test('longer residue and grass lifetimes leave sand footprint deadlines unchanged',async()=>{
  const {DEPOSIT_HOLD,DEPOSIT_LIFE}=await import('../js/terrain_tracks.js');
  assert.equal(GRASS_TRACK_HOLD,36);assert.equal(GRASS_TRACK_LIFE,72);
  assert.equal(DEPOSIT_HOLD,24);assert.equal(DEPOSIT_LIFE,84);
  assert.equal(SAND_TRACK_HOLD,30);assert.equal(SAND_TRACK_LIFE,55);
  const material={onBeforeCompile(){},customProgramCacheKey:()=>''};addSandTracksToMaterial(material,{});
  const shader={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>'};material.onBeforeCompile(shader);
  assert(shader.fragmentShader.includes('smoothstep(24.0,84.0,terrainTrackTime-depositBorn)'));
  assert(shader.fragmentShader.includes('terrainTrackStrength(trackUv, deposit, permanentDeposit, 30.0, 55.0)'));
  assert(shader.fragmentShader.includes('terrainTrackStrength(vTrackWorld + texel * vec2(.8, .8), 30.0, 55.0)'));
  assert.equal((shader.fragmentShader.match(/texture2D\s*\(/gu)||[]).length,5,'reuse the center track samples and keep the offset sample');
});

test('render pickup consults local wear for natural grass and imaginary dirt roads',async()=>{
  const {TerrainTracks}=await import('../js/terrain_tracks.js');
  const {TILE_FLOOR,TILE_ROAD_GRASS}=await import('../js/world_gen.js');
  for(const tile of [TILE_FLOOR,TILE_ROAD_GRASS]){
    const tracker=Object.create(TerrainTracks.prototype),entity={id:1,x:3,y:3,properties:{citizen:{}}};
    let sampled=0,load=null,recorded=0;
    Object.assign(tracker,{time:0,motion:new TerrainTrackMotion(),sandCarry:new SandCarry(),
      dirtCarry:{reset(){},contacts(_entity,stamps,_world,_sources,kind,amount){assert.equal(kind,'dirt');if(stamps.length)load=amount(stamps[0],tile);return [];}},
      grassWear:{coverage(){sampled++;return .4;},record(stamps){recorded+=stamps.length;},prune(){}},
      uniforms:{terrainTrackTime:{value:0}},ensureWorld(){},paint(){}});
    const world={width:10,height:10,getTile:()=>tile};
    tracker.update({},world,[entity],.1);entity.x+=.5;tracker.update({},world,[entity],.1);
    assert.equal(load,.4);assert.equal(sampled,1);assert(recorded>0);
  }
});

test('tires and towed hulls carry sand and worn soil, then shed their load and wash clean',async()=>{
  const {TerrainTracks}=await import('../js/terrain_tracks.js');
  const {TILE_SAND,TILE_FLOOR,TILE_ROAD,TILE_WATER}=await import('../js/world_gen.js');
  for(const vehicle of [{good:'carrinho'},{good:'canoe',boatClass:'canoe',towedByVehicleId:3}]){
    for(const source of [TILE_SAND,TILE_FLOOR]){
      const tracker=Object.create(TerrainTracks.prototype),entity={id:1,x:5,y:5,properties:{cityVehicle:{...vehicle}}};
      let tile=source,painted=[];
      Object.assign(tracker,{time:0,motion:new TerrainTrackMotion(),sandCarry:new SandCarry(),dirtCarry:new SandCarry(),
        grassWear:{coverage:()=>1,record(){},prune(){}},uniforms:{terrainTrackTime:{value:0}},ensureWorld(){},
        paint(_renderer,stamps){painted.push(...stamps);}});
      const world={width:20,height:20,getTile:()=>tile};
      const move=()=>{entity.y+=.2;tracker.update({},world,[entity],.1);};
      tracker.update({},world,[entity],.1);move();tile=TILE_ROAD;painted=[];move();
      const deposits=painted.filter(s=>s.deposit);
      assert(deposits.length>0,`${vehicle.good} carries ${source===TILE_SAND?'sand':'soil'}`);
      assert(deposits.every(s=>source===TILE_SAND?s.deposit>0:s.deposit<0));
      assert(deposits.every(s=>s.kind===(vehicle.boatClass?2:0)),'deposits preserve the contact shape');
      for(let i=0;i<8;i++)move();painted=[];move();assert(!painted.some(s=>s.deposit));
      tile=source;move();tile=TILE_WATER;move();tile=TILE_ROAD;painted=[];move();
      assert(!painted.some(s=>s.deposit),'water clears carried residue');
      tile=source;move();entity.y+=4;tile=TILE_ROAD;painted=[];tracker.update({},world,[entity],.1);move();
      assert(!painted.some(s=>s.deposit),'teleports clear carried residue');
    }
  }
});

test('each tire keeps its own residue load and sheds by distance rather than contact count',()=>{
  const world={width:20,height:4,getTile:x=>x===0?3:8};
  const stamp=(x,wheel,distance)=>({x,z:1,kind:0,carryContact:wheel,carryDistance:distance,width:.05,length:.1,angle:0});
  for(const steps of [4,60]){
    const carry=new SandCarry(),entity={};carry.contacts(entity,[stamp(.5,0,.05)],world);
    assert.deepEqual(carry.contacts(entity,[stamp(1.1,1,.05)],world),[],'clean tire stays clean');
    for(let i=0;i<steps;i++)carry.contacts(entity,[stamp(1.1+i/steps,0,1/steps)],world);
    assert.deepEqual(carry.contacts(entity,[stamp(2.5,0,.05)],world),[],'load expires after the same distance');
  }
});
