import test from 'node:test';
import assert from 'node:assert/strict';
import {bindClothingPhotoCapture,captureClothingCityPhoto} from '../js/city_clothing_photo_capture.js';

function fixture(){
  const originalDocument=globalThis.document;let capturedPixels,disposed=false;
  globalThis.document={createElement:()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8Array(w*h*4)}),putImageData:image=>{capturedPixels=image.data;}}),toDataURL:()=>`data:image/png;base64,aW1hZ2U=`})};
  class Vector4{copy(v){Object.assign(this,v);return this;}}
  class Target{constructor(width,height){Object.assign(this,{width,height,texture:{}});}dispose(){disposed=true;}}
  const target={name:'previous'},viewport={x:2,y:3,z:5,w:7},scissor={x:11,y:13,z:17,w:19},camera={isPerspectiveCamera:true,aspect:2,fov:60,position:{x:10,z:20},updateProjectionMatrix(){this.updated=true;},clone(){return {...this,position:{...this.position}};}};
  const gpu={target,viewport,scissor,scissorTest:true,autoClear:false,toneMapping:9,toneMappingExposure:.7,shadowMap:{autoUpdate:true,needsUpdate:true},
    getRenderTarget(){return this.target;},getActiveCubeFace:()=>2,getActiveMipmapLevel:()=>3,getViewport(v){return v.copy(this.viewport);},getScissor(v){return v.copy(this.scissor);},getScissorTest(){return this.scissorTest;},
    setRenderTarget(value){this.target=value;},setViewport(...args){this.viewport=args.length===1?args[0]:{x:args[0],y:args[1],z:args[2],w:args[3]};},setScissor(value){this.scissor=value;},setScissorTest(value){this.scissorTest=value;},
    render(scene,photoCamera){this.lastScene=scene;this.photoCamera=photoCamera;},readRenderTargetPixels(target,x,y,w,h,pixels){pixels.fill(0);pixels[0]=21;pixels[(h-1)*w*4]=73;}};
  const scene={name:'live city'},renderer={renderer:gpu,scene,camX:0,camY:4},city={minute:2345,municipalIdentity:{name:'Subúrbio'},buildings:[{entity:{x:10,y:20,properties:{name:'Praça central'}}}]},THREE={Vector4,WebGLRenderTarget:Target,SRGBColorSpace:'srgb'};
  bindClothingPhotoCapture(renderer,THREE,city,camera);
  return {city,gpu,camera,renderer,THREE,scene,target,viewport,scissor,get disposed(){return disposed;},get capturedPixels(){return capturedPixels;},restore(){if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;}};
}
test('city garment photograph renders the real scene, flips pixels and restores GPU state',()=>{
  const f=fixture();try{
    const photo=captureClothingCityPhoto(f.city);
    assert.equal(f.gpu.lastScene,f.scene);assert.notEqual(f.gpu.photoCamera,f.camera);assert.equal(f.gpu.photoCamera.aspect,256/192);assert.equal(f.camera.aspect,2);
    assert.equal(f.capturedPixels[0],73);assert.equal(f.capturedPixels[(192-1)*256*4],21);
    assert.equal(photo.kind,'city-scene');assert.equal(photo.width,256);assert.equal(photo.height,192);assert.equal(photo.capturedAt,2345);assert.equal(photo.place.x,10);assert.equal(photo.place.y,20);assert.equal(photo.title,'Praça central');
    assert.equal(f.gpu.target,f.target);assert.deepEqual({...f.gpu.viewport},f.viewport);assert.deepEqual({...f.gpu.scissor},f.scissor);assert.equal(f.gpu.scissorTest,true);assert.equal(f.gpu.autoClear,false);assert.equal(f.gpu.toneMapping,9);assert.equal(f.gpu.toneMappingExposure,.7);assert.deepEqual(f.gpu.shadowMap,{autoUpdate:true,needsUpdate:true});assert(f.disposed);
  }finally{f.restore();}
});
test('failed photograph releases its render target and preserves the live renderer',()=>{
  const f=fixture();try{f.gpu.render=()=>{throw Error('capture failed');};assert.throws(()=>captureClothingCityPhoto(f.city),/capture failed/);assert.equal(f.gpu.target,f.target);assert.deepEqual({...f.gpu.viewport},f.viewport);assert.equal(f.gpu.scissorTest,true);assert.equal(f.gpu.autoClear,false);assert(f.disposed);}finally{f.restore();}
  assert.equal(captureClothingCityPhoto({}),null);
});
test('portrait viewports crop within the prepared view and capture correct camera metadata',()=>{
  const f=fixture();try{
    f.camera.aspect=.75;f.city.minute=3000;bindClothingPhotoCapture(f.renderer,f.THREE,f.city,f.camera);
    const photo=captureClothingCityPhoto(f.city);assert.equal(photo.capturedAt,3000);assert.equal(f.gpu.photoCamera.aspect,256/192);assert(f.gpu.photoCamera.fov<f.camera.fov,'wider photo crops vertically instead of revealing unseen terrain');
    const oldHorizontal=Math.tan(f.camera.fov*Math.PI/360)*f.camera.aspect,newHorizontal=Math.tan(f.gpu.photoCamera.fov*Math.PI/360)*f.gpu.photoCamera.aspect;assert(Math.abs(oldHorizontal-newHorizontal)<1e-10);
    Object.assign(f.camera,{isPerspectiveCamera:false,isOrthographicCamera:true,left:-2,right:2,top:5,bottom:-5});
    bindClothingPhotoCapture(f.renderer,f.THREE,f.city,f.camera);const orthographic=captureClothingCityPhoto(f.city);
    assert.equal(orthographic.place.x,0);assert.equal(orthographic.place.y,4);assert.equal(f.gpu.photoCamera.left,-2);assert.equal(f.gpu.photoCamera.right,2);assert.equal(f.gpu.photoCamera.top,1.5);assert.equal(f.gpu.photoCamera.bottom,-1.5);assert.equal(f.camera.top,5);
  }finally{f.restore();}
});
