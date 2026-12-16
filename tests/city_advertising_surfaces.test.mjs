import test from 'node:test';
import assert from 'node:assert/strict';
import {advertisementSurfaces,selectAdvertisementSurface,advertisementSurfaceExists,advertisementSurfaceAvailable,advertisementOwners,advertisementSurfaceLabel} from '../js/city_advertising_surfaces.js';
import {graffitiSurfaceVertices,nearbyGraffitiSurfaces,surfacePatchesOverlap} from '../js/city_graffiti_surfaces.js';
import {wallPosterSupport} from '../js/city_wall_posters.js';
import {surfaceElevation} from '../js/city_terrain.js';
import {CITY_FLOOR_HEIGHT} from '../js/city_building_geometry.js';
import {buildingLeisureSpaces} from '../js/city_balconies.js';
import {upperGraffitiSurfaces} from '../js/city_graffiti_access.js';

function fixture(){
  const building={id:1,active:true,width:4,depth:4,floors:1,rotation:0,ownerId:7,accountId:'building:1',entity:{x:8,y:8},door:{x:10.5,y:12.5},units:[]};
  let tiles=()=>0;
  const city={buildings:[building],building:id=>id===1?building:null,world:{width:32,height:32,getTile:(x,y)=>tiles(x,y)},
    walkable:(x,y)=>x>=0&&y>=0&&x<32&&y<32&&!city.buildings.some(b=>!b.entity.destroyed&&x>=b.entity.x&&x<b.entity.x+b.width&&y>=b.entity.y&&y<b.entity.y+b.depth),
    society:{citizen:id=>id===7?{accountId:'citizen:7'}:null},justice:{art:[]},gigs:{jobs:[]},citizens:[],
    furniture:{benches:[{id:3,x:5.5,y:6.5,angle:0,kind:'bench',seats:[null,null]}]}};
  const company={id:2,door:{x:5.5,y:4.5},entity:{x:4,y:3}};
  return {city,building,company,setTiles:fn=>{tiles=fn;}};
}

function upperFixture(){
  const f=fixture(),{building}=f;building.floors=3;building.terrain={base:surfaceElevation(f.city.world,8,8)+.4};
  building.units=Array.from({length:48},(_,i)=>({id:`room:${i}`,x:i%4,y:Math.floor(i/4)%4,z:Math.floor(i/16),roomType:'storage',ownerId:`citizen:${10+Math.floor(i/16)}`}));
  return f;
}

test('advertisements offer facade, solid wall, bench and standalone sign with separate approach',()=>{
  const {city,company}=fixture();
  for(const surface of ['facade','wall','bench','sign']){
    const candidates=advertisementSurfaces(city,company,{surface});assert(candidates.length,surface);
    for(const support of candidates){assert(advertisementSurfaceExists(city,support),surface);assert(city.walkable(Math.floor(support.approach.x),Math.floor(support.approach.y)));assert(advertisementSurfaceLabel(support));}
  }
});

test('wall supports preserve string room IDs and rent only the covered rooms',()=>{
  const {city,company,building}=fixture();
  building.units=Array.from({length:16},(_,i)=>({id:`office:1:0:${i}`,x:i%4,y:Math.floor(i/4),z:0,ownerId:i<4?'citizen:10':'citizen:20'}));
  const supports=advertisementSurfaces(city,company,{surface:'wall',format:'poster'}),
    single=supports.find(s=>s.side===0&&s.tileWidth===1),wide=supports.find(s=>s.side===0&&s.tileWidth>1);
  assert(single&&wide);
  for(const support of [single,wide]){
    assert.equal(support.unitIds.length,support.tileWidth);
    assert(support.unitIds.every(id=>typeof id==='string'&&building.units.some(u=>u.id===id&&u.y===0)));
    assert.deepEqual(advertisementOwners(city,support),[{accountId:'citizen:10',share:1}]);
    assert(advertisementSurfaceExists(city,support));
  }
});

test('bench poster follows real backrest instead of floating at wall height',()=>{
  const {city,company}=fixture(),support=advertisementSurfaces(city,company,{surface:'bench'})[0];
  assert.equal(support.benchId,3);assert.equal(support.position.x,5.5);assert.equal(support.position.y,6.329);assert(Math.abs(support.position.z-surfaceElevation(city.world,5.5,6.5)-.53)<1e-9);
  const vertices=graffitiSurfaceVertices(city.world,support);assert.equal(vertices.length,12);assert(vertices.every(Number.isFinite));
  city.furniture.benches[0].angle=Math.PI/2;assert.equal(advertisementSurfaceExists(city,support),false);
  city.furniture.benches=[];assert.equal(advertisementSurfaceExists(city,support),false);
});

test('facades and signs disappear when their building is removed or reshaped',()=>{
  for(const surface of ['facade','wall','sign']){
    const {city,company,building}=fixture(),support=advertisementSurfaces(city,company,{surface})[0];
    building.width++;assert.equal(advertisementSurfaceExists(city,support),false,surface);
    building.width--;building.entity.destroyed=true;assert.equal(advertisementSurfaceExists(city,support),false,surface);
  }
});

