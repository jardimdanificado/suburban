import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {CITIZEN_MODEL_FRAMES,parseCitizenOBJ,garmentSurface,headwearSurface,citizenAnimation,citizenFrame,citizenIsSleeping,carryBoxFit,CityCitizenModels} from '../js/city_citizen_models.js';
import {createPoseWeightMorph,computeWeightMorphAttributes} from '../js/city_citizen_weight_morph.js';
import {smoothCitizenNormals} from '../js/city_citizen_shading.js';
import {fittedTopSurface,TOP_PIECES} from '../js/city_citizen_tops.js';
import {fittedTrouserSurface,TROUSER_PIECES} from '../js/city_citizen_trousers.js';
import {citizenDrawIndex,citizenDrawGeometry} from '../js/city_citizen_index.js';
import {HEADWEAR_TYPES} from '../js/city_clothing.js';
import {setCitizenHair} from '../js/city_hair.js';
import {CAMPAIGN_PORTRAIT_POSES} from '../js/city_campaign_pose.js';
class Vector3{constructor(x=0,y=0,z=0){this.set(x,y,z);}set(x,y,z){Object.assign(this,{x,y,z});return this;}applyMatrix4(m){const p=m.data?.position||{x:0,y:0,z:0};this.x+=p.x;this.y+=p.y;this.z+=p.z;return this;}}
class Matrix4{constructor(){this.elements=new Float32Array(16);}compose(p,q,s){this.data={position:{...p},angle:q.angle,lying:!!q.lying,scale:{...s}};this.elements.fill(0);this.elements[0]=s.x;this.elements[5]=s.y;this.elements[10]=s.z;this.elements[12]=p.x;this.elements[13]=p.y;this.elements[14]=p.z;this.elements[15]=1;return this;}copy(m){this.data=structuredClone(m.data);this.elements.set(m.elements);return this;}setPosition(p){if(this.data)this.data.position={x:p.x,y:p.y,z:p.z};this.elements[12]=p.x;this.elements[13]=p.y;this.elements[14]=p.z;return this;}}
class Quaternion{setFromAxisAngle(axis,angle){this.angle=angle;this.lying=false;return this;}multiply(){this.lying=true;return this;}}
class Color{setHex(value){this.value=value;this.r=((value>>16)&255)/255;this.g=((value>>8)&255)/255;this.b=(value&255)/255;return this;}}
class BufferGeometry{constructor(){this.attributes={};}setAttribute(k,v){this.attributes[k]=v;}setIndex(index){this.index=index;}computeBoundingSphere(){}}
class Float32BufferAttribute{constructor(array,itemSize){Object.assign(this,{array,itemSize});}}
class InstancedMesh{constructor(geometry,material,capacity){Object.assign(this,{geometry,material,capacity,matrices:[],colors:[],userData:{},instanceMatrix:{array:new Float32Array(capacity*16),setUsage(){}},instanceColor:null});}setMatrixAt(i,m){this.matrices[i]=structuredClone(m.data);this.instanceMatrix.array.set(m.elements,i*16);}getMatrixAt(i,m){m.data=structuredClone(this.matrices[i]);m.elements.set(this.instanceMatrix.array.subarray(i*16,(i+1)*16));}setColorAt(i,c){this.colors[i]=c.value;this.instanceColor??={array:new Float32Array(this.capacity*3)};this.instanceColor.array.set([c.r,c.g,c.b],i*3);}getColorAt(i,c){c.setHex(this.colors[i]);}dispose(){this.disposed=true;}}
const THREE={Vector3,Matrix4,Quaternion,Color,BufferGeometry,Float32BufferAttribute,InstancedMesh,DoubleSide:2,DynamicDrawUsage:1,MeshLambertMaterial:class{constructor(options){this.options=options;}}};
function person(id,x=0,y=0){return {id,x,y,properties:{render:{color:0xc42b24},citizen:{task:null,path:[]}}};}
async function models(options={}){const requests=[],group={meshes:new Set(),add(m){this.meshes.add(m);},remove(m){this.meshes.delete(m);}},model=new CityCitizenModels(THREE,group,{...options,fetchAsset:async url=>{requests.push(String(url));return {ok:true,text:()=>fs.readFile(url,'utf8')};}});await model.loading;return{model,requests,group};}
test('portrait preparation loads one frame and only the photographed shirt without changing animation sources',async()=>{
 const {model,requests}=await models({lazySecondaryClips:true});await model._clipChain;
 const before={requests:requests.length,frames:model.frames.size,outfits:model.outfits.size,hair:model.hair.frames.size,headwear:model.headwear.size},pose={clip:'dancar_samba',frame:7};
 model.ensurePortraitPoseLoaded(pose.clip,pose.frame);model.ensurePortraitPoseLoaded(pose.clip,pose.frame);await model._portraitChain;
 assert.equal(requests.length,before.requests+1);assert(requests.at(-1).endsWith('/dancar_samba/7.obj'));
 assert.equal(model.frames.size,before.frames);assert.equal(model.outfits.size,before.outfits);assert.equal(model.hair.frames.size,before.hair);assert.equal(model.headwear.size,before.headwear);
 const source=model.portraitSource(pose.clip,pose.frame);assert(source);assert.equal(model.portraitSources.size,1);assert.deepEqual(Object.keys(source.outfit),['body','clothes']);
 model.ensureClipLoaded(pose.clip);await model._clipChain;
 const live=model.portraitSource(pose.clip,pose.frame);
 for(const part of ['body','clothes'])for(const name of ['position','normal','weightMorph',...(part==='clothes'?['uv']:[])])assert.deepEqual(source.outfit[part].attributes[name].array,live.outfit[part].attributes[name].array,`${part}: ${name}`);
 assert.deepEqual(source.headFrame,live.headFrame);
});
test('photographic source queue and retained geometry stay bounded across different poses',async()=>{
 const {model}=await models({lazySecondaryClips:true});await model._clipChain;
 const poses=CAMPAIGN_PORTRAIT_POSES.filter(p=>!model.portraitSource(p.clip,p.frame)).slice(0,18);
 for(const p of poses)model.ensurePortraitPoseLoaded(p.clip,p.frame);
 assert.equal(model._loadingPortraits.size,8);await model._portraitChain;assert.equal(model.portraitSources.size,8);
 const first=`${poses[0].clip}:${poses[0].frame}`,old=model.portraitSources.get(first);let disposed=0;
 old.outfit.body.dispose=old.outfit.clothes.dispose=()=>disposed++;
 const retired=model.portraitSources.get(`${poses[1].clip}:${poses[1].frame}`);let retiredParts=0;
 retired.outfit.body.dispose=retired.outfit.clothes.dispose=()=>retiredParts++;
 // Refresh the oldest entry; the next oldest is the first eviction.
 model.portraitSource(poses[0].clip,poses[0].frame);
 for(const p of poses.slice(8)){model.ensurePortraitPoseLoaded(p.clip,p.frame);await model._portraitChain;}
 assert.equal(model.portraitSources.size,16);assert.equal(model._loadingPortraits.size,0);assert(model.portraitSources.has(first));assert.equal(disposed,0);
 assert(!model.portraitSources.has(`${poses[1].clip}:${poses[1].frame}`));assert.equal(retiredParts,2);
 model.ensurePortraitPoseLoaded('morto',999);assert.equal(model._loadingPortraits.size,0);
});
test('failed photographic poses back off and leave queue space for healthy poses and eventual retry',async()=>{
 const {model}=await models({lazySecondaryClips:true});await model._clipChain;
 const poses=CAMPAIGN_PORTRAIT_POSES.filter(p=>!model.portraitSource(p.clip,p.frame)).slice(0,9),requests=[],normalFetch=model.fetchAsset;
 let recover=false;
 model.fetchAsset=async url=>{requests.push(String(url));return !recover&&poses.slice(0,8).some(p=>String(url).endsWith(`/${p.clip}/${p.frame}.obj`))?{ok:false,status:503}:normalFetch(url);};
 for(let pass=0;pass<3;pass++){for(const p of poses)model.ensurePortraitPoseLoaded(p.clip,p.frame);await model._portraitChain;}
 assert(model.portraitSource(poses[8].clip,poses[8].frame));assert.equal(requests.length,9);assert.equal(model._loadingPortraits.size,0);
 recover=true;const retry=poses[0];model._portraitRetryAfter.set(`${retry.clip}:${retry.frame}`,performance.now()-1);
 model.ensurePortraitPoseLoaded(retry.clip,retry.frame);await model._portraitChain;
 assert(model.portraitSource(retry.clip,retry.frame));assert(!model._portraitRetryAfter.has(`${retry.clip}:${retry.frame}`));assert.equal(requests.length,10);
});
test('garment cuts preserve per-face morphs and smooth their own edges in standing and walking poses', async () => {
  const {model} = await models({lazySecondaryClips: true});
  await model._clipChain;
  for (const key of ['idle:0', 'caminhar:2']) {
    const morph = createPoseWeightMorph({positions: model.frames.get(key).attributes.position.array});
    const shirt = model.outfits.get(`${key}:camisa`), dress = model.outfits.get(`${key}:vestido`);
    for (const geometry of [shirt.body, shirt.bodyWithSaia, shirt.bodyWithTrousers, dress.body]) {
      const a = geometry.attributes, positions = a.position.array;
      const expected = computeWeightMorphAttributes(positions, morph);
      const smooth = smoothCitizenNormals(positions, a.normal.array, [expected.weightNormalLinear, expected.weightNormalQuadratic]);
      assert.deepEqual(a.weightMorph.array, expected.weightMorph);
      assert.deepEqual(a.weightNormalLinear.array, smooth.derivatives[0]);
      assert.deepEqual(a.weightNormalQuadratic.array, smooth.derivatives[1]);
    }
    for(const [piece,garment] of [['camisa',shirt],['calça',model.outfits.get(`${key}:calça`)]]){
      const data={positions:model.frames.get(key).attributes.position.array},surface=TOP_PIECES.has(piece)?fittedTopSurface(data,piece,morph):fittedTrouserSurface(data,piece,morph);
      const smooth=smoothCitizenNormals(surface.positions,surface.normals,[surface.normalLinear,surface.normalQuadratic]),attributes=garment.clothes.attributes;
      assert.deepEqual(attributes.position.array,surface.positions,`${key}: independent ${piece} mesh`);
      assert.deepEqual(attributes.weightMorph.array,surface.morphDeltas,`${key}: cloth bindings retain interpolated body motion`);
      assert.deepEqual(attributes.normal.array,smooth.normals);
      assert.deepEqual(attributes.weightNormalLinear.array,smooth.derivatives[0]);
      assert.deepEqual(attributes.weightNormalQuadratic.array,smooth.derivatives[1]);
    }
  }
});
const frameCount=Object.values(CITIZEN_MODEL_FRAMES).reduce((sum,frames)=>sum+frames.length,0);
test('identical garment cuts share pose geometry without sharing materials or instance attributes',async()=>{
 const {model}=await models({lazySecondaryClips:true});await model._clipChain;
 const dress=model.outfits.get('idle:0:vestido'),printed=model.outfits.get('idle:0:vestido estampado');
 assert.equal(dress.body,printed.body);
 assert.notEqual(dress.material,printed.material);
 assert.notEqual(dress.clothes,printed.clothes);
 assert.equal(dress.clothes.attributes.uv,undefined);
 assert(printed.clothes.attributes.uv);
 assert.notEqual(dress.body,model.outfits.get('caminhar:2:vestido').body);
 // Match Three.js's static/instance boundary while retaining the small test fixture.
 const source=dress.body;source.userData={};let clones=0;
 source.clone=()=>{clones++;const geometry=new BufferGeometry();geometry.setIndex=index=>{geometry.index=index;};for(const [key,a]of Object.entries(source.attributes))geometry.setAttribute(key,new Float32BufferAttribute(a.array.slice(),a.itemSize));return geometry;};
 model.THREE={...THREE,BufferAttribute:Float32BufferAttribute,InstancedBufferAttribute:Float32BufferAttribute};
 const first=model.instancedGeometry(source,2),second=model.instancedGeometry(printed.body,2);
 assert.equal(clones,0);assert.notEqual(first,second);
 assert.equal(first.attributes.instanceFat.itemSize,2);
 assert.equal(first.attributes.instanceDirtPacked.itemSize,2);
 assert.equal(first.attributes.instanceDirtZones.itemSize,2);
 assert.equal(first.attributes.instancePattern,undefined);
 first.attributes.instanceFat.array[0]=1;
 assert.equal(second.attributes.instanceFat.array[0],0);
 assert.equal(source.attributes.instanceFat,undefined);
 assert.notEqual(first.attributes.position.array,source.attributes.position.array);
 assert.equal(first.attributes.position,second.attributes.position);
 assert(first.index);assert.equal(first.index,second.index);assert.equal(source.index,undefined);
});
test('all supplied OBJ frames parse as finite triangular meshes with shared world scale',async()=>{
 const {model,requests}=await models();assert(model.ready);assert.equal(requests.length,frameCount);assert.equal(model.frames.size,frameCount);
 for(const [clip,frames]of Object.entries(CITIZEN_MODEL_FRAMES))for(const frame of frames){const geometry=model.frames.get(`${clip}:${frame}`),p=geometry.attributes.position.array,n=geometry.attributes.normal.array;assert(p.length>0);assert(p.every(Number.isFinite));assert(n.every(Number.isFinite));assert.equal(p.length,n.length);assert(Math.max(...p.filter((_,i)=>i%3===1))<1.25);assert(Math.min(...p.filter((_,i)=>i%3===1))>=-.001);}
 const sources=new Set([...model.frames.values(),...model.headwear.values()]);
 for(const outfit of model.outfits.values())for(const part of Object.values(outfit))if(part?.attributes?.position)sources.add(part);
 let indexed=0;
 for(const source of sources){
  const index=citizenDrawIndex({BufferAttribute:Float32BufferAttribute},source);if(!index)continue;indexed++;
  const count=source.attributes.position.array.length/3;assert.equal(index.array.length,count);
  for(const [name,a]of Object.entries(source.attributes)){
   const bits=new Uint32Array(a.array.buffer,a.array.byteOffset,a.array.length);let equal=true;
   for(let i=0;i<count&&equal;i++)for(let j=0;j<a.itemSize;j++)if(bits[i*a.itemSize+j]!==bits[index.array[i]*a.itemSize+j]){equal=false;break;}
   assert(equal,`${name} retains every triangle input`);
  }
  assert.equal(source.index,undefined);
  const draw=citizenDrawGeometry({BufferAttribute:Float32BufferAttribute,BufferGeometry},source);
  for(const [name,a]of Object.entries(source.attributes)){
   const original=new Uint32Array(a.array.buffer,a.array.byteOffset,a.array.length),packed=draw.attributes[name].array,bits=new Uint32Array(packed.buffer,packed.byteOffset,packed.length);let equal=true;
   for(let i=0;i<count&&equal;i++)for(let j=0;j<a.itemSize;j++)if(original[i*a.itemSize+j]!==bits[draw.index.array[i]*a.itemSize+j]){equal=false;break;}
   assert(equal,`${name} retains every compact triangle input`);
  }
 }
 assert(indexed>10000,'index all supplied poses, garment combinations and accessories');
});
test('OBJ parser triangulates quads, resolves negative indices and rejects invalid meshes',()=>{
 const data=parseCitizenOBJ('v 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nf -4 -3 -2 -1');assert.equal(data.triangles,2);assert.equal(data.positions.length,18);assert(data.normals.every(Number.isFinite));
 assert.throws(()=>parseCitizenOBJ('v NaN 0 0\nf 1 1 1'));
 assert.throws(()=>parseCitizenOBJ('v 0 0 0\nf 0 1 1'));
 assert.throws(()=>parseCitizenOBJ('v 0 0 0\nf 2 1 1'));
 assert.throws(()=>parseCitizenOBJ('v 0 0 0'));
});
test('OBJ padding is removed without changing the order of real anatomical faces',()=>{
 const data=parseCitizenOBJ('v 0 0 0\nv 1 0 0\nv 0 1 0\nv 0 0 1\nf 1 2 3\nf 1 2 2\nf 1 3 4');
 assert.equal(data.triangles,2);
 assert.deepEqual([...data.positions],[0,0,0,1,0,0,0,1,0,0,0,0,0,1,0,0,0,1]);
 assert.throws(()=>parseCitizenOBJ('v 0 0 0\nv 1 0 0\nf 1 2 2'),/modelo sem faces/);
});
test('clothes stay on the chest, thighs, hands and feet in every supplied pose',async()=>{
 const {model}=await models();assert(model.ready);
 const containsFace=(geometry,face)=>{
  const data=geometry.attributes.position.array;
  for(let i=0;i<data.length;i+=9)if(face.every((n,j)=>data[i+j]===n))return true;
  return false;
 };
 // IDs refer to the anatomical source surface: 0 foot, 1 thigh, 9 torso,
 // 13 head, 54 shin, 82 hand. Export padding must not shift these IDs.
 const checks=[
  ['camisa',9,true],['camisa',13,false],['camisa',82,false],
  ['camiseta',9,true],['camiseta',13,false],
  ['vestido',13,false],['vestido',82,false],
  ['maiô',13,false],['maiô',82,false],
  ['calça',1,true],['calça',9,false],['calça',13,false],['calça',82,false],
  ['shorts',1,true],['shorts',54,false],['shorts',9,false],
  ['sapatos',0,true],['sapatos',82,false],
  ['luvas',82,true],['luvas',0,false],['luvas',13,false],
 ];
 for(const [key,geometry] of model.frames){
  const positions=geometry.attributes.position.array;assert.equal(positions.length/9,246,key);
  for(const [piece,id,covered] of checks){
   const face=positions.subarray(id*9,id*9+9),outfit=model.outfits.get(`${key}:${piece}`);
   const independent=TOP_PIECES.has(piece)||TROUSER_PIECES.has(piece);
   assert.equal(containsFace(outfit.clothes,face),independent?false:covered,`${key}: ${piece}, anatomical face ${id}`);
   assert.equal(containsFace(outfit.body,face),!covered,`${key}: exposed skin, ${piece}, anatomical face ${id}`);
  }
  for(const piece of ['calça','sapatos','botas','luvas']){
   assert.deepEqual(model.headwear.get(`${key}:${piece}`).attributes.position.array,model.outfits.get(`${key}:${piece}`).clothes.attributes.position.array,`${key}: fitted ${piece} faces must not separate at flat-normal seams`);
  }
 }
});
test('continuous dresses retain their fitted torso and hem instead of trouser faces',async()=>{
 const {model}=await models({lazySecondaryClips:true});await model._clipChain;assert(model.ready);
 const containsFace=(geometry,face)=>{const data=geometry.attributes.position.array;for(let i=0;i<data.length;i+=9)if(face.every((n,j)=>data[i+j]===n))return true;return false;};
 const containsTriangle=(geometry,face)=>{const data=geometry.attributes.position.array,key=face.join(',');for(let i=0;i<data.length;i+=9)if([0,1,2].map(c=>Array.from(data.subarray(i+c*3,i+c*3+3)).join(',')).sort().join('|')===Array.from({length:3},(_,c)=>Array.from(face.subarray(c*3,c*3+3)).join(',')).sort().join('|'))return true;return false;};
 for(const [key,body]of model.frames)for(const piece of ['vestido','vestido estampado','vestido solto']){const p=body.attributes.position.array,dress=model.outfits.get(`${key}:${piece}`),cloth=dress.clothes;
  assert(containsFace(cloth,p.subarray(9*9,10*9)),`${key}: dress follows the torso`);
  assert(containsTriangle(cloth,p.subarray(9,18)),`${key}: dress includes the skirt's fitted inner lining`);
  assert(!containsFace(cloth,p.subarray(54*9,55*9)),`${key}: dress does not continue down the shins like trousers`);
  assert(!containsFace(cloth,p.subarray(13*9,14*9)),`${key}: dress leaves the head uncovered`);
  for(const name of ['weightMorph','weightNormalLinear','weightNormalQuadratic','skirtMorph','skirtNormalLinear','skirtNormalQuadratic'])assert.equal(cloth.attributes[name].array.length,cloth.attributes.position.array.length,`${key}: ${name} covers the continuous dress`);
  if(piece==='vestido solto')assert(cloth.attributes.uv,`${key}: loose dresses support applied prints`);
 }
 const entity=person(0),c=entity.properties.citizen;
 c.wardrobe=[{piece:'vestido solto',color:'#329ac1'}];c.wearingIndex=0;
 model.begin(0,0);model.add(entity,0);model.end();
 const batch=model.batches.get('idle:0:vestido solto:shared');
 assert.equal(batch.clothingMesh.material,model.dressMaterial);
 assert.equal(batch.clothingMesh.geometry,model.outfits.get('idle:0:vestido solto').clothes);
});
test('skirt instances retain their bound morph attributes and tops are tucked above the pelvis',async()=>{
 const {model}=await models({lazySecondaryClips:true});await model._clipChain;assert(model.ready);
 const containsFace=(geometry,face)=>{
  const data=geometry.attributes.position.array;
  for(let i=0;i<data.length;i+=9)if(face.every((n,j)=>data[i+j]===n))return true;
  return false;
 };
 for(const [key,geometry] of model.frames)for(const piece of ['saia','saia longa','saia solta','saia longa solta']){
  const skirt=model.outfits.get(`${key}:${piece}`).clothes;
  assert.equal(model.headwear.get(`${key}:${piece}`),skirt);
  for(const name of ['skirtMorph','skirtNormalLinear','skirtNormalQuadratic'])assert.equal(skirt.attributes[name].array.length,skirt.attributes.position.array.length,`${key}: fitted skirt shader data`);
  const top=model.outfits.get(`${key}:camiseta`),tucked=top[piece.includes('longa')?'clothesWithSaiaLonga':'clothesWithSaia'],p=geometry.attributes.position.array;
  const morph=createPoseWeightMorph({positions:p}),mask=garmentSurface(246,piece),expected=fittedTopSurface({positions:p},'camiseta',morph,{tuckedMask:mask});
  assert.deepEqual(tucked.attributes.position.array,expected.positions,`${key}: torso keeps its independent tucked top`);
  assert(containsFace(top.bodyWithSaia,p.subarray(13*9,14*9)),`${key}: head stays exposed`);
  assert(!containsFace(tucked,p.subarray(48*9,49*9)),`${key}: top must not protrude through the skirt at the pelvis`);
 }
 const e=person(0),c=e.properties.citizen;
 c.wardrobe=[{piece:'camiseta',color:'#e6bd43'},{piece:'saia',color:'#3c9793'}];c.wearingIndex=0;c.lowerWearIndex=1;
 for(const piece of ['saia','saia longa','saia solta','saia longa solta']){
  c.wardrobe[1].piece=piece;model.begin(0,0);model.add(e,0);model.end();
  const top=model.outfits.get('idle:0:camiseta'),batch=model.batches.get(`idle:0:camiseta:shared+${piece}`);
  assert.equal(batch.clothingMesh.geometry,top[piece.includes('longa')?'clothesWithSaiaLonga':'clothesWithSaia']);
  assert.equal(model.headwearBatches.get(`idle:0:${piece}`).mesh.material,model.skirtMaterial);
 }
});
test('hat meshes share one normalized shape while each animated frame retains its own head anchor',async()=>{
 const pieces=['boné','cartola','chapéu','chapéu nordestino','chapéu de cangaceiro','chapéu de couro','chapéu de vaqueiro','chapéu de palha pequeno','chapéu de palha médio','chapéu de palha grande','cesta'];
 for(const piece of pieces){let reference=null;const anchors=[];for(let frame=0;frame<5;frame++){
  const text=await fs.readFile(new URL(`../data/animals/humano/run/${frame}.obj`,import.meta.url),'utf8'),surface=headwearSurface(parseCitizenOBJ(text),piece);anchors.push(surface.anchor);
  if(!reference)reference=surface;else{
   assert.equal(surface.positions.length,reference.positions.length,piece);assert.equal(surface.normals.length,reference.normals.length,piece);
   for(let i=0;i<surface.positions.length;i++)assert.ok(Math.abs(surface.positions[i]-reference.positions[i])<1e-6,`${piece} vertex ${i}`);
   for(let i=0;i<surface.normals.length;i++)assert.ok(Math.abs(surface.normals[i]-reference.normals[i])<1e-6,`${piece} normal ${i}`);
  }
 }
 assert(anchors.every(anchor=>Number.isFinite(anchor.x)&&Number.isFinite(anchor.y)&&Number.isFinite(anchor.z)),piece);
 }
});
test('cap numbers and selection outlines share the fitted head transform through poses and weight changes',async()=>{
 const {model}=await models(),e=person(17),c=e.properties.citizen;
 c.bodyHeightCm=170;c.bodyWeightKg=61;
 c.wardrobe=[{piece:'camiseta',color:'#657b70'},{piece:'boné',color:'#bc7456',garmentId:'cap-1',partyNumber:27}];
 c.wearingIndex=0;c.headwearIndex=1;c.political={partyCapId:'cap-1'};
 const snapshots=[];
 for(const clip of ['idle','acenar','escalar','dormindo','nadar','dancar_breakdance'])for(const weight of [61,160]){
  c.combatAnimation={clip,sequence:17};c.bodyWeightKg=weight;
  for(let repeat=0;repeat<2;repeat++){
   const outlines=new Map();
   model.begin(0,0);model.clock=0;
   model.add(e,0,{perspective:true,outline:{add(source,matrix){outlines.set(source,Array.from(matrix.elements));}}});model.end();
   const cap=model.headwearBatches.get('boné'),number=model.headwearBatches.get('party-number-27');
   assert.equal(cap.count,1);assert.equal(number.count,1);
   const actual=Array.from(cap.mesh.instanceMatrix.array.subarray(0,16));
   assert.deepEqual(Array.from(number.mesh.instanceMatrix.array.subarray(0,16)),actual,`${clip}, ${weight}: printed number stays on the cap`);
   for(const piece of ['boné','party-number-27']){
    const outline=outlines.get(model.headwear.get(`static:${piece}`));
    assert(outline,`${piece}: selection includes the accessory`);
    outline.forEach((value,i)=>assert(Math.abs(value-actual[i])<1e-6,`${piece}: selection follows visible geometry`));
   }
   if(!repeat)snapshots.push(actual);
  }
 }
 for(let i=0;i<snapshots.length;i+=2)assert.notDeepEqual(snapshots[i],snapshots[i+1],'weight invalidates the accessory transform cache');
 assert.notDeepEqual(snapshots[0],snapshots[2],'a raised arm pose follows the head');
 assert.equal([...model.headwear.keys()].filter(key=>key.endsWith('party-number-27')).length,1,'all poses share one printed number geometry');
});
test('every catalog hat renders with a shared fitted mesh and only the visor keeps the full hairstyle',async()=>{
 const {model}=await models({lazySecondaryClips:true});await model._clipChain;
 const e=person(17),c=e.properties.citizen;setCitizenHair(c,{style:'social',color:'#35251c'});
 c.bodyHeightCm=170;c.wearingIndex=0;c.headwearIndex=1;
 for(const piece of HEADWEAR_TYPES){
  c.wardrobe=[{piece:'camiseta',color:'#657b70'},{piece,color:'#bc7456'}];
  const source=model.headwear.get(`static:${piece}`);assert(source,`${piece}: catalog has a rendered mesh`);
  for(const clip of ['idle','run'])for(const weight of [61,160])for(let repeat=0;repeat<2;repeat++){
   c.combatAnimation={clip,sequence:17};c.bodyWeightKg=weight;
   const outlines=new Map();model.begin(0,0);model.clock=.15;
   assert(model.add(e,2,{perspective:true,outline:{add(geometry,matrix){outlines.set(geometry,Array.from(matrix.elements));}}}));model.end();
   const batch=model.headwearBatches.get(piece);assert.equal(batch.count,1,`${piece}: visible accessory`);
   assert.equal(batch.mesh.geometry,source,`${piece}: all poses reuse the fitted mesh`);
   assert.equal(batch.mesh.material,model.hair.material,`${piece}: rigid mesh avoids a second body-weight deformation`);
   assert.equal(batch.mesh.colors[0],0xbc7456,`${piece}: garment color reaches its accessory`);
   const actual=Array.from(batch.mesh.instanceMatrix.array.subarray(0,16));assert(actual.every(Number.isFinite));
   outlines.get(source).forEach((value,i)=>assert(Math.abs(value-actual[i])<1e-6,`${piece}: selection follows the hat`));
   const hairKey=`social:${piece==='viseira'?'open':'covered'}`;
   assert.equal(model.hair.batches.get(hairKey)?.count,1,`${piece}: expected hairstyle coverage`);
   assert.equal(model.hair.active.size,1,`${piece}: changing accessories does not leave stale hair visible`);
   assert.equal(model.activeHeadwearBatches.size,1,`${piece}: changing accessories hides the previous hat`);
  }
 }
 assert.equal([...model.headwear.keys()].filter(key=>key.startsWith('static:')&&!key.includes('tool:')&&!key.includes('carry-box')).length,HEADWEAR_TYPES.size+1,'one shared mesh per hat and the basket');
});
test('animation distinguishes actual movement, on-site work, idle and bicycle poses',()=>{
 assert.equal(CITIZEN_MODEL_FRAMES.patins,undefined);
 assert.equal(citizenAnimation({task:null,path:[]}), 'idle');assert.equal(citizenAnimation({task:'work',path:[],workCell:{x:0,y:0}}), 'use');assert.equal(citizenAnimation({task:'work',path:[{}]},true),'run');
 assert.equal(citizenAnimation({task:'work',path:[{}]},false),'idle');assert.equal(citizenAnimation({ridingVehicleId:1,ridingVehicleKind:'bicicleta',mobilityTrip:{stage:'riding'}},true),'pedalar');assert.equal(citizenAnimation({ridingVehicleId:2,ridingVehicleKind:'patinete'},true),'patinete');assert.equal(citizenAnimation({ridingVehicleId:3,ridingVehicleKind:'skate'},true),'skate');assert.equal(citizenAnimation({ridingVehicleId:4,ridingVehicleKind:'carrinho'},true),'empurrar_carrinho');assert.deepEqual(citizenFrame('mount',.3),{clip:'use',frame:0});assert.deepEqual(citizenFrame('passenger',.3),{clip:'use',frame:0});
 assert.deepEqual([0,.125,.25].map(time=>citizenFrame('pedal',time).frame),[0,2,4]);
 assert.notEqual(citizenFrame('run',0).frame,citizenFrame('run',.15).frame);assert.equal(citizenFrame('use',.5).frame,0);assert.equal(citizenFrame('seated',.5).frame,2);assert.equal(citizenFrame('use',.75).frame,1);
});
test('1024 people share at most nine frame batches and preserve political colors through growth',async()=>{
 const {model,group,requests}=await models();model.begin(.016,1);
 const people=Array.from({length:1024},(_,id)=>person(id));
 for(let i=0;i<people.length;i++){const e=people[i];e.properties.render.color=i;assert(model.add(e,3));}model.end();assert.equal(group.meshes.size,1+model.hair.batches.size);assert(model.hair.batches.size<=12);const b=[...model.batches.values()][0];assert.equal(b.mesh.count,1024);assert.equal(b.mesh.colors[0],0);assert.equal(b.mesh.colors[900],900);assert.equal(b.mesh.matrices[0].position.y,3);assert.equal(requests.length,frameCount);
 model.begin(.05,1);for(let i=0;i<people.length;i++){const e=people[i];if(i%3===0)e.x+=1;else if(i%3===1){e.properties.citizen.task='work';e.properties.citizen.workCell={x:e.x,y:e.y};}model.add(e,3);}model.end();assert.equal([...model.batches.values()].reduce((n,b)=>n+b.count,0),1024);assert(group.meshes.size-model.hair.batches.size<=9);assert(group.meshes.size-model.hair.batches.size>=7);
 model.begin(.016,1);model.end();assert.equal(b.mesh.count,0);
});
test('heading follows movement, indoor bodies are shown, first-person bodies stay hidden, pause freezes animation',async()=>{
 const {model}=await models(),e=person(1);model.begin(.1,1);model.add(e,2);e.x=1;model.begin(.1,1);model.add(e,2);model.end();const run=[...model.batches.entries()].find(([key,b])=>key.startsWith('run')&&b.count);assert(run);assert.equal(run[1].mesh.matrices[0].angle,Math.PI/2);
 const clock=model.clock;model.begin(1,0);assert.equal(model.clock,clock);model.add(e,2);model.end();assert.equal([...model.batches.values()].reduce((n,b)=>n+b.count,0),1);
 model.begin(.1,1);model.add(e,2,{hidden:true});model.end();assert.equal([...model.batches.values()].reduce((n,b)=>n+b.count,0),0);
 e.properties.citizen.indoorLocation={buildingId:1,position:{x:4,y:5,z:1.8}};model.begin(.1,1);model.add(e,2);model.end();assert.equal([...model.batches.values()].reduce((n,b)=>n+b.count,0),1);
});
test('a walking interior resident keeps the physical position and walking pose instead of snapping to furniture',async()=>{
 const {model}=await models(),e=person(1),c=e.properties.citizen;
 c.task='food';c.path=[];c.indoorLocation={buildingId:1,position:{x:2,y:3,z:0},path:[{x:2,y:3.5,z:0}]};
 c.furnitureUse={pose:'lying',posePoint:{x:50,y:50,z:0}};
 model.begin(.05,1);model.add(e,0);model.end();
 const walking=[...model.batches.entries()].find(([key,b])=>key.startsWith('run')&&b.count);assert(walking,'the body uses the walking animation while crossing the door');
 assert.equal(walking[1].mesh.matrices[0].position.x,2);assert.equal(walking[1].mesh.matrices[0].position.z,3);
});
test('doorway movement faces its travel direction despite a stale queue target between snapshots',async()=>{
 const {model}=await models({lazySecondaryClips:true});await model._clipChain;
 const e=person(92,3.5,4.5),c=e.properties.citizen;
 c.task='food';c._renderPathActive=false;c.facingTarget={x:3.5,y:4.5};
 const draw=()=>{model.begin(1/60,1);model.add(e,0);model.end();return [...model.batches.values()].find(b=>b.count).mesh.matrices[0];};
 draw();e.x=3.7;
 assert.equal(draw().angle,Math.PI/2,'an old queue target must not reverse a moving body');
 c._renderPathActive=true;
 assert.equal(draw().angle,Math.PI/2,'the active internal route retains heading between motion packets');
 c._renderPathActive=false;c.facingTarget={x:3.7,y:5.5};
 assert.equal(draw().angle,0,'a stationary citizen can still face a new interaction target');
 c.seated=true;c.furnitureUse={type:'bench',seated:true};c.facingTarget={x:2.7,y:4.5};e.x=3.72;
 assert.equal(draw().angle,-Math.PI/2,'a confirmed seated pose retains its facing despite position jitter');
});
test('an explicit compact exit ignores an old indoor position while outdoor seats retain their pose point',async()=>{
 const {model}=await models({lazySecondaryClips:true});await model._clipChain;
 const e=person(93,1,2),c=e.properties.citizen;
 c.indoorLocation={buildingId:1,position:{x:10,y:11,z:0},path:[]};
 const draw=()=>{model.begin(1/60,1);model.add(e,0);model.end();return [...model.batches.values()].find(b=>b.count).mesh.matrices[0].position;};
 assert.equal(draw().x,10,'local simulation still uses its indoor position without a compact stream');
 c._renderIndoorPosition={x:9,y:8,z:0};assert.equal(draw().x,9);
 c._renderIndoorPosition=null;c._renderInside=false;
 assert.equal(draw().x,1,'null means the resident has left, not that its old indoor position should return');
 assert.equal(draw().z,2);
 c.task='food';c.seated=true;c.furnitureUse={type:'chair',seated:true,posePoint:{x:10,y:11,z:1.8}};
 assert.equal(draw().x,1,'an old indoor chair must not anchor someone who has already left');
 assert.equal(draw().z,2);assert.equal(citizenAnimation(c),'idle');
 c.furnitureUse={pose:'lying',posePoint:{x:10,y:11,z:1.8}};
 assert.equal(draw().x,1,'an old indoor bed must not anchor someone who has already left');
 c.task='energy';c.sleep={active:true};c.indoorLocation.roomType='bedroom';assert.equal(citizenIsSleeping(c),false);
 c.indoorLocation=null;c.task='sit';c.seated=true;c.furnitureUse={type:'chair',seated:true,posePoint:{x:5,y:6,z:0}};
 assert.equal(draw().x,5,'an outdoor seat remains valid when the compact stream says outdoors');
 assert.equal(draw().z,6);
});
test('smoothed sharp turns never move a walking body backwards and retain ordinary turn smoothing',async()=>{
 const {model}=await models({lazySecondaryClips:true});await model._clipChain;
 const e=person(94),c=e.properties.citizen;c.task='walk';c.path=[{x:10,y:0}];
 const draw=(smoothMovement=true)=>{model.begin(1/60,1);model.add(e,0,{smoothMovement});model.end();return [...model.batches.values()].find(b=>b.count).mesh.matrices[0];};
 draw(false);e.x=.1;let previous=draw(false).position;
 for(let step=0;step<5;step++){
  e.x-=.025;const pose=draw(),dx=pose.position.x-previous.x,dy=pose.position.z-previous.z;
  assert(Math.sin(pose.angle)*dx+Math.cos(pose.angle)*dy>=0,'a reversal faces the displayed displacement');previous=pose.position;
 }
 e.x=0;e.y=0;draw(false);e.x=.1;draw(false);e.y=.1;
 const turn=draw();assert(turn.angle>0&&turn.angle<Math.PI/2,'a right-angle turn still rotates gradually');
});
test('sleepers and patients on an exam bed use the lying pose at their physical furniture point',async()=>{
 const {model}=await models(),e=person(88);e.properties.citizen.task='health';e.properties.citizen.indoorLocation={buildingId:1,roomType:'treatment',position:{x:2,y:3,z:1.8},path:[]};e.properties.citizen.furnitureUse={pose:'lying',posePoint:{x:2.5,y:3.25,z:1.98}};
 model.begin(.1,1);model.add(e,4);model.end();let batch=[...model.batches.values()].find(b=>b.count);assert(batch);assert.equal(batch.mesh.matrices[0].lying,true);assert.equal(batch.mesh.matrices[0].position.x,2.5);assert.equal(batch.mesh.matrices[0].position.y,5.98);assert.equal(batch.mesh.matrices[0].position.z,3.25);
 e.properties.citizen.task='energy';e.properties.citizen.sleep={active:true};e.properties.citizen.indoorLocation.roomType='bedroom';model.begin(.1,1);model.add(e,4);model.end();batch=[...model.batches.values()].find(b=>b.count);assert.equal(batch.mesh.geometry,model.frames.get('dormindo:0'));assert.equal(batch.mesh.matrices[0].lying,false);
});
test('street sleepers use the horizontal sleep model at their assigned spot; travel and other tasks keep their own animation',async()=>{
 const {model}=await models(),e=person(91),c=e.properties.citizen;c.entity={x:0,y:0};c.task='energy';c.sleep={active:true};c.homelessSleepSpot={x:0,y:0};c.action='Dormindo no abrigo de rua · 45/480 min';assert.equal(citizenIsSleeping(c),true);assert.equal(citizenAnimation(c), 'dormindo');model.begin(.1,1);model.add(e,0);model.end();let sleeping=[...model.batches].find(([key,b])=>key==='dormindo:0'&&b.count);assert(sleeping);assert(Math.max(...sleeping[1].mesh.geometry.attributes.position.array.filter((_,i)=>i%3===1))<.4);
 c.path=[{x:2,y:0}];assert.equal(citizenIsSleeping(c),false);assert.equal(citizenAnimation(c,true),'run');c.path=[];c.task='food';c.sleep.active=false;c.workCell={x:0,y:0};assert.equal(citizenAnimation(c), 'use_alt');
});
test('clearing a city keeps loaded geometry and resets character motion without fetching again',async()=>{
 const {model,group,requests}=await models();model.add(person(2),0);model.end();model.clear();assert.equal(group.meshes.size,0);assert(model.ready);assert.equal(model.frames.size,frameCount);model.add(person(3),0);model.end();assert.equal(requests.length,frameCount);assert.equal(group.meshes.size,2);
});
test('a failed asset leaves the renderer able to use its existing sprite fallback',async()=>{
 const model=new CityCitizenModels(THREE,{add(){},remove(){}},{fetchAsset:async()=>({ok:false,status:404})});await model.loading;assert(!model.ready);assert.match(model.error,/404/);assert.equal(model.add(person(1),0),false);
});

