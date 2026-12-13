import test from 'node:test';
import assert from 'node:assert/strict';
import {CityJustice} from '../js/city_justice.js';
import {CityStateGraph} from '../js/city_state.js';
import {drawStyledStreetGraffiti,graffitiInkColor} from '../js/city_renderer_3d.js';
import {graffitiCanvasSize} from '../js/city_graffiti_size.js';
import {resolveGraffitiPaint} from '../js/city_graffiti_paint.js';
import {pickGraffitiColor,PIXO_BLACK_COLOR} from '../js/city_colors.js';
import {PIXO_GRAFFITI_STYLES,LARGE_GRAFFITI_STYLES,MEDIUM_GRAFFITI_STYLES,COLORFUL_GRAFFITI_STYLES,allowedGraffitiStylesForSupport} from '../js/city_graffiti_styles.js';
import {upperGraffitiSurfaceCandidates} from '../js/city_graffiti_access.js';
import {nearbyGraffitiSurfaces} from '../js/city_graffiti_surfaces.js';
import {layoutGraffitiLettering} from '../js/city_graffiti_lettering.js';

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
 const wanted=new Set(['stencil','block','3d','calligraffiti','throwup','blackletter']),found=new Set();
 // Exercise the real selector with seeded city randomness. No mission or
 // artwork receives an injected graffitiStyle, and no exact RNG call count
 // is part of the assertion.
 for(let seed=1;seed<=512&&found.size<wanted.size;seed++){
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

test('pixo styles default to ~90% black ink while graffiti styles pick vivid colors',()=>{
 const citizen={id:17};
 for(const style of PIXO_GRAFFITI_STYLES){
  let blacks=0,other=0;
  for(let i=0;i<200;i++){
   let step=0;
   const rolls=[i/200,(i*7%100)/100,.4,.6];
   const color=pickGraffitiColor(citizen,()=>rolls[step++%rolls.length],{style});
   if(color===PIXO_BLACK_COLOR)blacks++;else other++;
  }
  assert.equal(blacks,180,`${style}: 90% of rolls should produce black`);
  assert.equal(other,20,`${style}: 10% of rolls should produce another color`);
 }
 for(const style of COLORFUL_GRAFFITI_STYLES){
  for(let i=0;i<30;i++){
   let rng=(i+1)*2654435761>>>0;
   const color=pickGraffitiColor(citizen,()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;},{style});
   assert.notEqual(color,PIXO_BLACK_COLOR,`${style}: colorful graffiti must not pick pixo black`);
   const r=(color>>16)&255,g=(color>>8)&255,b=color&255,max=Math.max(r,g,b),min=Math.min(r,g,b);
   assert(max-min>=45,`${style}: colorful graffiti ink must stay saturated (got #${color.toString(16).padStart(6,'0')})`);
  }
 }
 // Black pixo remains black on medium/light walls and flips to white on dark asphalt.
 const building={architecture:'hacienda'};
 const piece={color:PIXO_BLACK_COLOR,support:{kind:'street-graffiti',surface:'wall',buildingId:1}};
 assert.equal(graffitiInkColor({building:()=>building},piece),PIXO_BLACK_COLOR);
 assert.equal(graffitiInkColor({building:()=>building},{...piece,support:{kind:'street-graffiti',surface:'ground'}}),0xffffff);
});

