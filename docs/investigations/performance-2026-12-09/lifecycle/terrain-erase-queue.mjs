// Diagnostic only. Real cleanup producer and graph transport; no WebGL timings.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {CityStateGraph} from '../../../../js/city_state.js';
import {CitySanitation} from '../../../../js/city_sanitation.js';
import {CityGigs} from '../../../../js/city_gigs.js';

function fixture(){
  const city={minute:480,world:{width:32,height:32,revision:0,map:new Uint8Array(1024)},citizens:[]};
  city.sanitation=new CitySanitation(city);
  const gigs=new CityGigs(city);
  return {city,gigs};
}
function cleanup({city,gigs},i){
  const x=2+i%20,y=2+Math.floor(i/20)%20;
  city.sanitation.addStain({kind:'blood',scope:'street',x,y});
  gigs.cleanPublic({point:{x,y}});
}
function drain(city){
  // Exact queue operation in TerrainTracks.update; draw submission is counted,
  // not executed. This also drains when there is no allocated paint target.
  let contacts=0,frames=0;
  while(city.sanitation.pendingTerrainErases.length){contacts+=city.sanitation.pendingTerrainErases.splice(0,64).length;frames++;}
  return {contacts,frames};
}
const f=fixture(),root={city:f.city},sender=new CityStateGraph(),receiver=new CityStateGraph();
const mirror=receiver.apply(structuredClone(sender.encode(root,{stateRevision:0}))).city;
let processed=0,frames=0,repeated=0,revision=0;
for(let i=0;i<512;i++){
  cleanup(f,i);
  receiver.apply(structuredClone(sender.encode(root,{stateRevision:++revision})));
  const consumed=drain(mirror);processed+=consumed.contacts;frames+=consumed.frames;repeated+=consumed.contacts-1;
}
assert.equal(f.city.sanitation.pendingTerrainErases.length,512);
assert.equal(mirror.sanitation.pendingTerrainErases.length,0);
assert.equal(processed,512*513/2);
const unchanged=sender.encode(root,{stateRevision:++revision});receiver.apply(structuredClone(unchanged));
assert.equal(mirror.sanitation.pendingTerrainErases.length,0,'replay requires an append, not any snapshot');
const scaling=[];
for(const count of [0,1000,10000,50000]){
  const fixtureState=fixture();for(let i=0;i<count;i++)cleanup(fixtureState,i);
  const state={city:fixtureState.city},encoder=new CityStateGraph();encoder.encode(state,{stateRevision:0});
  const samples=[];
  for(let i=1;i<=16;i++){
    const at=performance.now(),cpuAt=process.threadCpuUsage();
    const packet=encoder.encode(state,{stateRevision:i});
    const cpu=process.threadCpuUsage(cpuAt);
    samples.push({cpuMs:(cpu.user+cpu.system)/1000,wallMs:performance.now()-at,nodes:packet.nodes.length,visited:encoder.lastEncodeVisited});
  }
  cleanup(fixtureState,count);
  const delta=encoder.encode(state,{stateRevision:17});
  const queueId=encoder.ids.get(fixtureState.city.sanitation.pendingTerrainErases),queue=delta.nodes.find(node=>node.id===queueId);
  scaling.push({count,liveStains:fixtureState.city.sanitation.stains.size,retainedObjects:encoder.objects.size,
    meanCpuMs:samples.slice(4).reduce((n,s)=>n+s.cpuMs,0)/12,
    unchangedVisited:samples.at(-1).visited,unchangedChangedNodes:samples.at(-1).nodes,
    appendQueueEntries:queue.data.length,appendJsonBytes:Buffer.byteLength(JSON.stringify(delta)),samples});
}
const result={node:process.version,head:'cdd1e33',scope:'Synthetic repeated real public cleanup. Real encoder/apply. No claim of cleanup frequency, end-to-end FPS or GPU time.',
  replay:{cleanups:512,workerQueue:512,mirrorQueue:mirror.sanitation.pendingTerrainErases.length,processed,repeated,drainFrames:frames,unchangedPacketNodes:unchanged.nodes.length},scaling};
writeFileSync(fileURLToPath(new URL('./terrain-erase-queue-results.json',import.meta.url)),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({...result,scaling:scaling.map(({samples,...row})=>row)},null,2));