test('walking frames advance each quarter tile and freeze while paused',async()=>{
 const {model}=await models(),e=person(71);e.properties.citizen.path=[{x:10,y:0}];model.begin(.01,1);model.add(e,0);e.x=1;model.begin(.01,1);model.add(e,0);model.end();
 const pose=()=>[...model.batches].find(([key,b])=>key.startsWith('run')&&b.count)?.[0],first=pose();assert(first);
 for(let i=0;i<30;i++){model.begin(.1,2);model.add(e,0);model.end();}
 assert.equal(pose(),first);e.x=1.24;model.begin(.1,1);model.add(e,0);model.end();assert.equal(pose(),first);e.x=1.25;model.begin(.1,1);model.add(e,0);model.end();assert.notEqual(pose(),first);e.x=2;model.begin(.1,1);model.add(e,0);model.end();const moving=pose();assert.notEqual(moving,first);model.begin(.1,0);model.add(e,0);model.end();assert.equal(pose(),moving);
});
test('stationary citizens never cycle through run frames just because their path is still set',async()=>{
 const {model}=await models(),e=person(71);e.properties.citizen.path=[{x:10,y:0}];
 model.begin(.01,1);model.add(e,0);model.end();e.x=1;
 model.begin(.01,1);model.add(e,0);model.end();assert([...model.batches].some(([key,b])=>key.startsWith('run:')&&b.count));
 const pose=()=>[...model.batches].find(([key,b])=>b.count)?.[0];
 const held=pose();model.begin(.1,1);model.add(e,0);model.end();assert.equal(pose(),held);
 for(let i=0;i<20;i++){model.begin(.1,2);model.add(e,0);model.end();assert.equal(pose(),held);}
});

