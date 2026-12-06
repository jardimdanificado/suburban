// Estimates temporary allocations in the real private crossing search. The
// temporary module exposes that function only for this benchmark; product
// exports and the route search's cache policy stay unchanged.
// Usage: node --expose-gc scripts/benchmark-crossing-allocations.mjs [checkout]
import {Session} from 'node:inspector';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

if(typeof globalThis.gc!=='function')throw Error('Run this benchmark with --expose-gc.');
const checkout=process.argv[2]?resolve(process.argv[2]):fileURLToPath(new URL('../',import.meta.url));
const sourceURL=pathToFileURL(resolve(checkout,'js/city_boat_towing.js'));
const source=readFileSync(sourceURL,'utf8').replace(/from (['"])(\.{1,2}\/[^'"]+)\1/g,(_match,_quote,specifier)=>`from '${new URL(specifier,sourceURL).href}'`);
const {computeCrossingRoute}=await import(`data:text/javascript;base64,${Buffer.from(source+'\nexport {computeCrossingRoute};\n').toString('base64')}`);
const rounds=Number(process.env.SUBURBAN_BENCH_ROUNDS||40),warmup=Number(process.env.SUBURBAN_BENCH_WARMUP||10),samplingInterval=Number(process.env.SUBURBAN_BENCH_SAMPLING_INTERVAL||4096);
for(const [name,value,min]of [['rounds',rounds,1],['warmup',warmup,0],['samplingInterval',samplingInterval,1]])if(!Number.isSafeInteger(value)||value<min)throw Error(`${name} must be an integer >= ${min}.`);

function fixture(towing){
 const width=128,height=128,map=new Uint8Array(width*height);
 for(let y=0;y<height;y++)for(let x=48;x<70;x++)map[y*width+x]=2;
 const world={width,height,map,getTile(x,y){return x<0||y<0||x>=width||y>=height?5:map[y*width+x];}};
 const city={world,walkable(x,y){return x>=0&&y>=0&&x<width&&y<height&&map[y*width+x]!==2;}};
 const boat={boatClass:towing?'launch':'ferry',x:towing?45.5:51.5,y:64.5,pickLength:1.38,pickWidth:.56},bike=towing?{good:'bicicleta_carga'}:null,goal={x:90.5,y:64.5};
 return{city,boat,bike,goal};
}
const session=new Session();session.connect();
const call=(method,params={})=>new Promise((resolve,reject)=>session.post(method,params,(error,result)=>error?reject(error):resolve(result)));
const scenarios=[];
try{
 for(const towing of [false,true]){
  const f=fixture(towing),search=()=>computeCrossingRoute(f.city,f.boat,f.bike,f.goal);
  for(let i=0;i<warmup;i++)search();
  globalThis.gc();
  await call('HeapProfiler.startSampling',{samplingInterval,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true});
  const routes=[],started=performance.now();
  for(let i=0;i<rounds;i++)routes.push(search());
  const ms=performance.now()-started,{profile}=await call('HeapProfiler.stopSampling');
  let sampledTotal=0;const sites=new Map();
  function collect(node){sampledTotal+=node.selfSize;if(node.selfSize){const name=node.callFrame.functionName||'(anonymous)';sites.set(name,(sites.get(name)||0)+node.selfSize);}for(const child of node.children||[])collect(child);}
  collect(profile.head);
  const hash=createHash('sha256');
  for(const route of routes){assert(route?.path.length&&Number.isFinite(route.seconds));hash.update(JSON.stringify(route));}
  scenarios.push({towing,rounds,warmup,ms,sampledTotal,sampledBytesPerRoute:sampledTotal/rounds,hash:hash.digest('hex'),top:[...sites].sort((a,b)=>b[1]-a[1]).slice(0,12).map(([name,bytes])=>({name,bytes}))});
 }
}finally{session.disconnect();}
console.log(JSON.stringify({checkout,node:process.version,v8:process.versions.v8,mapSize:128,samplingInterval,scenarios,limits:['Allocation estimates include objects collected by major and minor GC. They are cumulative, not peak RAM, retained heap, browser RSS or GPU memory.','The fixed fixture measures crossing search allocations, not the whole simulation. Heap sampling affects timings.']}));
