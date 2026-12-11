import test from 'node:test';
import assert from 'node:assert/strict';
import {buildingNoticePosters,noticePosterSupport,syncCityNoticePosters} from '../js/city_notice_posters.js';
import {graffitiWallHasWindow,graffitiWallHasDoor,graffitiWallHasBalcony} from '../js/city_graffiti_surfaces.js';

function fixture(){
  const building={id:1,type:'bakery',active:true,jobs:3,workers:[9],wage:123,balance:100000,accountId:'building:1',
    width:4,depth:4,floors:1,rotation:0,layoutRevision:0,entity:{id:101,x:8,y:8,properties:{name:'Pão da Esquina'}},door:{x:10.5,y:12.5},units:[]};
  for(let y=0;y<4;y++)for(let x=0;x<4;x++)building.units.push({id:`1:${x}:${y}:0`,x,y,z:0,buildingId:1,roomType:'workspace',rent:100,ownerId:'citizen:7',forRent:false});
  const city={minute:10,structureRevision:0,buildings:[building],units:new Map(building.units.map(u=>[u.id,u])),
    world:{width:40,height:40,revision:0,getTile:()=>0},building:id=>city.buildings.find(b=>b.id===id),
    economy:{workingOwner:()=>null,jobSkill:()=> 'baking'},currency:{price:n=>n},politics:{policy:{}},
    housing:{homes:new Map(),isSocial:home=>!!home.social,units:home=>home.unitIds.map(id=>city.units.get(id)).filter(Boolean)},
    walkable:(x,y)=>x>=0&&y>=0&&x<40&&y<40&&!city.buildings.some(b=>!b.entity.destroyed&&x>=b.entity.x&&x<b.entity.x+b.width&&y>=b.entity.y&&y<b.entity.y+b.depth),
    justice:{art:[]},gigs:{jobs:[]},citizens:[],furniture:{benches:[]}};
  return {city,building};
}

function addHome(city,b,id,units){
  const home={id,buildingId:b.id,unitIds:units.map(u=>u.id)};
  for(const unit of units){unit.homeId=id;unit.forRent=true;unit.roomType=unit===units[0]?'bedroom':'bathroom';}
  city.housing.homes.set(id,home);return home;
}

test('employment notices publish real available positions and the base hourly wage',()=>{
  const {city,building:b}=fixture(),before=JSON.stringify(b);
  assert.deepEqual(buildingNoticePosters(city,b),[{kind:'job',id:1,title:'Panificação',details:'2 vagas disponíveis',amount:7380,period:'BASE / HORA',issuer:'Pão da Esquina'}]);
  assert.equal(JSON.stringify(b),before,'render derivation never changes employment or the company');
  city.economy.workingOwner=()=>({id:7,jobId:null});
  assert.equal(buildingNoticePosters(city,b)[0].details,'1 vaga disponível','the working owner occupies a real position');
  b.workers.push(10);assert.deepEqual(buildingNoticePosters(city,b),[]);
  b.workers=[];b.balance=b.wage*60-1;assert.deepEqual(buildingNoticePosters(city,b),[],'unfunded offers are not advertised');
  b.balance=100000;b.active=false;assert.deepEqual(buildingNoticePosters(city,b),[]);
});

test('rental notice selects one complete available home and its exact daily rent',()=>{
  const {city,building:b}=fixture();b.type='residential';b.jobs=0;
  const high=addHome(city,b,'home:high',b.units.slice(0,2)),low=addHome(city,b,'home:low',b.units.slice(2,4));
  for(const unit of city.housing.units(high))unit.rent=600;
  for(const unit of city.housing.units(low))unit.rent=250;
  let notice=buildingNoticePosters(city,b)[0];
  assert.equal(notice.homeId,low.id);assert.equal(notice.amount,500);assert.equal(notice.period,'/ DIA');assert.equal(notice.details,'2 cômodos · térreo');
  city.housing.units(low)[0].tenantId='citizen:9';notice=buildingNoticePosters(city,b)[0];
  assert.equal(notice.homeId,high.id);assert.equal(notice.amount,1200,'occupation removes the cheaper offer');
  city.housing.units(high)[1].forRent=false;assert.deepEqual(buildingNoticePosters(city,b),[],'a partially unavailable home is never advertised');
  for(const unit of b.units){unit.tenantId=null;unit.forRent=true;}
  high.social=low.social=true;assert.deepEqual(buildingNoticePosters(city,b),[],'social occupancy is not sold as a rental');
});