test('a paused wheelbarrow pusher stays behind the grips despite a previous facing target',async()=>{
 const {model}=await models({lazySecondaryClips:true}),e=person(0,4,6);
 model.ensureClipLoaded('empurrar_carrinho');await model._clipChain;
 Object.assign(e.properties.citizen,{ridingVehicleId:3,ridingVehicleKind:'carrinho',facingTarget:{x:4,y:9}});
 model.begin(0,1);model.add(e,1.1,{vehicleAngle:Math.PI/2,visualOffset:{x:-.88,y:0}});model.end();
 const motion=model.motion.get(e);
 assert.equal(motion.bodyAngle,Math.PI/2);
 assert.equal(motion.bodyX,4-.88);assert.equal(motion.bodyZ,6);assert.equal(motion.bodyY,1.1);
 assert.equal(model.batches.get('empurrar_carrinho:0').count,1);
});
test('bicycle riders stay seated when stationary and a waiting boarding rider stays idle',async()=>{
 const {model}=await models(),e=person(0);e.properties.citizen.ridingVehicleId=1;e.properties.citizen.ridingVehicleKind='bicicleta';
 const pose=()=>[...model.batches].find(([,b])=>b.count)?.[0];
 e.properties.citizen.mobilityTrip={stage:'riding'};
 model.begin(0,1);model.add(e,0);model.end();assert.equal(pose(),'pedalar:0');
 model.begin(.1,1);model.add(e,0);model.end();assert.equal(pose(),'pedalar:0');
 e.x=.25;model.begin(.1,1);model.add(e,0);model.end();assert.equal(pose(),'pedalar:1');
 e.x=.5;model.begin(.1,1);model.add(e,0);model.end();assert.match(pose(),/^pedalar:[0-3]$/);
 e.properties.citizen.mobilityTrip.stage='boarding';model.begin(.1,1);model.add(e,0);model.end();assert.equal(pose(),'idle:0');
 e.properties.citizen.mobilityTrip=null;model.begin(.1,1);model.add(e,0);model.end();assert.match(pose(),/^pedalar:[0-3]$/);
 e.properties.citizen.ridingVehicleKind='patinete';assert.equal(citizenAnimation(e.properties.citizen,true),'patinete');
});

