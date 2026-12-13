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
const sandGrainTextures=new WeakMap();
export function createSandGrainTexture(THREE){
  let texture=sandGrainTextures.get(THREE);if(texture)return texture;
  const size=128,data=new Uint8Array(size*size*4);let seed=0x6d2b79f5;
  const randomByte=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>24)&255;};
  for(let i=0;i<size*size;i++){
    const at=i*4;data[at]=randomByte();data[at+1]=randomByte();data[at+2]=128;data[at+3]=255;
  }
  texture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;texture.flipY=false;texture.colorSpace=THREE.NoColorSpace;texture.needsUpdate=true;
  sandGrainTextures.set(THREE,texture);return texture;
}
export function addSandWetnessShader(material,grainTexture){
  const compile=material.onBeforeCompile,key=material.customProgramCacheKey?.()||'';
  material.onBeforeCompile=shader=>{
    compile?.call(material,shader);
    shader.uniforms.uSandGrainMap={value:grainTexture};
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vSandWorld;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvSandWorld=(modelMatrix*vec4(position,1.0)).xyz;');
    const grainCommon=['varying vec3 vSandWorld;','uniform sampler2D uSandGrainMap;'].join('\n');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+grainCommon);
    const wetStart=WATER_LEVEL.toFixed(3),wetEdge=(WATER_LEVEL+.35).toFixed(3);
    const grainColor=[
      '#include <color_fragment>',
      'float sandGrain=texture2D(uSandGrainMap,vSandWorld.xz*.25).r;',
      'float sandFine=texture2D(uSandGrainMap,vSandWorld.xz*.53+vec2(.37,.61)).g;',
      'float sandAlbedo=(sandGrain-.5)*.22+(sandFine-.5)*.08;',
      'diffuseColor.rgb*=1.0+sandAlbedo;',
      'float sandWetnessGrain=sandFine-.5;',
      'float drySand=smoothstep('+wetStart+','+wetEdge+',vSandWorld.y+sandWetnessGrain*.035);',
      'diffuseColor.rgb*=mix(.78,1.0,drySand);'
    ].join('\n');
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',grainColor);
  };
  material.customProgramCacheKey=()=>key+'|sand-grain-texture-wetness-v5';
}
