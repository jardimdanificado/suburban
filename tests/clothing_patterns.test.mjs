import test from 'node:test';
import assert from 'node:assert/strict';
import {CITY_SYMBOLS,favoriteSymbols,symbolAffinity} from '../js/city_symbols.js';
import {COLOR_PALETTE,favoriteColors} from '../js/city_colors.js';
import {makeClothingPattern,drawPartyFlag} from '../js/city_party_flags.js';
import {
  applyPatternToGarment,
  clothingOffer,
  craftClothingPattern,
  createClothingLine,
  garmentScore,
  initializeClothes,
  manufactureClothes,
  selectClothes,
  wearGarment,
  GARMENT_TYPES,
  LOWER_BODY_TYPES
} from '../js/city_clothing.js';
import {CityCitizenModels} from '../js/city_citizen_models.js';
import {CITIZEN_GARMENT_FACES} from '../js/city_garment_faces.js';

function makeRng(seed=12345){
  let s=seed>>>0;
  return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
}

function makeCity(seed=42){
  const random=makeRng(seed);
  return {
    initialSeed:seed,
    minute:2000,
    hour:8,
    random,
    nextGarmentId:0,
    economy:{
      goods:{roupas:{price:100}},
      consumed:{roupas:0},
      businesses:[],
      recordGoods(){}
    },
    currency:{price:v=>v},
    politics:{party:()=>null}
  };
}

function makeCitizen(id,seed=42){
  return {
    id,
    accountId:`citizen:${id}`,
    balance:500000,
    entity:{id,x:10,y:10,properties:{name:`Cidadão ${id}`,render:{size:1,color:0xe8e8e8}}},
    political:{},
    wardrobe:null
  };
}

function makeStore(id,type='clothing_store'){
  return {
    id,
    type,
    active:true,
    accountId:`business:${id}`,
    entity:{id:100+id,x:10,y:10,destroyed:false,properties:{name:`Loja ${id}`}},
    inventory:{roupas:0},
    garments:[],
    workers:[]
  };
}

test('makeClothingPattern uses symbols and colors with no words',()=>{
  const rng=makeRng(777);
  for(let i=0;i<20;i++){
    const pattern=makeClothingPattern({random:rng});
    assert.equal(pattern.textLayout,'sem-texto');
    assert.deepEqual(pattern.texts,[]);
    assert(pattern.emblems.length>=1&&pattern.emblems.length<=16,'pattern should have 1-16 symbols');
    assert(pattern.colors.length>=2,'pattern should have background and foreground/accent colors');
    for(const emblem of pattern.emblems)assert(CITY_SYMBOLS.includes(emblem.skin));
  }
});

test('citizens start with varied municipal kit and tailors produce fixed print runs per clothing line',()=>{
  const city=makeCity(321);
  city.municipalIdentity={flag:{background:'#8a3b2c',foreground:'#f5e9bf',colors:['#8a3b2c','#2b5c4f','#1f2428']}};
  const allowedColors=new Set(['#8a3b2c','#2b5c4f','#1f2428','#f5e9bf']);
  const women=Array.from({length:30},(_,i)=>Object.assign(makeCitizen(i+1),{socialProfile:{gender:'woman'}}));
  const men=Array.from({length:30},(_,i)=>Object.assign(makeCitizen(i+101),{socialProfile:{gender:'man'}}));
  for(const c of [...women,...men]){
    initializeClothes(city,c);
    assert(c.wardrobe.length>=2&&c.wardrobe.length<=4);
    assert(c.wardrobe.every(g=>g.municipalKit&&g.brandName==='Prefeitura · Kit municipal'&&allowedColors.has(g.color)));
    assert.equal(c.wardrobe[0].color,'#8a3b2c');
    assert(c.wearingIndex>=0);
    assert(c.footwearIndex>=0);
  }
  const womanPieces=new Set(women.flatMap(c=>c.wardrobe.map(g=>g.piece)));
  const manPieces=new Set(men.flatMap(c=>c.wardrobe.map(g=>g.piece)));
  assert(womanPieces.has('saia')||womanPieces.has('saia longa'),'women municipal kit should include skirts');
  assert(womanPieces.has('vestido'),'women municipal kit should include dresses');
  assert(manPieces.has('bermuda')||manPieces.has('shorts'),'men municipal kit should include shorts/bermuda');
  assert(!manPieces.has('saia')&&!manPieces.has('saia longa')&&!manPieces.has('vestido'),'men municipal kit should not assign skirts or dresses');
  assert(new Set([...womanPieces,...manPieces]).size>=8,'municipal kit should provide varied garment types');

  const tailor=makeStore(10,'tailor');
  const firstLine=createClothingLine(city,tailor,{piece:'camisa estampada',editionSize:3});
  manufactureClothes(city,tailor,5);
  assert.equal(firstLine.produced,3,'first line should stop at its fixed edition size');
  assert.equal(tailor.clothingLines.length,2,'a second clothing line should start after the fixed run completes');
  assert.equal(tailor.garments[0].lineId,firstLine.lineId);
  assert.equal(tailor.garments[0].editionNumber,1);
  assert.equal(tailor.garments[2].editionNumber,3);
  assert.equal(tailor.garments[3].lineId,tailor.clothingLines[1].lineId);
  assert.equal(tailor.garments[3].editionNumber,1);
});

