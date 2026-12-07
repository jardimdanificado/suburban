import test from 'node:test';
import assert from 'node:assert/strict';
import {COLOR_PALETTE} from '../js/city_colors.js';
import {
  GARMENT_TYPES,HEADWEAR_TYPES,createClothingLine,manufactureClothes,
  clothingOffer,buyClothes,selectClothes,wearGarment,wornGarment,wornHeadwear,
  craftClothingPattern
} from '../js/city_clothing.js';

const additions=['chapéu de pescador','boina','gorro','viseira','turbante','capacete de obra','quepe','chapéu de festa','chapéu de cozinheiro','boné para trás'];
function fixture(id=1){
  let seed=12345;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const city={minute:2000,initialSeed:7,random,nextGarmentId:0,politics:{party:()=>null},currency:{price:value=>value},economy:{goods:{roupas:{price:100}}}};
  const store={id,type:'tailor',accountId:`store:${id}`,entity:{properties:{name:`Confecção ${id}`}},workers:[],garments:[],inventory:{roupas:0}};
  const citizen={id:17,accountId:'citizen:17',balance:100000,entity:{properties:{name:'Cliente'}},political:{},initialOutfitCompleted:true,visualWardrobePatternVersion:4,colorPreferences:Object.fromEntries(COLOR_PALETTE.map(({hex})=>[hex,1])),dislikedColors:[],wardrobe:[{garmentId:'shirt',piece:'camiseta',style:'simples',color:'#e9e5da',condition:15,quality:10,dirt:25}],wearingIndex:0};
  return {city,store,citizen};
}

test('each added headwear can be manufactured, offered, bought and equipped in its own slot',()=>{
  for(const piece of additions){
    const {city,store,citizen}=fixture();
    assert(GARMENT_TYPES.includes(piece),piece);
    assert(HEADWEAR_TYPES.has(piece),piece);
    const line=createClothingLine(city,store,{piece,color:'#e9e5da',editionSize:1});
    manufactureClothes(city,store,1);store.inventory.roupas=1;
    const garment=store.garments[0],shirt=citizen.wardrobe[0];
    assert.equal(garment.piece,piece);
    assert.equal(garment.lineId,line.lineId);
    const offer=clothingOffer(city,citizen,store);
    assert(offer,`${piece} must be offered for sale`);
    assert.equal(offer.garmentIndex,0);
    assert(buyClothes(city,citizen,store,offer.garmentIndex));
    assert.equal(store.garments.length,0);
    assert.equal(wornGarment(citizen),shirt,`${piece} must not replace the shirt`);
    assert.equal(wornHeadwear(citizen).garmentId,garment.garmentId);
    assert.equal(wornHeadwear(citizen).ownerHistory.at(-1).ownerId,citizen.accountId);
    assert(wearGarment(citizen,1));selectClothes(citizen);
    assert.equal(citizen.playerOutfit.headwearIndex,garment.garmentId);
    assert.equal(citizen.headwearIndex,1);
    assert.equal(citizen.wearingIndex,0);
  }
});

test('automatic fixed clothing runs reach every headwear type without suppressing patterned clothing',()=>{
  for(const id of [1,7,42]){
    const {city,store}=fixture(id),seen=new Set();
    for(let serial=1;serial<=HEADWEAR_TYPES.size*4;serial++){
      const line=createClothingLine(city,store,{editionSize:1});
      if(serial===1)assert(['camisa estampada','vestido estampado'].includes(line.piece));
      if(serial%4===0){assert(HEADWEAR_TYPES.has(line.piece));seen.add(line.piece);}
      else if(serial%2===1)assert(['camisa estampada','vestido estampado'].includes(line.piece));
      manufactureClothes(city,store,1);
      assert.equal(store.garments.at(-1).piece,line.piece);
      assert.equal(line.produced,1);
    }
    assert.deepEqual(seen,new Set(HEADWEAR_TYPES),`producer ${id} must reach the entire headwear catalog`);
    assert.equal(store.garments.length,HEADWEAR_TYPES.size*4);
  }
});

test('applying a textile pattern to store stock preserves all added headwear',()=>{
  const {city,store}=fixture();
  store.garments=additions.map((piece,index)=>({garmentId:`hat-${index}`,piece,color:'#e9e5da',condition:100,quality:60,dirt:0}));
  const before=store.garments.map(garment=>({...garment}));
  craftClothingPattern(city,store,{applyToStock:true});
  assert.deepEqual(store.garments,before);
});
