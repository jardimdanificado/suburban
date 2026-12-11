import {drawNoticePoster} from './city_advertisement_identity.js';
import {openPositions} from './city_employment.js';
import {SKILLS} from './city_economy.js';
import {economicPolicy} from './city_economic_policies.js';
import {graffitiWallHasWindow,graffitiWallHasBalcony,graffitiWallHasDoor} from './city_graffiti_surfaces.js';
import {advertisementSurfaceAvailable} from './city_advertising_surfaces.js';
import {surfaceElevation,terrainWalkable,isRoadAt} from './city_terrain.js';
import {wallPosterSupport,createWallPosterMesh} from './city_wall_posters.js';
import {surfaceOccupancyIndex} from './city_surface_occupancy.js';

const HOUSING=new Set(['residential','luxury_housing','super_popular_housing','popular_housing','popular_luxury_housing']);
const TOWERS=new Set(['office_tower','industrial_tower','farm_tower']);
const live=building=>building?.entity&&!building.entity.destroyed;
const validAmount=value=>Number.isSafeInteger(value)&&value>=0;

/** Derive notices from current offers, without adding entities, fees or saved state. */
export function buildingNoticePosters(city,building){
  if(!live(building))return [];
  const notices=[],issuer=building.entity.properties?.name||'',b=building;
  if(b.active&&b.jobs>0&&Array.isArray(b.workers)&&validAmount(b.wage)&&b.balance>=b.wage*60){
    const positions=openPositions(city,b),skill=city.economy.jobSkill(b),amount=b.wage*60;
    if(positions>0&&validAmount(amount))notices.push({kind:'job',id:b.id,title:SKILLS[skill]||'Trabalho',
      details:`${positions} ${positions===1?'vaga disponível':'vagas disponíveis'}`,amount,period:'BASE / HORA',issuer});
  }
  if(HOUSING.has(b.type)){
    const candidates=[],seen=new Set();
    for(const unit of b.units||[]){
      if(!unit.homeId||seen.has(unit.homeId))continue;
      seen.add(unit.homeId);
      const home=city.housing?.homes.get(unit.homeId);
      if(!home||city.housing.isSocial(home))continue;
      const units=city.housing.units(home);
      if(!units.length||!units.some(u=>u.roomType==='bedroom')||units.some(u=>!u.forRent||u.tenantId||u.occupantId||!validAmount(u.rent)))continue;
      const amount=units.reduce((sum,u)=>sum+u.rent,0);
      if(validAmount(amount))candidates.push({home,units,amount});
    }
    candidates.sort((a,z)=>a.amount-z.amount||String(a.home.id).localeCompare(String(z.home.id)));
    if(candidates.length){
      const {home,units,amount}=candidates[0],floor=Math.min(...units.map(u=>u.z||0));
      notices.push({kind:'rent',id:b.id,title:units.length===1?'Quarto':'Moradia',
        details:`${units.length} ${units.length===1?'cômodo':'cômodos'} · ${floor===0?'térreo':`${floor}º andar`}`,
        amount,period:'/ DIA',issuer,homeId:home.id});
    }
  }else if(b.active&&TOWERS.has(b.type)){
    const floors=new Map();
    for(const unit of b.units||[]){let row=floors.get(unit.z);if(!row)floors.set(unit.z,row=[]);row.push(unit);}
    const candidates=[];
    for(const [floor,units]of floors){
      if(!units.length||units.some(u=>!u.forRent||u.tenantId||u.occupantId&&u.occupantId!==b.accountId||!validAmount(u.rent)))continue;
      const listedRent=units.reduce((sum,u)=>sum+u.rent,0),
        amount=Math.max(city.currency.price(100),Math.round(listedRent*(b.municipal?1-economicPolicy(city,'municipalRentDiscount'):1)));
      if(validAmount(amount))candidates.push({floor,units,amount});
    }
    candidates.sort((a,z)=>a.amount-z.amount||a.floor-z.floor);
    if(candidates.length){const {floor,units,amount}=candidates[0];
      notices.push({kind:'rent',id:b.id,title:b.type==='farm_tower'?'Andar agrícola':b.type==='industrial_tower'?'Andar industrial':'Andar comercial',
        details:`${floor===0?'Térreo':`${floor}º andar`} · ${units.length} cômodos`,amount,period:'/ DIA',issuer,floor});
    }
  }
  return notices;
}

