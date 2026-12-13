import test from 'node:test';
import assert from 'node:assert/strict';
import {CLOTHING_PRINT_LAYOUTS,PHOTO_PRINT_LAYOUTS,clothingPrintEmblems,getClothingPrintLayout} from '../js/city_clothing_layouts.js';
import {makeClothingPattern} from '../js/city_party_flags.js';
import {applyPatternToGarment,craftClothingPattern,createClothingLine,manufactureClothes,seededClothingPattern} from '../js/city_clothing.js';
import {CityCitizenModels} from '../js/city_citizen_models.js';

const palette=['#153e43','#f2e6bd','#b97150','#f2e6bd'];
const patternOptions={colors:palette,preferredSymbol:'Feature_Flower.png',backgroundStyle:'solid'};
const rng=seed=>{let state=seed>>>0;return {random:()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;}};};
const placementSignature=slots=>JSON.stringify(slots.map(({x,y,w,h,surface})=>[x,y,w,h,surface]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));

test('clothing catalog contains 240 distinct usable garment and photograph compositions',()=>{
  assert.equal(CLOTHING_PRINT_LAYOUTS.length,240);
  assert.equal(new Set(CLOTHING_PRINT_LAYOUTS.map(layout=>layout.id)).size,240);
  const compositionSignature=layout=>JSON.stringify({symbols:placementSignature(layout.slots),images:placementSignature(layout.imageSlots||[])});
  assert.equal(new Set(CLOTHING_PRINT_LAYOUTS.map(compositionSignature)).size,240,'layouts must differ in placement, not just their names or motifs');
  assert.equal(PHOTO_PRINT_LAYOUTS.length,24);
  assert(Object.isFrozen(PHOTO_PRINT_LAYOUTS));
  const families={};
  for(const layout of CLOTHING_PRINT_LAYOUTS){
    families[layout.family]=(families[layout.family]||0)+1;
    assert.equal(getClothingPrintLayout(layout.id),layout);
    assert(layout.name&&layout.family);
    assert(Object.isFrozen(layout)&&Object.isFrozen(layout.slots));
    if(layout.purpose==='photo'){
      assert(PHOTO_PRINT_LAYOUTS.includes(layout));
      assert.equal(layout.slots.length,0);
      assert.equal(layout.repeated,false);
      assert(Object.isFrozen(layout.imageSlots));
      assert(layout.imageSlots.length>=1&&layout.imageSlots.length<=6);
      for(const image of layout.imageSlots){
        assert(Object.isFrozen(image));
        assert(['front','back'].includes(image.surface));
        assert(['cover','contain'].includes(image.fit));
        assert([image.x,image.y,image.w,image.h].every(Number.isFinite));
        assert(image.x>=0&&image.y>=0&&image.w>0&&image.h>0);
        assert(image.x+image.w<=1+1e-6&&image.y+image.h<=1+1e-6,`${layout.id}: photograph lies inside its panel`);
      }
    }else assert(layout.slots.length>=1&&layout.slots.length<=16);
    for(const slot of layout.slots){
      assert(['front','back','both'].includes(slot.surface));
      assert([slot.x,slot.y,slot.w,slot.h].every(Number.isFinite));
      assert(slot.x>=0&&slot.y>=0&&slot.w>0&&slot.h>0);
      assert(slot.x+slot.w<=1+1e-6&&slot.y+slot.h<=1+1e-6,`${layout.id}: motif lies inside its panel`);
    }
    if(layout.repeated){assert.equal(layout.family,'Estampas corridas');assert(layout.slots.length>=8);}
    if(layout.family==='Frente e costas'){
      assert(layout.slots.some(slot=>slot.surface==='front'));
      assert(layout.slots.some(slot=>slot.surface==='back'));
    }
  }
  assert.deepEqual(families,{'Localizadas':32,'Faixas':40,'Barras e molduras':32,'Geométricas':40,'Estampas corridas':40,'Frente e costas':32,'Fotografias':24});
  assert.equal(getClothingPrintLayout('foto-retrato-frente').purpose,'photo');
  assert.equal(getClothingPrintLayout('foto-retrato-costas').purpose,'photo');
  assert.equal(getClothingPrintLayout('layout-inexistente'),undefined);
});

