import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {bodyFatAmount} from '../js/city_body_metrics.js';
import {createCampaignPortraitModel,campaignPortrait} from '../js/city_campaign_portraits.js';
import {CAMPAIGN_PORTRAIT_POSES,campaignPortraitPose} from '../js/city_campaign_pose.js';
import {CITIZEN_MODEL_FRAMES,parseCitizenOBJ,garmentSurface,splitGarmentSurface} from '../js/city_citizen_models.js';
import {citizenHairFrame} from '../js/city_hair_geometry.js';
import {createPoseWeightMorph} from '../js/city_citizen_weight_morph.js';
import {syncCampaignDecorations,campaignPreviewPortrait} from '../js/city_campaign_renderer.js';

class Vector {
  constructor(...values){this.set(...values);}
  set(x=0,y=0,z=0,w=0){Object.assign(this,{x,y,z,w});return this;}
  normalize(){const length=Math.hypot(this.x,this.y,this.z)||1;this.x/=length;this.y/=length;this.z/=length;return this;}
  applyQuaternion(q){
    const {x,y,z}=this,ix=q.w*x+q.y*z-q.z*y,iy=q.w*y+q.z*x-q.x*z,iz=q.w*z+q.x*y-q.y*x,iw=-q.x*x-q.y*y-q.z*z;
    return this.set(ix*q.w-iw*q.x-iy*q.z+iz*q.y,iy*q.w-iw*q.y-iz*q.x+ix*q.z,iz*q.w-iw*q.z-ix*q.y+iy*q.x);
  }
}
class Quaternion {
  constructor(){Object.assign(this,{x:0,y:0,z:0,w:1});}
  setFromUnitVectors(a,b){
    this.x=a.y*b.z-a.z*b.y;this.y=a.z*b.x-a.x*b.z;this.z=a.x*b.y-a.y*b.x;this.w=1+a.x*b.x+a.y*b.y+a.z*b.z;
    const length=Math.hypot(this.x,this.y,this.z,this.w)||1;
    this.x/=length;this.y/=length;this.z/=length;this.w/=length;return this;
  }
  copy(q){Object.assign(this,q);return this;}
}
class Group {
  constructor(){this.children=[];this.position=new Vector();this.scale=new Vector(1,1,1);this.quaternion=new Quaternion();this.rotation={};this.userData={};}
  add(child){this.children.push(child);return this;}
  remove(child){this.children=this.children.filter(c=>c!==child);}
  traverse(callback){callback(this);for(const child of this.children)child.traverse?child.traverse(callback):callback(child);}
}
class Geometry {
  constructor(positions,morph){this.attributes={position:{array:new Float32Array(positions)},weightMorph:{array:new Float32Array(morph)}};}
  clone(){return new Geometry(this.attributes.position.array,this.attributes.weightMorph.array);}
  computeBoundingSphere(){this.bounded=true;}
  dispose(){this.disposed=true;}
}
class Matrix4 {constructor(){this.elements=new Float64Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);}}
class Mesh extends Group {
  constructor(geometry,material){super();Object.assign(this,{geometry,material});}
  applyMatrix4(matrix){this.appliedMatrix=Array.from(matrix.elements);this.position.set(...this.appliedMatrix.slice(12,15));return this;}
}
class Material {constructor(options){Object.assign(this,options);this.color??={setScalar(){}};}dispose(){this.disposed=true;}}
class Light extends Group {}
class RenderTarget {constructor(width,height){Object.assign(this,{width,height,texture:{}});}dispose(){this.disposed=true;}}
const THREE={Group,Mesh,Matrix4,MeshLambertMaterial:Material,DoubleSide:2,Scene:Group,Color:class{constructor(value){this.value=value;}},
  HemisphereLight:Light,DirectionalLight:Light,Vector3:Vector,Vector4:Vector,Quaternion,NoToneMapping:0,SRGBColorSpace:'srgb',
  Box3:class{setFromObject(model){this.min=new Vector(-.3,0,-.1);this.max=new Vector(.3,1.1*model.scale.y,.1);return this;}},
  OrthographicCamera:class extends Group{lookAt(value){this.target=value;}},WebGLRenderTarget:RenderTarget,
  PlaneGeometry:class extends Geometry{constructor(){super([0,0,0],[0,0,0]);}},CanvasTexture:class{constructor(image){this.image=image;}dispose(){this.disposed=true;}}};