test('commercial floor rent follows the actual minimum and municipal discount',()=>{
  const {city,building:b}=fixture();b.type='office_tower';b.jobs=0;b.municipal=true;city.politics.policy.economicPolicies={municipalRentDiscount:.25};
  for(const unit of b.units){unit.forRent=true;unit.rent=100;}
  let notice=buildingNoticePosters(city,b)[0];assert.equal(notice.amount,1200);assert.equal(notice.title,'Andar comercial');
  for(const unit of b.units)unit.rent=1;
  notice=buildingNoticePosters(city,b)[0];assert.equal(notice.amount,100,'floor leases have a minimum price');
  b.units[0].occupantId='building:2';assert.deepEqual(buildingNoticePosters(city,b),[]);
});

test('inactive shared towers never advertise floors that cannot be leased',()=>{
  for(const type of ['office_tower','industrial_tower','farm_tower']){
    const {city,building:b}=fixture();b.type=type;b.jobs=0;
    for(const unit of b.units)unit.forRent=true;
    assert.equal(buildingNoticePosters(city,b).length,1,`${type} offers a vacant floor while active`);
    b.active=false;
    assert.deepEqual(buildingNoticePosters(city,b),[],`${type} cannot accept a lease while inactive`);
    b.active=true;
    assert.equal(buildingNoticePosters(city,b).length,1,`${type} resumes its offer after reactivation`);
  }
});

test('notice paper uses solid clear masonry and reserves distinct positions',()=>{
  const {city,building:b}=fixture(),first=noticePosterSupport(city,b,1);
  assert(first?.paper);assert(!graffitiWallHasWindow(b,first));assert(!graffitiWallHasDoor(b,first));assert(!graffitiWallHasBalcony(b,first));
  const second=noticePosterSupport(city,b,2,[first]);assert(second);assert.notEqual(first.key,second.key);
  city.justice.art.push({id:7,entity:{x:first.position.x,y:first.position.y},support:first});
  assert.notEqual(noticePosterSupport(city,b,1)?.key,first.key,'commissioned art keeps its wall');
});

test('a clear wall facing the entrance takes priority over a closer side wall',()=>{
  const {city,building:b}=fixture(),first=noticePosterSupport(city,b,1);
  assert.equal(first.side,2,'a south-facing entrance uses clear south-facing masonry');
  assert.deepEqual(noticePosterSupport(city,b,1),first,'unchanged placement remains stable');
  const occupied={id:11,entity:{x:first.position.x,y:first.position.y},support:first};
  city.justice.art.push(occupied);
  const next=noticePosterSupport(city,b,1);
  assert(next);assert.notEqual(next.key,first.key,'front preference still respects occupied walls');
});

test('open-air notices use a clear entrance sign and never block the doorway',()=>{
  const {city,building:b}=fixture();b.constructionKind='open-air';
  const support=noticePosterSupport(city,b,1);assert.equal(support.kind,'notice-stand');
  assert(Math.hypot(support.position.x-b.door.x,support.position.y-b.door.y)>1.3);
  city.walkable=()=>false;assert.equal(noticePosterSupport(city,b,1),null);
});

class Group{
  constructor(){this.children=[];this.userData={};this.position={set:(...xyz)=>{this.xyz=xyz;}};this.rotation={};}
  add(object){this.children.push(object);}
  traverse(visit){visit(this);for(const child of this.children)child.traverse?child.traverse(visit):visit(child);}
}
class Geometry{setAttribute(){}setIndex(){}computeVertexNormals(){}dispose(){this.disposed=true;}}
class Material{constructor(options){Object.assign(this,options);}dispose(){this.disposed=true;}}
class Mesh extends Group{constructor(geometry,material){super();this.geometry=geometry;this.material=material;}}
class Texture{constructor(image){this.image=image;}dispose(){this.disposed=true;}}
const THREE={Group,Mesh,CanvasTexture:Texture,BufferGeometry:Geometry,PlaneGeometry:Geometry,BoxGeometry:Geometry,
  Float32BufferAttribute:class{},MeshLambertMaterial:Material,DoubleSide:2,LinearFilter:1,SRGBColorSpace:'srgb'};
function documentFixture(){
  const canvases=[];
  return {canvases,createElement(){const text=[],ctx={fillText(value){text.push(String(value));},measureText(value){return {width:String(value).length*8};},
    save(){},restore(){},beginPath(){},rect(){},clip(){},fillRect(){},strokeRect(){},moveTo(){},lineTo(){},stroke(){},quadraticCurveTo(){}};
    const canvas={text,getContext:()=>ctx};canvases.push(canvas);return canvas;}};
}