test('every named symbol layout generates its garment placement and surface without words',()=>{
  const signatures=new Set();
  for(const layout of CLOTHING_PRINT_LAYOUTS.filter(item=>item.purpose!=='photo')){
    const pattern=makeClothingPattern(rng(42),{...patternOptions,layoutId:layout.id});
    assert.equal(pattern.layoutId,layout.id);
    assert.equal(pattern.layoutName,layout.name);
    assert.equal(pattern.layoutFamily,layout.family);
    assert.equal(pattern.garmentUV,'panels-v1');
    assert.equal(pattern.repeated,layout.repeated);
    assert.equal(pattern.tileRepeat,1,'a localized composition must not repeat across panels');
    assert.equal(pattern.textLayout,'sem-texto');
    assert.deepEqual(pattern.texts,[]);
    assert.equal(pattern.emblems.length,layout.slots.length);
    assert.deepEqual(pattern.emblems.map(emblem=>emblem.surface),layout.slots.map(slot=>slot.surface));
    assert.equal(pattern.emblems[0].skin,patternOptions.preferredSymbol);
    assert.deepEqual(pattern.colors,palette);
    for(const emblem of pattern.emblems){
      assert(emblem.x>=0&&emblem.y>=0&&emblem.w>0&&emblem.h>0);
      assert(emblem.x+emblem.w<=1+1e-6&&emblem.y+emblem.h<=1+1e-6);
    }
    signatures.add(placementSignature(pattern.emblems));
  }
  assert.equal(signatures.size,216,'generated output retains all symbol arrangements');
});

test('opaque symbols have a clear pixel between them on every panel, including neighboring tiles',()=>{
  // Each 128 px panel has two pixels of padding at either edge. Paint the full
  // motif boxes so a sprite with no transparent padding is still safe.
  for(const layout of CLOTHING_PRINT_LAYOUTS){
    if(layout.purpose==='photo')continue;
    for(const surface of ['front','back','sleeves']){
      const slots=layout.slots.filter(s=>s.surface===surface||s.surface==='both'&&(surface!=='sleeves'||layout.repeated));
      for(let tiles=1;tiles<=(layout.repeated?4:1);tiles++){
        const size=124/tiles,occupied=new Uint8Array(128*128);
        for(let row=0;row<tiles;row++)for(let col=0;col<tiles;col++)for(const {x,y,w,h} of slots){
          const left=2+Math.round((col+x)*size),right=2+Math.round((col+x+w)*size);
          const top=2+Math.round((row+y)*size),bottom=2+Math.round((row+y+h)*size);
          for(let py=top-1;py<=bottom;py++)for(let px=left-1;px<=right;px++){
            if(occupied[py*128+px])assert.fail(`${layout.id} on ${surface} touches another motif at ${tiles}×${tiles}`);
          }
          for(let py=top;py<bottom;py++)occupied.fill(1,py*128+left,py*128+right);
        }
      }
    }
  }
});

test('saved crossed bands separate coincident motifs without rewriting the original print',()=>{
  const saved=JSON.parse(JSON.stringify(makeClothingPattern(rng(73),{...patternOptions,layoutId:'faixa-cruzada-1'})));
  saved.emblems[1].y=saved.emblems[4].y=.45;
  const original=JSON.stringify(saved),placed=clothingPrintEmblems(saved);
  assert(placed[1].y+placed[1].h<placed[4].y);
  assert.equal(JSON.stringify(saved),original);
  for(const [i,e] of placed.entries())assert.deepEqual(e,{...saved.emblems[i],y:e.y});
  assert.equal(clothingPrintEmblems({...saved,garmentUV:undefined}),saved.emblems);
  assert.equal(clothingPrintEmblems({...saved,layoutId:'handmade'}),saved.emblems);
  saved.emblems[1].y=.27;
  assert.equal(clothingPrintEmblems(saved),saved.emblems,'a separate custom placement is preserved');
});

test('automatic garment patterns select catalog layouts and respect textile selection',()=>{
  const random=rng(777),selected=new Set();
  for(let i=0;i<100;i++){
    const pattern=makeClothingPattern(random,patternOptions),layout=getClothingPrintLayout(pattern.layoutId);
    assert(layout,'ordinary manufacturing must use the clothing catalog');
    selected.add(layout.id);
    assert.equal(pattern.repeated,layout.repeated);
  }
  assert(selected.size>=20,'ordinary manufacturing must expose varied compositions');
  for(const repeated of [true,false])for(let i=0;i<20;i++){
    const pattern=makeClothingPattern(random,{...patternOptions,repeated});
    assert.equal(getClothingPrintLayout(pattern.layoutId).repeated,repeated);
    if(repeated)assert(pattern.emblems.length>=8);
  }
});