function fixture(){
  const body=new Geometry([-.1,.8,.04,.1,.8,.04,0,1.05,.02],[.03,0,.02,-.03,0,.02,0,0,.01]),
    clothes=new Geometry([-.2,.6,0,.2,.6,0,0,.85,.02],[.05,0,.03,-.05,0,.03,0,0,.02]),
    cap=new Geometry([-.08,0,0,.08,0,0,0,.07,.03],[0,0,0,0,0,0,0,0,0]),map={id:'actual-party-shirt-texture'},prints=[],
    models={ready:true,outfits:new Map([['idle:0:camisa estampada',{body,clothes}]]),headwear:new Map([['static:boné',cap]]),
      headwearAnchors:new Map([['idle:0:boné',{x:.01,y:1.02,z:.03}]]),artworkPrintMaterial(print){prints.push(print);return {map};}},
    candidate={id:12,skinColor:0xaa7744,bodyHeightCm:150,bodyWeightKg:43,political:{partyId:9},
      wardrobe:[{piece:'terno',color:'#e43f96'}],wearingIndex:0,entity:{properties:{render:{color:0x987654,size:.7}}}},
    d={candidateId:12,candidatePose:{clip:'idle',frame:0},partyId:2,partyNumber:27,partyName:'Partido da Cidade',flag:{background:'#23564a',foreground:'#f2e5c6'},
      candidateAppearance:{id:12,skinColor:0xbe8f6c,bodyHeightCm:182,bodyWeightKg:118,bodyMetricsSeed:50,render:{color:0x765432,size:1.25}}};
  return {body,clothes,cap,map,prints,models,candidate,d};
}

test('campaign portrait copies the real fitted model and preserves photographed physical traits',()=>{
  const {body,clothes,cap,models,candidate,d}=fixture(),before=structuredClone(candidate),saved=structuredClone(d),
    sources=[body,clothes,cap].map(source=>Array.from(source.attributes.position.array)),
    group=createCampaignPortraitModel(THREE,models,d,candidate),fat=bodyFatAmount({...d.candidateAppearance});
  assert.equal(group.children.length,3);
  for(let part=0;part<3;part++){
    const source=[body,clothes,cap][part],copy=group.children[part].geometry;
    assert.notEqual(copy,source);assert.notEqual(copy.attributes.position.array,source.attributes.position.array);
    for(let i=0;i<sources[part].length;i++)assert(Math.abs(copy.attributes.position.array[i]-(sources[part][i]+fat*source.attributes.weightMorph.array[i]))<1e-6);
    assert.deepEqual(Array.from(source.attributes.position.array),sources[part]);
  }
  assert.equal(group.children[0].material.color,d.candidateAppearance.render.color);
  assert.equal(group.scale.x,1.25);assert.equal(group.scale.z,1.25);assert.equal(group.scale.y,1.25*182/170);
  assert.deepEqual(candidate,before);assert.deepEqual(d,saved);
});

test('portrait wears the printed shirt and cap of the photographed party after candidate changes clothing or party',()=>{
  const {models,candidate,d,map,prints}=fixture(),group=createCampaignPortraitModel(THREE,models,d,candidate),shirt=group.children[1],cap=group.children[2];
  assert.equal(shirt.material.color,0x23564a);assert.equal(shirt.material.map,map);
  assert.equal(prints[0].partyFlag,d.flag);assert.equal(prints[0].partyNumber,27);assert.equal(prints[0].message,d.partyName);
  assert.equal(cap.material.color,0x23564a);assert.equal(cap.position.x,.01);assert.equal(cap.position.y,1.02);assert.equal(cap.position.z,.03);
  assert.equal(candidate.political.partyId,9);assert.equal(candidate.wardrobe[0].color,'#e43f96');
});

