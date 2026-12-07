import test from 'node:test';
import assert from 'node:assert/strict';
import {bodyFatAmount} from '../js/city_body_metrics.js';
import {createCampaignPortraitModel,campaignPortrait} from '../js/city_campaign_portraits.js';

class Vector {
  constructor(...values){this.set(...values);}
  set(x=0,y=0,z=0,w=0){Object.assign(this,{x,y,z,w});return this;}
}
class Group {
  constructor(){this.children=[];this.position=new Vector();this.scale=new Vector(1,1,1);this.userData={};}
  add(child){this.children.push(child);return this;}
  traverse(callback){callback(this);for(const child of this.children)child.traverse?child.traverse(callback):callback(child);}
}
class Geometry {
  constructor(positions,morph){this.attributes={position:{array:new Float32Array(positions)},weightMorph:{array:new Float32Array(morph)}};}
  clone(){return new Geometry(this.attributes.position.array,this.attributes.weightMorph.array);}
  computeBoundingSphere(){this.bounded=true;}
  dispose(){this.disposed=true;}
}
class Mesh extends Group {constructor(geometry,material){super();Object.assign(this,{geometry,material});}}
class Material {constructor(options){Object.assign(this,options);}dispose(){this.disposed=true;}}
class Light extends Group {}
class RenderTarget {constructor(width,height){Object.assign(this,{width,height,texture:{}});}dispose(){this.disposed=true;}}
const THREE={Group,Mesh,MeshLambertMaterial:Material,DoubleSide:2,Scene:Group,Color:class{constructor(value){this.value=value;}},
  HemisphereLight:Light,DirectionalLight:Light,Vector3:Vector,Vector4:Vector,NoToneMapping:0,SRGBColorSpace:'srgb',
  Box3:class{setFromObject(model){this.min=new Vector(-.3,0,-.1);this.max=new Vector(.3,1.1*model.scale.y,.1);return this;}},
  OrthographicCamera:class extends Group{lookAt(value){this.target=value;}},WebGLRenderTarget:RenderTarget};

function fixture(){
  const body=new Geometry([-.1,.8,.04,.1,.8,.04,0,1.05,.02],[.03,0,.02,-.03,0,.02,0,0,.01]),
    clothes=new Geometry([-.2,.6,0,.2,.6,0,0,.85,.02],[.05,0,.03,-.05,0,.03,0,0,.02]),
    cap=new Geometry([-.08,0,0,.08,0,0,0,.07,.03],[0,0,0,0,0,0,0,0,0]),map={id:'actual-party-shirt-texture'},prints=[],
    models={ready:true,outfits:new Map([['idle:0:camisa estampada',{body,clothes}]]),headwear:new Map([['static:boné',cap]]),
      headwearAnchors:new Map([['idle:0:boné',{x:.01,y:1.02,z:.03}]]),artworkPrintMaterial(print){prints.push(print);return {map};}},
    candidate={id:12,skinColor:0xaa7744,bodyHeightCm:150,bodyWeightKg:43,political:{partyId:9},
      wardrobe:[{piece:'terno',color:'#e43f96'}],wearingIndex:0,entity:{properties:{render:{color:0x987654,size:.7}}}},
    d={candidateId:12,partyId:2,partyNumber:27,partyName:'Partido da Cidade',flag:{background:'#23564a',foreground:'#f2e5c6'},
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

test('photography caches repeated posters, flips GPU pixels and restores the city renderer',()=>{
  const prior=globalThis.document,images=[];
  globalThis.document={createElement:()=>({getContext:()=>({save(){},restore(){},beginPath(){},rect(){},clip(){},fillRect(){},strokeRect(){},
    createImageData:(width,height)=>({data:new Uint8ClampedArray(width*height*4)}),putImageData:image=>images.push(image)})})};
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

test('photography waits for the real model instead of generating a substitute portrait',()=>{
  assert.equal(campaignPortrait({cityCitizenModels:{ready:false}},THREE,{},null),null);
  assert.equal(campaignPortrait({cityCitizenModels:{ready:true},renderer:{}},THREE,{},null),null);
});
