import test from 'node:test';
import assert from 'node:assert/strict';
import {CityCitizenModels} from '../js/city_citizen_models.js';

class Attribute{constructor(array,itemSize){this.array=array;this.itemSize=itemSize;}}
class Geometry{constructor(){this.attributes={};this.userData={};}setAttribute(name,value){this.attributes[name]=value;}computeBoundingSphere(){}}
function surface(positions,canonical){
  const g=new Geometry();
  for(const [name,values]of Object.entries({position:positions,citizenBodyPos:canonical,normal:[0,1,0],weightMorph:[.1,.2,.3],weightNormalLinear:[.01,.02,.03],weightNormalQuadratic:[.001,.002,.003]}))g.setAttribute(name,new Attribute(new Float32Array(values),3));
  return g;
}

test('combined cloth packs its selector without losing canonical coordinates or morph normals',()=>{
  const models=Object.create(CityCitizenModels.prototype);
  models.THREE={BufferGeometry:Geometry,BufferAttribute:Attribute};models.combinedSurfaces=new WeakMap();
  const body=surface([1,2,3],[.1,.2,.3]),clothes=surface([4,5,6],[.4,.5,.6]),combined=models.combinedCitizenSurface(body,clothes);
  assert.equal(models.combinedCitizenSurface(body,clothes),combined);
  assert.equal(combined.attributes.citizenBodyPos.itemSize,4);
  assert.deepEqual(combined.attributes.citizenBodyPos.array,new Float32Array([.1,.2,.3,0,.4,.5,.6,1]));
  assert.equal(combined.attributes.citizenSurfaceType,undefined);
  for(const name of ['position','normal','weightMorph','weightNormalLinear','weightNormalQuadratic'])assert.deepEqual(combined.attributes[name].array,new Float32Array([...body.attributes[name].array,...clothes.attributes[name].array]));
});

test('cloth weight shader corrects lighting together with its animated volume',()=>{
  const models=Object.create(CityCitizenModels.prototype);models.THREE={InstancedBufferAttribute:Attribute};
  const material=models.enableWeightMorph({}),shader={vertexShader:['#include <common>','#include <beginnormal_vertex>','#include <begin_vertex>'].join(String.fromCharCode(10)),fragmentShader:['#include <common>','#include <color_fragment>'].join(String.fromCharCode(10))};
  material.onBeforeCompile(shader);
  assert(shader.vertexShader.includes('transformed += instanceFat.x * weightMorph'));
  assert(shader.vertexShader.includes('objectNormal = normalize(objectNormal + instanceFat.x * weightNormalLinear + instanceFat.x * instanceFat.x * weightNormalQuadratic)'));
});
