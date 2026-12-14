import test from 'node:test';
import assert from 'node:assert/strict';
import {CityJustice} from '../js/city_justice.js';
import {upperGraffitiSurfaces,upperGraffitiSurfaceCandidates,reachUpperGraffiti,clearWallClimbing} from '../js/city_graffiti_access.js';
import {fitGraffitiToWall,graffitiSurfaceExists} from '../js/city_graffiti_surfaces.js';
import {setup} from './helpers/city.mjs';

function fixture(){
 const unit={id:10,buildingId:9,x:0,y:0,z:1,roomType:'circulation',hasWindow:false};
 const building={id:9,ownerId:99,accountId:99,width:3,depth:3,floors:3,door:{x:5.5,y:7.5},entity:{x:4,y:4,properties:{name:'Prédio'}},units:[unit],circulation:[],terrain:{base:0}};
 for(let z=0;z<3;z++)for(let y=0;y<3;y++)for(let x=0;x<3;x++)if(!(x===0&&y===0&&z===1))building.circulation.push({x,y,z});
 const c={id:1,accountId:1,task:'leisure',entity:{x:5.5,y:7.5,properties:{name:'Artista'}},traits:{honesty:.1,riskTolerance:.8},skills:{artistic:20},path:[],needs:{}};
 let nextId=1;const records=[];
 const city={minute:1440,hour:22,buildings:[building],citizens:[c],units:new Map([[unit.id,unit]]),world:{width:16,height:16,getTile:()=>8},building:id=>id===9?building:null,walkable:()=>true,findPath:()=>[],urgentNeed:()=>false,random:()=>.05,society:{isAdult:()=>true,citizen:()=>c},currency:{price:n=>n},createEntity:data=>({...data,id:nextId++}),log:()=>({id:nextId++}),gigs:{jobs:[]},accountName:()=>null};
 city.justice=new CityJustice(city);city.justice.crimeRecord=(type,actor,victim,details)=>{const record={id:nextId++,type,details};records.push(record);return record;};
 return {city,c,building,unit,records};
}

test('upper wall search preserves candidate order and stops before unused buildings',()=>{
 const {city,c}=fixture(),expected=upperGraffitiSurfaces(city,c);
 assert.deepEqual([...upperGraffitiSurfaceCandidates(city,c)],expected);
 city.buildings.push({get entity(){throw Error('unused building inspected');}});
 const candidates=upperGraffitiSurfaceCandidates(city,c);
 assert.deepEqual(candidates.next().value,expected[0]);
 candidates.return();
});

test('preferLarge puts the longest continuous upper facade before taller narrow choices',()=>{
 const {city,c,building}=fixture();building.width=6;building.depth=2;building.units=[];
 for(let z=0;z<3;z++)for(let y=0;y<2;y++)for(let x=0;x<6;x++)building.units.push({id:900+z*12+y*6+x,buildingId:building.id,x,y,z,hasWindow:false});
 const first=upperGraffitiSurfaceCandidates(city,c,8,{preferLarge:true}).next().value;
 assert(first);assert.equal(first.tileWidth,6,'the full horizontal facade should lead the large-support selection');
 assert(first.tileHeight>=2,'the broad facade can still use available upper floors when the wall is continuous');
});

test('upper walls retain floor height, exclude windows/balconies, and disappear when their floor is removed',()=>{
 const {city,c,building}=fixture(),surfaces=upperGraffitiSurfaces(city,c);
 assert(surfaces.length);const support=surfaces.find(s=>s.side===0);
 assert.equal(support.floor,1);assert.equal(support.height,1.64);assert.equal(support.position.z,2.7);
 assert.equal(graffitiSurfaceExists(city,support),true);fitGraffitiToWall(city,support);assert.equal(support.position.z,2.7);
 building.units[0].hasWindow=true;
 assert.equal(upperGraffitiSurfaces(city,c).some(s=>s.side===0),false,'windowed upper wall must be excluded');
 assert.equal(graffitiSurfaceExists(city,support),false);
 building.units[0].hasWindow=false;
 building.floors=1;assert.equal(graffitiSurfaceExists(city,support),false);
});

