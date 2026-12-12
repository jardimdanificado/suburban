import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {cargoCrateSurface,crateGeometry,cargoCrateMaterial,CARGO_CRATE_DIMENSIONS} from '../js/city_cargo_crate.js';
import {CARGO_CRATE_SOURCE} from '../js/city_cargo_crate_data.js';

function bounds(values){
  return [0,1,2].map(axis=>{
    const coordinates=values.filter((_,i)=>i%3===axis);
    return [Math.min(...coordinates),Math.max(...coordinates)];
  });
}
const close=(actual,expected,message)=>assert(Math.abs(actual-expected)<1e-6,`${message}: ${actual} != ${expected}`);

test('generated crate matches all source OBJ faces and UVs with its base on the requested support',async()=>{
  const source=await readFile(new URL('../data/models/caixa_minima50_OBJ/caixa_minima50.obj',import.meta.url),'utf8');
  const vertices=[],normals=[],uvs=[],expectedPositions=[],expectedRawPositions=[],expectedNormals=[],expectedUVs=[];
  for(const line of source.split(/\r?\n/)){
    const [kind,...fields]=line.trim().split(/\s+/);
    if(kind==='v')vertices.push(fields.map(Number));
    if(kind==='vn')normals.push(fields.map(Number));
    if(kind==='vt')uvs.push(fields.map(Number));
    if(kind==='f')for(const field of fields){
      const [v,vt,vn]=field.split('/').map(Number);
      const p=vertices[v-1];expectedPositions.push(p[0],p[1]-.001,p[2]);expectedRawPositions.push(...p);expectedUVs.push(...uvs[vt-1]);expectedNormals.push(...normals[vn-1]);
    }
  }
  assert.deepEqual(CARGO_CRATE_SOURCE.positions,expectedRawPositions);
  assert.deepEqual(CARGO_CRATE_SOURCE.normals,expectedNormals.map(value=>value===0?0:value));
  assert.deepEqual(CARGO_CRATE_SOURCE.uvs,expectedUVs);
  const surface=cargoCrateSurface({width:.612,depth:.412,height:.3205});
  assert.equal(surface.positions.length/9,50);
  assert.deepEqual(surface.positions,new Float32Array(expectedPositions));
  assert.deepEqual(surface.uvs,new Float32Array(expectedUVs));
  assert(surface.colors.every(value=>value===1));
  const fitted=cargoCrateSurface({x:1.1,y:.5625,z:-.57,width:.56,depth:.58,height:.22});
  const fittedBounds=bounds(fitted.positions);
  for(const [axis,expected]of [[0,[.82,1.38]],[1,[.5625,.7825]],[2,[-.86,-.28]]])
    for(let edge=0;edge<2;edge++)close(fittedBounds[axis][edge],expected[edge],`${axis}/${edge}`);
  const defaults=bounds(cargoCrateSurface().positions);
  close(defaults[0][1]-defaults[0][0],CARGO_CRATE_DIMENSIONS.width,'default width');
  close(defaults[1][0],0,'default base');close(defaults[1][1],CARGO_CRATE_DIMENSIONS.height,'default height');
  close(defaults[2][1]-defaults[2][0],CARGO_CRATE_DIMENSIONS.depth,'default depth');
});

test('nonuniform crate fitting transforms and renormalizes source normals',()=>{
  const original=cargoCrateSurface({width:.612,depth:.412,height:.3205});
  const fitted=cargoCrateSurface({width:1.224,depth:.206,height:.3205});
  for(let i=0;i<fitted.normals.length;i+=3){
    const expected=[original.normals[i]/2,original.normals[i+1],original.normals[i+2]*2];
    const length=Math.hypot(...expected);
    for(let axis=0;axis<3;axis++)close(fitted.normals[i+axis],expected[axis]/length,`normal ${i}/${axis}`);
  }
});

test('crate buffer geometry preserves texture coordinates alongside source surface attributes',()=>{
  class BufferGeometry{constructor(){this.attributes={};}setAttribute(name,value){this.attributes[name]=value;}computeBoundingSphere(){this.bounded=true;}}
  class Float32BufferAttribute{constructor(array,itemSize){Object.assign(this,{array,itemSize});}}
  const geometry=crateGeometry({BufferGeometry,Float32BufferAttribute},{y:.23});
  assert.equal(geometry.attributes.position.array.length,450);
  assert.equal(geometry.attributes.uv.array.length,300);
  assert.equal(geometry.attributes.uv.itemSize,2);
  assert.equal(geometry.attributes.normal.itemSize,3);
  assert(geometry.bounded);close(bounds(geometry.attributes.position.array)[1][0],.23,'geometry base');
});

test('crate materials share original textures but retain independent material state',()=>{
  const requests=[];
  class TextureLoader{load(url){requests.push(url);return {url,colorSpace:'linear'};}}
  class Material{constructor(options){Object.assign(this,options);}}
  const THREE={TextureLoader,MeshStandardMaterial:Material,DoubleSide:2,SRGBColorSpace:'srgb'};
  const first=cargoCrateMaterial(THREE),second=cargoCrateMaterial(THREE);
  assert.notEqual(first,second);assert.equal(first.map,second.map);assert.equal(first.normalMap,second.normalMap);
  assert.equal(requests.length,2);
  assert(requests[0].endsWith('/data/models/caixa_minima50_OBJ/caixa_minima50_albedo.png'));
  assert(requests[1].endsWith('/data/models/caixa_minima50_OBJ/caixa_minima50_normal.png'));
  assert.equal(first.map.colorSpace,'srgb');assert.equal(first.normalMap.colorSpace,'linear');
  assert.equal(first.color,0xffffff);assert.equal(first.side,2);assert.equal(first.alphaTest,.5);
  assert.equal(first.roughness,.8);assert.equal(first.metalness,0);assert.equal(first.alphaMap,undefined);
  cargoCrateMaterial({...THREE});assert.equal(requests.length,4,'distinct THREE contexts own their textures');
  const fallback=cargoCrateMaterial({MeshLambertMaterial:Material,DoubleSide:2});
  assert.equal(fallback.map,null);assert.equal(fallback.alphaTest,.5);assert.equal(fallback.normalMap,undefined);
});