test('closing a business or blocking its approach preserves installed wall and bench advertisements',()=>{
  for(const surface of ['facade','wall','bench']){
    const {city,company,building}=fixture(),support=advertisementSurfaces(city,company,{surface})[0];
    building.active=false;city.walkable=()=>false;
    assert(advertisementSurfaceExists(city,support),surface);
    assert.deepEqual(advertisementSurfaces(city,company,{surface}),[]);
  }
});

test('paving a road beside an installed facade does not move or erase its banner',()=>{
  const {city,company,setTiles}=fixture(),support=advertisementSurfaces(city,company,{surface:'facade'})[0];
  const side=support.side,position={...support.position},axis=['east','west'].includes(side)?'x':'y',line=Math.floor(position[axis]);
  setTiles((x,y)=>(axis==='x'?x:y)===line?8:0);
  assert(advertisementSurfaceExists(city,support));assert.deepEqual(support.position,position);
  assert.notEqual(advertisementSurfaces(city,company,{surface:'facade'})[0]?.side,side,'new advertisements may prefer another side');
});

test('a rotated rectangular building keeps its facade advertisement on the world footprint',()=>{
  const {city,company,building}=fixture();building.depth=6;building.rotation=1;building.door={x:7.5,y:11.5};
  const support=advertisementSurfaces(city,company,{surface:'facade'})[0];assert(support);
  const horizontal=['north','south'].includes(support.side),along=horizontal?support.position.x:support.position.y,
    start=horizontal?building.entity.x:building.entity.y,length=horizontal?building.width:building.depth;
  assert(along-support.width/2>=start&&along+support.width/2<=start+length,'the whole banner fits its actual wall');
  const boundary=({north:building.entity.y-.025,east:building.entity.x+building.width+.025,south:building.entity.y+building.depth+.025,west:building.entity.x-.025})[support.side];
  assert.equal(horizontal?support.position.y:support.position.x,boundary);
  assert(advertisementSurfaceExists(city,support));
});

test('ground advertisements use paved public tiles and stop existing after repaving or obstruction',()=>{
  const {city,company,setTiles}=fixture();setTiles(()=>8);
  const candidates=advertisementSurfaces(city,company,{surface:'ground',radius:4});assert(candidates.length);
  assert(candidates.every(s=>s.tileWidth===1&&s.tileHeight===1));
  const support=candidates[0];assert(advertisementSurfaceExists(city,support));
  setTiles(()=>0);assert.equal(advertisementSurfaceExists(city,support),false);
});

test('existing artwork and reserved jobs exclude both exact and overlapping surfaces',()=>{
  for(const surface of ['facade','wall','bench','sign']){
    const {city,company}=fixture(),support=advertisementSurfaces(city,company,{surface})[0];
    city.gigs.jobs=[{status:'open',artworkFacadeSupport:support}];
    assert(!advertisementSurfaces(city,company,{surface}).some(s=>s.key===support.key),surface);
    city.gigs.jobs[0].status='cancelled';assert(advertisementSurfaces(city,company,{surface}).some(s=>s.key===support.key));
    city.justice.art=[{entity:{destroyed:false,x:support.position.x,y:support.position.y},support}];
    assert(!advertisementSurfaces(city,company,{surface}).some(s=>s.key===support.key),surface);
    assert(advertisementSurfaceExists(city,support),'installed support remains structurally valid');
  }
});

test('wall and retaining posters can cover paint and graffiti without altering either original layer',()=>{
  for(const surface of ['wall','retaining'])for(const kind of ['painting','graffiti']){
    const {city,company,setTiles}=fixture();if(surface==='retaining')setTiles((x,y)=>x>=7?9:x===6?8:0);
    const support=advertisementSurfaces(city,company,{surface})[0];assert(support,surface);
    const piece={id:1,kind,support:structuredClone(support),layers:[{kind:'graffiti',message:'Pixo anterior'}],entity:{x:support.position.x,y:support.position.y,destroyed:false}};
    city.justice.art=[piece];const original=structuredClone(piece);
    for(const format of [null,'banner','graffiti']){
      assert(!advertisementSurfaces(city,company,{surface,format}).some(s=>s.key===support.key),`${surface}: ${format} keeps occupancy`);
      assert.equal(advertisementSurfaceAvailable(city,support,{format}),false);
    }
    assert(advertisementSurfaces(city,company,{surface,format:'poster'}).some(s=>s.key===support.key));
    assert.equal(advertisementSurfaceAvailable(city,support,{format:'poster'}),true);
    assert.equal(advertisementSurfaceAvailable(city,{...support,paper:{angle:.04,width:.5,height:.7}}),true,'saved paper support infers poster format');
    assert.deepEqual(piece,original,'offering and reserving a poster preserves existing art and layers');
  }
});

