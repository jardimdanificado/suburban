// CPU-only benchmark for the per-frame citizen model assembly path.
// It exercises 1,024 citizens, changing poses, prints, body morphs and wearables.
// ASSETS_ONLY=1 skips crowd assembly. LAZY=1 measures the renderer's idle and
// walking preload policy. EAGER_OUTFITS=1 prepares every cut before timing the
// crowd; VERIFY_ALL=1 compares the complete catalogue outside measured regions.
// CITY_CROWD=1 uses generated citizens and their actual starting wardrobes.
// THREE=/absolute/path/to/three.mjs uses real Three.js instead of the CPU stubs.
// All environment names start with SUBURBAN_BENCH_.
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';

const assetsOnly=process.env.SUBURBAN_BENCH_ASSETS_ONLY==='1',lazySecondaryClips=process.env.SUBURBAN_BENCH_LAZY==='1',eagerOutfits=process.env.SUBURBAN_BENCH_EAGER_OUTFITS==='1',verifyAll=process.env.SUBURBAN_BENCH_VERIFY_ALL==='1';
const root=resolve(process.argv[2]||'.'),population=Math.max(1,Number(process.env.SUBURBAN_BENCH_POPULATION)||1024),frames=assetsOnly?0:Math.max(1,Number(process.env.SUBURBAN_BENCH_FRAMES)||240);
const cityCrowd=process.env.SUBURBAN_BENCH_CITY_CROWD==='1';
class Attribute{constructor(array,itemSize){this.array=array;this.itemSize=itemSize;this.count=array.length/itemSize;this.needsUpdate=false;}getX(i){return this.array[i*this.itemSize];}getY(i){return this.array[i*this.itemSize+1];}setUsage(){}addUpdateRange(){}}
class InstancedAttribute extends Attribute { isInstancedBufferAttribute = true; }
class Geometry{constructor(){this.attributes={};this.userData={};this.index=null;}setAttribute(name,value){this.attributes[name]=value;return this;}deleteAttribute(name){delete this.attributes[name];return this;}setIndex(index){this.index=index;return this;}computeBoundingSphere(){}dispose(){}clone(){const copy=new Geometry();copy.userData={...this.userData};copy.index=this.index;for(const [name,a]of Object.entries(this.attributes))copy.attributes[name]=new a.constructor(a.array.slice(),a.itemSize);return copy;}}
class Matrix4{constructor(){this.elements=new Float32Array(16);this.position={x:0,y:0,z:0};}compose(p,q,s){this.position={...p};this.elements.fill(0);this.elements[0]=s.x;this.elements[5]=s.y;this.elements[10]=s.z;this.elements[12]=p.x;this.elements[13]=p.y;this.elements[14]=p.z;this.elements[15]=1;return this;}copy(other){this.elements.set(other.elements);this.position={...other.position};return this;}setPosition(p){this.position={...p};this.elements[12]=p.x;this.elements[13]=p.y;this.elements[14]=p.z;return this;}}
class Vector3{constructor(x=0,y=0,z=0){this.set(x,y,z);}set(x,y,z){Object.assign(this,{x,y,z});return this;}setScalar(n){return this.set(n,n,n);}copy(v){return this.set(v.x,v.y,v.z);}applyMatrix4(m){this.x+=m.position.x;this.y+=m.position.y;this.z+=m.position.z;return this;}}
class Quaternion{setFromAxisAngle(axis,angle){this.angle=angle;this.lying=false;return this;}multiply(){this.lying=true;return this;}}
class Color{setHex(value){this.value=value;this.r=((value>>16)&255)/255;this.g=((value>>8)&255)/255;this.b=(value&255)/255;return this;}lerp(c,t){this.r+=(c.r-this.r)*t;this.g+=(c.g-this.g)*t;this.b+=(c.b-this.b)*t;return this;}}
class Mesh{constructor(geometry,material,count){this.geometry=geometry;this.material=material;this.capacity=count;this.count=0;this.userData={};this.instanceMatrix=new Attribute(new Float32Array(count*16),16);this.instanceColor=null;}setMatrixAt(i,m){this.instanceMatrix.array.set(m.elements,i*16);}getMatrixAt(i,m){m.elements.set(this.instanceMatrix.array.subarray(i*16,(i+1)*16));m.position={x:m.elements[12],y:m.elements[13],z:m.elements[14]};}setColorAt(i,c){this.instanceColor??=new Attribute(new Float32Array(this.capacity*3),3);this.instanceColor.array.set([c.r,c.g,c.b],i*3);}getColorAt(i,c){const at=i*3;c.r=this.instanceColor.array[at];c.g=this.instanceColor.array[at+1];c.b=this.instanceColor.array[at+2];c.value=(Math.round(c.r*255)<<16)|(Math.round(c.g*255)<<8)|Math.round(c.b*255);}dispose(){}}
let materialRandom=0x5eed;Math.random=()=>((materialRandom=(Math.imul(materialRandom,1664525)+1013904223)>>>0)/4294967296);
let materialId=0;const THREE=process.env.SUBURBAN_BENCH_THREE?await import(pathToFileURL(resolve(process.env.SUBURBAN_BENCH_THREE)).href):{Vector3,Matrix4,Quaternion,Color,BufferGeometry:Geometry,BufferAttribute:Attribute,Float32BufferAttribute:Attribute,InstancedBufferAttribute:InstancedAttribute,InstancedMesh:Mesh,MeshLambertMaterial:class{constructor(options){this.options=options;this.uuid=`material-${++materialId}`;}},DoubleSide:2,DynamicDrawUsage:1};
const {CityCitizenModels,RENDERED_GARMENTS}=await import(pathToFileURL(resolve(root,'js/city_citizen_models.js'))),group={children:[],add(x){this.children.push(x);},remove(x){const i=this.children.indexOf(x);if(i>=0)this.children.splice(i,1);}},loadStarted=performance.now(),loadCpuStarted=process.threadCpuUsage(),model=new CityCitizenModels(THREE,group,{lazySecondaryClips,fetchAsset:async url=>({ok:true,text:()=>readFile(new URL(url),'utf8')})});
await model.loading;if(!model.ready)throw Error(model.error||'Citizen models did not load');
const readyMs=performance.now()-loadStarted;
await model._clipChain;
function materializeOutfits(){
 const skirtTops=new Set(['camisa','camisa social','camisa estampada','camiseta','regata','terno','casaco','trapos']);
 for(const key of model.frames.keys())for(const piece of RENDERED_GARMENTS){
  model.outfitFor?.(key,piece,'saia');model.outfitFor?.(key,piece,'saia longa');
  const outfit=model.outfits.get(`${key}:${piece}`);
  if(!outfit?.body||!outfit.clothes)throw Error(`Incomplete outfit: ${key}:${piece}`);
  if(skirtTops.has(piece))for(const part of ['bodyWithSaia','clothesWithSaia','bodyWithSaiaLonga','clothesWithSaiaLonga'])if(!outfit[part])throw Error(`Incomplete outfit: ${key}:${piece}:${part}`);
 }
}
if(eagerOutfits)materializeOutfits();
const loadMs=performance.now()-loadStarted,loadCpu=process.threadCpuUsage(loadCpuStarted),loadThreadCpuMs=(loadCpu.user+loadCpu.system)/1000;
const preloadAssets=assetStats();
let people=Array.from({length:population},(_,id)=>{const c={task:null,path:[],bodyWeightKg:45+(id*37)%130,bodyHeightCm:145+(id*29)%65,wardrobe:[],wearingIndex:-1,lowerWearIndex:-1,headwearIndex:-1,footwearIndex:-1,handwearIndex:-1};if(id%8===0){c.wardrobe.push({piece:'camisa estampada',color:'#e8bd72',printId:['hibisco','palmeiras','frutas-tropicais','flores-miudas'][id%4]});c.wearingIndex=0;}if(id%11===0){c.wardrobe.push({piece:'saia',color:'#824c83'});c.lowerWearIndex=c.wardrobe.length-1;}if(id%13===0){c.wardrobe.push({piece:'chapéu de palha médio',color:'#c19a52'});c.headwearIndex=c.wardrobe.length-1;}if(id%5===0){c.wardrobe.push({piece:'sapatos',color:'#483b31'});c.footwearIndex=c.wardrobe.length-1;}return{id,x:id%64,y:Math.floor(id/64),properties:{render:{color:(id*7919)&0xffffff,size:.9+(id%3)*.05},citizen:c}};});
if(cityCrowd){
 let random=1337,nextId=1;Math.random=()=>((random=(Math.imul(random,1664525)+1013904223)>>>0)/4294967296);
 const {CitySimulation}=await import(pathToFileURL(resolve(root,'js/city_simulation.js'))),{World}=await import(pathToFileURL(resolve(root,'js/world.js')));
 const city=new CitySimulation({world:new World(1,1337,256),population,seed:1337,createEntity:data=>({id:nextId++,destroyed:false,...data})});city.initialize();people=city.citizens.map(c=>c.entity);
}
const warmupStarted=performance.now(),warmupCpuStarted=process.threadCpuUsage();let firstCrowdFrameMs=null,peakWarmupFrameMs=0;
for(let i=0;i<(assetsOnly?0:30);i++){const at=performance.now();model.begin(1/60,1);for(const e of people)model.add(e,0);model.end();const ms=performance.now()-at;if(!i)firstCrowdFrameMs=ms;peakWarmupFrameMs=Math.max(peakWarmupFrameMs,ms);}
const warmupMs=performance.now()-warmupStarted,warmupCpu=process.threadCpuUsage(warmupCpuStarted),renderCpuStarted=process.threadCpuUsage();
let steadyStarted=null,steadyCpuStarted=null,steadyStartOutfits=null;
const started=performance.now();for(let frame=0;frame<frames;frame++){if(frame===Math.floor(frames/2)){steadyStarted=performance.now();steadyCpuStarted=process.threadCpuUsage();steadyStartOutfits=model.outfits.size;}model.begin(1/60,1);for(const e of people){const c=e.properties.citizen;if(e.id%3===0){e.x+=.025;if(frame%48===0)c.path=[{x:e.x+1,y:e.y}];else if(c.path.length&&frame%48===1)c.path=[];}if(e.id%3===1&&frame%90<45){c.task='work';c.workCell={x:e.x,y:e.y};}else if(e.id%3===1){c.task=null;c.workCell=null;}model.add(e,0);}model.end();}
const ms=performance.now()-started,renderCpu=process.threadCpuUsage(renderCpuStarted),signature=[...model.batches,...model.headwearBatches],digest=createHash('sha256'),usedGeometryDigest=createHash('sha256');
const steadyMs=steadyStarted===null?null:performance.now()-steadyStarted,steadyCpu=steadyCpuStarted===null?null:process.threadCpuUsage(steadyCpuStarted),steadyEndOutfits=model.outfits.size;
const materialKeys=new Map();const stableBatchKey=key=>key.replace(/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/ig,id=>{if(!materialKeys.has(id))materialKeys.set(id,`material-${materialKeys.size+1}`);return materialKeys.get(id);});
for(const [rawKey,batch]of signature){const key=stableBatchKey(rawKey);digest.update(key);digest.update(String(batch.count));for(const mesh of [batch.mesh,batch.clothingMesh])if(mesh){for(const attribute of [mesh.instanceMatrix,mesh.instanceColor,mesh.geometry.attributes.instanceFat,mesh.geometry.attributes.instancePattern,mesh.geometry.attributes.instanceGarmentColor])if(attribute?.array)digest.update(Buffer.from(attribute.array.buffer,attribute.array.byteOffset,batch.count*attribute.itemSize*Float32Array.BYTES_PER_ELEMENT));usedGeometryDigest.update(key);for(const [name,attribute]of Object.entries(mesh.geometry.attributes).sort(([a],[b])=>a.localeCompare(b)))if(!name.startsWith('instance')){let array=ArrayBuffer.isView(attribute.array)?attribute.array:new Float32Array(attribute.array);if(mesh.geometry.index){const expanded=new Float32Array(mesh.geometry.index.array.length*attribute.itemSize),input=new Uint32Array(array.buffer,array.byteOffset,array.length),output=new Uint32Array(expanded.buffer);for(let i=0;i<mesh.geometry.index.array.length;i++)for(let j=0;j<attribute.itemSize;j++)output[i*attribute.itemSize+j]=input[mesh.geometry.index.array[i]*attribute.itemSize+j];array=expanded;}usedGeometryDigest.update(name);usedGeometryDigest.update(String(attribute.itemSize));usedGeometryDigest.update(Buffer.from(array.buffer,array.byteOffset,array.byteLength));}}}
// Hash every named source geometry, not only outfits used by this crowd.
// Count attribute payload bytes separately from process heap, GPU memory and
// per-batch clones. Hashing and counting stay outside both measured regions.
function assetStats(){
const geometryHashes=new Map(),assetDigest=createHash('sha256');let sourceGeometryBytes=0;
function recordGeometry(label,geometry){
  if(!geometry?.attributes?.position)return;
  let hash=geometryHashes.get(geometry);
  if(!hash){
    const digest=createHash('sha256');
    for(const [name,attribute] of Object.entries(geometry.attributes).sort(([a],[b])=>a.localeCompare(b))){
      const array=ArrayBuffer.isView(attribute.array)?attribute.array:new Float32Array(attribute.array);
      digest.update(name);digest.update(String(attribute.itemSize));digest.update(Buffer.from(array.buffer,array.byteOffset,array.byteLength));sourceGeometryBytes+=array.byteLength;
    }
    hash=digest.digest('hex');geometryHashes.set(geometry,hash);
  }
  assetDigest.update(JSON.stringify([label,hash]));
}
const named=[];
for(const [key,geometry] of model.frames)named.push([`frame:${key}`,geometry]);
for(const [key,outfit] of model.outfits)for(const [part,geometry] of Object.entries(outfit))named.push([`outfit:${key}:${part}`,geometry]);
for(const [key,geometry] of model.headwear)named.push([`headwear:${key}`,geometry]);
for(const [label,geometry]of named.sort(([a],[b])=>a.localeCompare(b)))recordGeometry(label,geometry);
return {sourceGeometries:geometryHashes.size,sourceGeometryBytes,preparedOutfits:model.outfits.size,assetChecksum:assetDigest.digest('hex')};
}
// Count draw storage outside timing. The checksum above expands indexed inputs
// back into the original triangle stream for exact before/after comparisons.
let drawVertices=0,distinctDrawVertices=0,drawIndexBytes=0,drawAttributeBytes=0,uniqueDrawAttributeBytes=0;const drawAttributes=new Set();
for(const [,batch]of signature)for(const mesh of [batch.mesh,batch.clothingMesh])if(mesh){
 const geometry=mesh.geometry,count=geometry.attributes.position.array.length/3,index=geometry.index?.array;
 drawVertices+=(index?.length||count)*batch.count;distinctDrawVertices+=(index?new Set(index).size:count)*batch.count;drawIndexBytes+=index?.byteLength||0;
 for(const [name,a]of Object.entries(geometry.attributes))if(!name.startsWith('instance')){drawAttributeBytes+=a.array.byteLength;if(!drawAttributes.has(a)){drawAttributes.add(a);uniqueDrawAttributeBytes+=a.array.byteLength;}}
 if(index&&index.some(i=>i>=count))throw Error('Citizen index exceeds vertex buffer');
}
const measuredAssets=assetStats();let completeAssets=null;
if(verifyAll){materializeOutfits();completeAssets=assetStats();}
console.log(JSON.stringify({mode:'citizen-render',threeModule:process.env.SUBURBAN_BENCH_THREE||'stub',root,population,frames,assetsOnly,lazySecondaryClips,eagerOutfits,verifyAll,cityCrowd,poseFrames:model.frames.size,readyMs,loadMs,loadThreadCpuMs,preloadAssets,warmupMs,warmupThreadCpuMs:(warmupCpu.user+warmupCpu.system)/1000,firstCrowdFrameMs,peakWarmupFrameMs,...measuredAssets,ms,renderThreadCpuMs:(renderCpu.user+renderCpu.system)/1000,steadyMs,steadyThreadCpuMs:steadyCpu?(steadyCpu.user+steadyCpu.system)/1000:null,steadyStartOutfits,steadyEndOutfits,msPerFrame:frames?ms/frames:null,batches:model.batches.size,headwearBatches:model.headwearBatches.size,visibleInstances:assetsOnly?0:people.length,drawVertices,distinctDrawVertices,drawIndexBytes,drawAttributeBytes,uniqueDrawAttributeBytes,checksum:digest.digest('hex'),usedGeometryChecksum:usedGeometryDigest.digest('hex'),completeAssets}));
