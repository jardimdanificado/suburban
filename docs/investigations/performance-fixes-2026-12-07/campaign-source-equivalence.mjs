import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

const root=process.argv[2]||process.cwd();
const THREE=await import(pathToFileURL(process.env.SUBURBAN_BENCH_THREE));
const {CityCitizenModels}=await import(pathToFileURL(root+'/js/city_citizen_models.js'));
const {CAMPAIGN_PORTRAIT_POSES}=await import(pathToFileURL(root+'/js/city_campaign_pose.js'));
const model=new CityCitizenModels(THREE,new THREE.Group(),{lazySecondaryClips:true,fetchAsset:async url=>({ok:true,text:()=>readFile(url,'utf8')})});
await model.loading;await model._clipChain;
function fingerprint(source){
  const hash=createHash('sha256');
  for(const part of ['body','clothes'])for(const name of ['position','normal','weightMorph',...(part==='clothes'?['uv']:[])]){
    const a=source.outfit[part].attributes[name].array;hash.update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength));
  }
  hash.update(JSON.stringify(source.headFrame));return hash.digest('hex');
}
const photos=new Map();
for(const pose of CAMPAIGN_PORTRAIT_POSES){
  model.ensurePortraitPoseLoaded(pose.clip,pose.frame);await model._portraitChain;
  photos.set(`${pose.clip}:${pose.frame}`,fingerprint(model.portraitSource(pose.clip,pose.frame)));
}
const retainedSources=model.portraitSources.size;
for(const clip of new Set(CAMPAIGN_PORTRAIT_POSES.map(p=>p.clip)))model.ensureClipLoaded(clip);
await model._clipChain;
for(const pose of CAMPAIGN_PORTRAIT_POSES){
  const key=`${pose.clip}:${pose.frame}`;assert.equal(fingerprint(model.portraitSource(pose.clip,pose.frame)),photos.get(key),key);
}
console.log(JSON.stringify({three:THREE.REVISION,checked:photos.size,retainedSources,
  equivalent:'Byte-identical body and shirt positions, normals, weight morphs, shirt UVs and fitted head frames versus animation sources.'}));