test('posters can overlap installed commercial and campaign paper on the same masonry',()=>{
  for(const surface of ['wall','retaining','facade'])for(const type of ['commercial','campaign','legacy']){
    const {city,company,setTiles}=fixture();if(surface==='retaining')setTiles((x,y)=>x>=7?9:x===6?8:0);
    const support=advertisementSurfaces(city,company,{surface,format:'poster'})[0];assert(support,surface);
    const piece={id:1,kind:'banner',format:'poster',materialUsed:'panfletos',commercial:type==='commercial',
      support:structuredClone(support),entity:{x:support.position.x,y:support.position.y,destroyed:false}};
    if(type!=='legacy')piece.support.paper={angle:.2,width:.75,height:.5};
    if(type==='campaign')piece.campaignDecorationId=9;
    city.justice.art=[piece];const original=structuredClone(piece);
    assert.equal(advertisementSurfaceAvailable(city,support,{format:'poster'}),true,`${surface}: ${type}`);
    assert.equal(advertisementSurfaceAvailable(city,{...support,paper:{angle:-.1,width:.75,height:.5}}),true,'saved paper infers its format');
    assert(advertisementSurfaces(city,company,{surface,format:'poster'}).some(s=>s.key===support.key),'discovery keeps the wall available');
    assert.equal(advertisementSurfaceAvailable(city,support,{format:'banner'}),false,'cloth still requires a free support');
    assert.deepEqual(piece,original,'older paper remains intact underneath');
  }
});

test('posters cannot cover cloth banners, painted campaign decorations or unrelated supports',()=>{
  const exclusions=[
    p=>{p.kind='banner';},
    p=>{p.campaignDecorationId=9;},
    p=>{p.support.surface='ground';},
    p=>{p.support.buildingId=99;},
    p=>{p.support.paper={angle:0,width:.5,height:.7};p.support.buildingId=99;},
    p=>{p.support.paper={angle:0,width:.5,height:.7};p.support.side=(p.support.side+1)%4;},
    p=>{p.support.paper={angle:0,width:.5,height:.7};p.support.rotation+=Math.PI/2;},
    p=>{p.support.paper={angle:0,width:.5,height:.7};p.support.position.x+=Math.sin(p.support.rotation);p.support.position.y+=Math.cos(p.support.rotation);}
  ];
  for(const exclude of exclusions){
    const {city,company}=fixture(),support=advertisementSurfaces(city,company,{surface:'wall'})[0];
    const piece={id:1,kind:'painting',support:structuredClone(support),entity:{x:support.position.x,y:support.position.y,destroyed:false}};exclude(piece);city.justice.art=[piece];
    assert.equal(advertisementSurfaceAvailable(city,support,{format:'poster'}),false);
    assert(!advertisementSurfaces(city,company,{surface:'wall',format:'poster'}).some(s=>s.key===support.key));
  }
});

test('poster layering preserves job, graffiti and campaign mission reservations',()=>{
  const {city,company}=fixture(),support=advertisementSurfaces(city,company,{surface:'wall'})[0];
  city.justice.art=[{id:1,kind:'graffiti',support,entity:{x:support.position.x,y:support.position.y,destroyed:false}}];
  city.gigs.jobs=[{id:12,status:'working',artworkSupport:support}];
  assert.equal(advertisementSurfaceAvailable(city,support,{format:'poster'}),false);
  assert.equal(advertisementSurfaceAvailable(city,support,{format:'poster',jobId:12}),true);
  assert(!advertisementSurfaces(city,company,{surface:'wall',format:'poster'}).some(s=>s.key===support.key));
  city.gigs.jobs=[];city.citizens=[{graffitiMission:{surface:support}}];
  assert.equal(advertisementSurfaceAvailable(city,support,{format:'poster'}),false);
  assert(!advertisementSurfaces(city,company,{surface:'wall',format:'poster'}).some(s=>s.key===support.key));
  city.citizens=[];const mission={id:30,kind:'poster',status:'assigned',destination:{support}};
  city.politics={campaigns:{materials:{missions:[mission]}}};
  for(const status of ['assigned','active']){
    mission.status=status;assert.equal(advertisementSurfaceAvailable(city,support,{format:'poster'}),false);
    assert.equal(advertisementSurfaceAvailable(city,support,{format:'poster',campaignMissionId:30}),true);
    assert(!advertisementSurfaces(city,company,{surface:'wall',format:'poster'}).some(s=>s.key===support.key));
  }
  mission.status='interrupted';assert.equal(advertisementSurfaceAvailable(city,support,{format:'poster'}),true);
});

test('poster layering still rejects demolished walls and newly opened windows',()=>{
  const {city,company,building}=fixture(),support=advertisementSurfaces(city,company,{surface:'wall',format:'poster'}).find(s=>s.tileWidth===1&&s.side===0);assert(support);
  city.justice.art=[{id:1,kind:'painting',support,entity:{x:support.position.x,y:support.position.y,destroyed:false}}];
  assert(advertisementSurfaceExists(city,support));building.entity.destroyed=true;
  assert.equal(advertisementSurfaceExists(city,support),false);assert.deepEqual(advertisementSurfaces(city,company,{surface:'wall',format:'poster'}),[]);
  building.entity.destroyed=false;
  const x=Math.floor(support.position.x-building.entity.x),unit={id:1,x,y:0,z:0,hasWindow:true,windowMask:1};
  building.units=[unit];
  assert.equal(advertisementSurfaceExists(city,support),false,'an opening prevents attaching paper to that wall');
  assert(!advertisementSurfaces(city,company,{surface:'wall',format:'poster'}).some(s=>s.key===support.key));
});