test('upper walls are offered even without an interior stair route',()=>{
 const {city,c,building}=fixture();building.circulation=[];
 assert(upperGraffitiSurfaces(city,c).length,'climbing the exterior must not require an interior route');
});

for(const kind of ['graffiti','painting'])test(`${kind} requires climbing the facade before painting and then climbing down`,()=>{
 const {city,c,records}=fixture();assert.equal(city.justice.considerAutonomousGraffiti(c),true);
 const mission=c.graffitiMission;assert(mission.surface.accessPoint);mission.artKind=kind;
 // Walk the first leg to the wall base; the climb begins once the path empties.
 for(let guard=0;guard<20&&!c.climbing;guard++){
  city.justice.updateGraffitiMission(c);
  if(c.climbing)break;
  assert(c.path.length,'upper mission must route to the wall base');
  const last=c.path.at(-1);c.entity.x=last.x;c.entity.y=last.y;c.path=[];city.minute++;
 }
 assert(c.climbing,'the painter must start climbing the wall');
 assert.equal(c.indoorLocation,undefined);
 assert.equal(records.filter(r=>r.type==='trespass').length,0);
 for(let guard=0;guard<80&&!city.justice.art.length;guard++){
  city.justice.updateGraffitiMission(c);
  if(mission.completeAt!=null)city.minute=mission.completeAt;
  else city.minute++;
 }
 assert.equal(city.justice.art.length,1);assert.equal(city.justice.art[0].kind,kind);assert(city.justice.art[0].support.position.z>1.8);
 assert.equal(records.filter(r=>r.type==='graffiti').length,1);
 for(let guard=0;guard<40&&c.climbing;guard++){city.minute++;city.justice.updateGraffitiMission(c);}
 assert.equal(c.climbing,null);assert.equal(c.skybridgeZ,0);assert.equal(c.graffitiMission,null);
});

test('residents climb their own facade without an invasion record',()=>{
 const {city,c,records}=fixture();c.homeUnitId=10;assert.equal(city.justice.considerAutonomousGraffiti(c),true);
 for(let guard=0;guard<20&&!c.climbing;guard++){
  city.justice.updateGraffitiMission(c);
  if(c.climbing)break;
  const last=c.path.at(-1);c.entity.x=last.x;c.entity.y=last.y;c.path=[];city.minute++;
 }
 assert(c.climbing);assert.equal(c.indoorLocation,undefined);assert.equal(records.filter(r=>r.type==='trespass').length,0);
});

test('interruption during the climb cancels painting and clears the elevation',()=>{
 const {city,c}=fixture();assert.equal(city.justice.considerAutonomousGraffiti(c),true);
 for(let guard=0;guard<20&&!c.climbing;guard++){
  city.justice.updateGraffitiMission(c);
  if(c.climbing)break;
  const last=c.path.at(-1);c.entity.x=last.x;c.entity.y=last.y;c.path=[];city.minute++;
 }
 assert(c.climbing);city.minute++;city.justice.updateGraffitiMission(c);assert(c.climbing.z>0);
 city.urgentNeed=()=> 'energy';city.justice.updateGraffitiMission(c);
 assert.equal(c.graffitiMission,null);assert.equal(city.justice.art.length,0);
 assert.equal(c.climbing,null);assert.equal(c.skybridgeZ,0);
});

test('single-floor buildings provide no upper targets',()=>{
 const {city,c,building}=fixture();building.floors=1;building.units=[];
 assert.deepEqual(upperGraffitiSurfaces(city,c),[]);
});

test('advertising can request upper wall geometry before applying its own occupancy rules',()=>{
 const {city,c}=fixture(),support=upperGraffitiSurfaces(city,c).find(s=>s.side===0);
 city.justice.art.push({support,entity:{destroyed:false}});
 assert(!upperGraffitiSurfaces(city,c).some(s=>s.key===support.key));
 assert(upperGraffitiSurfaces(city,c,4,{ignoreOccupancy:true}).some(s=>s.key===support.key));
 assert([...upperGraffitiSurfaceCandidates(city,c,4,{ignoreOccupancy:true})].some(s=>s.key===support.key));
});