test('complex and wide graffiti styles are restricted to larger surfaces and never squeezed onto 1x1 spots',()=>{
 const small1x1Wall={kind:'street-graffiti',surface:'wall',width:.86,height:1.64,tileWidth:1,tileHeight:1};
 const narrowPillar={kind:'street-graffiti',surface:'wall',width:.86,height:3.44,tileWidth:1,tileHeight:2};
 const lowStrip={kind:'street-graffiti',surface:'wall',width:3.44,height:.42,tileWidth:4,tileHeight:1};
 const smallGround={kind:'street-graffiti',surface:'ground',width:.86,height:.86,tileWidth:1,tileHeight:1};
 const medium2x1={kind:'street-graffiti',surface:'wall',width:1.72,height:1.64,tileWidth:2,tileHeight:1};
 const large3x1={kind:'street-graffiti',surface:'wall',width:2.58,height:1.64,tileWidth:3,tileHeight:1};
 const large2x2={kind:'street-graffiti',surface:'wall',width:1.72,height:3.44,tileWidth:2,tileHeight:2};

 for(const tight of [small1x1Wall,narrowPillar,lowStrip,smallGround]){
  const allowed=allowedGraffitiStylesForSupport(tight);
  for(const style of [...MEDIUM_GRAFFITI_STYLES,...LARGE_GRAFFITI_STYLES]){
   assert(!allowed.includes(style),`${style} must not be placed on ${tight.width}x${tight.height}`);
  }
 }
 assert(allowedGraffitiStylesForSupport(medium2x1).includes('stencil'));
 assert(allowedGraffitiStylesForSupport(medium2x1).includes('calligraffiti'));
 assert(allowedGraffitiStylesForSupport(medium2x1).includes('blackletter'));
 for(const largeStyle of LARGE_GRAFFITI_STYLES){
  assert(!allowedGraffitiStylesForSupport(medium2x1).includes(largeStyle),`${largeStyle} must wait for >=3 wide or >=2x2 walls`);
  assert(allowedGraffitiStylesForSupport(large3x1).includes(largeStyle));
  assert(allowedGraffitiStylesForSupport(large2x2).includes(largeStyle));
 }

 // Autonomous graffiti on a narrow 1x1 building facade never receives complex styles.
 for(let seed=1;seed<=40;seed++){
  const {city,justice,citizen}=fixture(seed);
  city.buildings[0].width=1;city.buildings[0].depth=1;
  citizen.entity={x:4.5,y:3.5,properties:{name:'Artista'}};
  assert.equal(justice.considerAutonomousGraffiti(citizen),true);
  if(citizen.graffitiMission.surface.width<1.5){
   assert(PIXO_GRAFFITI_STYLES.includes(citizen.graffitiMission.graffitiStyle));
  }
 }
});

test('large upper and wide ground walls are prioritized ahead of 1x1 tiles and lettering fills vertical space',()=>{
 const building={id:9,width:6,depth:4,floors:3,door:{x:4.5,y:8.5},entity:{x:4,y:4,properties:{name:'Torre'}},units:[],terrain:{base:1.16}};
 for(let z=0;z<3;z++)for(let y=0;y<4;y++)for(let x=0;x<6;x++)building.units.push({id:z*24+y*6+x+1,buildingId:9,x,y,z,hasWindow:false});
 const citizen={id:1,entity:{x:4.5,y:8.5}};
 const city={buildings:[building],citizens:[citizen],world:{width:24,height:24,getTile:()=>8},building:id=>id===9?building:null,walkable:()=>true,justice:{art:[]}};

 const firstUpper=upperGraffitiSurfaceCandidates(city,citizen,8,{preferLarge:true}).next().value;
 assert((firstUpper.tileWidth||1)*(firstUpper.tileHeight||1)>=6,`expected large merged upper wall first, got ${firstUpper.tileWidth}x${firstUpper.tileHeight}`);

 // Even when citizen stands near one end of a 6-tile wall (radius 4), the full 6x1 wall wins over 1x1.
 const cornerWalls=nearbyGraffitiSurfaces(city,{entity:{x:4.5,y:3.5}},4).filter(s=>s.surface==='wall');
 assert.equal(cornerWalls[0].tileWidth,6);

 // Square/2-story walls wrap phrases so they do not leave 85% of the height unused.
 const phrase=layoutGraffitiLettering('FORA PREFEITO',{style:'bomb',width:512,height:488,writerSeed:42});
 assert.equal(phrase.lines.length,2);
 assert(phrase.bounds.height>488*.35,`expected >=35% vertical fill, got ${phrase.bounds.height}`);

 // Slogans with party suffixes and multi-word prose keep meaningful words instead of collapsing to bare party codes.
 const sloganArt={id:50,kind:'graffiti',creatorId:42,graffitiStyle:'bomb',message:'VAMOS CONSTRUIR O FUTURO · PCA · 54',layers:[],support:{kind:'street-graffiti',surface:'wall',width:3.44,height:1.64,tileWidth:4,tileHeight:1}};
 const sloganPlan=drawStyledStreetGraffiti(context(537,256).ctx,sloganArt,sloganArt,0x40acd6);
 const rendered=sloganPlan.glyphs.map(g=>g.char).join('').toUpperCase();
 assert(rendered.includes('FUTURO'),`expected slogan preserved, got "${rendered}"`);
});
