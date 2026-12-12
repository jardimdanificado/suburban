import test from 'node:test';
import assert from 'node:assert/strict';
import {addBuildingRoof} from '../js/city_building_roof.js';

class BufferAttribute{
  constructor(array,itemSize){this.array=array;this.itemSize=itemSize;this.count=array.length/itemSize;}
}
class BufferGeometry{
  constructor(){this.attributes={};}
  setAttribute(name,attribute){this.attributes[name]=attribute;}
  computeVertexNormals(){
    const positions=this.attributes.position.array,normals=new Float32Array(positions.length);
    for(let i=0;i<positions.length;i+=9){
      const ax=positions[i],ay=positions[i+1],az=positions[i+2],
        bx=positions[i+3],by=positions[i+4],bz=positions[i+5],
        cx=positions[i+6],cy=positions[i+7],cz=positions[i+8],
        abx=bx-ax,aby=by-ay,abz=bz-az,acx=cx-ax,acy=cy-ay,acz=cz-az,
        nx=aby*acz-abz*acy,ny=abz*acx-abx*acz,nz=abx*acy-aby*acx,length=Math.hypot(nx,ny,nz)||1;
      for(let vertex=0;vertex<3;vertex++)normals.set([nx/length,ny/length,nz/length],i+vertex*3);
    }
    this.attributes.normal=new BufferAttribute(normals,3);
  }
  computeBoundingBox(){
    const a=this.attributes.position.array,min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    for(let i=0;i<a.length;i+=3)for(let axis=0;axis<3;axis++){min[axis]=Math.min(min[axis],a[i+axis]);max[axis]=Math.max(max[axis],a[i+axis]);}
    this.boundingBox={min:{x:min[0],y:min[1],z:min[2]},max:{x:max[0],y:max[1],z:max[2]}};
  }
  computeBoundingSphere(){this.boundingSphere={};}
}
class Mesh{
  constructor(geometry,material){this.geometry=geometry;this.material=material;this.position={};}
}
class Group{
  constructor(){this.children=[];}
  add(child){this.children.push(child);}
}
const THREE={BufferGeometry,Float32BufferAttribute:BufferAttribute,Mesh};

function roof(width,depth,kind,baseY=0,opts={}){
  const facade=new Group(),material={id:'roof',disposed:false,dispose(){this.disposed=true;}},wallMaterial=opts.wallMaterial||{id:'wall'},building={width,depth};
  const mesh=addBuildingRoof(THREE,facade,building,material,kind,baseY,opts);
  return {facade,material,wallMaterial,mesh,geometry:mesh?.geometry};
}
function vertices(geometry){return Array.from(geometry.attributes.position.array);}
function bounds(geometry){geometry.computeBoundingBox();return geometry.boundingBox;}
function near(actual,expected,epsilon=1e-5){assert(Math.abs(actual-expected)<=epsilon,`${actual} differs from ${expected}`);}
function triangleNormalsPointUp(geometry,allowVertical=false){
  const p=geometry.attributes.position.array,n=geometry.attributes.normal.array;
  for(let i=0;i<p.length;i+=9){
    const ab=[p[i+3]-p[i],p[i+4]-p[i+1],p[i+5]-p[i+2]],ac=[p[i+6]-p[i],p[i+7]-p[i+1],p[i+8]-p[i+2]],
      ny=ab[2]*ac[0]-ab[0]*ac[2];
    assert(allowVertical?ny>=-1e-8:ny>0,'roof face winding must point out/up');
    for(let j=0;j<9;j++)assert(Number.isFinite(n[i+j]));
  }
}

