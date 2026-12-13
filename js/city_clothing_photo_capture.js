const photoHosts=new WeakMap();
const WIDTH=256,HEIGHT=192;

/** Bind graphics outside the simulation state and photograph only the view
 * whose terrain, buildings and citizens have already been prepared. */
export function bindClothingPhotoCapture(renderer,THREE,city,camera){
  if(!city||!renderer?.scene||!camera)return;
  let host=photoHosts.get(city);
  if(!host){host={};photoHosts.set(city,host);}
  Object.assign(host,{renderer,THREE,camera,capturedAt:city.minute,x:camera.isPerspectiveCamera?camera.position.x:renderer.camX,y:camera.isPerspectiveCamera?camera.position.z:renderer.camY});
}
export function captureClothingCityPhoto(city){
  const host=city&&photoHosts.get(city);
  if(!host||typeof document==='undefined')return null;
  const {renderer,THREE}=host,gpu=renderer.renderer;
  if(!gpu?.readRenderTargetPixels)return null;
  const camera=host.camera.clone();
  const aspect=WIDTH/HEIGHT;
  if(camera.isPerspectiveCamera){
    if(camera.aspect<aspect)camera.fov=2*Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect/aspect)*180/Math.PI;
    camera.aspect=aspect;camera.updateProjectionMatrix();
  }else if(camera.isOrthographicCamera){
    const centerX=(camera.left+camera.right)/2,centerY=(camera.top+camera.bottom)/2,originalWidth=camera.right-camera.left,originalHeight=camera.top-camera.bottom;
    const height=Math.min(originalHeight,originalWidth/aspect),width=height*aspect;
    camera.left=centerX-width/2;camera.right=centerX+width/2;camera.bottom=centerY-height/2;camera.top=centerY+height/2;camera.updateProjectionMatrix();
  }
  const target=new THREE.WebGLRenderTarget(WIDTH,HEIGHT,{depthBuffer:true});target.texture.colorSpace=THREE.SRGBColorSpace;
  const previous={target:gpu.getRenderTarget(),cubeFace:gpu.getActiveCubeFace(),mipmap:gpu.getActiveMipmapLevel(),
    viewport:gpu.getViewport(new THREE.Vector4()),scissor:gpu.getScissor(new THREE.Vector4()),scissorTest:gpu.getScissorTest(),
    autoClear:gpu.autoClear,toneMapping:gpu.toneMapping,exposure:gpu.toneMappingExposure,
    shadowAutoUpdate:gpu.shadowMap.autoUpdate,shadowNeedsUpdate:gpu.shadowMap.needsUpdate};
  try{
    gpu.autoClear=true;gpu.shadowMap.autoUpdate=false;gpu.shadowMap.needsUpdate=false;
    gpu.setRenderTarget(target);gpu.setViewport(0,0,WIDTH,HEIGHT);gpu.setScissorTest(false);gpu.render(renderer.scene,camera);
    const pixels=new Uint8Array(WIDTH*HEIGHT*4);gpu.readRenderTargetPixels(target,0,0,WIDTH,HEIGHT,pixels);
    const canvas=document.createElement('canvas');canvas.width=WIDTH;canvas.height=HEIGHT;
    const context=canvas.getContext('2d'),image=context.createImageData(WIDTH,HEIGHT),stride=WIDTH*4;
    for(let y=0;y<HEIGHT;y++)image.data.set(pixels.subarray((HEIGHT-y-1)*stride,(HEIGHT-y)*stride),y*stride);
    context.putImageData(image,0,0);
    const x=Number.isFinite(host.x)?host.x:camera.position.x,y=Number.isFinite(host.y)?host.y:camera.position.z,cityName=String(city.municipalIdentity?.name||'Cidade');
    const nearest=(city.buildings||[]).filter(b=>!b.entity?.destroyed&&b.entity).reduce((found,b)=>{const distance=Math.hypot(b.entity.x-x,b.entity.y-y);return !found||distance<found.distance?{building:b,distance}:found;},null);
    const label=nearest&&nearest.distance<12?String(nearest.building.entity.properties?.name||cityName):cityName;
    return {kind:'city-scene',dataURL:canvas.toDataURL('image/png'),width:WIDTH,height:HEIGHT,capturedAt:host.capturedAt,cityName,title:label,place:{x,y,label}};
  }finally{
    gpu.setRenderTarget(previous.target,previous.cubeFace,previous.mipmap);gpu.setViewport(previous.viewport);
    gpu.setScissor(previous.scissor);gpu.setScissorTest(previous.scissorTest);gpu.autoClear=previous.autoClear;
    gpu.toneMapping=previous.toneMapping;gpu.toneMappingExposure=previous.exposure;
    gpu.shadowMap.autoUpdate=previous.shadowAutoUpdate;gpu.shadowMap.needsUpdate=previous.shadowNeedsUpdate;target.dispose();
  }
}