test('each garment replaces a distinct part of every animated body and follows its pose',async()=>{
 const {model}=await models();
 for(const [key,geometry] of model.frames)for(const piece of ['camisa','calça','vestido','casaco','saia','macacão','trapos']){
  const outfit=model.outfits.get(`${key}:${piece}`),whole=geometry.attributes.position.array;
  assert(outfit);assert(outfit.body.attributes.position.array.length>0);assert(outfit.clothes.attributes.position.array.length>0);
  if(piece==='vestido')assert.equal(outfit.body.attributes.position.array.length+garmentSurface(246,piece).reduce((sum,face)=>sum+face*9,0),whole.length,piece);
  else if(TOP_PIECES.has(piece)||TROUSER_PIECES.has(piece)){
    const morph=createPoseWeightMorph({positions:whole}),surface=TOP_PIECES.has(piece)?fittedTopSurface({positions:whole},piece,morph):fittedTrouserSurface({positions:whole},piece,morph);
    assert.equal(outfit.body.attributes.position.array.length+surface.bodyMask.reduce((sum,face)=>sum+face*9,0),whole.length,piece);
    assert.equal(outfit.clothes.attributes.position.array.length,surface.positions.length,piece);
  }
  else if(piece==='saia')assert(outfit.clothes.attributes.position.array.length>0);
  else assert.equal(outfit.body.attributes.position.array.length+outfit.clothes.attributes.position.array.length,whole.length,piece);
 }
 const personWithClothes=person(12);personWithClothes.properties.citizen.wardrobe=[{piece:'vestido',color:'#329ac1'}];
 model.begin(.1,1);model.add(personWithClothes,0);model.end();let batch=model.batches.get('idle:0:vestido:shared');assert(batch);assert.equal(batch.mesh.colors[0],0xc42b24);assert.equal(batch.clothingMesh.colors[0],0x329ac1);assert.deepEqual(batch.mesh.matrices[0],batch.clothingMesh.matrices[0]);
 personWithClothes.x=1;model.begin(.1,1);model.add(personWithClothes,0);model.end();batch=[...model.batches.entries()].find(([key,b])=>key.startsWith('run:')&&b.count)?.[1];assert(batch);assert.deepEqual(batch.mesh.matrices[0],batch.clothingMesh.matrices[0]);assert.equal(batch.clothingMesh.colors[0],0x329ac1);
 personWithClothes.properties.citizen.wardrobe[0]={piece:'calça',color:'#ddbb11'};model.begin(.1,1);model.add(personWithClothes,0);model.end();batch=[...model.batches.entries()].find(([key,b])=>key.endsWith(':calça:shared')&&b.count)?.[1];assert.equal(batch.clothingMesh.colors[0],0xddbb11);
});