test('legacy decoration uses the real candidate without initializing or mutating their body metrics',()=>{
  const {models,candidate,d}=fixture();delete d.candidateAppearance;delete candidate.bodyWeightKg;delete candidate.bodyHeightCm;
  const before=structuredClone(candidate),group=createCampaignPortraitModel(THREE,models,d,candidate);
  assert.equal(group.children[0].material.color,candidate.entity.properties.render.color);
  assert(Number.isFinite(group.scale.y));assert(group.scale.y>0);assert.deepEqual(candidate,before);
});

test('printed poses vary deterministically and survive save loading independently of live identity',()=>{
  assert(CAMPAIGN_PORTRAIT_POSES.length>=40,'printed photographs offer dozens of existing animation frames');
  const poseKeys=new Set(CAMPAIGN_PORTRAIT_POSES.map(pose=>`${pose.clip}:${pose.frame}`));
  assert.equal(poseKeys.size,CAMPAIGN_PORTRAIT_POSES.length,'each available photograph has a distinct animation frame');
  for(const pose of CAMPAIGN_PORTRAIT_POSES)assert(CITIZEN_MODEL_FRAMES[pose.clip]?.includes(pose.frame),`${pose.clip}:${pose.frame}`);
  for(let id=0;id<CAMPAIGN_PORTRAIT_POSES.length*2;id++){
    const decoration={id,candidateId:12,partyId:2,electionId:5},before=structuredClone(decoration),pose=campaignPortraitPose(decoration);
    assert(poseKeys.has(`${pose.clip}:${pose.frame}`));
    assert.deepEqual(campaignPortraitPose(JSON.parse(JSON.stringify(decoration))),pose);
    assert.deepEqual(decoration,before);
    const saved=JSON.parse(JSON.stringify({...decoration,candidatePose:{...pose}}));
    assert.deepEqual(campaignPortraitPose({...saved,id:999,candidateId:888,partyId:777,electionId:666}),pose);
    assert.deepEqual(campaignPortraitPose({...decoration,candidatePose:{clip:'morto',frame:0}}),pose);
    assert.deepEqual(campaignPortraitPose({...decoration,candidatePose:{clip:pose.clip,frame:-1}}),pose);
  }
  assert(CAMPAIGN_PORTRAIT_POSES.some(pose=>pose.clip==='acenar'));
  assert(CAMPAIGN_PORTRAIT_POSES.some(pose=>pose.clip==='conversar'));
  assert(CAMPAIGN_PORTRAIT_POSES.some(pose=>pose.clip==='comemorar'));
});

test('portrait selection covers the expanded catalog without gross bias at a proportional sample size',()=>{
  const counts=new Map(CAMPAIGN_PORTRAIT_POSES.map(pose=>[`${pose.clip}:${pose.frame}`,0])),samples=CAMPAIGN_PORTRAIT_POSES.length*128,expected=samples/counts.size;
  for(let id=0;id<samples;id++){
    const pose=campaignPortraitPose({id,candidateId:12+id%17,partyId:2+Math.floor(id/17)%7,electionId:5+Math.floor(id/119)%3}),key=`${pose.clip}:${pose.frame}`;
    assert(counts.has(key));counts.set(key,counts.get(key)+1);
  }
  for(const [key,count]of counts){
    assert(count>=expected*.5,`${key} appeared only ${count} times; expected approximately ${expected}`);
    assert(count<=expected*1.5,`${key} appeared ${count} times; expected approximately ${expected}`);
  }
});

test('the eight published saved portrait poses remain unchanged after expanding the catalog',()=>{
  const published=[{clip:'idle',frame:0},{clip:'conversar',frame:2},{clip:'acenar',frame:2},{clip:'acenar',frame:5},
    {clip:'conversar',frame:1},{clip:'aplaudir',frame:2},{clip:'comemorar',frame:1},{clip:'comemorar',frame:3}];
  for(const pose of published){
    const saved=JSON.parse(JSON.stringify({id:999,candidateId:888,partyId:777,electionId:666,candidatePose:pose}));
    assert.deepEqual(campaignPortraitPose(saved),pose);
    assert.deepEqual(campaignPortraitPose({...saved,id:1,candidateId:2,partyId:3,electionId:4}),pose);
  }
});

