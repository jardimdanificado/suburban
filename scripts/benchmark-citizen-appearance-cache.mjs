// Real citizen-model cache retention with real Three.js and OBJ assets.
// Reproduces wardrobe array replacement independently of the full simulation.
// Run with --expose-gc and SUBURBAN_BENCH_THREE=/absolute/path/to/three.mjs.
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';

if(!globalThis.gc)throw Error('Run with --expose-gc');
if(!process.env.SUBURBAN_BENCH_THREE)throw Error('Set SUBURBAN_BENCH_THREE to a real Three.js 0.160.0 module');
const root=resolve(process.argv[2]||fileURLToPath(new URL('../',import.meta.url)));
const population=Math.max(1,Number(process.env.SUBURBAN_BENCH_POPULATION)||1024);
const changes=Math.max(1,Number(process.env.SUBURBAN_BENCH_CHANGES)||128);
const scenario=process.env.SUBURBAN_BENCH_SCENARIO||'wardrobe';
if(!['wardrobe','outfit'].includes(scenario))throw Error('SUBURBAN_BENCH_SCENARIO must be wardrobe or outfit');
let random=1337;
Math.random=()=>((random=(Math.imul(random,1664525)+1013904223)>>>0)/4294967296);
const THREE=await import(pathToFileURL(resolve(process.env.SUBURBAN_BENCH_THREE)).href);
const {CityCitizenModels,CITIZEN_MODEL_FRAMES}=await import(pathToFileURL(resolve(root,'js/city_citizen_models.js')).href);
const group=new THREE.Group();
const model=new CityCitizenModels(THREE,group,{lazySecondaryClips:true,fetchAsset:async url=>({ok:true,text:()=>readFile(new URL(url),'utf8')})});
await model.loading;await model._clipChain;
if(!model.ready)throw model.error;
const people=Array.from({length:population},(_,i)=>{
  const citizen={task:null,path:[],bodyWeightKg:70,bodyHeightCm:170,wardrobe:[{piece:'camisa',color:'#334455'},{piece:'camisa',color:'#c97e43'}],wearingIndex:0,
    lowerWearIndex:-1,headwearIndex:-1,footwearIndex:-1,handwearIndex:-1,needs:{hygiene:100}};
  const entity={id:i+1,x:i%32,y:Math.floor(i/32),properties:{render:{color:0x987654,size:1},citizen}};
  citizen.entity=entity;return entity;
});
function frame(){model.begin(1/60,0);for(const entity of people)model.add(entity,0);model.end();}
function memory(){globalThis.gc();globalThis.gc();globalThis.gc();const m=process.memoryUsage();return{heapUsed:m.heapUsed,arrayBuffers:m.arrayBuffers,external:m.external,rss:m.rss};}
function cacheStats(stage){
  const retained=memory();let poseMaps=0,entries=0,maxEntriesPerPose=0;const appearances=new Set();
  // Count after reading memory so the diagnostic Set does not inflate its sample.
  for(const entity of people)for(const map of model.motion.get(entity)?.poseBatches?.values()||[]){
    poseMaps++;entries+=map.size;maxEntriesPerPose=Math.max(maxEntriesPerPose,map.size);
    for(const appearance of map.keys())appearances.add(appearance);
  }
  return{stage,...retained,poseMaps,entries,maxEntriesPerPose,distinctAppearances:appearances.size,batches:model.batches.size,meshes:group.children.length};
}
function visibleHash(){
  const hash=createHash('sha256');group.updateMatrixWorld();
  for(const [key,batch]of [...model.batches,...model.headwearBatches])if(batch.count){
    hash.update(key);hash.update(String(batch.count));
    for(const mesh of [batch.mesh,batch.clothingMesh])if(mesh){
      hash.update(JSON.stringify({material:mesh.material.type,color:mesh.material.color?.getHex(),world:mesh.matrixWorld.elements}));
      for(const name of ['instanceMatrix','instanceColor']){const a=mesh[name];if(a)hash.update(Buffer.from(a.array.buffer,a.array.byteOffset,batch.count*a.itemSize*a.array.BYTES_PER_ELEMENT));}
      const index=mesh.geometry.index;if(index)hash.update(Buffer.from(index.array.buffer,index.array.byteOffset,index.array.byteLength));
      for(const [name,a]of Object.entries(mesh.geometry.attributes).sort(([a],[b])=>a.localeCompare(b))){
        hash.update(name);const length=name.startsWith('instance')?batch.count*a.itemSize:a.array.length;
        hash.update(Buffer.from(a.array.buffer,a.array.byteOffset,length*a.array.BYTES_PER_ELEMENT));
      }
    }
  }
  return hash.digest('hex');
}
frame();const samples=[cacheStats(0)],hashes=[{stage:0,hash:visibleHash()}];let applied=0;
const checkpoints=[...new Set([1,8,32,changes].filter(n=>n<=changes))].sort((a,b)=>a-b);
for(const target of checkpoints){
  for(;applied<target;applied++){
    for(const entity of people){const c=entity.properties.citizen;if(scenario==='wardrobe')c.wardrobe=c.wardrobe.filter(()=>true);else c.wearingIndex=(applied+1)%2;}
    frame();
  }
  samples.push(cacheStats(target));hashes.push({stage:target,hash:visibleHash()});
}
console.log(JSON.stringify({mode:'citizen-appearance-cache',root,environment:{node:process.version,v8:process.versions.v8,three:THREE.REVISION,platform:process.platform,arch:process.arch},
  population,changes,scenario,loadedPoses:model.frames.size,cataloguePoses:Object.values(CITIZEN_MODEL_FRAMES).reduce((n,frames)=>n+frames.length,0),
  exercisedPoses:1,description:scenario==='wardrobe'?'Unchanged outfit, replacing wardrobe array as the daily clothing update does':'Alternating two fixed real shirt garments',
  samples,hashes}));
