import test from 'node:test';
import assert from 'node:assert/strict';
import {surfaceOccupancyIndex} from '../js/city_surface_occupancy.js';
import {advertisementSurfaceAvailable} from '../js/city_advertising_surfaces.js';
const support=(x,y,extra={})=>({kind:'street-graffiti',surface:'wall',position:{x,y,z:1.59},width:1.68,height:.72,...extra});
function fixture(){return {justice:{art:[]},citizens:[],politics:{campaigns:{materials:{missions:[]}}},gigs:{jobs:[]},building:()=>null};}
const identities=records=>[...records].map(r=>`${r.kind}:${r.value.id}`).sort();

test('a shared advertising pass sees new reservations and releases cancelled work',()=>{
 const city=fixture(),target=support(2,3),occupancy=surfaceOccupancyIndex(city);
 const job={id:17,status:'open',artworkFacadeSupport:target};
 const available=()=>advertisementSurfaceAvailable(city,target,{occupancy});
 assert.equal(available(),true);
 occupancy.add('job',job,target);assert.equal(available(),false);
 job.status='working';assert.equal(available(),false);
 job.status='cancelled';assert.equal(available(),true);
});

test('targeted occupancy returns the full index candidates for identities, cells and artwork anchors',()=>{
 const city=fixture();let seed=17;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const surfaces=Array.from({length:80},(_,i)=>support(random()*80-20,random()*80-20,{key:`surface:${i}`,surface:i%4===0?'ground':i%7===0?'bench':'wall',benchId:i%5,width:i%3===0?8:.86,height:i%4===0?4:.72,rotation:i%3}));
 for(const [i,s]of surfaces.entries()){
  city.justice.art.push({id:i,entity:{x:s.position.x+2,y:s.position.y-1,destroyed:i%13===0},support:s});
  city.citizens.push({graffitiMission:{id:i,surface:surfaces[(i+9)%surfaces.length]}});
  city.politics.campaigns.materials.missions.push({id:i,kind:i%2?'poster':'paint',status:i%3?'active':'completed',destination:{support:surfaces[(i+13)%surfaces.length]}});
  city.gigs.jobs.push({id:i,status:i%3?'working':'completed',artworkSupport:surfaces[(i+17)%surfaces.length]});
 }
 const queries=[...surfaces,support(4,4),support(-4,-4),support(200,200,{key:'surface:2'}),support(200,200,{surface:'bench',benchId:2}),support(NaN,0,{key:'surface:3'})];
 const full=surfaceOccupancyIndex(city);
 for(const target of queries){
  assert.deepEqual(identities(surfaceOccupancyIndex(city,target)(target)),identities(full(target)));
  assert.equal(advertisementSurfaceAvailable(city,target),advertisementSurfaceAvailable(city,target,{occupancy:full}));
 }
});

test('single-surface validation sees mutations between calls for art, missions and jobs',()=>{
 const city=fixture(),target=support(5,5,{key:'target'});
 const check=expected=>{assert.equal(advertisementSurfaceAvailable(city,target),expected);assert.equal(advertisementSurfaceAvailable(city,target,{occupancy:surfaceOccupancyIndex(city)}),expected);};
 check(true);
 const piece={id:1,entity:{x:5,y:5},support:{...target}};city.justice.art.push(piece);check(false);piece.entity.destroyed=true;check(true);
 const person={graffitiMission:{id:2,surface:{...target}}};city.citizens.push(person);check(false);delete person.graffitiMission;check(true);
 const mission={id:3,kind:'poster',status:'assigned',destination:{support:{...target}}};city.politics.campaigns.materials.missions.push(mission);check(false);mission.status='completed';check(true);mission.status='active';check(false);mission.destination.support=support(50,50);check(true);
 const job={id:4,status:'open',artworkSupport:{...target}};city.gigs.jobs.push(job);check(false);job.status='completed';check(true);job.status='working';job.artworkSupport=support(50,50);check(true);job.artworkFacadeSupport={...target};check(false);
 assert.equal(advertisementSurfaceAvailable(city,target,{jobId:4}),true);
});