test('selected placements remain deterministic when seeds and inputs are unchanged',()=>{
  const options={...patternOptions,layoutId:'peito-e-costas-maxi'};
  assert.deepEqual(makeClothingPattern(rng(913),options),makeClothingPattern(rng(913),options));
  assert.deepEqual(seededClothingPattern(27,913,options),seededClothingPattern(27,913,options));
  const first=rng(13),second=rng(13);
  for(let i=0;i<12;i++)assert.deepEqual(makeClothingPattern(first),makeClothingPattern(second));
});

function city(seed=7){
  return {...rng(seed),initialSeed:seed,minute:2000,nextGarmentId:0,economy:{goods:{roupas:{price:100}},consumed:{roupas:0},businesses:[],recordGoods(){}},politics:{party:()=>null}};
}
function tailor(id){return {id,type:'tailor',accountId:`business:${id}`,entity:{properties:{name:'Ateliê de estampas'}},garments:[],workers:[],inventory:{roupas:0}};}

test('crafted and manufactured clothes retain selected layouts and their back placement',()=>{
  const town=city(),store=tailor(8),layoutId='peito-e-costas-maxi';
  const pattern=craftClothingPattern(town,store,{...patternOptions,layoutId});
  const shirt={piece:'camiseta',color:'#ffffff'};
  assert.equal(applyPatternToGarment(shirt,pattern),shirt);
  assert.equal(shirt.patternFlag,pattern.flag);
  assert.equal(shirt.patternId,pattern.patternId);
  assert.equal(shirt.patternFlag.layoutId,layoutId);
  assert(shirt.patternFlag.emblems.some(emblem=>emblem.surface==='back'));
  const line=createClothingLine(town,store,{...patternOptions,layoutId,piece:'camisa estampada',editionSize:2});
  manufactureClothes(town,store,2);
  assert.equal(line.produced,2);
  for(const garment of store.garments){
    assert.equal(garment.lineId,line.lineId);
    assert.equal(garment.patternFlag,line.pattern.flag);
    assert.equal(garment.patternFlag.layoutId,layoutId);
    assert.equal(garment.patternFlag.garmentUV,'panels-v1');
  }
  const saved=JSON.parse(JSON.stringify(store.garments[0]));
  assert.deepEqual(saved.patternFlag,store.garments[0].patternFlag,'saving must preserve surfaces, motifs, and placement');
});

function canvasStub(){
  return {width:0,height:0,getContext:()=>({save(){},restore(){},beginPath(){},rect(){},clip(){},clearRect(){},fillRect(){},strokeRect(){},drawImage(){},arc(){},fill(){},moveTo(){},lineTo(){},closePath(){},translate(){},rotate(){},scale(){},setTransform(){}})};
}
function rendererStub(){
  return new CityCitizenModels({
    MeshLambertMaterial:class{constructor(options){Object.assign(this,options);}},
    CanvasTexture:class{constructor(canvas){this.image=canvas;this.repeat={set(){}};}},
    RepeatWrapping:1000,ClampToEdgeWrapping:1001,NearestFilter:1003,SRGBColorSpace:'srgb',
    InstancedBufferAttribute:null,Matrix4:class{},Vector3:class{},Quaternion:class{setFromAxisAngle(){return this;}},Color:class{},DoubleSide:2
  },{},{fetchAsset:null});
}

test('changing layout or palette under one pattern ID creates the current material',()=>{
  const previousDocument=globalThis.document;
  globalThis.document={createElement:canvasStub};
  try{
    const models=rendererStub();
    const small=makeClothingPattern(rng(9),{...patternOptions,layoutId:'peito-esquerdo'});
    const large=makeClothingPattern(rng(9),{...patternOptions,layoutId:'frente-maxi'});
    const recolored=makeClothingPattern(rng(9),{...patternOptions,colors:['#31213d','#fff7d7','#cd784b','#fff7d7'],layoutId:'frente-maxi'});
    const first=models.clothingPatternMaterial(small,false,'same-pattern-id');
    const second=models.clothingPatternMaterial(large,false,'same-pattern-id');
    const third=models.clothingPatternMaterial(recolored,false,'same-pattern-id');
    assert.notEqual(first,second,'a replaced layout must not use its previous texture');
    assert.notEqual(second,third,'a replaced palette must not use its previous texture');
    assert.equal(models.clothingPatternMaterial(large,false,'same-pattern-id'),second);
    assert.equal(second.map.image.width,384);
    assert.equal(second.map.image.height,128);
  }finally{globalThis.document=previousDocument;}
});
