import test from 'node:test';
import assert from 'node:assert/strict';
import {nearbyGraffitiSurfaces,graffitiSurfaceVertices} from '../js/city_graffiti_surfaces.js';
import {syncUrbanArt,drawWallPainting,graffitiInkColor,drawArtworkPreview} from '../js/city_renderer_3d.js';
import {advertisementIdentity} from '../js/city_advertisement_identity.js';
import {advertisementSurfaces} from '../js/city_advertising_surfaces.js';
import {wallPosterSupport} from '../js/city_wall_posters.js';
import {syncCampaignDecorations} from '../js/city_campaign_renderer.js';
import {surfaceElevation} from '../js/city_terrain.js';
import {updateCityWeather,weatherAtMinute} from '../js/city_weather.js';

class Group{constructor(){this.children=[];this.userData={};this.position={set:(...v)=>this.xyz=v};this.rotation={y:0};this.visible=true;}add(o){this.children.push(o);}traverse(f){f(this);for(const o of this.children)o.traverse?.(f);}}
class Mesh{constructor(geometry,material){this.geometry=geometry;this.material=material;this.position={set:(...v)=>this.xyz=v};this.userData={};this.isMesh=true;}traverse(f){f(this);}}
class Geometry{constructor(...args){this.args=args;}dispose(){}}
class BufferGeometry extends Geometry{constructor(){super();this.attributes={};}setAttribute(name,value){this.attributes[name]=value;}setIndex(value){this.index=value;}computeVertexNormals(){}}
class Attribute{constructor(values,size){this.array=values;this.itemSize=size;}}
class Material{constructor(options={}){this.options=options;this.color={setScalar(){}};}dispose(){}}
class Texture{constructor(canvas){this.canvas=canvas;}}
const THREE={Group,Mesh,BufferGeometry,Float32BufferAttribute:Attribute,BoxGeometry:Geometry,PlaneGeometry:Geometry,CylinderGeometry:Geometry,SphereGeometry:Geometry,MeshLambertMaterial:Material,CanvasTexture:Texture,DoubleSide:2,SRGBColorSpace:'srgb',NearestFilter:1003,LinearFilter:1006,LinearMipmapLinearFilter:1008};
function fakeCanvas(){const canvas={width:0,height:0},ctx={canvas,font:'12px sans-serif',textAlign:'center',textBaseline:'middle',direction:'ltr',fillStyle:'#fff',fillRect(){},strokeRect(){},fillText(){},getTransform(){return{transformPoint:p=>p};},measureText(text){return {width:String(text).length*10};},getImageData(x,y,width,height){return{data:new Uint8ClampedArray(width*height*4)};},putImageData(){},drawImage(){},rect(){},clip(){},ellipse(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},quadraticCurveTo(){},bezierCurveTo(){},arc(){},closePath(){},stroke(){},fill(){},save(){},restore(){},translate(){},rotate(){}};canvas.getContext=()=>ctx;return canvas;}
function artwork(id,support){return {id,kind:'banner',message:`Obra ${id}`,color:0x445566,entity:{x:8+id,y:10,destroyed:false},x:8+id,y:10,buildingId:support.buildingId,rotation:0,layers:[{id:1,message:`Obra ${id}`,color:0x445566}],support};}