const edges=[{dx:0,dy:-1,rotation:Math.PI},{dx:1,dy:0,rotation:Math.PI/2},{dx:0,dy:1,rotation:0},{dx:-1,dy:0,rotation:-Math.PI/2}];
const overlaps=(a,b)=>{
  if(!a?.position||!b?.position)return false;
  if(Math.abs(Math.sin((a.rotation||0)-(b.rotation||0)))>.01)return false;
  const dx=a.position.x-b.position.x,dy=a.position.y-b.position.y,angle=a.rotation||0;
  return Math.abs(dx*Math.sin(angle)+dy*Math.cos(angle))<.2&&
    Math.abs(dx*Math.cos(angle)-dy*Math.sin(angle))<((a.width||1)+(b.width||1))/2+.12&&
    Math.abs(a.position.z-b.position.z)<((a.height||.5)+(b.height||.5))/2+.08;
};

/** Prefer clear masonry; an open-air workplace can use a clear sign beside its entrance. */
export function noticePosterSupport(city,building,seed=0,reserved=[],occupancy=null){
  if(!live(building)||!building.door)return null;
  const available=support=>!reserved.some(other=>overlaps(support,other))&&advertisementSurfaceAvailable(city,support,{format:'banner',occupancy}),
    base=building.terrain?.base??surfaceElevation(city.world,building.entity.x,building.entity.y),
    center={x:building.entity.x+building.width/2,y:building.entity.y+building.depth/2},
    dx=building.door.x-center.x,dy=building.door.y-center.y,nx=Math.abs(dx)>Math.abs(dy)?Math.sign(dx):0,ny=nx?0:Math.sign(dy)||1,
    entranceSide=edges.findIndex(edge=>edge.dx===nx&&edge.dy===ny);
  if(building.constructionKind!=='open-air'){
    const cells=new Set([...(building.units||[]),...(building.circulation||[])].map(u=>`${u.x},${u.y},${u.z}`)),candidates=[];
    for(const unit of building.units||[])if(unit.z===0)for(let side=0;side<edges.length;side++){
      const {dx,dy,rotation}=edges[side];
      if(cells.has(`${unit.x+dx},${unit.y+dy},0`))continue;
      const position={x:building.entity.x+unit.x+.5+dx*.515,y:building.entity.y+unit.y+.5+dy*.515,z:base+.87},
        approach={x:position.x+dx*.55,y:position.y+dy*.55},
        support={kind:'street-graffiti',surface:'wall',key:`notice:wall:${building.id}:${unit.id}:${side}`,buildingId:building.id,
          side,unitIds:[unit.id],floor:0,position,approach,rotation,width:.86,height:.43};
      if(!city.walkable(Math.floor(approach.x),Math.floor(approach.y))||graffitiWallHasWindow(building,support)||
        graffitiWallHasBalcony(building,support)||graffitiWallHasDoor(building,support))continue;
      candidates.push(support);
    }
    candidates.sort((a,b)=>Number(b.side===entranceSide)-Number(a.side===entranceSide)||
      Math.hypot(a.position.x-building.door.x,a.position.y-building.door.y)-Math.hypot(b.position.x-building.door.x,b.position.y-building.door.y)||a.key.localeCompare(b.key));
    for(const support of candidates)if(available(support))return wallPosterSupport(support,seed);
  }
  for(const offset of [1.6,-1.6,2.6,-2.6]){
    const position={x:building.door.x+ny*offset+nx*.4,y:building.door.y-nx*offset+ny*.4},tx=Math.floor(position.x),ty=Math.floor(position.y),
      inside=city.buildings.some(b=>live(b)&&position.x>=b.entity.x&&position.x<b.entity.x+b.width&&position.y>=b.entity.y&&position.y<b.entity.y+b.depth);
    if(inside||!city.walkable(tx,ty)||!terrainWalkable(city.world,tx,ty)||isRoadAt(city.world,tx,ty)||city.occupied?.has(`${tx},${ty}`)||city.nature?.tiles?.has(`${tx},${ty}`)||
      city.buildings.some(b=>live(b)&&b.door&&Math.hypot(b.door.x-position.x,b.door.y-position.y)<1.3)||
      (city.furniture?.benches||[]).some(b=>Math.hypot(b.x-position.x,b.y-position.y)<.9))continue;
    const support={kind:'notice-stand',surface:'sign',key:`notice:stand:${building.id}:${offset}`,buildingId:building.id,
      position:{...position,z:surfaceElevation(city.world,position.x,position.y)+.95},rotation:Math.atan2(nx,ny),width:1.05,height:.525};
    if(available(support))return support;
  }
  return null;
}

