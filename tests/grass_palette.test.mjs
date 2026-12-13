import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GRASS_PALETTE,
  sampleGrassPalette,
  buildGrassPaletteData,
  createGrassPaletteUniforms,
  syncGrassPalette,
  disposeGrassPalette,
  applyGrassPaletteToMaterial,
} from '../js/grass_palette.js';
import {TILE_FLOOR,TILE_WATER} from '../js/world_gen.js';
import {addGrassTracksToMaterial} from '../js/terrain_tracks.js';

const decode=byte=>{
  const value=byte/255;
  return value<=.04045?value/12.92:((value+.055)/1.055)**2.4;
};
const world=(width=16,height=12,seed=1337)=>({width,height,seed,map:new Uint8Array(width*height).fill(TILE_FLOOR)});
const maxDifference=(a,b)=>Math.max(...a.map((value,i)=>Math.abs(value-b[i])));
const paletteColor=hex=>[hex>>>16&255,hex>>>8&255,hex&255].map(decode);
const chromaticity=color=>{const total=color.reduce((sum,value)=>sum+value,0);return color.map(value=>value/total);};
const luminance=color=>color[0]*.2126+color[1]*.7152+color[2]*.0722;

test('grass palette is deterministic for world positions and varies with the world seed',()=>{
  const points=[[.5,.5],[16,32],[31.9,63.1],[94,118],[-3.2,-17.8]];
  for(const [x,z] of points){
    const original=sampleGrassPalette(x,z,1337);
    assert.deepEqual(sampleGrassPalette(x,z,1337),original);
    assert.ok(original.every(value=>Number.isFinite(value)&&value>=0&&value<=1));
  }
  assert.ok(points.some(([x,z])=>maxDifference(sampleGrassPalette(x,z,1337),sampleGrassPalette(x,z,42))>.05));
  const terrain=world();
  const initial=buildGrassPaletteData(terrain);
  terrain.grass={heights:new Uint8Array(terrain.width*terrain.height).fill(255),types:new Uint8Array(terrain.width*terrain.height).fill(4)};
  assert.deepEqual(buildGrassPaletteData(terrain),initial,'height and grass species must not recolor the landscape');
});

test('common seeds form distinct color regions with copper as a rare accent',()=>{
  assert.equal(GRASS_PALETTE.length,6);
  const anchors=GRASS_PALETTE.map(({hex})=>chromaticity(paletteColor(hex)));
  for(const seed of [0,42,1337]){
    const counts={dark:0,light:0,straw:0,copper:0};let samples=0,nearBase=0;
    for(let z=0;z<128;z+=2)for(let x=0;x<128;x+=2){
      const color=sampleGrassPalette(x+.25,z+.25,seed),[r,g]=color,normalized=chromaticity(color);
      samples++;
      if(anchors.some(anchor=>Math.hypot(...anchor.map((value,i)=>value-normalized[i]))<.015))nearBase++;
      if(g>r*1.5&&g<.2)counts.dark++;
      if(g>r*1.2&&g>.3)counts.light++;
      if(r>g&&r/g<1.5)counts.straw++;
      if(r/g>1.5)counts.copper++;
    }
    for(const name of ['dark','light','straw'])assert.ok(counts[name]>100,`seed ${seed}: ${name} occupies a visible area (${counts[name]} samples)`);
    assert.ok(counts.copper/samples>=.01&&counts.copper/samples<=.10,`seed ${seed}: copper remains an accent (${counts.copper}/${samples})`);
    assert.ok(nearBase/samples>=.70,`seed ${seed}: most of the field has an identifiable base color (${nearBase}/${samples})`);
  }
});

test('warm grass stays bright enough to distinguish its copper accent from dark soil',()=>{
  const copper=paletteColor(GRASS_PALETTE.find(({key})=>key==='laranja-cobre').hex);
  const soil=paletteColor(0x705139);
  const oldCopper=paletteColor(0xb97c48);
  assert.ok(luminance(copper)>luminance(oldCopper)*1.4,'copper should be visibly lighter than the former brownish tone');
  assert.ok(luminance(copper)>luminance(soil)*2.5,'the warm accent should remain clearly lighter than exposed earth');
  assert.ok(copper[0]>copper[1]&&copper[1]>copper[2],'bright copper keeps its warm hue');
});

