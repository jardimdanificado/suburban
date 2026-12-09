// Equal-work simulation and graph transfer replay. Pass two checkouts that differ
// only in city_interior_layout.js, plus a saved CityStateGraph JSON packet.
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {serialize,deserialize} from 'node:v8';
import assert from 'node:assert/strict';
import {performance as clock} from 'node:perf_hooks';
import {createHash} from 'node:crypto';

const hash=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
function summarize(rows,fixture,before,after){
  const mean=(label,select)=>rows.filter(row=>row.label===label).reduce((sum,row)=>sum+select(row),0)/rows.filter(row=>row.label===label).length;
  const averages={};
  for(const key of ['updateCpuMs','encodeCpuMs','cloneCpuMs','applyCpuMs','phaseCpuMs','transportCpuMs']){
    const select=key==='transportCpuMs'?row=>row.encodeCpuMs+row.cloneCpuMs+row.applyCpuMs:row=>row[key];
    const a=mean('before',select),b=mean('after',select);averages[key]={before:a,after:b,reductionPercent:100*(a-b)/a};
  }
  return {node:process.version,fixture:fixture?{path:resolve(fixture),sha256:hash(fixture)}:null,sources:before&&after?{before:hash(join(before,'js/city_interior_layout.js')),after:hash(join(after,'js/city_interior_layout.js'))}:null,stateParity:'Every decoded final state field compared with assert.deepStrictEqual; shared immutable coordinate identity may differ.',scope:`Restored developed city, seeded RNG and fixed per-update clock, ${rows[0].steps} .25-second updates at fastForward. Real encode/structuredClone/apply every50updates with worker graph options. Excludes browser, motion and worker scheduling. Sum of measured phases excludes untimed packet counting and final export. Separate processes in ABBA order.`,rows,averages};
}

if(process.argv[2]==='verify'){
  const [dir,output,fixture,before,after]=process.argv.slice(3),rows=[];
  for(let index=0;index<4;index++){
    if(index)assert.deepStrictEqual(deserialize(readFileSync(join(dir,`${index}.bin`))),deserialize(readFileSync(join(dir,'0.bin'))),'Final decoded state values differ');
    rows.push({label:index===0||index===3?'before':'after',...JSON.parse(readFileSync(join(dir,`${index}.bin.json`)))});
  }
  const result=summarize(rows,fixture,before,after);
  writeFileSync(output,JSON.stringify(result,null,2)+'\n');console.log('Four decoded final states are deeply equal.');
}else if(process.argv[2]!=='run'){
  const [before,after,fixture,steps='720',output]=process.argv.slice(2);
  if(!before||!after||!fixture)throw Error('Usage: node compare-route-geometry.mjs BEFORE AFTER FIXTURE [STEPS] [OUTPUT]');
  const dir=mkdtempSync(join(tmpdir(),'suburban-route-transfer-')),rows=[];
  for(const [index,label] of ['before','after','after','before'].entries()){
    const stateFile=join(dir,`${index}.bin`);
    const child=spawnSync(process.execPath,['--expose-gc',process.argv[1],'run',resolve(label==='before'?before:after),resolve(fixture),steps,stateFile],{encoding:'utf8',maxBuffer:1024*1024});
    if(child.error)throw child.error;
    if(child.status!==0)throw Error(child.stderr||child.stdout);
    const row={label,...JSON.parse(child.stdout.trim())};rows.push(row);console.log(JSON.stringify(row));
    if(index)assert.deepStrictEqual(deserialize(readFileSync(stateFile)),deserialize(readFileSync(join(dir,'0.bin'))),'Final decoded state values differ');
  }
  const result=summarize(rows,fixture,before,after);
  if(output)writeFileSync(output,JSON.stringify(result,null,2)+'\n');
}else{
  const [root,fixture,stepArg,stateFile]=process.argv.slice(3),load=name=>import(pathToFileURL(join(root,'js',name)));
  let random=1337,now=0;Math.random=()=>((random=(Math.imul(random,1664525)+1013904223)>>>0)/4294967296);
  Object.defineProperty(globalThis,'performance',{value:{now:()=>now}});
  globalThis.setTimeout=()=>1;
  const {CityStateGraph,bindCityState}=await load('city_state.js');
  const packet=JSON.parse(readFileSync(fixture));for(const n of packet.nodes)if(n.kind==='Uint8Array'&&!Array.isArray(n.data))n.data=Object.values(n.data);
  const state=new CityStateGraph().apply(packet),city=state.city;bindCityState(city);
  city.createEntity=data=>{const entity={id:state.nextId++,destroyed:false,...data};state.entities.push(entity);return entity;};
  city.fastForward=true;city.fastForward2=false;city.profileDiagnostics=false;
  const {aquecerCatalogos}=await load('vocabulario.js');aquecerCatalogos();
  const sender=new CityStateGraph(),receiver=new CityStateGraph();
  const options={packNeeds:true,packPositions:true,omitCitizenPaths:true,fieldTailPatches:true,historyEvery:4,stateRevision:0};
  receiver.apply(structuredClone(sender.encode(state,options)));
  const steps=Number(stepArg),startMinute=city.minute;
  const stats={updateCpuMs:0,encodeCpuMs:0,cloneCpuMs:0,applyCpuMs:0,updateWallMs:0,encodeWallMs:0,cloneWallMs:0,applyWallMs:0,packets:0,nodes:0,coordinates:0,packetJsonBytes:0};
  const timed=(phase,fn)=>{const cpu=process.threadCpuUsage(),at=clock.now(),result=fn(),used=process.threadCpuUsage(cpu);stats[`${phase}CpuMs`]+=(used.user+used.system)/1000;stats[`${phase}WallMs`]+=clock.now()-at;return result;};
  globalThis.gc?.();
  for(let i=0;i<steps;i++){
    now+=16;timed('update',()=>city.update(.25));
    if((i+1)%50!==0&&i+1!==steps)continue;
    const delta=timed('encode',()=>sender.encode(state,{...options,stateRevision:i+1}));
    const clone=timed('clone',()=>structuredClone(delta));timed('apply',()=>receiver.apply(clone));
    stats.packets++;stats.nodes+=delta.nodes.length;stats.coordinates+=delta.nodes.filter(n=>n.kind==='FrozenObject'&&n.data.length===6&&n.data[0]==='x'&&n.data[2]==='y'&&n.data[4]==='z').length;
    stats.packetJsonBytes+=Buffer.byteLength(JSON.stringify(delta));
  }
  // Export through a fresh graph so transient caches are excluded. V8 strips
  // checkout-specific class prototypes while retaining cycles and collections.
  const final=new CityStateGraph().apply(new CityStateGraph().encode(state));
  writeFileSync(stateFile,serialize(final));
  const row={steps,startMinute,endMinute:city.minute,...stats,phaseCpuMs:stats.updateCpuMs+stats.encodeCpuMs+stats.cloneCpuMs+stats.applyCpuMs};
  writeFileSync(stateFile+'.json',JSON.stringify(row)+'\n');console.log(JSON.stringify(row));
}