test('clothing stores and tailors craft new patterns and apply them to garments',()=>{
  const city=makeCity(99);
  const tailor=makeStore(1,'tailor');
  manufactureClothes(city,tailor,40);
  const patterned=tailor.garments.filter(g=>['camisa estampada','vestido estampado'].includes(g.piece));
  assert(patterned.length>=1,'tailor should produce patterned garments');
  for(const g of patterned){
    assert(g.patternFlag,'patterned garment should have patternFlag');
    assert.equal(g.patternFlag.texts.length,0);
    assert(g.patternSymbols.length>=1);
    assert(g.patternColors.length>=2);
  }

  const store=makeStore(2,'clothing_store');
  store.garments.push({garmentId:'g-plain',piece:'camisa',style:'simples',color:'#bd4545',brandId:1,brandName:'Confecção',quality:80,condition:100,dirt:0});
  store.inventory.roupas=1;
  const created=craftClothingPattern(city,store,{applyToStock:true});
  assert(created);
  assert.equal(store.clothingPatterns.length,1);
  assert.equal(store.garments[0].piece,'camisa estampada');
  assert.equal(store.garments[0].patternFlag,created.flag);
  assert.equal(store.garments[0].patternFlag.texts.length,0);
});

test('loose dresses and skirts reach manufactured stock with their anatomical coverage',()=>{
  const city=makeCity(42),tailor=makeStore(10,'tailor');
  const variants=[['vestido solto','vestido'],['saia solta','saia'],['saia longa solta','saia longa']];
  for(const [piece,fitted] of variants){
    assert(GARMENT_TYPES.includes(piece));
    assert.equal(CITIZEN_GARMENT_FACES[piece],CITIZEN_GARMENT_FACES[fitted]);
    const line=createClothingLine(city,tailor,{piece,editionSize:1});
    manufactureClothes(city,tailor,1);
    const garment=tailor.garments.at(-1);
    assert.equal(garment.piece,piece);
    assert.equal(garment.lineId,line.lineId);
    assert.equal(line.produced,1);
  }
  const automatic=makeStore(11,'tailor'),pieces=new Set();city.random=()=>0;
  for(let i=0;i<52;i++)pieces.add(createClothingLine(city,automatic).piece);
  for(const [piece] of variants)assert(pieces.has(piece),`${piece}: ordinary clothing lines must offer the loose cut`);
});

test('loose dresses occupy one body slot and loose skirts share the lower garment slot',()=>{
  const garment=(piece,id)=>({piece,garmentId:id,color:'#657b70',style:'simples',quality:70,condition:100,dirt:0,municipalKit:true});
  const c=makeCitizen(42);
  c.wardrobe=[garment('vestido solto','dress'),garment('calça','trousers')];
  selectClothes(c);
  assert.equal(c.wearingIndex,0);
  assert.equal(c.lowerWearIndex,-1);
  assert(wearGarment(c,1));
  assert.equal(c.lowerWearIndex,-1,'a manual lower garment cannot overlap a one-piece dress');
  for(const piece of ['saia solta','saia longa solta']){
    assert(LOWER_BODY_TYPES.has(piece));
    const wearer=makeCitizen(43);
    wearer.wardrobe=[garment('camisa','shirt'),garment(piece,'skirt')];
    selectClothes(wearer);
    assert.equal(wearer.wearingIndex,0);
    assert.equal(wearer.lowerWearIndex,1);
    assert(wearGarment(wearer,1));
    assert.equal(wearer.playerOutfit.lowerWearIndex,'skirt');
  }
});