test('citizens wearing different colored clothes share an instance batch without losing colors',async()=>{
 const {model}=await models();model.begin(.01,1);
 for(let i=0;i<100;i++){const e=person(i);e.properties.citizen.wardrobe=[{piece:'camisa',color:i%2?'#ff0000':'#0000ff'}];model.add(e,0);}
 model.end();const batch=model.batches.get('idle:0:camisa:shared');assert.equal(batch.count,100);assert.equal(batch.clothingMesh.colors[0],0x0000ff);assert.equal(batch.clothingMesh.colors[99],0xff0000);assert.deepEqual(batch.mesh.matrices[99],batch.clothingMesh.matrices[99]);
});

test('independent shirts and trousers share body fit while changing clothing, colors and exposed skin',async()=>{
 const {model}=await models({lazySecondaryClips:true});await model._clipChain;assert(model.ready);
 // Exercise the same per-instance morph buffers that Three.js receives.
 model.instancedGeometry=(source,capacity)=>{const geometry=new BufferGeometry();geometry.attributes={...source.attributes};geometry.setAttribute('instanceFat',new Float32BufferAttribute(new Float32Array(capacity*2),2));return geometry;};
 const e=person(0),c=e.properties.citizen;c.bodyHeightCm=170;c.bodyWeightKg=61;
 c.wardrobe=[{piece:'camiseta',color:'#e6bd43'},{piece:'calça',color:'#3c9793'}];c.wearingIndex=0;c.lowerWearIndex=1;
 const containsFace=(geometry,face)=>{const p=geometry.attributes.position.array;for(let i=0;i<p.length;i+=9)if(face.every((v,j)=>p[i+j]===v))return true;return false;};
 const draw=()=>{model.begin(0,0);model.add(e,0);model.end();return model.motion.get(e).bodyBatch;};
 let batch=draw(),top=model.outfits.get('idle:0:camiseta'),trousers=model.headwearBatches.get('idle:0:calça');
 const body=model.frames.get('idle:0').attributes.position.array;
 assert.equal(batch.mesh.geometry.attributes.position,top.bodyWithTrousers.attributes.position);
 assert.equal(batch.clothingMesh.geometry.attributes.position,top.clothesWithTrousers.attributes.position);
 assert.equal(trousers.mesh.geometry.attributes.position,model.outfits.get('idle:0:calça').clothes.attributes.position);
 for(const id of [1,9,48,54])assert(!containsFace(top.bodyWithTrousers,body.subarray(id*9,id*9+9)),`combined clothing hides covered face ${id}`);
 for(const id of [0,13,82])assert(containsFace(top.bodyWithTrousers,body.subarray(id*9,id*9+9)),`combined clothing preserves exposed face ${id}`);
 assert.equal(batch.clothingMesh.colors[0],0xe6bd43);assert.equal(trousers.mesh.colors[0],0x3c9793);
 assert.deepEqual(batch.mesh.matrices[0],batch.clothingMesh.matrices[0]);assert.deepEqual(batch.mesh.matrices[0],trousers.mesh.matrices[0]);
 const skinny=batch.clothingMesh.geometry.attributes.instanceFat.array[0];c.bodyWeightKg=130;c.bodyHeightCm=190;
 batch=draw();trousers=model.headwearBatches.get('idle:0:calça');
 const fat=batch.mesh.geometry.attributes.instanceFat.array[0];assert(fat>skinny);
 assert.equal(batch.clothingMesh.geometry.attributes.instanceFat.array[0],fat);assert.equal(trousers.mesh.geometry.attributes.instanceFat.array[0],fat);
 assert.equal(batch.mesh.matrices[0].scale.y,190/170);assert.deepEqual(batch.mesh.matrices[0],trousers.mesh.matrices[0]);
 c.wardrobe[0].piece='regata';c.wardrobe[0].color='#753f91';c.wardrobe[1].piece='calça social';c.wardrobe[1].color='#334455';
 batch=draw();top=model.outfits.get('idle:0:regata');trousers=model.headwearBatches.get('idle:0:calça social');
 assert.equal(batch.clothingMesh.geometry.attributes.position,top.clothesWithTrousers.attributes.position);
 assert.equal(batch.clothingMesh.colors[0],0x753f91);assert.equal(trousers.mesh.colors[0],0x334455);
 assert.equal(model.headwearBatches.get('idle:0:calça').count,0);
 c.wearingIndex=-1;batch=draw();
 assert.equal(batch.clothingMesh,null);assert.equal(batch.mesh.geometry.attributes.position,model.outfits.get('idle:0:calça social').body.attributes.position);
 assert.equal(batch.mesh.geometry.attributes.instanceFat.array[0],trousers.mesh.geometry.attributes.instanceFat.array[0]);
 assert(containsFace(model.outfits.get('idle:0:calça social').body,body.subarray(9*9,10*9)),'removing shirt exposes torso');
 for(const mesh of [batch.mesh,trousers.mesh]){assert.equal(mesh.castShadow,false);assert.equal(mesh.receiveShadow,false);}
 c.wearingIndex=0;c.lowerWearIndex=-1;batch=draw();
 assert.equal(batch.clothingMesh.geometry.attributes.position,model.outfits.get('idle:0:regata').clothes.attributes.position);
 assert.equal(model.headwearBatches.get('idle:0:calça social').count,0);
});

 test('distance cadence accumulates diagonal substeps and accounts for multi-tile updates',async()=>{
 const {model}=await models(),e=person(0);e.properties.citizen.path=[{x:10,y:10}];
 const pose=()=>[...model.batches].find(([key,b])=>b.count)?.[0];
 const draw=()=>{model.begin(.1,1);model.add(e,0);model.end();};
 draw();e.x=.1;e.y=.1;draw();assert.equal(pose(),'run:0');
 e.x=.2;e.y=.2;draw();assert.equal(pose(),'run:1');
 e.x+=2;draw();assert.equal(pose(),'run:2');
 const heading=[...model.batches.values()].find(b=>b.count).mesh.matrices[0].angle;assert.equal(heading,Math.PI/2);
 for(let i=0;i<10;i++)draw();assert.equal(pose(),'run:2');
 });