test('each selected photograph uses the matching real OBJ body and printed-shirt faces',async()=>{
  const {models,candidate,d}=fixture(),mask=garmentSurface(246,'camisa estampada'),sources=new Map();
  models.headwear.clear();
  for(const pose of CAMPAIGN_PORTRAIT_POSES){
    const data=parseCitizenOBJ(await fs.readFile(new URL(`../data/animals/humano/${pose.clip}/${pose.frame}.obj`,import.meta.url),'utf8')),
      cut=splitGarmentSurface(data,mask),key=`${pose.clip}:${pose.frame}`,body=new Geometry(cut.body,new Float32Array(cut.body.length)),
      clothes=new Geometry(cut.clothes,new Float32Array(cut.clothes.length));
    assert.equal(data.triangles,246);assert(cut.body.length>0);assert(cut.clothes.length>0);
    models.outfits.set(`${key}:camisa estampada`,{body,clothes});sources.set(key,{body,clothes});
  }
  for(const pose of CAMPAIGN_PORTRAIT_POSES){
    const key=`${pose.clip}:${pose.frame}`,source=sources.get(key),group=createCampaignPortraitModel(THREE,models,{...d,candidatePose:{...pose}},candidate);
    for(const [index,part]of [[0,'body'],[1,'clothes']]){
      const actual=group.children[index].geometry.attributes.position.array,expected=source[part].attributes.position.array;
      assert.equal(actual.length,expected.length,key);assert(actual.every((value,i)=>value===expected[i]),`${key}: ${part}`);
    }
    assert.notEqual(group.children[0].geometry,source.body);assert.notEqual(group.children[1].geometry,source.clothes);
    if(key!=='idle:0')assert.notDeepEqual(group.children[0].geometry.attributes.position.array,sources.get('idle:0').body.attributes.position.array,key);
  }
});

test('raised hands cannot move the cap away from the anatomical crown, head rotation or body morph',()=>{
  const {models,candidate,d,body,clothes}=fixture();d.candidatePose={clip:'acenar',frame:2};
  models.outfits.set('acenar:2:camisa estampada',{body,clothes});
  models.headwearAnchors.set('idle:0:boné',{x:.01,y:1.02,z:.03});
  models.headwearAnchors.set('acenar:2:boné',{x:-.7,y:1.5,z:.8});
  models.headAttachments=new Map([
    ['idle:0',{position:{x:0,y:1.05,z:0},normal:{x:0,y:1,z:0},morphDelta:[0,0,0]}],
    ['acenar:2',{position:{x:.2,y:.95,z:-.1},normal:{x:0,y:0,z:1},morphDelta:[.04,.02,-.03]}]
  ]);
  const before=structuredClone(models.headAttachments),group=createCampaignPortraitModel(THREE,models,d,candidate),cap=group.children[2],
    fat=bodyFatAmount({...d.candidateAppearance}),near=(actual,expected)=>assert(Math.abs(actual-expected)<1e-9,`${actual} != ${expected}`);
  // Rotating the idle crown offset from Y to Z produces (.01,-.03,-.03).
  near(cap.position.x,.21+fat*.04);near(cap.position.y,.92+fat*.02);near(cap.position.z,-.13-fat*.03);
  near(cap.quaternion.x,Math.SQRT1_2);near(cap.quaternion.y,0);near(cap.quaternion.z,0);near(cap.quaternion.w,Math.SQRT1_2);
  assert.notEqual(cap.position.y,1.5);assert.notEqual(cap.position.z,.8);assert.deepEqual(models.headAttachments,before);
});