test('applying a clothing pattern preserves the loose dress cut',()=>{
  const city=makeCity(99),store=makeStore(2);
  store.garments=[{garmentId:'loose-dress',piece:'vestido solto',color:'#bd4545',quality:80,condition:100,dirt:0}];
  const pattern=craftClothingPattern(city,store,{applyToStock:true});
  assert.equal(store.garments[0].piece,'vestido solto');
  assert.equal(store.garments[0].patternFlag,pattern.flag);
  assert.equal(store.garments[0].style,'estampado');
});

test('citizens choose clothes to buy by favorite symbols and colors',()=>{
  const city=makeCity(123);
  const c=makeCitizen(7);
  initializeClothes(city,c);
  // Make sure citizen wants a better garment
  c.wardrobe=[{garmentId:'old',piece:'trapos',style:'simples',color:'#675f58',quality:10,condition:20,dirt:40}];
  c.wearingIndex=0;

  const favSym=favoriteSymbols(c)[0];
  const dislikedIdx=c.dislikedSymbols[0]??((favSym.index+10)%CITY_SYMBOLS.length);
  const dislikedSym=CITY_SYMBOLS[dislikedIdx];
  const favCol=favoriteColors(c)[0].hex;
  const neutralCol=COLOR_PALETTE.find(col=>col.hex!==favCol&&!c.dislikedColors.includes(col.hex)).hex;

  const likedPattern=makeClothingPattern(city,{preferredSymbol:favSym.skin,colors:[favCol,'#ffffff',favCol,favCol]});
  const dislikedPattern=makeClothingPattern(city,{preferredSymbol:dislikedSym,colors:[neutralCol,'#222222',neutralCol,neutralCol]});

  const store=makeStore(5,'clothing_store');
  const gDisliked={garmentId:'g-disliked',piece:'camisa estampada',style:'estampado',color:neutralCol,brandId:5,brandName:'Loja 5',quality:85,condition:100,dirt:0};
  applyPatternToGarment(gDisliked,{patternId:'p-bad',flag:dislikedPattern,symbols:[dislikedSym],colors:[neutralCol,'#222222'],background:neutralCol});
  const gLiked={garmentId:'g-liked',piece:'camisa estampada',style:'estampado',color:favCol,brandId:5,brandName:'Loja 5',quality:85,condition:100,dirt:0};
  applyPatternToGarment(gLiked,{patternId:'p-good',flag:likedPattern,symbols:[favSym.skin],colors:[favCol,'#ffffff'],background:favCol});

  store.garments=[gDisliked,gLiked];
  store.inventory.roupas=2;

  assert(symbolAffinity(c,favSym.skin)>symbolAffinity(c,dislikedSym));
  assert(garmentScore(c,gLiked)>garmentScore(c,gDisliked));
  const offer=clothingOffer(city,c,store);
  assert(offer);
  assert.equal(offer.garmentIndex,1,'citizen should choose garment with favorite symbol and colors');
});

test('CityCitizenModels resolves patternFlag material and invalidates cache on pattern change',()=>{
  const models=new CityCitizenModels({
    MeshLambertMaterial:class{constructor(opts){Object.assign(this,opts);}},
    InstancedBufferAttribute:null,
    CanvasTexture:null,
    Matrix4:class{},
    Vector3:class{},
    Quaternion:class{setFromAxisAngle(){return this;}},
    Color:class{},
    DoubleSide:2
  },{},{fetchAsset:null});
  const c=makeCitizen(12);
  const p1=makeClothingPattern({random:makeRng(1)});
  const p2=makeClothingPattern({random:makeRng(2)});
  c.wardrobe=[
    {garmentId:'g1',piece:'camisa estampada',style:'estampado',color:p1.background,patternId:'pat-1',patternFlag:p1,condition:100,dirt:0},
    {garmentId:'g2',piece:'camisa estampada',style:'estampado',color:p2.background,patternId:'pat-2',patternFlag:p2,condition:100,dirt:0}
  ];
  c.wearingIndex=0;
  const a1=models.appearanceFor(c,c.entity);
  assert.equal(a1.printed,true);
  assert.equal(a1.patterned,false);
  assert.equal(a1.patternFlagValue,p1);

  c.wearingIndex=1;
  const a2=models.appearanceFor(c,c.entity);
  assert.notEqual(a2,a1);
  assert.equal(a2.patternFlagValue,p2);
});

