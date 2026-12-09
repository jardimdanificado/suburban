import {rainExposed,rainSurfaceHeight} from './city_weather_exposure.js';
import {weatherAtMinute} from './city_weather.js';
import {terrainSurfaceElevation} from './road_terrain_geometry.js?v=low-water-shore-4';
import {TILE_WATER} from './world_gen.js?v=terrain-generation-reset-2-map-default-128';

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const finite=(value,fallback=0)=>Number.isFinite(value)?value:fallback;

function seeded(seed){
  let state=2166136261;
  for(const char of String(seed??0))state=Math.imul(state^char.charCodeAt(0),16777619);
  return ()=>{state+=0x6d2b79f5;let value=state;value=Math.imul(value^value>>>15,value|1);value^=value+Math.imul(value^value>>>7,value|61);return ((value^value>>>14)>>>0)/4294967296;};
}

export function weatherRainBudget({width=32,height=24,mobile=false}={}){
  const area=Math.max(1,finite(width,32)*finite(height,24));
  return clamp(Math.round(area*(mobile ? .20 : .43)),mobile?72:120,mobile?240:720);
}

// Seeded once per viewport bucket. Coverage queries happen only when this
// layout changes, never in the per-frame particle update.
export function buildRainLayout({minX=0,maxX=31,minZ=0,maxZ=23,count=256,seed=0,surfaceAt=()=>0,exposedAt=()=>true}={}){
  const width=Math.max(.01,maxX-minX+1),depth=Math.max(.01,maxZ-minZ+1),random=seeded(seed),drops=[];
  const target=Math.max(0,Math.floor(count)),attemptLimit=target*3+16;
  for(let attempt=0;attempt<attemptLimit&&drops.length<target;attempt++){
    const x=minX+random()*width,z=minZ+random()*depth;
    const height=surfaceAt(x,z);
    if(!Number.isFinite(height)||!exposedAt(x,z,height+.08))continue;
    drops.push({x,z,height,phase:random(),length:.34+random()*.24,driftX:(random()-.5)*.16,driftZ:(random()-.5)*.16});
  }
  return drops;
}

export function addWeatherWetnessShader(material,uniform){
  if(!material?.isMaterial||material.userData?.weatherWetnessShader)return false;
  const previousCompile=material.onBeforeCompile,previousKey=material.customProgramCacheKey;
  material.onBeforeCompile=(shader,renderer)=>{
    previousCompile?.call(material,shader,renderer);
    shader.uniforms.uCityWeatherWetness=uniform;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 vCityWeatherWorldPosition;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvCityWeatherWorldPosition=(modelMatrix*vec4(transformed,1.0)).xyz;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nuniform float uCityWeatherWetness;\nvarying vec3 vCityWeatherWorldPosition;\nfloat cityWeatherGrain(vec2 p){return fract(sin(dot(floor(p*36.0),vec2(127.1,311.7)))*43758.5453)-.5;}')
      .replace('#include <color_fragment>',`#include <color_fragment>
        float cityWeatherExposure=1.0-smoothstep(.08,.42,abs(cityWeatherGrain(vCityWeatherWorldPosition.xz)));
        float cityWeatherSoak=clamp(uCityWeatherWetness*cityWeatherExposure,0.0,1.0);
        diffuseColor.rgb*=mix(1.0,.84,cityWeatherSoak);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.93,.97,1.04),cityWeatherSoak*.45);`);
  };
  material.customProgramCacheKey=()=>`${previousKey?.call(material)||''}:city-weather-wet-ground-v1`;
  material.userData??={};material.userData.weatherWetnessShader=true;
  return true;
}

export function cityWeatherVisualState(city){
  const weather=city?.weather??(city?weatherAtMinute(city.initialSeed??0,city.minute??0):null);
  if(!weather)return {rain:0,clouds:0,wetness:0,windX:0,windY:0};
  return {
    rain:clamp(finite(weather.rain),0,1),clouds:clamp(finite(weather.clouds),0,1),
    wetness:clamp(finite(weather.wetness),0,1),windX:clamp(finite(weather.windX),-1,1),windY:clamp(finite(weather.windY),-1,1),
  };
}

