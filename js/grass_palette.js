import {vegetationColor} from './vegetation_color.js';
import {TILE_WATER} from './world_gen.js';

export const GRASS_PALETTE = Object.freeze([
  {key:'verde-escuro',hex:0x536c3e},
  {key:'verde-medio',hex:0x708b50},
  {key:'verde-claro',hex:0x9cad65},
  {key:'oliva',hex:0x989d63},
  {key:'amarelo-palha',hex:0xc6b36f},
  {key:'laranja-cobre',hex:0xd6a157},
].map(Object.freeze));
const COLORS=GRASS_PALETTE.map(({hex})=>vegetationColor(hex));
const STOPS=[0,.22,.40,.57,.88,1];
const clamp=value=>Math.max(0,Math.min(1,value));
const smooth=value=>{const t=clamp(value);return t*t*(3-2*t);};

function hash(x,z,seed){
  let n=Math.imul(x^Math.imul(z,374761393)^seed,668265263);
  n=Math.imul(n^(n>>>13),1274126177);
  return (n>>>0)/4294967296;
}
function patch(x,z,scale,seed){
  const gx=x/scale,gz=z/scale,ix=Math.floor(gx),iz=Math.floor(gz);
  const u=smooth(gx-ix),v=smooth(gz-iz);
  const a=hash(ix,iz,seed),b=hash(ix+1,iz,seed),c=hash(ix,iz+1,seed),d=hash(ix+1,iz+1,seed);
  return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
}

// Color is independent of grass height/type. World coordinates and the seed
// keep patches fixed through mowing, camera movement and chunk rebuilds.
export function sampleGrassPalette(x,z,seed=1337,moisture=0){
  const broad=patch(x,z,22,seed^0x519ea3),local=patch(x,z,7.5,seed^0x78b25d);
  const tone=clamp((broad*.74+local*.26-.22)/.60-clamp(moisture)*.34);
  let stop=0;while(stop<STOPS.length-2&&tone>STOPS[stop+1])stop++;
  // Hold the dominant color through each patch; blend only along its border.
  const t=smooth(((tone-STOPS[stop])/(STOPS[stop+1]-STOPS[stop])-.30)/.40);
  const variation=.94+patch(x,z,2.4,seed^0x29d57b)*.12;
  return COLORS[stop].map((channel,c)=>(channel+(COLORS[stop+1][c]-channel)*t)*variation);
}

function waterDistances(world){
  const {width,height}=world,distances=new Float32Array(width*height).fill(8),diagonal=Math.SQRT2;
  for(let z=0;z<height;z++)for(let x=0;x<width;x++){
    const i=z*width+x;
    if((world.getTile?world.getTile(x,z):world.map?.[i])===TILE_WATER)distances[i]=0;
    if(x)distances[i]=Math.min(distances[i],distances[i-1]+1);
    if(z){
      distances[i]=Math.min(distances[i],distances[i-width]+1);
      if(x)distances[i]=Math.min(distances[i],distances[i-width-1]+diagonal);
      if(x+1<width)distances[i]=Math.min(distances[i],distances[i-width+1]+diagonal);
    }
  }
  for(let z=height-1;z>=0;z--)for(let x=width-1;x>=0;x--){
    const i=z*width+x;
    if(x+1<width)distances[i]=Math.min(distances[i],distances[i+1]+1);
    if(z+1<height){
      distances[i]=Math.min(distances[i],distances[i+width]+1);
      if(x)distances[i]=Math.min(distances[i],distances[i+width-1]+diagonal);
      if(x+1<width)distances[i]=Math.min(distances[i],distances[i+width+1]+diagonal);
    }
  }
  return distances;
}
const displayByte=value=>Math.round(clamp(value<=.0031308?value*12.92:1.055*value**(1/2.4)-.055)*255);

