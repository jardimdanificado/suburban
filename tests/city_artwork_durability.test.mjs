import test from 'node:test';
import assert from 'node:assert/strict';
import {artworkConditionLabel,artworkSurfaceWear,artworkTrafficFace} from '../js/city_artwork_durability.js';

test('artwork conservation distinguishes damage, destruction and surface wear',()=>{
  assert.equal(artworkConditionLabel({damaged:0,layers:[],entity:{destroyed:false}}),'Inteira');
  assert.equal(artworkConditionLabel({damaged:12,rainWear:.7}),'Danificada · 12');
  assert.equal(artworkConditionLabel({entity:{destroyed:true},damaged:12,rainWear:.7}),'Destruída');
  assert.equal(artworkConditionLabel({damaged:0,rainWear:.7}),'Desgastada · 70%');
  assert.equal(artworkConditionLabel({cleaningProgress:.25}),'Desgastada · 25%');
  assert.equal(artworkConditionLabel({wearProgress:.4}),'Desgastada · 40%');
  assert.equal(artworkConditionLabel({groundSmudges:[{u:.5,v:.5}]}),'Borrada por pisadas');
  assert.equal(artworkConditionLabel({},.5),'Desgastada · 50%');
});

test('a fresh visible layer masks rain and cleaning wear beneath it',()=>{
  const piece={rainWear:.95,cleaningProgress:.9,layers:[{rainWear:.8},{id:2}]};
  assert.equal(artworkSurfaceWear(piece),0);
  assert.equal(artworkConditionLabel(piece),'Inteira');
  piece.layers.at(-1).rainWear=.3;
  assert.equal(artworkSurfaceWear(piece),.3);
  assert.equal(artworkConditionLabel(piece),'Desgastada · 30%');
  assert.equal(artworkSurfaceWear(piece,piece.layers[0]),.8);
  assert.equal(artworkSurfaceWear(piece,undefined,.6),.6);
});

test('surface wear stays bounded and does not apply foot smudges twice',()=>{
  assert.equal(artworkSurfaceWear({rainWear:2,cleaningProgress:-1}),1);
  assert.equal(artworkSurfaceWear({rainWear:NaN,cleaningProgress:Infinity}),0);
  assert.equal(artworkSurfaceWear({wearProgress:.8,groundSmudges:[{strength:1}]}),0);
  assert.equal(artworkConditionLabel({rainWear:.0001}),'Desgastada · 1%');
  assert.equal(artworkConditionLabel({groundSmudges:[{strength:0}]}),'Inteira');
});

test('legacy foot wear on commercial base art is ignored while traffic follows a visible graffiti layer',()=>{
  const legacy={commercial:true,wearProgress:1,groundSmudges:[{strength:1}],layers:[],companyLogo:{background:'#fff'}};
  assert.equal(artworkTrafficFace(legacy),null);
  assert.equal(artworkConditionLabel(legacy),'Inteira');

  const tag={kind:'graffiti',message:'Pixo',color:0x123456},piece={...legacy,layers:[tag]};
  assert.equal(artworkTrafficFace(piece),tag);
  assert.equal(artworkConditionLabel(piece),'Inteira','the base ad wear must not affect its covering layer');
  tag.wearProgress=.35;tag.groundSmudges=[{strength:1}];
  assert.equal(artworkConditionLabel(piece),'Desgastada · 35%');
  piece.layers.pop();
  assert.equal(artworkTrafficFace(piece),null);
  assert.equal(artworkConditionLabel(piece),'Inteira','removing pixo reveals a sound commercial base');

  piece.layers.push({kind:'graffiti',companyLogo:piece.companyLogo});
  assert.equal(artworkTrafficFace(piece),null,'a visible printed face remains traffic safe');
});