function createRainVisual(THREE,renderer){
  const capacity=720,geometry=new THREE.BufferGeometry(),positions=new Float32Array(capacity*2*3);
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setDrawRange(0,0);
  const material=new THREE.LineBasicMaterial({color:0xb9dbe0,transparent:true,opacity:.5,depthWrite:false,toneMapped:false});
  const lines=new THREE.LineSegments(geometry,material);lines.name='city-weather-rain';lines.frustumCulled=false;lines.renderOrder=4;renderer.scene.add(lines);
  const splashGeometry=new THREE.BufferGeometry(),splashPositions=new Float32Array(capacity*2*3);
  splashGeometry.setAttribute('position',new THREE.BufferAttribute(splashPositions,3));splashGeometry.setDrawRange(0,0);
  const splashMaterial=new THREE.LineBasicMaterial({color:0xd5e7df,transparent:true,opacity:.27,depthWrite:false,toneMapped:false});
  const splashes=new THREE.LineSegments(splashGeometry,splashMaterial);splashes.name='city-weather-splashes';splashes.frustumCulled=false;splashes.renderOrder=5;renderer.scene.add(splashes);
  const puddleGeometry=new THREE.CircleGeometry(1,7);puddleGeometry.rotateX(-Math.PI/2);
  const puddleMaterial=new THREE.MeshBasicMaterial({color:0x8fb7bd,transparent:true,opacity:.19,depthWrite:false,toneMapped:false,side:THREE.DoubleSide});
  const puddles=new THREE.InstancedMesh(puddleGeometry,puddleMaterial,48);puddles.name='city-weather-puddles';puddles.count=0;puddles.frustumCulled=false;puddles.renderOrder=2;renderer.scene.add(puddles);
  puddles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return {lines,splashes,puddles,puddleCapacity:48,drops:[],elapsed:0,layoutKey:'',matrix:new THREE.Matrix4(),position:new THREE.Vector3(),scale:new THREE.Vector3(),quaternion:new THREE.Quaternion(),disposed:false};
}

function cameraBounds(renderer){
  const minX=finite(renderer.renderedMinTx,renderer.camX-16),maxX=finite(renderer.renderedMaxTx,renderer.camX+16);
  const minZ=finite(renderer.renderedMinTy,renderer.camY-12),maxZ=finite(renderer.renderedMaxTy,renderer.camY+12);
  return {minX:Math.max(0,minX-1),maxX:Math.min((renderer.currentWorld?.width||Infinity)-1,maxX+1),minZ:Math.max(0,minZ-1),maxZ:Math.min((renderer.currentWorld?.height||Infinity)-1,maxZ+1)};
}

function rebuildLayout(state,THREE,renderer,city,world,mobile,rain){
  const bounds=cameraBounds(renderer),width=Math.ceil(bounds.maxX-bounds.minX+1),height=Math.ceil(bounds.maxZ-bounds.minZ+1),count=rain>.025?Math.min(mobile?240:720,weatherRainBudget({width,height,mobile})):0;
  const bx=Math.floor(bounds.minX/8),bz=Math.floor(bounds.minZ/8),ex=Math.ceil(bounds.maxX/8),ez=Math.ceil(bounds.maxZ/8),key=`${bx}:${bz}:${ex}:${ez}:${mobile}:${city?.structureRevision||0}`;
  if(key===state.layoutKey)return;
  state.layoutKey=key;
  const seed=(city?.initialSeed??world?.seed??0)^Math.imul(bx+1,0x45d9f3b)^Math.imul(bz+1,0x119de1f3);
  state.drops=buildRainLayout({
    ...bounds,count,seed,
    surfaceAt:(x,z)=>{
      const covered=rainSurfaceHeight(city,x,z);
      return Number.isFinite(covered)?covered:terrainSurfaceElevation(world,x,z);
    },
    exposedAt:(x,z,y)=>rainExposed(city,x,z,y),
  });
  state.lines.geometry.setDrawRange(0,state.drops.length*2);
  state.splashes.geometry.setDrawRange(0,state.drops.length*2);
  const random=seeded(seed^0x51ed270b),puddleCount=Math.min(state.puddleCapacity,mobile?12:30),used=[];
  for(let attempt=0;attempt<puddleCount*4&&used.length<puddleCount;attempt++){
    const x=bounds.minX+random()*(bounds.maxX-bounds.minX),z=bounds.minZ+random()*(bounds.maxZ-bounds.minZ);
    if(world.getTile(Math.floor(x),Math.floor(z))===TILE_WATER)continue;
    const ground=terrainSurfaceElevation(world,x,z),support=rainSurfaceHeight(city,x,z);
    if(Number.isFinite(support)&&Math.abs(support-ground)>.18)continue;
    if(!rainExposed(city,x,z,ground+.06))continue;
    // The geometry is already rotated into the ground plane; leave its instance unrotated.
    state.matrix.compose(state.position.set(x,ground+.045,z),state.quaternion.identity(),state.scale.set(.18+random()*.32,1,.09+random()*.13));
    state.puddles.setMatrixAt(used.length,state.matrix);used.push(1);
  }
  state.puddles.count=used.length;state.puddles.instanceMatrix.needsUpdate=true;
}