// Two samples per tile retain small tufts without a texture per chunk or new
// per-blade attributes. Bytes are sRGB for both the GPU and tactical canvas.
export function buildGrassPaletteData(world){
  const width=Math.min(1024,world.width*2),height=Math.min(1024,world.height*2);
  const data=new Uint8Array(width*height*4),distances=waterDistances(world);
  for(let z=0;z<height;z++)for(let x=0;x<width;x++){
    const wx=(x+.5)*world.width/width,wz=(z+.5)*world.height/height;
    const gx=Math.max(0,Math.min(world.width-1,wx-.5)),gz=Math.max(0,Math.min(world.height-1,wz-.5));
    const ix=Math.floor(gx),iz=Math.floor(gz),u=gx-ix,v=gz-iz;
    const nx=Math.min(world.width-1,ix+1),nz=Math.min(world.height-1,iz+1);
    const distance=(distances[iz*world.width+ix]*(1-u)+distances[iz*world.width+nx]*u)*(1-v)+
      (distances[nz*world.width+ix]*(1-u)+distances[nz*world.width+nx]*u)*v;
    const color=sampleGrassPalette(wx,wz,world.seed??1337,1-smooth(distance/6)),i=(z*width+x)*4;
    data[i]=displayByte(color[0]);data[i+1]=displayByte(color[1]);data[i+2]=displayByte(color[2]);data[i+3]=255;
  }
  return {data,width,height};
}

export function createGrassPaletteUniforms(THREE){
  return {map:{value:null},worldSize:{value:new THREE.Vector2(1,1)},enabled:{value:0}};
}
export function disposeGrassPalette(uniforms){
  uniforms.map.value?.dispose();uniforms.map.value=null;uniforms.enabled.value=0;
  delete uniforms.source;
}
export function syncGrassPalette(THREE,uniforms,world){
  if(!uniforms||!world?.width||!world?.height)return;
  const old=uniforms.source,seed=world.seed??1337;
  if(old?.world===world&&old.map===world.map&&old.seed===seed&&old.width===world.width&&old.height===world.height&&old.waterRevision===world.waterTopologyRevision)return;
  const {data,width,height}=buildGrassPaletteData(world);
  disposeGrassPalette(uniforms);
  const texture=new THREE.DataTexture(data,width,height,THREE.RGBAFormat);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.minFilter=texture.magFilter=THREE.LinearFilter;
  texture.wrapS=texture.wrapT=THREE.ClampToEdgeWrapping;
  texture.generateMipmaps=false;texture.flipY=false;texture.needsUpdate=true;
  uniforms.map.value=texture;uniforms.worldSize.value.set(world.width,world.height);uniforms.enabled.value=1;
  // Roads and mowing do not recolor the landscape. A new world, map or seed
  // or changed shore recreates this atlas; road revisions need no palette work.
  uniforms.source={world,map:world.map,seed,width:world.width,height:world.height,waterRevision:world.waterTopologyRevision};
}

const LOOKUP=`
uniform sampler2D uGrassPaletteMap;
uniform vec2 uGrassPaletteWorldSize;
uniform float uGrassPaletteEnabled;
float grassCanopyHash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float grassCanopyNoise(vec2 p){
  vec2 cell=floor(p),f=fract(p);
  f=f*f*(3.0-2.0*f);
  vec4 n=vec4(grassCanopyHash(cell),grassCanopyHash(cell+vec2(1.0,0.0)),grassCanopyHash(cell+vec2(0.0,1.0)),grassCanopyHash(cell+vec2(1.0)));
  return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
}
// Shared by the canopy surface and rooted leaves: small overlapping tufts
// carry light and shade without independent pixel noise or tile-sized blocks.
vec3 grassCanopyVariation(vec2 world){
  vec2 p=mat2(.8,.6,-.6,.8)*world;
  float clump=grassCanopyNoise(p*.74+vec2(17.3,8.1));
  float tuft=grassCanopyNoise(p*vec2(4.5,2.8)+vec2(clump*.35,-clump*.22));
  float light=mix(.76,1.26,smoothstep(.18,.82,tuft))*(.9+clump*.2);
  vec3 tint=mix(vec3(.96,1.025,.94),vec3(1.045,1.0,.92),clump);
  return mix(vec3(1.0),tint*light,uGrassPaletteEnabled);
}
vec3 grassPaletteAt(vec2 world){
  vec2 uv=clamp(world/uGrassPaletteWorldSize,vec2(0.0),vec2(1.0));
  return mix(vec3(1.0),texture2D(uGrassPaletteMap,uv).rgb,uGrassPaletteEnabled);
}`;

const bladeAccentColor=index=>`vec3(${COLORS[index].map(channel=>channel.toFixed(6)).join(',')})`;
const ROOT_COLOR=vegetationColor(0x705139).map(channel=>channel.toFixed(6)).join(',');
const BLADE_PALETTE=`
vec3 grassBladePaletteAt(vec2 world,float detail){
  vec3 dominant=grassPaletteAt(world);
  float rank=fract(sin(dot(floor(world*128.0),vec2(39.346,11.135)))*47453.5453);
  // A minority of straw, light and dark green leaves break up each region.
  // These accents stay attached to their roots when the camera or wind moves.
  vec3 accent=rank<.047?${bladeAccentColor(4)}:rank<.094?${bladeAccentColor(2)}:${bladeAccentColor(0)};
  return mix(dominant,accent,(1.0-step(.10,rank))*.45*detail*uGrassPaletteEnabled)*grassCanopyVariation(world);
}`;

