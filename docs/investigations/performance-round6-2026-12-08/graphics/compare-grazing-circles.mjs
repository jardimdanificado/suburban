import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {grassRoots} from '../../../../js/volumetric_grass.js';
const capture=JSON.parse(readFileSync('/tmp/suburban-real-grass-surfaces.json'));
const excluded=new Set(capture.excluded),surfaces=capture.surfaces.map(surface=>{
 const positions=new Float32Array(surface.positions),colors=surface.colors?new Float32Array(surface.colors):null;
 let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
 for(let i=0;i<positions.length;i+=3){minX=Math.min(minX,positions[i]);maxX=Math.max(maxX,positions[i]);minZ=Math.min(minZ,positions[i+2]);maxZ=Math.max(maxZ,positions[i+2]);}
 const local=capture.circles.filter(p=>{const dx=Math.max(minX-1e-4-p.x,0,p.x-maxX-1e-4),dz=Math.max(minZ-1e-4-p.z,0,p.z-maxZ-1e-4);return dx*dx+dz*dz<=p.r2;});
 return {...surface,positions,colors,local,axis:surface.materialKey.includes('grassSoil')?24:4};
});
const run=mode=>surfaces.map(surface=>grassRoots(surface.positions,surface.colors,excluded,{bladesPerAxis:surface.axis,excludedCircles:mode==='before'?capture.circles:surface.local}));
const hash=rows=>{const hash=createHash('sha256');let roots=0;for(const row of rows){roots+=row.roots.length/3;for(const key of Object.keys(row)){hash.update(key);hash.update(Buffer.from(row[key].buffer));}}return {hash:hash.digest('hex'),roots};};
const fingerprints={before:hash(run('before')),after:hash(run('after'))};if(fingerprints.before.hash!==fingerprints.after.hash)throw Error('Grass changed');
const rows=[];for(const mode of ['before','after','after','before','before','after','after','before']){
 const start=performance.now(),cpu=process.threadCpuUsage();run(mode);const used=process.threadCpuUsage(cpu);rows.push({mode,wallMs:performance.now()-start,cpuMs:(used.user+used.system)/1000});
}
const result={node:process.version,fixture:{minute:capture.minute,people:capture.people,circles:capture.circles.length,surfaces:surfaces.length,close:surfaces.filter(s=>s.axis===24).length},fingerprints,circleCounts:surfaces.map(s=>({key:s.key,materialKey:s.materialKey,axis:s.axis,circles:s.local.length})),rows,scope:'CPU grass root generation from actual captured terrain surfaces, cached close/overview profiles; no rendering, simulation, encoding, hashing or capture in timing. Circle filtering is precomputed here; final implementation must include its cost.'};
writeFileSync(process.argv[2]||'docs/investigations/performance-round6-2026-12-08/graphics/grazing-circle-results.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