test('rapid movement advances adjacent poses without the old slow clock throttle',async()=>{
 const {model}=await models(),e=person(0);e.properties.citizen.path=[{x:100,y:0}];
 const draw=dt=>{model.begin(dt,1);model.add(e,0);model.end();};const pose=()=>[...model.batches].find(([,b])=>b.count)?.[0];
 draw(.01);e.x=1.25;draw(.01);assert.equal(pose(),'run:1');
 for(let i=0;i<5;i++){e.x+=.25;draw(.01);assert.equal(pose(),`run:${(i+2)%5}`);}
 e.x+=1.25;draw(.1);assert.equal(pose(),'run:2');
 for(let i=0;i<10;i++)draw(.1);assert.equal(pose(),'run:2');
});

test('seated bench occupants keep their pose and facing during delayed position interpolation',async()=>{
 const {model}=await models(),e=person(91),c=e.properties.citizen;
 model.begin(.05,1);model.add(e,2);model.end();
 c.task='sit';c.seated=true;c.furnitureUse={type:'bench',seated:true};c.facingTarget={x:1.02,y:0};e.x=.02;
 model.begin(.05,1);model.add(e,2);model.end();
 const seated=[...model.batches.entries()].find(([key,b])=>key.startsWith('sentado_no_banco:')&&b.count);
 assert(seated,'interpolation must not replace a confirmed seated pose with running');
 assert.equal(seated[1].mesh.matrices[0].angle,Math.PI/2);
 c.path=[{x:2,y:0}];model.begin(.05,1);model.add(e,2);model.end();
 assert([...model.batches.entries()].some(([key,b])=>key.startsWith('run:')&&b.count),'an active route still takes precedence');
});

test('a confirmed bench seat keeps bent legs when an earlier delivery is still mirrored',async()=>{
 const {model}=await models(),e=person(92),c=e.properties.citizen;
 c.task='work-wait';c.deliveryId=12;c.path=[];c.seated=true;
 c.furnitureUse={id:'bench:1:0',type:'bench',seated:true,posePoint:{x:2,y:3,z:0}};
 model.begin(.05,1);model.add(e,0);model.end();
 assert([...model.batches.entries()].some(([key,b])=>key.startsWith('sentado_no_banco:')&&b.count),'a stationary seated delivery worker must use bent legs, not the running body at the seat anchor');
});

test('bench and beach-chair seats support short adults and children at every rendered body scale',async()=>{
 for(const lazySecondaryClips of [false,true]){
  const {model}=await models({lazySecondaryClips});model.ensureClipLoaded('sentado_no_banco');await model._clipChain;
  const e=person(93,2,3),c=e.properties.citizen;
  Object.assign(c,{task:'sit',seated:true,facingTarget:{x:2,y:4}});
  const a=model.frames.get('sentado_no_banco:0').attributes,contactHeight=(matrix,fat)=>{
   let min=Infinity;
   for(const face of [9,10,132,133])for(let corner=0;corner<3;corner++){const at=face*9+corner*3;min=Math.min(min,matrix.position.y+(a.position.array[at+1]+fat*a.weightMorph.array[at+1])*matrix.scale.y);}
   return min;
  };
  for(const type of ['bench','beach_chair'])for(const height of [148,170,196])for(const size of [.55,.8,1])for(const bmi of [17,22,45])for(const perspective of [false,true]){
   c.bodyHeightCm=height;c.bodyWeightKg=bmi*(height/100)**2;e.properties.render.size=size;
   c.furnitureUse={type,seated:true,posePoint:{x:2,y:3,z:.18}};
   model.begin(0,0);model.add(e,2,{perspective});model.end();
   const motion=model.motion.get(e),matrix=motion.bodyBatch.mesh.matrices[motion.bodyIndex],fat=Math.min(.9,model.bodyShapeFor(c).fat);
   assert(Math.abs(contactHeight(matrix,fat)-(2+.18+(type==='bench'?.2825:.33)))<1e-7,`${type}: height ${height}, size ${size}, BMI ${bmi}, perspective ${perspective}, lazy ${lazySecondaryClips}: pelvis rests on the seat`);
   assert.equal(matrix.scale.x,size*(perspective?1.05:1),'seating preserves citizen size');
  }
  model.begin(0,0);model.add(e,2,{perspective:true});model.end();
  assert.equal(model.motion.get(e).bodyBatch.mesh.userData.instanceMatrixDirty,false,'unchanged seated bodies reuse their fitted transform');
 }
});