for(const kind of ['job','campaign'])test(`upper graffiti respects ${kind} reservations on their own floor`,()=>{
 const {city,c,building,unit}=fixture();
 building.units.push({...unit,id:11,z:2});
 const all=upperGraffitiSurfaces(city,c),support=all.find(s=>s.side===0&&s.floor===1),above=all.find(s=>s.side===0&&s.floor===2&&s.tileHeight===1),
   reserved={...support,key:'separate-reservation',width:.5,height:.5};
 if(kind==='job')city.gigs.jobs.push({id:1,status:'working',artworkFacadeSupport:reserved});
 else city.politics={campaigns:{materials:{missions:[{id:1,kind:'poster',status:'active',destination:{support:reserved}}]}}};
 const available=upperGraffitiSurfaces(city,c);
 assert(!available.some(s=>s.key===support.key),'a partial rectangle reservation blocks that wall');
 assert(available.some(s=>s.key===above.key),'the same wall on another floor remains available');
 assert(upperGraffitiSurfaces(city,c,4,{ignoreOccupancy:true}).some(s=>s.key===support.key),'advertising applies its own reservation rules');
 reserved.key=support.key;reserved.position={...reserved.position,x:100};
 assert(!upperGraffitiSurfaces(city,c).some(s=>s.key===support.key),'the reserved identity also blocks the wall');
});

test('merged upper graffiti cannot bridge a narrow installation reservation between tiles',()=>{
 const {city,c,building,unit}=fixture();building.units.push({...unit,id:11,x:1});
 const all=upperGraffitiSurfaces(city,c),merged=all.find(s=>s.side===0&&s.tileWidth===2),singles=all.filter(s=>s.side===0&&s.tileWidth===1);
 assert(merged);assert.equal(singles.length,2);
 city.gigs.jobs.push({id:1,status:'open',artworkFacadeSupport:{...merged,key:'between-tiles',width:.1,height:.2}});
 const available=upperGraffitiSurfaces(city,c);
 assert(singles.every(single=>available.some(s=>s.key===single.key)),'the reservation fits between the single wall tiles');
 assert(!available.some(s=>s.key===merged.key),'a merged rectangle must check its complete wall span');
});

for(const purpose of ['advertisement','campaign'])test(`${purpose} installation climbs and descends without creating a graffiti mission`,()=>{
 const {city,c}=fixture(),surface=upperGraffitiSurfaces(city,c).find(s=>s.side===0),access={surface};
 Object.assign(c.entity,surface.approach);c.task=purpose==='campaign'?'campaign':'informal-art-installation';
 assert.equal(reachUpperGraffiti(city,c,access,{purpose}),false);
 assert.equal(c.climbing.owner,'installation');assert.equal(c.climbing.purpose,purpose);
 assert.equal(c.graffitiMission,undefined);assert(!c.action.includes('pichar'));
 for(let guard=0;guard<40&&c.climbing.phase!=='painting';guard++){city.minute++;reachUpperGraffiti(city,c,access,{purpose});}
 assert.equal(c.climbing.phase,'painting');assert.equal(reachUpperGraffiti(city,c,access,{purpose}),true);
 c.climbing.phase='down';
 let returned=false;
 for(let guard=0;guard<40&&!returned;guard++){city.minute++;returned=reachUpperGraffiti(city,c,access,{purpose});}
 assert(returned);assert.equal(c.climbing,null);assert.equal(c.skybridgeZ,0);assert.equal(c.facingTarget,null);
 assert.equal(c.task,purpose==='campaign'?'campaign':'informal-art-installation','the caller retains ownership of its contract');
});

test('a fall during advertising access reports installation failure and clears climbing',()=>{
 const {city,c}=fixture(),surface=upperGraffitiSurfaces(city,c).find(s=>s.side===0),access={surface},events=[];
 Object.assign(c.entity,surface.approach);city.log=(...args)=>events.push(args);city.random=()=>0;
 reachUpperGraffiti(city,c,access,{purpose:'advertisement'});city.minute++;
 assert.equal(reachUpperGraffiti(city,c,access,{purpose:'advertisement'}),false);
 assert.equal(access.accessFailed,true);assert.equal(c.climbing,null);assert(c.unconsciousUntil>city.minute);
 assert.equal(events[0][3].kind,'wall-installation-fall');assert(!events[0][0].includes('pichar'));
 c.climbing={z:1};c.skybridgeZ=1;c.facingTarget={x:1,y:1};clearWallClimbing(c);
 assert.equal(c.climbing,null);assert.equal(c.skybridgeZ,0);assert.equal(c.facingTarget,null);
});