test('gable follows its ridge axis, proportional pitch and overhang',()=>{
  const alongX=roof(8,2,'gable',3,{roofAxis:'x',roofPitch:.5,roofOverhang:.2});
  assert(alongX.mesh);near(bounds(alongX.geometry).min.x,-.2);near(bounds(alongX.geometry).max.x,8.2);
  near(bounds(alongX.geometry).min.z,-.2);near(bounds(alongX.geometry).max.z,2.2);
  near(bounds(alongX.geometry).min.y,2.9);near(bounds(alongX.geometry).max.y,3.5);
  triangleNormalsPointUp(alongX.geometry,true);
  assert.equal(alongX.facade.children.length,2,'roof planes and gable walls are separate meshes');

  const alongZ=roof(2,8,'gable',3,{roofAxis:'z',roofPitch:.5,roofOverhang:.2});
  near(bounds(alongZ.geometry).min.y,2.9);near(bounds(alongZ.geometry).max.y,3.5);
  assert(vertices(alongZ.geometry).some((_,i,a)=>i%3===0&&a[i]===1&&a[i+1]===3.5),'the ridge is across x and runs along z');
});

test('gable defaults its ridge along the longer local lot axis',()=>{
  const wide=roof(8,2,'gable',0,{roofPitch:.4,roofOverhang:0});
  assert(vertices(wide.geometry).some((_,i,a)=>i%3===0&&a[i]===0&&a[i+1]===.4));
  const deep=roof(2,8,'gable',0,{roofPitch:.4,roofOverhang:0});
  assert(vertices(deep.geometry).some((_,i,a)=>i%3===0&&a[i]===1&&a[i+1]===.4&&a[i+2]===0));
});

test('a z-running ridge closes at the gable-end facades, not the long eaves',()=>{
 const result=roof(6,4,'gable',1,{roofAxis:'z',roofPitch:.5,roofOverhang:0}),geometry=result.facade.children[1].geometry;
 const p=vertices(geometry),triangles=[];
 for(let i=0;i<p.length;i+=9)triangles.push([[p[i],p[i+1],p[i+2]],[p[i+3],p[i+4],p[i+5]],[p[i+6],p[i+7],p[i+8]]]);
 const isVerticalFace=triangle=>{
  const ys=triangle.map(point=>point[1]);return Math.max(...ys)-Math.min(...ys)>.1;
 };
 assert(triangles.some(triangle=>triangle.every(point=>Math.abs(point[2])<1e-6)&&isVerticalFace(triangle)),'the near gable is closed');
 assert(triangles.some(triangle=>triangle.every(point=>Math.abs(point[2]-4)<1e-6)&&isVerticalFace(triangle)),'the far gable is closed');
 assert(!triangles.some(triangle=>triangle.every(point=>Math.abs(point[0])<1e-6)&&isVerticalFace(triangle)),'the long eave stays open as an eave');
 assert(!triangles.some(triangle=>triangle.every(point=>Math.abs(point[0]-6)<1e-6)&&isVerticalFace(triangle)),'the opposite long eave stays open');
});

test('rectangular hip has a longitudinal ridge and triangular end hips',()=>{
  const {geometry}=roof(8,2,'hip',3,{roofPitch:.5,roofOverhang:.2});
  const box=bounds(geometry),v=vertices(geometry);near(box.min.y,2.9);near(box.max.y,3.5);
  assert(v.some((_,i,a)=>i%3===0&&Math.abs(a[i]-1)<1e-5&&Math.abs(a[i+1]-3.5)<1e-5),'hip ridge starts half a span from the end');
  assert(v.some((_,i,a)=>i%3===0&&Math.abs(a[i]-7)<1e-5&&Math.abs(a[i+1]-3.5)<1e-5),'hip ridge ends half a span from the other end');
  triangleNormalsPointUp(geometry);
  const forcedShortAxis=roof(2,8,'hip',0,{roofAxis:'x',roofPitch:.5,roofOverhang:.1});
  assert(vertices(forcedShortAxis.geometry).every(Number.isFinite),'a short requested ridge axis still yields a closed non-inverted hip');
});

test('square hip closes to one peak without degenerate triangles',()=>{
  const {geometry}=roof(3,3,'hip',1,{roofPitch:.6,roofOverhang:.1});
  near(bounds(geometry).max.y,1+.6*1.5);
  triangleNormalsPointUp(geometry);
  assert.equal(geometry.attributes.position.array.length/9,4);
});

