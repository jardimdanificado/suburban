import test from 'node:test';
import assert from 'node:assert/strict';
import {wallPosterSupport,wallPosterVertices,createWallPosterMesh} from '../js/city_wall_posters.js';
import {syncCampaignDecorations} from '../js/city_campaign_renderer.js';

test('tilted paper stays flat on every wall, inside the available solid band',()=>{
  for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const height of [.29,.42,1.64])for(const angle of [-Math.PI/9,0,Math.PI/9]){
    const original={kind:'street-graffiti',surface:'wall',rotation:yaw,position:{x:8,y:12,z:2.3},width:.86,height},
      support=wallPosterSupport(original,1,angle),vertices=wallPosterVertices(support);
    assert.equal(original.paper,undefined);assert.notEqual(support.position,original.position);
    for(let i=0;i<vertices.length;i+=3){
      const dx=vertices[i]-support.position.x,dy=vertices[i+2]-support.position.y;
      assert(Math.abs(dx*Math.sin(yaw)+dy*Math.cos(yaw)-.012)<1e-9,'all corners share the outward paper plane');
      assert(Math.abs(dx*Math.cos(yaw)-dy*Math.sin(yaw))<=support.width/2);
      assert(Math.abs(vertices[i+1]-support.position.z)<=support.height/2);
    }
    assert.equal(vertices[4]===vertices[1],angle===0,'bottom edge tilts with the sheet');
  }
});

test('automatic tilt is stable, varies both ways and survives a save',()=>{
  const support={kind:'street-graffiti',surface:'wall',position:{x:0,y:0,z:1},width:2,height:1};
  const angles=Array.from({length:24},(_,i)=>wallPosterSupport(support,i).paper.angle);
  assert(angles.some(a=>a<0));assert(angles.some(a=>a>0));assert(new Set(angles).size>5);
  assert.deepEqual(wallPosterSupport(support,19),wallPosterSupport(support,19));
  assert.deepEqual(JSON.parse(JSON.stringify(wallPosterSupport(support,19))).paper,wallPosterSupport(support,19).paper);
});

class Geometry{
  constructor(){this.attributes={};}
  setAttribute(key,value){this.attributes[key]=value;}
  setIndex(value){this.index=value;}
  computeVertexNormals(){}
}
class Material{constructor(options){Object.assign(this,options);this.color={setScalar:value=>{this.nightFactor=value;}};}}
class Mesh{constructor(geometry,material){this.geometry=geometry;this.material=material;this.userData={};this.position={set:(...p)=>{this.xyz=p;}};}}
class Group{constructor(){this.children=[];this.userData={};this.position={set:(...p)=>{this.xyz=p;}};this.rotation={};}add(mesh){this.children.push(mesh);}}
const THREE={BufferGeometry:Geometry,Float32BufferAttribute:class{constructor(array){this.array=array;}},Mesh,MeshLambertMaterial:Material,DoubleSide:2,Group,CanvasTexture:class{constructor(image){this.image=image;}}};

test('paper receives scene lighting and renders over transparent wall paint',()=>{
  const support=wallPosterSupport({kind:'street-graffiti',surface:'wall',position:{x:0,y:0,z:1},width:1,height:1});
  const mesh=createWallPosterMesh(THREE,{},support);
  assert(mesh.material instanceof Material);assert.equal(mesh.material.depthWrite,false);
  assert(mesh.renderOrder>30);assert.equal(mesh.material.emissive,undefined);
  assert.equal(mesh.geometry.attributes.position.array.length,12);
});

test('campaign paper renders its saved candidate portrait and name above graffiti',()=>{
  const prior=globalThis.document,colors=[],text=[];
  globalThis.document={createElement:()=>({getContext(){return new Proxy({canvas:{width:512,height:256},
    fillRect(){colors.push(this.fillStyle);},fillText(value){text.push(String(value));},measureText:value=>({width:String(value).length*12}),getImageData:()=>({data:new Uint8ClampedArray(512*256*4)})},
    {get:(target,key)=>key in target?target[key]:()=>{}});}})};
  try{
    const d={kind:'poster',candidateId:4,candidateName:'Ana Silva',partyNumber:23,candidateSkinColor:'#9b6c42',candidateClothingColor:'#3570ad',flag:{background:'#265448',foreground:'#fff4cf'},buildingId:2,
      support:wallPosterSupport({kind:'street-graffiti',surface:'wall',buildingId:2,side:3,rotation:-Math.PI/2,position:{x:7.975,y:10,z:1},width:1,height:1})},
      entity={id:12,x:7.975,y:10,properties:{campaignDecoration:d}},building={width:4,depth:4,entity:{x:8,y:8},units:[]},
      renderer={scene:{add(){}},cityDevelopment:{city:{world:{width:32,height:32,getTile:()=>0},society:{citizen:()=>null},building:()=>building}}};
    syncCampaignDecorations(renderer,THREE,[entity],{daylight:.3});
    const group=renderer.campaignMeshes.get(entity.id);assert.equal(group.visible,true);assert.deepEqual(group.xyz,[0,0,0]);
    assert.equal(group.renderOrder,31);assert.equal(group.children[0].renderOrder,31);
    assert(colors.includes('#9b6c42'));assert(colors.includes('#3570ad'));assert(text.some(value=>value.includes('Ana Silva')));
    building.entity.destroyed=true;syncCampaignDecorations(renderer,THREE,[entity],{});assert.equal(group.visible,false);
  }finally{globalThis.document=prior;}
});
