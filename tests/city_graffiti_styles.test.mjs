import test from 'node:test';
import assert from 'node:assert/strict';
import {CityJustice} from '../js/city_justice.js';
import {CityStateGraph} from '../js/city_state.js';
import {drawStyledStreetGraffiti} from '../js/city_renderer_3d.js';
import {graffitiCanvasSize} from '../js/city_graffiti_size.js';
import {resolveGraffitiPaint} from '../js/city_graffiti_paint.js';

function fixture(seed){
 const citizen={id:1,task:'leisure',entity:{x:4.5,y:3.5,properties:{name:'Artista'}},
  traits:{honesty:.1,riskTolerance:.8},skills:{artistic:20},path:[]};
 const building={id:9,width:8,depth:2,door:{x:10.5,y:6.5},entity:{x:4,y:4,properties:{name:'Prédio'}}};
 let nextId=1,roll=0,rng=seed>>>0;
 const city={minute:1440,hour:22,buildings:[building],world:{width:24,height:24,getTile:()=>8},
  createEntity:data=>({...data,id:nextId++}),citizens:[citizen],
  society:{isAdult:()=>true,citizen:id=>id===citizen.id?citizen:null},building:id=>id===building.id?building:null,
  walkable:()=>true,findPath:()=>[],urgentNeed:()=>false,
  random:()=>{if(roll++===0)return .05;rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;},
  log:()=>({id:1}),currency:{price:n=>n},gigs:{jobs:[]},accountName:()=>null};
 const justice=new CityJustice(city);city.justice=justice;justice.crimeRecord=()=>({id:7});
 return{city,justice,citizen};
}

function context(width,height){
 const calls={paths:0,fonts:0};
 const ctx={canvas:{width,height},globalAlpha:1,save(){},restore(){},beginPath(){calls.paths++;},
  moveTo(){},lineTo(){},quadraticCurveTo(){},bezierCurveTo(){},closePath(){},stroke(){},fill(){},arc(){},
  fillRect(){},clearRect(){},translate(){},rotate(){},scale(){},drawImage(){},
  fillText(){calls.fonts++;},measureText(text){return{width:String(text).length*10};},
  getImageData(){return{data:new Uint8ClampedArray(width*height*4)};},putImageData(){}};
 return{ctx,calls};
}

test('citizens autonomously select new vector styles, finish multi-tile works and retain their paint and style after serialization',()=>{
 const wanted=new Set(['stencil','block','3d','calligraffiti','throwup']),found=new Set();
 // Exercise the real selector with seeded city randomness. No mission or
 // artwork receives an injected graffitiStyle, and no exact RNG call count
 // is part of the assertion.
 for(let seed=1;seed<=128&&found.size<wanted.size;seed++){
  const {city,justice,citizen}=fixture(seed);
  assert.equal(justice.considerAutonomousGraffiti(citizen),true);
  const {graffitiStyle:style,surface}=citizen.graffitiMission;
  if(!wanted.has(style)||found.has(style))continue;
  assert(surface.tileWidth>1,'the selected support must span adjacent wall tiles');
  Object.assign(citizen.entity,surface.approach);citizen.path=[];
  justice.updateGraffitiMission(citizen);
  assert(citizen.graffitiMission.completeAt>city.minute);
  city.minute=citizen.graffitiMission.completeAt;
  assert.equal(justice.updateGraffitiMission(citizen),true);
  const piece=justice.art[0];
  assert.equal(piece.graffitiStyle,style);assert.equal(piece.layers.at(-1).graffitiStyle,style);
  assert.equal(piece.support.tileWidth,surface.tileWidth);
  const sender=new CityStateGraph(),receiver=new CityStateGraph();
  const restored=receiver.apply(sender.encode({city})).city.justice.art[0],face=restored.layers.at(-1);
  assert.equal(restored.graffitiStyle,style);assert.equal(face.graffitiStyle,style);
  const {width,height}=graffitiCanvasSize(restored.support,{preserveAspect:true}),{ctx,calls}=context(width,height);
  const plan=drawStyledStreetGraffiti(ctx,restored,face,0x222128);
  assert.equal(plan?.style,style);assert.equal(plan.writerSeed,citizen.id);
  const before=drawStyledStreetGraffiti(context(width,height).ctx,piece,piece.layers.at(-1),0x222128);
  assert.deepEqual(resolveGraffitiPaint(plan,{inkColor:0x222128}),resolveGraffitiPaint(before,{inkColor:0x222128}),'serialization retains the author palette and execution finish');
  assert(calls.paths>0);assert.equal(calls.fonts,0,'the selected style must reach the vector renderer');
  found.add(style);
 }
 assert.deepEqual([...found].sort(),[...wanted].sort(),'every new vector repertoire must be reachable through autonomous painting');
});