test('rain defers offscreen graffiti canvases and visible rebuilds converge while paused',()=>{
 const originalDocument=globalThis.document;let canvases=0;
 globalThis.document={createElement:()=>{canvases++;return fakeCanvas();}};
 try{
  const world={width:128,height:128,revision:0,getTile:()=>8};
  const city={world,minute:0,initialSeed:1337,buildings:[],building:()=>null,walkable:()=>true,justice:{art:[],artRevision:0}};
  for(let i=0;i<12;i++){
   const x=30+i,y=30;
   city.justice.art.push({id:i+1,kind:'graffiti',message:'A RUA VIVE',color:0x222128,entity:{x,y,destroyed:false},layers:[],flagArtworkCleanupVersion:1,support:{kind:'street-graffiti',surface:'ground',position:{x,y,z:surfaceElevation(world,x,y)},tileX:x,tileY:y,tileWidth:1,tileHeight:1,width:.86,height:.86}});
  }
  const renderer={scene:{add(){},remove(){}},renderedMinTx:28,renderedMaxTx:50,renderedMinTy:28,renderedMaxTy:32};
  const settle=()=>{for(let i=0;i<20;i++){syncUrbanArt(renderer,THREE,city,world);if(!renderer._urbanArtPending.size)return;}assert.fail('rebuild queue did not converge');};
  settle();assert.equal(renderer.urbanArtMeshes.size,12);
  const oldMeshes=new Map(renderer.urbanArtMeshes);
  renderer.renderedMinTx=0;renderer.renderedMaxTx=10;renderer.renderedMinTy=0;renderer.renderedMaxTy=10;
  syncUrbanArt(renderer,THREE,city,world);
  while(weatherAtMinute(city.initialSeed,city.minute).rain<.1)city.minute+=5;
  updateCityWeather(city);assert(city.justice.art.every(piece=>piece.rainWear>0));
  canvases=0;syncUrbanArt(renderer,THREE,city,world);
  assert.equal(canvases,0,'offscreen rainfall must not allocate canvases');
  for(const [id,group]of renderer.urbanArtMeshes){assert.equal(group,oldMeshes.get(id));assert.equal(group.visible,false);}
  assert.equal(renderer._urbanArtPending.size,0,'offscreen work must not force polling every frame');
  renderer.renderedMinTx=28;renderer.renderedMaxTx=50;renderer.renderedMinTy=28;renderer.renderedMaxTy=32;
  syncUrbanArt(renderer,THREE,city,world);
  const rebuilt=[...renderer.urbanArtMeshes].filter(([id,group])=>group!==oldMeshes.get(id)).length;
  assert(rebuilt>0&&rebuilt<=4,'one frame must have a bounded rebuild count');
  assert(renderer._urbanArtPending.size>0);
  settle();
  for(const [id,group]of renderer.urbanArtMeshes){assert.notEqual(group,oldMeshes.get(id));assert.equal(group.visible,true);}
  const settledCanvases=canvases;syncUrbanArt(renderer,THREE,city,world);assert.equal(canvases,settledCanvases,'a settled paused frame must reuse its canvases');
 }finally{if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;}
});

test('removed graffiti leaves the deferred rebuild queue without creating a mesh',()=>{
 const originalDocument=globalThis.document;globalThis.document={createElement:()=>fakeCanvas()};
 try{
  const world={width:32,height:32,revision:0,getTile:()=>8},city={world,buildings:[],building:()=>null,justice:{art:[],artRevision:0}};
  for(let i=0;i<8;i++){const x=10+i,y=10;city.justice.art.push({id:i+1,kind:'graffiti',message:'RUA',color:0x222128,entity:{x,y,destroyed:false},layers:[],flagArtworkCleanupVersion:1,support:{kind:'street-graffiti',surface:'ground',position:{x,y,z:surfaceElevation(world,x,y)},tileX:x,tileY:y,tileWidth:1,tileHeight:1,width:.86,height:.86}});}
  const renderer={scene:{add(){},remove(){}}};syncUrbanArt(renderer,THREE,city,world);
  const removedId=[...renderer._urbanArtPending][0];assert(removedId);
  city.justice.art.find(piece=>piece.id===removedId).entity.destroyed=true;city.justice.artRevision++;
  for(let i=0;i<12&&renderer._urbanArtPending.size;i++)syncUrbanArt(renderer,THREE,city,world);
  assert.equal(renderer._urbanArtPending.size,0);assert.equal(renderer.urbanArtMeshes.has(removedId),false);
 }finally{if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;}
});

function settleUrbanArt(renderer,city,world){
 for(let frame=0;frame<100;frame++){
  syncUrbanArt(renderer,THREE,city,world);
  if(!renderer._urbanArtPending?.size)return;
 }
 assert.fail('visible artwork must finish rebuilding without simulation updates');
}