test('dark grass retains a warm green hue and enough light above its former near-black shade',()=>{
  const dark=paletteColor(GRASS_PALETTE.find(({key})=>key==='verde-escuro').hex);
  assert.ok(luminance(dark)>luminance(paletteColor(0x355b3c))*1.4);
  assert.ok(dark[1]>dark[0]&&dark[0]>dark[2],'dark foliage stays green with a warm red-to-blue balance');
});

test('palette remains continuous across tile, chunk and noise lattice boundaries',()=>{
  for(const seed of [0,42,1337])for(const boundary of [-32,-22,-1,0,1,7.5,16,22,32,64,96]){
    for(const offset of [.3,7.5,23.8,60.2]){
      const left=sampleGrassPalette(boundary-.001,offset,seed);
      const right=sampleGrassPalette(boundary+.001,offset,seed);
      const near=sampleGrassPalette(offset,boundary-.001,seed);
      const far=sampleGrassPalette(offset,boundary+.001,seed);
      assert.ok(maxDifference(left,right)<.003,`horizontal seam at ${boundary}, seed ${seed}`);
      assert.ok(maxDifference(near,far)<.003,`vertical seam at ${boundary}, seed ${seed}`);
    }
  }
});

test('atlas bytes decode to the same linear palette sampled by world position',()=>{
  const terrain=world(17,11,42),atlas=buildGrassPaletteData(terrain);
  assert.equal(atlas.data.length,atlas.width*atlas.height*4);
  for(const [x,z] of [[0,0],[3,9],[15,12],[atlas.width-1,atlas.height-1]]){
    const offset=(z*atlas.width+x)*4;
    const expected=sampleGrassPalette((x+.5)*terrain.width/atlas.width,(z+.5)*terrain.height/atlas.height,terrain.seed);
    for(let channel=0;channel<3;channel++)assert.ok(Math.abs(decode(atlas.data[offset+channel])-expected[channel])<.0045,'sRGB storage must not wash out linear colors');
    assert.equal(atlas.data[offset+3],255);
  }
});

test('moisture favors green and shoreline color fades progressively into the dry field',()=>{
  let greener=0;
  for(let z=0;z<64;z+=4)for(let x=0;x<64;x+=4){
    const dry=sampleGrassPalette(x,z,42),wet=sampleGrassPalette(x,z,42,1);
    assert.ok(wet[0]/wet[1]<=dry[0]/dry[1]+1e-12);
    if(wet[0]/wet[1]<dry[0]/dry[1]-.05)greener++;
  }
  assert.ok(greener>100);
  const terrain=world(32,8,42),dry=buildGrassPaletteData(terrain);
  terrain.map.fill(TILE_WATER,0,terrain.width);
  const wet=buildGrassPaletteData(terrain),differences=[];
  for(let z=0;z<wet.height;z++){
    let sum=0;
    for(let x=0;x<wet.width;x++){
      const i=(z*wet.width+x)*4;
      for(let c=0;c<3;c++)sum+=Math.abs(wet.data[i+c]-dry.data[i+c]);
    }
    differences.push(sum);
  }
  assert.ok(differences[1]>differences[9]&&differences[9]>differences[11]&&differences[11]>differences[12],'shoreline influence should fade over several cells');
  assert.equal(differences.at(-1),0,'distant dry patches retain their original palette');
  assert.ok(differences[0]>1000,'the shoreline must visibly affect the palette');
});

function mockThree(){
  const textures=[];
  class DataTexture{
    constructor(data,width,height,format){this.image={data,width,height};this.format=format;this.disposals=0;textures.push(this);}
    dispose(){this.disposals++;}
  }
  class Vector2{constructor(x,y){this.set(x,y);}set(x,y){this.x=x;this.y=y;}}
  return {textures,THREE:{DataTexture,Vector2,RGBAFormat:'RGBA',SRGBColorSpace:'srgb',LinearFilter:'linear',ClampToEdgeWrapping:'clamp'}};
}

