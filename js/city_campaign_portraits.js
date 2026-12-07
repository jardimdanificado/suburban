import {bodyFatAmount} from './city_body_metrics.js?v=citizen-access-1';
import {partyFlagCanvas} from './city_party_flags.js';
import {campaignPortraitPose} from './city_campaign_pose.js';
import {hairFrameAtWeight} from './city_hair_geometry.js';
import {headwearWorldMatrix} from './city_citizen_hair_renderer.js';

const WIDTH=132,HEIGHT=174;
function appearance(d,candidate){
  const saved=d.candidateAppearance||candidate||{},render=saved.render||saved.entity?.properties?.render||{};
  return {id:saved.id??d.candidateId,skinColor:render.color??saved.skinColor??d.candidateSkinColor??0xc78f70,
    bodyHeightCm:saved.bodyHeightCm,bodyWeightKg:saved.bodyWeightKg,bodyMetricsSeed:saved.bodyMetricsSeed,
    size:render.size??1};
}
function colorValue(color){return typeof color==='string'?parseInt(color.replace('#',''),16):color;}
function fittedGeometry(source,fat){
  const geometry=source.clone(),position=geometry.attributes.position,morph=geometry.attributes.weightMorph;
  if(morph)for(let i=0;i<position.array.length;i++)position.array[i]+=fat*morph.array[i];
  position.needsUpdate=true;geometry.computeBoundingSphere();return geometry;
}
function fitPortraitCap(THREE,models,mesh,key,fat,headFrame){
  const frame=headFrame||models.hair?.frames.get(key),bind=models.hair?.frames.get('idle:0'),anchor=models.headwearAnchors.get('idle:0:boné');
  if(frame&&bind&&anchor){
    mesh.applyMatrix4(headwearWorldMatrix(new THREE.Matrix4(),new THREE.Matrix4(),hairFrameAtWeight(frame,fat),bind,anchor));
    return;
  }
  const head=models.headAttachments?.get(key),idleHead=models.headAttachments?.get('idle:0'),idleAnchor=models.headwearAnchors.get('idle:0:boné');
  if(head&&idleHead&&idleAnchor){
    const normal=p=>new THREE.Vector3(p.x,p.y,p.z).normalize(),rotation=new THREE.Quaternion().setFromUnitVectors(normal(idleHead.normal),normal(head.normal)),
      offset=new THREE.Vector3(idleAnchor.x-idleHead.position.x,idleAnchor.y-idleHead.position.y,idleAnchor.z-idleHead.position.z).applyQuaternion(rotation),delta=head.morphDelta||[0,0,0];
    mesh.quaternion.copy(rotation);
    mesh.position.set(head.position.x+delta[0]*fat+offset.x,head.position.y+delta[1]*fat+offset.y,head.position.z+delta[2]*fat+offset.z);
  }else{
    const anchor=models.headwearAnchors.get(`${key}:boné`);if(anchor)mesh.position.set(anchor.x,anchor.y,anchor.z);
  }
}

