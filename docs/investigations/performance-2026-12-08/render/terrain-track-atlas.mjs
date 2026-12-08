// Descriptor/call proof for TerrainTracks. No WebGL, GPU time or actual VRAM measured.
import assert from 'node:assert/strict';
import {TerrainTracks} from '../../../../js/terrain_tracks.js';

function fixture(isWebGL2, size, maxTextureSize = 16384) {
  const allocations = [], clears = [], draws = [];
  class Attribute {
    constructor(array, size) { this.array = array; this.itemSize = size; }
    setUsage() { return this; }
    setXYZW(i,...values) { this.array.set(values,i*4); }
    setXY(i,...values) { this.array.set(values,i*2); }
  }
  class Geometry {
    constructor() { this.attributes = {}; }
    setAttribute(k,v) { this.attributes[k] = v; }
    getAttribute(k) { return this.attributes[k]; }
    setIndex() {}
  }
  class RenderTarget {
    constructor(width,height,options) {
      Object.assign(this,{width,height,options,texture:{},disposed:false}); allocations.push(this);
    }
    clone() { return new RenderTarget(this.width,this.height,{...this.options}); }
    dispose() { this.disposed = true; }
  }
  const THREE = { WebGLRenderTarget:RenderTarget, RedFormat:'RedFormat', RGBAFormat:'RGBAFormat',
    NearestFilter:'NearestFilter', InstancedBufferGeometry:Geometry, Float32BufferAttribute:Attribute,
    InstancedBufferAttribute:Attribute, Mesh:class{constructor(geometry){this.geometry=geometry;}},
    Color:class{}, DynamicDrawUsage:35048 };
  let current = null;
  const renderer = {capabilities:{maxTextureSize,isWebGL2},shadowMap:{},autoClear:true,
    getRenderTarget:()=>current,setRenderTarget(value){current=value;},getClearColor:()=>({clone:()=>({})}),
    getClearAlpha:()=>1,setClearColor(){},clear(){clears.push(current);},render(){draws.push(current);}};
  const tracker = Object.create(TerrainTracks.prototype), empty = {};
  Object.assign(tracker,{THREE,empty,uniforms:{terrainTrackMap:{value:empty},terrainPermanentTrackMap:{value:empty},
    terrainPaintMap:{value:empty},terrainTrackTime:{value:0},terrainTrackWorldSize:{value:{set(){}}},terrainTrackTexel:{value:{set(){}}}},
    paintScene:{add(){}},paintMaterial:{},camera:{}});
  const world = {width:size,height:size};
  // The exact production update entry point with paused time and no entities.
  tracker.update(renderer,world,[],0);
  const allocatedWhilePaused = allocations.length;
  assert.equal(allocatedWhilePaused,2);
  assert.equal(clears.length,2);
  tracker.update(renderer,world,[],0);
  assert.equal(allocations.length,2,'same world reuses existing targets');
  const payload = target => target.width*target.height*(target.options.format===THREE.RedFormat?1:4);
  const initialColorBytes = allocations.reduce((n,target)=>n+payload(target),0);
  tracker.paintPaint(renderer,[{x:2,z:2,width:.1,length:.22,angle:0,kind:1,paintColor:0xff0000,paintLoad:.5}]);
  assert.equal(allocations.length,3);
  assert.equal(draws.length,1);
  const afterFirstPaintColorBytes = allocations.reduce((n,target)=>n+payload(target),0);
  const result = {isWebGL2,mapSize:size,maxTextureSize,allocatedWhilePaused,targets:allocations.map(target=>({width:target.width,
    height:target.height,format:target.options.format||'RGBAFormat (default)',depthBuffer:target.options.depthBuffer,
    stencilBuffer:target.options.stencilBuffer,colorBytes:payload(target)})),initialColorBytes,afterFirstPaintColorBytes,
    clearCalls:clears.length,paintDrawCalls:draws.length};
  tracker.clear(); assert(allocations.every(target=>target.disposed));
  return result;
}
console.log(JSON.stringify({scope:'Production target descriptors and calls with a fake WebGL renderer. Color payload calculation assumes standard UnsignedByte RGBA8/R8. Actual driver allocation, FPS and GPU time not measured.',
  environment:{node:process.version},cases:[fixture(true,128),fixture(true,256),fixture(false,128),fixture(true,128,2048)]},null,2));