test('campaign caps use the complete fitted head frame, including twist and weight',async()=>{
  const fs=await import('node:fs/promises'),{models,candidate,d,body,clothes}=fixture();
  const load=async clip=>parseCitizenOBJ(await fs.readFile(new URL(`../data/animals/humano/${clip}/0.obj`,import.meta.url),'utf8'));
  const idle=await load('idle'),data=await load('escalar'),factor=1.05/(idle.bounds.max[1]-idle.bounds.min[1]);
  for(const source of [idle,data])source.positions=Float32Array.from(source.positions,value=>value*factor);
  const bind=citizenHairFrame(idle),morph=createPoseWeightMorph(data),frame=citizenHairFrame(data,morph);
  models.hair={frames:new Map([['idle:0',bind],['escalar:0',frame]])};
  models.headwearAnchors.set('idle:0:boné',bind.position);
  // Reuse a valid campaign pose key while supplying a strongly tilted head fixture.
  d.candidatePose={clip:'acenar',frame:0};models.hair.frames.set('acenar:0',frame);
  models.outfits.set('acenar:0:camisa estampada',{body,clothes});
  const group=createCampaignPortraitModel(THREE,models,d,candidate),matrix=group.children[2].appliedMatrix,fat=bodyFatAmount({...d.candidateAppearance});
  const positions=data.positions.slice();
  for(let i=0;i<positions.length;i+=3){const delta=morph(Array.from(data.positions.subarray(i,i+3)));for(let axis=0;axis<3;axis++)positions[i+axis]+=fat*delta[axis];}
  const expected=citizenHairFrame({positions}),near=(actual,value)=>assert(Math.abs(actual-value)<2e-6,`${actual} != ${value}`);
  for(const [i,axis]of ['x','y','z'].entries())near(matrix[12+i],expected.position[axis]);
  for(const [column,name]of ['right','up','forward'].entries())for(const [row,axis]of ['x','y','z'].entries()){
    const scaleAxis=['x','y','z'][column];near(matrix[column*4+row],expected[name][axis]*expected.scale[scaleAxis]/bind.scale[scaleAxis]);
  }
});

function gpuFixture(){
  const gpu={target:{id:'city-render-target'},viewport:new Vector(5,7,800,600),scissor:new Vector(10,11,500,400),scissorTest:true,
    autoClear:false,toneMapping:4,toneMappingExposure:1.7,shadowMap:{autoUpdate:true,needsUpdate:true},renders:0,
    getRenderTarget(){return this.target;},getActiveCubeFace:()=>3,getActiveMipmapLevel:()=>2,
    getViewport(vector){return vector.set(...Object.values(this.viewport));},getScissor(vector){return vector.set(...Object.values(this.scissor));},
    getScissorTest(){return this.scissorTest;},setRenderTarget(target,cube,mipmap){Object.assign(this,{target,cube,mipmap});},
    setViewport(first,...rest){this.viewport=typeof first==='number'?new Vector(first,...rest):first;},setScissor(vector){this.scissor=vector;},
    setScissorTest(value){this.scissorTest=value;},render(scene,camera){this.renders++;this.photoScene=scene;this.photoCamera=camera;this.photoTarget=this.target;},
    readRenderTargetPixels(target,x,y,width,height,pixels){pixels[0]=17;pixels[(height-1)*width*4]=221;}};
  return gpu;
}