test('atlas lifecycle keeps uniform references, reuses unchanged worlds and releases replaced textures',()=>{
  const {THREE,textures}=mockThree(),uniforms=createGrassPaletteUniforms(THREE),terrain=world();
  const refs={...uniforms};
  syncGrassPalette(THREE,uniforms,terrain);
  const initial=uniforms.map.value;
  assert.equal(initial.colorSpace,THREE.SRGBColorSpace);
  assert.equal(initial.minFilter,THREE.LinearFilter);
  assert.equal(initial.magFilter,THREE.LinearFilter);
  assert.equal(initial.wrapS,THREE.ClampToEdgeWrapping);
  assert.equal(initial.generateMipmaps,false);
  assert.equal(initial.flipY,false);
  assert.deepEqual([uniforms.worldSize.value.x,uniforms.worldSize.value.y],[terrain.width,terrain.height]);
  terrain.revision=19;
  syncGrassPalette(THREE,uniforms,terrain);
  assert.equal(uniforms.map.value,initial,'ordinary simulation revisions must not rebuild the atlas');
  assert.equal(textures.length,1);
  for(const change of [()=>{terrain.seed=42;},()=>{terrain.map=terrain.map.slice();},()=>{terrain.width=8;},()=>{terrain.height=6;},()=>{terrain.map.fill(TILE_WATER,0,8);terrain.waterTopologyRevision=1;}]){
    const old=uniforms.map.value;
    change();
    syncGrassPalette(THREE,uniforms,terrain);
    assert.notEqual(uniforms.map.value,old);
    assert.equal(old.disposals,1);
  }
  const previous=uniforms.map.value;
  syncGrassPalette(THREE,uniforms,{...terrain});
  assert.equal(previous.disposals,1);
  for(const key of ['map','worldSize','enabled'])assert.equal(uniforms[key],refs[key]);
  const final=uniforms.map.value;
  disposeGrassPalette(uniforms);
  assert.equal(final.disposals,1);
  assert.equal(uniforms.map.value,null);
  assert.equal(uniforms.enabled.value,0);
  disposeGrassPalette(uniforms);
  assert.equal(final.disposals,1,'clearing twice must not dispose the same texture again');
  syncGrassPalette(THREE,uniforms,terrain);
  assert.equal(uniforms.enabled.value,1,'a cleared renderer can load the same world again');
});

