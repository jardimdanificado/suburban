import {cachedWaterGeometry} from './water_geometry_cache.js?v=terrain-revision-2';
import {TILE_WATER} from './world_gen.js';
import {WATER_LEVEL} from './water_surface.js?v=shore-runup-2';
import {terrainSurfaceElevation} from './road_terrain_geometry.js?v=low-water-shore-4';
import {sandShoreTileSurface} from './sand_shore.js?v=zoom-coast-8';

// Derive one normal field from world heights, independent of triangle density,
// material buckets and chunk boundaries. Dry sand and the apron share it.
export function sandNormalField(world){
  return cachedWaterGeometry(world,'sand-normals','field',()=>createSandNormalField(world));
}
function createSandNormalField(world){
  const profiles=new Map(),corners=new Map(),normals=new Map();
  const height=(x,z)=>{
    const tx=Math.floor(x),tz=Math.floor(z),key=`${tx},${tz}`;
    if(!profiles.has(key)&&profiles.size>=2048)profiles.delete(profiles.keys().next().value);
    if(!profiles.has(key))profiles.set(key,world.getTile(tx,tz)===TILE_WATER?sandShoreTileSurface(world,tx,tz,{profileOnly:true}):null);
    return profiles.get(key)?.sample(x,z).height??terrainSurfaceElevation(world,x,z);
  };
  const corner=(x,z)=>{
    const key=`${x},${z}`;if(corners.has(key))return corners.get(key);
    const dx=(height(x+1,z)-height(x-1,z))*.5,dz=(height(x,z+1)-height(x,z-1))*.5,length=Math.hypot(dx,1,dz);
    const n=[-dx/length,1/length,-dz/length];if(corners.size>=4096)corners.delete(corners.keys().next().value);corners.set(key,n);return n;
  };
  return (x,z)=>{
    const key=`${x},${z}`;if(normals.has(key))return normals.get(key);
    const tx=Math.floor(x),tz=Math.floor(z),u=x-tx,v=z-tz;
    const a=corner(tx,tz),b=corner(tx+1,tz),c=corner(tx+1,tz+1),d=corner(tx,tz+1);
    const n=a.map((value,i)=>value*(1-u)*(1-v)+b[i]*u*(1-v)+c[i]*u*v+d[i]*(1-u)*v),length=Math.hypot(...n);
    const result=n.map(value=>value/length);if(normals.size>=16384)normals.delete(normals.keys().next().value);normals.set(key,result);return result;
  };
}
export function applySandSurfaceNormals(geometry,normalAt){
  const steps=sandSurfaceNormalSteps(geometry,normalAt);while(!steps.next().done){}
}
export function* sandSurfaceNormalSteps(geometry,normalAt){
  const positions=geometry.getAttribute('position'),normals=geometry.getAttribute('normal');
  for(let i=0;i<positions.count;i++){
    if(i%256===0)yield;
    if(normals.getY(i)<.35)continue;
    const n=normalAt(positions.getX(i),positions.getZ(i));normals.setXYZ(i,...n);
  }
  normals.needsUpdate=true;
}
export function addSandWetnessShader(material){
  const compile=material.onBeforeCompile,key=material.customProgramCacheKey?.()||'';
  material.onBeforeCompile=shader=>{
    compile?.call(material,shader);
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vSandWorld;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvSandWorld=(modelMatrix*vec4(position,1.0)).xyz;');
    const grainCommon=[
      'varying vec3 vSandWorld;',
      'float sandHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
      'float sandNoise(vec2 p){',
      '  vec2 cell=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);',
      '  float a=sandHash(cell),b=sandHash(cell+vec2(1.0,0.0));',
      '  float c=sandHash(cell+vec2(0.0,1.0)),d=sandHash(cell+vec2(1.0,1.0));',
      '  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);',
      '}'
    ].join('\n');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+grainCommon);
    const wetStart=WATER_LEVEL.toFixed(3),wetEdge=(WATER_LEVEL+.35).toFixed(3);
    const grainColor=[
      '#include <color_fragment>',
      'float sandCoarse=sandNoise(vSandWorld.xz*4.0);',
      'float sandGrain=sandNoise(vSandWorld.xz*24.0);',
      'float sandFine=sandNoise(vSandWorld.xz*52.0);',
      'float sandAlbedo=(sandCoarse-.5)*.055+(sandGrain-.5)*.105+(sandFine-.5)*.045;',
      'diffuseColor.rgb*=1.0+sandAlbedo;',
      'float sandWetnessGrain=fract(sin(dot(floor(vSandWorld.xz*48.0),vec2(269.5,183.3)))*24634.6345)-.5;',
      'float drySand=smoothstep('+wetStart+','+wetEdge+',vSandWorld.y+sandWetnessGrain*.035);',
      'diffuseColor.rgb*=mix(.78,1.0,drySand);'
    ].join('\n');
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',grainColor);
  };
  material.customProgramCacheKey=()=>key+'|continuous-sand-grain-wetness-v2';
}
