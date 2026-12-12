import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CityNature,PLANT_SPECIES} from '../js/city_nature.js';

function fixture(species='licuala_palm'){
 const city={structureRevision:0,world:{},economy:{produced:{madeira:0},buySeeds(){}},log:()=>({id:1})},nature=new CityNature(city);
 const tree={id:1,species,x:2,y:2,stage:'mature',entity:{properties:{species,render:{}}}};
 nature.plants.set(1,tree);nature.tiles.set('2,2',tree);
 const worker={id:2,entity:{x:2.5,y:2.5,properties:{name:'Trabalhador'}},skills:{agriculture:0}};
 return {city,nature,tree,worker,building:{id:3,door:{x:2.5,y:2.5}}};
}

test('fan palms cannot be harvested or selected for timber, including saved cut jobs',()=>{
 const {city,nature,tree,worker,building}=fixture();assert.equal(PLANT_SPECIES.licuala_palm.wood,0);
 assert.equal(nature.forestryTree(building),undefined);
 assert.equal(nature.harvest(building,tree,worker),false);assert(nature.plants.has(tree.id));assert(!tree.entity.destroyed);assert.equal(city.economy.produced.madeira,0);
 worker.forestryJob={buildingId:building.id,treeId:tree.id,x:2.5,y:2.5,stage:'cut',labor:100};
 assert.equal(nature.forestryWork(building,worker),false);assert.equal(worker.forestryJob,null);assert(nature.plants.has(tree.id));
});

test('timber palms still produce their configured wood',()=>{
 const {city,nature,tree,worker,building}=fixture('coconut_palm');
 assert(nature.harvest(building,tree,worker));assert.equal(city.economy.produced.madeira,PLANT_SPECIES.coconut_palm.wood);assert(tree.entity.destroyed);assert(!nature.plants.has(tree.id));
});

// Execute the renderer's actual palm branch with matrices that capture instance transforms.
const source=readFileSync(new URL('../js/renderer_3d.js',import.meta.url),'utf8');
const branch=source.slice(source.indexOf("else if(e.properties.species==='traveller_palm'&&travellerPalmCount<this.maxInstances){"),source.indexOf('else if (isTree && !isPine && !isPalm'));
const render=new Function('e','r','mMatrix','scaleMatrix','getTreeVisualScale',`let palmCount=0,fanPalmCount=0,palmFrondCount=0,travellerPalmCount=0;const surfaceH=2,isPalm=true;if(false){} ${branch}`);
class Matrix{
 makeRotationY(){this.scale=[1,1,1];return this;}
 makeScale(...scale){this.scale=scale;return this;}
 multiply(matrix){this.scale=matrix.scale.slice();return this;}
 setPosition(...position){this.position=position;return this;}
}
function transforms(species){
 const captured={},mesh=key=>({setMatrixAt(index,matrix){captured[key]={scale:matrix.scale.slice(),position:matrix.position.slice()};}});
 const renderer={maxInstances:10,instTravellerPalms:mesh('traveller'),instPalmTrunks:mesh('trunk'),instFanPalmFronds:mesh('fan'),instPalmFronds:mesh('fronds')};
 const entity={x:4,y:5,properties:{species,cityPlant:{form:PLANT_SPECIES[species].form}}};
 render.call(renderer,entity,{size:1},new Matrix(),new Matrix(),()=>1);return captured;
}
test('fan palms have a short basal stem and broad fans near ground; tall palms retain height',()=>{
 const low=transforms('licuala_palm'),coconut=transforms('coconut_palm'),traveller=transforms('traveller_palm');
 assert(low.trunk.scale[1]*4.05<.4);assert(low.fan.position[1]+low.fan.scale[1]*4.56-2<1.1);
 assert(low.fan.position[1]+low.fan.scale[1]*3.05>=2);assert.equal(low.fan.scale[0],1);assert.equal(low.fan.scale[2],1);
 assert(Math.abs(low.fan.position[1]+low.fan.scale[1]*3.05-(2+low.trunk.scale[1]*4.05))<.01);
 assert.deepEqual(coconut.trunk.scale,[1,1,1]);assert.deepEqual(coconut.fronds.scale,[1,1,1]);assert.deepEqual(traveller.traveller.scale,[1,1,1]);assert.equal(traveller.fan,undefined);assert.equal(traveller.trunk,undefined);
});

