// Usage: node compare-vessel-results.mjs BEFORE AFTER AFTER BEFORE OUTPUT COUNT_BEFORE COUNT_AFTER
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const files=process.argv.slice(2,6),output=process.argv[6];
if(files.length!==4||!output)throw Error('Expected four ABBA result files and output');
const counts={before:JSON.parse(readFileSync(process.argv[7])),after:JSON.parse(readFileSync(process.argv[8]))};
const rows=files.map((file,index)=>({label:index===0||index===3?'before':'after',...JSON.parse(readFileSync(file))}));
for(const row of [...rows.slice(1),counts.before,counts.after]){
 assert.equal(row.scenarios.length,rows[0].scenarios.length);
 for(let i=0;i<row.scenarios.length;i++)for(const key of ['cities','globalVessels','localBoats','renderedVessels','moorings','visualsHash','mooringsHash'])assert.equal(row.scenarios[i][key],rows[0].scenarios[i][key],key);
 assert.deepEqual(row.slotFreed,rows[0].slotFreed);
}
const scenarios=rows[0].scenarios.map((scenario,i)=>{
 const mean=(label,key)=>rows.filter(row=>row.label===label).reduce((sum,row)=>sum+row.scenarios[i][key],0)/2,
  before=mean('before','medianCpuMsPerFrame'),after=mean('after','medianCpuMsPerFrame');
 return {cities:scenario.cities,globalVessels:scenario.globalVessels,localBoats:scenario.localBoats,renderedVessels:scenario.renderedVessels,
  beforeCpuMsPerFrame:before,afterCpuMsPerFrame:after,cpuReductionPercent:100*(before-after)/before,
  beforeVesselVisitsPerFrame:counts.before.scenarios[i].vesselVisits,afterVesselVisitsPerFrame:counts.after.scenarios[i].vesselVisits,
  beforeGlobalValueTraversals:counts.before.scenarios[i].valuesCalls,afterGlobalValueTraversals:counts.after.scenarios[i].valuesCalls,
  removedGlobalArrayExpansionsPerFrame:scenario.localBoats+1,
  removedCopiedVesselReferencesPerFrame:(scenario.localBoats+1)*scenario.globalVessels,
  visualsHash:scenario.visualsHash,mooringsHash:scenario.mooringsHash};
});
const result={baseline:'4d4c2fe',node:process.version,scope:'Real generated city and coordinator; synthetic online directories. CPU preparation only, no WebGL rendering. ABBA in four separate processes; average of two per-process medians of five samples. Value traversal counts collected in two separate count-only processes. No GC, heap/RSS, GPU memory or FPS claim.',parity:'Every visual ID/class/position/angle and mooring hash match at all four city counts in all runs; slot-freed result also identical.',scenarios,rows,counts};
writeFileSync(output,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({scenarios,parity:result.parity},null,2));
