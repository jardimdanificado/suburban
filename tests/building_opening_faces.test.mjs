import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createBuildingOpeningFaces,updateBuildingOpeningFaces} from '../js/city_building_openings.js';
import {CITY_FLOOR_HEIGHT} from '../js/city_building_geometry.js';
import {applyInteriorCutaway} from '../js/city_interior_view.js';

class Attribute{constructor(values,itemSize){this.array=Float32Array.from(values);this.itemSize=itemSize;this.count=this.array.length/itemSize;}}
class Geometry{constructor(){this.attributes={};}setAttribute(name,value){this.attributes[name]=value;return this;}computeBoundingSphere(){this.hasBounds=true;}}
class Color{
 constructor(hex){this.setHex(hex);}
 setHex(hex){const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;this.r=linear((hex>>16&255)/255);this.g=linear((hex>>8&255)/255);this.b=linear((hex&255)/255);return this;}
 lerp(other,t){for(const channel of ['r','g','b'])this[channel]+=(other[channel]-this[channel])*t;return this;}
}
class Material{constructor(options){Object.assign(this,{transparent:false,opacity:1,depthWrite:true},options);this.color=new Color(options.color);}}
class Mesh{constructor(geometry,material){Object.assign(this,{geometry,material,userData:{},visible:true});}}
const THREE={BufferGeometry:Geometry,Float32BufferAttribute:Attribute,MeshBasicMaterial:Material,Mesh,Color,DoubleSide:2};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} differs from ${b}`);
const closeColor=(a,b)=>{for(const channel of ['r','g','b'])close(a[channel],b[channel]);};
function bounds(mesh,face){
 const a=mesh.geometry.attributes.position.array.slice(face*18,(face+1)*18),axes=[[],[],[]];
 for(let i=0;i<a.length;i++)axes[i%3].push(a[i]);
 return axes.map(values=>[Math.min(...values),Math.max(...values)]);
}

test('one opaque mesh closes facade windows and doors on all four sides',()=>{
 const faces=createBuildingOpeningFaces(THREE,[{units:[{x:2,y:3,z:1}],facadeMask:15,openingMask:5,doorMask:10}]);
 assert.equal(faces.geometry.attributes.position.count,120);
 assert.equal(faces.material.transparent,false);assert.equal(faces.material.opacity,1);assert.equal(faces.material.depthWrite,true);
 assert.equal(faces.material.side,THREE.DoubleSide);assert.equal(faces.material.toneMapped,false);
 assert.equal(faces.material.vertexColors,true);
 assert.equal(faces.userData.skipStaticMerge,true);assert.equal(faces.geometry.hasBounds,true);
 const [back,front,left,right]=[0,5,10,15].map(i=>bounds(faces,i));
 close(back[0][0],2.33);close(back[0][1],2.67);close(back[2][0],3.12);close(back[2][1],3.12);
 close(back[1][0],CITY_FLOOR_HEIGHT+.56);close(back[1][1],CITY_FLOOR_HEIGHT+1.36);
 close(front[0][0],2.28);close(front[0][1],2.72);close(front[2][0],3.84);
 close(front[1][0],CITY_FLOOR_HEIGHT);close(front[1][1],CITY_FLOOR_HEIGHT+1.45);
 close(left[0][0],2.12);close(left[2][1]-left[2][0],.34);
 close(right[0][0],2.84);close(right[2][1]-right[2][0],.44);
 for(const [start,axis,outer,inner] of [[0,2,3,3.12],[5,2,4,3.84],[10,0,2,2.12],[15,0,3,2.84]]){
  for(let face=1;face<=4;face++){
   const limits=bounds(faces,start+face)[axis];
   close(limits[0],Math.min(outer,inner));close(limits[1],Math.max(outer,inner));
  }
 }
 const color=faces.geometry.attributes.color;
 assert.equal(color.count,faces.geometry.attributes.position.count);
 assert.ok(color.array[0]>color.array[6],'back darkens toward the header');
 assert.ok(color.array[18]>color.array[0],'front reveal is brighter than the recessed back');
 close(bounds(faces,9)[1][0],CITY_FLOOR_HEIGHT+.002);
});

test('interior doorways and sides without actual facade openings remain untouched',()=>{
 assert.equal(createBuildingOpeningFaces(THREE,[{units:[{x:0,y:0,z:0}],facadeMask:1,openingMask:8,doorMask:6}]),null);
 assert.equal(createBuildingOpeningFaces(THREE,[]),null);
 const faces=createBuildingOpeningFaces(THREE,[{units:[{x:0,y:0,z:0}],facadeMask:5,openingMask:1,doorMask:12}]);
 assert.equal(faces.geometry.attributes.position.count,60,'one window and one exterior door; the interior door is excluded');
});

test('opening faces change from dark charcoal to warm yellow without replacing geometry or material',()=>{
 const faces=createBuildingOpeningFaces(THREE,[{units:[{x:0,y:0,z:0}],facadeMask:1,openingMask:1,doorMask:0}]),geometry=faces.geometry,material=faces.material;
 const setTime=(hour,minute=0)=>updateBuildingOpeningFaces(faces,{clock:{hour,minute}});
 const day=new Color(0x26323a),night=new Color(0xffd45c),twilight=new Color(0x26323a).lerp(night,.5),colors=geometry.attributes.color;
 setTime(12);closeColor(material.color,day);
 setTime(0);closeColor(material.color,night);
 setTime(6,15);closeColor(material.color,twilight);
 setTime(18,15);closeColor(material.color,twilight);
 setTime(12);closeColor(material.color,day);
 assert.equal(faces.geometry,geometry);assert.equal(faces.material,material);
 assert.equal(geometry.attributes.color,colors);
 updateBuildingOpeningFaces(null,{clock:{hour:0}});
});

// Ray/triangle intersection checks what an oblique camera can see through an opening.
function hitsSurface(mesh,origin,direction){
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
 const values=mesh.geometry.attributes.position.array;
 for(let i=0;i<values.length;i+=9){
  const a=Array.from(values.slice(i,i+3)),b=Array.from(values.slice(i+3,i+6)),c=Array.from(values.slice(i+6,i+9));
  const edge1=sub(b,a),edge2=sub(c,a),p=cross(direction,edge2),det=dot(edge1,p);
  if(Math.abs(det)<1e-8)continue;
  const t=sub(origin,a),u=dot(t,p)/det;if(u<0||u>1)continue;
  const q=cross(t,edge1),v=dot(direction,q)/det;if(v<0||u+v>1)continue;
  if(dot(edge2,q)/det>0)return true;
 }
 return false;
}

test('recess backs and reveals block frontal and oblique sightlines on every facade',()=>{
 for(const door of [false,true])for(const [bit,dx,dz] of [[1,0,-1],[2,0,1],[4,-1,0],[8,1,0]]){
  const mesh=createBuildingOpeningFaces(THREE,[{units:[{x:0,y:0,z:0}],facadeMask:bit,openingMask:door?0:bit,doorMask:door?bit:0}]);
  const halfWidth=door?.22:.17,low=door?0:.56,high=door?1.45:1.36;
  for(const along of [-halfWidth+.005,0,halfWidth-.005])for(const height of [low+.01,(low+high)/2,high-.01]){
   for(const slope of [-2,0,2])for(const tilt of [-1,0,1]){
    const crossing=[.5+dx*.5+(dx?0:along),height,.5+dz*.5+(dx?along:0)];
    const direction=[-dx+(dx?0:slope),tilt,-dz+(dx?slope:0)],origin=crossing.map((v,i)=>v-direction[i]*.3);
    assert.ok(hitsSurface(mesh,origin,direction),`unblocked ${door?'door':'window'}, facade ${bit}, ${along}, ${height}, ${slope}, ${tilt}`);
   }
  }
 }
});

test('facade panels inherit exterior-door visibility in cutaway mode',()=>{
 const group={userData:{cellMeshes:[],exteriorDoorFrames:{visible:true}}};
 const context={Matrix4:class{},Vector3:class{}};
 applyInteriorCutaway(context,group,1);assert.equal(group.userData.exteriorDoorFrames.visible,false);
 applyInteriorCutaway(context,group,null);assert.equal(group.userData.exteriorDoorFrames.visible,true);
 const source=readFileSync(new URL('../js/city_renderer_3d.js',import.meta.url),'utf8');
 assert.match(source,/exteriorDoorFrames\.add\(openingFaces\)/);
 assert.match(source,/updateBuildingOpeningFaces\(group\.userData\.openingFaces,world\)/);
});
