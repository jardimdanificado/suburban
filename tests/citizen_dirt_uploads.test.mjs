import test from 'node:test';
import assert from 'node:assert/strict';
import {CityCitizenModels} from '../js/city_citizen_models.js';

test('citizen dirt attributes only request uploads when their float values change',()=>{
 const attribute=()=>({array:new Float32Array(4)}),mesh={geometry:{attributes:{instanceDirt:attribute(),instanceDirtZoneA:attribute(),instanceDirtZoneB:attribute()}},userData:{}};
 const models=Object.create(CityCitizenModels.prototype),color={r:.2,g:.4,b:.6},zones={feet:10,legs:20,arms:5,head:2,seat:3,back:4,side:6,torso:8};
 models.setInstanceDirt(mesh,0,color,.25,zones);
 assert.equal(mesh.userData.instanceDirtDirty,true);
 models.flushInstanceDirt(mesh);
 for(const attribute of Object.values(mesh.geometry.attributes))assert.equal(attribute.needsUpdate,true);
 assert.equal(mesh.userData.instanceDirtDirty,false);
 for(const attribute of Object.values(mesh.geometry.attributes))attribute.needsUpdate=false;

 models.setInstanceDirt(mesh,0,color,.25,zones);
 assert.equal(mesh.userData.instanceDirtDirty,false);
 for(const attribute of Object.values(mesh.geometry.attributes))assert.equal(attribute.needsUpdate,false);

 models.setInstanceDirt(mesh,0,color,.25,{...zones,feet:11});
 assert.equal(mesh.userData.instanceDirtDirty,true);
 assert.equal(mesh.geometry.attributes.instanceDirtZoneA.array[0],Math.fround((11+20*1.3)/150));

 const withAlt={geometry:{attributes:{instanceDirt:attribute(),instanceDirtAlt:attribute(),instanceDirtZoneA:attribute(),instanceDirtZoneB:attribute()}},userData:{}};
 models.setInstanceDirt(withAlt,0,color,.4,zones,{r:.9,g:.1,b:.2},.45);
 assert.equal(withAlt.userData.instanceDirtDirty,true);
 models.flushInstanceDirt(withAlt);
 assert.equal(withAlt.geometry.attributes.instanceDirtAlt.needsUpdate,true);
 withAlt.geometry.attributes.instanceDirtAlt.needsUpdate=false;
 models.setInstanceDirt(withAlt,0,color,.4,zones,{r:.9,g:.1,b:.2},.45);
 assert.equal(withAlt.userData.instanceDirtDirty,false);
 models.setInstanceDirt(withAlt,0,color,.4,zones,{r:.1,g:.8,b:.3},.45);
 assert.equal(withAlt.userData.instanceDirtDirty,true);

 const shader={vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>'};
 models.applyPixelDirtShader(shader);
 assert.match(shader.vertexShader,/instanceDirtAlt/);
 assert.match(shader.fragmentShader,/vec3 washRgb/);
 assert.match(shader.fragmentShader,/vec3 speckRgb/);
});