test('gable ends use facade material independently from roof planes',()=>{
  const wallMaterial={id:'facade'},result=roof(6,4,'gable',1,{roofAxis:'z',roofOverhang:0,wallMaterial});
  assert.equal(result.facade.children.length,2);
  assert.equal(result.facade.children[0].material,result.material);
  assert.equal(result.facade.children[1].material,wallMaterial);
  const wallGeometry=result.facade.children[1].geometry,endBounds=wallGeometry.boundingBox,uv=wallGeometry.attributes.uv.array;
  near(endBounds.min.z,0);near(endBounds.max.z,4);
  const verticalCoordinates=Array.from({length:uv.length/2},(_,index)=>uv[index*2+1]);
  assert(Math.max(...verticalCoordinates)-Math.min(...verticalCoordinates)>.5,'gable facade texture spans from eave to ridge');
});

test('mansard has a lower break line and a second hip roof with a ridge',()=>{
  const {geometry}=roof(8,4,'mansard',2,{roofAxis:'x',roofPitch:.6,roofOverhang:.1});
  const box=bounds(geometry);near(box.min.y,1.94);near(box.max.y,2+.6*.45+.6*.35*1.65);
  const ys=new Set(vertices(geometry).filter((_,i)=>i%3===1).map(y=>+y.toFixed(5)));
  assert(ys.has(2+.6*.45),'lower roof planes terminate at a visible break');
  assert(ys.has(+box.max.y.toFixed(5)),'upper roof planes rise to a ridge');
  triangleNormalsPointUp(geometry);
});

test('shed has an explicit high edge and uses pitch in game units',()=>{
  const {geometry}=roof(6,2,'shed',4,{roofAxis:'x',roofPitch:.5,roofOverhang:.2});
  const box=bounds(geometry);near(box.min.y,3.9);near(box.max.y,5.1);
  triangleNormalsPointUp(geometry);
});

test('flat roofs preserve renderer-owned slabs and never dispose a shared material',()=>{
  const {facade,material,mesh}=roof(4,3,'flat',2);
  assert.equal(mesh,null);assert.equal(facade.children.length,0);assert.equal(material.disposed,false);
});

test('roof sections cover only declared bodies and can carry separate roof types',()=>{
  const sections=[
    {x:0,y:0,width:2,depth:6,kind:'gable',axis:'x',pitch:.5,overhang:.1},
    {x:4,y:0,width:2,depth:6,kind:'hip',axis:'x',pitch:.35,overhang:.1,baseY:.3}
  ];
  const {geometry}=roof(6,6,'flat',3,{roofSections:sections});
  const p=vertices(geometry),triangles=[];
  for(let i=0;i<p.length;i+=9)triangles.push([p[i],p[i+3],p[i+6]]);
  assert(triangles.every(xs=>{const center=xs.reduce((a,b)=>a+b,0)/3;return center<=2.001||center>=3.999;}),'the courtyard gap stays uncovered');
  assert(p.every(Number.isFinite));triangleNormalsPointUp(geometry,true);
  assert(p.some((_,i,a)=>i%3===1&&Math.abs(a[i]-3.265)<1e-5),'section-specific vertical offset is applied');
});

test('section-local y maps to building depth z; flat sections remain separate from the global slab',()=>{
  const {geometry}=roof(6,8,'gable',2,{roofSections:[{x:1,y:3,width:2,depth:1,kind:'flat'}]});
  const box=bounds(geometry);near(box.min.x,1);near(box.max.x,3);near(box.min.z,3);near(box.max.z,4);near(box.min.y,2.015);
});

test('invalid section kinds and nonpositive dimensions add no geometry',()=>{
  const {facade,material,mesh}=roof(4,4,'gable',0,{roofSections:[
    {x:0,y:0,width:0,depth:2,kind:'gable'},
    {x:2,y:2,width:1,depth:1,kind:'not-a-roof'}
  ]});
  assert.equal(mesh,null);assert.equal(facade.children.length,0);assert.equal(material.disposed,false);
});