// Use the same standing body, fitted shirt and cap as citizens in the city.
// Only copied geometry and photographic materials belong to this group.
export function createCampaignPortraitModel(THREE,models,d,candidate){
  const pose=campaignPortraitPose(d),key=`${pose.clip}:${pose.frame}`,source=models.portraitSource?.(pose.clip,pose.frame),
    outfit=source?.outfit||models.outfits.get(`${key}:camisa estampada`);
  if(!outfit){models.ensurePortraitPoseLoaded?.(pose.clip,pose.frame);return null;}
  const physical=appearance(d,candidate),fat=bodyFatAmount(physical),group=new THREE.Group();
  const print=models.artworkPrintMaterial({cacheKey:`campaign-photo:${d.partyId}:${d.partyNumber}:${JSON.stringify(d.flag)}`,
    partyFlag:d.flag,partyNumber:d.partyNumber,message:d.partyName||'',color:d.flag.foreground});
  const add=(source,color,map=null)=>{
    const mesh=new THREE.Mesh(fittedGeometry(source,fat),new THREE.MeshLambertMaterial({color:colorValue(color),map,side:THREE.DoubleSide}));
    group.add(mesh);return mesh;
  };
  add(outfit.body,physical.skinColor);add(outfit.clothes,d.flag.background,print.map);
  const cap=models.headwear.get('static:boné');
  if(cap)fitPortraitCap(THREE,models,add(cap,d.flag.background),key,fat,source?.headFrame);
  group.scale.set(physical.size,physical.size*physical.bodyHeightCm/170,physical.size);
  return group;
}
function disposePortraitModel(group){group.traverse(mesh=>{mesh.geometry?.dispose();mesh.material?.dispose();});}
function photograph(renderer,THREE,d,candidate){
  const models=renderer.cityCitizenModels,gpu=renderer.renderer,model=createCampaignPortraitModel(THREE,models,d,candidate);
  if(!model)return null;
  const scene=new THREE.Scene();scene.background=new THREE.Color(d.flag.background);scene.add(model);
  scene.add(new THREE.HemisphereLight(0xffffff,0x77736e,2));
  const light=new THREE.DirectionalLight(0xffffff,2.4);light.position.set(-2,3,4);scene.add(light);
  const bounds=new THREE.Box3().setFromObject(model),top=bounds.max.y,bottom=bounds.min.y+(top-bounds.min.y)*.36,
    center=new THREE.Vector3((bounds.min.x+bounds.max.x)/2,(top+bottom)/2,0),
    height=Math.max((top-bottom)*1.12,(bounds.max.x-bounds.min.x)*HEIGHT/WIDTH*1.1),width=height*WIDTH/HEIGHT,
    camera=new THREE.OrthographicCamera(-width/2,width/2,height/2,-height/2,.01,20);
  camera.position.set(center.x,center.y,4);camera.lookAt(center);
  const target=new THREE.WebGLRenderTarget(WIDTH,HEIGHT,{depthBuffer:true});target.texture.colorSpace=THREE.SRGBColorSpace;
  const previous={target:gpu.getRenderTarget(),cubeFace:gpu.getActiveCubeFace(),mipmap:gpu.getActiveMipmapLevel(),
    viewport:gpu.getViewport(new THREE.Vector4()),scissor:gpu.getScissor(new THREE.Vector4()),scissorTest:gpu.getScissorTest(),
    autoClear:gpu.autoClear,toneMapping:gpu.toneMapping,exposure:gpu.toneMappingExposure,
    shadowAutoUpdate:gpu.shadowMap.autoUpdate,shadowNeedsUpdate:gpu.shadowMap.needsUpdate};
  try{
    gpu.autoClear=true;gpu.toneMapping=THREE.NoToneMapping;gpu.toneMappingExposure=1;
    gpu.shadowMap.autoUpdate=false;gpu.shadowMap.needsUpdate=false;
    gpu.setRenderTarget(target);gpu.setViewport(0,0,WIDTH,HEIGHT);gpu.setScissorTest(false);gpu.render(scene,camera);
    const pixels=new Uint8Array(WIDTH*HEIGHT*4);gpu.readRenderTargetPixels(target,0,0,WIDTH,HEIGHT,pixels);
    const canvas=document.createElement('canvas');canvas.width=WIDTH;canvas.height=HEIGHT;
    const ctx=canvas.getContext('2d'),image=ctx.createImageData(WIDTH,HEIGHT),stride=WIDTH*4;
    for(let y=0;y<HEIGHT;y++)image.data.set(pixels.subarray((HEIGHT-y-1)*stride,(HEIGHT-y)*stride),y*stride);
    ctx.putImageData(image,0,0);return canvas;
  }finally{
    gpu.setRenderTarget(previous.target,previous.cubeFace,previous.mipmap);gpu.setViewport(previous.viewport);
    gpu.setScissor(previous.scissor);gpu.setScissorTest(previous.scissorTest);gpu.autoClear=previous.autoClear;
    gpu.toneMapping=previous.toneMapping;gpu.toneMappingExposure=previous.exposure;
    gpu.shadowMap.autoUpdate=previous.shadowAutoUpdate;gpu.shadowMap.needsUpdate=previous.shadowNeedsUpdate;
    target.dispose();disposePortraitModel(model);
  }
}

export function campaignPortraitKey(d,candidate){
  return JSON.stringify([appearance(d,candidate),d.partyId,d.partyNumber,d.flag,campaignPortraitPose(d)]);
}
export function campaignPortrait(renderer,THREE,d,candidate){
  if(!renderer.cityCitizenModels?.ready||!renderer.renderer?.readRenderTargetPixels)return null;
  const key=campaignPortraitKey(d,candidate);
  renderer.campaignPortraits??=new Map();renderer.activeCampaignPortraits?.add(key);
  let entry=renderer.campaignPortraits.get(key);
  if(!entry){entry={dirty:true,canvas:null,version:0};renderer.campaignPortraits.set(key,entry);
    // Flag emblems load asynchronously. Retake the photo after the shirt updates.
    partyFlagCanvas(d.flag,()=>{entry.dirty=true;});
  }
  if(entry.dirty&&(renderer.campaignPortraitBudget===undefined||renderer.campaignPortraitBudget>0)){
    const canvas=photograph(renderer,THREE,d,candidate);
    if(canvas){entry.canvas=canvas;entry.dirty=false;entry.version++;if(renderer.campaignPortraitBudget!==undefined)renderer.campaignPortraitBudget--;}
  }
  return entry.canvas;
}
