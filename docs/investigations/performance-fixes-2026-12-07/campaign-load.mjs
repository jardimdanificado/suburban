import {readFile} from 'node:fs/promises';
import {createHook} from 'node:async_hooks';
import {pathToFileURL} from 'node:url';

const root=process.argv[2]||process.cwd(),threePath=process.env.SUBURBAN_BENCH_THREE;
if(!threePath)throw Error('Set SUBURBAN_BENCH_THREE to a local Three.js 0.160.0 module');
const THREE=await import(pathToFileURL(threePath));
const {CityCitizenModels}=await import(pathToFileURL(root+'/js/city_citizen_models.js'));
const {campaignPortraitPose}=await import(pathToFileURL(root+'/js/city_campaign_pose.js'));
const {createCampaignPortraitModel}=await import(pathToFileURL(root+'/js/city_campaign_portraits.js'));
const requests=[],durations=[],original=CityCitizenModels.prototype._processLoadedFrame;
CityCitizenModels.prototype._processLoadedFrame=function(...args){
  const start=performance.now();try{return original.apply(this,args);}finally{durations.push({key:args[0],ms:performance.now()-start});}
};
const model=new CityCitizenModels(THREE,new THREE.Group(),{lazySecondaryClips:true,fetchAsset:async url=>{
  requests.push(String(url));return{ok:true,text:()=>readFile(new URL(url),'utf8')};
}});
function stats(){
  const seen=new Set(),arrays=new Set(),buffers=new Map();let logicalAttributeBytes=0,uniqueTypedArrayBytes=0;
  const outfits=[...model.outfits.values(),...[...model.portraitSources?.values()||[]].map(s=>s.outfit)];
  for(const g of [...model.frames.values(),...model.headwear.values(),...outfits.flatMap(o=>Object.values(o))])if(g?.attributes?.position&&!seen.has(g)){
    seen.add(g);
    for(const a of Object.values(g.attributes)){
      const array=a.array;logicalAttributeBytes+=array.byteLength;
      if(!arrays.has(array)){arrays.add(array);uniqueTypedArrayBytes+=array.byteLength;}
      if(!buffers.has(array.buffer))buffers.set(array.buffer,[]);
      buffers.get(array.buffer).push([array.byteOffset,array.byteOffset+array.byteLength]);
    }
  }
  let uniqueArrayBufferBytes=0,uniqueAttributeByteRanges=0;
  for(const [buffer,ranges]of buffers){
    uniqueArrayBufferBytes+=buffer.byteLength;
    ranges.sort((a,b)=>a[0]-b[0]);let left=0,right=0;
    for(const [start,end]of ranges){if(start>right){uniqueAttributeByteRanges+=right-left;left=start;right=end;}else right=Math.max(right,end);}
    uniqueAttributeByteRanges+=right-left;
  }
  return{poses:model.frames.size,outfits:model.outfits.size,portraitSources:model.portraitSources?.size||0,geometries:seen.size,
    logicalAttributeBytes,uniqueTypedArrays:arrays.size,uniqueTypedArrayBytes,uniqueArrayBuffers:buffers.size,uniqueArrayBufferBytes,uniqueAttributeByteRanges};
}
await model.loading;await model._clipChain;
const selected=new Map();
for(let id=1;id<10000&&selected.size<10;id++){
  const d={id,candidateId:1,partyId:1,electionId:1,candidateAppearance:{id:1,bodyHeightCm:170,bodyWeightKg:70},flag:{background:'#265448',foreground:'#fff4cf'}},pose=campaignPortraitPose(d);
  if(!model.frames.has(`${pose.clip}:${pose.frame}`)&&!selected.has(pose.clip))selected.set(pose.clip,d);
}
const before=stats(),initialRequests=requests.length,initialCpu=process.threadCpuUsage(),start=performance.now();durations.length=0;
// before/after measure uninterrupted JS callbacks, including parse and each
// preparation stage. These are callback wall durations, not GPU/frame timings;
// the separate threadCpuUsage sample measures total thread CPU during loading.
const callbacks=new Map(),tasks=[];
const hook=createHook({before(id){callbacks.set(id,performance.now());},after(id){const t=callbacks.get(id);if(t!==undefined){tasks.push(performance.now()-t);callbacks.delete(id);}}});
hook.enable();
for(const d of selected.values())if(createCampaignPortraitModel(THREE,model,d,null))throw Error('Unexpected loaded portrait');
await model._clipChain;await model._portraitChain;
// The queue deliberately admits only eight poses at once. Visible requests
// retry on the next sync; repeat here until every requested source is ready.
for(const d of selected.values()){
  const pose=campaignPortraitPose(d),key=`${pose.clip}:${pose.frame}`,ready=()=>model.outfits.has(`${key}:camisa estampada`)||model.portraitSources?.has(key);
  if(!ready()){createCampaignPortraitModel(THREE,model,d,null);await model._clipChain;await model._portraitChain;}
  if(!ready())throw Error('Photographic pose failed to become ready');
}
hook.disable();
const elapsed=performance.now()-start,cpu=process.threadCpuUsage(initialCpu);
console.log(JSON.stringify({root,three:THREE.REVISION,decorations:[...selected].map(([clip,d])=>({clip,id:d.id})),before,after:stats(),
  additionalFetches:requests.length-initialRequests,loadWallMs:elapsed,loadThreadCpuMs:(cpu.user+cpu.system)/1000,
  animationPreparations:durations.length,longestUninterruptedCallbacksMs:tasks.sort((a,b)=>b-a).slice(0,10),
  longestAnimationPreparations:durations.sort((a,b)=>b.ms-a.ms).slice(0,10)}));
