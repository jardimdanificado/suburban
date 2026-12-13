import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {parseCitizenOBJ,CityCitizenModels} from '../js/city_citizen_models.js';
import {fittedTopSurface} from '../js/city_citizen_tops.js';
import {fittedDressSurface} from '../js/city_citizen_skirts.js';
import {clothingPanelUV} from '../js/city_clothing_uv.js';

const idle=fs.readFile(new URL('../data/animals/humano/idle/0.obj',import.meta.url),'utf8').then(parseCitizenOBJ);
const sourceFor=positions=>({attributes:{position:{array:positions,itemSize:3}}});
const panelAt=(uv,triangle)=>Math.floor(uv[triangle*6]*3);

test('clothing atlas separates chest, back and sleeves with a sampling gutter',async()=>{
  for(const piece of ['camiseta','camisa','regata','vestido']){
    const surface=piece==='vestido'?fittedDressSurface(await idle,piece):fittedTopSurface(await idle,piece),positions=surface.positions,uv=clothingPanelUV(sourceFor(positions)),panels=new Set();
    assert.equal(uv.length,positions.length/3*2);
    for(let at=0;at<positions.length;at+=9){
      const triangle=at/9,panel=panelAt(uv,triangle);panels.add(panel);
      for(let corner=0;corner<3;corner++){
        const u=uv[(triangle*3+corner)*2],v=uv[(triangle*3+corner)*2+1];
        assert.equal(Math.floor(u*3),panel,'a triangle never crosses atlas columns');
        assert(u*3-panel>=4/256-1e-6&&u*3-panel<=1-4/256+1e-6);
        assert(Number.isFinite(v)&&v>=4/256-1e-6&&v<=1-4/256+1e-6);
      }
    }
    assert(panels.has(0)&&panels.has(1),`${piece}: distinct front and back`);
    assert.equal(panels.has(2),piece!=='regata',`${piece}: only sleeved cuts have sleeve graphics`);
  }
});

test('back graphics face the viewer and canonical coordinates fix placement through motion',async()=>{
  const canonical=fittedTopSurface(await idle,'camisa').positions,source=sourceFor(canonical),uv=clothingPanelUV(source);
  const deformed=Float32Array.from(canonical,(value,i)=>value+(i%3===0?Math.sin(i)*2:i%3===1?3:-1));
  const animated=sourceFor(deformed);animated.attributes.citizenBodyPos={array:canonical,itemSize:3};
  assert.equal(clothingPanelUV(animated),uv,'poses sharing immutable canonical coordinates reuse one UV buffer');
  const separate=sourceFor(deformed);separate.attributes.citizenBodyPos={array:canonical.slice(),itemSize:3};
  assert.notEqual(clothingPanelUV(separate),uv,'a different canonical buffer owns a separate cache entry');
  assert.deepEqual(clothingPanelUV(separate),uv,'identical cuts retain the same placement');
  // A flat panel with normal facing +z maps x forward; the reversed back
  // panel mirrors x so its graphic reads correctly when seen from behind.
  const box=new Float32Array([-1,0,1,1,0,1,1,2,1,-1,0,-1,1,2,-1,1,0,-1]);
  const flatUV=clothingPanelUV(sourceFor(box));
  assert.equal(panelAt(flatUV,0),0);assert.equal(panelAt(flatUV,1),1);
  assert(flatUV[0]<flatUV[2]);assert(flatUV[6]>flatUV[10]);
  const packed=new Float32Array(canonical.length/3*4);
  for(let i=0;i<canonical.length/3;i++){packed.set(canonical.subarray(i*3,i*3+3),i*4);packed[i*4+3]=99;}
  animated.attributes.citizenBodyPos={array:packed,itemSize:4};
  assert.deepEqual(clothingPanelUV(animated),uv,'canonical position packing does not affect UV');
});

test('atlas geometry shares source buffers and disposes only its own UV',async()=>{
  class Attribute{constructor(array,itemSize){this.array=array;this.itemSize=itemSize;}}
  class Geometry{constructor(){this.attributes={};this.listeners={};}setAttribute(name,value){this.attributes[name]=value;return this;}deleteAttribute(name){delete this.attributes[name];}setIndex(value){this.index=value;}addEventListener(type,callback){this.listeners[type]=callback;}dispose(){this.disposed=true;this.listeners.dispose?.();}}
  const positions=fittedTopSurface(await idle,'camiseta').positions,source=new Geometry();
  source.setAttribute('position',new Attribute(positions,3));source.setAttribute('normal',new Attribute(new Float32Array(positions.length),3));source.boundingSphere={radius:1};
  const model={THREE:{BufferGeometry:Geometry,Float32BufferAttribute:Attribute}},convert=CityCitizenModels.prototype.clothingPrintGeometry;
  const atlas=convert.call(model,source);
  assert.equal(convert.call(model,source),atlas);
  assert.equal(atlas.attributes.position,source.attributes.position);
  assert.equal(atlas.attributes.normal,source.attributes.normal);
  assert.equal(atlas.boundingSphere,source.boundingSphere);
  assert.equal(source.attributes.uv,undefined,'legacy geometry remains unchanged');
  assert.equal(atlas.attributes.uv.itemSize,2,'no new shader attribute');
  source.dispose();
  assert(atlas.disposed);assert.equal(atlas.attributes.position,undefined);assert(atlas.attributes.uv);
  assert(source.attributes.position,'borrowed source buffers remain owned by the source');
});