class TestAttribute{
 constructor(array,itemSize){this.array=new Float32Array(array);this.itemSize=itemSize;this.count=this.array.length/itemSize;}
 getX(index){return this.array[index*this.itemSize];}
 getY(index){return this.array[index*this.itemSize+1];}
}
class TestGeometry{
 constructor(){this.attributes={};}
 setAttribute(name,attribute){this.attributes[name]=attribute;return this;}
 getAttribute(name){return this.attributes[name];}
 setIndex(index){this.index=index;return this;}
 computeVertexNormals(){return this;}
 rotateY(){return this;}
 translate(){return this;}
}
function rendererBuilder(name,nextName){
 const start=source.indexOf(`function ${name}(`),end=source.indexOf(`function ${nextName}(`,start);
 assert.ok(start>=0&&end>start,`${name} exists in renderer`);
 const code=source.slice(start,end);
 class Shape{moveTo(x,y){this.points=[[x,y]];}lineTo(x,y){this.points.push([x,y]);}quadraticCurveTo(_x,_y,x,y){this.points.push([x,y]);}}
 class ShapeGeometry extends TestGeometry{
   constructor(shape){super();const points=shape.points,positions=[];for(let i=1;i<points.length-1;i++)for(const point of [points[0],points[i],points[i+1]])positions.push(point[0],point[1],0);this.setAttribute('position',new TestAttribute(positions,3));}
 }
 class TubeGeometry extends TestGeometry{
   constructor(){super();this.setAttribute('position',new TestAttribute([0,0,0,1,0,0,0,1,0],3));this.setAttribute('uv',new TestAttribute([0,0,1,0,0,1],2));}
 }
 const THREE={BufferGeometry:TestGeometry,Float32BufferAttribute:TestAttribute,Shape,ShapeGeometry,CatmullRomCurve3:class{},TubeGeometry,Vector3:class{}};
 const merge=(geometries)=>{const merged=new TestGeometry(),positions=[],uvs=[];for(const geometry of geometries){positions.push(...geometry.getAttribute('position').array);uvs.push(...geometry.getAttribute('uv').array);}merged.setAttribute('position',new TestAttribute(positions,3));merged.setAttribute('uv',new TestAttribute(uvs,2));return merged;};
 return new Function('THREE','mergeBufferGeometries',`${code};return ${name};`)(THREE,merge)();
}
test('coconut pinnate and fan crowns carry aligned UVs inside the shared leaf atlas strip',()=>{
 for(const [name,next]of [['createPalmFrondsGeometry','createBananaLeavesGeometry'],['createFanPalmFrondsGeometry','createMonsteraLeavesGeometry']]){
   const geometry=rendererBuilder(name,next),positions=geometry.getAttribute('position'),uv=geometry.getAttribute('uv');
   assert.ok(positions&&uv,name);assert.equal(uv.count,positions.count,name);
   for(let vertex=0;vertex<uv.count;vertex++){
     const across=uv.getX(vertex),along=uv.getY(vertex);
     assert.ok(across>=.355&&across<=.640,`${name} u=${across}`);
     assert.ok(along>=0&&along<=1,`${name} v=${along}`);
   }
 }
});
test('banana leaves carry vertex-aligned atlas UVs instead of sampling the bark edge',()=>{
 const start=source.indexOf('function createBananaLeavesGeometry('),end=source.indexOf('function createBananaBunchGeometry(',start);
 assert.ok(start>=0&&end>start);
 class Geometry extends TestGeometry{setIndex(index){this.index=index;return this;}}
 const THREE={BufferGeometry:Geometry,Float32BufferAttribute:TestAttribute};
 const build=new Function('THREE',`${source.slice(start,end)};return createBananaLeavesGeometry;`)(THREE);
 const geometry=build(),position=geometry.getAttribute('position'),uv=geometry.getAttribute('uv');
 assert.equal(uv.count,position.count);
 for(let vertex=0;vertex<uv.count;vertex++){
   assert.ok(uv.getX(vertex)>=.355&&uv.getX(vertex)<=.640);
   assert.ok(uv.getY(vertex)>=0&&uv.getY(vertex)<=1);
 }
});