test('scene notices repaint after wage changes and dispose after hiring or demolition',()=>{
  const previous=globalThis.document,document=documentFixture();globalThis.document=document;
  try{
    const {city,building:b}=fixture(),scene={objects:new Set(),add(object){this.objects.add(object);},remove(object){this.objects.delete(object);}},
      renderer={scene,cityMeshes:new Map([[b.entity.id,{visible:true}]])};
    syncCityNoticePosters(renderer,THREE,city,city.world);
    const record=renderer.noticePosterMeshes.get('job:1');assert(record);assert.equal(scene.objects.size,1);assert(record.canvas.text.includes('CONTRATA-SE'));
    const firstPaint=record.canvas.text.length;syncCityNoticePosters(renderer,THREE,city,city.world);
    assert.equal(renderer.noticePosterMeshes.get('job:1'),record,'stable frames preserve placement and mesh');
    assert.equal(record.canvas.text.length,firstPaint,'unchanged offers reuse their texture');
    b.wage=200;syncCityNoticePosters(renderer,THREE,city,city.world);
    assert(record.canvas.text.length>firstPaint);assert(record.canvas.text.includes('120'));
    b.workers=[1,2,3];syncCityNoticePosters(renderer,THREE,city,city.world);
    assert.equal(renderer.noticePosterMeshes.size,0);assert(record.texture.disposed);assert(record.disposed);assert.equal(scene.objects.size,0);
    b.workers=[];syncCityNoticePosters(renderer,THREE,city,city.world);assert.equal(renderer.noticePosterMeshes.size,1);
    b.entity.destroyed=true;syncCityNoticePosters(renderer,THREE,city,city.world);assert.equal(renderer.noticePosterMeshes.size,0);
  }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

test('rental textures follow the selected rooms without rescanning all homes every frame',()=>{
  const previous=globalThis.document;globalThis.document=documentFixture();
  try{
    const {city,building:b}=fixture();b.type='residential';b.jobs=0;
    const home=addHome(city,b,'home:1',b.units.slice(0,2));
    const originalUnits=city.housing.units;let unitReads=0;
    city.housing.units=home=>{unitReads++;return originalUnits(home);};
    const renderer={scene:{add(){},remove(){}},cityMeshes:new Map([[b.entity.id,{visible:true}]])};
    syncCityNoticePosters(renderer,THREE,city,city.world);
    const record=renderer.noticePosterMeshes.get('rent:1');assert(record);assert(record.canvas.text.includes('ALUGA-SE'));
    const initialReads=unitReads,initialPaint=record.canvas.text.length;
    for(let i=0;i<20;i++)syncCityNoticePosters(renderer,THREE,city,city.world);
    assert.equal(unitReads,initialReads,'unchanged frames do not regroup rental homes');
    assert.equal(record.canvas.text.length,initialPaint);
    b.units[0].rent=175;syncCityNoticePosters(renderer,THREE,city,city.world);
    assert(record.canvas.text.length>initialPaint,'price edits repaint immediately');
    city.units.get(home.unitIds[0]).tenantId='citizen:12';
    syncCityNoticePosters(renderer,THREE,city,city.world);
    assert.equal(renderer.noticePosterMeshes.size,0,'an occupied home is removed in the same minute');assert(record.texture.disposed);
  }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

test('shared-floor employers post outside their host and font readiness updates the live texture',async()=>{
  const previous=globalThis.document,document=documentFixture(),requests=[],loaded=new Set();
  document.fonts={check:spec=>loaded.has(spec),load:spec=>new Promise(resolve=>requests.push({spec,resolve}))};globalThis.document=document;
  try{
    const {city,building:host}=fixture();host.jobs=0;
    const tenant={...host,id:2,type:'bakery',jobs:2,officeTenantOf:host.id,entity:{...host.entity,id:102,properties:{name:'Padaria do Andar'}}};
    city.buildings.push(tenant);
    const renderer={scene:{add(){},remove(){}},cityMeshes:new Map([[host.entity.id,{visible:true}]])};
    syncCityNoticePosters(renderer,THREE,city,city.world);
    const record=renderer.noticePosterMeshes.get('job:2');assert(record);assert.equal(record.support.buildingId,host.id);
    record.texture.needsUpdate=false;
    for(const request of requests){loaded.add(request.spec);request.resolve([{}]);}
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(record.texture.needsUpdate,true,'font completion marks the canvas texture for upload');
  }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
