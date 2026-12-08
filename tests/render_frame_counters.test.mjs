import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../js/renderer_3d.js',import.meta.url),'utf8');
const signature='  render(world, entities, time, dt, simSpeed = 1.0, visionCreature = null, visualizedGroupId = null) {';
const preamble=source.slice(source.indexOf(signature),source.indexOf('    this.mapWidth=world.width;',source.indexOf(signature)));
const presentation=source.slice(source.indexOf('  presentPixels() {'),source.indexOf('\n  setMobilePerformanceMode('));
const Frame=new Function(`return class {${preamble}}${presentation}}`)();
function fixture(){
  const renderer={info:{autoReset:true,render:{calls:19,triangles:42},resets:0,reset(){this.resets++;this.render={calls:0,triangles:0};}},
    setRenderTarget(){},render(scene){if(this.info.autoReset)this.info.reset();this.info.render.calls+=scene.calls;this.info.render.triangles+=scene.triangles;}};
  const view=new Frame();Object.assign(view,{width:800,height:600,renderer,profileFrame:false,pixelPresentationEnabled:true,presentationScene:{calls:1,triangles:2},postCamera:{}});
  return {renderer,view};
}
test('one logical frame counts scene, effects, post processing and presentation and resets next frame',()=>{
  const {view,renderer}=fixture();view.render({});
  renderer.render({calls:3,triangles:6});renderer.render({calls:740,triangles:1455776});renderer.render({calls:1,triangles:2});view.presentPixels();
  assert.deepEqual(renderer.info.render,{calls:745,triangles:1455786});assert.equal(renderer.info.resets,1);
  view.render({});renderer.render({calls:20,triangles:100});view.presentPixels();
  assert.deepEqual(renderer.info.render,{calls:21,triangles:102});assert.equal(renderer.info.resets,2);
});
test('single-pass and invalid frames preserve their intended counter boundaries',()=>{
  const {view,renderer}=fixture();view.pixelPresentationEnabled=false;view.render({});renderer.render({calls:5,triangles:12});view.presentPixels();
  assert.deepEqual(renderer.info.render,{calls:5,triangles:12});assert.equal(renderer.info.resets,1);
  view.width=0;view.render({});assert.equal(renderer.info.resets,1);
});
