import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const path=resolve('js/botanical_trees.js'),baselineRef='ae39510',baselineFile=process.argv[3]||'/tmp/suburban-botanical-baseline.mjs',rewrite=source=>source.replace("'./vegetation_color.js'",JSON.stringify(pathToFileURL(resolve('js/vegetation_color.js')).href));
const source=rewrite(await readFile(baselineFile,'utf8')),candidate=rewrite(await readFile(path,'utf8'));
if(source===candidate)throw Error('Candidate replacement did not apply');
const load=source=>import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const [before,after]=await Promise.all([load(source),load(candidate)]),ids=Object.keys(before.BOTANICAL_TREE_MODELS);
const run=module=>{const outputs=[];for(const compact of [true,false])for(const id of ids)outputs.push(module.botanicalTreeSurface(id,null,compact));return outputs;};
const hash=rows=>{const digest=createHash('sha256');for(const row of rows)for(const key of Object.keys(row)){digest.update(key);digest.update(Buffer.from(new Float64Array(row[key]).buffer));}return digest.digest('hex');};
const hashes={before:hash(run(before)),after:hash(run(after))};if(hashes.before!==hashes.after)throw Error('Surface values changed');
const farmSource=await readFile(resolve('js/farm_plant_geometry.js'),'utf8'),cropModule=await import(pathToFileURL(resolve('js/farm_crop_catalog.js')).href),crops=Object.keys(cropModule.FARM_CROPS);
const farmFor=async botanicalSource=>{
 const uri='data:text/javascript;base64,'+Buffer.from(botanicalSource).toString('base64');
 const text=farmSource.replace(/from '([^']+)'/g,(_,specifier)=>'from '+JSON.stringify(specifier.startsWith('./botanical_trees.js')?uri:new URL(specifier,pathToFileURL(resolve('js/farm_plant_geometry.js'))).href));
 return load(text);
};
const [farmBefore,farmAfter]=await Promise.all([farmFor(source),farmFor(candidate)]),farmHashes={before:hash(crops.map(id=>farmBefore.farmPlantSurface(id))),after:hash(crops.map(id=>farmAfter.farmPlantSurface(id)))};
if(farmHashes.before!==farmHashes.after)throw Error('Farm surface values changed');
for(let i=0;i<3;i++){run(before);run(after);}
const rows=[];
for(const version of ['before','after','after','before','before','after','after','before']){
 const module=version==='before'?before:after,startCpu=process.threadCpuUsage(),start=performance.now();
 for(let i=0;i<4;i++)run(module);
 const ms=performance.now()-start,cpu=process.threadCpuUsage(startCpu);rows.push({version,wallMs:ms/4,cpuMs:(cpu.user+cpu.system)/4000});
}
const result={node:process.version,baselineRef,models:ids.length,scenariosPerSweep:ids.length*2,hashes,farmCrops:crops.length,farmHashes,rows,scope:'Exact Float64 values for every generated surface attribute, all built-in species in compact and full modes and all farm crops. Timings are pure tree surface generation per full sweep, not frame timing.'};
await writeFile(resolve(process.argv[2]||'docs/investigations/performance-round5-2026-12-08/graphics/botanical-vectors.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
