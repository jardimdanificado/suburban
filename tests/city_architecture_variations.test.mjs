import test from 'node:test';
import assert from 'node:assert/strict';
import {amsterdamTownhouseBays,amsterdamTownhouseRoofSections,architectureGalleryPlan,dutchFacadeCourses,resolveDutchGableForm} from '../js/city_architecture_variations.js';

test('Dutch context presets resolve to the corresponding gable families',()=>{
 assert.equal(resolveDutchGableForm({dutchForm:'context_gable',architectureContext:'amsterdam'},0),'stepped');
 assert.equal(resolveDutchGableForm({dutchForm:'context_gable',architectureContext:'new_amsterdam'},0),'curved');
 assert.equal(resolveDutchGableForm({dutchForm:'context_gable',architectureContext:'new_amsterdam'},1),'stepped');
 assert.equal(resolveDutchGableForm({dutchForm:'neck'},0),'neck');
});

test('Dutch gallery plan joins front and side passages on every storey',()=>{
 const plan=architectureGalleryPlan(4,3,2,.5,1.8);
 assert.equal(plan.length,2);
 assert.deepEqual(plan.map(level=>level.faces.map(face=>face.side)),[
  ['front','left','right'],
  ['front','left','right'],
 ]);
 assert.deepEqual(plan[0].faces.map(({width,depth,x,z})=>({width,depth,x,z})),[
  {width:4,depth:.5,x:2,z:3.25},
  {width:.5,depth:3.5,x:-.25,z:1.75},
  {width:.5,depth:3.5,x:4.25,z:1.75},
 ]);
 assert.equal(plan[0].deckY,.06);
 assert.equal(plan[1].deckY,1.86);
 assert.equal(plan[0].coverY,1.72);
 assert.equal(plan[1].coverY,3.52);
 assert.equal(new Set(plan[0].posts.map(({x,z})=>`${x.toFixed(2)}:${z.toFixed(2)}`)).size,plan[0].posts.length);
 assert.ok(plan.every(level=>!Object.hasOwn(level,'units')),'gallery detail must not create rooms');
});

test('Amsterdam frontage becomes narrow attached houses, each with its own gabled roof',()=>{
 const bays=amsterdamTownhouseBays(7.2),sections=amsterdamTownhouseRoofSections(7.2,4,.58);
 assert.equal(bays.length,2);
 assert.deepEqual(bays.map(({x,width})=>[x,width]),[[0,3.6],[3.6,3.6]]);
 assert.equal(sections.length,2);
 assert(sections.every(section=>section.kind==='gable'&&section.axis==='z'&&section.width<=3.6));
 assert.deepEqual(amsterdamTownhouseBays(0),[]);
});

test('New Amsterdam wood and brick facades produce distinct repeatable wall courses',()=>{
 const wood=dutchFacadeCourses(4,3,2,'wood_siding'),brick=dutchFacadeCourses(4,3,2,'brick');
 assert(wood.length>0&&brick.length>0);
 assert.notDeepEqual(wood,brick);
 assert(wood.every(line=>line.kind==='horizontal'&&line.y>0&&line.y<3.6));
 assert(brick.some(line=>line.kind==='joint'));
 assert.deepEqual(dutchFacadeCourses(4,3,2,'unknown'),[]);
});
