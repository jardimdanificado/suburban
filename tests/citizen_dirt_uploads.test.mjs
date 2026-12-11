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
 assert.match(shader.vertexShader,/instanceDirtPacked/);
 assert.match(shader.vertexShader,/instanceDirtZones/);
 assert.match(shader.vertexShader,/decodeCitizenChannels/);
 assert.match(shader.fragmentShader,/vec3 washRgb/);
 assert.match(shader.fragmentShader,/vec3 speckRgb/);
});

test('packed citizen dirt keeps color and zone inputs within six-bit channel precision',()=>{
 const packed=()=>({array:new Float32Array(2),itemSize:2}),mesh={geometry:{attributes:{instanceDirtPacked:packed(),instanceDirtZones:packed()}},userData:{}};
 const models=Object.create(CityCitizenModels.prototype),color={r:.2,g:.4,b:.6},alt={r:.9,g:.1,b:.3},zones={feet:10,legs:20,arms:5,head:2,seat:3,back:4,side:6,torso:8};
 models.setInstanceDirt(mesh,0,color,.25,zones,alt,.45);
 const decode=value=>{const channels=[];for(let shift=262144;shift>=1;shift/=64){channels.push(Math.floor(value/shift));value%=shift;}return channels.map(channel=>channel/63);};
 const primary=decode(mesh.geometry.attributes.instanceDirtPacked.array[0]),alternate=decode(mesh.geometry.attributes.instanceDirtPacked.array[1]);
 const zoneA=decode(mesh.geometry.attributes.instanceDirtZones.array[0]),zoneB=decode(mesh.geometry.attributes.instanceDirtZones.array[1]);
 for(const [actual,expected] of [[primary[0],color.r],[primary[1],color.g],[primary[2],color.b],[primary[3],.25],[alternate[0],alt.r],[alternate[1],alt.g],[alternate[2],alt.b],[alternate[3],.45]])assert(Math.abs(actual-expected)<=1/63);
 assert(Math.abs(zoneA[0]-(10+20*1.3)/150)<=1/63);assert(Math.abs(zoneA[1]-5/60)<=1/63);assert(Math.abs(zoneA[2]-2/60)<=1/63);assert(Math.abs(zoneA[3]-3/60)<=1/63);
 assert(Math.abs(zoneB[0]-4/60)<=1/63);assert(Math.abs(zoneB[1]-6/60)<=1/63);assert(Math.abs(zoneB[2]-8/70)<=1/63);assert(Math.abs(zoneB[3]-.105)<=1/63);
 models.flushInstanceDirt(mesh);
 assert.equal(mesh.geometry.attributes.instanceDirtPacked.needsUpdate,true);assert.equal(mesh.geometry.attributes.instanceDirtZones.needsUpdate,true);
});

test('citizen body fat and print selection share one instanced attribute',()=>{
 const models=Object.create(CityCitizenModels.prototype),attribute={array:new Float32Array(4),itemSize:2},mesh={geometry:{attributes:{instanceFat:attribute}},userData:{}};
 models.setInstanceFat(mesh,1,{fat:.75});models.setInstancePattern(mesh,1,'folhagem');
 assert.equal(attribute.array[2],.75);assert.equal(attribute.array[3],2);
 assert.equal(mesh.userData.instanceFatDirty,true);
 assert.equal(mesh.userData.instancePatternDirty,true);
 models.flushInstanceFatPattern(mesh);
 assert.equal(attribute.needsUpdate,true);
 assert.equal(mesh.userData.instanceFatDirty,false);assert.equal(mesh.userData.instancePatternDirty,false);
});

test('citizen dirt shader keeps garment grime off the head and lowers light-dirt speck density',()=>{
 const models=Object.create(CityCitizenModels.prototype);
 const shader={vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>'};
 models.applyPixelDirtShader(shader);
 assert.match(shader.fragmentShader,/garmentMask\s*=.*smoothstep\(0\.76,\s*0\.84,\s*y\)/);
 assert.match(shader.fragmentShader,/0\.08 \+ vCitizenDirt\.a \* 0\.72/);
});