test('overlapping commercial and campaign paper keeps installation order above wall paint',()=>{
 const original=globalThis.document;globalThis.document={createElement:()=>fakeCanvas()};
 try{
  const building={id:3,width:2,depth:2,floors:1,entity:{x:4,y:4}},world={width:16,height:16,getTile:()=>0},
    support={kind:'street-graffiti',surface:'wall',buildingId:3,side:2,rotation:0,position:{x:5,y:6.025,z:.9},width:1.5,height:1.5},
    paper=wallPosterSupport(support,7),city={world,buildings:[building],building:()=>building,society:{citizen:()=>null},justice:{art:[]}};
  city.justice.art=[{id:100,createdAt:1,support},...[{id:99,createdAt:10},{id:1,createdAt:11},{id:2,createdAt:11}].map(piece=>({...piece,support:paper}))]
    .map(piece=>({...piece,kind:'graffiti',message:'A RUA VIVE',color:0x222128,layers:[],entity:{x:5,y:6.025}}));
  const renderer={scene:{add(){},remove(){}},cityDevelopment:{city}};settleUrbanArt(renderer,city,world);
  const groups=[100,99,1,2].map(id=>renderer.urbanArtMeshes.get(id)),orders=groups.map(group=>group.renderOrder);
  assert.equal(orders[0],30,'wall paint retains its existing order');
  for(let i=1;i<orders.length;i++)assert(orders[i]>orders[i-1],'later paper covers earlier paper even when its artwork id is smaller');
  for(const group of groups)assert.equal(group.children[0].renderOrder,group.renderOrder,'group and mesh sorting must agree');
  const entities=[{id:201,installedAt:12},{id:202,installedAt:13}].map(({id,installedAt})=>({id,x:5,y:6.025,
    properties:{campaignDecoration:{id,kind:'poster',candidateId:4,candidateName:'Ana Silva',partyNumber:23,buildingId:3,support:paper,installedAt}}}));
  syncCampaignDecorations(renderer,THREE,entities,world);
  const campaign=entities.map(entity=>renderer.campaignMeshes.get(entity.id));
  assert(campaign[0].renderOrder>orders.at(-1),'campaign paper shares the commercial installation order');
  assert(campaign[1].renderOrder>campaign[0].renderOrder);
  for(const group of campaign)assert.equal(group.children[0].renderOrder,group.renderOrder);
  syncCampaignDecorations(renderer,THREE,[...entities].reverse(),world);
  assert.deepEqual(entities.map(entity=>renderer.campaignMeshes.get(entity.id)),campaign,'scene iteration preserves the established layering');
 }finally{if(original===undefined)delete globalThis.document;else globalThis.document=original;}
});

test('urban artworks render at their physical interior and skybridge supports',()=>{
 const originalDocument=globalThis.document;globalThis.document={createElement:()=>fakeCanvas()};
 try{
  const building={id:3,entity:{x:8,y:9,destroyed:false},terrain:{base:2},floors:2},unit={id:30,buildingId:3,x:1,y:1,z:1};
  const interior=artwork(1,{kind:'interior-wall',buildingId:3,unitId:30,floor:1,side:'north'}),linkArt=artwork(2,{kind:'skybridge',buildingId:3,linkId:'bridge:3:4',position:{z:1.8}}),city={justice:{art:[interior,linkArt]},building:id=>id===3?building:null,units:new Map([[30,unit]]),skybridgeLinksForRevision:()=>[{id:'bridge:3:4',axis:'x',height:1.8}]};
  const renderer={scene:{children:[],add(o){this.children.push(o);},remove(o){this.children=this.children.filter(item=>item!==o);}},cityInteriorView:{buildingId:3,floor:1},renderedMinTx:0,renderedMaxTx:32,renderedMinTy:0,renderedMaxTy:32};
  settleUrbanArt(renderer,city,{getTile:()=>0});
  const inside=renderer.urbanArtMeshes.get(interior.id),elevated=renderer.urbanArtMeshes.get(linkArt.id);
  assert(inside&&elevated,'both artworks must produce scene objects');assert.equal(inside.visible,true);assert.equal(elevated.visible,true);
  assert.deepEqual(inside.xyz,[9.5,3.84,10.08]);assert.deepEqual(elevated.xyz,[10,3.8,10]);
  assert(inside.children.some(child=>child.isMesh),'the interior work must contain visible artwork geometry');assert(elevated.children.some(child=>child.isMesh),'the elevated work must contain visible artwork geometry');
 }finally{if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;}
});