export function applyGrassPaletteToMaterial(material,uniforms,{grass=false,details=false,soil=false,canopyMap=null,lowDensity=false,distanceBand=null}={}){
  const compile=material.onBeforeCompile,key=material.customProgramCacheKey?.()||'';
  material.onBeforeCompile=(shader,renderer)=>{
    compile?.call(material,shader,renderer);
    shader.uniforms.uGrassPaletteMap=uniforms.map;
    shader.uniforms.uGrassPaletteWorldSize=uniforms.worldSize;
    shader.uniforms.uGrassPaletteEnabled=uniforms.enabled;
    if(soil){
      shader.uniforms.uGrassCanopyMap={value:canopyMap};
      shader.uniforms.uGrassMinCover={value:lowDensity?1:0};
      shader.uniforms.uGrassCanopyPixelsPerTile=distanceBand.pixelsPerTile;
      shader.uniforms.uGrassCanopyPerspective=distanceBand.perspective;
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGrassCanopyWorld;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nvGrassCanopyWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
        ${LOOKUP}
        #define GRASS_CANOPY_SOIL
        uniform sampler2D uGrassCanopyMap;
        uniform float uGrassMinCover;
        uniform float uGrassCanopyPixelsPerTile;
        uniform float uGrassCanopyPerspective;
        varying vec3 vGrassCanopyWorld;`)
        .replace('#include <map_fragment>',`
          #include <map_fragment>
          // Finish the blend before the mesh drops from 24 to 12 roots per axis.
          // Sample the same neutral texture as the far ground and the blades.
          vec3 grassSoilColor=diffuseColor.rgb;
          float canopyCover=uGrassCanopyPerspective>.5?smoothstep(2.0,20.0,distance(cameraPosition,vGrassCanopyWorld)):1.0-smoothstep(26.0,60.0,uGrassCanopyPixelsPerTile);
          vec3 canopyColor=texture2D(uGrassCanopyMap,vGrassCanopyWorld.xz/8.0).rgb*grassPaletteAt(vGrassCanopyWorld.xz)*grassCanopyVariation(vGrassCanopyWorld.xz);
          diffuseColor.rgb=mix(grassSoilColor,canopyColor,max(uGrassMinCover,canopyCover)*uGrassPaletteEnabled);
        `);
    }else if(grass){
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>\n${LOOKUP}\n${details?'':BLADE_PALETTE}\nvarying vec3 vGrassPaletteColor;`)
        .replace('#include <project_vertex>',`vGrassPaletteColor=${details?'grassPaletteAt((modelMatrix*vec4(grassRoot,1.0)).xz)*grassCanopyVariation((modelMatrix*vec4(grassRoot,1.0)).xz)':'grassBladePaletteAt((modelMatrix*vec4(grassRoot,1.0)).xz,1.0-bandT*.8)'}*mix(.97,1.03,fract(grassShape.w*1.6180339));\n#include <project_vertex>`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float uGrassPaletteEnabled;\nvarying vec3 vGrassPaletteColor;')
        .replace('#include <map_fragment>',`#include <map_fragment>\ndiffuseColor.rgb*=${details?'mix(vec3(1.0),vGrassPaletteColor,1.0-step(.72,vBladeHeight))':`mix(mix(vec3(1.0),vec3(${ROOT_COLOR}),uGrassPaletteEnabled),vGrassPaletteColor,smoothstep(0.0,.10,vBladeHeight))`};`);
    }else{
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vGrassPaletteWorld;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nvGrassPaletteWorld=(modelMatrix*vec4(transformed,1.0)).xz;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>\n${LOOKUP}\nvarying vec2 vGrassPaletteWorld;`)
        .replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=grassPaletteAt(vGrassPaletteWorld)*grassCanopyVariation(vGrassPaletteWorld);');
    }
  };
  material.customProgramCacheKey=()=>`${key}:grass-palette-atlas-v5:${soil?'canopy':grass?'blade':'ground'}:${details}`;
  return material;
}