test('seat height correction does not lift travel, ground poses, boat fishing or bicycle passengers',async()=>{
 const {model}=await models(),e=person(94),c=e.properties.citizen;e.properties.render.size=.55;c.bodyHeightCm=148;
 const draw=()=>{model.begin(0,0);model.add(e,2);model.end();const motion=model.motion.get(e);return motion.bodyBatch.mesh.matrices[motion.bodyIndex].position.y;};
 Object.assign(c,{task:'sit',seated:true,furnitureUse:{type:'bench',seated:true},path:[{x:2,y:3}]});assert.equal(draw(),2);
 c.path=[];c.furnitureUse.pose='ground_sit';assert.equal(draw(),2);
 c.furnitureUse.pose='lying';assert.equal(draw(),2);
 c.furnitureUse=null;c.fishingPose={boat:true,water:{x:1,y:2}};assert.equal(draw(),2);
 c.fishingPose=null;c.ridingVehicleId=1;c.ridingVehicleKind='bicicleta';c.ridingAsPassenger=true;assert.equal(draw(),2.23);
});

test('anatomical weight morph preserves arm thickness, foot shape and triangle area across all poses',async()=>{
 const {model}=await models();
 const area=(a,b,c)=>{
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  return Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);
 };
 for(const [key,geometry]of model.frames){
  const pos=geometry.attributes.position.array,morph=geometry.attributes.weightMorph.array;
  for(const attr of ['weightMorph','weightNormalLinear','weightNormalQuadratic']){
   assert.equal(geometry.attributes[attr].array.length,pos.length,`${key}: ${attr} length`);
   assert(geometry.attributes[attr].array.every(Number.isFinite),`${key}: ${attr} finite`);
  }
  for(const fat of [-.42,1.8]){
   for(let f=0;f<pos.length/9;f++){
    const base=[0,1,2].map(c=>[pos[f*9+c*3],pos[f*9+c*3+1],pos[f*9+c*3+2]]);
    const morphed=[0,1,2].map(c=>[pos[f*9+c*3]+fat*morph[f*9+c*3],pos[f*9+c*3+1]+fat*morph[f*9+c*3+1],pos[f*9+c*3+2]+fat*morph[f*9+c*3+2]]);
    assert(area(...morphed)>area(...base)*.2,`${key} face ${f} fat=${fat}: triangle must not collapse`);
   }
  }
 }
 // Feet stay rigid in run poses instead of spiking along Z.
 for(const key of ['run:0','run:1','run:2','run:3','run:4']){
  const g=model.frames.get(key),pos=g.attributes.position.array,morph=g.attributes.weightMorph.array;
  let minZ0=Infinity,maxZ0=-Infinity,minZ1=Infinity,maxZ1=-Infinity;
  for(const f of [0,35,36,37,38,39,40,41,42,43])for(let c=0;c<3;c++){
   const z0=pos[f*9+c*3+2],z1=z0+1.8*morph[f*9+c*3+2];
   minZ0=Math.min(minZ0,z0);maxZ0=Math.max(maxZ0,z0);minZ1=Math.min(minZ1,z1);maxZ1=Math.max(maxZ1,z1);
  }
  assert(Math.abs((maxZ1-minZ1)-(maxZ0-minZ0))<.01,`${key}: foot length must not spike at high body fat`);
 }
 // Upper arms expand radially rather than squashing flat along X.
 const idle=model.frames.get('idle:0'),ipos=idle.attributes.position.array,imorph=idle.attributes.weightMorph.array;
 let minX0=Infinity,maxX0=-Infinity,minX1=Infinity,maxX1=-Infinity;
 for(let f=74;f<=81;f++)for(let c=0;c<3;c++){
  const x0=ipos[f*9+c*3],x1=x0+1.8*imorph[f*9+c*3];
  minX0=Math.min(minX0,x0);maxX0=Math.max(maxX0,x0);minX1=Math.min(minX1,x1);maxX1=Math.max(maxX1,x1);
 }
 assert((maxX1-minX1)>(maxX0-minX0)*1.1,'upper arm X thickness must expand rather than squash flat at high body fat');
});

test('carrying citizens hold an instanced box anchored between their hands',async()=>{
 const {model}=await models(),e=person(95),c=e.properties.citizen;
 c.deliveryId=42;c.path=[{x:4,y:0}];
 model.begin(.05,1);model.add(e,0);model.end();
 const boxBatch=model.headwearBatches.get('carry-box');
 assert(boxBatch&&boxBatch.count===1,'carrying citizen should render a box in hand');
 model.begin(.05,1);e.properties.citizen.deliveryId=null;e.properties.citizen.path=[];model.add(e,0);model.end();
 assert.equal(boxBatch.count,0,'non-carrying citizen should not render a box');
});
test('the authored crate stays against both morphed hands in every moving and standing carry frame',async()=>{
 const {model}=await models(),box=model.headwear.get('static:carry-box').attributes,boxPositions=box.position.array;
 assert.equal(boxPositions.length/9,50,'carriers use the supplied low-poly OBJ');
 assert.equal(box.uv.array.length,boxPositions.length/3*2,'the cutout atlas retains its UVs');
 const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0),sub=(a,b)=>a.map((v,i)=>v-b[i]);
 const segmentDistance=(p,a,b)=>{const v=sub(b,a),t=Math.max(0,Math.min(1,dot(sub(p,a),v)/(dot(v,v)||1)));return Math.hypot(...p.map((n,i)=>n-a[i]-v[i]*t));};
 const triangleDistance=(p,a,b,c)=>{
  const ab=sub(b,a),ac=sub(c,a),ap=sub(p,a),aa=dot(ab,ab),bb=dot(ac,ac),abac=dot(ab,ac),den=aa*bb-abac*abac;
  if(den>1e-20){const u=(bb*dot(ap,ab)-abac*dot(ap,ac))/den,v=(aa*dot(ap,ac)-abac*dot(ap,ab))/den;if(u>=0&&v>=0&&u+v<=1)return Math.hypot(...ap.map((n,i)=>n-u*ab[i]-v*ac[i]));}
  return Math.min(segmentDistance(p,a,b),segmentDistance(p,b,c),segmentDistance(p,c,a));
 };
 for(const clip of ['carregar','carregar_parado'])for(const frame of CITIZEN_MODEL_FRAMES[clip])for(const fat of [-.42,0,1.8])for(const height of [148,196])for(const size of [.8,.84,1.2,1.26]){
  const body=new Matrix4().compose(new Vector3(3,2,4),new Quaternion().setFromAxisAngle(new Vector3(0,1,0),.6),new Vector3(size,size*height/170,size));
  const key=`${clip}:${frame}`,data=model.frames.get(key).attributes,fit=carryBoxFit(model.carryAnchors.get(key),fat,body),triangles=[];
  const atBox=at=>{const x=boxPositions[at]*fit.scale.x,y=boxPositions[at+1]*fit.scale.y,z=boxPositions[at+2]*fit.scale.z;return ['x','y','z'].map(axis=>fit.position[axis]+fit.right[axis]*x+fit.up[axis]*y+fit.forward[axis]*z);};
  for(let at=0;at<boxPositions.length;at+=9)triangles.push([atBox(at),atBox(at+3),atBox(at+6)]);
  for(const base of [82,205]){
   let distance=Infinity;
   for(let face=base;face<base+12;face++)for(let corner=0;corner<3;corner++){
    const at=face*9+corner*3,local=Array.from(data.position.array.subarray(at,at+3),(v,i)=>v+fat*data.weightMorph.array[at+i]),matrix=body.elements;
    const point=[0,1,2].map(row=>matrix[row]*local[0]+matrix[4+row]*local[1]+matrix[8+row]*local[2]+matrix[12+row]);
    for(const triangle of triangles)distance=Math.min(distance,triangleDistance(point,...triangle));
   }
   assert(distance<(size>1.2?.016:.012),`${key}, fat ${fat}, height ${height}, size ${size}, hand ${base}: hand reaches the actual crate wall (${distance})`);
  }
  assert(Math.abs(fit.width/fit.height-.612/.3205)<1e-6,'the supplied proportions remain uniform');
 }
});
test('carried crates retain each citizen transform through batch growth and height changes',async()=>{
 const {model}=await models(),people=Array.from({length:33},(_,i)=>{const e=person(i,i*2,i*3);Object.assign(e.properties.citizen,{carryLoad:true,bodyHeightCm:i%2?148:196,bodyWeightKg:i%2?52:160});return e;});
 const draw=()=>{model.begin(0,0);for(const e of people)model.add(e,2,{perspective:true});model.end();};
 draw();const batch=model.headwearBatches.get('carry-box'),mesh=batch.mesh;
 assert.equal(batch.count,33);assert.equal(batch.capacity,64);
 const snapshot=Array.from(mesh.instanceMatrix.array.subarray(0,33*16));
 for(let i=0;i<people.length;i++){
  const e=people[i],motion=model.motion.get(e),body=motion.bodyBatch.mesh.instanceMatrix.array.subarray(motion.bodyIndex*16,(motion.bodyIndex+1)*16),key=[...model.batches].find(([,b])=>b===motion.bodyBatch)[0].split(':').slice(0,2).join(':'),fit=carryBoxFit(model.carryAnchors.get(key),model.bodyShapeFor(e.properties.citizen).fat,{elements:body});
  for(const [row,axis]of ['x','y','z'].entries())assert(Math.abs(snapshot[i*16+12+row]-fit.position[axis])<1e-5,`citizen ${i}: crate remains in the hands after a resize`);
  assert.deepEqual(snapshot.slice(i*16+4,i*16+7),[0,1,0],'crate stays level across citizen heights');
 }
 draw();assert.equal(batch.mesh,mesh);assert.deepEqual(Array.from(mesh.instanceMatrix.array.subarray(0,33*16)),snapshot,'unchanged carriers reuse the fitted transform');
});
test('tool-using animations render the matching instanced prop in hand',async()=>{
 const {model}=await models();
 const cases=[
  [{task:'construction',workProjectId:1},'tool:shovel'],
  [{task:'informal-gardening',workCell:{x:1,y:1}},'tool:scythe'],
  [{task:'fishing',workCell:{x:1,y:1}},'tool:rod'],
  [{playingGuitar:true},'tool:guitar'],
  [{task:'water',workCell:{x:1,y:1}},'tool:mug'],
 ];
 for(let i=0;i<cases.length;i++){
  const [patch,batchKey]=cases[i],e=person(96+i);
  Object.assign(e.properties.citizen,patch);
  model.begin(.05,1);model.add(e,0);model.end();
  const batch=model.headwearBatches.get(batchKey);
  assert(batch&&batch.count===1,`${batchKey} should render in hand`);
  assert.equal(batch.mesh.material,model.toolMaterial,'tools retain their vertex-colored material');
  assert.equal(batch.mesh.material.options.map,undefined,'the crate atlas must not be applied to tools');
 }
 const carrier=person(104);carrier.properties.citizen.carryLoad=true;model.begin(0,0);model.add(carrier,0);model.end();
 assert.equal(model.headwearBatches.get('carry-box').mesh.material,model.carryBoxMaterial);
 assert.notEqual(model.carryBoxMaterial,model.toolMaterial);assert.equal(model.carryBoxMaterial.options.alphaTest,.5);
});