test('graffiti replaces decorative painting, flag and vase faces with its visible message',()=>{
 const originalDocument=globalThis.document,canvases=[];
 globalThis.document={createElement:()=>{const canvas=fakeCanvas(),ctx=canvas.getContext('2d');canvas.paints=[];ctx.fillRect=()=>canvas.paints.push(ctx.fillStyle);canvases.push(canvas);return canvas;}};
 try{
  const pieces=['painting','flags','vase'].map((kind,index)=>({...artwork(index+1,{kind:'facade-banner',buildingId:3,position:{x:10+index,y:10},rotation:0}),kind,layers:[{id:1,kind:'graffiti',message:'Meu pixo',color:0xb64335}]}));
  const city={justice:{art:pieces},building:()=>({entity:{destroyed:false},terrain:{base:0}})},renderer={scene:{add(){},remove(){}}};
  settleUrbanArt(renderer,city,{getTile:()=>0});
  for(const piece of pieces){const group=renderer.urbanArtMeshes.get(piece.id);assert.equal(group.visible,true);assert(group.children.some(child=>child.material?.options?.map?.canvas.paints.includes('#b64335')),`${piece.kind} must display the graffiti face`);}
 }finally{if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;}
});

test('mounted facade banners retain their selected floor height while legacy banners stay at street level',()=>{
 const originalDocument=globalThis.document;globalThis.document={createElement:()=>fakeCanvas()};
 try{
  const building={id:3,entity:{x:8,y:8},terrain:{base:2},floors:4},city={justice:{art:[]},building:()=>building};
  city.justice.art=[0,2].map((floor,index)=>artwork(index+1,{kind:'facade-banner',buildingId:3,floor,position:{x:10,y:7.975,z:2+floor*1.8+1.59},rotation:Math.PI}));
  const renderer={scene:{add(){},remove(){}}};settleUrbanArt(renderer,city,{getTile:()=>0});
  const ground=renderer.urbanArtMeshes.get(1),upper=renderer.urbanArtMeshes.get(2);
  assert.equal(ground.visible,true);assert.equal(upper.visible,true);
  assert.equal(ground.xyz[1],2.7);assert.equal(upper.xyz[1],6.3);
 }finally{if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;}
});


test('street graffiti renders directly on ground, walls and retaining faces without stands or relocation',()=>{
 const originalDocument=globalThis.document;globalThis.document={createElement:()=>fakeCanvas()};
 try{
  const building={id:3,width:2,depth:2,entity:{x:4,y:4},door:{x:5.5,y:6.5}},world={width:16,height:16,revision:0,getTile:(x,y)=>x>=7?9:8};
  const city={world,buildings:[building],justice:{art:[]},building:id=>id===3?building:null,walkable:()=>true};
  const supports=nearbyGraffitiSurfaces(city,{entity:{x:5.5,y:2.5}}),chosen=['ground','wall','retaining'].map(type=>supports.find(s=>s.surface===type));assert(chosen.every(Boolean));
  city.justice.art=chosen.map((support,index)=>({id:index+1,kind:'graffiti',message:'A RUA É NOSSA',color:0x222128,entity:{x:support.position.x,y:support.position.y},support,layers:[],buildingId:support.buildingId??null}));
  const renderer={scene:{add(){},remove(){}}};settleUrbanArt(renderer,city,world);
  for(const piece of city.justice.art){const group=renderer.urbanArtMeshes.get(piece.id);assert.equal(group.visible,true);assert.deepEqual(group.xyz,[0,0,0]);assert.equal(group.children.length,1,'paint must not produce a stand or backing board');const mesh=group.children[0];assert.deepEqual(mesh.geometry.attributes.position.array,graffitiSurfaceVertices(world,piece.support));assert.equal(mesh.material.options.transparent,true);assert.equal(mesh.material.options.depthWrite,false);assert.equal(piece.entity.x,piece.support.position.x);}
  building.entity.destroyed=true;settleUrbanArt(renderer,city,world);const wall=city.justice.art.find(p=>p.support.surface==='wall');assert.equal(renderer.urbanArtMeshes.get(wall.id).visible,false);
 }finally{if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;}
});

test('wall painting keeps its generated art transparent and removes flag background pixels',()=>{
 const canvas=fakeCanvas(),ctx=canvas.getContext('2d');
 let result;ctx.getImageData=()=>({data:new Uint8ClampedArray([17,34,51,255,200,40,30,255])});ctx.putImageData=pixels=>result=pixels;
 drawWallPainting(ctx,{wallDesign:{background:'#112233',foreground:'#c8281e',pattern:1}});
 assert.deepEqual([...result.data],[17,34,51,0,200,40,30,255]);
});