test('an advertisement reservation also excludes spontaneous and autonomous graffiti',()=>{
  const {city,company}=fixture(),support=advertisementSurfaces(city,company,{surface:'wall'})[0];
  const job={id:12,status:'working',artworkFacadeSupport:support};city.gigs.jobs=[job];
  assert(!nearbyGraffitiSurfaces(city,{entity:company.door},18).some(candidate=>candidate.key===support.key));
  assert.equal(advertisementSurfaceAvailable(city,support),false);
  assert.equal(advertisementSurfaceAvailable(city,support,{jobId:12}),true);
  job.status='cancelled';assert(nearbyGraffitiSurfaces(city,{entity:company.door},18).some(candidate=>candidate.key===support.key));
});

test('completion occupancy checks ignore only their own job and artwork',()=>{
  const {city,company}=fixture(),support=advertisementSurfaces(city,company,{surface:'bench'})[0];
  city.gigs.jobs=[{id:1,status:'working',artworkFacadeSupport:support}];
  city.justice.art=[{id:20,support,entity:{destroyed:false}}];
  assert.equal(advertisementSurfaceAvailable(city,support,{jobId:1}),false,'another artwork occupied the reserved surface');
  assert.equal(advertisementSurfaceAvailable(city,support,{jobId:1,artId:20}),true);
  city.gigs.jobs.push({id:2,status:'open',artworkFacadeSupport:support});
  assert.equal(advertisementSurfaceAvailable(city,support,{jobId:1,artId:20}),false,'another job keeps its reservation');
  city.gigs.jobs.pop();city.citizens=[{graffitiMission:{surface:support}}];
  assert.equal(advertisementSurfaceAvailable(city,support,{jobId:1,artId:20}),false,'a concurrent painting mission blocks installation');
});

test('ordinary commissioned banners reserve their rendered facade height even without a saved z coordinate',()=>{
  const {city,company}=fixture(),support=advertisementSurfaces(city,company,{surface:'facade'})[0],
    legacy={kind:'facade-banner',buildingId:support.buildingId,side:support.side,rotation:support.rotation,position:{x:support.position.x,y:support.position.y}};
  city.justice.art=[{id:1,support:legacy,entity:{destroyed:false}}];
  assert.equal(advertisementSurfaceAvailable(city,support),false);
  city.justice.art=[];city.gigs.jobs=[{id:2,status:'open',artworkFacadeSupport:legacy}];
  assert.equal(advertisementSurfaceAvailable(city,support),false);
});

test('a facade poster covers wall paint while a cloth banner still needs free masonry',()=>{
  const {city,company}=fixture(),support=advertisementSurfaces(city,company,{surface:'facade'})[0],
    painted={...support,kind:'street-graffiti',surface:'wall',side:['north','east','south','west'].indexOf(support.side),height:1.64};
  city.justice.art=[{id:30,kind:'graffiti',support:painted,entity:{x:painted.position.x,y:painted.position.y}}];
  assert(advertisementSurfaces(city,company,{surface:'facade',format:'poster'}).some(s=>s.key===support.key));
  assert(!advertisementSurfaces(city,company,{surface:'facade',format:'banner'}).some(s=>s.key===support.key));
});

test('private wall rent follows covered co-owners while public surfaces pay treasury',()=>{
  const {city,building}=fixture();building.units=[{id:1,ownerId:'citizen:10'},{id:2,ownerId:'citizen:20'},{id:3,ownerId:'citizen:10'}];
  assert.deepEqual(advertisementOwners(city,{buildingId:1,unitIds:[1,2,3]}),[{accountId:'citizen:10',share:2/3},{accountId:'citizen:20',share:1/3}]);
  assert.deepEqual(advertisementOwners(city,{buildingId:1,unitIds:[2]}),[{accountId:'citizen:20',share:1}]);
  building.units=[];assert.deepEqual(advertisementOwners(city,{buildingId:1}),[{accountId:'citizen:7',share:1}]);
  building.municipal=true;assert.deepEqual(advertisementOwners(city,{buildingId:1}),[{accountId:'treasury',share:1}]);
  assert.deepEqual(advertisementOwners(city,{surface:'bench',benchId:3}),[{accountId:'treasury',share:1}]);
});

test('signs keep clear of doors, roads, trees and benches',()=>{
  const {city,company,setTiles}=fixture(),support=advertisementSurfaces(city,company,{surface:'sign'})[0];assert(support);
  city.nature={tiles:new Map([[`${Math.floor(support.position.x)},${Math.floor(support.position.y)}`,1]])};
  assert.equal(advertisementSurfaceExists(city,support),false);assert.equal(advertisementSurfaces(city,company,{surface:'sign'}).length,0);
  city.nature.tiles.clear();setTiles(()=>8);assert.equal(advertisementSurfaces(city,company,{surface:'sign'}).length,0);
});

test('radius bounds candidate discovery and unknown surface names produce no options',()=>{
  const {city,company}=fixture();assert.deepEqual(advertisementSurfaces(city,company,{surface:'bench',radius:1}),[]);
  assert.deepEqual(advertisementSurfaces(city,company,{surface:'unknown'}),[]);
});

