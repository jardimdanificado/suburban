import {dirtVisual} from './city_dirt.js';

const clamp=n=>Math.max(0,Math.min(1,n));
const linear=n=>{const c=n/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;};
const trees=new WeakMap();
function channels(subject,visual){
  const z=subject?.dirtZones;
  if(!z)return [0,0,0,1];
  return [clamp(Math.max(z.feet||0,z.legs||0)/100),clamp(Math.max(z.torso||0,z.arms||0,z.back||0,z.side||0,z.seat||0)/100),clamp((z.head||0)/100),0];
}
function dirtValues(subject){
  const visual=dirtVisual(subject),level=visual.level>0?clamp(visual.level/100):0,altHex=visual.secondaryHex??visual.hex,altRatio=level>0?clamp(visual.secondaryRatio||0):0;
  return {visual,level,altHex,altRatio,zones:channels(subject,visual)};
}

const fragment=`
if (vEntityDirt.a > 0.001) {
  float y = vEntityDirtPosition.y;
  float lower = (1.0 - smoothstep(0.12 + vEntityDirtZones.x * 0.35, 0.24 + vEntityDirtZones.x * 0.35, y)) * vEntityDirtZones.x;
  float middle = smoothstep(0.12, 0.28, y) * (1.0 - smoothstep(0.80, 0.96, y)) * vEntityDirtZones.y;
  float upper = smoothstep(0.70, 0.90, y) * vEntityDirtZones.z;
  float weight = clamp(max(max(lower, middle), max(upper, vEntityDirtZones.w)), 0.0, 1.0);
  vec3 cell = floor(vEntityDirtPosition * 32.0);
  float grain = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  float dirtPatch = fract(sin(dot(floor(vEntityDirtPosition * 14.0), vec3(41.13, 19.7, 73.9))) * 29431.7);
  float altWeight = clamp(vEntityDirtAlt.a, 0.0, 1.0);
  float colorField = fract(sin(dot(floor(vEntityDirtPosition * 10.0 + 3.7), vec3(73.1, 31.7, 19.3))) * 19341.7) * 0.55 + fract(sin(dot(floor(vEntityDirtPosition * 22.0 + 1.3), vec3(17.7, 59.3, 43.1))) * 31729.3) * 0.45;
  float patchBias = mix(-0.25, 1.25, altWeight);
  float altMask = altWeight > 0.001 ? (1.0 - smoothstep(patchBias - 0.22, patchBias + 0.22, colorField)) : 0.0;
  vec3 washRgb = mix(vEntityDirt.rgb, vEntityDirtAlt.rgb, altWeight);
  vec3 speckRgb = mix(vEntityDirt.rgb, vEntityDirtAlt.rgb, altMask);
  float speck = step(1.0 - clamp(weight * vEntityDirt.a * 0.90, 0.0, 0.90), grain * 0.72 + dirtPatch * 0.28);
  diffuseColor.rgb = mix(diffuseColor.rgb, washRgb, weight * vEntityDirt.a * 0.42);
  diffuseColor.rgb = mix(diffuseColor.rgb, speckRgb * (0.68 + 0.35 * dirtPatch), speck * 0.96);
}`;

function decorate(material,instanced,uniforms=null){
  const compile=material.onBeforeCompile,cacheKey=material.customProgramCacheKey?.call(material)||'';
  material.onBeforeCompile=function(shader,renderer){
    compile?.call(this,shader,renderer);
    if(uniforms)Object.assign(shader.uniforms,uniforms);
    const declarations='\nvarying vec4 vEntityDirt;\nvarying vec4 vEntityDirtAlt;\nvarying vec4 vEntityDirtZones;\nvarying vec3 vEntityDirtPosition;\n';
    const input=instanced?'attribute vec4 instanceEntityDirt;\nattribute vec4 instanceEntityDirtAlt;\nattribute vec4 instanceEntityDirtZones;\nattribute vec3 entityDirtPosition;':'uniform vec4 entityDirt;\nuniform vec4 entityDirtAlt;\nuniform vec4 entityDirtZones;\nuniform vec4 entityDirtBounds;';
    const assign=instanced?'vEntityDirt=instanceEntityDirt;\nvEntityDirtAlt=instanceEntityDirtAlt;\nvEntityDirtZones=instanceEntityDirtZones;\nvEntityDirtPosition=entityDirtPosition;':`
vEntityDirt=entityDirt; vEntityDirtAlt=entityDirtAlt; vEntityDirtZones=entityDirtZones;
vec4 dirtPosition=vec4(transformed,1.0);
#ifdef USE_INSTANCING
  dirtPosition=instanceMatrix*dirtPosition;
#endif
vec3 dirtWorld=(modelMatrix*dirtPosition).xyz;
vEntityDirtPosition=vec3(dirtWorld.x-entityDirtBounds.x,(dirtWorld.y-entityDirtBounds.y)/entityDirtBounds.w,dirtWorld.z-entityDirtBounds.z);`;
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>'+declarations+input);
    if(shader.vertexShader.includes('#include <project_vertex>'))shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',assign+'\n#include <project_vertex>');
    else if(!instanced)shader.vertexShader=shader.vertexShader.replace('gl_Position =',assign.replace('vec4(transformed,1.0)','vec4(position,1.0)')+'\ngl_Position =');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>'+declarations);
    const fragmentAnchor=shader.fragmentShader.includes('#include <color_fragment>')?'#include <color_fragment>':shader.fragmentShader.includes('#include <map_particle_fragment>')?'#include <map_particle_fragment>':'#include <map_fragment>';
    shader.fragmentShader=shader.fragmentShader.replace(fragmentAnchor,fragmentAnchor+'\n'+fragment);
  };
  material.customProgramCacheKey=()=>`${cacheKey}:entity-dirt-${instanced?'instance':'uniform'}-2`;
  material.needsUpdate=true;
  return material;
}