test('wall paintings share wall geometry without a frame and can receive a visible graffiti layer',()=>{
 const original=globalThis.document;globalThis.document={createElement:()=>fakeCanvas()};
 try{
  const building={id:3,width:2,depth:2,entity:{x:4,y:4}},world={width:16,height:16,getTile:()=>0},city={world,buildings:[building],justice:{art:[]},building:()=>building,walkable:()=>true};
  const support=nearbyGraffitiSurfaces(city,{entity:{x:4.5,y:3.5}}).find(s=>s.surface==='wall');
  const piece={id:1,kind:'painting',message:'Mural',entity:{x:support.position.x,y:support.position.y},support,layers:[]};city.justice.art=[piece];
  const renderer={scene:{add(){},remove(){}}};settleUrbanArt(renderer,city,world);
  const group=renderer.urbanArtMeshes.get(1);assert.equal(group.children.length,1);assert.equal(group.children[0].material.options.transparent,true);
  piece.layers.push({kind:'graffiti',message:'Pixo sobre mural',color:0x222128});settleUrbanArt(renderer,city,world);
  assert.notEqual(renderer.urbanArtMeshes.get(1),group);assert.equal(renderer.urbanArtMeshes.get(1).children.length,1);
 }finally{globalThis.document=original;}
});

test('murals, graffiti and printed advertisements preserve artwork pixels when the camera zooms out',()=>{
 const original=globalThis.document;globalThis.document={createElement:()=>fakeCanvas()};
 try{
  const world={width:16,height:16,getTile:()=>8},building={id:3,width:2,depth:2,entity:{x:4,y:4}},
    support={kind:'street-graffiti',surface:'wall',buildingId:3,side:2,rotation:0,position:{x:5,y:6.025,z:.9},width:1.5,height:1.5},
    logo={background:'#123456',foreground:'#ffffff',pattern:0,emblems:[]},
    pieces=[{kind:'painting'},{kind:'graffiti'},{kind:'graffiti',commercial:true,companyLogo:logo},{kind:'banner',commercial:true,companyLogo:logo,support:wallPosterSupport(support,4)}]
      .map((piece,index)=>({id:index+1,message:'Arte da rua',color:0x445566,layers:[],entity:{x:5,y:6.025},support,...piece})),
    city={world,buildings:[building],building:()=>building,justice:{art:pieces}},renderer={scene:{add(){},remove(){}}};
  settleUrbanArt(renderer,city,world);
  for(const piece of pieces){
   const texture=renderer.urbanArtMeshes.get(piece.id).children.find(child=>child.material?.options?.map)?.material.options.map;
   assert(texture,`${piece.kind} has a rendered face`);
   assert.equal(texture.minFilter,THREE.NearestFilter,'zooming out samples the original painted pixels');
   assert.equal(texture.magFilter,THREE.NearestFilter,'close views retain the same pixel contours');
   assert.equal(texture.generateMipmaps,false,'transparent strokes must not be averaged into faded mip levels');
  }
 }finally{if(original===undefined)delete globalThis.document;else globalThis.document=original;}
});

test('artwork previews apply the same visible rain and cleaning wear as the installed graffiti',()=>{
 const original=globalThis.document;let paintOperations=0;
 globalThis.document={createElement:()=>{const canvas=fakeCanvas(),ctx=canvas.getContext('2d');ctx.putImageData=()=>paintOperations++;return canvas;}};
 try{
  const preview=fakeCanvas(),piece={id:9,kind:'graffiti',graffitiStyle:'pixo',message:'A RUA VIVE',color:0x222128,rainWear:.5,layers:[],support:{kind:'street-graffiti',surface:'ground',width:.86,height:.86},entity:{x:3,y:4}};
  drawArtworkPreview(preview.getContext('2d'),piece);
  assert(paintOperations>0,'stored weather wear must alter the cached artwork preview');
  paintOperations=0;piece.rainWear=0;
  drawArtworkPreview(preview.getContext('2d'),piece,{cleaningProgress:.5});
  assert(paintOperations>0,'active cleaning must alter the cached artwork preview');
 }finally{if(original===undefined)delete globalThis.document;else globalThis.document=original;}
});

