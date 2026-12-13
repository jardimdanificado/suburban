import test from 'node:test';
import assert from 'node:assert/strict';
import {CityCitizenModels} from '../js/city_citizen_models.js';

function canvas(){
  const calls=[],context={calls,save(){},restore(){},beginPath(){},rect(){},clip(){},fillRect(...args){calls.push(['fillRect',...args]);},drawImage(...args){calls.push(['drawImage',...args]);},fillText(...args){calls.push(['fillText',...args]);},measureText(value){return {width:String(value).length*5};}};
  return {width:0,height:0,context,getContext:()=>context};
}
function photoPrint(dataURL='data:image/png;base64,first'){
  return {kind:'city-photo',garmentUV:'panels-v1',layoutId:'foto-paisagem-central',background:'#153e43',cacheKey:'shared-key',picture:{kind:'city-scene',photo:{id:'city-picture',dataURL,title:'Praça da cidade',capturedAt:1800}}};
}
function model(){
  const instance=Object.create(CityCitizenModels.prototype);
  Object.assign(instance,{THREE:{
    MeshLambertMaterial:class{constructor(options){Object.assign(this,options);this.userData={};}},
    CanvasTexture:class{constructor(image){this.image=image;this.version=0;}set needsUpdate(value){if(value)this.version++;}},
    NearestFilter:1003,SRGBColorSpace:'srgb',DoubleSide:2
  },printMaterials:new Map(),appearanceCache:new WeakMap(),_activeClothingPhotos:new Set(),material:{fallback:true},enableWeightMorph:material=>material,enableDressMorph:material=>material,decorateMaterial(){}});
  return instance;
}
const draws=material=>material.map.image.context.calls.filter(call=>call[0]==='drawImage');
function withDocument(run){const before=globalThis.document;globalThis.document={createElement:canvas};try{return run();}finally{globalThis.document=before;}}

test('photo artworks use a three-panel atlas and include saved image content in the cache identity',()=>withDocument(()=>{
  const renderer=model(),image={width:200,height:100};renderer.resolveClothingPhoto=()=>({canvas:image,version:1});
  const firstPrint=photoPrint(),secondPrint=photoPrint('data:image/png;base64,second');
  const first=renderer.artworkPrintMaterial(firstPrint),second=renderer.artworkPrintMaterial(secondPrint);
  assert.notEqual(first,second,'reused external cache labels cannot return a previous photograph');
  assert.equal(renderer.artworkPrintMaterial(JSON.parse(JSON.stringify(firstPrint))),first);
  assert.equal(renderer.artworkPrintMaterial({...firstPrint,artId:'another-physical-shirt',cacheKey:'another-label',printedAt:9900}),first,'identical editions share the same photographic material');
  assert.equal(first.map.image.width,384);assert.equal(first.map.image.height,128);
  assert.equal(first.map.colorSpace,'srgb');assert.equal(first.side,2);
  assert.equal(draws(first).length,1,'front image is drawn once and leaves other panels empty');
  assert(first.userData.clothingPhoto);
}));

test('a delayed photograph fills its existing material when the capture becomes available',()=>withDocument(()=>{
  const renderer=model(),print=photoPrint();let available=null;
  renderer.resolveClothingPhoto=()=>available;
  const material=renderer.artworkPrintMaterial(print),entry=material.userData.clothingPhoto,texture=material.map;
  assert.equal(draws(material).length,0,'no replacement photograph is fabricated while loading');
  const before=texture.version;available={canvas:{width:200,height:100},version:1};entry.refresh();
  assert.equal(draws(material).length,1);assert(texture.version>before);
  assert.equal(renderer.artworkPrintMaterial(print),material);assert.equal(material.map,texture);
}));

test('portrait version changes repaint the existing texture without allocating a new material',()=>withDocument(()=>{
  const renderer=model(),print=photoPrint(),capture={canvas:{width:132,height:174},version:1};
  renderer.resolveClothingPhoto=()=>capture;
  const material=renderer.artworkPrintMaterial(print),entry=material.userData.clothingPhoto,initial=draws(material).length,version=material.map.version;
  entry.refresh();assert.equal(draws(material).length,initial,'unchanged photos do not repaint every frame');
  capture.version=2;entry.refresh();assert.equal(draws(material).length,initial+1);assert(material.map.version>version);
  assert.equal(renderer.artworkPrintMaterial(print),material);
}));

test('only photo materials registered as active are refreshed at the frame boundary',()=>withDocument(()=>{
  const renderer=model();renderer.resolveClothingPhoto=()=>null;
  const first=renderer.artworkPrintMaterial(photoPrint()),second=renderer.artworkPrintMaterial(photoPrint('data:image/png;base64,other'));
  let activeRefreshes=0,inactiveRefreshes=0;
  first.userData.clothingPhoto.refresh=()=>activeRefreshes++;second.userData.clothingPhoto.refresh=()=>inactiveRefreshes++;
  renderer._activeClothingPhotos.clear();
  renderer._activeClothingPhotos.add(first.userData.clothingPhoto);renderer.refreshClothingPhotos();
  assert.equal(activeRefreshes,1);assert.equal(inactiveRefreshes,0);
}));

test('photographic prints on fitted tops select the photo material and invalidate appearance when replaced',()=>withDocument(()=>{
  const renderer=model();renderer.resolveClothingPhoto=()=>null;
  for(const piece of ['camiseta','camisa','regata']){
    const citizen={id:17,wardrobe:[{piece,color:'#153e43',artPrint:photoPrint()}],wearingIndex:0,lowerWearIndex:-1,headwearIndex:-1,footwearIndex:-1,handwearIndex:-1};
    const entity={id:17,properties:{citizen,render:{color:0xc58c68}}};
    const first=renderer.appearanceFor(citizen,entity);
    assert.equal(first.printed,true,`${piece}: photo art must activate printed rendering`);assert.equal(first.patterned,false);
    assert.equal(first.garmentMaterial,renderer.artworkPrintMaterial(citizen.wardrobe[0].artPrint));
    citizen.wardrobe[0].artPrint=photoPrint('data:image/png;base64,replacement');
    const second=renderer.appearanceFor(citizen,entity);assert.notEqual(second,first);assert.notEqual(second.garmentMaterial,first.garmentMaterial);
  }
}));