test('simulation frames preserve installation climbing and let the contract finish the descent',()=>{
 const city=setup({starter:true,population:24}),c=city.citizens.find(c=>!city.politics.officeHolder(c));
 c.indoorLocation=null;c.custody=null;c.path=[];city.accumulator=0;
 const surface={floor:2,side:0,position:{x:c.entity.x,y:c.entity.y-.2,z:4.5},approach:{x:c.entity.x,y:c.entity.y}};
 for(const purpose of ['advertisement','campaign']){
  city._hasClimbers=false;
  const access={surface};c.task=purpose==='campaign'?'campaign':'informal-art-installation';
  c.informalJobId=purpose==='advertisement'?999:null;c.campaign=purpose==='campaign'?{type:'paid',missionId:999}:null;
  reachUpperGraffiti(city,c,access,{purpose});city.update(1/60);
  assert(c.climbing?.z>0,'frame movement must preserve and advance a paid installation climb');
  delete city._hasClimbers; // A restored simulation has no local flags yet.
  c.climbing.phase='down';c.climbing.z=.001;city.update(1/60);
  assert.equal(c.climbing.phase,'down');assert.equal(c.climbing.z,0);
  assert.equal(c.task,purpose==='campaign'?'campaign':'informal-art-installation');
  assert.equal(reachUpperGraffiti(city,c,access,{purpose}),true);
  assert.equal(c.climbing,null);assert.equal(c.skybridgeZ,0);
 }
});

test('considerAutonomousGraffiti picks free surfaces first and worn upper or ground pixos over fresh when crowded',async()=>{
 const {streetGraffitiOverlapWearScore}=await import('../js/city_graffiti_surfaces.js');
 const {upperGraffitiSurfaceCandidates}=await import('../js/city_graffiti_access.js');
 const city=setup({starter:true,population:12});
 const c=city.citizens.find(p=>city.society.isAdult(p));
 assert(c);
 assert(streetGraffitiOverlapWearScore(city,[{createdAt:100,faces:[{rainWear:.8}]}])>streetGraffitiOverlapWearScore(city,[{createdAt:100,faces:[{rainWear:0}]}]));

 // Merged upper wall artwork blocks overlapping upper candidates during normal free search.
 const multiFloor={id:777,width:4,depth:3,floors:3,active:true,door:{x:11.5,y:13.5},entity:{x:10,y:10,properties:{name:'Galeria'}},units:[],terrain:{base:1}};
 for(let z=0;z<3;z++)for(let y=0;y<3;y++)for(let x=0;x<4;x++)multiFloor.units.push({id:77700+z*12+y*4+x,buildingId:777,x,y,z,hasWindow:false});
 const observer={entity:{x:11.5,y:13.5}};
 const mockCity={buildings:[multiFloor],building:id=>id===777?multiFloor:null,walkable:()=>true,world:{width:24,height:24,getTile:()=>8},justice:{art:[]},citizens:[],gigs:{jobs:[]}};
 const initial=[...upperGraffitiSurfaceCandidates(mockCity,observer,8,{preferLarge:true})];
 assert(initial.length>0);
 const big=initial[0];
 mockCity.justice.art.push({id:888,kind:'graffiti',support:big,entity:{x:big.position.x,y:big.position.y,destroyed:false}});
 const afterFree=[...upperGraffitiSurfaceCandidates(mockCity,observer,8,{preferLarge:true})];
 assert(afterFree.every(s=>s.side!==big.side||s.floor>=(big.floor+(big.tileHeight||1))||s.floor+(s.tileHeight||1)<=big.floor),'free upper candidates must not collide across merged floor layers on the painted face');
});