export function enableInstancedDirt(THREE,material){
  return THREE.InstancedBufferAttribute?decorate(material,true):material;
}

// Per-batch clones keep one animation frame's instance attributes from leaking
// into another frame or a batch with a different capacity.
export function instancedDirtGeometry(THREE,source,capacity){
  if(!THREE.InstancedBufferAttribute||!source.clone)return source;
  const geometry=source.clone(),positions=source.attributes.position?.array;
  if(!positions)return geometry;
  let bottom=Infinity,top=-Infinity;
  for(let i=1;i<positions.length;i+=3){bottom=Math.min(bottom,positions[i]);top=Math.max(top,positions[i]);}
  const local=new Float32Array(positions),height=Math.max(.01,top-bottom);
  for(let i=1;i<local.length;i+=3)local[i]=(local[i]-bottom)/height;
  geometry.setAttribute('entityDirtPosition',new THREE.Float32BufferAttribute(local,3));
  geometry.setAttribute('instanceEntityDirt',new THREE.InstancedBufferAttribute(new Float32Array(capacity*4),4));
  geometry.setAttribute('instanceEntityDirtAlt',new THREE.InstancedBufferAttribute(new Float32Array(capacity*4),4));
  geometry.setAttribute('instanceEntityDirtZones',new THREE.InstancedBufferAttribute(new Float32Array(capacity*4),4));
  return geometry;
}

export function setInstanceDirt(mesh,index,subject){
  const attr=mesh.geometry?.attributes?.instanceEntityDirt,alt=mesh.geometry?.attributes?.instanceEntityDirtAlt,zones=mesh.geometry?.attributes?.instanceEntityDirtZones;
  if(!attr||!zones)return;
  const {visual,level,altHex,altRatio,zones:weights}=dirtValues(subject),o=index*4,hex=visual.hex;
  attr.array[o]=linear(hex>>16&255);attr.array[o+1]=linear(hex>>8&255);attr.array[o+2]=linear(hex&255);attr.array[o+3]=level;
  if(alt){alt.array[o]=linear(altHex>>16&255);alt.array[o+1]=linear(altHex>>8&255);alt.array[o+2]=linear(altHex&255);alt.array[o+3]=altRatio;}
  zones.array.set(weights,o);
}
export function copyInstanceDirt(from,to,count){
  for(const name of ['instanceEntityDirt','instanceEntityDirtAlt','instanceEntityDirtZones']){
    const old=from.geometry.attributes[name],next=to.geometry.attributes[name];
    if(old&&next)next.array.set(old.array.subarray(0,count*4));
  }
}
export function flushInstanceDirt(mesh){
  for(const name of ['instanceEntityDirt','instanceEntityDirtAlt','instanceEntityDirtZones'])if(mesh.geometry?.attributes?.[name])mesh.geometry.attributes[name].needsUpdate=true;
}

export function syncTreeDirt(THREE,group,subject,{height=1}={}){
  const {visual,level,altHex,altRatio,zones}=dirtValues(subject);
  let state=trees.get(group);
  if(!state){
    if(!level)return;
    state={materials:new WeakMap(),arrays:new WeakMap(),uniforms:{entityDirt:{value:{x:0,y:0,z:0,w:0}},entityDirtAlt:{value:{x:0,y:0,z:0,w:0}},entityDirtZones:{value:{x:0,y:0,z:0,w:0}},entityDirtBounds:{value:{x:0,y:0,z:0,w:1}}}};
    trees.set(group,state);
  }
  const value=state.uniforms.entityDirt.value,altValue=state.uniforms.entityDirtAlt.value,weights=state.uniforms.entityDirtZones.value,bounds=state.uniforms.entityDirtBounds.value;
  Object.assign(value,{x:linear(visual.hex>>16&255),y:linear(visual.hex>>8&255),z:linear(visual.hex&255),w:level});
  Object.assign(altValue,{x:linear(altHex>>16&255),y:linear(altHex>>8&255),z:linear(altHex&255),w:altRatio});
  Object.assign(weights,{x:zones[0],y:zones[1],z:zones[2],w:zones[3]});
  Object.assign(bounds,{x:group.position.x,y:group.position.y,z:group.position.z,w:Math.max(.01,height)});
  if(!state.meshes||state.children!==(group.children?.length||0)){
    state.meshes=[];state.children=group.children?.length||0;
    group.traverse(object=>{if(object.material&&!object.userData?.worldVesselSelectionRing&&!object.userData?.partyFlagTexture&&!object.material.userData?.boatFlag&&!object.material.wireframe&&!(object.material.opacity<.35)&&object.type!=='Line')state.meshes.push(object);});
  }
  const own=material=>{
    let decorated=state.materials.get(material);
    if(decorated)return decorated;
    if(!material.clone)return material;
    decorated=material.clone();decorated.onBeforeCompile=material.onBeforeCompile;decorated.customProgramCacheKey=material.customProgramCacheKey;
    decorate(decorated,false,state.uniforms);state.materials.set(material,decorated);state.materials.set(decorated,decorated);return decorated;
  };
  for(const object of state.meshes){
    if(Array.isArray(object.material)){
      let materials=state.arrays.get(object.material);
      if(!materials){materials=object.material.map(own);state.arrays.set(object.material,materials);state.arrays.set(materials,materials);}
      object.material=materials;
    }
    else object.material=own(object.material);
  }
}
