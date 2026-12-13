import {CARGO_CRATE_SOURCE} from './city_cargo_crate_data.js';

const textureCache=new WeakMap();
const assetURL=new URL('../data/models/caixa_minima50_OBJ/',import.meta.url);
export const CARGO_CRATE_DIMENSIONS=Object.freeze({width:.56,height:.56*.3205/.612,depth:.56*.412/.612});
const crateColors=[0xc35b47,0x4f86b5,0xd7ac46,0x5d9565,0xba7445,0x9475ad,0xd6cbbb,0x555b61];
export function cargoCrateColor(seed=0){
  const value=Number(seed);
  return crateColors[(Number.isFinite(value)?Math.abs(Math.trunc(value)):0)%crateColors.length];
}

// Dimensions are full extents; y names the outside bottom that touches its support.
export function cargoCrateSurface({x=0,y=0,z=0,width=CARGO_CRATE_DIMENSIONS.width,depth=CARGO_CRATE_DIMENSIONS.depth,height=CARGO_CRATE_DIMENSIONS.height}={}){
  const source=CARGO_CRATE_SOURCE,{min,max}=source;
  const scales=[width/(max[0]-min[0]),height/(max[1]-min[1]),depth/(max[2]-min[2])];
  const center=[(min[0]+max[0])/2,min[1],(min[2]+max[2])/2],origin=[x,y,z];
  const positions=new Float32Array(source.positions.length),normals=new Float32Array(source.normals.length);
  for(let i=0;i<positions.length;i+=3){
    let length=0;
    for(let axis=0;axis<3;axis++){
      positions[i+axis]=(source.positions[i+axis]-center[axis])*scales[axis]+origin[axis];
      normals[i+axis]=source.normals[i+axis]/scales[axis];
      length+=normals[i+axis]**2;
    }
    length=Math.sqrt(length)||1;
    for(let axis=0;axis<3;axis++)normals[i+axis]/=length;
  }
  const colors=new Float32Array(positions.length);colors.fill(1);
  return {positions,normals,colors,uvs:new Float32Array(source.uvs)};
}

export function crateGeometry(THREE,options){
  const data=cargoCrateSurface(options),geometry=new THREE.BufferGeometry();
  for(const [name,array,size]of [['position',data.positions,3],['normal',data.normals,3],['color',data.colors,3],['uv',data.uvs,2]])
    geometry.setAttribute(name,new THREE.Float32BufferAttribute(array,size));
  geometry.computeBoundingSphere();return geometry;
}

function crateTextures(THREE){
  if(!THREE.TextureLoader)return {map:null,normalMap:null};
  let textures=textureCache.get(THREE);
  if(!textures){
    const loader=new THREE.TextureLoader();
    const map=loader.load(new URL('caixa_minima50_albedo.png',assetURL).href);
    const normalMap=loader.load(new URL('caixa_minima50_normal.png',assetURL).href);
    if(THREE.SRGBColorSpace!==undefined)map.colorSpace=THREE.SRGBColorSpace;
    // Albedo alpha already contains the identical cutout mask supplied as map_d.
    textures={map,normalMap};textureCache.set(THREE,textures);
  }
  return textures;
}

export function cargoCrateMaterial(THREE){
  const {map,normalMap}=crateTextures(THREE);
  const options={color:0xffffff,side:THREE.DoubleSide,alphaTest:.5,map};
  const material=THREE.MeshStandardMaterial
    ?new THREE.MeshStandardMaterial({...options,normalMap,roughness:.8,metalness:0})
    :new THREE.MeshLambertMaterial(options);
  // Remove the atlas's blue dye before instanceColor supplies the plastic tint.
  // Keep its relief, alpha cutouts and original texture shared by every crate.
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
#ifdef USE_MAP
  float crateShade = clamp(max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) * 10.0, 0.12, 1.0);
  diffuseColor.rgb = vec3(crateShade);
#endif`);
  };
  material.customProgramCacheKey=()=> 'cargo-crate-neutral-atlas-1';
  return material;
}