test('an advertising area finds a distant neighborhood while keeping the existing local radius',()=>{
  const {city,company,building}=fixture();building.entity={x:24,y:24};building.door={x:26.5,y:28.5};
  for(const surface of ['wall','facade']){
    assert.deepEqual(advertisementSurfaces(city,company,{surface}),[],'the distant building is outside the company neighborhood');
    const supports=advertisementSurfaces(city,company,{surface,areaBuildingId:building.id});assert(supports.length,surface);
    assert(supports.every(support=>Math.hypot(support.approach.x-company.door.x,support.approach.y-company.door.y)>18));
    assert(supports.every(support=>Math.hypot(support.approach.x-building.door.x,support.approach.y-building.door.y)<=18));
  }
  assert.equal(company.id,2);assert.deepEqual(company.door,{x:5.5,y:4.5});
});

test('invalid or destroyed advertising areas have no surfaces; null keeps the company origin',()=>{
  const {city,company,building}=fixture();
  assert.deepEqual(advertisementSurfaces(city,company,{areaBuildingId:null}),advertisementSurfaces(city,company));
  assert.deepEqual(advertisementSurfaces(city,company,{areaBuildingId:999}),[]);
  building.entity.destroyed=true;assert.deepEqual(advertisementSurfaces(city,company,{areaBuildingId:building.id}),[]);
});

test('requesting walls in an empty paved square does not inspect ground or retaining terrain',()=>{
  const {city,company}=fixture();city.buildings=[];
  city.world.getTile=()=>{throw new Error('wall discovery must not enumerate terrain');};
  assert.deepEqual(advertisementSurfaces(city,company,{surface:'wall'}),[]);
});

test('each surface search reads citizen missions once and rebuilds reservations on the next search',()=>{
  const {city,company}=fixture();let reads=0;
  city.citizens=Array.from({length:1024},()=>({get graffitiMission(){reads++;return null;}}));
  const supports=advertisementSurfaces(city,company,{surface:'wall'});assert(supports.length>4);
  assert.equal(reads,1024,'mission lookup must not scale with candidate count');
  const support=supports[0];city.citizens.push({graffitiMission:{surface:support}});
  assert(!advertisementSurfaces(city,company,{surface:'wall'}).some(s=>s.key===support.key));
  city.citizens.pop();assert(advertisementSurfaces(city,company,{surface:'wall'}).some(s=>s.key===support.key));
});

test('single-candidate selection preserves list order, key selection and ties for every surface',()=>{
  const {city,company,setTiles}=fixture();setTiles((x,y)=>x>=18?9:x===17?8:0);
  city.furniture.benches.push({id:4,x:5.5,y:2.5,angle:Math.PI,kind:'bench'});
  for(const surface of ['wall','ground','retaining','facade','bench','sign']){
    const options={surface,format:'poster'},all=advertisementSurfaces(city,company,options);
    assert(all.length,surface);
    assert.deepEqual(selectAdvertisementSurface(city,company,options),all[0],surface);
    assert.deepEqual(selectAdvertisementSurface(city,company,options,all.at(-1).key),all.at(-1),surface);
    assert.equal(selectAdvertisementSurface(city,company,options,'missing'),null,surface);
  }
});

test('automatic wall posters prefer a continuous masonry band over nearby single tiles',()=>{
  const {city,company}=fixture(),options={surface:'wall',format:'poster'},
    support=selectAdvertisementSurface(city,company,options),legacy=selectAdvertisementSurface(city,company,{surface:'wall',format:'banner'});
  assert(support.tileWidth>1,'a broad solid band leaves room for positions across tile seams');
  assert.equal(legacy.tileWidth,1,'other formats preserve their nearest-surface selection');
  assert(advertisementSurfaceExists(city,support));
  assert.deepEqual(support,advertisementSurfaces(city,company,options)[0]);
});

test('successive wall posters use free masonry before layering installed paper',()=>{
  const {city,company}=upperFixture(),options={surface:'wall',format:'poster'};
  const overlapsPaper=(candidate,piece)=>surfacePatchesOverlap(candidate,piece.support);
  for(let id=1;id<=6;id++){
    const candidates=advertisementSurfaces(city,company,options),support=selectAdvertisementSurface(city,company,options);
    assert(candidates.some(candidate=>city.justice.art.every(piece=>!overlapsPaper(candidate,piece))),'free wall positions remain');
    assert.deepEqual(support,candidates[0],'automatic selection agrees with the ordered list');
    assert(city.justice.art.every(piece=>!overlapsPaper(support,piece)),'installed sheets do not keep attracting the next poster');
    const paper=wallPosterSupport(support,id);
    city.justice.art.push({id,kind:'banner',format:'poster',materialUsed:'panfletos',commercial:true,support:paper,entity:{x:support.position.x,y:support.position.y}});
  }
  assert(new Set(city.justice.art.map(piece=>`${piece.support.side}:${piece.support.floor||0}`)).size>1,'posters spread across faces or floors');
});

