import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CITY_FLOOR_HEIGHT,cityBuildingPickVerticalBounds} from '../js/city_building_geometry.js';
import {syncCampaignDecorations} from '../js/city_campaign_renderer.js';
import {campaignMaterialKey} from '../js/city_campaign_identity.js';
import {campaignPortraitKey} from '../js/city_campaign_portraits.js';

const source=readFileSync(new URL('../js/renderer_3d.js',import.meta.url),'utf8');
const start=source.indexOf('  getEntityAtScreen('),end=source.indexOf('\n  getTileAtScreen(',start);
assert(start>=0&&end>start);
class Vector3{
  constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z});}
  distanceTo(p){return Math.hypot(this.x-p.x,this.y-p.y,this.z-p.z);}
  addScaledVector(p,s){this.x+=p.x*s;this.y+=p.y*s;this.z+=p.z*s;return this;}
}
class Box3{constructor(min,max){Object.assign(this,{min,max});}}
class Color{constructor(value){const n=parseInt(value.slice(1),16);this.r=((n>>16)&255)/255;this.g=((n>>8)&255)/255;this.b=(n&255)/255;}}
const Picker=new Function('THREE','CITY_FLOOR_HEIGHT','cityBuildingPickVerticalBounds',`return class {${source.slice(start,end)}}`)({Vector3,Box3,Color},CITY_FLOOR_HEIGHT,cityBuildingPickVerticalBounds);
function fixture(){
  const renderer=new Picker(),origin=new Vector3(5,1,0),direction=new Vector3(0,0,1),calls=[];
  Object.assign(renderer,{container:{getBoundingClientRect:()=>({left:0,top:0,width:800,height:600})},camera:{},isPerspectiveActive:()=>false,campaignMeshes:new Map(),urbanArtMeshes:new Map(),cityMeshes:new Map(),selectedCityUnitId:'old',raycaster:{
    ray:{origin,direction,intersectBox(box,out){
      if(origin.x<box.min.x||origin.x>box.max.x||origin.y<box.min.y||origin.y>box.max.y||box.max.z<origin.z)return null;
      Object.assign(out,{x:origin.x,y:origin.y,z:Math.max(origin.z,box.min.z)});return out;
    }},setFromCamera(){},intersectObject(group,recursive){calls.push({group,recursive});return group.hits||[];}
  }});
  return {renderer,calls,pick:entities=>renderer.getEntityAtScreen(400,300,entities)};
}
function decoration(id,kind='banner'){
  const data={id,kind,color:'#336699'},entity={id,x:100,y:100,properties:{campaignDecoration:data,render:{size:1}}};data.entity=entity;return entity;
}
function mesh(distance){const group={visible:true,userData:{},updateWorldMatrix(){this.updated=true;},hits:[]};group.hits=[{distance,object:{visible:true,parent:group}}];return group;}
function buildingFixture(){
  const f=fixture(),paint=decoration(9,'paint'),entity={id:1,x:4,y:5,properties:{render:{size:1}}},building={id:1,width:2,depth:2,floors:2,units:[],terrain:{base:0},campaignPaint:paint.properties.campaignDecoration};entity.properties.cityBuilding=building;building.entity=entity;
  const ink=new Color(building.campaignPaint.color),colors={getX:()=>ink.r,getY:()=>ink.g,getZ:()=>ink.b},group=mesh(5),cell={visible:true,parent:group,geometry:{attributes:{color:colors}}};
  group.userData={facade:{visible:true},cellMeshes:[cell]};group.hits=[{distance:5,object:cell,face:{a:0,b:1,c:2,normal:{x:0,y:0,z:-1}}}];f.renderer.cityMeshes.set(1,group);
  return {...f,entity,building,paint,group,cell};
}

test('campaign picking follows the rendered banner, flag and poster meshes at their physical height',()=>{
  for(const kind of ['banner','flag','window_flag','roof_flag','poster']){
    const {renderer,pick,calls}=fixture(),entity=decoration(7,kind),group=mesh(3);
    if(kind==='roof_flag')delete entity.properties.render;
    renderer.campaignMeshes.set(entity.id,group);
    assert.equal(pick([entity]),7,kind);assert.equal(group.updated,true);assert.equal(calls[0].recursive,true);assert.equal(renderer.selectedCityUnitId,null);
  }
});