test('saved ground advertisements stay visible despite legacy traffic wear and use only graffiti overlay smudges',()=>{
 const original=globalThis.document;globalThis.document={createElement:()=>fakeCanvas()};
 try{
  const world={width:16,height:16,getTile:()=>8},piece={id:1,kind:'graffiti',commercial:true,companyLogo:{background:'#123456',foreground:'#ffffff',pattern:0,emblems:[]},message:'Oferta local',color:0x123456,
    wearProgress:1,groundSmudges:[{u:.5,v:.5,strength:1}],entity:{x:5,y:5},layers:[],support:{kind:'street-graffiti',surface:'ground',position:{x:5,y:5},width:1,height:1}},
    city={world,buildings:[],building:()=>null,justice:{art:[piece],artRevision:1}},renderer={scene:{add(){},remove(){}}};
  settleUrbanArt(renderer,city,world);
  assert.equal(renderer.urbanArtMeshes.get(1).visible,true,'obsolete traffic wear must not hide the commercial base');
  piece.layers.push({id:2,kind:'graffiti',message:'Pixo por cima',wearProgress:1});city.justice.artRevision++;
  settleUrbanArt(renderer,city,world);
  assert.equal(renderer.urbanArtMeshes.get(1).visible,false,'ordinary graffiti keeps its own traffic wear');
  piece.layers.pop();city.justice.artRevision++;
  settleUrbanArt(renderer,city,world);
  assert.equal(renderer.urbanArtMeshes.get(1).visible,true,'removing the overlay exposes the protected advertisement');
  assert.equal(piece.wearProgress,1,'rendering does not rewrite historical save state');
 }finally{if(original===undefined)delete globalThis.document;else globalThis.document=original;}
});


test('graffiti uses white on retaining walls, pavement and dark facades, preserving paint on light walls',()=>{
 const building={architecture:'timber'},city={building:()=>building};
 const piece={color:0x222128,support:{kind:'street-graffiti',surface:'retaining',buildingId:3}},layer={color:0xb64335};
 assert.equal(graffitiInkColor(city,piece,layer),0xffffff);
 piece.support.surface='ground';assert.equal(graffitiInkColor(city,piece,layer),0xffffff);
 piece.support.surface='wall';assert.equal(graffitiInkColor(city,piece,layer),0xffffff);
 building.architecture='hacienda';assert.equal(graffitiInkColor(city,piece,layer),layer.color);
 assert.equal(graffitiInkColor(city,piece),piece.color);
});

test('advertisement previews and installed faces preserve logo and offer independently of the host property',()=>{
 const original=globalThis.document,canvases=[];
 globalThis.document={createElement:()=>{const canvas=fakeCanvas();canvas.texts=[];canvas.paints=[];const ctx=canvas.getContext('2d');ctx.fillText=text=>canvas.texts.push(String(text));ctx.fillRect=()=>canvas.paints.push(ctx.fillStyle);canvases.push(canvas);return canvas;}};
 try{
  const seller={id:9,entity:{properties:{name:'Bia Vendas'}}},company={id:10,ownerId:9,entity:{properties:{name:'Mercado Aurora'}},logo:{background:'#123456',foreground:'#ffffff',pattern:0,emblems:[]}},host={id:3,width:2,depth:2,entity:{x:4,y:4},door:{x:5.5,y:6.5}},world={width:16,height:16,getTile:()=>8};
  const city={world,buildings:[host],justice:{art:[]},society:{citizen:id=>id===seller.id?seller:null},building:id=>id===host.id?host:company,walkable:()=>true};
  const identity=advertisementIdentity(city,company,seller),wall=nearbyGraffitiSurfaces(city,{entity:{x:4.5,y:3.5}}).find(s=>s.surface==='wall');
  const pieces=[wall,{kind:'facade-banner',buildingId:host.id,position:{x:5,y:4},rotation:0}].map((support,index)=>({...identity,id:index+1,kind:index?'banner':'graffiti',message:'Pão por R$ 2,50. Venha conhecer.',color:0x123456,entity:{x:support.position.x,y:support.position.y},buildingId:host.id,support,layers:[]}));
  assert.equal(pieces[0].buildingId,3);assert.equal(pieces[0].companyId,10);
  const preview=fakeCanvas();preview.texts=[];preview.getContext('2d').fillText=text=>preview.texts.push(String(text));
  drawArtworkPreview(preview.getContext('2d'),pieces[0]);
  assert(preview.texts.includes('Mercado Aurora'));assert(!preview.texts.includes('Vendedor: Bia Vendas'));assert(preview.texts.includes('R$'));assert(preview.texts.includes('2'));assert(preview.texts.includes(',50'));
  city.justice.art=pieces;const renderer={scene:{add(){},remove(){}}};settleUrbanArt(renderer,city,world);
  for(const piece of pieces){const group=renderer.urbanArtMeshes.get(piece.id),card=group.children.map(child=>child.material?.options?.map?.canvas).find(canvas=>canvas?.texts.includes('R$')&&canvas.paints.includes('#123456'));assert(card,`company identity and offer must appear on ${piece.support.kind}`);assert(!card.texts.includes('Vendedor: Bia Vendas'));assert(card.texts.includes('2'));assert(card.texts.includes(',50'));}
  pieces[0].layers.push({kind:'graffiti',message:'Mensagem sobreposta',color:0x222128});city.justice.artRevision=1;settleUrbanArt(renderer,city,world);
  const replacement=renderer.urbanArtMeshes.get(pieces[0].id).children[0].material.options.map.canvas;
  assert(!replacement.texts.includes('Vendedor: Bia Vendas'),'vandalism must replace the commercial face');
 }finally{if(original===undefined)delete globalThis.document;else globalThis.document=original;}
});