test('posters move sideways into the unused part of one wide wall on one floor',()=>{
  const {city,building,company}=fixture(),options={surface:'wall',format:'poster'};
  building.width=8;company.door={x:9.5,y:6.5};city.walkable=(x,y)=>x>=8&&x<16&&y===7;
  const original=selectAdvertisementSurface(city,company,options);assert(original.tileWidth>1);
  const paper={...wallPosterSupport(original,1),paper:{angle:0,width:1,height:.6,offsetX:-.8,offsetZ:0}};
  city.justice.art=[{id:1,kind:'banner',format:'poster',materialUsed:'panfletos',support:paper,entity:{x:paper.position.x,y:paper.position.y}}];
  const candidates=advertisementSurfaces(city,company,options),chosen=selectAdvertisementSurface(city,company,options);
  assert(candidates.every(s=>s.side===original.side&&(s.floor||0)===0),'only this face and floor are reachable');
  assert.equal(chosen.side,original.side);assert.equal(chosen.position.z,original.position.z);
  assert.notEqual(chosen.position.x,original.position.x,'the next sheet shifts sideways');
  assert(surfacePatchesOverlap(chosen,{...paper,paper:null}),'the free patch lies within the original broad support');
  assert(!surfacePatchesOverlap(chosen,paper),'only the visible sheet crowds the wall');
  assert(!surfacePatchesOverlap(wallPosterSupport(chosen,2),paper),'the rendered second sheet uses the free space');
  assert.deepEqual(chosen,candidates[0]);
});

test('poster ranking counts visible paper patches across different support keys and leaves paint unpenalized',()=>{
  const {city,company}=fixture(),options={surface:'wall',format:'poster'},
    original=selectAdvertisementSurface(city,company,options);
  city.justice.art=[{id:1,kind:'graffiti',support:structuredClone(original),entity:{x:original.position.x,y:original.position.y}}];
  assert.deepEqual(selectAdvertisementSurface(city,company,options),original,'paint remains available without a paper-layer penalty');
  const prior=advertisementSurfaces(city,company,options).find(s=>s.key!==original.key&&s.side===original.side&&s.tileWidth>1&&Math.abs(s.position.x-original.position.x)<.6);
  assert(prior,'another structural support covers the same wall patch');
  const paper={...wallPosterSupport(prior,3),paper:{angle:0,width:.4,height:.3,offsetX:original.position.x-prior.position.x,offsetZ:0}};
  assert(surfacePatchesOverlap(original,paper));
  city.justice.art=[{id:2,kind:'banner',format:'poster',materialUsed:'panfletos',support:paper,entity:{x:prior.position.x,y:prior.position.y}}];
  const chosen=selectAdvertisementSurface(city,company,options);
  assert(!surfacePatchesOverlap(chosen,paper),'paper occupancy follows its physical patch rather than its support key');
  assert.deepEqual(chosen,advertisementSurfaces(city,company,options)[0]);
  assert.deepEqual(selectAdvertisementSurface(city,company,options,original.key),original,'an explicit support can still overlap paper');
});

test('saturated facade posters remain available and prefer fewer installed layers on separate floors',()=>{
  const {city,company}=upperFixture(),options={surface:'facade',format:'poster'},supports=advertisementSurfaces(city,company,options);
  assert.equal(supports.length,3);
  for(const [index,support] of [supports[0],supports[0],supports[1],supports[2]].entries()){
    city.justice.art.push({id:index+1,kind:'banner',format:'poster',materialUsed:'panfletos',support:wallPosterSupport(support,index+1),entity:{x:support.position.x,y:support.position.y}});
  }
  const ranked=advertisementSurfaces(city,company,options),chosen=selectAdvertisementSurface(city,company,options);
  assert.equal(ranked.length,3,'paper does not remove structural supports from discovery');
  assert.deepEqual(chosen,supports[1],'one existing layer wins over the closest two-layer position');
  assert.deepEqual(chosen,ranked[0]);
  assert.equal(advertisementSurfaceAvailable(city,chosen,{format:'poster'}),true);
  assert.deepEqual(selectAdvertisementSurface(city,company,options,supports[0].key),supports[0]);
});

test('automatic poster selection searches farther buildings for free paper space',()=>{
  const {city,building,company}=fixture(),far={...building,id:2,entity:{x:17,y:8},door:{x:19.5,y:12.5}};
  city.buildings.push(far);city.building=id=>city.buildings.find(b=>b.id===id);
  const options={surface:'facade',format:'poster'},near=selectAdvertisementSurface(city,company,options);
  assert.equal(near.buildingId,building.id);
  city.justice.art=[{id:1,kind:'banner',format:'poster',materialUsed:'panfletos',support:wallPosterSupport(near,1),entity:{x:near.position.x,y:near.position.y}}];
  const chosen=selectAdvertisementSurface(city,company,options);
  assert.equal(chosen.buildingId,far.id,'distance pruning must preserve a farther unoccupied candidate');
  assert.deepEqual(chosen,advertisementSurfaces(city,company,options)[0]);
});