function disposeNotice(renderer,key,record){
  record.disposed=true;renderer.scene.remove(record.group);
  record.group.traverse(object=>{object.geometry?.dispose();object.material?.dispose();});
  record.texture.dispose?.();renderer.noticePosterMeshes.delete(key);
}
function noticeGroup(THREE,texture,support){
  const group=new THREE.Group();
  if(support.paper)group.add(createWallPosterMesh(THREE,texture,support));
  else{
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(support.width,support.height),new THREE.MeshLambertMaterial({map:texture,side:THREE.DoubleSide}));
    panel.position.set(0,0,0);group.add(panel);
    for(const side of [-1,1]){
      const post=new THREE.Mesh(new THREE.BoxGeometry(.04,.95,.04),new THREE.MeshLambertMaterial({color:0x6c5943}));
      post.position.set(side*support.width*.4,-.47,-.035);group.add(post);
    }
    group.position.set(support.position.x,support.position.z,support.position.y);group.rotation.y=support.rotation;
  }
  return group;
}

/** Transient scene decoration follows live availability and never enters city saves. */
export function syncCityNoticePosters(renderer,THREE,city,world){
  if(!city?.buildings||!globalThis.document)return;
  const records=renderer.noticePosterMeshes??=new Map(),active=new Set(),reserved=[];
  const noticeData=renderer.noticePosterData??=new WeakMap();
  const rentalKey=units=>units?.map(unit=>`${unit.id}:${unit.rent}:${unit.forRent}:${unit.tenantId}:${unit.occupantId}`).join('|')||'';
  let occupancy=null;
  for(const building of city.buildings){
    if(!live(building))continue;
    const host=building.officeTenantOf?city.building(building.officeTenantOf):building;
    if(!live(host))continue;
    const hostMesh=renderer.cityMeshes?.get(host.entity.id);
    if(!hostMesh?.visible)continue;
    // Simulation offers settle on minute ticks. Keep unchanged residential
    // groups out of the frame loop, while scalar employment edits repaint now.
    const dataKey=`${city.minute}:${city.structureRevision||0}:${city.vacancyRevision||0}:${building.layoutRevision||0}:${building.active}:${building.jobs}:${building.workers?.length}:${building.ownerId}:${building.wage}:${building.balance>=building.wage*60}:${building.entity.properties?.name}`;
    let data=noticeData.get(building);
    if(!data||data.key!==dataKey||data.rentalKey!==rentalKey(data.rentalUnits)){
      const notices=buildingNoticePosters(city,building),rental=notices.find(notice=>notice.kind==='rent'),
        home=rental?.homeId&&city.housing?.homes.get(rental.homeId),
        rentalUnits=home?city.housing.units(home):rental&&Number.isInteger(rental.floor)?building.units.filter(unit=>unit.z===rental.floor):[];
      data={key:dataKey,notices,rentalUnits,rentalKey:rentalKey(rentalUnits)};noticeData.set(building,data);
    }
    for(const notice of data.notices){
      const key=`${notice.kind}:${building.id}`;active.add(key);
      let record=records.get(key);
      const placementEpoch=`${city.minute}:${city.structureRevision||0}:${world.revision||0}:${host.layoutRevision||0}:${host.entity.x},${host.entity.y},${host.width},${host.depth}`;
      let support=record?.placementEpoch===placementEpoch?record.support:noticePosterSupport(city,host,notice.id,reserved,occupancy??=surfaceOccupancyIndex(city));
      if(!support){if(record)disposeNotice(renderer,key,record);continue;}
      reserved.push(support);
      const geometryKey=JSON.stringify(support);
      if(record&&record.geometryKey!==geometryKey){disposeNotice(renderer,key,record);record=null;}
      if(!record){
        const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
        const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
        texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearFilter;texture.generateMipmaps=false;
        const group=noticeGroup(THREE,texture,support);
        record={group,texture,canvas,support,geometryKey,signature:null,disposed:false};records.set(key,record);renderer.scene.add(group);
      }
      record.placementEpoch=placementEpoch;record.group.visible=true;
      const signature=JSON.stringify(notice);
      if(record.signature!==signature){
        record.signature=signature;
        const target=record;
        drawNoticePoster(record.canvas.getContext('2d'),notice,0,0,512,256,()=>{if(!target.disposed)target.texture.needsUpdate=true;});
        record.texture.needsUpdate=true;
      }
    }
  }
  for(const [key,record]of records)if(!active.has(key))disposeNotice(renderer,key,record);
}
