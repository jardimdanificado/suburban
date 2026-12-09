import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {grassRoots as after} from '../../../../js/volumetric_grass.js';
const baseline=readFileSync(process.argv[3]||'/tmp/suburban-round7-grass/volumetric_grass.before.js','utf8').replace("'./terrain_tracks.js?v=grass-soil-carry-1'",JSON.stringify(new URL('../../../../js/terrain_tracks.js?v=grass-soil-carry-1',import.meta.url).href));
const {grassRoots:before}=await import(`data:text/javascript;base64,${Buffer.from(baseline).toString('base64')}`);
const capture=JSON.parse(readFileSync(process.argv[2]||'/tmp/suburban-real-grass-surfaces.json'));
const excluded=new Set(capture.excluded),surfaces=capture.surfaces.map(surface=>({...surface,positions:new Float32Array(surface.positions),colors:surface.colors?new Float32Array(surface.colors):null,axis:surface.materialKey.includes('grassSoil')?24:4}));
const run=fn=>surfaces.map(surface=>fn(surface.positions,surface.colors,excluded,{bladesPerAxis:surface.axis,excludedCircles:capture.circles}));
const hash=rows=>{const hash=createHash('sha256');let roots=0;for(const row of rows){roots+=row.roots.length/3;for(const key of Object.keys(row)){hash.update(key);hash.update(Buffer.from(row[key].buffer));}}return {hash:hash.digest('hex'),roots};};
const fingerprints={before:hash(run(before)),after:hash(run(after))};if(fingerprints.before.hash!==fingerprints.after.hash)throw Error('Grass changed');
for(const fn of [before,after,before,after])run(fn);
const rows=[];for(const mode of ['before','after','after','before','before','after','after','before']){
 const start=performance.now(),cpu=process.threadCpuUsage();run(mode==='before'?before:after);const used=process.threadCpuUsage(cpu);rows.push({mode,wallMs:performance.now()-start,cpuMs:(used.user+used.system)/1000});
}
const median=values=>{values.sort((a,b)=>a-b);return (values[1]+values[2])/2;};
const medians=Object.fromEntries(['before','after'].map(mode=>[mode,{wallMs:median(rows.filter(r=>r.mode===mode).map(r=>r.wallMs)),cpuMs:median(rows.filter(r=>r.mode===mode).map(r=>r.cpuMs))}]));
const result={node:process.version,baseline:'8d18e67',fixture:{minute:capture.minute,people:capture.people,circles:capture.circles.length,surfaces:surfaces.length,close:surfaces.filter(s=>s.axis===24).length},fingerprints,rows,medians,cpuReductionPercent:100*(1-medians.after.cpuMs/medians.before.cpuMs),scope:'Actual captured terrain surfaces, overview and close root profiles. Includes candidate circle filtering and complete generation. No capture, hashing, rendering, tinting, simulation or transfer in timing; no FPS claim.'};
writeFileSync('docs/investigations/performance-round6-2026-12-08/graphics/grazing-circle-final-results.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