test('single-floor discovery preserves every horizontal band, including dynamic wide shapes',()=>{
  const {city,building,company}=upperFixture();
  building.width=10;building.depth=3;building.floors=5;
  building.units=Array.from({length:150},(_,i)=>({id:`u:${i}`,x:i%10,y:Math.floor(i/10)%3,z:Math.floor(i/30),roomType:'storage'}));
  const actor={entity:company.door},options={ignoreOccupancy:true};
  const all=upperGraffitiSurfaces(city,actor,18,options);
  assert(all.some(s=>s.tileHeight>1));assert(all.some(s=>s.tileWidth>6&&s.tileHeight===1));
  assert.deepEqual(upperGraffitiSurfaces(city,actor,18,{...options,singleFloorOnly:true}),all.filter(s=>s.tileHeight===1));
});

test('automatic selection agrees with exhaustive ranking across buildings, ties and occupied walls',()=>{
  const {city,building,company}=upperFixture();
  const far={...building,id:2,entity:{x:20,y:8},door:{x:22.5,y:12.5},units:building.units.map(u=>({...u,id:`far:${u.id}`}))};
  city.buildings.push(far);city.building=id=>city.buildings.find(b=>b.id===id);
  for(const surface of ['wall','facade','sign'])for(const x of [9.5,16,22.5]){
    company.door={x,y:6.5};city.gigs.jobs=[];
    const options={surface,format:'poster'},all=advertisementSurfaces(city,company,options);
    assert(all.length>1,surface);
    assert.deepEqual(selectAdvertisementSurface(city,company,options),all[0]);
    assert.deepEqual(selectAdvertisementSurface(city,company,options,all.at(-1).key),all.at(-1));
    city.gigs.jobs.push({id:1,status:'open',artworkFacadeSupport:all[0]});
    assert.deepEqual(selectAdvertisementSurface(city,company,options),advertisementSurfaces(city,company,options)[0]??null);
  }
});

test('spatial occupancy includes large surfaces crossing cells and distant artwork entity anchors',()=>{
  const {city,company}=fixture(),support=advertisementSurfaces(city,company,{surface:'wall'})[0];
  const broad={...support,key:'distant-wide',position:{...support.position,x:support.position.x+12},width:30,rotation:0};
  const local={...support,rotation:0};
  city.gigs.jobs=[{id:1,status:'open',artworkFacadeSupport:broad}];
  assert.equal(advertisementSurfaceAvailable(city,local),false);
  city.gigs.jobs=[];
  city.justice.art=[{id:1,kind:'painting',entity:{x:support.position.x,y:support.position.y},support:{...support,key:'different',position:{x:0,y:0,z:0}}}];
  assert(!nearbyGraffitiSurfaces(city,{entity:company.door},18,{surface:'wall'}).some(s=>s.key===support.key));
  city.justice.art=[{id:1,entity:{x:0,y:0},support:{...support,position:{x:0,y:0,z:0}}}];
  assert.equal(advertisementSurfaceAvailable(city,support),false,'support identity remains reserved after its position changes');
});

test('upper wall and facade advertisements keep each floor height, owner and stable identity',()=>{
  const {city,company,building}=upperFixture();
  for(const surface of ['wall','facade']){
    const all=advertisementSurfaces(city,company,{surface,format:'poster'}),upper=all.filter(s=>s.floor>0);
    assert(upper.some(s=>s.floor===1),surface);assert(upper.some(s=>s.floor===2),surface);
    assert.equal(new Set(all.map(s=>s.key)).size,all.length);
    for(const support of upper){
      assert.equal(support.tileHeight||1,1,'an installation belongs to one floor');
      assert.equal(support.position.z,building.terrain.base+support.floor*CITY_FLOOR_HEIGHT+(surface==='wall'?.9:1.59));
      assert(support.unitIds.length>0);assert(support.unitIds.every(id=>building.units.some(unit=>unit.id===id&&unit.z===support.floor)));
      assert.deepEqual(advertisementOwners(city,support),[{accountId:`citizen:${10+support.floor}`,share:1}]);
      assert(city.walkable(Math.floor(support.approach.x),Math.floor(support.approach.y)));
      assert(support.accessPoint);assert(advertisementSurfaceExists(city,support));
      assert(advertisementSurfaceExists(city,JSON.parse(JSON.stringify(support))));
    }
    const groundKeys=all.filter(s=>!s.floor).map(s=>s.key);
    building.floors=1;
    assert.deepEqual(advertisementSurfaces(city,company,{surface,format:'poster'}).map(s=>s.key),groundKeys,'ground support keys survive the expansion');
    building.floors=3;
  }
});

test('upper installations reserve their own floor without hiding the same wall below',()=>{
  for(const surface of ['wall','facade']){
    const {city,company}=upperFixture(),all=advertisementSurfaces(city,company,{surface,format:'poster'}),
      upper=all.find(s=>s.floor===1&&(surface==='facade'||s.tileWidth===1)&&all.some(below=>!below.floor&&below.side===s.side&&Math.abs(below.position.x-s.position.x)<.001&&Math.abs(below.position.y-s.position.y)<.001)),
      below=all.find(s=>!s.floor&&s.side===upper.side&&Math.abs(s.position.x-upper.position.x)<.001&&Math.abs(s.position.y-upper.position.y)<.001);
    assert(upper&&below,surface);
    for(const kind of ['job','art','campaign']){
      const reserved=structuredClone(upper);
      if(kind==='job')city.gigs.jobs=[{id:91,status:'working',artworkFacadeSupport:reserved}];
      if(kind==='art')city.justice.art=[{id:91,kind:'banner',entity:{x:upper.position.x,y:upper.position.y},support:reserved}];
      if(kind==='campaign')city.politics={campaigns:{materials:{missions:[{id:91,kind:'poster',status:'active',destination:{support:reserved}}]}}};
      const available=advertisementSurfaces(city,company,{surface,format:'poster'});
      assert(!available.some(s=>s.key===upper.key),`${surface}: ${kind}`);
      assert(available.some(s=>s.key===below.key),`${surface}: ${kind} leaves the lower floor available`);
      city.gigs.jobs=[];city.justice.art=[];city.politics=null;
    }
  }
});