test('ground and blade shaders retain existing hooks and share live palette uniforms',()=>{
  const {THREE}=mockThree(),uniforms=createGrassPaletteUniforms(THREE),calls=[];
  const renderer={name:'renderer'};
  function material(name){return {
    onBeforeCompile(shader,actualRenderer){calls.push({owner:this,name,renderer:actualRenderer});shader.uniforms.existing={value:name};},
    customProgramCacheKey(){return 'existing-program';},
  };}
  const ground=material('ground'),grass=material('grass');
  applyGrassPaletteToMaterial(ground,uniforms);
  applyGrassPaletteToMaterial(grass,uniforms,{grass:true});
  const keys=[ground.customProgramCacheKey(),grass.customProgramCacheKey()];
  function shader(){return {uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>\n#include <project_vertex>',fragmentShader:'#include <common>\n#include <map_fragment>\n#include <color_fragment>'};}
  const groundShader=shader(),grassShader=shader();
  ground.onBeforeCompile(groundShader,renderer);grass.onBeforeCompile(grassShader,renderer);
  assert.equal(calls.length,2);
  assert.equal(calls[0].owner,ground);assert.equal(calls[1].owner,grass);
  assert.ok(calls.every(call=>call.renderer===renderer));
  assert.equal(groundShader.uniforms.existing.value,'ground');assert.equal(grassShader.uniforms.existing.value,'grass');
  for(const [name,uniform] of [['uGrassPaletteMap',uniforms.map],['uGrassPaletteWorldSize',uniforms.worldSize],['uGrassPaletteEnabled',uniforms.enabled]]){
    assert.equal(groundShader.uniforms[name],uniform);assert.equal(grassShader.uniforms[name],uniform);
  }
  syncGrassPalette(THREE,uniforms,world());
  const original=uniforms.map.value;
  syncGrassPalette(THREE,uniforms,world(16,12,42));
  assert.notEqual(uniforms.map.value,original);
  assert.equal(groundShader.uniforms.uGrassPaletteMap.value,grassShader.uniforms.uGrassPaletteMap.value);
  assert.deepEqual([ground.customProgramCacheKey(),grass.customProgramCacheKey()],keys,'seeds share compiled programs');
  assert.ok(keys.every(key=>key.startsWith('existing-program:')));
  assert.notEqual(keys[0],keys[1],'ground and blade programs need distinct shader identity');
});

test('earth stays exposed nearby and blends continuously into the canopy with distance',()=>{
  const {THREE}=mockThree(),uniforms=createGrassPaletteUniforms(THREE);
  const distanceBand={pixelsPerTile:{value:48},perspective:{value:1}},renderer={};
  const material={customProgramCacheKey:()=> 'earth',onBeforeCompile(shader,actualRenderer){
    assert.equal(this,material);assert.equal(actualRenderer,renderer);shader.uniforms.original={value:true};
  }};
  const canopyMap={name:'neutral grass'};
  applyGrassPaletteToMaterial(material,uniforms,{soil:true,canopyMap,distanceBand});
  const makeShader=()=>({uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <map_fragment>\n#include <color_fragment>'});
  const shader=makeShader();material.onBeforeCompile(shader,renderer);
  assert.equal(shader.uniforms.original.value,true);
  assert.equal(shader.uniforms.uGrassCanopyMap.value,canopyMap);
  assert.equal(shader.uniforms.uGrassMinCover.value,0);
  assert.ok(shader.fragmentShader.includes('vec3 canopyColor=texture2D(uGrassCanopyMap,vGrassCanopyWorld.xz/8.0).rgb*grassPaletteAt('));
  for(const [name,ref] of Object.entries({uGrassPaletteMap:uniforms.map,uGrassPaletteWorldSize:uniforms.worldSize,uGrassPaletteEnabled:uniforms.enabled,uGrassCanopyPixelsPerTile:distanceBand.pixelsPerTile,uGrassCanopyPerspective:distanceBand.perspective}))assert.equal(shader.uniforms[name],ref);
  const expression=shader.fragmentShader.match(/float canopyCover\s*=\s*([^;]+);/)?.[1];
  assert.ok(expression);
  const smoothstep=(low,high,value)=>{const t=Math.max(0,Math.min(1,(value-low)/(high-low)));return t*t*(3-2*t);};
  const cover=new Function('smoothstep','distance','cameraPosition','vGrassCanopyWorld','uGrassCanopyPerspective','uGrassCanopyPixelsPerTile',`return (${expression});`);
  const evaluate=(perspective,distance,pixels)=>cover(smoothstep,(a,b)=>Math.abs(a-b),distance,0,perspective,pixels);
  for(const pixels of [25.71,24,22.89,12])assert.equal(evaluate(0,0,pixels),1,'complete cover across the first density reduction');
  for(const values of [Array.from({length:101},(_,distance)=>evaluate(1,distance,48)),Array.from({length:101},(_,i)=>evaluate(0,0,101-i))]){
    assert.equal(values[0],0,'nearby gaps must retain the earth color');
    assert.equal(values.at(-1),1,'distant unresolved grass must contribute canopy color');
    for(let i=1;i<values.length;i++)assert.ok(values[i]>=values[i-1]&&values[i]-values[i-1]<.1,'the canopy transition must be gradual and monotonic');
  }
  const ground={customProgramCacheKey:()=> 'earth',onBeforeCompile(){}};
  applyGrassPaletteToMaterial(ground,uniforms);
  assert.notEqual(material.customProgramCacheKey(),ground.customProgramCacheKey(),'canopy and ordinary ground require distinct shader programs');
  // Contact marks compose after the canopy calculation, with shared live
  // references, so distance blending does not erase the existing track hook.
  const earth={map:{}},canopyMaterial={map:earth.map,customProgramCacheKey:()=> 'earth',onBeforeCompile(){}};
  applyGrassPaletteToMaterial(canopyMaterial,uniforms,{soil:true,canopyMap,lowDensity:true,distanceBand});
  const trackMap={value:null};addGrassTracksToMaterial(canopyMaterial,{terrainTrackMap:trackMap},earth);
  const tracked=makeShader();canopyMaterial.onBeforeCompile(tracked);
  assert.equal(tracked.uniforms.terrainTrackMap,trackMap);
  assert.equal(tracked.uniforms.uGrassCanopyPixelsPerTile,distanceBand.pixelsPerTile);
  assert.equal(tracked.uniforms.uGrassCanopyMap.value,canopyMap);
  assert.equal(tracked.uniforms.uGrassMinCover.value,1,'sparse mobile and mid-distance meshes retain the full underlying lawn');
  assert.ok(tracked.fragmentShader.includes('max(uGrassMinCover,canopyCover)*uGrassPaletteEnabled'));
  assert.ok(tracked.fragmentShader.includes('grassSoilColor *= vColor.rgb'));
  assert.ok(tracked.fragmentShader.includes('mix(diffuseColor.rgb, grassSoilColor, imprint)'));
  assert.ok(tracked.fragmentShader.indexOf('canopyCover')<tracked.fragmentShader.indexOf('vec4 deposit'));
});