test('bench advertisements use the existing backrest and standalone signs have posts reaching the ground',()=>{
 const original=globalThis.document;globalThis.document={createElement:()=>fakeCanvas()};
 try{
  const host={id:1,active:true,width:4,depth:4,floors:1,entity:{x:8,y:8},door:{x:10.5,y:12.5},units:[]},world={width:32,height:32,getTile:()=>0};
  const city={world,buildings:[host],building:id=>id===host.id?host:null,walkable:()=>true,justice:{art:[]},furniture:{benches:[{id:3,x:5.5,y:6.5,angle:0,kind:'bench'}]}};
  const company={door:{x:5.5,y:4.5}},logo={background:'#123456',foreground:'#ffffff',pattern:0,emblems:[]};
  city.justice.art=['bench','sign'].map((surface,index)=>{
    const support=advertisementSurfaces(city,company,{surface})[0];assert(support,surface);
    return {id:index+1,kind:'banner',companyId:2,companyName:'Aurora',companyLogo:logo,commercial:true,message:'Oferta local',support,layers:[],color:0x123456,entity:{x:support.position.x,y:support.position.y}};
  });
  const renderer={scene:{add(){},remove(){}}};settleUrbanArt(renderer,city,world);
  const bench=renderer.urbanArtMeshes.get(1),sign=renderer.urbanArtMeshes.get(2),support=city.justice.art[1].support;
  assert.equal(bench.visible,true);assert.equal(bench.children.length,1,'the physical bench already supplies its support');
  assert.equal(sign.visible,true);assert.equal(sign.children.length,3,'sign has two posts and one printed face');
  for(const post of sign.children.slice(0,2)){
    const [x,y,z]=post.xyz,height=post.geometry.args[2];
    assert(Math.abs(y-height/2-surfaceElevation(world,x,z))<1e-9);
    assert(Math.abs(y+height/2-support.position.z-support.height/2)<1e-9);
  }
 }finally{if(original===undefined)delete globalThis.document;else globalThis.document=original;}
});

test('overlapping painted graffiti orders monotonically below posters while un-patched paint stays at 30',async()=>{
 const {streetGraffitiRenderOrder}=await import('../js/city_graffiti_surfaces.js');
 const {wallPosterRenderOrder}=await import('../js/city_wall_posters.js');
 assert.equal(streetGraffitiRenderOrder({kind:'street-graffiti',surface:'wall'},500,1),30);
 const painted={kind:'street-graffiti',surface:'wall',paint:{angle:.2,width:.7,height:.7,offsetX:0,offsetZ:0}};
 const older=streetGraffitiRenderOrder(painted,100,1);
 const sameMinNewerId=streetGraffitiRenderOrder(painted,100,2);
 const newer=streetGraffitiRenderOrder(painted,5000,1);
 const poster=wallPosterRenderOrder(0,1);
 assert(older>30&&older<sameMinNewerId&&sameMinNewerId<newer);
 assert(newer<31&&poster>=31,'all paint stays strictly below poster paper renderOrder');
});