test('upper paper can cover paint and disappears after its wall, window or floor changes',()=>{
  for(const surface of ['wall','facade']){
    const {city,company,building}=upperFixture(),support=advertisementSurfaces(city,company,{surface,format:'poster'}).find(s=>s.floor===2&&(surface==='facade'||s.tileWidth===1));
    const painted={...structuredClone(support),kind:'street-graffiti',surface:'wall',side:surface==='facade'?['north','east','south','west'].indexOf(support.side):support.side};
    city.justice.art=[{id:92,kind:'painting',support:painted,entity:{x:support.position.x,y:support.position.y}}];
    assert(advertisementSurfaces(city,company,{surface,format:'poster'}).some(s=>s.key===support.key),surface);
    assert(!advertisementSurfaces(city,company,{surface,format:'banner'}).some(s=>s.key===support.key),surface);
    city.justice.art=[];
    const unit=building.units.find(unit=>unit.id===support.unitIds[0]);unit.hasWindow=true;unit.windowMask=[1,8,2,4][painted.side];
    assert(!advertisementSurfaceExists(city,support),'a new window invalidates an upper wall');
    assert(!advertisementSurfaces(city,company,{surface,format:'poster'}).some(s=>s.key===support.key));
    unit.hasWindow=false;building.floors=2;
    assert(!advertisementSurfaceExists(city,support),'removing the floor invalidates the installation');
    building.floors=3;building.units=building.units.filter(unit=>unit.id!==support.unitIds[0]);
    assert(!advertisementSurfaceExists(city,support),'removing a supporting room invalidates the installation');
  }
});

test('upper floor discovery shares the occupancy index and excludes unsupported floor records',()=>{
  const {city,company,building}=upperFixture();let reads=0;
  city.citizens=Array.from({length:32},()=>({get graffitiMission(){reads++;return null;}}));
  building.units.push({id:'stale-floor',x:0,y:0,z:8,roomType:'storage'});
  const all=advertisementSurfaces(city,company,{surface:'wall',format:'poster'});
  assert(all.some(s=>s.floor>0));assert(!all.some(s=>s.floor>=building.floors));
  assert.equal(reads,32,'candidate count must not multiply citizen mission reads');
});

test('upper advertisements leave balcony doors and platforms clear',()=>{
  const {city,company,building}=upperFixture(),before=advertisementSurfaces(city,company,{surface:'wall',format:'poster'});
  building.type='residential';building.architecture='modern';building.layoutRevision=1;
  for(const unit of building.units)unit.roomType='bedroom';
  const balconies=buildingLeisureSpaces(building).filter(space=>space.kind==='balcony');assert(balconies.length);
  for(const balcony of balconies){
    const side=[1,8,2,4].indexOf(balcony.doorBit),support=before.find(s=>s.side===side&&s.unitIds.includes(balcony.unitId)&&s.tileWidth===1);assert(support);
    assert(!advertisementSurfaceExists(city,support),'a new balcony invalidates the previous wall support');
    assert(!advertisementSurfaces(city,company,{surface:'wall',format:'poster'}).some(s=>s.key===support.key));
  }
});

test('advertisementSurfaces with buildingId restricts wall discovery to the requested building',()=>{
  const {city,company,building}=upperFixture();
  const neighbor={id:9,active:true,width:3,depth:3,floors:2,rotation:0,ownerId:7,accountId:'building:9',entity:{x:2,y:8},door:{x:3.5,y:11.5},
    terrain:{base:surfaceElevation(city.world,2,8)+.4},
    units:Array.from({length:18},(_,i)=>({id:`n-room:${i}`,x:i%3,y:Math.floor(i/3)%3,z:Math.floor(i/9),roomType:'storage',ownerId:'citizen:10'}))};
  city.buildings.push(neighbor);
  const prevBuilding=city.building;city.building=id=>id===9?neighbor:prevBuilding(id);
  const all=advertisementSurfaces(city,company,{surface:'wall',format:'poster',radius:18});
  const buildingIds=new Set(all.map(s=>s.buildingId));
  assert(buildingIds.has(building.id)&&buildingIds.has(neighbor.id),'unfiltered search includes nearby neighbor buildings');
  const targeted=advertisementSurfaces(city,company,{surface:'wall',format:'poster',radius:18,buildingId:building.id});
  assert(targeted.length>0&&targeted.every(s=>s.buildingId===building.id),'buildingId filter skips neighbor buildings cleanly');
});
