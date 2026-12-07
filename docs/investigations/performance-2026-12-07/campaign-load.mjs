import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const root=process.argv[2]||process.cwd();
const THREE=await import(pathToFileURL(process.env.SUBURBAN_BENCH_THREE||(()=>{throw Error('Set SUBURBAN_BENCH_THREE to a local Three.js 0.160.0 module');})()));
const {CityCitizenModels}=await import(pathToFileURL(root+'/js/city_citizen_models.js'));
const {CAMPAIGN_PORTRAIT_POSES,campaignPortraitPose}=await import(pathToFileURL(root+'/js/city_campaign_pose.js'));
const {createCampaignPortraitModel}=await import(pathToFileURL(root+'/js/city_campaign_portraits.js'));
const requests=[],durations=[],original=CityCitizenModels.prototype._processLoadedFrame;
CityCitizenModels.prototype._processLoadedFrame=function(...args){const start=performance.now();try{return original.apply(this,args);}finally{durations.push({key:args[0],ms:performance.now()-start});}};
const model=new CityCitizenModels(THREE,new THREE.Group(),{lazySecondaryClips:true,fetchAsset:async url=>{requests.push(String(url));return{ok:true,text:()=>readFile(new URL(url),'utf8')}}});
function stats(){
  const seen=new Set(),arrays=new Set(),buffers=new Map();let logicalAttributeBytes=0,uniqueTypedArrayBytes=0;
  for(const g of [...model.frames.values(),...model.headwear.values(),...[...model.outfits.values()].flatMap(o=>Object.values(o))])if(g?.attributes?.position&&!seen.has(g)){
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
  return{poses:model.frames.size,outfits:model.outfits.size,geometries:seen.size,logicalAttributeBytes,uniqueTypedArrays:arrays.size,uniqueTypedArrayBytes,uniqueArrayBuffers:buffers.size,uniqueArrayBufferBytes,uniqueAttributeByteRanges};
}
await model.loading;await model._clipChain;
const before=stats(),initialCpu=process.threadCpuUsage(),start=performance.now();durations.length=0;
const selected=new Map();let checked=0;
for(let id=1;id<10000&&selected.size<10;id++){const d={id,candidateId:1,partyId:1,electionId:1};const pose=campaignPortraitPose(d);checked++;if(!model.frames.has(`${pose.clip}:${pose.frame}`)&&!selected.has(pose.clip))selected.set(pose.clip,d);}
for(const d of selected.values()){const portrait=createCampaignPortraitModel(THREE,model,d,null);if(portrait)throw Error('Unexpected loaded portrait');}
await model._clipChain;
const elapsed=performance.now()-start,cpu=process.threadCpuUsage(initialCpu);
console.log(JSON.stringify({root,three:THREE.REVISION,decorations:[...selected].map(([clip,d])=>({clip,id:d.id})),before,after:stats(),fetchCount:requests.length,loadWallMs:elapsed,loadThreadCpuMs:(cpu.user+cpu.system)/1000,preparationTotalMs:durations.reduce((s,x)=>s+x.ms,0),longestSynchronousFrames:durations.sort((a,b)=>b.ms-a.ms).slice(0,10)}));
