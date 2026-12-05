// CPU-only benchmark for the per-frame citizen model assembly path.
// It exercises 1,024 citizens, changing poses, prints, body morphs and wearables.
// ASSETS_ONLY=1 skips crowd assembly. LAZY=1 measures the renderer's idle and
// walking preload policy. Both environment names start with SUBURBAN_BENCH_.
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';

const assetsOnly=process.env.SUBURBAN_BENCH_ASSETS_ONLY==='1',lazySecondaryClips=process.env.SUBURBAN_BENCH_LAZY==='1';
const root=resolve(process.argv[2]||'.'),population=Math.max(1,Number(process.env.SUBURBAN_BENCH_POPULATION)||1024),frames=assetsOnly?0:Math.max(1,Number(process.env.SUBURBAN_BENCH_FRAMES)||240);
class Attribute{constructor(array,itemSize){this.array=array;this.itemSize=itemSize;this.count=array.length/itemSize;this.needsUpdate=false;}getX(i){return this.array[i*this.itemSize];}getY(i){return this.array[i*this.itemSize+1];}setUsage(){}addUpdateRange(){}}
class Geometry{constructor(){this.attributes={};this.userData={};}setAttribute(name,value){this.attributes[name]=value;return this;}computeBoundingSphere(){}clone(){const copy=new Geometry();copy.userData={...this.userData};for(const [name,a]of Object.entries(this.attributes))copy.attributes[name]=new a.constructor(a.array.slice(),a.itemSize);return copy;}}
class Matrix4{constructor(){this.elements=new Float32Array(16);this.position={x:0,y:0,z:0};}compose(p,q,s){this.position={...p};this.elements.fill(0);this.elements[0]=s.x;this.elements[5]=s.y;this.elements[10]=s.z;this.elements[12]=p.x;this.elements[13]=p.y;this.elements[14]=p.z;this.elements[15]=1;return this;}copy(other){this.elements.set(other.elements);this.position={...other.position};return this;}setPosition(p){this.position={...p};this.elements[12]=p.x;this.elements[13]=p.y;this.elements[14]=p.z;return this;}}
class Vector3{constructor(x=0,y=0,z=0){this.set(x,y,z);}set(x,y,z){Object.assign(this,{x,y,z});return this;}setScalar(n){return this.set(n,n,n);}copy(v){return this.set(v.x,v.y,v.z);}applyMatrix4(m){this.x+=m.position.x;this.y+=m.position.y;this.z+=m.position.z;return this;}}
class Quaternion{setFromAxisAngle(axis,angle){this.angle=angle;this.lying=false;return this;}multiply(){this.lying=true;return this;}}
class Color{setHex(value){this.value=value;this.r=((value>>16)&255)/255;this.g=((value>>8)&255)/255;this.b=(value&255)/255;return this;}lerp(c,t){this.r+=(c.r-this.r)*t;this.g+=(c.g-this.g)*t;this.b+=(c.b-this.b)*t;return this;}}
class Mesh{constructor(geometry,material,count){this.geometry=geometry;this.material=material;this.capacity=count;this.count=0;this.userData={};this.instanceMatrix=new Attribute(new Float32Array(count*16),16);this.instanceColor=null;}setMatrixAt(i,m){this.instanceMatrix.array.set(m.elements,i*16);}getMatrixAt(i,m){m.elements.set(this.instanceMatrix.array.subarray(i*16,(i+1)*16));m.position={x:m.elements[12],y:m.elements[13],z:m.elements[14]};}setColorAt(i,c){this.instanceColor??=new Attribute(new Float32Array(this.capacity*3),3);this.instanceColor.array.set([c.r,c.g,c.b],i*3);}getColorAt(i,c){const at=i*3;c.r=this.instanceColor.array[at];c.g=this.instanceColor.array[at+1];c.b=this.instanceColor.array[at+2];c.value=(Math.round(c.r*255)<<16)|(Math.round(c.g*255)<<8)|Math.round(c.b*255);}dispose(){}}
let materialId=0;const THREE={Vector3,Matrix4,Quaternion,Color,BufferGeometry:Geometry,BufferAttribute:Attribute,Float32BufferAttribute:Attribute,InstancedBufferAttribute:Attribute,InstancedMesh:Mesh,MeshLambertMaterial:class{constructor(options){this.options=options;this.uuid=`material-${++materialId}`;}},DoubleSide:2,DynamicDrawUsage:1};
const {CityCitizenModels}=await import(pathToFileURL(resolve(root,'js/city_citizen_models.js'))),group={children:[],add(x){this.children.push(x);},remove(x){const i=this.children.indexOf(x);if(i>=0)this.children.splice(i,1);}},loadStarted=performance.now(),loadCpuStarted=process.threadCpuUsage(),model=new CityCitizenModels(THREE,group,{lazySecondaryClips,fetchAsset:async url=>({ok:true,text:()=>readFile(new URL(url),'utf8')})});
await model.loading;if(!model.ready)throw Error(model.error||'Citizen models did not load');
const readyMs=performance.now()-loadStarted;
await model._clipChain;
const loadMs=performance.now()-loadStarted,loadCpu=process.threadCpuUsage(loadCpuStarted),loadThreadCpuMs=(loadCpu.user+loadCpu.system)/1000;
const people=Array.from({length:population},(_,id)=>{const c={task:null,path:[],bodyWeightKg:45+(id*37)%130,bodyHeightCm:145+(id*29)%65,wardrobe:[],wearingIndex:-1,lowerWearIndex:-1,headwearIndex:-1,footwearIndex:-1,handwearIndex:-1};if(id%8===0){c.wardrobe.push({piece:'camisa estampada',color:'#e8bd72',printId:['hibisco','palmeiras','frutas-tropicais','flores-miudas'][id%4]});c.wearingIndex=0;}if(id%11===0){c.wardrobe.push({piece:'saia',color:'#824c83'});c.lowerWearIndex=c.wardrobe.length-1;}if(id%13===0){c.wardrobe.push({piece:'chapéu de palha médio',color:'#c19a52'});c.headwearIndex=c.wardrobe.length-1;}if(id%5===0){c.wardrobe.push({piece:'sapatos',color:'#483b31'});c.footwearIndex=c.wardrobe.length-1;}return{id,x:id%64,y:Math.floor(id/64),properties:{render:{color:(id*7919)&0xffffff,size:.9+(id%3)*.05},citizen:c}};});
for(let i=0;i<(assetsOnly?0:30);i++){model.begin(1/60,1);for(const e of people)model.add(e,0);model.end();}
const started=performance.now();for(let frame=0;frame<frames;frame++){model.begin(1/60,1);for(const e of people){const c=e.properties.citizen;if(e.id%3===0){e.x+=.025;if(frame%48===0)c.path=[{x:e.x+1,y:e.y}];else if(c.path.length&&frame%48===1)c.path=[];}if(e.id%3===1&&frame%90<45){c.task='work';c.workCell={x:e.x,y:e.y};}else if(e.id%3===1){c.task=null;c.workCell=null;}model.add(e,0);}model.end();}
const ms=performance.now()-started,signature=[...model.batches,...model.headwearBatches],digest=createHash('sha256');
for(const [key,batch]of signature){digest.update(key);digest.update(String(batch.count));for(const mesh of [batch.mesh,batch.clothingMesh])if(mesh){for(const attribute of [mesh.instanceMatrix,mesh.instanceColor,mesh.geometry.attributes.instanceFat,mesh.geometry.attributes.instancePattern,mesh.geometry.attributes.instanceGarmentColor])if(attribute?.array)digest.update(Buffer.from(attribute.array.buffer,attribute.array.byteOffset,batch.count*attribute.itemSize*Float32Array.BYTES_PER_ELEMENT));}}
// Hash every named source geometry, not only outfits used by this crowd.
// Count attribute payload bytes separately from process heap, GPU memory and
// per-batch clones. Hashing and counting stay outside both measured regions.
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
for(const [key,geometry] of model.frames)recordGeometry(`frame:${key}`,geometry);
for(const [key,outfit] of model.outfits)for(const [part,geometry] of Object.entries(outfit))recordGeometry(`outfit:${key}:${part}`,geometry);
for(const [key,geometry] of model.headwear)recordGeometry(`headwear:${key}`,geometry);
console.log(JSON.stringify({mode:'citizen-render',root,population,frames,assetsOnly,lazySecondaryClips,poseFrames:model.frames.size,readyMs,loadMs,loadThreadCpuMs,sourceGeometries:geometryHashes.size,sourceGeometryBytes,assetChecksum:assetDigest.digest('hex'),ms,msPerFrame:frames?ms/frames:null,batches:model.batches.size,headwearBatches:model.headwearBatches.size,visibleInstances:assetsOnly?0:people.length,checksum:digest.digest('hex')}));