function updateDrops(state,conditions,dt,renderer){
  if(dt>0)state.elapsed+=Math.min(.08,dt)*Math.max(0,finite(renderer.weatherSpeed,1));
  const drops=state.drops,positions=state.lines.geometry.attributes.position.array,splashPositions=state.splashes.geometry.attributes.position.array;
  const windX=conditions.windX,windY=conditions.windY,travelSpeed=1.5+conditions.rain*2.3;
  for(let i=0;i<drops.length;i++){
    const drop=drops[i],phase=(drop.phase+state.elapsed*travelSpeed)%1,fall=(1-phase)*7.2;
    const x=drop.x+windX*fall*.095,z=drop.z+windY*fall*.095,y=drop.height+.1+fall;
    const offset=i*6;
    positions[offset]=x;positions[offset+1]=y;positions[offset+2]=z;
    positions[offset+3]=x-windX*drop.length*.18;positions[offset+4]=y+drop.length;positions[offset+5]=z-windY*drop.length*.18;
    const impact=phase<.09&&conditions.rain>.48,span=.12+phase*.06;
    splashPositions[offset]=drop.x-span;splashPositions[offset+1]=drop.height+.055;splashPositions[offset+2]=drop.z+span*.2;
    splashPositions[offset+3]=drop.x+span;splashPositions[offset+4]=drop.height+.055;splashPositions[offset+5]=drop.z-span*.2;
    if(!impact){splashPositions[offset+1]=-100;splashPositions[offset+4]=-100;}
  }
  state.lines.geometry.attributes.position.needsUpdate=true;state.splashes.geometry.attributes.position.needsUpdate=true;
  const rate=conditions.rain;
  state.lines.visible=rate>.025;state.splashes.visible=rate>.36;
  state.lines.material.opacity=.2+rate*.34;state.splashes.material.opacity=.12+rate*.18;
  state.puddles.visible=conditions.wetness>.025;
  state.puddles.material.opacity=.08+conditions.wetness*.14;
}

export function syncCityWeatherRenderer(renderer,THREE,city,world,dt=1/60){
  if(!renderer||!THREE||!world)return;
  renderer.weatherWetnessUniform??={value:0};
  const conditions=cityWeatherVisualState(city);renderer.weatherConditions=conditions;
  renderer.weatherWetnessUniform.value=conditions.wetness;
  let state=renderer.cityWeatherVisual;
  if(!state){state=createRainVisual(THREE,renderer);renderer.cityWeatherVisual=state;}
  if(state.disposed)return;
  rebuildLayout(state,THREE,renderer,city,world,renderer.mobilePerformanceMode===true,conditions.rain);
  updateDrops(state,conditions,dt,renderer);
}

export function clearCityWeatherRenderer(renderer){
  const state=renderer?.cityWeatherVisual;if(!state)return;
  state.disposed=true;
  for(const object of [state.lines,state.splashes,state.puddles]){
    renderer.scene?.remove(object);object.geometry?.dispose();object.material?.dispose();
  }
  renderer.cityWeatherVisual=null;
}