test('makeClothingPattern produces both repeated textile motifs and emblem prints',()=>{
  const rng=makeRng(888);
  const repeated=makeClothingPattern({random:rng},{repeated:true,tileRepeat:2});
  assert(repeated.emblems.length>=8,'repeated textile layout should place many repeated symbols');
  assert.equal(repeated.tileRepeat,2);
  assert.equal(repeated.texts.length,0);

  const emblem=makeClothingPattern({random:rng},{repeated:false,tileRepeat:1});
  assert(emblem.emblems.length>=1&&emblem.emblems.length<=16);
  assert.equal(emblem.repeated,false);
  assert.equal(emblem.tileRepeat,1);

  const previousDoc=globalThis.document;
  const makeCtx=()=>({
    save(){},restore(){},beginPath(){},rect(){},clip(){},
    fillRect(){},strokeRect(){},drawImage(){},
    arc(){},fill(){},moveTo(){},lineTo(){},closePath(){},translate(){},rotate(){},
    set fillStyle(v){},set strokeStyle(v){},set lineWidth(v){},set imageSmoothingEnabled(v){}
  });
  globalThis.document={createElement:()=>({width:128,height:128,getContext:makeCtx})};
  try{
    let repeatedArgs=null;
    const models=new CityCitizenModels({
      MeshLambertMaterial:class{constructor(opts){Object.assign(this,opts);}},
      CanvasTexture:class{constructor(canvas){this.image=canvas;this.repeat={set(x,y){repeatedArgs=[x,y];}};}},
      RepeatWrapping:1000,
      ClampToEdgeWrapping:1001,
      NearestFilter:1003,
      SRGBColorSpace:'srgb',
      InstancedBufferAttribute:null,
      Matrix4:class{},
      Vector3:class{},
      Quaternion:class{setFromAxisAngle(){return this;}},
      Color:class{},
      DoubleSide:2
    },{},{fetchAsset:null});
    const mat=models.clothingPatternMaterial(repeated,false,'rep-test');
    assert.equal(mat.map.image.width,384);
    assert.equal(mat.map.image.height,128);
    assert.equal(repeatedArgs,null,'panel repeats are baked without wrapping into neighboring surfaces');
    const legacy=models.clothingPatternMaterial({...repeated,garmentUV:undefined},false,'legacy-rep-test');
    assert.equal(legacy.map.wrapS,1000);
    assert.equal(legacy.map.wrapT,1000);
    assert.deepEqual(repeatedArgs,[2,2],'saved textile patterns retain their wrapping');
  }finally{
    globalThis.document=previousDoc;
  }
});

test('drawPartyFlag supports borderless mode for clothing patterns',()=>{
  const rects=[];
  const makeCtx=()=>({
    save(){},restore(){},beginPath(){},rect(){},clip(){},
    fillRect(){},strokeRect(...args){rects.push(args);},drawImage(){},
    arc(){},fill(){},moveTo(){},lineTo(){},closePath(){},translate(){},rotate(){},
    set fillStyle(v){},set strokeStyle(v){},set lineWidth(v){},set imageSmoothingEnabled(v){}
  });
  const previousDoc=globalThis.document;
  globalThis.document={createElement:()=>({width:8,height:8,getContext:makeCtx})};
  try{
    const pattern=makeClothingPattern({random:makeRng(55)},{backgroundStyle:'solid'});
    drawPartyFlag(makeCtx(),pattern,0,0,128,128,null,{border:false});
    assert.equal(rects.length,0,'borderless clothing pattern should not draw outer flag border');
  }finally{
    globalThis.document=previousDoc;
  }
});