test('pose resolution retains only the current appearance across daily wardrobe copies',async()=>{
 const {model}=await models({lazySecondaryClips:true});await model._clipChain;
 const e=person(97),c=e.properties.citizen;
 c.wardrobe=[{piece:'camisa',color:'#314b65'},{piece:'camiseta',color:'#b75d29'}];
 c.wearingIndex=0;c.lowerWearIndex=c.headwearIndex=c.footwearIndex=c.handwearIndex=-1;
 const visited=new Set();
 const draw=(walking=false)=>{
  c.path=walking?[{x:e.x+4,y:e.y}]:[];c.task=walking?'walk':null;
  if(walking)e.x+=.25;
  model.begin(.1,1);model.add(e,0);model.end();
  const [key,batch]=[...model.batches].find(([,b])=>b.count);
  const pose=key.split(':').slice(0,2).join(':'),garment=c.wardrobe[c.wearingIndex];
  visited.add(pose);
  assert.equal(batch.mesh.geometry,model.outfits.get(`${pose}:${garment.piece}`).body);
  assert.equal(batch.clothingMesh.geometry,model.outfits.get(`${pose}:${garment.piece}`).clothes);
  assert.equal(batch.clothingMesh.colors[0],parseInt(garment.color.slice(1),16));
 };
 const inspect=()=>{
  const motion=model.motion.get(e),appearance=model.appearanceCache.get(c);
  let count=0;
  for(const poses of motion.poseBatches.values()){
   count+=poses.size;
   for(const retained of poses.keys())assert.equal(retained,appearance,'old wardrobe appearances must not stay reachable through pose caches');
  }
  assert.ok(count<=model.frames.size,'cache size must depend on loaded poses, not wardrobe history');
  return motion.poseBatches;
 };
 draw();const initialCache=inspect(),initialAppearance=model.appearanceCache.get(c),initialPose=initialCache.get('idle:0'),initialResolved=initialPose.get(initialAppearance);
 draw();assert.equal(inspect(),initialCache,'unchanged appearances keep their pose cache');
 assert.equal(initialCache.get('idle:0'),initialPose,'unchanged appearances keep the same per-pose map');
 assert.equal(initialCache.get('idle:0').get(initialAppearance),initialResolved,'unchanged appearances reuse the resolved geometry');
 for(let day=0;day<24;day++){
  // The daily clothing update replaces this array even if every garment stays.
  c.wardrobe=c.wardrobe.filter(()=>true);
  c.wearingIndex=day%2;
  draw();inspect();
  for(let frame=0;frame<16;frame++)draw(true);
  draw();inspect();
 }
 assert.ok(visited.size>=7,'visit idle and all six real walking poses');
});

test('freshly spawned lower garments stay clean and foot mud never dirties headwear or gloves',async()=>{
 const {model}=await models({lazySecondaryClips:true});await model._clipChain;
 model.THREE={...THREE,BufferAttribute:Float32BufferAttribute,InstancedBufferAttribute:Float32BufferAttribute};
 const decode=value=>{const channels=[];for(let shift=262144;shift>=1;shift/=64){channels.push(Math.floor(value/shift));value%=shift;}return channels.map(channel=>channel/63);};
 const e=person(98),c=e.properties.citizen;
 c.needs={hygiene:60};
 c.wardrobe=[{piece:'camisa estampada',color:'#314b65',dirt:0},{piece:'calça',color:'#223344',dirt:0},{piece:'sapatos',color:'#111111',dirt:0},{piece:'luvas',color:'#556677',dirt:0},{piece:'boné',color:'#aa4422',dirt:0}];
 c.wearingIndex=0;c.lowerWearIndex=1;c.footwearIndex=2;c.handwearIndex=3;c.headwearIndex=4;
 model.begin(.1,1);model.add(e,0);model.end();
 const bodyBatch=[...model.batches.values()].find(b=>b.count>0);
 const lowerBatch=model.headwearBatches.get('idle:0:calça');
 const shoeBatch=model.headwearBatches.get('idle:0:sapatos');
 const gloveBatch=model.headwearBatches.get('idle:0:luvas');
 const hatBatch=model.headwearBatches.get('boné');
 assert.equal(decode(bodyBatch.mesh.geometry.attributes.instanceDirtPacked.array[0])[3],0);
 assert.equal(decode(bodyBatch.clothingMesh.geometry.attributes.instanceDirtPacked.array[0])[3],0);
 assert.equal(decode(lowerBatch.mesh.geometry.attributes.instanceDirtPacked.array[0])[3],0);
 assert.equal(decode(shoeBatch.mesh.geometry.attributes.instanceDirtPacked.array[0])[3],0);
 assert.equal(decode(gloveBatch.mesh.geometry.attributes.instanceDirtPacked.array[0])[3],0);

 // Mud on feet/shoes dirties lower wear without muddying gloves, head zone, or cap.
 c.dirtSources={barro:65,terra:0,areia:0,sangue:0,tinta:0,bosta:0};
 c.dirtZones={feet:90,legs:45,arms:0,head:0,seat:0,back:0,side:0,torso:0};
 model.begin(.1,1);model.add(e,0);model.end();
 assert(decode(lowerBatch.mesh.geometry.attributes.instanceDirtPacked.array[0])[3]>0);
 assert(decode(shoeBatch.mesh.geometry.attributes.instanceDirtPacked.array[0])[3]>0);
 assert.equal(decode(gloveBatch.mesh.geometry.attributes.instanceDirtPacked.array[0])[3],0);
 assert.equal(decode(bodyBatch.mesh.geometry.attributes.instanceDirtZones.array[0])[2],0);
 assert.equal(hatBatch.mesh.colors[0],0xaa4422);
});

test('stationary swimmers float vertically in deep water and horizontally when shallower than boiar depth',async()=>{
 const {model}=await models();
 const shallowSwimmer=person(101,10,10);
 shallowSwimmer.properties.citizen.bodyHeightCm=170;
 model.begin(.1,1);
 model.add(shallowSwimmer,-0.42,{inWater:true,waterSurfaceY:-0.04,waterBedY:-0.42});
 model.end();
 assert([...model.batches.entries()].some(([key,b])=>key.startsWith('nadar:')&&b.count===1),'medium-depth stationary swimmer uses horizontal nadar pose');
 assert.equal([...model.batches.entries()].some(([key,b])=>key.startsWith('boiar:')&&b.count>0),false);
 assert(Math.abs(model.motion.get(shallowSwimmer).bodyY-(-0.36))<1e-6);

 const deepSwimmer=person(102,15,15);
 deepSwimmer.properties.citizen.bodyHeightCm=170;
 model.begin(.1,1);
 model.add(deepSwimmer,-0.79,{inWater:true,waterSurfaceY:-0.04,waterBedY:-0.79});
 model.end();
 assert([...model.batches.entries()].some(([key,b])=>key.startsWith('boiar:')&&b.count===1),'deep-water stationary swimmer uses boiar pose');
 assert.equal([...model.batches.entries()].some(([key,b])=>key.startsWith('nadar:')&&b.count>0),false);
 assert(Math.abs(model.motion.get(deepSwimmer).bodyY-(-0.81))<1e-6);
});