function canvasDocument(images=[]){
  return {createElement:()=>({getContext:()=>new Proxy({font:'16px sans-serif',measureText:text=>({width:String(text).length*8}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    createImageData:(width,height)=>({data:new Uint8ClampedArray(width*height*4)}),putImageData:image=>images.push(image)},
    {get:(target,key)=>key in target?target[key]:()=>{}})})};
}

test('campaign desk shares the existing photo budget, cache and eventual cleanup',()=>{
  const prior=globalThis.document;globalThis.document=canvasDocument();
  try{
    const {models,candidate,d}=fixture(),gpu=gpuFixture(),city={society:{citizen:()=>candidate}},
      renderer={cityCitizenModels:models,renderer:gpu,cityDevelopment:{city},scene:new Group()};
    assert.deepEqual(campaignPreviewPortrait({},d),{portrait:null,version:0});
    syncCampaignDecorations(renderer,THREE,[],{});
    const first=campaignPreviewPortrait(city,d),second=campaignPreviewPortrait(city,d);
    assert(first.portrait);assert.equal(first.portrait,second.portrait);assert.equal(first.version,1);assert.equal(gpu.renders,1);
    assert.equal(renderer.campaignPortraitBudget,0);
    syncCampaignDecorations(renderer,THREE,[],{});
    assert.equal(campaignPreviewPortrait(city,d).portrait,first.portrait);assert.equal(gpu.renders,1);
    syncCampaignDecorations(renderer,THREE,[],{});syncCampaignDecorations(renderer,THREE,[],{});
    assert.equal(renderer.campaignPortraits.size,0,'closing the campaign desk releases unreferenced photos');
  }finally{globalThis.document=prior;}
});

test('material content edits regenerate a cached poster without photographing the citizen again',()=>{
  const prior=globalThis.document;globalThis.document=canvasDocument();
  try{
    const {models,candidate,d}=fixture(),gpu=gpuFixture(),city={society:{citizen:()=>candidate}},
      renderer={cityCitizenModels:models,renderer:gpu,cityDevelopment:{city},scene:new Group()},
      decoration={...d,kind:'poster',height:0,candidateName:'Ana Silva',campaignFormat:'cartazete',slogan:'Cuidar da cidade'},
      entity={id:1,x:10,y:10,properties:{campaignDecoration:decoration}};
    syncCampaignDecorations(renderer,THREE,[entity],{});
    const group=renderer.campaignMeshes.get(1),texture=group.children[0].userData.partyFlagTexture,first=texture.image;
    decoration.slogan='Uma cidade para todas as pessoas';syncCampaignDecorations(renderer,THREE,[entity],{});
    assert.notEqual(texture.image,first);assert.equal(gpu.renders,1);
    const updated=texture.image;syncCampaignDecorations(renderer,THREE,[entity],{});assert.equal(texture.image,updated);
    entity.destroyed=true;syncCampaignDecorations(renderer,THREE,[entity],{});
    assert.equal(renderer.campaignMeshes.size,0);assert.equal(texture.disposed,true);
  }finally{globalThis.document=prior;}
});

test('photography caches repeated posters, flips GPU pixels and restores the city renderer',()=>{
  const prior=globalThis.document,images=[];
  globalThis.document=canvasDocument(images);
  try{
    const {models,candidate,d}=fixture(),gpu=gpuFixture(),original={target:gpu.target,viewport:{...gpu.viewport},scissor:{...gpu.scissor}},
      renderer={cityCitizenModels:models,renderer:gpu,campaignPortraits:new Map(),activeCampaignPortraits:new Set()};
    const first=campaignPortrait(renderer,THREE,d,candidate),second=campaignPortrait(renderer,THREE,d,candidate);
    assert.equal(first,second);assert.equal(gpu.renders,1);assert.equal(first.width,132);assert.equal(first.height,174);
    assert.equal(images[0].data[0],221);assert.equal(images[0].data[(174-1)*132*4],17);
    assert.equal(gpu.target,original.target);assert.deepEqual({...gpu.viewport},original.viewport);assert.deepEqual({...gpu.scissor},original.scissor);
    assert.equal(gpu.cube,3);assert.equal(gpu.mipmap,2);assert.equal(gpu.scissorTest,true);assert.equal(gpu.autoClear,false);
    assert.equal(gpu.toneMapping,4);assert.equal(gpu.toneMappingExposure,1.7);assert.equal(gpu.shadowMap.autoUpdate,true);assert.equal(gpu.shadowMap.needsUpdate,true);
    assert.equal(gpu.photoTarget.disposed,true);assert.equal(renderer.activeCampaignPortraits.size,1);
    for(const mesh of gpu.photoScene.children[0].children){assert.equal(mesh.geometry.disposed,true);assert.equal(mesh.material.disposed,true);}
  }finally{globalThis.document=prior;}
});

test('unloaded photographic poses request only their selected frame and allocate no photograph until ready',()=>{
  const prior=globalThis.document;globalThis.document=canvasDocument();
  try{
    const {models,candidate,d,body,clothes,prints}=fixture(),requests=[],gpu=gpuFixture(),renderer={cityCitizenModels:models,renderer:gpu};
    models.ensureClipLoaded=()=>assert.fail('a photograph must not load an animation clip');
    models.ensurePortraitPoseLoaded=(clip,frame)=>requests.push({clip,frame});d.candidatePose={clip:'comemorar',frame:3};
    assert.equal(campaignPortrait(renderer,THREE,d,candidate),null);
    assert.deepEqual(requests,[{clip:'comemorar',frame:3}]);assert.equal(prints.length,0);assert.equal(gpu.renders,0);
    assert.equal(body.attributes.position.needsUpdate,undefined);assert.equal(clothes.attributes.position.needsUpdate,undefined);
    models.outfits.set('comemorar:3:camisa estampada',{body,clothes});
    const portrait=campaignPortrait(renderer,THREE,d,candidate);
    assert(portrait);assert.equal(gpu.renders,1);assert.equal(prints.length,1);
    assert.equal(campaignPortrait(renderer,THREE,d,candidate),portrait);assert.equal(gpu.renders,1);
  }finally{globalThis.document=prior;}
});

test('different poses receive distinct cached photographs while identical saved poses share the photo',()=>{
  const prior=globalThis.document;globalThis.document=canvasDocument();
  try{
    const {models,candidate,d,body,clothes}=fixture(),gpu=gpuFixture(),renderer={cityCitizenModels:models,renderer:gpu};
    models.outfits.set('conversar:1:camisa estampada',{body,clothes});
    const idle=campaignPortrait(renderer,THREE,d,candidate),talkingDecoration={...d,candidatePose:{clip:'conversar',frame:1}},
      talking=campaignPortrait(renderer,THREE,talkingDecoration,candidate);
    assert.notEqual(idle,talking);assert.equal(gpu.renders,2);assert.equal(renderer.campaignPortraits.size,2);
    assert.equal(campaignPortrait(renderer,THREE,{...talkingDecoration,id:999,candidatePose:{clip:'conversar',frame:1}},candidate),talking);
    assert.equal(campaignPortrait(renderer,THREE,d,candidate),idle);assert.equal(gpu.renders,2);
  }finally{globalThis.document=prior;}
});

test('photography waits for the real model instead of generating a substitute portrait',()=>{
  assert.equal(campaignPortrait({cityCitizenModels:{ready:false}},THREE,{},null),null);
  assert.equal(campaignPortrait({cityCitizenModels:{ready:true},renderer:{}},THREE,{},null),null);
});

test('camera movement keeps photographs and poster textures until their last decoration is removed',()=>{
  const prior=globalThis.document;globalThis.document=canvasDocument();
  try{
    const {models,candidate,d}=fixture(),gpu=gpuFixture(),entity={id:1,x:10,y:10,properties:{campaignDecoration:{...d,kind:'banner',height:0}}},
      renderer={cityCitizenModels:models,renderer:gpu,scene:new Group(),cityDevelopment:{city:{society:{citizen:()=>candidate}}},
        renderedMinTx:0,renderedMaxTx:20,renderedMinTy:0,renderedMaxTy:20};
    syncCampaignDecorations(renderer,THREE,[entity],{});
    const group=renderer.campaignMeshes.get(1),texture=group.children[0].userData.partyFlagTexture,canvas=texture.image,photo=group.userData.candidatePortrait;
    for(let i=0;i<3;i++){
      renderer.renderedMinTx=50;renderer.renderedMaxTx=70;syncCampaignDecorations(renderer,THREE,[entity],{});
      assert.equal(group.visible,false);assert.equal(renderer.campaignPortraits.size,1);
      renderer.renderedMinTx=0;renderer.renderedMaxTx=20;syncCampaignDecorations(renderer,THREE,[entity],{});
      assert.equal(group.visible,true);assert.equal(gpu.renders,1);assert.equal(texture.image,canvas);assert.equal(group.userData.candidatePortrait,photo);
    }
    const duplicate={...entity,id:2};syncCampaignDecorations(renderer,THREE,[entity,duplicate],{});
    syncCampaignDecorations(renderer,THREE,[duplicate],{});assert.equal(renderer.campaignPortraits.size,1);assert.equal(gpu.renders,1);
    syncCampaignDecorations(renderer,THREE,[],{});assert.equal(renderer.campaignPortraits.size,0);assert.equal(renderer.campaignMeshes.size,0);assert(texture.disposed);
  }finally{globalThis.document=prior;}
});

test('each sync photographs at most one new or dirty portrait and preserves the previous photo while waiting',()=>{
  const prior=globalThis.document;globalThis.document=canvasDocument();
  try{
    const {models,candidate,d,body,clothes}=fixture(),gpu=gpuFixture();models.outfits.set('conversar:1:camisa estampada',{body,clothes});
    const first={id:1,x:10,y:10,properties:{campaignDecoration:{...d,kind:'banner',height:0}}},
      second={id:2,x:11,y:10,properties:{campaignDecoration:{...d,kind:'banner',height:0,candidatePose:{clip:'conversar',frame:1}}}},
      renderer={cityCitizenModels:models,renderer:gpu,scene:new Group(),cityDevelopment:{city:{society:{citizen:()=>candidate}}}};
    syncCampaignDecorations(renderer,THREE,[first,second],{});assert.equal(gpu.renders,1);assert.equal(renderer.campaignMeshes.get(2).userData.candidatePortrait,null);
    syncCampaignDecorations(renderer,THREE,[first,second],{});assert.equal(gpu.renders,2);assert(renderer.campaignMeshes.get(2).userData.candidatePortrait);
    const entries=[...renderer.campaignPortraits.values()],oldSecond=entries[1].canvas;for(const entry of entries)entry.dirty=true;
    syncCampaignDecorations(renderer,THREE,[first,second],{});assert.equal(gpu.renders,3);assert.equal(entries[1].canvas,oldSecond);assert.equal(entries[1].dirty,true);
    syncCampaignDecorations(renderer,THREE,[first,second],{});assert.equal(gpu.renders,4);assert.notEqual(entries[1].canvas,oldSecond);assert.equal(entries[1].dirty,false);
    first.properties.campaignDecoration={...first.properties.campaignDecoration,partyNumber:80};
    syncCampaignDecorations(renderer,THREE,[first,second],{});assert.equal(gpu.renders,5);assert.equal(renderer.campaignPortraits.size,2);
  }finally{globalThis.document=prior;}
});

test('an asynchronously loaded party emblem retakes the same cached photograph after returning to view',()=>{
  const prior=globalThis.document,priorImage=globalThis.Image,images=[];globalThis.document=canvasDocument();
  globalThis.Image=class{constructor(){this.complete=false;this.naturalWidth=0;images.push(this);}};
  try{
    const {models,candidate,d}=fixture(),gpu=gpuFixture();d.flag={...d.flag,skin:'Creature_Automaton_U.png',pattern:0};
    const entity={id:1,x:10,y:10,properties:{campaignDecoration:{...d,kind:'banner',height:0}}},
      renderer={cityCitizenModels:models,renderer:gpu,scene:new Group(),cityDevelopment:{city:{society:{citizen:()=>candidate}}},
        renderedMinTx:0,renderedMaxTx:20,renderedMinTy:0,renderedMaxTy:20};
    syncCampaignDecorations(renderer,THREE,[entity],{});assert.equal(images.length,1);assert.equal(gpu.renders,1);
    const entry=[...renderer.campaignPortraits.values()][0],old=entry.canvas;
    renderer.renderedMinTx=50;renderer.renderedMaxTx=70;syncCampaignDecorations(renderer,THREE,[entity],{});
    images[0].complete=true;images[0].naturalWidth=8;images[0].onload();assert.equal(entry.dirty,true);assert.equal(entry.canvas,old);
    renderer.renderedMinTx=0;renderer.renderedMaxTx=20;syncCampaignDecorations(renderer,THREE,[entity],{});
    assert.equal(gpu.renders,2);assert.equal(renderer.campaignPortraits.size,1);assert.equal(entry.dirty,false);assert.notEqual(entry.canvas,old);
    assert.equal(renderer.campaignMeshes.get(1).userData.candidatePortrait,entry.canvas);
  }finally{globalThis.document=prior;globalThis.Image=priorImage;}
});
