// Exercise real presentPixels method ordering. The WebGLInfo autoReset contract
// is modeled explicitly; this probe does not invoke Three.js or a GPU.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const source=readFileSync(new URL('../../../../js/renderer_3d.js',import.meta.url),'utf8');
const app=readFileSync(new URL('../../../../app.js',import.meta.url),'utf8');
const method=source.slice(source.indexOf('  presentPixels() {'),source.indexOf('\n  setMobilePerformanceMode('));
assert(method.includes('this.renderer.render(this.presentationScene, this.postCamera)'));
assert(!/info\.autoReset\s*=/.test(source));
assert(!/info\.autoReset\s*=/.test(app));
assert(source.indexOf('this.presentPixels();')>source.lastIndexOf('this.renderer.render(this.scene, activeCam);'));
assert(app.indexOf('drawCalls:renderer3D.renderer.info.render.calls')>app.indexOf('renderer.profileFrame=profiling;renderer.render('));
const Presenter=new Function(`return class {${method}}`)();
const gl={TRIANGLES:4,LINES:1,LINE_STRIP:3,LINE_LOOP:2,POINTS:0};
let makeInfo=()=>({autoReset:true,render:{frame:0,calls:0,triangles:0,lines:0,points:0},
  reset(){this.render.calls=this.render.triangles=this.render.lines=this.render.points=0;},
  update(vertices){this.render.calls++;this.render.triangles+=vertices/3;}}),threeVerification=null;
if(process.argv[2]){
  const three=readFileSync(process.argv[2],'utf8'),marker=three.indexOf('geometries:0,textures:0');
  assert(marker>=0,'expected minified Three.js WebGLInfo declaration');
  const start=three.lastIndexOf('function ',marker),brace=three.indexOf('{',start);
  let depth=1,end=brace+1;for(;depth&&end<three.length;end++){if(three[end]==='{')depth++;if(three[end]==='}')depth--;}
  const infoSource=three.slice(start,end);
  assert(infoSource.includes('autoReset:!0'));
  const resetMatch=three.match(/this\.info\.autoReset===!0&&this\.info\.reset\(\)/);
  assert(resetMatch,'WebGLRenderer invokes per-render reset');
  makeInfo=new Function('gl',`return (${infoSource})(gl)`);
  threeVerification={path:process.argv[2],url:'https://esm.sh/three@0.160.0/es2022/three.mjs',
    sha256:createHash('sha256').update(three).digest('hex'),webGLInfoSource:infoSource,rendererResetExpression:resetMatch[0]};
}
function run(autoReset,presentation){
  const calls=[];
  const renderer={info:makeInfo(gl),setRenderTarget(){},
    render(scene){
      this.info.render.frame++;if(this.info.autoReset)this.info.reset();
      calls.push(scene.name);
      for(let i=0;i<scene.calls;i++)this.info.update(i?0:scene.triangles*3,gl.TRIANGLES,1);
    }};
  renderer.info.autoReset=autoReset;
  const view=new Presenter();
  Object.assign(view,{renderer,pixelPresentationEnabled:presentation,
    presentationScene:{name:'presentation',calls:1,triangles:2},postCamera:{}});
  renderer.render({name:'city (synthetic counts)',calls:740,triangles:1455776});
  const counts=()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles});
  const beforePresentation=counts();
  view.presentPixels();
  return {autoReset,presentation,passes:calls,beforePresentation,reportedAfterPresentation:counts()};
}
const cases=[run(true,true),run(false,true),run(true,false)];
assert.deepEqual(cases[0].reportedAfterPresentation,{calls:1,triangles:2});
assert.deepEqual(cases[1].reportedAfterPresentation,{calls:741,triangles:1455778});
console.log(JSON.stringify({scope:'Source-path assertions and real presentPixels method with a renderer stub. If supplied as argv[2], actual minified Three.js WebGLInfo is executed and per-render reset expression verified. City counts are synthetic. Does not measure GPU latency or FPS.',threeVerification,cases},null,2));
