import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const exec=promisify(execFile),root=resolve(process.argv[2]||'docs/investigations/performance-round5-2026-12-08/graphics/browser-abba');await mkdir(root,{recursive:true});
const runs=[];
for(const [index,version]of ['before','after','after','before'].entries()){
 const out=resolve(root,index+'-'+version);
 await exec(process.execPath,['docs/investigations/performance-round5-2026-12-08/graphics/probe-static-transforms.mjs',out],{env:{...process.env,SUBURBAN_CAMERA_PROBE:'1',SUBURBAN_VECTOR_VERSION:version},maxBuffer:1024*1024,timeout:240000});
 const data=JSON.parse(await readFile(resolve(out,'camera-spikes.json'),'utf8'));
 const summary={index,version,environment:data.environment,errors:data.errors,geometryMs:data.geometryBuilds.filter(r=>!r.compact).reduce((n,r)=>n+r.ms,0),denseBuilds:data.geometryBuilds.filter(r=>!r.compact).length,camera:data.camera.map(row=>({mode:row.mode,maxMs:Math.max(...row.frames.map(r=>r.ms)),maxEntityMs:Math.max(...row.frames.map(r=>r.entities)),p95Ms:row.frames.map(r=>r.ms).sort((a,b)=>a-b)[114]}))};runs.push(summary);console.log(JSON.stringify(summary));
}
await writeFile(resolve(root,'results.json'),JSON.stringify({scope:'Fresh Chromium page per source in ABBA order. Only botanical_trees.js source differs; all other code is current. No WebGL draws. Geometry timers are diagnostic and included in frame times.',runs},null,2));