test('missing, hidden or missed campaign meshes never fall back to a generic ground volume',()=>{
  const {renderer,pick}=fixture(),entity=decoration(7);entity.x=4.5;entity.y=5;
  assert.equal(pick([entity]),-1,'missing mesh');
  const group=mesh(3);renderer.campaignMeshes.set(7,group);group.visible=false;assert.equal(pick([entity]),-1,'hidden mesh');
  group.visible=true;group.hits=[];assert.equal(pick([entity]),-1,'ray misses the printed surface');
  group.hits=[{distance:3,object:{visible:false,parent:group}}];assert.equal(pick([entity]),-1,'hidden child');
  entity.destroyed=true;group.hits=[{distance:3,object:group}];assert.equal(pick([entity]),-1,'removed installation');
});

test('campaign meshes compete with foreground artworks and buildings by ray distance',()=>{
  const {renderer,pick}=fixture(),entity=decoration(7),group=mesh(8),art={id:8,properties:{cityUrbanArt:{id:10}}};renderer.campaignMeshes.set(7,group);renderer.urbanArtMeshes.set(10,mesh(3));
  assert.equal(pick([entity,art]),8,'foreground artwork occludes the campaign');assert.equal(pick([art,entity]),8,'entity order does not affect selection');
  group.hits[0].distance=2;assert.equal(pick([art,entity]),7,'foreground campaign remains selectable');
  const host={id:2,x:4,y:5,properties:{render:{},cityBuilding:{id:2,width:2,depth:2,floors:2,units:[],terrain:{base:0}}}};
  group.hits[0].distance=8;assert.equal(pick([entity,host]),2,'a building in front occludes the sign');
});

test('an electoral installation can be selected from a visible graffiti layer on its surface',()=>{
  const {renderer,pick}=fixture(),entity=decoration(7);entity.properties.campaignDecoration.urbanArtId=12;
  renderer.urbanArtMeshes.set(12,mesh(3));assert.equal(pick([entity]),7);
  renderer.urbanArtMeshes.get(12).visible=false;assert.equal(pick([entity]),-1);
});

test('facade paint is selected on its actual vertical painted triangle and never at the installer point',()=>{
  const {pick,paint,entity}=buildingFixture();paint.x=4.5;paint.y=3;
  assert.equal(pick([paint]),-1,'paint has no standalone object on the sidewalk');assert.equal(pick([paint,entity]),paint.id,'painted wall opens the installation');assert.equal(pick([entity,paint]),paint.id);
});

test('painted building roofs, trim, windows and hidden walls preserve building selection',()=>{
  for(const surface of ['roof','trim','window','hidden','cutaway','removed']){
    const {pick,paint,entity,group,cell}=buildingFixture();
    if(surface==='roof')group.hits[0].face.normal.y=1;
    if(surface==='trim')cell.geometry.attributes.color.getX=()=>.1;
    if(surface==='window')group.hits[0].object={visible:true,parent:group};
    if(surface==='hidden')cell.visible=false;
    if(surface==='cutaway')group.userData.facade.visible=false;
    if(surface==='removed')paint.destroyed=true;
    assert.equal(pick([paint,entity]),entity.id,surface);
  }
});

test('a foreground object still occludes the painted facade',()=>{
  const {renderer,pick,paint,entity}=buildingFixture(),front=decoration(8);renderer.campaignMeshes.set(8,mesh(3));
  assert.equal(pick([paint,entity,front]),front.id);assert.equal(pick([front,paint,entity]),front.id);
});

test('selecting and clearing a rendered campaign installation updates its highlight without rebuilding material',()=>{
  const entity=decoration(7),data=entity.properties.campaignDecoration,material={color:{setScalar(){}},emissive:{setHex(value){this.value=value;}}},sign={material},group={visible:true,children:[sign],userData:{campaignDecoration:data,candidatePortraitKey:campaignPortraitKey(data,null),campaignMaterialKey:campaignMaterialKey(data,0)},position:{set(){}},rotation:{},traverse(fn){fn(this);fn(sign);}},renderer={campaignMeshes:new Map([[7,group]]),selectedEntityId:7};
  syncCampaignDecorations(renderer,{},[entity],{getTile:()=>0});assert.equal(material.emissive.value,0x3b2d0c);assert.equal(renderer.campaignMeshes.get(7),group);
  renderer.selectedEntityId=-1;syncCampaignDecorations(renderer,{},[entity],{getTile:()=>0});assert.equal(material.emissive.value,0);assert.equal(group.children[0].material,material);
});
