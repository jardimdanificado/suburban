import {buildingFacadeWindowMask} from './city_facade_patterns.js';
import {createBuildingOpeningFaces} from './city_building_openings.js';
import {ensureWallArtDesign} from './city_wall_art.js';
import {drawAdvertisement} from './city_advertisement_identity.js';
import {createWallPosterMesh,wallPosterRenderOrder} from './city_wall_posters.js';
import {syncCityNoticePosters} from './city_notice_posters.js';
import {advertisementSurfaceExists} from './city_advertising_surfaces.js';
import {graffitiSurfaceExists,graffitiSurfaceVertices} from './city_graffiti_surfaces.js';
import {graffitiCanvasSize,graffitiTextCapacity} from './city_graffiti_size.js?v=lettering-aspect-1';
import {drawGraffitiLettering} from './city_graffiti_lettering.js';
import {GRAFFITI_STYLES,isVectorGraffitiStyle} from './city_graffiti_styles.js';
import {addBuildingRoof} from './city_building_roof.js';
import {createFarmPlants,syncFarmPlants} from './city_farm_renderer.js';
import {syncVerticalFarm} from './city_vertical_farm_renderer.js';
import {cardboardFootprint} from './cardboard_grass.js?v=local-mask-2';
import {syncCityFishing} from './city_fishing_renderer.js';
import {addGroundDisplayPost} from './city_display_supports.js';
import {syncLampBatches} from './city_lamp_batches.js?v=lamp-batches-1';
import {furnitureModel} from './city_furniture_models.js?v=no-beach-towels-1';
import {syncTreeDirt} from './entity_dirt_renderer.js';
import {addBuildingDetails} from './city_building_details.js?v=carnival-retail-signs-1';
import {drawPixelText} from './pixel_text.js?v=pixel-text-1';
import {syncConstructionSites} from './city_construction_renderer.js?v=normal-maps-all-1';
import {syncCityMobility} from './city_mobility_renderer.js?v=harbor-boats-2';
import {syncCityWatercraft} from './city_watercraft_renderer.js?v=boats-land-tilt-1';
import {syncCampaignDecorations} from './city_campaign_renderer.js';
import {clothFlagGeometry,animateClothFlag,flagWindTime} from './city_flag_animation.js?v=flag-wind-tick-13';
import {marketFixtures,positionMarketFixtures} from './city_market_model.js?v=greengrocer-fruit-stalls-1';
import {syncStreetMarketStalls} from './city_street_market_renderer.js?v=carnival-retail-signs-1';
import {buildingInteriorColumns,modelSize,buildingPoint,buildingEntranceDoor,buildingFacadeBannerSupport,CITY_FLOOR_HEIGHT,isCityBuildingMeshVisible,isSkybridgeMeshVisible} from './city_building_geometry.js?v=banner-placement-2';
import { partyFlagCanvas,drawPartyFlag } from './city_party_flags.js';
import {citizenIsSleeping} from './city_citizen_models.js?v=head-flag-crown-1';
import { ARCHITECTURE_CONTEXTS,architectureContextFor,HOUSE_STYLES,architectureFor } from './city_culture.js?v=architecture-silhouette-1';
import { INDUSTRIES } from './city_industries.js';
import { buildingGround, surfaceElevation, flagNightFactor, isRoadAt, buildingLotHeight, tileEdgeMaxElevation } from './city_terrain.js?v=entrance-retaining-clearance-1';
import {quarryDeposits} from './city_terrain.js?v=entrance-retaining-clearance-1';
import {addArchitectureVariations,amsterdamTownhouseRoofSections} from './city_architecture_variations.js?v=architecture-silhouette-1';
import {architecturePlanFor} from './city_architecture_plans.js';
import {addProgramStructuralDetails} from './city_program_architecture.js';
import {syncSkybridges} from './city_skybridges.js?v=seeded-business-visual-v1';
import {buildingLeisureSpaces} from './city_balconies.js?v=sertanejo-house-styles-1';
import {mergeStaticMeshes} from './city_static_mesh.js?v=static-batch-3';
import {narrativeSceneType,narrativeRoleForParticipant} from './city_art_narratives.js';
import {shackSurfaceTextures} from './shack_surface_textures.js';
import {createBotanicalTreeGeometry,acquireBotanicalTreeTextures} from './botanical_trees.js?v=species-colors-4';
import {floweringShrubSurfaceTextures,floweringShrubLeavesGeometry,floweringShrubFlowersGeometry} from './flowering_shrub_surface.js?v=leaf-bract-detail-2';
import {TILE_WATER} from './world_gen.js?v=terrain-generation-reset-2-map-default-128';
const OPEN_PIT_MINES=new Set(['iron_mine','bauxite_mine']);
const EMPTY_FLOORS=new Set();
function buildingMaterial(renderer,THREE,kind,color,variant=0){
  return renderer.createCityBuildingMaterial?.(kind,color,variant)||new THREE.MeshLambertMaterial({color});
}
function buildingRoofMaterial(renderer,THREE,style,variant=0){
  const material=style.roofMaterial||'plain';
  return buildingMaterial(renderer,THREE,material==='clay-tile'?'roof':'roof:'+material,style.roof,variant);
}
function buildingTextureVariant(id){let hash=2166136261;for(const char of String(id??''))hash=Math.imul(hash^char.charCodeAt(0),16777619);return (hash>>>0)%32;}
function artworkStreetFacingRotation(world,x,y,seed=0){
  const tx=Math.floor(x),ty=Math.floor(y),directions=[[0,-1,Math.PI],[1,0,Math.PI/2],[0,1,0],[-1,0,-Math.PI/2]],roads=directions.filter(([dx,dy])=>isRoadAt(world,tx+dx,ty+dy));
  return roads.length?roads[((seed>>>0)%roads.length)][2]:null;
}
function buriedGroundWindowMask(world,entity,unit,base){
  if(unit.z!==0)return 0;
  let mask=0;
  for(const bit of [1,2,4,8])if(tileEdgeMaxElevation(world,entity.x+unit.x,entity.y+unit.y,bit)>base+.48)mask|=bit;
  return mask;
}
function buildingBuriedWindowKey(world,entity,b,base){
  const parts=[];
  for(const u of b.units){
    if(u.z!==0||!u.hasWindow)continue;
    const mask=buriedGroundWindowMask(world,entity,u,base);
    if(mask)parts.push(`${u.x},${u.y}:${mask}`);
  }
  return parts.join(';');
}
function facadeLocalCell(building,unit){
  switch((building.rotation||0)%4){
    case 1:return {x:building.depth-1-unit.y,y:unit.x};
    case 2:return {x:building.width-1-unit.x,y:building.depth-1-unit.y};
    case 3:return {x:unit.y,y:building.width-1-unit.x};
    default:return {x:unit.x,y:unit.y};
  }
}
function facadeLocalSide(side,rotation){
  const maps=[
    {back:'back',front:'front',left:'left',right:'right'},
    {back:'right',front:'left',left:'back',right:'front'},
    {back:'front',front:'back',left:'right',right:'left'},
    {back:'left',front:'right',left:'front',right:'back'},
  ];
  return maps[(rotation||0)%4][side];
}
function facadeSideBit(side){return ({back:1,front:2,left:4,right:8})[side]||0;}

function roomCellGeometry(THREE,facadeMask,openingMask,doorMask=0,storefrontMask=0){
  const g=new THREE.BufferGeometry(),v=[],uvs=[],colors=[],h=CITY_FLOOR_HEIGHT,half=.5,wy=.96,wh=.4,ww=.17;
  const exterior=[1,1,1],interior=[.72,.65,.53];
  const quad=(a,b,c,d,color,uv)=>{const corners=[[a,uv[0],uv[1]],[b,uv[2],uv[1]],[c,uv[2],uv[3]],[a,uv[0],uv[1]],[c,uv[2],uv[3]],[d,uv[0],uv[3]]];for(const [point,u,vv] of corners){v.push(...point);uvs.push(u,vv);colors.push(...color);}};
  const wall=(axis,sign,bit)=>{
    const hasWindow=!!(openingMask&bit),hasDoor=!!(doorMask&bit),hasStorefront=!!(storefrontMask&bit),wallColor=facadeMask&bit?exterior:interior;
    // Exterior faces reach the edge of their tile. Interior partitions stay
    // slightly inset so neighboring rooms do not draw coplanar wall faces.
    const at=sign*(facadeMask&bit?half:half-.015),innerAt=at-sign*.03,lo=wy-wh,hi=wy+wh;
    const face=(plane,color)=>{
      const rect=(a0,a1,y0,y1)=>{if(a1<=a0||y1<=y0)return;const uv=[a0+half,y0,a1+half,y1];if(axis==='z')quad([a0,y0,plane],[a1,y0,plane],[a1,y1,plane],[a0,y1,plane],color,uv);else quad([plane,y0,a0],[plane,y0,a1],[plane,y1,a1],[plane,y1,a0],color,uv);};
      if(hasDoor){rect(-half,-.22,0,1.45);rect(.22,half,0,1.45);rect(-half,half,1.45,h);return;}
      if(hasStorefront){rect(-half,-.41,0,1.52);rect(.41,half,0,1.52);rect(-.41,.41,0,.16);rect(-.41,.41,1.52,h);return;}
      if(!hasWindow){rect(-half,half,0,h);return;}
      rect(-half,half,0,lo);rect(-half,half,hi,h);
      rect(-half,-ww,lo,hi);rect(ww,half,lo,hi);
    };
    face(at,wallColor);
    face(innerAt,interior);
  };
  for(const [bit,axis,sign] of [[1,'z',-1],[2,'z',1],[4,'x',-1],[8,'x',1]])wall(axis,sign,bit);
  g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  // The wall vertices are described from floor level (0..h), while each
  // instance is placed at the floor center. Center the geometry before
  // instancing so every floor occupies exactly one CITY_FLOOR_HEIGHT.
  g.translate(0,-h/2,0);g.computeVertexNormals();return g;
}
function createFecesCoilGeometry(THREE){
  const turns=2.3,segments=44,radial=8,positions=[],colors=[],indices=[];
  const centerAt=t=>{
    const a=t*Math.PI*2*turns,r=(1-t*.86)*.115;
    return new THREE.Vector3(Math.cos(a)*r*(1+Math.sin(t*19)*.12),t*.155+.016,Math.sin(a)*r*(1+Math.cos(t*17)*.12));
  };
  for(let i=0;i<=segments;i++){
    const t=i/segments,p=centerAt(t),next=centerAt(Math.min(1,t+.02)),prev=centerAt(Math.max(0,t-.02));
    const tangent=next.clone().sub(prev).normalize();
    const ref=Math.abs(tangent.y)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0);
    const binormal=new THREE.Vector3().crossVectors(tangent,ref).normalize();
    const normal=new THREE.Vector3().crossVectors(binormal,tangent).normalize();
    const pinch=1+Math.sin(t*36)*.24+Math.cos(t*19)*.10,r=((1-t*.76)*.048+.009)*pinch;
    const shade=.55+t*.45;
    for(let j=0;j<=radial;j++){
      const phi=(j/radial)*Math.PI*2,cos=Math.cos(phi),sin=Math.sin(phi);
      const lump=1+Math.sin(t*47+phi*3)*.18+Math.cos(t*29-phi*2)*.12;
      const dir=normal.clone().multiplyScalar(cos).addScaledVector(binormal,sin);
      const v=p.clone().addScaledVector(dir,r*lump);
      positions.push(v.x,v.y,v.z);
      // Linear-space rich dark browns (0x2a170a crevices -> 0x4f2e15 ridges)
      const ridge=.68+sin*.22+(lump-1)*.8;
      colors.push(.072*shade*ridge,.025*shade*ridge,.0065*shade*ridge);
    }
  }
  const stride=radial+1;
  for(let i=0;i<segments;i++)for(let j=0;j<radial;j++){
    const a=i*stride+j,b=(i+1)*stride+j,c=(i+1)*stride+j+1,d=i*stride+j+1;
    indices.push(a,b,d,b,c,d);
  }
  const indexed=new THREE.BufferGeometry();
  indexed.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  indexed.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  indexed.setIndex(indices);
  const geo=indexed.toNonIndexed();
  indexed.dispose();
  geo.computeVertexNormals();
  return geo;
}
function createFecesLumpGeometry(THREE){
  const base=new THREE.IcosahedronGeometry(.058,1),geo=base.index?base.toNonIndexed():base;
  if(geo!==base)base.dispose();
  const pos=geo.attributes.position,colors=[];
  for(let i=0;i<pos.count;i++){
    const vx=pos.getX(i),vy=pos.getY(i),vz=pos.getZ(i),warp=.82+Math.sin(vx*49+vz*37)*.28;
    pos.setXYZ(i,vx*1.32*warp,Math.max(-.018,vy*.76+.02),vz*.92*warp);
    const shade=.55+Math.max(0,vy/.058)*.45;
    colors.push(.068*shade,.023*shade,.006*shade);
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  return geo;
}
function syncFecesVisuals(renderer,THREE,city,world){
  const sanitation=city?.sanitation;if(!sanitation)return;
  const revision=sanitation.fecesRevision||0;
  if(renderer.fecesVisualRevision===revision&&renderer.fecesVisuals)return;
  renderer.fecesVisualRevision=revision;
  let group=renderer.fecesVisuals;
  if(!sanitation.streetFeces?.size){
    if(group){group.visible=false;group.userData.coilMesh.count=0;group.userData.lumpMesh.count=0;}
    return;
  }
  const coils=[],lumps=[],m=renderer._fecesMatrix??=new THREE.Matrix4(),p=renderer._fecesPos??=new THREE.Vector3(),q=renderer._fecesQuat??=new THREE.Quaternion(),sVec=renderer._fecesScale??=new THREE.Vector3(),eul=renderer._fecesEuler??=new THREE.Euler();
  for(const [key,pile]of sanitation.streetFeces){
    if(!pile?.amount)continue;
    const comma=key.indexOf(','),x=Number(key.slice(0,comma)),y=Number(key.slice(comma+1));
    const wx=x+.5,wy=surfaceElevation(world,wx,y+.5)+.04,wz=y+.5;
    const n=Math.max(1,Math.floor(pile.amount)||1),clumps=Math.min(14,n-1),growth=Math.min(1,Math.log1p(n)/Math.log(19)),overflow=Math.min(2.2,Math.log1p(Math.max(0,n-18)/6)*.3);
    const s=.78+growth*.55,rotY=((Math.imul(Math.round(wx*10)^Math.round(wz*10),2654435761)>>>0)%628)/100;
    coils.push(wx,wy-.03,wz,rotY,s,s+overflow*.45,s);
    for(let i=0;i<clumps;i++){
      const ring=Math.ceil((Math.sqrt(i+2)-1)/.75),angle=i*2.399963229728653,radius=Math.min(.26,.09+ring*.055),layer=Math.floor(i/6);
      const size=(i%3===0?.45:.78)+growth*.28,target=i%3===0?coils:lumps;
      target.push(wx+Math.cos(angle)*radius,wy-.02+layer*(.045+overflow*.08),wz+Math.sin(angle)*radius,angle,size,size,size);
    }
  }
  const coilCount=coils.length/7,lumpCount=lumps.length/7;
  const ensureInstanced=(existing,makeGeo,mat,needed)=>{
    if(existing&&existing.instanceMatrix.count>=needed)return existing;
    const cap=Math.max(256,2**Math.ceil(Math.log2(Math.max(1,needed))));
    const geo=existing?existing.geometry:makeGeo();
    if(existing){group.remove(existing);existing.dispose();}
    const mesh=new THREE.InstancedMesh(geo,mat,cap);
    mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;
    group.add(mesh);return mesh;
  };
  if(!group){
    group=new THREE.Group();group.name='street-feces-instanced';
    const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.03,flatShading:true});
    group.userData.material=mat;
    group.userData.coilMesh=ensureInstanced(null,()=>createFecesCoilGeometry(THREE),mat,coilCount);
    group.userData.lumpMesh=ensureInstanced(null,()=>createFecesLumpGeometry(THREE),mat,lumpCount);
    renderer.scene.add(group);renderer.fecesVisuals=group;
  }else{
    group.userData.coilMesh=ensureInstanced(group.userData.coilMesh,()=>createFecesCoilGeometry(THREE),group.userData.material,coilCount);
    group.userData.lumpMesh=ensureInstanced(group.userData.lumpMesh,()=>createFecesLumpGeometry(THREE),group.userData.material,lumpCount);
  }
  group.visible=coilCount>0||lumpCount>0;
  const fill=(mesh,arr,cnt)=>{
    for(let i=0,at=0;i<cnt;i++,at+=7){
      p.set(arr[at],arr[at+1],arr[at+2]);eul.set(0,arr[at+3],0);q.setFromEuler(eul);sVec.set(arr[at+4],arr[at+5],arr[at+6]);
      m.compose(p,q,sVec);mesh.setMatrixAt(i,m);
    }
    mesh.count=cnt;mesh.visible=cnt>0;if(cnt>0)mesh.instanceMatrix.needsUpdate=true;
  };
  fill(group.userData.coilMesh,coils,coilCount);
  fill(group.userData.lumpMesh,lumps,lumpCount);
}
function mergeTexturedGroup(THREE,root){
  const batches=new Map();
  for(const child of [...root.children]){
    if(!child.isMesh||Array.isArray(child.material)||!child.geometry?.attributes?.position)continue;
    const list=batches.get(child.material)||[];list.push(child);batches.set(child.material,list);
  }
  for(const [material,batch]of batches){
    if(batch.length<2)continue;
    const geos=[];let vertices=0;
    for(const mesh of batch){
      const g=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
      mesh.updateMatrix();g.applyMatrix4(mesh.matrix);
      const pos=g.getAttribute('position'),norm=g.getAttribute('normal'),uv=g.getAttribute('uv');
      if(!pos||!norm||!uv){g.dispose();continue;}
      geos.push(g);vertices+=pos.count;
    }
    if(!geos.length)continue;
    const positions=new Float32Array(vertices*3),normals=new Float32Array(vertices*3),uvs=new Float32Array(vertices*2);
    let pOff=0,uOff=0;
    for(const g of geos){
      const pos=g.getAttribute('position'),norm=g.getAttribute('normal'),uv=g.getAttribute('uv');
      for(let i=0;i<pos.count;i++){
        positions[pOff]=pos.getX(i);normals[pOff++]=norm.getX(i);
        positions[pOff]=pos.getY(i);normals[pOff++]=norm.getY(i);
        positions[pOff]=pos.getZ(i);normals[pOff++]=norm.getZ(i);
        uvs[uOff++]=uv.getX(i);uvs[uOff++]=uv.getY(i);
      }
      g.dispose();
    }
    const merged=new THREE.BufferGeometry();
    merged.setAttribute('position',new THREE.BufferAttribute(positions,3));
    merged.setAttribute('normal',new THREE.BufferAttribute(normals,3));
    merged.setAttribute('uv',new THREE.BufferAttribute(uvs,2));
    merged.computeBoundingSphere();
    const first=batch[0];
    for(const mesh of batch){mesh.removeFromParent();mesh.geometry.dispose();}
    const result=new THREE.Mesh(merged,material);
    result.castShadow=first.castShadow;result.receiveShadow=first.receiveShadow;
    root.add(result);
  }
}
function shackMaterial(renderer,THREE,kind,color,variant=0){
  const cache=renderer._shackMaterials??=new Map(),key=`${kind}:${color>>>0}:${variant}`;
  if(cache.has(key))return cache.get(key);
  const surf=shackSurfaceTextures(THREE,kind,variant);
  const roughness=kind==='corrugated'?.54:kind==='tarp'?.78:kind==='plywood'?.88:.92;
  const metalness=kind==='corrugated'?.28:0;
  const mat=new THREE.MeshStandardMaterial({map:surf.map,normalMap:surf.normalMap,normalScale:new THREE.Vector2(.85,.85),color,roughness,metalness,dithering:true});
  cache.set(key,mat);return mat;
}
function syncCardboardShelters(renderer,THREE,city,world){
  if(!city)return;const shelters=city.cardboardShelters;if(!shelters?.size){if(renderer.cardboardVisuals&&renderer.cardboardVisuals.children.length){renderer.scene.remove(renderer.cardboardVisuals);renderer.cardboardVisuals.traverse(o=>{o.geometry?.dispose();});renderer.cardboardVisuals=null;renderer.cardboardVisualSignature='0';}return;}
  const minute=city.minute??0,stageOf=site=>Math.max(0,Math.min(4,Math.floor(Math.max(0,minute-(site.placedAt??minute))/(2*1440))));
  let signature=`${city.cardboardRevision||0}:${Math.floor(minute/2880)}`;for(const site of shelters.values())signature+=`|${site.citizenId}:${stageOf(site)}`;
  if(renderer.cardboardVisualSignature!==signature){
    if(renderer.cardboardVisuals){renderer.scene.remove(renderer.cardboardVisuals);renderer.cardboardVisuals.traverse(o=>{o.geometry?.dispose();});}
    const group=new THREE.Group();
    for(const site of shelters.values()){
      const x=site.x,y=site.y,z=surfaceElevation(world,x,y)+.035,bed=new THREE.Group(),seed=Math.imul((site.citizenId||0)+31,2654435761)>>>0,style=seed%8,stage=stageOf(site),palette=[0x92704b,0x6d6254,0x665d52,0x75634e,0x80684d,0x665e56,0x897052,0x625b50],wood=[0x8e6943,0x70533b,0x9a744b,0x635643][(seed>>>4)%4],canvas=[0x6c7771,0x837c69,0x6b747d,0x8b745a,0x6d625d][(seed>>>8)%5];
      const footprint=cardboardFootprint(site);bed.position.set(footprint.x,z,footprint.z);bed.rotation.y=footprint.angle;bed.userData.cardboardTile={x,y};
      const variant=seed&1;
      const makeMat=(w,d,h,color,px=0,pz=0,py=h/2,rx=0,rz=0,kind='cardboard')=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),shackMaterial(renderer,THREE,kind,color,variant));mesh.position.set(px,py,pz);mesh.rotation.set(rx,0,rz);mesh.castShadow=true;mesh.receiveShadow=true;bed.add(mesh);return mesh;};
      const gableRoof=(left,right,leftKind='tarp',rightKind='tarp',ridge=1.25)=>{makeMat(.40,.68,.045,left,-.19,0,ridge-.10,0,.40,leftKind);makeMat(.40,.68,.045,right,.19,0,ridge-.10,0,-.40,rightKind);makeMat(.045,.73,.05,wood,0,0,ridge+.005,0,0,'plywood');};
      const roof=()=>{
        if(stage===2){
          if(style%3===1){makeMat(.78,.70,.05,canvas,0,0,1.11,0,style%2?.18:-.18,'tarp');makeMat(.18,.34,.035,wood,.24,.16,1.16,0,-.18,'plywood');}
          else{gableRoof(canvas,style%2?wood:canvas,'tarp',style%2?'plywood':'tarp',1.25);makeMat(.27,.23,.025,style%2?canvas:wood,-.25,.16,1.17,0,.40,style%2?'tarp':'plywood');}
          // Loose cloth tails make this read as a tarp tied over a pole frame.
          makeMat(.72,.035,.15,canvas,0,.33,1.02,-.05,0,'tarp');
          return;
        }
        const metal=[0x687675,0x818786,0x746d62,0x927a58][(seed>>>20)%4],metalPatch=[0x8d918b,0x746254,0x5e6f70,0xa18a65][(seed>>>23)%4];
        if(style===0||style===5||style===7){
          gableRoof(style===5?metal:canvas,style===7?metalPatch:canvas,style===5?'corrugated':'tarp',style===7?'corrugated':'tarp',1.29);
          makeMat(.30,.26,.025,style===5?canvas:metalPatch,-.23,-.17,1.21,0,.40,style===5?'tarp':'corrugated');makeMat(.27,.22,.025,style===0?metalPatch:wood,.24,.14,1.20,0,-.40,style===0?'corrugated':'plywood');
        }else if(style===1||style===6){
          makeMat(.78,.72,.055,style===1?canvas:metal,0,0,1.08,0,style===1?.20:-.20,style===1?'tarp':'corrugated');
          for(let rib=0;rib<5;rib++)makeMat(.035,.68,.024,rib%2?metalPatch:wood,-.34+rib*.17,0,1.09+(style===1?.20:-.20)*(-.34+rib*.17),0,style===1?.20:-.20,rib%2?'corrugated':'plywood');
          makeMat(.16,.23,.03,style===1?metalPatch:canvas,.23,.16,1.15,0,style===1?.20:-.20,style===1?'corrugated':'tarp');
        }else if(style===2||style===3){
          gableRoof(style===2?metal:wood,style===2?metalPatch:canvas,style===2?'corrugated':'plywood',style===2?'corrugated':'tarp',1.30);
          for(let rib=0;rib<6;rib++){
            const px=-.38+rib*.152,side=px<0?1:-1;
            makeMat(.022,.64,.022,rib%3===0?wood:metalPatch,px,0,1.17+(.22-Math.abs(px))*.42,0,side*.40,rib%3===0?'plywood':'corrugated');
          }
        }else{
          gableRoof(canvas,metal,'tarp','corrugated',1.25);
          for(let patch=0;patch<4;patch++)makeMat(.20,.17,.03,patch%2?metalPatch:wood,-.25+(patch%2)*.48,-.20+Math.floor(patch/2)*.39,1.16,0,patch%2?-.4:.4,patch%2?'corrugated':'plywood');
        }
      };
      // Every stage keeps the original cardboard bedding and grows a distinct
      // one-tile shelter around it as the makeshift home persists.
      makeMat(.68,.50,.035,palette[style],0,0,.0175,0,0,'cardboard');makeMat(.26,.40,.018,0xb18a5d,-.16,.01,.047,0,0,'tarp');makeMat(.18,.16,.06,0xc6b99c,-.22,-.16,.078,0,0,'tarp');
      if(stage>=1){for(const [px,pz]of [[-.34,-.27],[.34,-.27],[-.34,.27],[.34,.27]])makeMat(.035,.035,.72,wood,px,pz,.36,0,0,'plywood');makeMat(.035,.035,.68,wood,-.34,0,.71,0,0,'plywood');makeMat(.035,.035,.68,wood,.34,0,.71,0,0,'plywood');}
      if(stage>=2){for(const [px,pz]of [[-.34,-.27],[.34,-.27],[-.34,.27],[.34,.27]])makeMat(.035,.035,.30,wood,px,pz,.84,0,0,'plywood');makeMat(.72,.035,.04,wood,0,-.30,.98,0,0,'plywood');makeMat(.72,.035,.04,wood,0,.30,.98,0,0,'plywood');roof();}
      if(stage>=3){
        const wallA=[0x8f7658,0x9a805d,0x786a57,0xa18460][style%4],wallB=[0x6d5d4b,0x82715a,0x9b805d,0x665c50][(style+1)%4];
        const kindA=style%2===0?'plywood':'cardboard',kindB=style%3===0?'corrugated':'plywood';
        makeMat(.055,.48,.60,wallA,-.31,0,.34,0,0,kindA);makeMat(.055,.48,.60,wallB,.31,0,.34,0,0,kindB);makeMat(.62,.055,.60,wallB,0,-.24,.34,0,0,kindB);makeMat(.22,.055,.60,wallA,-.20,.24,.34,0,0,kindA);makeMat(.22,.055,.60,wallB,.20,.24,.34,0,0,kindA);
      }
      if(stage>=4){makeMat(.24,.23,.28,0x7a5d40,-.34,.26,.16,0,0,'plywood');makeMat(.26,.25,.035,0x8c7450,-.34,.26,.32,0,0,'cardboard');makeMat(.12,.12,.48,wood,.37,.25,.24,0,0,'plywood');makeMat(.16,.16,.08,canvas,.37,.25,.50,0,0,'tarp');}
      group.add(bed);
    }
    mergeStaticMeshes(THREE,group,{recursive:true,mergeShadowFlags:true});
    renderer.cardboardVisuals=group;renderer.cardboardVisualSignature=signature;renderer.scene.add(group);
  }
  const minX=renderer.renderedMinTx??-Infinity,maxX=renderer.renderedMaxTx??Infinity,minY=renderer.renderedMinTy??-Infinity,maxY=renderer.renderedMaxTy??Infinity;
  for(const bed of renderer.cardboardVisuals.children){const tile=bed.userData.cardboardTile;if(tile)bed.visible=tile.x>=minX&&tile.x<=maxX+1&&tile.y>=minY&&tile.y<=maxY+1;}
}
function syncCorpseVisuals(renderer,THREE,city,world){
  const justice=city?.justice;if(!justice)return;
  const mortoGeometry=renderer.cityCitizenModels?.frames?.get('morto:0');
  const live=new Set(justice.bodies.filter(b=>b.status!=='cremated').map(b=>b.id)),meshes=renderer.corpseMeshes??=new Map();
  for(const [id,group]of meshes)if(!live.has(id)){renderer.scene.remove(group);group.traverse(o=>{if(o.geometry!==mortoGeometry)o.geometry?.dispose();o.material?.dispose();});meshes.delete(id);}
  const minX=renderer.renderedMinTx??-Infinity,maxX=renderer.renderedMaxTx??Infinity,minY=renderer.renderedMinTy??-Infinity,maxY=renderer.renderedMaxTy??Infinity;
  for(const body of justice.bodies){if(body.status==='cremated')continue;let group=meshes.get(body.id);if(!group){group=new THREE.Group();group.userData.bodyId=body.id;meshes.set(body.id,group);renderer.scene.add(group);}
    if(mortoGeometry&&!group.userData.usesMortoModel){group.traverse(o=>{if(o!==group){o.geometry?.dispose();o.material?.dispose();}});group.clear();const material=new THREE.MeshLambertMaterial({color:0xc49b78}),mesh=new THREE.Mesh(mortoGeometry,material);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);group.userData.decompositionMaterial=material;group.userData.usesMortoModel=true;}
    else if(!group.userData.usesMortoModel&&!group.children.length){const cloth=new THREE.MeshLambertMaterial({color:body.status==='autopsy'?0xe6e0d5:0x4b5551}),skin=new THREE.MeshLambertMaterial({color:0xc49b78});const torso=new THREE.Mesh(new THREE.BoxGeometry(.34,.17,.48),cloth);torso.position.y=.12;group.add(torso);const head=new THREE.Mesh(new THREE.SphereGeometry(.115,8,6),skin);head.position.set(0,.14,.34);group.add(head);for(const side of [-1,1]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,.36),cloth);leg.position.set(side*.105,.08,-.29);group.add(leg);const arm=new THREE.Mesh(new THREE.BoxGeometry(.1,.1,.34),cloth);arm.position.set(side*.22,.105,.02);arm.rotation.y=side*.18;group.add(arm);}group.userData.decompositionMaterial=skin;}
    const band=Math.min(3,Math.floor((body.decomposition||0)/25));if(group.userData.decompositionBand!==band){group.userData.decompositionMaterial.color.setHex([0xc49b78,0xaaa080,0x898673,0x686d61][band]);group.userData.decompositionBand=band;}
    const vehicle=body.currentVehicleId?city.vehicles?.units.get(body.currentVehicleId):null,x=vehicle?.x??body.entity.x,y=vehicle?.y??body.entity.y,base=vehicle?(vehicle.altitude??surfaceElevation(world,x,y))+.42:surfaceElevation(world,x,y)+(body.currentInterior?.position.z||body.skybridgeZ||0);group.position.set(x,base+.025,y);group.visible=x>=minX-1&&x<=maxX+1&&y>=minY-1&&y<=maxY+1;
  }
}
function syncImportDepotVisual(renderer){
  const group=renderer.importDepotVisual;if(!group)return;
  renderer.scene.remove(group);group.traverse(object=>{object.geometry?.dispose();if(Array.isArray(object.material))object.material.forEach(material=>material.dispose());else object.material?.dispose();});renderer.importDepotVisual=null;
}
function drawArtNarrative(ctx,narrative){
  const ids=narrative.participantIds.length?narrative.participantIds:[0],count=Math.min(6,ids.length),scene=narrativeSceneType(narrative);
  ctx.strokeStyle='#e9dfc4';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(32,232);ctx.lineTo(480,232);ctx.stroke();
  if(scene==='protest'){ctx.fillStyle='#d8bc86';ctx.fillRect(205,103,102,8);ctx.fillRect(218,111,6,26);ctx.fillRect(288,111,6,26);ctx.fillStyle='#b46f75';ctx.fillRect(220,83,72,20);}
  else if(scene==='election'){ctx.fillStyle='#c9b979';ctx.fillRect(225,133,62,37);ctx.fillStyle='#453f35';ctx.fillRect(251,132,10,4);ctx.fillStyle='#e9dfc4';ctx.beginPath();ctx.moveTo(248,114);ctx.lineTo(275,123);ctx.lineTo(270,137);ctx.lineTo(243,128);ctx.closePath();ctx.fill();}
  else if(scene==='care'){ctx.fillStyle='#8dba9e';ctx.fillRect(247,119,20,52);ctx.fillRect(231,135,52,20);}
  else if(scene==='civic'){ctx.fillStyle='rgba(235,223,196,.38)';ctx.fillRect(211,121,90,51);ctx.beginPath();ctx.moveTo(202,122);ctx.lineTo(256,94);ctx.lineTo(310,122);ctx.closePath();ctx.fill();for(const x of [224,248,272,296]){ctx.fillStyle='#d5c8ad';ctx.fillRect(x,128,7,40);}}
  else if(scene==='conflict'){ctx.strokeStyle='#c5746e';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(224,151);ctx.lineTo(244,139);ctx.moveTo(287,140);ctx.lineTo(306,151);ctx.stroke();ctx.fillStyle='rgba(160,72,66,.25)';ctx.beginPath();ctx.arc(256,154,44,0,Math.PI*2);ctx.fill();}
  else if(scene==='celebration'){ctx.fillStyle='#dfc981';for(const [x,y]of [[218,132],[291,116],[306,153],[203,158],[274,106]]){ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fill();}}
  else if(scene==='justice'){ctx.strokeStyle='#e2d4b4';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(256,99);ctx.lineTo(256,161);ctx.moveTo(222,112);ctx.lineTo(290,112);ctx.moveTo(235,113);ctx.lineTo(222,143);ctx.lineTo(248,143);ctx.closePath();ctx.moveTo(277,113);ctx.lineTo(264,143);ctx.lineTo(290,143);ctx.closePath();ctx.moveTo(240,163);ctx.lineTo(272,163);ctx.stroke();ctx.fillStyle='rgba(226,212,180,.28)';ctx.fillRect(218,145,34,5);ctx.fillRect(260,145,34,5);}
  else if(scene==='funeral'){ctx.fillStyle='#ead8ad';ctx.fillRect(248,111,16,58);ctx.fillStyle='#d6a66b';ctx.beginPath();ctx.moveTo(256,91);ctx.bezierCurveTo(239,108,244,119,256,121);ctx.bezierCurveTo(269,116,271,104,256,91);ctx.fill();ctx.strokeStyle='#829a78';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(207,166);ctx.quadraticCurveTo(224,143,241,166);ctx.moveTo(271,166);ctx.quadraticCurveTo(288,143,305,166);ctx.stroke();}
  else if(scene==='disaster'){const words=`${narrative.title||''} ${narrative.description||''} ${narrative.source?.message||''}`.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();if(/enchent|inund/.test(words)){ctx.strokeStyle='#74a6bd';ctx.lineWidth=9;for(let y=123;y<=155;y+=16){ctx.beginPath();ctx.moveTo(207,y);ctx.quadraticCurveTo(224,y-9,241,y);ctx.quadraticCurveTo(258,y+9,275,y);ctx.quadraticCurveTo(292,y-9,309,y);ctx.stroke();}}else{ctx.fillStyle='#dc9260';for(const [x,y,r]of [[226,149,19],[247,132,27],[268,147,22],[287,137,16]]){ctx.beginPath();ctx.moveTo(x,y+r);ctx.quadraticCurveTo(x-r,y,x,y-r);ctx.quadraticCurveTo(x+r*.7,y-r*.2,x,y+r);ctx.fill();}ctx.fillStyle='#f0cf79';ctx.beginPath();ctx.moveTo(256,156);ctx.quadraticCurveTo(240,137,257,115);ctx.quadraticCurveTo(273,137,256,156);ctx.fill();}}
  else if(scene==='work'){ctx.strokeStyle='#d8c391';ctx.lineWidth=8;ctx.beginPath();ctx.arc(256,137,27,0,Math.PI*2);ctx.moveTo(256,101);ctx.lineTo(256,115);ctx.moveTo(256,159);ctx.lineTo(256,173);ctx.moveTo(220,137);ctx.lineTo(234,137);ctx.moveTo(278,137);ctx.lineTo(292,137);ctx.moveTo(231,112);ctx.lineTo(241,122);ctx.moveTo(271,152);ctx.lineTo(281,162);ctx.stroke();ctx.fillStyle='#b78a5e';ctx.fillRect(215,161,20,6);ctx.save();ctx.translate(301,128);ctx.rotate(.65);ctx.fillRect(-4,-24,8,54);ctx.restore();}
  else if(scene==='reunion'){ctx.strokeStyle='#d5a389';ctx.lineWidth=7;ctx.beginPath();ctx.arc(235,135,20,Math.PI*.2,Math.PI*1.8);ctx.arc(277,135,20,Math.PI*1.2,Math.PI*.8);ctx.moveTo(250,151);ctx.bezierCurveTo(253,160,259,160,262,151);ctx.stroke();ctx.fillStyle='rgba(226,157,139,.25)';ctx.beginPath();ctx.moveTo(256,164);ctx.bezierCurveTo(224,142,240,126,256,143);ctx.bezierCurveTo(272,126,288,142,256,164);ctx.fill();}
  for(let i=0;i<count;i++){const x=256+(i-(count-1)/2)*62,y=170,role=narrativeRoleForParticipant(narrative,ids[i]);ctx.fillStyle=['#d9a86b','#86a7bd','#b7c58c','#cb9393'][Math.abs(ids[i])%4];ctx.beginPath();ctx.arc(x,y+(role==='victim'?5:0),12,0,Math.PI*2);ctx.fill();ctx.fillRect(x-10,y+16,20,role==='victim'?21:27);ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(x-6,y+(role==='victim'?37:43));ctx.lineTo(x-12,229);ctx.moveTo(x+6,y+(role==='victim'?37:43));ctx.lineTo(x+12,229);
    if(role==='leader'){ctx.moveTo(x-10,y+20);ctx.lineTo(x-18,y-3);ctx.moveTo(x+10,y+20);ctx.lineTo(x+18,y+9);}
    else if(role==='witness'){ctx.moveTo(x-10,y+20);ctx.lineTo(x-22,y+33);ctx.moveTo(x+10,y+20);ctx.lineTo(x+26,y+17);}
    else if(role==='rescuer'){ctx.moveTo(x-10,y+20);ctx.lineTo(x-25,y+33);ctx.moveTo(x+10,y+20);ctx.lineTo(x+25,y+33);}
    else if(role==='antagonist'){ctx.moveTo(x-10,y+20);ctx.lineTo(x-2,y+30);ctx.moveTo(x+10,y+20);ctx.lineTo(x+2,y+30);}
    else if(role==='victim'){ctx.moveTo(x-10,y+20);ctx.lineTo(x-23,y+36);ctx.moveTo(x+10,y+20);ctx.lineTo(x+23,y+36);}
    else if(scene==='protest'||scene==='celebration'){ctx.moveTo(x-10,y+20);ctx.lineTo(x-18,y-3);ctx.moveTo(x+10,y+20);ctx.lineTo(x+18,y-3);}
    else{ctx.moveTo(x-10,y+20);ctx.lineTo(x-22,y+33);ctx.moveTo(x+10,y+20);ctx.lineTo(x+22,y+9);}ctx.stroke();}
}
function drawUntitledPainting(ctx,piece,{background=true}={}){
  const seed=(Math.imul(piece.id+13,2654435761)>>>0),variant=seed%4;
  const palettes=[['#d9b879','#73928a','#496e70','#b7715b','#e7d7b6'],['#e1bd72','#698394','#425a70','#9d6256','#e6d1a6'],['#d7a47c','#799071','#526447','#bd7657','#eee0bd'],['#d8c6a2','#7d8496','#555b73','#bc7661','#eee2c9']],palette=palettes[(seed>>>5)%palettes.length];
  if(background){ctx.fillStyle=palette[0];ctx.fillRect(0,0,512,256);}
  if(variant===0){ctx.fillStyle=palette[1];ctx.beginPath();ctx.moveTo(0,156);ctx.lineTo(76,90);ctx.lineTo(143,145);ctx.lineTo(236,74);ctx.lineTo(329,147);ctx.lineTo(414,96);ctx.lineTo(512,151);ctx.lineTo(512,256);ctx.lineTo(0,256);ctx.fill();ctx.fillStyle=palette[2];ctx.beginPath();ctx.moveTo(0,180);ctx.lineTo(99,132);ctx.lineTo(185,176);ctx.lineTo(305,117);ctx.lineTo(414,176);ctx.lineTo(512,135);ctx.lineTo(512,256);ctx.lineTo(0,256);ctx.fill();ctx.fillStyle=palette[3];ctx.fillRect(0,190,512,66);ctx.fillStyle=palette[4];ctx.beginPath();ctx.arc(376,70,30,0,Math.PI*2);ctx.fill();for(let row=0;row<4;row++){ctx.fillStyle=row%2?palette[1]:palette[4];ctx.fillRect(0,199+row*13,512,4);}}
  else if(variant===1){ctx.fillStyle=palette[4];ctx.fillRect(0,169,512,87);ctx.fillStyle=palette[2];ctx.fillRect(0,177,512,6);ctx.fillStyle=palette[3];ctx.beginPath();ctx.arc(253,103,46,0,Math.PI*2);ctx.fill();ctx.fillStyle=palette[1];ctx.beginPath();ctx.arc(253,103,29,0,Math.PI*2);ctx.fill();for(let i=0;i<5;i++){const x=78+i*86,h=32+(seed>>>((i*3)%24))%58;ctx.fillStyle=i%2?palette[2]:palette[3];ctx.fillRect(x,169-h,29,h);ctx.fillStyle=palette[4];ctx.fillRect(x+7,177-h,5,8);ctx.fillRect(x+18,177-h,5,8);}}
  else if(variant===2){ctx.fillStyle=palette[2];ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(234,0);ctx.lineTo(512,256);ctx.lineTo(274,256);ctx.closePath();ctx.fill();ctx.fillStyle=palette[3];ctx.beginPath();ctx.arc(177,128,76,0,Math.PI*2);ctx.fill();ctx.fillStyle=palette[4];ctx.beginPath();ctx.arc(177,128,48,0,Math.PI*2);ctx.fill();ctx.fillStyle=palette[1];ctx.beginPath();ctx.moveTo(298,0);ctx.lineTo(512,0);ctx.lineTo(512,150);ctx.lineTo(405,202);ctx.closePath();ctx.fill();ctx.fillStyle=palette[0];for(let i=0;i<5;i++)ctx.fillRect(290+i*36,168-(i%2)*14,22,88);}
  else{ctx.fillStyle=palette[2];ctx.fillRect(0,171,512,85);ctx.fillStyle=palette[1];ctx.beginPath();ctx.moveTo(0,172);ctx.lineTo(92,116);ctx.lineTo(163,174);ctx.lineTo(257,90);ctx.lineTo(365,177);ctx.lineTo(447,120);ctx.lineTo(512,157);ctx.lineTo(512,186);ctx.lineTo(0,186);ctx.fill();ctx.fillStyle=palette[3];for(let i=0;i<7;i++){const x=28+i*76;ctx.beginPath();ctx.ellipse(x,207+(i%3)*12,38,9,(i%2-.5)*.2,0,Math.PI*2);ctx.fill();}ctx.fillStyle=palette[4];ctx.beginPath();ctx.arc(393,66,25,0,Math.PI*2);ctx.fill();}
  ctx.fillStyle='rgba(48,39,31,.28)';for(let i=0;i<28;i++){const x=(seed+i*97)%512,y=((seed>>>7)+i*53)%256;ctx.fillRect(x,y,3+(i%5),2+(i%3));}
}
function addNarrativeStatue(THREE,group,piece,face,stone){
  const ids=face.narrative.participantIds.length?face.narrative.participantIds:[piece.subjectId??0],count=Math.min(6,ids.length),scene=narrativeSceneType(face.narrative),width=Math.max(.75,count*.3),base=new THREE.Mesh(new THREE.BoxGeometry(width,.42,.75),stone);base.position.y=.21;group.add(base);
  for(let i=0;i<count;i++){const x=(i-(count-1)/2)*.27,role=narrativeRoleForParticipant(face.narrative,ids[i]),body=new THREE.Mesh(new THREE.CylinderGeometry(.12,.17,.52,7),stone),head=new THREE.Mesh(new THREE.SphereGeometry(.16,8,6),stone);body.position.set(x,role==='victim'?.61:.74,0);head.position.set(x,role==='victim'?.99:1.12,0);if(role==='antagonist')body.rotation.z=-.16;group.add(body,head);for(const side of [-1,1]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.08,role==='victim'?.24:.35,.1),stone);leg.position.set(x+side*.07,role==='victim'?.27:.42,0);group.add(leg);const raised=role==='leader'&&(side===-1)||!face.narrative.participantRoles?.length&&(scene==='protest'||scene==='celebration');const arm=new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,.34,6),stone);arm.position.set(x+side*.19,raised?1.02:role==='victim'?.55:.77,0);arm.rotation.z=raised?side*.25:role==='witness'&&side===1?-.1:role==='rescuer'?side*.55:role==='antagonist'?side*.1:side*.82;group.add(arm);}}
}
function addArtPlaque(THREE,group,message){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=160;const ctx=canvas.getContext('2d');ctx.fillStyle='#40372e';ctx.fillRect(0,0,512,160);ctx.fillStyle='#d4bd8e';ctx.fillRect(8,8,496,144);ctx.fillStyle='#3a3025';ctx.fillRect(16,16,480,128);ctx.fillStyle='#f3ead3';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 34px sans-serif';const words=String(message).split(/\s+/);let lines=[],line='';for(const word of words){if(line&&ctx.measureText(`${line} ${word}`).width>440){lines.push(line);line=word;}else line=line?`${line} ${word}`:word;}if(line)lines.push(line);const visible=lines.slice(0,3),lineH=39,start=80-(visible.length-1)*lineH/2;visible.forEach((text,i)=>drawPixelText(ctx,text,256,start+i*lineH,448));const texture=new THREE.CanvasTexture(canvas);texture.magFilter=texture.minFilter=THREE.NearestFilter;texture.generateMipmaps=false;texture.colorSpace=THREE.SRGBColorSpace;const plaque=new THREE.Mesh(new THREE.PlaneGeometry(.72,.3),new THREE.MeshLambertMaterial({map:texture,side:THREE.DoubleSide}));plaque.position.set(0,.48,.39);group.add(plaque);
}
export function addArtDisplayStand(THREE,group,{height=1.55,color=0x76543a,z=0}={}){
  addGroundDisplayPost(THREE,group,{height,color,z});
}

function artworkWallExists(building,unit,side){
  if(!building||!unit)return false;
  const sides={north:[0,-1,1],east:[1,0,8],south:[0,1,2],west:[-1,0,4]},entry=buildingEntranceDoor(building),chosen=sides[side];if(!chosen)return false;
  const occupied=new Set([...(building.units||[]),...(building.circulation||[])].map(cell=>`${cell.x},${cell.y},${cell.z}`)),[dx,dy,bit]=chosen;
  if(occupied.has(`${unit.x+dx},${unit.y+dy},${unit.z}`))return false;
  if(entry?.unitId===unit.id&&entry.bit===bit)return false;
  if(buildingLeisureSpaces(building).some(space=>space.kind==='balcony'&&space.unitId===unit.id&&space.doorBit===bit))return false;
  if(unit.hasWindow&&unit.id!==entry?.unitId){let facade=0;for(const [x,y,mask]of [[0,-1,1],[1,0,8],[0,1,2],[-1,0,4]])if(!occupied.has(`${unit.x+x},${unit.y+y},${unit.z}`))facade|=mask;let blocked=entry?.unitId===unit.id?entry.bit:0;for(const space of buildingLeisureSpaces(building))if(space.kind==='balcony'&&space.unitId===unit.id)blocked|=space.doorBit;const safe=facade&~blocked,windowBit=buildingFacadeWindowMask(building,unit,safe);if(windowBit&bit)return false;}
  return true;
}
function addMountedBanner(THREE,group,face,piece,{standalone=false}={}){
  const color=face.color??piece.color??0x8b4f3d,hex=`#${color.toString(16).padStart(6,'0')}`,frame=new THREE.MeshLambertMaterial({color:0x493d32}),bracket=new THREE.MeshLambertMaterial({color:0x8b795c});
  const width=standalone?.78:1.68,height=standalone?.38:.72;
  if(standalone)addArtDisplayStand(THREE,group,{height:1.18,z:.16});
  const rail=new THREE.Mesh(new THREE.BoxGeometry(width,.075,.09),frame),lowerRail=new THREE.Mesh(new THREE.BoxGeometry(width,.055,.08),frame),back=new THREE.Mesh(new THREE.BoxGeometry(width-.1,height,.055),frame);rail.position.set(0,1.13,.16);lowerRail.position.set(0,.65,.16);back.position.set(0,.89,.16);group.add(rail,lowerRail,back);
  let texture;
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const ctx=canvas.getContext('2d',{willReadFrequently:!!face.design});
  if(face.companyLogo)drawAdvertisement(ctx,face,0,0,512,256,()=>{if(texture)texture.needsUpdate=true;});
  else if(face.design)drawArtworkComposition(ctx,face,0,0,512,256);
  else{ctx.fillStyle='#e8ddc7';ctx.fillRect(0,0,512,256);ctx.fillStyle=hex;ctx.fillRect(14,14,484,228);ctx.strokeStyle='#d6bf8a';ctx.lineWidth=8;ctx.strokeRect(25,25,462,206);ctx.fillStyle='#f5eddf';ctx.textAlign='center';ctx.textBaseline='middle';const words=String(face.message||piece.message).split(/\s+/);let lines=[],line='';ctx.font='bold 48px Georgia,serif';for(const word of words){if(line&&ctx.measureText(`${line} ${word}`).width>420){lines.push(line);line=word;}else line=line?`${line} ${word}`:word;}if(line)lines.push(line);const visible=lines.slice(0,3),lineHeight=57,start=128-(visible.length-1)*lineHeight/2;visible.forEach((value,index)=>drawPixelText(ctx,value,256,start+index*lineHeight,420));}
  texture=new THREE.CanvasTexture(canvas);texture.magFilter=texture.minFilter=THREE.NearestFilter;texture.generateMipmaps=false;texture.colorSpace=THREE.SRGBColorSpace;const board=new THREE.Mesh(new THREE.PlaneGeometry(width-.12,height-.08),new THREE.MeshLambertMaterial({map:texture,side:THREE.DoubleSide}));board.position.set(0,.89,.192);group.add(board);
  if(!standalone)for(const x of [-.62,.62]){const arm=new THREE.Mesh(new THREE.BoxGeometry(.055,.07,.31),bracket);arm.position.set(x,1.27,.08);const pin=new THREE.Mesh(new THREE.SphereGeometry(.055,6,5),bracket);pin.position.set(x,1.27,.22);group.add(arm,pin);}
}
function addPartyArtFlag(THREE,group,city,piece){
  const flag=city.politics?.party?.(piece.partyId)?.flag||piece.partyFlag||piece.design;if(!flag)return false;const pole=new THREE.Mesh(new THREE.CylinderGeometry(.025,.035,1.3,5),new THREE.MeshLambertMaterial({color:0x76664b}));pole.position.set(-.38,.65,0);group.add(pole);const base=new THREE.Mesh(new THREE.BoxGeometry(.2,.08,.2),new THREE.MeshLambertMaterial({color:0x51402f}));base.position.set(-.38,.04,0);group.add(base);let texture;const canvas=partyFlagCanvas(flag,()=>{if(texture)texture.needsUpdate=true;});texture=new THREE.CanvasTexture(canvas);texture.magFilter=THREE.NearestFilter;texture.minFilter=THREE.NearestFilter;texture.generateMipmaps=false;texture.colorSpace=THREE.SRGBColorSpace;const cloth=new THREE.Mesh(new THREE.PlaneGeometry(.72,.46),new THREE.MeshLambertMaterial({map:texture,side:THREE.DoubleSide}));cloth.position.set(.02,.97,.015);group.add(cloth);if(piece.message){const plaqueCanvas=document.createElement('canvas');plaqueCanvas.width=512;plaqueCanvas.height=96;const ctx=plaqueCanvas.getContext('2d');ctx.fillStyle='#493d32';ctx.fillRect(0,0,512,96);ctx.fillStyle='#f5eddf';ctx.textAlign='center';ctx.textBaseline='middle';drawPixelText(ctx,String(piece.message),256,48,470);const plaqueTexture=new THREE.CanvasTexture(plaqueCanvas);plaqueTexture.magFilter=plaqueTexture.minFilter=THREE.NearestFilter;plaqueTexture.generateMipmaps=false;plaqueTexture.colorSpace=THREE.SRGBColorSpace;const plaque=new THREE.Mesh(new THREE.PlaneGeometry(.88,.16),new THREE.MeshLambertMaterial({map:plaqueTexture,side:THREE.DoubleSide}));plaque.position.set(.04,.54,.018);group.add(plaque);}return true;
}
function drawArtworkComposition(ctx,face,x,y,w,h,{caption=true}={}){
  const design=face.design;if(!design)return false;const artH=caption?h*.76:h,flagW=Math.min(w*.89,(artH-h*.1)*120/76),flagH=flagW*76/120,flagX=x+(w-flagW)/2,flagY=y+h*.05+(artH-h*.1-flagH)/2;ctx.save();ctx.fillStyle='#eadfc9';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#493d32';ctx.lineWidth=Math.max(3,w*.018);ctx.strokeRect(x+2,y+2,w-4,h-4);drawPartyFlag(ctx,design,flagX,flagY,flagW,flagH,()=>drawArtworkComposition(ctx,face,x,y,w,h,{caption}));if(caption){ctx.fillStyle='#493d32';ctx.fillRect(x+w*.04,y+h*.81,w*.92,h*.15);ctx.fillStyle='#f5eddf';ctx.textAlign='center';ctx.textBaseline='middle';drawPixelText(ctx,String(face.message||''),x+w/2,y+h*.885,w*.86);}ctx.restore();return true;
}
export function drawArtworkPreview(ctx,piece){
  const advertisement=piece.layers?.at(-1)||piece;
  if(advertisement.companyLogo){ctx.clearRect(0,0,512,256);drawAdvertisement(ctx,advertisement,0,0,512,256);return;}
  if(piece.kind==='painting'&&piece.support?.kind==='street-graffiti'&&!piece.layers?.length&&piece.materialUsed!=='fezes'){ctx.clearRect(0,0,512,256);drawWallPainting(ctx,piece,()=>{ctx.clearRect(0,0,512,256);drawWallPainting(ctx,piece);});return;}
  if(piece.support?.kind==='street-graffiti'&&(piece.kind==='graffiti'||piece.layers?.length||piece.materialUsed==='fezes')){
    const ink=parseHexInt(advertisement.color??piece.color),w=ctx.canvas?.width||512,h=ctx.canvas?.height||256;
    ctx.clearRect(0,0,w,h);ctx.fillStyle=srgbLuminance(ink)>.35?'#34343a':'#e8ddc7';ctx.fillRect(0,0,w,h);
    const canvas=document.createElement('canvas'),size=streetGraffitiCanvasSize(piece,advertisement);
    canvas.width=size.width;canvas.height=size.height;
    const plan=drawStyledStreetGraffiti(canvas.getContext('2d'),piece,advertisement,ink),bounds=plan?.bounds;
    let sourceX=0,sourceY=0,sourceWidth=canvas.width,sourceHeight=canvas.height;
    if(bounds?.width>0&&bounds.height>0&&[bounds.minX,bounds.minY,bounds.maxX,bounds.maxY,plan.fontSize].every(Number.isFinite)){
      // Inspect the complete painted piece at a useful size. Source coordinates
      // retain the installed wall's proportions; only the surrounding void is cropped.
      const marginX=Math.max(bounds.width*.06,plan.fontSize*.12),marginY=Math.max(bounds.height*.06,plan.fontSize*.12);
      sourceX=Math.max(0,bounds.minX-marginX);sourceY=Math.max(0,bounds.minY-marginY);
      sourceWidth=Math.min(canvas.width,bounds.maxX+marginX)-sourceX;
      sourceHeight=Math.min(canvas.height,bounds.maxY+marginY)-sourceY;
    }
    const scale=Math.min(w/sourceWidth,h/sourceHeight),previewWidth=sourceWidth*scale,previewHeight=sourceHeight*scale;
    ctx.drawImage(canvas,sourceX,sourceY,sourceWidth,sourceHeight,(w-previewWidth)/2,(h-previewHeight)/2,previewWidth,previewHeight);
    return plan;
  }
  const face=piece.layers?.at(-1)||piece;ctx.clearRect(0,0,512,256);
  if(piece.kind==='painting'){
    if(face.design)drawArtworkComposition(ctx,face,0,0,512,256,{caption:false});
    else if(face.narrative){ctx.fillStyle='#665b4b';ctx.fillRect(0,0,512,256);drawArtNarrative(ctx,face.narrative);}
    else drawUntitledPainting(ctx,piece);
    return;
  }
  if(face.design){drawArtworkComposition(ctx,face,0,0,512,256);return;}
  if(['statue','monument'].includes(piece.kind)){
    const stone=`#${(piece.color??0x8a857a).toString(16).padStart(6,'0')}`;ctx.fillStyle='#d8cfbc';ctx.fillRect(0,0,512,256);ctx.fillStyle='#594b3c';ctx.fillRect(158,207,196,18);ctx.fillStyle=stone;
    if(piece.kind==='monument'){ctx.fillRect(204,100,104,107);ctx.fillRect(174,83,164,20);ctx.fillRect(220,61,72,22);}
    else{ctx.fillRect(218,121,76,86);ctx.beginPath();ctx.arc(256,91,38,0,Math.PI*2);ctx.fill();ctx.fillRect(198,194,116,13);}
    return;
  }
  if(piece.kind==='vase'){ctx.fillStyle='#d8cfbc';ctx.fillRect(0,0,512,256);ctx.fillStyle=`#${(piece.color??0xa65c43).toString(16).padStart(6,'0')}`;ctx.fillRect(196,85,120,22);ctx.beginPath();ctx.moveTo(207,105);ctx.lineTo(305,105);ctx.lineTo(289,184);ctx.lineTo(223,184);ctx.closePath();ctx.fill();ctx.fillRect(211,184,82,17);return;}
  ctx.fillStyle=piece.materialUsed==='fezes'?'#67432f':'#e8ddc7';ctx.fillRect(0,0,512,256);ctx.fillStyle=piece.materialUsed==='fezes'?'#f0ddbe':'#493d32';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 38px sans-serif';const words=String(face.message||piece.message||'').split(/\s+/);let lines=[],line='';for(const word of words){if(line&&ctx.measureText(`${line} ${word}`).width>448){lines.push(line);line=word;}else line=line?`${line} ${word}`:word;}if(line)lines.push(line);for(let i=0;i<Math.min(4,lines.length);i++)drawPixelText(ctx,lines[i],256,128+(i-(Math.min(4,lines.length)-1)/2)*44,448);
}
function addVariedStatue(THREE,group,piece,stone){
  const seed=(piece.id*2654435761)>>>0,variant=seed%6,base=new THREE.Mesh(new THREE.BoxGeometry(.62,.12,.62),new THREE.MeshLambertMaterial({color:0x665d51}));base.position.y=.06;group.add(base);
  const add=(geometry,material,x,y,z,sx=1,sy=1,sz=1,rz=0)=>{const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.rotation.z=rz;group.add(mesh);return mesh;};
  if(variant===0){add(new THREE.CylinderGeometry(.13,.28,1.05,6),stone,0,.66,0,.8,1,1,.12);add(new THREE.SphereGeometry(.23,7,5),stone,0,1.35,0,1,.92,.9);add(new THREE.CylinderGeometry(.3,.16,.12,6),stone,0,1.57,0,1,1,1,.18);}
  else if(variant===1){add(new THREE.BoxGeometry(.38,.72,.32),stone,0,.49,0,1,1,1,.08);add(new THREE.SphereGeometry(.22,7,5),stone,0,1.02,0,1,.95,.9);add(new THREE.CylinderGeometry(.28,.2,.11,7),stone,0,.88,0);}
  else if(variant===2){add(new THREE.ConeGeometry(.31,1.12,5),stone,0,.68,0,1,1,1,.24);add(new THREE.TorusGeometry(.22,.07,5,8),stone,0,1.23,0,1,1,1,.35);add(new THREE.SphereGeometry(.14,6,4),stone,.2,1.38,0);}
  else if(variant===3){add(new THREE.CylinderGeometry(.11,.16,.82,6),stone,0,.48,0,1,1,1,-.18);for(let i=0;i<3;i++){const leaf=add(new THREE.SphereGeometry(.22,6,4),stone,(i-1)*.18,1.03+Math.abs(i-1)*.12,0,.7,1.6,.45,(i-1)*-.55);leaf.rotation.y=(i-1)*.35;}add(new THREE.SphereGeometry(.13,6,4),stone,0,1.52,0,.8,1.25,.6);}
  else if(variant===4){add(new THREE.BoxGeometry(.2,.82,.2),stone,0,.53,0,1,1,1,.08);add(new THREE.BoxGeometry(.72,.18,.2),stone,0,.93,0,1,1,1,-.12);add(new THREE.SphereGeometry(.2,6,4),stone,0,1.25,0,1,1,.9);add(new THREE.ConeGeometry(.24,.35,5),stone,0,1.52,0);}
  else{add(new THREE.CylinderGeometry(.28,.18,.28,7),stone,0,.2,0);add(new THREE.CylinderGeometry(.2,.27,.28,7),stone,0,.48,0,1,1,1,.2);add(new THREE.CylinderGeometry(.27,.18,.28,7),stone,0,.76,0,1,1,1,-.14);add(new THREE.SphereGeometry(.18,6,4),stone,0,1.04,0);}
}
export function drawWallPainting(ctx,piece,onReady=null){
  const design=ensureWallArtDesign(piece);
  if(design){
    drawPartyFlag(ctx,design,0,0,512,256,onReady,{border:false});
    // The wall supplies the field color; keep only painted flag marks.
    const background=design.background||'#ffffff',hex=background.replace('#',''),color=parseInt(hex.length===3?hex.split('').map(c=>c+c).join(''):hex,16);
    const br=color>>16&255,bg=color>>8&255,bb=color&255;
    const pixels=ctx.getImageData(0,0,512,256),data=pixels.data;
    for(let i=0;i<data.length;i+=4)if(Math.abs(data[i]-br)<=2&&Math.abs(data[i+1]-bg)<=2&&Math.abs(data[i+2]-bb)<=2)data[i+3]=0;
    ctx.putImageData(pixels,0,0);
  }
}

const GRAFFITI_MIXED_FONTS=['"Permanent Marker", cursive','Georgia, serif','"JetBrains Mono", monospace','"Rubik Bubbles", fantasy','"Black Ops One", sans-serif'];
const GRAFFITI_SYMBOL_TOKENS=['[flag]','[star]','[crown]','[bolt]','[heart]','[eye]','[arrow]','[anarchy]'];
function srgbLuminance(color){
  const linear=v=>{const c=v/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;};
  return .2126*linear(color>>16&255)+.7152*linear(color>>8&255)+.0722*linear(color&255);
}
function contrastRatio(l1,l2){return (Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);}
function parseHexInt(value,fallback=0x222128){
  if(Number.isInteger(value))return value;
  if(typeof value==='string'){const clean=value.trim().replace(/^#/,'');if(/^[0-9a-f]{6}$/i.test(clean))return parseInt(clean,16);}
  return fallback;
}
function adjustColorForContrast(color,bgLum,targetRatio=2.5){
  const r0=color>>16&255,g0=color>>8&255,b0=color&255;
  const lighten=bgLum<.35;
  for(let step=1;step<=10;step++){
    const t=step/10;
    const r=Math.round(lighten?r0+(255-r0)*t:r0*(1-t));
    const g=Math.round(lighten?g0+(255-g0)*t:g0*(1-t));
    const b=Math.round(lighten?b0+(255-b0)*t:b0*(1-t));
    const candidate=(r<<16)|(g<<8)|b;
    if(contrastRatio(srgbLuminance(candidate),bgLum)>=targetRatio)return candidate;
  }
  return lighten?0xffffff:0x1b1a20;
}
function graffitiHash(seed,index){let h=(seed^Math.imul(index+1,2654435761))>>>0;h^=h>>>16;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;return (h>>>0)/4294967296;}
function resolveGraffitiStyle(piece,face){
  const explicit=face?.graffitiStyle||piece?.graffitiStyle;
  if(GRAFFITI_STYLES.includes(explicit))return explicit;
  const seed=((piece?.id||1)*2654435761+(face?.id||0)*131)>>>0;
  return GRAFFITI_STYLES[seed%GRAFFITI_STYLES.length];
}

export function graffitiInkColor(city,piece,face=piece){
  const rawInk=parseHexInt(face?.color??piece?.color,0x222128);
  const support=piece?.support;
  if(support?.kind==='street-graffiti'){
    let bgLum=null;
    if(support.surface==='retaining')bgLum=.11;
    else if(support.surface==='ground')bgLum=.09;
    else if(support.surface==='wall'){
      const building=city?.building(support.buildingId);
      const wallColor=parseHexInt(building?.wallColor??(HOUSE_STYLES[building?.architecture]||HOUSE_STYLES.modern).wall,0x8a857a);
      bgLum=srgbLuminance(wallColor);
    }
    if(bgLum!==null){
      const inkLum=srgbLuminance(rawInk);
      if(contrastRatio(inkLum,bgLum)>=2.2)return rawInk;
      if(bgLum<.3&&(rawInk===0xb64335||rawInk===0x222128))return 0xffffff;
      return adjustColorForContrast(rawInk,bgLum,2.5);
    }
  }
  return rawInk;
}

function drawInlineGraffitiSymbol(ctx,token,cx,cy,size,inkHex,outlineHex,piece,seed){
  const s=Math.max(10,Math.round(size*.85)),half=s/2;
  ctx.save();ctx.translate(cx,cy);
  if(token==='[flag]'){
    const w=Math.max(12,Math.round(s*1.25)),h=Math.max(8,Math.round(s*.82));
    const flag=piece?.partyFlag;
    const colors=flag?.colors?.length?flag.colors:[inkHex,outlineHex,graffitiHash(seed,71)>.5?'#e8bd43':'#d84d43'];
    ctx.fillStyle=outlineHex;ctx.fillRect(-w/2-2,-h/2-1,2,h+Math.round(s*.35));
    const stripes=Math.min(3,colors.length);
    for(let i=0;i<stripes;i++){ctx.fillStyle=colors[i];ctx.fillRect(-w/2,-h/2+Math.floor(i*h/stripes),w,Math.ceil(h/stripes));}
    ctx.strokeStyle=outlineHex;ctx.lineWidth=1;ctx.strokeRect(-w/2,-h/2,w,h);
  }else if(token==='[star]'){
    ctx.fillStyle=inkHex;ctx.beginPath();
    for(let i=0;i<10;i++){const r=i%2?half*.44:half*.95,a=-Math.PI/2+i*Math.PI/5;if(i===0)ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);else ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}
    ctx.closePath();ctx.fill();
  }else if(token==='[crown]'){
    ctx.fillStyle=inkHex;ctx.beginPath();
    ctx.moveTo(-half*.85,half*.55);ctx.lineTo(-half*.9,-half*.45);ctx.lineTo(-half*.35,half*.05);ctx.lineTo(0,-half*.7);ctx.lineTo(half*.35,half*.05);ctx.lineTo(half*.9,-half*.45);ctx.lineTo(half*.85,half*.55);
    ctx.closePath();ctx.fill();
  }else if(token==='[bolt]'){
    ctx.fillStyle=inkHex;ctx.beginPath();
    ctx.moveTo(half*.2,-half*.9);ctx.lineTo(-half*.55,half*.05);ctx.lineTo(0,half*.05);ctx.lineTo(-half*.25,half*.9);ctx.lineTo(half*.55,-half*.05);ctx.lineTo(0,-half*.05);
    ctx.closePath();ctx.fill();
  }else if(token==='[heart]'){
    ctx.fillStyle=inkHex;ctx.beginPath();
    ctx.moveTo(0,half*.75);ctx.lineTo(-half*.8,-half*.05);ctx.arc(-half*.4,-half*.25,half*.4,Math.PI,0);ctx.arc(half*.4,-half*.25,half*.4,Math.PI,0);ctx.lineTo(0,half*.75);
    ctx.closePath();ctx.fill();
  }else if(token==='[eye]'){
    ctx.strokeStyle=inkHex;ctx.lineWidth=Math.max(2,s*.14);ctx.beginPath();ctx.moveTo(-half*.9,0);ctx.quadraticCurveTo(0,-half*.7,half*.9,0);ctx.quadraticCurveTo(0,half*.7,-half*.9,0);ctx.stroke();
    ctx.fillStyle=inkHex;ctx.beginPath();ctx.arc(0,0,half*.28,0,Math.PI*2);ctx.fill();
  }else if(token==='[anarchy]'){
    ctx.strokeStyle=inkHex;ctx.lineWidth=Math.max(2,s*.13);ctx.beginPath();ctx.arc(0,0,half*.72,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.moveTo(-half*.5,half*.75);ctx.lineTo(0,-half*.8);ctx.lineTo(half*.5,half*.75);ctx.moveTo(-half*.7,half*.15);ctx.lineTo(half*.7,half*.15);ctx.stroke();
  }else{
    ctx.fillStyle=inkHex;ctx.fillRect(-half*.8,-half*.16,s*.55,half*.32);
    ctx.beginPath();ctx.moveTo(half*.15,-half*.55);ctx.lineTo(half*.9,0);ctx.lineTo(half*.15,half*.55);ctx.closePath();ctx.fill();
  }
  ctx.restore();
}

function injectGraffitiSymbols(rawText,piece,seed){
  const text=String(rawText||'').trim();if(!text)return [];
  const words=text.split(/\s+/);
  const symA=piece?.partyFlag||piece?.purpose==='protest'?'[flag]':GRAFFITI_SYMBOL_TOKENS[Math.floor(graffitiHash(seed,11)*GRAFFITI_SYMBOL_TOKENS.length)];
  const symB=GRAFFITI_SYMBOL_TOKENS[Math.floor(graffitiHash(seed,29)*GRAFFITI_SYMBOL_TOKENS.length)];
  const mode=Math.floor(graffitiHash(seed,37)*4);
  if(mode===0)return [symA,...words];
  if(mode===1&&words.length>=2){const mid=Math.floor(words.length/2);return [...words.slice(0,mid),symA,...words.slice(mid)];}
  if(mode===2)return [...words,symA];
  return [symA,...words,symB];
}

function applyCleaningSmudges(ctx,w,h,progress,seed){
  if(progress<=0)return;
  const img=ctx.getImageData(0,0,w,h),data=img.data;
  const src=new Uint8ClampedArray(data);
  const bands=8+Math.floor(graffitiHash(seed,401)*5);
  const dir=graffitiHash(seed,402)>.5?1:-1;
  const activeLimit=progress*1.35;
  for(let y=0;y<h;y++){
    const band=Math.min(bands-1,Math.floor(y/h*bands));
    const bandThreshold=graffitiHash(seed,410+band)*.5;
    const bandIntensity=Math.max(0,Math.min(1,(activeLimit-bandThreshold)/.55));
    if(bandIntensity<=0)continue;
    const shiftX=Math.round(dir*(4+bandIntensity*16)*(0.6+graffitiHash(seed,430+band)*.8));
    const shiftY=Math.round((graffitiHash(seed,450+band)-.5)*5*bandIntensity);
    for(let x=0;x<w;x++){
      const idx=(y*w+x)*4;
      const sx=Math.max(0,Math.min(w-1,x-shiftX)),sy=Math.max(0,Math.min(h-1,y-shiftY));
      const sIdx=(sy*w+sx)*4;
      const a0=src[idx+3],aS=src[sIdx+3];
      if(!a0&&!aS)continue;
      const noise=graffitiHash(seed,((y>>2)*97+(x>>2)*31));
      const wipe=progress>=.98?0:Math.max(0,1-bandIntensity*(.55+noise*.75));
      if(aS>a0&&bandIntensity<.85){
        const smearA=Math.round(aS*.45*wipe);
        if(smearA>data[idx+3]){data[idx]=src[sIdx];data[idx+1]=src[sIdx+1];data[idx+2]=src[sIdx+2];data[idx+3]=smearA;}
      }
      data[idx+3]=Math.round(data[idx+3]*wipe);
    }
  }
  ctx.putImageData(img,0,0);
}

function applyFootSmudges(ctx,w,h,smudges,seed){
  if(!smudges?.length)return;
  const img=ctx.getImageData(0,0,w,h),data=img.data;
  const src=new Uint8ClampedArray(data);
  for(let i=0;i<smudges.length;i++){
    const sm=smudges[i],cx=Math.round(sm.u*w),cy=Math.round(sm.v*h);
    const radius=Math.max(2,Math.round((Math.abs(sm.kind)===1?18:24)*w/256)),r2=radius*radius;
    const shiftX=Math.round((sm.dx||1)*10*w/256),shiftY=Math.round((sm.dz||0)*10*h/256);
    const minX=Math.max(0,cx-radius),maxX=Math.min(w-1,cx+radius);
    const minY=Math.max(0,cy-radius),maxY=Math.min(h-1,cy+radius);
    for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
      const dx=x-cx,dy=y-cy,d2=dx*dx+dy*dy;if(d2>r2)continue;
      const falloff=1-Math.sqrt(d2)/radius;
      const idx=(y*w+x)*4;
      const sx=Math.max(0,Math.min(w-1,x-shiftX)),sy=Math.max(0,Math.min(h-1,y-shiftY));
      const sIdx=(sy*w+sx)*4;
      const a0=data[idx+3],aS=src[sIdx+3];
      if(!a0&&!aS)continue;
      const noise=graffitiHash(seed+i*37,((y>>1)*97+(x>>1)*31));
      const wipe=Math.max(0,1-falloff*(.45+noise*.45));
      if(aS>a0){
        const smearA=Math.round(aS*.52*falloff);
        if(smearA>data[idx+3]){data[idx]=src[sIdx];data[idx+1]=src[sIdx+1];data[idx+2]=src[sIdx+2];data[idx+3]=smearA;}
      }
      data[idx+3]=Math.round(data[idx+3]*wipe);
    }
  }
  ctx.putImageData(img,0,0);
}

function truncateWords(text,maxChars){
  const clean=String(text||'').replace(/\s+/g,' ').trim();
  if(clean.length<=maxChars)return clean;
  const words=clean.split(' ');
  let out='';
  for(const w of words){
    const next=out?`${out} ${w}`:w;
    if(next.length>maxChars)break;
    out=next;
  }
  return out||clean.slice(0,maxChars);
}

function shortenTargetName(whoRaw,seed=0){
  const clean=String(whoRaw||'').replace(/\([^)]*\)/g,'').replace(/\s+/g,' ').trim();
  const words=clean.split(' ').filter(w=>w&&!/^(prefeit[oa]|vereador[a]?|dr\.?|dra\.?)$/i.test(w));
  if(words.length<=1)return words[0]||clean;
  return seed%3===0?words[words.length-1]:words[0];
}

function condenseTargetInsult(targetSeg,maxChars,seed=0){
  const colonIdx=targetSeg.indexOf(':');
  if(colonIdx<0)return null;
  const whoRaw=targetSeg.slice(0,colonIdx).trim(),insult=targetSeg.slice(colonIdx+1).trim();
  if(!insult)return truncateWords(whoRaw,maxChars);
  const full=`${whoRaw}: ${insult}`;
  if(full.length<=maxChars)return full;
  const shortWho=shortenTargetName(whoRaw,seed);
  const compact=`${shortWho} ${insult}`;
  if(compact.length<=maxChars)return compact;
  return truncateWords(`${shortWho} ${truncateWords(insult,Math.max(8,maxChars-shortWho.length-1))}`,maxChars);
}

function condenseGraffitiWallText(rawText,maxChars=42,seed=0){
  const text=String(rawText||'').trim();
  if(!text)return '';
  const segments=text.split(/\s+·\s+/).map(s=>s.trim()).filter(Boolean);
  if(segments.length>=2){
    const targetSeg=segments[1];
    const condensed=condenseTargetInsult(targetSeg,maxChars,seed);
    if(condensed)return condensed;
    if(segments.length===2&&/^\d+$/.test(segments[1]))return truncateWords(`${segments[0]} ${segments[1]}`,maxChars);
    if(segments.length>=3&&/^\d+$/.test(segments[2]))return truncateWords(`${segments[1]} ${segments[2]}`,maxChars);
    return truncateWords(segments[0].length<=maxChars?segments[0]:`${targetSeg}: ${segments[0]}`,maxChars);
  }
  const main=segments[0];
  const condensed=condenseTargetInsult(main,maxChars,seed);
  if(condensed)return condensed;
  if(main.length<=maxChars)return main;
  const noParens=main.replace(/\([^)]*\)/g,'').replace(/\s+/g,' ').trim();
  if(noParens.length<=maxChars)return noParens;
  const words=noParens.split(' ').filter(Boolean);
  if(words.length>=4){
    // Keep opening word(s) and ending insult rather than truncating off the insult.
    const head=words[0],tail=words.slice(-2).join(' ');
    if(head.length+tail.length+1<=maxChars)return `${head} ${tail}`;
  }
  const clauses=noParens.split(/[,;!?]+/).map(s=>s.trim()).filter(Boolean);
  if(clauses[0]&&clauses[0].length<=maxChars)return clauses[0];
  return truncateWords(noParens,maxChars);
}

export function drawStyledStreetGraffiti(ctx,piece,face,inkColor,cleaningProgress=0){
  const style=resolveGraffitiStyle(piece,face);
  const seed=((piece?.id||1)*2654435761+(face?.id||0)*977)>>>0;
  const inkHex=`#${inkColor.toString(16).padStart(6,'0')}`;
  const shadowHex=srgbLuminance(inkColor)>.35?'#141418':'#e8e8ee';
  const support=piece?.support;
  const sw=support?.width||1,sh=support?.height||1;
  const canvasW=ctx.canvas?.width||256,canvasH=ctx.canvas?.height||256;
  const scale=Math.max(1,Math.min(canvasW,canvasH)/256);
  const physAspect=Math.max(.55,Math.min(3.2,sw/sh));
  const wideLow=sh<1&&physAspect>1.5;
  const maxChars=Math.max(1,Math.round(graffitiTextCapacity(support)*(wideLow?.8:1)));
  const wallText=condenseGraffitiWallText(face.message||'',maxChars,seed);
  const writerSeed=face.creatorId??piece.creatorId??wallText;
  const lettering=drawGraffitiLettering(ctx,wallText,{style,width:canvasW,height:canvasH,seed,writerSeed,inkColor,
    paintMode:piece.materialUsed==='fezes'?'mono':'auto',
    tool:piece.materialUsed==='fezes'?'roller':style==='pixo'&&graffitiHash(Number.isInteger(writerSeed)?writerSeed:seed,17)>.55?'roller':'spray',
    outlineColor:piece.materialUsed!=='fezes'&&['bomb','bubble','block','3d','throwup','calligraffiti'].includes(style)?'#181623':srgbLuminance(inkColor)>.35?'#17161b':'#c7beb0'});
  if(lettering){
    if(piece?.groundSmudges?.length)applyFootSmudges(ctx,canvasW,canvasH,piece.groundSmudges,seed);
    if(cleaningProgress>0)applyCleaningSmudges(ctx,canvasW,canvasH,cleaningProgress,seed);
    return lettering;
  }
  const tokens=wallText.split(/\s+/).filter(Boolean);
  const fontSpec=(size,idx=0)=>{
    if(style==='pixo')return `900 ${size}px "Sedgwick Ave Display", "VT323", "JetBrains Mono", cursive`;
    if(style==='tag')return `italic 700 ${size}px "Permanent Marker", cursive`;
    if(style==='stencil')return `900 ${size}px "Black Ops One", Impact, fantasy`;
    if(style==='bomb')return `900 ${size}px "Rubik Bubbles", "Press Start 2P", fantasy`;
    if(style==='bubble')return `900 ${size}px "Rubik Bubbles", "Press Start 2P", fantasy`;
    if(style==='spray')return `700 ${size}px "JetBrains Mono", monospace`;
    if(style==='rasurada')return `${idx%2?'italic ':''}900 ${size}px Georgia, serif`;
    if(style==='irregular')return `${idx%2?'italic ':''}900 ${size}px ${GRAFFITI_MIXED_FONTS[idx%GRAFFITI_MIXED_FONTS.length]}`;
    if(style==='stacked')return idx%2===0?`900 ${size}px "Black Ops One", fantasy`:`700 ${size}px "JetBrains Mono", monospace`;
    return `900 ${size}px sans-serif`;
  };
  const styleScaleX=wideLow?1:(style==='pixo'?.72:style==='bomb'?1.08:1);
  const styleScaleY=wideLow?Math.min(1.65,Math.sqrt(physAspect)):(style==='pixo'?1.52:1);
  const maxLines=wideLow?2:Math.max(2,Math.min(9,Math.round(3*canvasH/256)));
  let lines=[],baseSize=38*scale;
  const maxW=canvasW*.93,maxH=canvasH*.89;
  for(let size=92*scale;size>=24*scale;size-=4*scale){
    ctx.font=fontSpec(size,0);lines=[];let cur=[];let curW=0;
    for(const tok of tokens){
      const label=style==='irregular'||style==='tag'?tok:tok.toUpperCase();
      const w=ctx.measureText(label).width*styleScaleX;
      const gap=cur.length?Math.max(10,size*.36*styleScaleX):0;
      if(cur.length&&curW+gap+w>maxW&&lines.length+1<maxLines){lines.push(cur);cur=[label];curW=w;}
      else{cur.push(label);curW+=gap+w;}
    }
    if(cur.length)lines.push(cur);
    baseSize=size;
    if(lines.length*size*styleScaleY<=maxH&&lines.length<=maxLines)break;
  }
  const lineHeight=Math.min((canvasH*.875)/Math.max(1,lines.length),Math.max(32*scale,baseSize*styleScaleY*1.06));
  ctx.save();
  if(style==='tag'||style==='pixo'||style==='bomb'){
    const tilt=(graffitiHash(seed,3)-.5)*(style==='tag'?.18:style==='bomb'?.12:.12);
    ctx.translate(canvasW/2,canvasH/2);ctx.rotate(tilt);ctx.translate(-canvasW/2,-canvasH/2);
  }
  if(style==='spray'){
    ctx.fillStyle=inkHex;
    for(let i=0;i<36;i++){
      const sx=(18+graffitiHash(seed,100+i)*220)*canvasW/256,sy=(20+graffitiHash(seed,200+i)*216)*canvasH/256,sz=(1+Math.floor(graffitiHash(seed,300+i)*3))*scale;
      ctx.fillRect(Math.round(sx),Math.round(sy),Math.max(1,Math.round(sz)),Math.max(1,Math.round(sz)));
    }
  }
  const drawWordOrChar=(tok,gx,gy,size,idx,scaleX=1,scaleY=1,rot=0)=>{
    ctx.save();ctx.translate(gx,gy);if(rot)ctx.rotate(rot);if(scaleX!==1||scaleY!==1)ctx.scale?.(scaleX,scaleY);
    ctx.font=fontSpec(size,idx);ctx.textAlign='center';ctx.textBaseline='middle';
    if(style==='bomb'){
      ctx.fillStyle=shadowHex;drawPixelText(ctx,tok,4*scale,4*scale,canvasW*.95);
    }
    ctx.fillStyle=inkHex;drawPixelText(ctx,tok,0,0,canvasW*.95);
    ctx.restore();
  };
  lines.forEach((lineTokens,lineIdx)=>{
    const cy=canvasH/2+(lineIdx-(lines.length-1)/2)*lineHeight;
    const lineSize=style==='stacked'?Math.max(22*scale,Math.min(112*scale,Math.round(baseSize*(lineIdx%2===0?1.32:.72)))):baseSize;
    const wordGap=Math.max(10*scale,lineSize*.36*styleScaleX);
    if(style==='irregular'||style==='pixo'||style==='rasurada'){
      const items=[];let totalW=0;
      for(let t=0;t<lineTokens.length;t++){
        const tok=lineTokens[t];
        if(t>0){items.push({tok:' ',w:wordGap,size:lineSize,space:true});totalW+=wordGap;}
        const wordScale=style==='irregular'?(.75+graffitiHash(seed,lineIdx*41+t*13)*.55):1;
        for(let c=0;c<tok.length;c++){
          const charScale=style==='irregular'?wordScale*(.8+graffitiHash(seed,lineIdx*97+t*19+c)*.4):(.86+graffitiHash(seed,lineIdx*97+t*19+c)*.28);
          const cs=Math.max(20*scale,Math.min(116*scale,Math.round(lineSize*charScale)));
          ctx.font=fontSpec(cs,c+lineIdx+t);
          const cw=Math.max(cs*.42*styleScaleX,ctx.measureText(tok[c]).width*styleScaleX);
          items.push({tok:tok[c],w:cw,size:cs,idx:c+lineIdx+t});totalW+=cw;
        }
      }
      const fit=totalW>maxW?maxW/totalW:1;let cx=canvasW/2-(totalW*fit)/2;
      for(let i=0;i<items.length;i++){
        const item=items[i],w=item.w*fit;
        if(!item.space){
          const cs=Math.max(18*scale,Math.round(item.size*fit));
          const yJit=(graffitiHash(seed,500+lineIdx*64+i)-.5)*lineSize*(style==='irregular'?.28:.14);
          const rot=(graffitiHash(seed,900+lineIdx*64+i)-.5)*(style==='irregular'?.34:.14);
          const ch=style==='irregular'&&graffitiHash(seed,1300+i)>.45?item.tok.toUpperCase():item.tok;
          drawWordOrChar(ch,cx+w/2,cy+yJit,cs,item.idx||0,styleScaleX,styleScaleY,rot);
        }
        cx+=w;
      }
    }else{
      const widths=[];let totalW=0;
      for(let t=0;t<lineTokens.length;t++){
        const tok=lineTokens[t];
        ctx.font=fontSpec(lineSize,t+lineIdx);
        const w=ctx.measureText(tok).width*styleScaleX;
        widths.push(w);totalW+=w+(t?wordGap:0);
      }
      const fit=totalW>maxW?maxW/totalW:1;let cx=canvasW/2-(totalW*fit)/2;
      for(let t=0;t<lineTokens.length;t++){
        const w=widths[t]*fit;
        drawWordOrChar(lineTokens[t],cx+w/2,cy,Math.max(20*scale,Math.round(lineSize*fit)),t+lineIdx,styleScaleX,styleScaleY,0);
        cx+=w+wordGap*fit;
      }
    }
  });
  const sx=canvasW/256,sy=canvasH/256;
  if(style==='pixo'){
    // Sharp angular pixo end-strokes/hooks
    ctx.strokeStyle=inkHex;ctx.lineWidth=3*scale;
    ctx.beginPath();ctx.moveTo(22*sx,42*sy);ctx.lineTo(44*sx,24*sy);ctx.moveTo(214*sx,218*sy);ctx.lineTo(234*sx,196*sy);ctx.stroke();
  }
  if(style==='rasurada'){
    ctx.strokeStyle=inkHex;ctx.lineWidth=5*scale;
    for(let s=0;s<3;s++){
      const y1=(64+s*60+(graffitiHash(seed,700+s)-.5)*18)*sy,y2=y1+(graffitiHash(seed,710+s)-.5)*28*sy;
      ctx.beginPath();ctx.moveTo(18*sx,y1);ctx.lineTo(238*sx,y2);ctx.stroke();
    }
  }
  if(style==='stencil'){
    ctx.clearRect(0,canvasH/2-1.5*scale,canvasW,3*scale);ctx.clearRect(canvasW/2-1.5*scale,0,3*scale,canvasH*.86);
  }
  if(style==='tag'||style==='spray'){
    ctx.fillStyle=inkHex;
    for(let d=0;d<4;d++){const dx=(52+graffitiHash(seed,800+d)*152)*sx,dy=(164+graffitiHash(seed,810+d)*26)*sy,dh=(12+graffitiHash(seed,820+d)*26)*sy;ctx.fillRect(Math.round(dx),Math.round(dy),Math.max(1,Math.round(2*scale)),Math.round(dh));}
    if(style==='tag'&&lines.length){
      const y=Math.min(canvasH*.945,canvasH/2+((lines.length-1)/2)*lineHeight+baseSize*styleScaleY*.48);
      ctx.strokeStyle=inkHex;ctx.lineWidth=4*scale;ctx.beginPath();ctx.moveTo(26*sx,y);ctx.quadraticCurveTo(canvasW/2,y+14*sy,230*sx,y-6*sy);ctx.stroke();
    }
  }
  ctx.restore();
  if(piece?.groundSmudges?.length)applyFootSmudges(ctx,canvasW,canvasH,piece.groundSmudges,seed);
  if(cleaningProgress>0)applyCleaningSmudges(ctx,canvasW,canvasH,cleaningProgress,seed);
}

function streetGraffitiCanvasSize(piece,face){
  const vectorLettering=!face.companyLogo&&(piece.kind!=='painting'||piece.layers?.length||piece.materialUsed==='fezes')&&isVectorGraffitiStyle(resolveGraffitiStyle(piece,face));
  return piece.support.paper?{width:512,height:256}:graffitiCanvasSize(piece.support,{preserveAspect:vectorLettering});
}
function addStreetGraffiti(THREE,group,world,piece,face,inkColor,cleaningProgress=0){
  let texture;
  const canvas=document.createElement('canvas');const canvasSize=streetGraffitiCanvasSize(piece,face);canvas.width=canvasSize.width;canvas.height=canvasSize.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.fillStyle=`#${inkColor.toString(16).padStart(6,'0')}`;ctx.textAlign='center';ctx.textBaseline='middle';
  if(face.companyLogo){
    const repaint=()=>{
      ctx.clearRect(0,0,canvas.width,canvas.height);
      drawAdvertisement(ctx,face,0,0,canvas.width,canvas.height,()=>{repaint();if(texture)texture.needsUpdate=true;});
      const seed=((piece.id||1)*2654435761)>>>0;
      if(piece.groundSmudges?.length)applyFootSmudges(ctx,canvas.width,canvas.height,piece.groundSmudges,seed);
      if(cleaningProgress>0)applyCleaningSmudges(ctx,canvas.width,canvas.height,cleaningProgress,seed);
    };
    repaint();
  }else if(piece.kind==='painting'&&!piece.layers.length&&piece.materialUsed!=='fezes'){
    canvas.width=512;canvas.height=256;drawWallPainting(ctx,piece,()=>{ctx.clearRect(0,0,512,256);drawWallPainting(ctx,piece);if(texture)texture.needsUpdate=true;});
  }else{
    drawStyledStreetGraffiti(ctx,piece,face,inkColor,cleaningProgress);
  }
  texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.magFilter=texture.minFilter=THREE.NearestFilter;texture.generateMipmaps=false;
  if(piece.support.paper){group.add(createWallPosterMesh(THREE,texture,piece.support));return;}
  if(piece.support.surface==='sign'){
    const support=piece.support,p=support.position,offset=support.width*.35;
    const material=new THREE.MeshLambertMaterial({color:0x76543a});
    for(const side of [-1,1]){
      const x=p.x+Math.cos(support.rotation||0)*offset*side,y=p.y-Math.sin(support.rotation||0)*offset*side;
      const ground=surfaceElevation(world,x,y),height=Math.max(.1,p.z+support.height/2-ground);
      const post=new THREE.Mesh(new THREE.CylinderGeometry(.025,.035,height,5),material);
      post.position.set(x,ground+height/2,y);group.add(post);
    }
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(graffitiSurfaceVertices(world,piece.support),3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));geometry.setIndex([0,1,2,0,2,3]);geometry.computeVertexNormals();
  const paint=new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({map:texture,side:THREE.DoubleSide,transparent:true,alphaTest:.08,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));group.add(paint);
}

function urbanArtHostVisibilityHash(renderer){
  if(!renderer.cityMeshes&&!renderer.skybridgeGroup)return 0;
  let hash=(2166136261^(renderer.cityMeshes?.size||0))>>>0;
  if(renderer.cityMeshes){
    for(const [id,group]of renderer.cityMeshes){
      let mask=group?.visible?1:0;
      if(group?.userData?.roof&&group.userData.roof.visible===false)mask|=2;
      if(group?.userData?.facade&&group.userData.facade.visible===false)mask|=4;
      hash=(Math.imul(hash^(Number(id)||0),16777619)^mask)>>>0;
      const floors=group?.userData?.floorGroups;
      if(floors)for(let f=0;f<floors.length;f++)if(floors[f]?.visible===false)hash=Math.imul(hash^(f+1),16777619)>>>0;
    }
  }
  if(renderer.skybridgeGroup){
    for(const bridge of renderer.skybridgeGroup.children||[])hash=Math.imul(hash^(bridge.visible!==false?1:0),16777619)>>>0;
  }
  return hash;
}

function urbanArtHostVisible(renderer,city,piece,support,cleanedGhost=false){
  if(piece.entity.destroyed&&!cleanedGhost||!support)return true;
  if(support.kind==='skybridge')return isSkybridgeMeshVisible(renderer,support.linkId);
  if(support.kind==='roof-terrace')return isCityBuildingMeshVisible(renderer,city,support.buildingId??piece.buildingId,{roof:true,exterior:true});
  if(support.kind==='window'){
    const unit=support.unitId!=null?city?.units?.get?.(support.unitId):null;
    const floor=unit?.z??support.floor??0;
    return isCityBuildingMeshVisible(renderer,city,support.buildingId??piece.buildingId,{floor,exterior:true});
  }
  if(support.kind==='facade-banner'){
    const floor=Number.isInteger(support.floor)?support.floor:0;
    return isCityBuildingMeshVisible(renderer,city,support.buildingId??piece.buildingId,{floor,exterior:true});
  }
  if(support.surface==='wall'&&(support.kind==='street-graffiti'||support.paper)){
    const floor=Number.isInteger(support.floor)?support.floor:null;
    const floorSpan=support.tileHeight||support.floorSpan||1;
    return isCityBuildingMeshVisible(renderer,city,support.buildingId??piece.buildingId,{floor,floorSpan,exterior:true});
  }
  return true;
}

export function syncUrbanArt(renderer,THREE,city,world){
  const justice=city?.justice;if(!justice)return;const meshes=renderer.urbanArtMeshes??=new Map();
  const pending=renderer._urbanArtPending??=new Set();
  let artCleaningWork=0;for(const j of city.gigs?.jobs||[])if(j.kind==='art-cleaning'&&j.status==='working'&&j.progress>0)artCleaningWork+=j.id*31+Math.ceil(j.progress*8);
  const hostVisHash=urbanArtHostVisibilityHash(renderer);
  const artSyncKey=`${justice.artRevision||0}:${justice.art.length}:${city.structureRevision||0}:${world.topologyRevision??0}:${world.revision??0}:${Math.floor((city.minute||0)/60)}:${artCleaningWork}:${renderer.renderedMinTx}:${renderer.renderedMaxTx}:${renderer.renderedMinTy}:${renderer.renderedMaxTy}:${hostVisHash}`;
  if(renderer._urbanArtSyncKey===artSyncKey&&!pending.size)return;
  renderer._urbanArtSyncKey=artSyncKey;
  pending.clear();
  let streetArtRebuilds=0,streetArtRebuildStarted=0;
  const isCleanedGhost=a=>a.entity.destroyed&&a.cleanedAt!=null&&!a.supportLostAt&&a.support?.kind==='street-graffiti'&&a.removedLayers?.length&&((city.minute??a.cleanedAt)-a.cleanedAt)<2880;
  const live=new Set(justice.art.filter(a=>!a.entity.destroyed||a.debris||isCleanedGhost(a)).map(a=>a.id));
  for(const [id,group]of meshes)if(!live.has(id)){renderer.scene.remove(group);group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();o.material?.map?.dispose();});meshes.delete(id);}
  for(const piece of justice.art){
    if(!piece.flagArtworkCleanupVersion){piece.design=null;for(const layer of piece.layers||[])layer.design=null;piece.flagArtworkCleanupVersion=1;}
    const cleanedGhost=isCleanedGhost(piece);
    if(piece.entity.destroyed&&!piece.debris&&!cleanedGhost||!piece.entity.destroyed&&piece.campaignDecorationId&&!piece.layers.length)continue;
    if(piece.kind==='painting'&&piece.support?.kind==='street-graffiti'&&piece.materialUsed!=='fezes')ensureWallArtDesign(piece,city.initialSeed);
    const face=(cleanedGhost?piece.removedLayers.at(-1):piece.layers.at(-1))||piece,legacyBannerSupport=!piece.entity.destroyed&&piece.kind==='banner'&&!piece.support&&!piece.campaignDecorationId&&piece.buildingId!=null?buildingFacadeBannerSupport(city.building(piece.buildingId),{isRoadAt:(x,y)=>isRoadAt(world,x,y)}):null;let support=piece.support||legacyBannerSupport;
    if(!piece.entity.destroyed&&support?.kind==='interior-wall'){
      const building=city.building(support.buildingId),unit=city.units.get(support.unitId);
      if(!artworkWallExists(building,unit,support.side)){
        if(building&&unit)support=piece.support={kind:'interior-floor',buildingId:building.id,unitId:unit.id,floor:unit.z};
        else{support=null;piece.support=null;piece.buildingId=null;piece.scene=null;}
      }
    }
    let x=piece.entity.x,y=piece.entity.y,group=meshes.get(piece.id);
    if(support?.kind==='interior-wall'||support?.kind==='interior-floor'){
      if(group){renderer.scene.remove(group);group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();o.material?.map?.dispose();});meshes.delete(piece.id);}
      continue;
    }
    if(!piece.entity.destroyed&&!support&&!piece.campaignDecorationId){
      const tx=Math.floor(x),ty=Math.floor(y),insideBuilding=city.buildings.some(building=>!building.entity.destroyed&&x>=building.entity.x&&x<building.entity.x+building.width&&y>=building.entity.y&&y<building.entity.y+building.depth),needsSidewalk=piece.buildingId==null,invalid=isRoadAt(world,tx,ty)||insideBuilding||needsSidewalk&&!world.hasSidewalk?.(tx,ty);
      if(invalid){const point=city.gigs?.sidewalkArtworkPoint({entity:{x,y}});if(!point){if(group)group.visible=false;continue;}x=piece.x=piece.entity.x=point.x;y=piece.y=piece.entity.y=point.y;}
    }
    // Rain can invalidate hundreds of graffiti canvases at once. Keep the
    // last mesh for works outside the current render window and defer their
    // rasterization until they become visible. Camera changes are part of the
    // sync key, so deferred works converge as soon as the viewport reaches
    // them.
    const streetVisual=support?.kind==='street-graffiti'||support?.paper;
    const renderX=piece.entity.destroyed?(piece.debris?.x??x):x,renderY=piece.entity.destroyed?(piece.debris?.y??y):y;
    const inRenderWindow=!Number.isFinite(renderer.renderedMinTx)||renderX>=renderer.renderedMinTx-2&&renderX<=renderer.renderedMaxTx+2&&renderY>=renderer.renderedMinTy-2&&renderY<=renderer.renderedMaxTy+2;
    if(!urbanArtHostVisible(renderer,city,piece,support,cleanedGhost)||streetVisual&&!inRenderWindow){
      if(group)group.visible=false;
      continue;
    }
    const inkColor=graffitiInkColor(city,piece,face);
    piece.renderedInkColor=inkColor;
    const cleaningJob=support?.kind==='street-graffiti'&&!cleanedGhost?city.gigs?.jobs?.find(j=>j.kind==='art-cleaning'&&j.artId===piece.id&&j.layerId===face.id&&j.status==='working'&&j.progress>0):null;
    const cleaningProgress=cleanedGhost?.84:Math.max(face.cleaningProgress||0,cleaningJob?Math.min(1,cleaningJob.progress/Math.max(1,cleaningJob.required||18)):0);
    const visibleWear=Math.max(cleaningProgress,face.rainWear||piece.rainWear||0);
    const cleaningStep=visibleWear>0?Math.min(8,Math.ceil(visibleWear*8)):0;
    const smudgeRev=piece.smudgeRevision||0;
    const streetFacing=!piece.entity.destroyed&&!support&&!piece.campaignDecorationId&&piece.buildingId==null?artworkStreetFacingRotation(world,x,y,piece.id):null;
    const jsonKeyCache=renderer._artJsonKeyCache??=new WeakMap();
    const cachedJson=obj=>{if(!obj)return 'null';let s=jsonKeyCache.get(obj);if(s===undefined){s=JSON.stringify(obj);jsonKeyCache.set(obj,s);}return s;};
    const key=`${support?.kind==='street-graffiti'?`${world.topologyRevision??0}:${world.revision??0}:${inkColor}:${cleaningStep}:${smudgeRev}`:''}:${piece.id}:${piece.entity.destroyed&&!cleanedGhost?'debris':`${piece.layers.length}:${face.message}:${face.graffitiStyle??piece.graffitiStyle??''}:${face.creatorId??piece.creatorId??''}:${piece.damaged}:${piece.materialUsed||''}:${piece.color??''}:${cachedJson(face.narrative)}:${cachedJson(face.design)}:${cachedJson(face.companyLogo)}:${face.companyType||''}:${face.companyName||''}:${face.sellerName||''}`}:${cachedJson(support)}`;
    if(group?.userData.key!==key){
      if(streetVisual){
        if(streetArtRebuilds>=4||streetArtRebuilds>0&&performance.now()-streetArtRebuildStarted>=4){pending.add(piece.id);continue;}
        if(!streetArtRebuilds)streetArtRebuildStarted=performance.now();
        streetArtRebuilds++;
      }
      if(group){renderer.scene.remove(group);group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();o.material?.map?.dispose();});}group=new THREE.Group();
      if(piece.entity.destroyed&&!cleanedGhost){const seed=(piece.id*2654435761)>>>0,masonry=['statue','monument'].includes(piece.kind),stone=new THREE.MeshLambertMaterial({color:piece.damaged>0?0x716d64:piece.color??0x8a857a}),dark=new THREE.MeshLambertMaterial({color:0x625e57});for(let i=0;i<7;i++){const n=(seed+i*1013904223)>>>0,angle=(n%6283)/1000,radius=.12+((n>>>8)%100)/220,width=.12+((n>>>16)%14)/100,height=masonry?.08+((n>>>20)%18)/100:.018,depth=.12+((n>>>24)%14)/100,fragment=new THREE.Mesh(new THREE.BoxGeometry(width,height,depth),i%3===0&&masonry?dark:stone);fragment.position.set(Math.cos(angle)*radius,height*.5,Math.sin(angle)*radius);fragment.rotation.set(masonry?((n>>>4)%80)/100:0,angle,masonry?((n>>>12)%80)/100:0);group.add(fragment);}}
      else if(support?.kind==='street-graffiti'||support?.paper)addStreetGraffiti(THREE,group,world,piece,face,inkColor,visibleWear);
      else if(face.companyLogo)addMountedBanner(THREE,group,face,piece,{standalone:!['facade-banner','interior-wall','window'].includes(support?.kind)});
      else if(['statue','monument'].includes(piece.kind)){const palettes={pedra:0x8a857a,argila:0xa76545,ferro:0x55595b,aco:0x89939a,ceramica:0xb97a58,fezes:0x49301f},stone=new THREE.MeshLambertMaterial({color:piece.damaged>0?0x716d64:palettes[piece.materialUsed]??piece.color});if(piece.materialUsed==='fezes'){const base=new THREE.Mesh(new THREE.BoxGeometry(.62,.16,.62),new THREE.MeshLambertMaterial({color:0x55402e}));base.position.y=.08;group.add(base);for(let i=0;i<5;i++){const blob=new THREE.Mesh(new THREE.SphereGeometry(.16+(i%2)*.04,7,5),stone);blob.position.set(((i%3)-1)*.17,.24+Math.floor(i/3)*.13,((i*2)%3-1)*.13);blob.scale.set(1,.72,1);group.add(blob);}}else if(face.narrative)addNarrativeStatue(THREE,group,piece,face,stone);else if(piece.subjectId!=null)addNarrativeStatue(THREE,group,piece,{narrative:{participantIds:[piece.subjectId],participantRoles:[],title:'Retrato'}},stone);else addVariedStatue(THREE,group,piece,stone);addArtPlaque(THREE,group,face.message);}
      else if(piece.kind==='vase'&&!piece.layers.length){const ceramic=new THREE.MeshLambertMaterial({color:piece.color??0xa65c43}),dark=new THREE.MeshLambertMaterial({color:0x49352d}),body=new THREE.Mesh(new THREE.CylinderGeometry(.16,.28,.48,9),ceramic),foot=new THREE.Mesh(new THREE.CylinderGeometry(.19,.22,.08,9),dark),rim=new THREE.Mesh(new THREE.CylinderGeometry(.29,.22,.09,9),ceramic),lip=new THREE.Mesh(new THREE.TorusGeometry(.25,.035,6,12),dark);body.position.y=.29;foot.position.y=.04;rim.position.y=.56;lip.position.y=.62;lip.rotation.x=Math.PI/2;group.add(body,foot,rim,lip);for(let i=0;i<5;i++){const bead=new THREE.Mesh(new THREE.SphereGeometry(.045,6,4),i%2?dark:new THREE.MeshLambertMaterial({color:0xe0bf79}));const angle=i*Math.PI*2/5;bead.position.set(Math.cos(angle)*.26,.31,Math.sin(angle)*.26);group.add(bead);}}
      else if(piece.kind==='flags'&&!piece.layers.length&&!face.narrative&&!addPartyArtFlag(THREE,group,city,piece)){const compact=!['facade-banner','interior-wall','window'].includes(support?.kind);if(compact)addArtDisplayStand(THREE,group,{width:.82,height:1.18});const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const ctx=canvas.getContext('2d',{willReadFrequently:!!face.design});if(face.design)drawArtworkComposition(ctx,face,0,0,512,256);else{const colors=[0xd84d43,0xe8bd43,0x4d9b67,0x4b78b6,0xbd5a9b];for(let i=0;i<5;i++){const pennant=new THREE.Shape();pennant.moveTo(-.16,.11);pennant.lineTo(.16,.11);pennant.lineTo(0,-.22);pennant.closePath();const mesh=new THREE.Mesh(new THREE.ShapeGeometry(pennant),new THREE.MeshLambertMaterial({color:colors[i],side:THREE.DoubleSide}));mesh.position.set(-.78+i*.39,1.32-Math.abs(2-i)*.035,.018);group.add(mesh);}ctx.fillStyle='#654a35';ctx.fillRect(0,0,512,128);ctx.fillStyle='#f5e5c4';ctx.textAlign='center';ctx.textBaseline='middle';drawPixelText(ctx,String(face.message),256,64,470);}const texture=new THREE.CanvasTexture(canvas);texture.magFilter=texture.minFilter=THREE.NearestFilter;texture.generateMipmaps=false;texture.colorSpace=THREE.SRGBColorSpace;const plaque=new THREE.Mesh(new THREE.PlaneGeometry(compact ? .72 : 1.72,compact ? .34 : .76),new THREE.MeshLambertMaterial({map:texture,side:THREE.DoubleSide}));plaque.position.set(0,compact?.86:.86,.01);group.add(plaque);}
      else if(piece.kind==='banner')addMountedBanner(THREE,group,face,piece,{standalone:!['facade-banner','interior-wall','window'].includes(support?.kind)});
      else if(piece.kind==='painting'&&!piece.layers.length&&piece.materialUsed!=='fezes'){
        const compact=!['facade-banner','interior-wall','window'].includes(support?.kind);if(compact)addArtDisplayStand(THREE,group,{width:1.32,height:1.48});
        const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const ctx=canvas.getContext('2d',{willReadFrequently:!!face.design});
        if(face.design)drawArtworkComposition(ctx,face,0,0,512,256,{caption:false});else if(face.narrative){ctx.fillStyle='#665b4b';ctx.fillRect(0,0,512,256);drawArtNarrative(ctx,face.narrative);}else drawUntitledPainting(ctx,piece);
        const texture=new THREE.CanvasTexture(canvas);texture.magFilter=texture.minFilter=THREE.NearestFilter;texture.generateMipmaps=false;texture.colorSpace=THREE.SRGBColorSpace;
        const width=compact?1.14:1.72,height=compact?.72:1.02,frame=new THREE.MeshLambertMaterial({color:0x554332}),canvasMaterial=new THREE.MeshLambertMaterial({map:texture,side:THREE.DoubleSide});
        for(const [w,h,x,y]of [[width,.055,0,height/2],[width,.055,0,-height/2],[.055,height,-width/2,0],[.055,height,width/2,0]]){const rail=new THREE.Mesh(new THREE.BoxGeometry(w,h,.055),frame);rail.position.set(x,1.2+y,.025);group.add(rail);}
        const panel=new THREE.Mesh(new THREE.PlaneGeometry(width-.08,height-.08),canvasMaterial);panel.position.set(0,1.2,.055);group.add(panel);
      }
      else if(piece.materialUsed==='fezes'){const compact=!['facade-banner','interior-wall','window'].includes(support?.kind);if(compact)addArtDisplayStand(THREE,group,{width:.82,height:1.18});const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const ctx=canvas.getContext('2d'),base=piece.color??0x67432f;if(compact){ctx.fillStyle='#5c4938';ctx.fillRect(0,0,512,256);ctx.fillStyle='#b8a384';ctx.fillRect(10,10,492,236);}for(let i=0;i<18;i++){const seed=(piece.id*2654435761+i*1013904223)>>>0,x=54+(seed%404),y=35+((seed>>>9)%186),rx=7+((seed>>>17)%24),ry=4+((seed>>>23)%15);ctx.fillStyle=`rgba(${(base>>16)&255},${(base>>8)&255},${base&255},${.25+((seed>>>4)%5)*.1})`;ctx.beginPath();ctx.ellipse(x,y,rx,ry,(seed%100)/100,0,Math.PI*2);ctx.fill();}ctx.strokeStyle=`#${base.toString(16).padStart(6,'0')}`;ctx.lineWidth=13;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(70,190);ctx.quadraticCurveTo(180,70,275,155);ctx.quadraticCurveTo(350,220,445,65);ctx.stroke();ctx.fillStyle=compact?'#2b1e14':'#f0ddbe';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 43px sans-serif';drawPixelText(ctx,String(face.message),256,126,455);const texture=new THREE.CanvasTexture(canvas);texture.magFilter=texture.minFilter=THREE.NearestFilter;texture.generateMipmaps=false;texture.colorSpace=THREE.SRGBColorSpace;const panel=new THREE.Mesh(new THREE.PlaneGeometry(compact ? .78 : 2.1,compact ? .38 : 1),new THREE.MeshLambertMaterial({map:texture,side:THREE.DoubleSide,...(compact?{}:{transparent:true,alphaTest:.04,depthWrite:false})}));panel.position.y=compact?1:1.05;group.add(panel);}
      else{const compact=!['facade-banner','interior-wall','window'].includes(support?.kind);if(compact)addArtDisplayStand(THREE,group,{width:.82,height:1.18});const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const ctx=canvas.getContext('2d',{willReadFrequently:!!face.design}),background=`#${(face.color??piece.color).toString(16).padStart(6,'0')}`;if(face.design&&!face.narrative)drawArtworkComposition(ctx,face,0,0,512,256);else{ctx.fillStyle=background;ctx.fillRect(0,0,512,256);ctx.fillStyle='rgba(0,0,0,.23)';ctx.fillRect(14,14,484,228);if(face.narrative)drawArtNarrative(ctx,face.narrative);ctx.fillStyle='#f3ead3';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 42px sans-serif';const words=String(face.message).split(/\s+/);let lines=[],line='';for(const word of words){if(line&&ctx.measureText(`${line} ${word}`).width>440){lines.push(line);line=word;}else line=line?`${line} ${word}`:word;}if(line)lines.push(line);const lineH=52,start=face.narrative?46:128-(lines.length-1)*lineH/2;for(let i=0;i<lines.length&&i<(face.narrative?2:4);i++)drawPixelText(ctx,lines[i],256,start+i*lineH,448);}const texture=new THREE.CanvasTexture(canvas);texture.magFilter=texture.minFilter=THREE.NearestFilter;texture.generateMipmaps=false;texture.colorSpace=THREE.SRGBColorSpace;const material=new THREE.MeshLambertMaterial({map:texture,side:THREE.DoubleSide});const width=compact ? .78 : 2.1,height=compact ? .38 : 1;const panel=new THREE.Mesh(new THREE.PlaneGeometry(width,height),material);panel.position.y=compact?1:piece.kind==='graffiti'?1.05:1.35;group.add(panel);if(piece.kind==='banner'&&!compact){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.035,.045,1.9,5),new THREE.MeshLambertMaterial({color:0x76664b}));pole.position.set(-width*.52,.95,0);group.add(pole);}}
      group.userData.key=key;group.renderOrder=support?.paper?wallPosterRenderOrder(piece.createdAt,piece.id):30;group.traverse(object=>{object.frustumCulled=false;if(object.isMesh)object.renderOrder=group.renderOrder;});meshes.set(piece.id,group);renderer.scene.add(group);
    }
    if(piece.entity.destroyed){
      const debrisX=piece.debris?.x??x,debrisY=piece.debris?.y??y;
      group.position.set(debrisX,surfaceElevation(world,debrisX,debrisY)+.025,debrisY);group.visible=debrisX>=(renderer.renderedMinTx??-Infinity)-2&&debrisX<=(renderer.renderedMaxTx??Infinity)+2&&debrisY>=(renderer.renderedMinTy??-Infinity)-2&&debrisY<=(renderer.renderedMaxTy??Infinity)+2;
    }
    else if(support?.kind==='street-graffiti'||support?.paper){
      const exists=piece.companyId!=null&&piece.commercial?advertisementSurfaceExists(city,support):graffitiSurfaceExists(city,support);
      group.position.set(0,0,0);group.visible=(piece.wearProgress||0)<1&&exists&&x>=(renderer.renderedMinTx??-Infinity)-2&&x<=(renderer.renderedMaxTx??Infinity)+2&&y>=(renderer.renderedMinTy??-Infinity)-2&&y<=(renderer.renderedMaxTy??Infinity)+2;
    }
    else if(support?.kind==='facade-banner'){
      const building=city.building(support.buildingId),point=support.position;if(!building||building.entity.destroyed||!point||piece.commercial&&piece.companyId!=null&&!advertisementSurfaceExists(city,support)){group.visible=false;continue;}
      group.position.set(point.x,(building.terrain?.base??surfaceElevation(world,point.x,point.y))+(support.floor||0)*CITY_FLOOR_HEIGHT+.7,point.y);group.rotation.y=support.rotation??piece.rotation??0;
      group.visible=point.x>=(renderer.renderedMinTx??-Infinity)-2&&point.x<=(renderer.renderedMaxTx??Infinity)+2&&point.y>=(renderer.renderedMinTy??-Infinity)-2&&point.y<=(renderer.renderedMaxTy??Infinity)+2;
    }
    else if(support?.kind==='skybridge'){
      const bridge=(city.skybridgeLinksForRevision?.()||[]).find(item=>item.id===support.linkId),building=city.building(support.buildingId);if(!bridge||!building||building.entity.destroyed){group.visible=false;continue;}
      group.position.set(x,(building.terrain?.base??surfaceElevation(world,x,y))+(support.position?.z??bridge.height),y);group.rotation.y=bridge.axis==='x'?(piece.rotation||0):(piece.rotation||0)+Math.PI/2;
      group.visible=x>=(renderer.renderedMinTx??-Infinity)-2&&x<=(renderer.renderedMaxTx??Infinity)+2&&y>=(renderer.renderedMinTy??-Infinity)-2&&y<=(renderer.renderedMaxTy??Infinity)+2;
    }
    else if(support?.kind==='roof-terrace'){
      const building=city.building(support.buildingId);if(!building||building.entity.destroyed){group.visible=false;continue;}
      const top=support.position?.z??(building.floors||1)*CITY_FLOOR_HEIGHT+.23;group.position.set(x,(building.terrain?.base??surfaceElevation(world,x,y))+top,y);group.rotation.y=piece.rotation||0;
      group.visible=x>=(renderer.renderedMinTx??-Infinity)-2&&x<=(renderer.renderedMaxTx??Infinity)+2&&y>=(renderer.renderedMinTy??-Infinity)-2&&y<=(renderer.renderedMaxTy??Infinity)+2;
    }
    else if(support?.kind==='window'){
      const building=city.building(support.buildingId),unit=city.units.get(support.unitId),floor=unit?.z??support.floor??0;if(!building||!unit){group.visible=false;continue;}
      const edge=support.side==='north'?{x:unit.x+.5,y:unit.y-.015}:support.side==='east'?{x:unit.x+1.015,y:unit.y+.5}:support.side==='south'?{x:unit.x+.5,y:unit.y+1.015}:{x:unit.x-.015,y:unit.y+.5};
      group.position.set(building.entity.x+edge.x,(building.terrain?.base??surfaceElevation(world,x,y))+floor*CITY_FLOOR_HEIGHT+.55,building.entity.y+edge.y);group.rotation.y=support.rotation??piece.rotation??0;
      group.visible=x>=(renderer.renderedMinTx??-Infinity)-2&&x<=(renderer.renderedMaxTx??Infinity)+2&&y>=(renderer.renderedMinTy??-Infinity)-2&&y<=(renderer.renderedMaxTy??Infinity)+2;
    }
    else{group.position.set(x,surfaceElevation(world,x,y)+.04,y);group.rotation.y=streetFacing??piece.rotation??0;group.visible=!Number.isFinite(renderer.renderedMinTx)||x>=renderer.renderedMinTx-2&&x<=renderer.renderedMaxTx+2&&y>=renderer.renderedMinTy-2&&y<=renderer.renderedMaxTy+2;}
  }
}
export function buildingStairMaterial(renderer,THREE){
  const sidewalk=renderer.materials?.terrainSidewalk0;
  return new THREE.MeshLambertMaterial({map:sidewalk?.map||null,color:sidewalk?.map?0xffffff:0xc7bea5,dithering:true});
}

// Room coordinates count floors; render their physical height consistently with picking.

function syncBuildingDetailBatch(renderer,THREE,key,active){
  const sources=renderer._buildingDetailSources??=[];sources.length=0;let count=0,signature='';
  for(const [id,group]of renderer.cityMeshes){
    if(!active.has(id)||!group.visible)continue;
    const source=group.userData[key];if(!source)continue;
    sources.push({group,source});count+=source.count;
    signature+=`${id}:${group.position.x},${group.position.y},${group.position.z}:${group.userData.terrainRevision}:${source.id}:${source.count}|`;
  }
  let batch=renderer[key+'Batch'];
  if(!batch){
    const geometry=renderer[key+'BatchGeometry']??=(key==='supports'?new THREE.BoxGeometry(.2,1,.2):key==='stairs'?new THREE.BoxGeometry(.8,1,.22):new THREE.BoxGeometry(1,.06,1));
    const material=renderer[key+'BatchMaterial']??=(key==='supports'?new THREE.MeshLambertMaterial({color:0x68756a}):key==='stairs'?buildingStairMaterial(renderer,THREE):new THREE.MeshLambertMaterial({color:0x928571}));
    batch=new THREE.InstancedMesh(geometry,material,Math.max(64,count));batch.count=0;batch.castShadow=key==='supports';batch.receiveShadow=true;batch.frustumCulled=false;renderer.scene.add(batch);renderer[key+'Batch']=batch;
  }
  if(signature===batch.userData.signature)return;
  if(count>batch.instanceMatrix.count){
    const capacity=2**Math.ceil(Math.log2(count)),replacement=new THREE.InstancedMesh(batch.geometry,batch.material,capacity);replacement.count=0;replacement.castShadow=key==='supports';replacement.receiveShadow=true;replacement.frustumCulled=false;renderer.scene.remove(batch);renderer.scene.add(replacement);renderer[key+'Batch']=batch=replacement;
  }
  const matrix=new THREE.Matrix4();let index=0;
  for(const {group,source}of sources)for(let i=0;i<source.count;i++){
    source.getMatrixAt(i,matrix);matrix.elements[12]+=group.position.x;matrix.elements[13]+=group.position.y;matrix.elements[14]+=group.position.z;batch.setMatrixAt(index++,matrix);
  }
  batch.count=count;batch.visible=count>0;batch.userData.signature=signature;
  if(count)batch.instanceMatrix.needsUpdate=true;
}

export function syncCityBuildings(renderer, THREE, entities, world, dt=1/60) {
  renderer.parkPalmWindDecorations??=new Map();
  syncConstructionSites(renderer,THREE,world,renderer.cityDevelopment);
  syncCityMobility(renderer,THREE,entities,world);
  syncCityWatercraft(renderer,THREE,renderer.cityDevelopment?.city,world);
  syncCityFishing(renderer,THREE,renderer.cityDevelopment?.city,world);
  syncSkybridges(renderer,THREE,entities,world);
  syncCardboardShelters(renderer,THREE,renderer.cityDevelopment?.city,world);
  syncCorpseVisuals(renderer,THREE,renderer.cityDevelopment?.city,world);
  syncImportDepotVisual(renderer,THREE,renderer.cityDevelopment?.city,world);
  syncFecesVisuals(renderer,THREE,renderer.cityDevelopment?.city,world);
  syncStreetBenches(renderer,THREE,world);
  syncBeachLeisureProps(renderer,THREE,world);
  syncStreetMarketStalls(renderer,THREE,world);
  const map = world.map;
  const perspectiveView=!!renderer.isPerspectiveActive?.(),viewMargin=perspectiveView?3:0;
  const inView=(x,y,width=0,depth=0)=>!Number.isFinite(renderer.renderedMinTx) || (perspectiveView
    ?x+width>=renderer.renderedMinTx-viewMargin&&x<=renderer.renderedMaxTx+1+viewMargin&&y+depth>=renderer.renderedMinTy-viewMargin&&y<=renderer.renderedMaxTy+1+viewMargin
    :x>=renderer.renderedMinTx&&x+width<=renderer.renderedMaxTx+1&&y>=renderer.renderedMinTy&&y+depth<=renderer.renderedMaxTy+1);
  renderer.lampMeshes ??= new Map();
  const cityNightLights=renderer.cityNightLights??=[];cityNightLights.length=0;
  const liveBuildings = renderer._liveBuildingIds ??= new Set();
  liveBuildings.clear();
  const sleepingFloorsByBuilding=new Map();
  const cityRef=renderer.cityDevelopment?.city;
  if(cityRef?.buildings&&cityRef?.citizens){
    for(let i=0;i<cityRef.buildings.length;i++){const b=cityRef.buildings[i];if(!b.entity?.destroyed)liveBuildings.add(b.entity.id);}
    for(let i=0;i<cityRef.citizens.length;i++){
      const citizen=cityRef.citizens[i],location=citizen?.indoorLocation;
      if(!location||citizen.entity?.destroyed||!citizenIsSleeping(citizen))continue;
      let floors=sleepingFloorsByBuilding.get(location.buildingId);if(!floors){floors=new Set();sleepingFloorsByBuilding.set(location.buildingId,floors);}
      floors.add(location.floor??0);
    }
  }else{
    for(const e of entities){
      if(e.destroyed)continue;
      if(e.properties?.cityBuilding){liveBuildings.add(e.id);continue;}
      const citizen=e.properties?.citizen,location=citizen?.indoorLocation;
      if(!location||!citizenIsSleeping(citizen))continue;
      let floors=sleepingFloorsByBuilding.get(location.buildingId);if(!floors){floors=new Set();sleepingFloorsByBuilding.set(location.buildingId,floors);}
      floors.add(location.floor??0);
    }
  }
  renderer.sleepingFloorsByBuilding=sleepingFloorsByBuilding;
  const liveLamps = new Set();
  for (const post of world.cityLampPosts || []) {
    if (!post.built) continue;
    liveLamps.add(post.id);
    if(!inView(post.x,post.y)){const existing=renderer.lampMeshes.get(post.id);if(existing)existing.visible=false;continue;}
    let lamp = renderer.lampMeshes.get(post.id);
    if(lamp&&lamp.userData.styleVersion!==3){renderer.scene.remove(lamp);lamp.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});renderer.lampMeshes.delete(post.id);lamp=null;}
    if (!lamp) {
      lamp = new THREE.Group();lamp.userData.styleVersion=3;
      let lampHash=0;for(const char of String(post.id))lampHash=Math.imul(lampHash^char.charCodeAt(0),16777619);const variant=(lampHash>>>0)%3,dark=variant===1?0x373a36:variant===2?0x42655f:0x30383a,metal=new THREE.MeshLambertMaterial({color:dark}),gold=new THREE.MeshLambertMaterial({color:variant===2?0xd3ad63:0xb79355}),glassMaterial=new THREE.MeshLambertMaterial({color:variant===2?0xe7c977:0xf1d99b,emissive:0x000000});
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.035, .075, 2, 7), metal); pole.position.y = 1; lamp.add(pole);
      const foot=new THREE.Mesh(new THREE.CylinderGeometry(.11,.14,.13,8),gold);foot.position.y=.08;lamp.add(foot);
      const armPoints=variant===1?[new THREE.Vector3(0,1.82,0),new THREE.Vector3(0,2.05,0),new THREE.Vector3(0,2.18,0)]:[new THREE.Vector3(0,1.8,0),new THREE.Vector3(0,2.08,0),new THREE.Vector3(.18,2.23,0),new THREE.Vector3(.34,2.18,0)];
      const armCurve=new THREE.CatmullRomCurve3(armPoints),arm=new THREE.Mesh(new THREE.TubeGeometry(armCurve,8,.027,5,false),gold);lamp.add(arm);
      const lanternX=variant===1?0:.34,lampTop=new THREE.Group();lampTop.position.set(lanternX,variant===1?2.2:2.14,0);lamp.add(lampTop);
      const lantern = new THREE.Mesh(new THREE.BoxGeometry(.22,.29,.22),glassMaterial);lantern.position.y=.02;lantern.userData.skipStaticMerge=true;lampTop.add(lantern);lamp.userData.lantern = lantern;
      for(const x of [-.115,.115])for(const z of [-.115,.115]){const frame=new THREE.Mesh(new THREE.BoxGeometry(.018,.31,.018),gold);frame.position.set(x,.02,z);lampTop.add(frame);}
      const lanternRoof=new THREE.Mesh(new THREE.ConeGeometry(.19,.16,4),gold);lanternRoof.position.y=.25;lanternRoof.rotation.y=Math.PI/4;lampTop.add(lanternRoof);
      const lanternBase=new THREE.Mesh(new THREE.BoxGeometry(.27,.055,.27),gold);lanternBase.position.y=-.15;lampTop.add(lanternBase);
      const finial=new THREE.Mesh(new THREE.SphereGeometry(.045,6,5),gold);finial.position.y=.35;lampTop.add(finial);
      if(variant===1){const crossbar=new THREE.Mesh(new THREE.BoxGeometry(.42,.035,.035),gold);crossbar.position.y=1.9;lamp.add(crossbar);}
      mergeStaticMeshes(THREE,lampTop);mergeStaticMeshes(THREE,lamp);
      renderer.scene.add(lamp); renderer.lampMeshes.set(post.id, lamp);
    }
    if(lamp.userData.terrainRevision!==world.revision||lamp.userData.x!==post.x||lamp.userData.y!==post.y||lamp.userData.height!==post.height){
      lamp.position.set(post.x,surfaceElevation(world,post.x,post.y)+(post.height||0),post.y);
      Object.assign(lamp.userData,{terrainRevision:world.revision,x:post.x,y:post.y,height:post.height});
    }
    lamp.userData.lantern.material.emissive.setHex(post.lit ? 0xffa52f : 0);
    lamp.visible = inView(post.x,post.y) && (!post.buildingId || liveBuildings.has(post.buildingId));
    if(post.lit&&lamp.visible)cityNightLights.push({x:lamp.position.x,y:lamp.position.y+2.1,z:lamp.position.z,color:0xffbc63,distance:10,decay:2,intensity:2.6,priority:-2,distSq:(post.x-(renderer.camX||0))**2+(post.y-(renderer.camY||0))**2});
  }
  for (const [id, mesh] of renderer.lampMeshes) if (!liveLamps.has(id)) { renderer.scene.remove(mesh); mesh.traverse(o => { o.geometry?.dispose(); o.material?.dispose();o.userData.partyFlagTexture?.dispose(); }); renderer.lampMeshes.delete(id); }
  syncLampBatches(renderer,THREE);
  renderer.lampSiteMeshes ??= new Map();
  const sites = new Set();
  for (const site of world.cityLampSites || []) {
    if (site.built || site.status === 'cancelled') continue;
    sites.add(site.id);
    if(!inView(site.x,site.y)){const existing=renderer.lampSiteMeshes.get(site.id);if(existing)existing.visible=false;continue;}
    let marker = renderer.lampSiteMeshes.get(site.id);
    if (!marker) {
      marker = new THREE.Mesh(new THREE.BoxGeometry(.9, .12, .9), new THREE.MeshLambertMaterial({ color: 0xc69543 }));
      renderer.scene.add(marker); renderer.lampSiteMeshes.set(site.id, marker);
    }
    marker.visible=true;
    marker.position.set(site.x, surfaceElevation(world, site.x, site.y) + .08, site.y);
  }
  for (const [id, marker] of renderer.lampSiteMeshes) if (!sites.has(id)) { renderer.scene.remove(marker); marker.geometry.dispose(); marker.material.dispose(); renderer.lampSiteMeshes.delete(id); }
  renderer.cityMeshes ??= new Map();
  const active = new Set();
  for (const entity of entities) {
    const b = entity.properties?.cityBuilding;
    if (!b || entity.destroyed || b.officeTenantOf) continue;
    active.add(entity.id);
    if(!inView(entity.x,entity.y,b.width,b.depth)){const existing=renderer.cityMeshes.get(entity.id);if(existing)existing.visible=false;continue;}
    if(!b.architecture){
      const region=world.architectureRegion,context=region&&region!=='legacy'&&ARCHITECTURE_CONTEXTS[region]
        ?architectureContextFor(b.type,b.id,world.seed??0,entity.x,entity.y,region)
        :null;
      if(context)b.architectureContext=context;
      b.architecture=architectureFor(b.type,b.id,world.seed??0,context);
    }
    if(b.type==='farm_tower'||b.type==='farm'&&b.constructionKind==='building'){syncVerticalFarm(renderer,THREE,entity,b,world);continue;}
    if (b.constructionKind === 'open-air' && b.type !== 'market' && b.type !== 'greengrocer') { syncOpenAir(renderer, THREE, entity, b, world); continue; }
    let group = renderer.cityMeshes.get(entity.id);
    const terrainRev=world.revision||0;
    let sunkenWindowKey=group?.userData.sunkenWindowKey??'';
    if(!group||group.userData.terrainRevision!==terrainRev){
      const nextTerrain=buildingGround(world,entity.x,entity.y,b.width,b.depth,b.door);
      if(b.terrain)Object.assign(b.terrain,nextTerrain);else b.terrain=nextTerrain;
      sunkenWindowKey=buildingBuriedWindowKey(world,entity,b,b.terrain.base);
    }
    const bridgeDoors=renderer.skybridgeDoors?.get(b.id),bridgeDoorKey=bridgeDoors?[...bridgeDoors].map(([id,mask])=>`${id}:${mask}`).join('|'):'';
    if (group && (group.userData.buildingStyleVersion!==45 || group.userData.architecture!==b.architecture || group.userData.architecturePlan!==b.architecturePlan || group.userData.bridgeDoorKey!==bridgeDoorKey || group.userData.floorCount !== b.floors || group.userData.layoutRevision !== (b.layoutRevision||0) || group.userData.rotation !== (b.rotation||0)||group.userData.paintRevision!==(b.paintRevision||0)||group.userData.campaignPaintId!==(b.campaignPaint?.id??null)||group.userData.sunkenWindowKey!==sunkenWindowKey)) {
      renderer.parkPalmWindDecorations.delete(entity.id);
      renderer.cityMeshVisualRevision=(renderer.cityMeshVisualRevision||0)+1;
      renderer.scene.remove(group); group.traverse(object => { object.geometry?.dispose(); object.material?.dispose();object.userData.partyFlagTexture?.dispose();object.userData.mineSignTexture?.dispose();object.userData.marketSignTexture?.dispose(); }); renderer.cityMeshes.delete(entity.id); group = null;
    }
    if (!group) {
      renderer.cityMeshVisualRevision=(renderer.cityMeshVisualRevision||0)+1;
      group = new THREE.Group();group.userData.buildingStyleVersion=45;group.userData.architecture=b.architecture;group.userData.architecturePlan=b.architecturePlan;group.userData.cityBuilding=b;group.userData.bridgeDoorKey=bridgeDoorKey;group.userData.floorCount = b.floors;group.userData.paintRevision=b.paintRevision||0;group.userData.layoutRevision=b.layoutRevision||0;group.userData.rotation=b.rotation||0;group.userData.campaignPaintId=b.campaignPaint?.id??null;group.userData.sunkenWindowKey=sunkenWindowKey;
      const style = HOUSE_STYLES[b.architecture] || HOUSE_STYLES.modern;
      const wallSurfaceKind=style.facadeMaterial==='wood_siding'?'wood':style.facadeMaterial==='brick'?'brick':'wall';
      const material = buildingMaterial(renderer,THREE,wallSurfaceKind,0xffffff,buildingTextureVariant(b.id??entity.id));material.side=THREE.DoubleSide;material.vertexColors=true;material.needsUpdate=true;
      const residential = ['residential','super_popular_housing','popular_housing','popular_luxury_housing','luxury_housing'].includes(b.type),mine=['iron_mine','bauxite_mine','clay_pit','sand_pit'].includes(b.type);
      const matrix = new THREE.Matrix4(), color = new THREE.Color(style.wall), campaignColor=b.campaignPaint?new THREE.Color(parseHexInt(b.campaignPaint.color,style.wall)):null;
      const architecturalPlan=architecturePlanFor(b),visualFloors=architecturalPlan?.singleStorey?1:b.floors,renderBuilding=visualFloors===b.floors?b:{...b,floors:visualFloors};
      const columns=buildingInteriorColumns(b);
      if(columns.length){
        const pillars=new THREE.InstancedMesh(new THREE.BoxGeometry(.18,CITY_FLOOR_HEIGHT,.18),buildingMaterial(renderer,THREE,'wall',style.trim,buildingTextureVariant(b.id)),columns.length*visualFloors);
        let index=0;for(let z=0;z<visualFloors;z++)for(const {x,y} of columns){matrix.makeTranslation(x,z*CITY_FLOOR_HEIGHT+CITY_FLOOR_HEIGHT/2,y);pillars.setMatrixAt(index++,matrix);}
        pillars.castShadow=pillars.receiveShadow=true;group.add(pillars);group.userData.interiorColumns=pillars;pillars.userData.columnsPerFloor=columns.length;
      }
      const cellMasks=new Map(),windowDetails=[],doorByUnit=new Map(bridgeDoors||[]),occupiedCells=new Set(b.units.map(u=>`${u.x},${u.y},${u.z}`)),leisureSpaces=buildingLeisureSpaces(b),sleepingFloors=sleepingFloorsByBuilding.get(b.id)||new Set();for(const cell of b.circulation||[])occupiedCells.add(`${cell.x},${cell.y},${cell.z}`);
      const entranceDoor=buildingEntranceDoor(b);if(entranceDoor)doorByUnit.set(entranceDoor.unitId,(doorByUnit.get(entranceDoor.unitId)||0)|entranceDoor.bit);
      for(const u of b.units)for(const [dx,dy,bit]of [[0,-1,1],[0,1,2],[-1,0,4],[1,0,8]])if(occupiedCells.has(`${u.x+dx},${u.y+dy},${u.z}`))doorByUnit.set(u.id,(doorByUnit.get(u.id)||0)|bit);
      for(const s of leisureSpaces)if(s.kind==='balcony')doorByUnit.set(s.unitId,(doorByUnit.get(s.unitId)||0)|s.doorBit);
      const localStreetSide=architecturalPlan?.kind==='mercantile_sobrado'?architecturalPlan.streetSide:null,worldStreetSide=localStreetSide?([{front:'front',back:'back',left:'left',right:'right'},{front:'left',back:'right',left:'back',right:'front'},{front:'back',back:'front',left:'right',right:'left'},{front:'right',back:'left',left:'front',right:'back'}][b.rotation||0][localStreetSide]):null,streetSideBit=({back:1,front:2,left:4,right:8})[worldStreetSide]||0;
      for (const u of b.units) {
        let facadeMask=0;if(!occupiedCells.has(`${u.x},${u.y-1},${u.z}`))facadeMask|=1;if(!occupiedCells.has(`${u.x},${u.y+1},${u.z}`))facadeMask|=2;if(!occupiedCells.has(`${u.x-1},${u.y},${u.z}`))facadeMask|=4;if(!occupiedCells.has(`${u.x+1},${u.y},${u.z}`))facadeMask|=8;
        const doorMask=doorByUnit.get(u.id)||0,buriedMask=architecturalPlan?.kind==='stilt'?0:buriedGroundWindowMask(world,entity,u,b.terrain.base),safeWindowSides=facadeMask&~doorMask&~buriedMask;
        let openingMask=0,storefrontMask=architecturalPlan?.kind==='mercantile_sobrado'&&u.z===0&&u.roomType==='service'?(facadeMask&~doorMask&streetSideBit):0;
        if(u.hasWindow&&safeWindowSides&&u.id!==entranceDoor?.unitId){
          openingMask=buildingFacadeWindowMask(b,u,safeWindowSides);
          for(const [bit,sideName] of [[1,'back'],[2,'front'],[4,'left'],[8,'right']]){
            if(!(openingMask&bit))continue;
            const localSide=facadeLocalSide(sideName,b.rotation),localCell=facadeLocalCell(b,u),along=localSide==='front'||localSide==='back'?localCell.x+.5:localCell.y+.5;
            const coveredByBalcony=leisureSpaces.some(space=>space.kind==='balcony'&&space.floor===u.z&&space.side===localSide&&Math.abs(along-(space.doorAlong??space.along))<=space.width/2+.16);
            if(coveredByBalcony)openingMask&=~bit;
          }
        }
        openingMask|=storefrontMask;
        if(openingMask&&(!(facadeMask&openingMask)||(doorMask&openingMask)))openingMask=0;
        if(openingMask)for(const [bit,side]of [[1,'back'],[2,'front'],[4,'left'],[8,'right']])if(openingMask&bit)windowDetails.push({unit:u,side,openingBit:bit,closed:sleepingFloors.has(u.z)});
        const key=`${facadeMask}:${openingMask}:${doorMask}:${storefrontMask}`,bucket=cellMasks.get(key)||{units:[],facadeMask,openingMask,doorMask,storefrontMask};bucket.units.push(u);cellMasks.set(key,bucket);
      }
      group.userData.windowCellKeys=new Set(windowDetails.map(({unit})=>`${unit.x},${unit.y},${unit.z}`));
      group.userData.balconyCellKeys=new Set(leisureSpaces.filter(space=>space.kind==='balcony').map(space=>b.units.find(unit=>unit.id===space.unitId)).filter(Boolean).map(unit=>`${unit.x},${unit.y},${unit.z}`));
      const doorFrames=new THREE.Group(),exteriorDoorFrames=new THREE.Group();group.add(doorFrames,exteriorDoorFrames);group.userData.doorFrames=doorFrames;group.userData.exteriorDoorFrames=exteriorDoorFrames;
      const doorStoneMaterial=new THREE.MeshLambertMaterial({color:style.trim}),doorAccentMaterial=new THREE.MeshLambertMaterial({color:style.accent});
      const addDoorFrame=(root,u,dx,dy)=>{const frame=new THREE.Group();for(const [x,y,w,h]of [[-.27,.78,.09,1.56],[.27,.78,.09,1.56],[0,1.58,.7,.12],[-.32,.08,.13,.16],[.32,.08,.13,.16]]){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,.095),doorStoneMaterial);m.position.set(x,y,0);m.castShadow=m.receiveShadow=true;frame.add(m);}const keystone=new THREE.Mesh(new THREE.BoxGeometry(.16,.18,.12),doorAccentMaterial);keystone.position.set(0,1.67,0);keystone.castShadow=keystone.receiveShadow=true;frame.add(keystone);frame.position.set(u.x+.5+dx*.49,u.z*CITY_FLOOR_HEIGHT,u.y+.5+dy*.49);if(dx)frame.rotation.y=Math.PI/2;root.add(frame);};
      for(const u of b.units)for(const [bit,dx,dy]of [[1,0,-1],[2,0,1],[4,-1,0],[8,1,0]])if((doorByUnit.get(u.id)||0)&bit){addDoorFrame(doorFrames,u,dx,dy);if(entranceDoor?.unitId===u.id&&entranceDoor.bit===bit)addDoorFrame(exteriorDoorFrames,u,dx,dy);}
      for(const frames of [doorFrames,exteriorDoorFrames]){for(const frame of [...frames.children]){frame.updateMatrix();for(const mesh of [...frame.children]){mesh.updateMatrix();mesh.matrix.premultiply(frame.matrix);mesh.matrix.decompose(mesh.position,mesh.quaternion,mesh.scale);frames.add(mesh);}frames.remove(frame);}mergeStaticMeshes(THREE,frames);}
      const openingFaces=createBuildingOpeningFaces(THREE,cellMasks.values());
      if(openingFaces)exteriorDoorFrames.add(openingFaces);
      const cellSourcesByFloor=new Map();
      for(const {units,facadeMask,openingMask,doorMask,storefrontMask} of cellMasks.values()){
        const source=roomCellGeometry(THREE,facadeMask,openingMask,doorMask,storefrontMask);
        for(const unit of units){let list=cellSourcesByFloor.get(unit.z);if(!list)cellSourcesByFloor.set(unit.z,list=[]);list.push({source,unit});}
      }
      let totalCellVertices=0;for(const parts of cellSourcesByFloor.values())for(const {source}of parts)totalCellVertices+=source.attributes.position.count;
      const cellPositions=new Float32Array(totalCellVertices*3),cellNormals=new Float32Array(totalCellVertices*3),cellUvs=new Float32Array(totalCellVertices*2),cellColors=new Float32Array(totalCellVertices*3);let cellVertexOffset=0;
      for(const [floor,parts] of cellSourcesByFloor){
        const floorOffset=floor*CITY_FLOOR_HEIGHT+CITY_FLOOR_HEIGHT/2;
        for(const {source,unit} of parts){
          const sourcePositions=source.attributes.position.array,sourceNormals=source.attributes.normal.array,sourceUvs=source.attributes.uv.array,sourceColors=source.attributes.color.array,count=source.attributes.position.count,positionOffset=cellVertexOffset*3,uvOffset=cellVertexOffset*2;
          cellNormals.set(sourceNormals,positionOffset);cellUvs.set(sourceUvs,uvOffset);
          for(let i=0;i<count;i++){
            const at=i*3,out=positionOffset+at;
            cellPositions[out]=sourcePositions[at]+unit.x+.5;cellPositions[out+1]=sourcePositions[at+1]+floorOffset;cellPositions[out+2]=sourcePositions[at+2]+unit.y+.5;
            const wallColor=campaignColor&&sourceColors[at]===1&&sourceColors[at+1]===1&&sourceColors[at+2]===1?campaignColor:color;
            cellColors[out]=sourceColors[at]*wallColor.r;cellColors[out+1]=sourceColors[at+1]*wallColor.g;cellColors[out+2]=sourceColors[at+2]*wallColor.b;
          }
          cellVertexOffset+=count;
        }
      }
      const cellGeometry=new THREE.BufferGeometry();
      cellGeometry.setAttribute('position',new THREE.BufferAttribute(cellPositions,3));cellGeometry.setAttribute('normal',new THREE.BufferAttribute(cellNormals,3));
      cellGeometry.setAttribute('uv',new THREE.BufferAttribute(cellUvs,2));cellGeometry.setAttribute('color',new THREE.BufferAttribute(cellColors,3));cellGeometry.computeBoundingSphere();
      const cells=new THREE.Mesh(cellGeometry,material);cells.castShadow=true;cells.receiveShadow=true;
      group.add(cells);const cellMeshes=[cells];
      for(const parts of cellSourcesByFloor.values())for(const {source} of parts)source.dispose();
      group.userData.cellMeshes=cellMeshes;
      const floorCells=[...b.units,...(b.circulation||[])],roomFloors=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.06,1),new THREE.MeshLambertMaterial({color:0x928571}),floorCells.length);
      for(let i=0;i<floorCells.length;i++){const unit=floorCells[i];matrix.makeTranslation(unit.x+.5,unit.z*CITY_FLOOR_HEIGHT+(unit.z===0?-.024:-.03),unit.y+.5);roomFloors.setMatrixAt(i,matrix);}
      roomFloors.receiveShadow=true;roomFloors.castShadow=false;group.add(roomFloors);group.userData.roomFloors=roomFloors;
      const facade=new THREE.Group(),origin=buildingPoint(b,0,0);facade.rotation.y=(b.rotation||0)*Math.PI/2;facade.position.set(origin.x,0,origin.y);group.add(facade);group.userData.facade=facade;
      const roofGroup=new THREE.Group();roofGroup.rotation.y=facade.rotation.y;roofGroup.position.copy(facade.position);group.add(roofGroup);group.userData.roof=roofGroup;
      const roofKind=mine?'flat':style.roofKind||'flat',roofBase=visualFloors*CITY_FLOOR_HEIGHT+.1;
      const roofSections=b.roofSections?.length?b.roofSections:architecturalPlan?.roofSections?.length?architecturalPlan.roofSections:residential&&style.architectureContext==='amsterdam'?amsterdamTownhouseRoofSections(b.width,b.depth,style.roofPitch??.58):undefined;
      if(roofKind==='flat'&&!roofSections?.length){
        const roof=new THREE.Mesh(new THREE.BoxGeometry(b.width+.15,.1,b.depth+.15),buildingRoofMaterial(renderer,THREE,{...style,roof:mine?0x454b49:style.roof,roofMaterial:style.roofMaterial||'plain'},buildingTextureVariant(b.id)));
        roof.position.set(b.width/2,roofBase-.05,b.depth/2);roof.castShadow=true;roof.receiveShadow=true;roofGroup.add(roof);
      }
      {
      const b={...renderBuilding,...modelSize(entity.properties.cityBuilding)};
      if (residential) {
        if(roofKind!=='flat'||roofSections?.length)addBuildingRoof(THREE,roofGroup,b,buildingRoofMaterial(renderer,THREE,style,buildingTextureVariant(b.id)),roofKind,roofBase,{roofAxis:style.roofAxis,roofPitch:style.roofPitch??(style.crown==='parapet'?.28:undefined),roofOverhang:style.roofOverhang,roofSections,wallMaterial:buildingMaterial(renderer,THREE,wallSurfaceKind,style.wall,buildingTextureVariant(b.id))});
        if (b.architecture === 'timber') for (let z=0;z<=visualFloors;z++) {
          const beam=new THREE.Mesh(new THREE.BoxGeometry(b.width+.04,.07,.08),new THREE.MeshLambertMaterial({color:0x594736}));
          beam.position.set(b.width/2,z*CITY_FLOOR_HEIGHT+.04,b.depth+.025);facade.add(beam);
        }
        if (b.architecture === 'hacienda') {
          for (const x of [.25,b.width-.25]) {const column=new THREE.Mesh(new THREE.CylinderGeometry(.09,.12,1.5,6),new THREE.MeshLambertMaterial({color:0xe7d9bf}));column.position.set(x,.75,b.depth+.12);facade.add(column);}
          const porch=new THREE.Mesh(new THREE.BoxGeometry(b.width,.1,.6),buildingMaterial(renderer,THREE,'roof',style.roof));porch.position.set(b.width/2,1.6,b.depth+.1);facade.add(porch);
        }
      } else if((['gable','hip','mansard','shed'].includes(roofKind)||roofSections?.length)&&!mine) {
        addBuildingRoof(THREE,roofGroup,b,buildingRoofMaterial(renderer,THREE,style,buildingTextureVariant(b.id)),roofKind,roofBase,{roofAxis:style.roofAxis,roofPitch:style.roofPitch??(style.crown==='parapet'?.28:undefined),roofOverhang:style.roofOverhang,roofSections,wallMaterial:buildingMaterial(renderer,THREE,wallSurfaceKind,style.wall,buildingTextureVariant(b.id))});
      }
      if(b.type==='council_chamber'){
        const material=new THREE.MeshLambertMaterial({color:0xe1d5b3});for(let i=0;i<4;i++){const column=new THREE.Mesh(new THREE.CylinderGeometry(.08,.11,1.5,6),material);column.position.set(.4+i*(b.width-.8)/3,.75,b.depth+.15);facade.add(column);}
        const sign=new THREE.Mesh(new THREE.BoxGeometry(b.width*.85,.22,.08),new THREE.MeshLambertMaterial({color:0x4c655c}));sign.position.set(b.width/2,1.6,b.depth+.12);facade.add(sign);
      }
      if(mine){
        const timber=new THREE.MeshLambertMaterial({color:b.type==='iron_mine'?0x72563d:0x8b6348}),rail=new THREE.MeshLambertMaterial({color:0x555e60});
        for(const x of [b.width/2-.72,b.width/2+.72]){const post=new THREE.Mesh(new THREE.BoxGeometry(.12,1.55,.14),timber);post.position.set(x,.78,b.depth+.18);facade.add(post);}
        const lintel=new THREE.Mesh(new THREE.BoxGeometry(1.56,.14,.15),timber);lintel.position.set(b.width/2,1.55,b.depth+.18);facade.add(lintel);
        for(const x of [b.width/2-.5,b.width/2+.5]){const bar=new THREE.Mesh(new THREE.BoxGeometry(.055,.08,.85),rail);bar.position.set(x,.08,b.depth+.62);facade.add(bar);}
        const crossbar=new THREE.Mesh(new THREE.BoxGeometry(1.05,.07,.08),rail);crossbar.position.set(b.width/2,.08,b.depth+.62);facade.add(crossbar);
      }
      if(['hospital','clinic'].includes(b.type)){
        const red=new THREE.MeshLambertMaterial({color:0xc43e42});for(const [w,h]of [[.75,.22],[.22,.75]]){const cross=new THREE.Mesh(new THREE.BoxGeometry(w,h,.12),red);cross.position.set(b.width/2,1.5,b.depth+.16);facade.add(cross);}
      }
      if(b.type==='park'){
        const trunk=new THREE.MeshLambertMaterial({color:0x79553d}),leaves=new THREE.MeshLambertMaterial({color:0x4f944e});
        for(const x of [.5,b.width-.5]){const tree=new THREE.Mesh(new THREE.CylinderGeometry(.09,.12,.85,5),trunk);tree.position.set(x,.45,b.depth+.25);facade.add(tree);const crown=new THREE.Mesh(new THREE.SphereGeometry(.45,6,5),leaves);crown.position.set(x,1,b.depth+.25);facade.add(crown);}
      }
      if(b.type==='sports_center'){
        const board=new THREE.Mesh(new THREE.BoxGeometry(.9,.6,.08),new THREE.MeshLambertMaterial({color:0xeeeeeb}));board.position.set(b.width/2,1.7,b.depth+.2);facade.add(board);
        const hoop=new THREE.Mesh(new THREE.TorusGeometry(.18,.025,5,12),new THREE.MeshLambertMaterial({color:0xc96c35}));hoop.rotation.x=Math.PI/2;hoop.position.set(b.width/2,1.5,b.depth+.43);facade.add(hoop);
      }
      if(b.type==='library'){
        for(let i=0;i<5;i++){const book=new THREE.Mesh(new THREE.BoxGeometry(.14,.45+(i%2)*.1,.15),new THREE.MeshLambertMaterial({color:[0x98764f,0x496884,0x9b5852][i%3]}));book.position.set(b.width/2-.4+i*.2,1.4,b.depth+.15);facade.add(book);}
      }
      if(b.type==='theater'){
        for(const x of [.3,b.width-.3]){const curtain=new THREE.Mesh(new THREE.BoxGeometry(.35,1.4,.15),new THREE.MeshLambertMaterial({color:0x8f3048}));curtain.position.set(x,1,b.depth+.15);facade.add(curtain);}
      }
      const industry=INDUSTRIES[b.type];
      if(industry) {
        const material=new THREE.MeshLambertMaterial({color:b.type==='bank'?0xd5bc76:industry.category==='food'?0xe8ce94:industry.category==='services'?0x81bcb0:0x687a83});
        if(b.type==='research_institute') {
          const board=new THREE.Mesh(new THREE.BoxGeometry(1.6,.85,.1),new THREE.MeshLambertMaterial({color:0xf5f3e9}));board.position.set(b.width/2,1.25,b.depth+.1);facade.add(board);
          for(let i=0;i<4;i++){const bar=new THREE.Mesh(new THREE.BoxGeometry(.2,.15+i*.13,.08),new THREE.MeshLambertMaterial({color:0x355b70}));bar.position.set(b.width/2-.5+i*.32,1+i*.065,b.depth+.18);facade.add(bar);}
          const canopy=new THREE.Mesh(new THREE.BoxGeometry(b.width,.12,.65),material);canopy.position.set(b.width/2,1.85,b.depth+.15);facade.add(canopy);
        } else if(b.type==='bank') {
          for(const x of [b.width/2-.9,b.width/2+.9]){const column=new THREE.Mesh(new THREE.CylinderGeometry(.12,.14,1.5,8),material);column.position.set(x,.75,b.depth+.2);facade.add(column);}
          const pediment=new THREE.Mesh(new THREE.ConeGeometry(1.3,.6,3),material);pediment.rotation.y=Math.PI/2;pediment.position.set(b.width/2,1.7,b.depth+.2);facade.add(pediment);

        }
      }
      addBuildingDetails(THREE,facade,b);
      const shellBuilding=entity.properties.cityBuilding,facadeWindowDetails=windowDetails.map(detail=>{
        const cell=facadeLocalCell(shellBuilding,detail.unit),side=facadeLocalSide(detail.side,shellBuilding.rotation);
        return {...detail,unit:{...detail.unit,...cell},side,openingBit:facadeSideBit(side)};
      });
      const entranceUnit=entranceDoor&&shellBuilding.units.find(unit=>unit.id===entranceDoor.unitId),entrySide=entranceDoor&&({1:'back',2:'front',4:'left',8:'right'})[entranceDoor.bit],localEntrySide=entrySide&&facadeLocalSide(entrySide,shellBuilding.rotation),localEntryCell=entranceUnit&&facadeLocalCell(shellBuilding,entranceUnit),entryDoorDetails=entranceUnit&&localEntryCell?{unit:{...entranceUnit,...localEntryCell},side:localEntrySide,bit:facadeSideBit(localEntrySide)}:null;
      addArchitectureVariations(THREE,facade,renderBuilding,leisureSpaces,facadeWindowDetails,entryDoorDetails);
      if(architecturalPlan?.kind&&['courthouse','townhall','council_chamber','bank','market_hall','workshop','warehouse','industrial_shed','vertical_farm'].includes(architecturalPlan.kind))addProgramStructuralDetails(THREE,facade,renderBuilding,style,architecturalPlan);
      group.userData.portugueseWindowShutters=facade.userData.portugueseWindowShutters||[];
      const visualLift=architecturalPlan?.elevation??b.architectureElevation??0;
      group.userData.visualLift=visualLift;
      if(visualLift>0){
        // Raise the complete shell, floors, roof and door frames together so
        // the empty undercroft is a real volume rather than a painted skirt.
        for(const object of [cells,roomFloors,facade,roofGroup,doorFrames,exteriorDoorFrames,group.userData.interiorColumns])if(object)object.position.y+=visualLift;
        const undercroft=new THREE.Group();
        const timber=new THREE.MeshLambertMaterial({color:style.accent??style.trim??0x76533b});
        const postGeometry=new THREE.BoxGeometry(.16,visualLift,.16);
        for(const [x,z] of [[.28,.28],[b.width-.28,.28],[.28,b.depth-.28],[b.width-.28,b.depth-.28]]){
          const post=new THREE.Mesh(postGeometry,timber);post.position.set(x,-visualLift/2,z);post.castShadow=post.receiveShadow=true;undercroft.add(post);
        }
        const beamMaterial=new THREE.MeshLambertMaterial({color:style.trim??0xe5d7b7});
        for(const [w,d,x,z] of [[b.width+.2,.16,b.width/2,.15],[b.width+.2,.16,b.width/2,b.depth-.15],[.16,b.depth+.2,.15,b.depth/2],[.16,b.depth+.2,b.width-.15,b.depth/2]]){
          const beam=new THREE.Mesh(new THREE.BoxGeometry(w,.14,d),beamMaterial);beam.position.set(x,-.04,z);beam.castShadow=beam.receiveShadow=true;undercroft.add(beam);
        }
        const entry=architecturalPlan.entrySide||'front',steps=5,rise=visualLift/steps,run=.38;
        const addStep=(width,height,x,y,z)=>{const step=new THREE.Mesh(new THREE.BoxGeometry(width,height,run),beamMaterial);step.position.set(x,y,z);step.castShadow=step.receiveShadow=true;undercroft.add(step);};
        for(let i=0;i<steps;i++){
          const h=rise*(i+1),offset=(steps-i-.5)*run,centerY=-visualLift+h/2;
          if(entry==='front')addStep(Math.min(1.35,b.width*.48),h,b.width/2,centerY,b.depth+offset);
          else if(entry==='back')addStep(Math.min(1.35,b.width*.48),h,b.width/2,centerY,-offset);
          else if(entry==='left'){const step=new THREE.Mesh(new THREE.BoxGeometry(run,h,Math.min(1.35,b.depth*.48)),beamMaterial);step.position.set(-offset,centerY,b.depth/2);step.castShadow=step.receiveShadow=true;undercroft.add(step);}
          else {const step=new THREE.Mesh(new THREE.BoxGeometry(run,h,Math.min(1.35,b.depth*.48)),beamMaterial);step.position.set(b.width+offset,centerY,b.depth/2);step.castShadow=step.receiveShadow=true;undercroft.add(step);}
        }
        facade.add(undercroft);group.userData.stiltStructure=undercroft;
      }
      const entranceX=Math.floor(b.width/2)+.5;
      const awning = new THREE.Mesh(new THREE.BoxGeometry(1.1, .12, .7), new THREE.MeshLambertMaterial({ color: b.type === 'market' ? 0xdca14b : 0xc9d9a1 }));
      const awningColors = { super_popular_housing:0x987f68,popular_luxury_housing:0xb69868,popular_refectory: 0xd88a45, market: 0xdca14b, bakery: 0xc78b52, greengrocer: 0x75a956, clinic: 0xf0eee4, townhall: 0x7693ae, builder: 0xb87c3f, quarry: 0x777f83, luxury_housing: 0xc7a956, popular_housing: 0xa8734d };
      awning.material.color.setHex(awningColors[b.type] ?? 0xc9d9a1);
      if(!mine&&!style.motif&&b.type!=='courthouse'){awning.position.set(entranceX, 1.55, b.depth + .25); awning.castShadow = true; facade.add(awning);}
      }
      mergeStaticMeshes(THREE,facade,{mergeShadowFlags:true,recursive:true,filter:mesh=>{
        const material=mesh.material;
        return material?.isMeshLambertMaterial&&!material.map&&!material.alphaMap&&!material.transparent&&material.opacity===1&&material.alphaTest===0&&material.side===THREE.FrontSide&&material.emissive?.getHex()===0;
      }});
      const highlight = new THREE.Mesh(new THREE.BoxGeometry(1.02, CITY_FLOOR_HEIGHT+.02, 1.02), new THREE.MeshBasicMaterial({ color: 0xf0e6a1, wireframe: true }));
      highlight.visible = false; group.add(highlight); group.userData.highlight = highlight;
      const supports = new THREE.InstancedMesh(new THREE.BoxGeometry(.2, 1, .2), new THREE.MeshLambertMaterial({ color: 0x68756a }), b.width * b.depth);
      supports.castShadow = true; supports.receiveShadow = true; group.add(supports); group.userData.supports = supports;
      const leisureProps=new THREE.Group();
      for(const space of buildingLeisureSpaces(b)){
        if(space.kind==='balcony')continue;
        const center={x:b.width/2,y:b.depth/2},offsets=space.kind==='roof_terrace'?[[0,0],[.35,0],[-.35,0],[0,.35]]:[[0,0]];
        offsets.forEach(([dx,dy])=>{const worldX=space.position.x+dx,worldY=space.position.y+dy,item={type:'chair',x:worldX-b.entity.x,y:worldY-b.entity.y,z:space.floor,visualScale:.62,facing:{x:center.x,y:center.y}},model=furnitureModel(THREE,item),floorY=space.kind==='roof_terrace'?b.floors*CITY_FLOOR_HEIGHT:space.floor*CITY_FLOOR_HEIGHT;model.position.set(item.x,floorY,item.y);leisureProps.add(model);});
      }
      if(leisureProps.children.length){leisureProps.position.y+=group.userData.visualLift||0;mergeStaticMeshes(THREE,leisureProps,{recursive:true});group.add(leisureProps);}
      const stairs = new THREE.InstancedMesh(new THREE.BoxGeometry(.8, 1, .22), buildingStairMaterial(renderer,THREE), 4);
      stairs.receiveShadow = true; group.add(stairs); group.userData.stairs = stairs;
      group.userData.cells = group.userData.cellMeshes?.[0] || null;
      renderer.decorateCityMaterials?.(group);
      renderer.scene.add(group);
      renderer.cityMeshes.set(entity.id, group);
    }
    group.visible=true;group.userData.cityBuilding=b;
    if(['townhall','council_chamber'].includes(b.type))syncTownhallFlag(renderer,group,THREE,b,flagNightFactor(world));
    if (group.userData.terrainRevision !== (world.revision || 0)) {
      const base = b.terrain.base, matrix = new THREE.Matrix4();
      const gradedLot = buildingLotHeight(world, entity.x, entity.y) !== null;
      if (gradedLot) {
        group.userData.supports.count = 0;
        group.userData.stairs.count = 0;
      } else {
        let index = 0, anySupport = false;
        for (let y = 0; y < b.depth; y++) for (let x = 0; x < b.width; x++) {
          const ground = surfaceElevation(world, entity.x + x + .5, entity.y + y + .5);
          const height = Math.max(.02, base - ground);
          if (height > .025) anySupport = true;
          matrix.makeScale(1, height, 1); matrix.setPosition(x + .5, -height / 2, y + .5);
          group.userData.supports.setMatrixAt(index++, matrix);
        }
        group.userData.supports.count = anySupport ? index : 0;
        group.userData.supports.instanceMatrix.needsUpdate = true;
        const entrance = surfaceElevation(world, b.door.x, b.door.y);
        if (base > entrance + .04) {
          const stairRise = (base - entrance) / 4;
          const entry = buildingEntranceDoor(b), entryUnit = entry && b.units.find(unit => unit.id === entry.unitId);
          const bit = entry?.bit ?? 2, nx = bit === 8 ? 1 : bit === 4 ? -1 : 0, nz = bit === 2 ? 1 : bit === 1 ? -1 : 0;
          const wallX = entryUnit ? entryUnit.x + .5 + nx * .5 : b.door.x - entity.x - nx * .5;
          const wallZ = entryUnit ? entryUnit.y + .5 + nz * .5 : b.door.y - entity.y - nz * .5;
          const sideTurn = (bit === 4 || bit === 8) ? 1 : 0;
          for (let i = 0; i < 4; i++) {
            const distance = .11 + i * .22;
            const top = base - stairRise * i;
            matrix.makeRotationY(sideTurn * Math.PI / 2); matrix.scale(new THREE.Vector3(1.12, stairRise, .24 / .22)); matrix.setPosition(wallX + nx * distance, top - stairRise / 2 - base, wallZ + nz * distance);
            group.userData.stairs.setMatrixAt(i, matrix);
          }
          group.userData.stairs.count = 4;
          group.userData.stairs.instanceMatrix.needsUpdate = true;
        } else group.userData.stairs.count = 0;
      }
      group.userData.terrainRevision = world.revision || 0;
    }
    if(group.position.x!==entity.x||group.position.y!==b.terrain.base||group.position.z!==entity.y){group.position.set(entity.x,b.terrain.base,entity.y);renderer.cityMeshVisualRevision=(renderer.cityMeshVisualRevision||0)+1;}
    group.userData.doorFrames.visible=false;group.userData.exteriorDoorFrames.visible=true;
    group.userData.supports.visible=false;group.userData.stairs.visible=false;
    const windowShutters=group.userData.portugueseWindowShutters||[],sleepingFloors=sleepingFloorsByBuilding.get(b.id)||EMPTY_FLOORS,shutterState=sleepingFloors.size?[...sleepingFloors].sort((a,b)=>a-b).join(','):'';
    if(group.userData.shutterState!==shutterState){
      group.userData.shutterState=shutterState;const dirty=new Set();
      for(const shutter of windowShutters){
        shutter.targetAngle=sleepingFloors.has(shutter.floor)?shutter.closedAngle:shutter.openAngle;
        if(Math.abs(shutter.targetAngle-shutter.angle)<=.001)continue;
        shutter.angle=shutter.targetAngle;shutter.writeMatrices();
        for(const mesh of Object.values(shutter.dirtyMeshes))dirty.add(mesh);
      }
      for(const mesh of dirty)mesh.instanceMatrix.needsUpdate=true;
    }
    for(const cells of group.userData.cellMeshes || (group.userData.cells ? [group.userData.cells] : [])){const material=cells.material;material.emissive.setHex(renderer.selectedEntityId===entity.id?0x26351a:0x000000);}
    const unit = renderer.selectedEntityId === entity.id ? b.units.find(u => u.id === renderer.selectedCityUnitId) : null;
    group.userData.highlight.visible = renderer.selectedEntityId === entity.id && !!unit;
    if (unit) group.userData.highlight.position.set(unit.x + .5, unit.z*CITY_FLOOR_HEIGHT + CITY_FLOOR_HEIGHT/2 + (group.userData.visualLift||0), unit.y + .5);
  }
  for (const [id, group] of renderer.cityMeshes) if (!active.has(id)) {
    renderer.parkPalmWindDecorations.delete(id);
    renderer.scene.remove(group);
    group.traverse(object => { object.geometry?.dispose(); object.material?.dispose();object.userData.partyFlagTexture?.dispose();object.userData.mineSignTexture?.dispose();object.userData.marketSignTexture?.dispose(); });
    renderer.cityMeshes.delete(id);
  }
  syncCampaignDecorations(renderer,THREE,entities,world);
  syncUrbanArt(renderer,THREE,renderer.cityDevelopment?.city,world);
  syncCityNoticePosters(renderer,THREE,renderer.cityDevelopment?.city,world);
  const foliageTick=renderer.foliageAnimationTick||0;
  for(const [id,crowns] of renderer.parkPalmWindDecorations){
    if(!renderer.cityMeshes.get(id)?.visible)continue;
    for(const crown of crowns){const phase=crown.userData.windPhase||0,interval=15+Math.floor(phase*10),epoch=Math.floor((foliageTick+phase*100)/interval),breeze=Math.sin(epoch*.68+phase*Math.PI*2),cross=Math.cos(epoch*.52+phase*4.1);crown.rotation.z=breeze*.12;crown.rotation.x=.24+cross*.07;}
  }
  const structureRevision=renderer.cityDevelopment?.city?.structureRevision||0,batchContext=renderer._buildingBatchContext??={};
  if(batchContext.structureRevision!==structureRevision||batchContext.visualRevision!==(renderer.cityMeshVisualRevision||0)||batchContext.terrainRevision!==(world.revision||0)||batchContext.activeCount!==active.size||
    batchContext.minTx!==renderer.renderedMinTx||batchContext.maxTx!==renderer.renderedMaxTx||batchContext.minTy!==renderer.renderedMinTy||batchContext.maxTy!==renderer.renderedMaxTy||batchContext.perspectiveView!==perspectiveView){
    syncBuildingDetailBatch(renderer,THREE,'supports',active);
    syncBuildingDetailBatch(renderer,THREE,'stairs',active);
    batchContext.structureRevision=structureRevision;batchContext.visualRevision=renderer.cityMeshVisualRevision||0;batchContext.terrainRevision=world.revision||0;batchContext.activeCount=active.size;
    batchContext.minTx=renderer.renderedMinTx;batchContext.maxTx=renderer.renderedMaxTx;batchContext.minTy=renderer.renderedMinTy;batchContext.maxTy=renderer.renderedMaxTy;batchContext.perspectiveView=perspectiveView;
  }
}

// Open-air premises follow every patch of the natural surface; no slab, walls or roof.
function syncOpenAir(renderer, THREE, entity, b, world) {
  let group = renderer.cityMeshes.get(entity.id);
  const quarry=b.type==='quarry'||OPEN_PIT_MINES.has(b.type)?quarryDeposits(world,entity.x,entity.y,b.width,b.depth):[];
  const signature=`${b.type==='park'?'park-fence-ground-v1':'retail-v9-carnival-signs'}:${b.type}:${b.width}:${b.depth}:${b.crop}:${b.layoutRevision||0}:${b.units.length}:${b.rotation||0}:${b.paintRevision||0}:${b.type==='quarry'||OPEN_PIT_MINES.has(b.type)?`${world.revision}:${quarry.map(p=>`${p.x},${p.y}`).join(';')}`:''}`;
  if (group && group.userData.signature !== signature) { renderer.scene.remove(group); group.traverse(o => { o.geometry?.dispose(); o.material?.dispose();o.userData.partyFlagTexture?.dispose();o.userData.mineSignTexture?.dispose();o.userData.marketSignTexture?.dispose(); }); renderer.cityMeshes.delete(entity.id); group = null; }
  if (!group) {
    group = new THREE.Group(); group.userData.signature = signature;
    addBuildingDetails(THREE,group,b,{outdoor:true,ground:surfaceElevation(world,entity.x+b.width/2,entity.y+b.depth/2)});
    const patches = new THREE.InstancedMesh(new THREE.BoxGeometry(.94, .045, .94), new THREE.MeshLambertMaterial({ color: b.type === 'quarry' ? 0x94988d : b.type==='farm'?0x795c3d:['market','greengrocer'].includes(b.type)?0xb5a68d:0x6e7940 }), b.units.length);
    const pasture=false;
    patches.receiveShadow = true;if(['bike_rack','park'].includes(b.type)||pasture)patches.visible=false;group.add(patches); group.userData.patches = patches;
    if(b.type==='farm'){patches.visible=false;const cropPlants=createFarmPlants(THREE,b);group.add(cropPlants.group);group.userData.cropPlants=cropPlants;}
    if(b.type==='quarry'||OPEN_PIT_MINES.has(b.type)){
      patches.visible=false;
      const rubbleOffsets=[[-.17,-.12],[.16,.13]],geometry=new THREE.DodecahedronGeometry(.2,0),material=new THREE.MeshLambertMaterial({color:0x888b88,flatShading:true}),rubble=new THREE.InstancedMesh(geometry,material,Math.max(1,quarry.length*rubbleOffsets.length)),matrix=new THREE.Matrix4(),position=new THREE.Vector3(),quaternion=new THREE.Quaternion(),scale=new THREE.Vector3(),colors=b.type==='bauxite_mine'?[0x9b6547,0xb47a50,0x77513d]:b.type==='iron_mine'?[0x666c6c,0x969b98,0x555b5b]:[0x777a78,0x969792,0x656a68];let count=0;
      for(let deposit=0;deposit<quarry.length;deposit++)for(let chip=0;chip<rubbleOffsets.length;chip++){
        const rock=quarry[deposit],offset=rubbleOffsets[chip],size=.8+((rock.x*17+rock.y*31+chip*13)%5)*.12,x=rock.x+.5+offset[0],z=rock.y+.5+offset[1],ground=surfaceElevation(world,x,z);
        position.set(x-entity.x,ground+.2*size*.62,z-entity.y);quaternion.setFromAxisAngle(new THREE.Vector3(0,1,0),(rock.x*11+rock.y*7+chip)%6);scale.set(size*1.18,size*.58,size);matrix.compose(position,quaternion,scale);rubble.setMatrixAt(count,matrix);rubble.setColorAt(count,new THREE.Color(colors[(rock.x+rock.y+chip)%colors.length]));count++;
      }
      rubble.count=count;rubble.instanceMatrix.needsUpdate=true;if(rubble.instanceColor)rubble.instanceColor.needsUpdate=true;rubble.castShadow=true;rubble.receiveShadow=true;group.add(rubble);group.userData.quarryRubble=rubble;
      const quarryStyle=HOUSE_STYLES[architectureFor(b.type,b.id,world.seed??0)]||HOUSE_STYLES.modern,wood=new THREE.MeshLambertMaterial({color:0x604b36}),paint=new THREE.MeshLambertMaterial({color:quarryStyle.accent??0x9a714b}),iron=new THREE.MeshLambertMaterial({color:0x343a38}),x=Math.max(.7,b.width-1.15),z=.72,ground=surfaceElevation(world,entity.x+x,entity.y+z),hoist=new THREE.Group();
      for(const side of [-.42,.42]){const post=new THREE.Mesh(new THREE.BoxGeometry(.12,1.75,.12),wood);post.position.set(x+side,ground+.87,z);post.castShadow=true;hoist.add(post);const brace=new THREE.Mesh(new THREE.BoxGeometry(.08,1.08,.08),wood);brace.position.set(x+side*.56,ground+.47,z);brace.rotation.z=side>0?-.58:.58;hoist.add(brace);}
      const beam=new THREE.Mesh(new THREE.BoxGeometry(1.08,.15,.16),wood);beam.position.set(x,ground+1.75,z);hoist.add(beam);
      const cap=new THREE.Mesh(new THREE.BoxGeometry(1.22,.11,.22),paint);cap.position.set(x,ground+1.87,z);hoist.add(cap);
      const axle=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.88,8),iron);axle.rotation.z=Math.PI/2;axle.position.set(x,ground+1.37,z);hoist.add(axle);
      const wheel=new THREE.Mesh(new THREE.TorusGeometry(.2,.045,5,10),paint);wheel.position.set(x+.54,ground+1.37,z);wheel.rotation.y=Math.PI/2;hoist.add(wheel);
      const rope=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.86,5),iron);rope.position.set(x,ground+.9,z);hoist.add(rope);
      for(const object of hoist.children){object.castShadow=true;object.receiveShadow=true;}mergeStaticMeshes(THREE,hoist,{mergeShadowFlags:true});group.add(hoist);
    }
    if(['farm','park'].includes(b.type)||pasture)addFarmFence(THREE,group,b,world,HOUSE_STYLES[architectureFor(b.type,b.id,world.seed??0)]||HOUSE_STYLES.modern);
    if(pasture){
      const woodMat=new THREE.MeshLambertMaterial({color:0x6d4c32}),darkWoodMat=new THREE.MeshLambertMaterial({color:0x4f3522}),hayMat=new THREE.MeshLambertMaterial({color:0xd9b85b}),hayShadeMat=new THREE.MeshLambertMaterial({color:0xc29e42}),stoneMat=new THREE.MeshLambertMaterial({color:0x7c807a}),ironMat=new THREE.MeshLambertMaterial({color:0x343a38}),seaWaterMat=renderer.materials?.[TILE_WATER]||new THREE.MeshLambertMaterial({color:0x2f88b5});
      const fx=Math.min(b.width*.28,1.8),fz=Math.min(b.depth*.28,1.8),fh=surfaceElevation(world,entity.x+fx,entity.y+fz);
      // Comedouro (open wooden feed rack with X-trestles & layered hay)
      const feeder=new THREE.Group();
      for(const dx of [-.56,.56]){
        for(const tilt of [-.36,.36]){
          const leg=new THREE.Mesh(new THREE.BoxGeometry(.075,.56,.075),darkWoodMat);
          leg.position.set(dx,.25,0);leg.rotation.x=tilt;feeder.add(leg);
        }
        const endCap=new THREE.Mesh(new THREE.BoxGeometry(.06,.24,.46),woodMat);endCap.position.set(dx,.42,0);feeder.add(endCap);
      }
      const crossBrace=new THREE.Mesh(new THREE.BoxGeometry(1.18,.06,.06),darkWoodMat);crossBrace.position.set(0,.16,0);feeder.add(crossBrace);
      const rackFloor=new THREE.Mesh(new THREE.BoxGeometry(1.24,.05,.24),darkWoodMat);rackFloor.position.set(0,.30,0);feeder.add(rackFloor);
      for(const side of [-1,1]){
        const wall=new THREE.Mesh(new THREE.BoxGeometry(1.26,.24,.055),woodMat);
        wall.position.set(0,.41,side*.18);wall.rotation.x=side*.34;feeder.add(wall);
        const rail=new THREE.Mesh(new THREE.BoxGeometry(1.28,.045,.045),darkWoodMat);
        rail.position.set(0,.52,side*.24);feeder.add(rail);
      }
      const hayBase=new THREE.Mesh(new THREE.BoxGeometry(1.10,.12,.30),hayShadeMat);hayBase.position.set(0,.38,0);feeder.add(hayBase);
      for(const [hx,hy,hz,rx,ry,rz,sx,sy,sz] of [[-.32,.46,.02,.08,.18,-.06,.38,.12,.28],[0,.48,-.01,-.05,-.12,.04,.44,.14,.30],[.33,.45,.01,.06,.22,.05,.36,.12,.27]]){
        const tuft=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),hayMat);
        tuft.position.set(hx,hy,hz);tuft.rotation.set(rx,ry,rz);feeder.add(tuft);
      }
      feeder.position.set(fx,fh,fz);feeder.traverse(o=>{o.castShadow=true;o.receiveShadow=true;});mergeStaticMeshes(THREE,feeder,{mergeShadowFlags:true});group.add(feeder);
      // Bebedouro / cocho (hollow trough with real water surface)
      const wx=Math.max(fx+2.0,b.width-1.8),wz=Math.min(b.depth*.28,1.8),wh=surfaceElevation(world,entity.x+wx,entity.y+wz);
      const drinker=new THREE.Group();
      for(const dx of [-.48,.48]){
        const support=new THREE.Mesh(new THREE.BoxGeometry(.14,.18,.52),stoneMat);support.position.set(dx,.09,0);drinker.add(support);
        const strap=new THREE.Mesh(new THREE.BoxGeometry(.04,.30,.60),ironMat);strap.position.set(dx,.31,0);drinker.add(strap);
      }
      const bottom=new THREE.Mesh(new THREE.BoxGeometry(1.30,.06,.56),darkWoodMat);bottom.position.set(0,.19,0);drinker.add(bottom);
      for(const sz of [-.25,.25]){const sideWall=new THREE.Mesh(new THREE.BoxGeometry(1.30,.28,.06),woodMat);sideWall.position.set(0,.33,sz);drinker.add(sideWall);}
      for(const sx of [-.62,.62]){const endWall=new THREE.Mesh(new THREE.BoxGeometry(.06,.28,.56),woodMat);endWall.position.set(sx,.33,0);drinker.add(endWall);}
      const waterGeo=new THREE.PlaneGeometry(1.16,.44,6,3);
      waterGeo.rotateX(-Math.PI/2);
      const uvAttr=waterGeo.attributes.uv;
      if(uvAttr)for(let i=0;i<uvAttr.count;i++)uvAttr.setXY(i,uvAttr.getX(i)*.28,uvAttr.getY(i)*.14);
      const vCount=waterGeo.attributes.position.count,wColors=new Float32Array(vCount*3);
      for(let i=0;i<vCount;i++){wColors[i*3]=.72;wColors[i*3+1]=.94;wColors[i*3+2]=.88;}
      waterGeo.setAttribute('color',new THREE.BufferAttribute(wColors,3));
      const water=new THREE.Mesh(waterGeo,seaWaterMat);
      water.position.set(0,.37,0);
      drinker.add(water);
      drinker.position.set(wx,wh,wz);drinker.traverse(o=>{o.castShadow=o!==water;o.receiveShadow=true;});mergeStaticMeshes(THREE,drinker,{mergeShadowFlags:true,filter:m=>m!==water});group.add(drinker);
    }
    if(['market','greengrocer'].includes(b.type)){const fixtures=marketFixtures(THREE,b);group.add(fixtures);group.userData.retailFixtures=fixtures;}
    if(b.type==='bike_rack'){
      const metal=new THREE.MeshLambertMaterial({color:0x89999e}),racks=new THREE.Group();
      for(let z=.5;z<b.depth;z++)for(let x=.5;x<b.width;x++){
        const h=surfaceElevation(world,entity.x+x,entity.y+z);
        for(const dx of [-.18,.18]){const rail=new THREE.Mesh(new THREE.BoxGeometry(.04,.65,.04),metal);rail.position.set(x+dx,h+.325,z);racks.add(rail);}
        const top=new THREE.Mesh(new THREE.BoxGeometry(.4,.04,.04),metal);top.position.set(x,h+.65,z);racks.add(top);
      }
      mergeStaticMeshes(THREE,racks);group.add(racks);
    }
    if(b.type==='park'){
      const parkDecor=new THREE.Group();
      const palmCrowns=[];
      const parkStyle=HOUSE_STYLES[architectureFor(b.type,b.id,world.seed??0)]||HOUSE_STYLES.modern,parkVariant=(Math.imul((Number(b.id)||0)+11,2654435761)>>>0)%3;
      const treeMat=renderer.materials?.botanicalTree||new THREE.MeshStandardMaterial({map:acquireBotanicalTreeTextures(THREE).map,alphaTest:.5,vertexColors:true,side:THREE.DoubleSide,roughness:.92});
      const shrubLeafMat=renderer.materials?.roseLeaves||new THREE.MeshStandardMaterial({map:floweringShrubSurfaceTextures(THREE).map,color:0x55923a,side:THREE.DoubleSide,roughness:.88});
      const shrubFlowerMat=renderer.materials?.roseFlowers||new THREE.MeshStandardMaterial({map:floweringShrubSurfaceTextures(THREE,true).map,color:0xffffff,side:THREE.DoubleSide,roughness:.90});
      const treeSpeciesSets=[['areca_palm','yellow_ipe','jeriva_palm','quaresmeira'],['flamboyant','areca_palm','manaca_serra','guava'],['royal_palm','cherry_blossom','pau_brasil','mango']];
      const speciesList=treeSpeciesSets[parkVariant];
      const gardenSpots=[[.72,.78],[b.width-.72,.78],[.72,b.depth-.78],[b.width-.72,b.depth-.78]];
      const shrubLeafGeo=floweringShrubLeavesGeometry(THREE),shrubFlowerGeo=floweringShrubFlowersGeometry(THREE);
      for(let bed=0;bed<gardenSpots.length;bed++){
        const [x,z]=gardenSpots[bed],ground=surfaceElevation(world,entity.x+x,entity.y+z);
        const treeGeo=createBotanicalTreeGeometry(THREE,speciesList[bed%speciesList.length]);
        const tree=new THREE.Mesh(treeGeo,treeMat);
        const scale=.68+((Math.imul((Number(b.id)||0)+bed*17,2654435761)>>>0)%15)/100;
        tree.position.set(x,ground,z);tree.scale.setScalar(scale);tree.rotation.y=(bed*1.57+parkVariant*.6);tree.castShadow=true;tree.receiveShadow=true;tree.userData.skipStaticMerge=true;
        parkDecor.add(tree);
        const shrubAngle=bed*1.5+0.9,sx=x+Math.cos(shrubAngle)*.45,sz=z+Math.sin(shrubAngle)*.45,sg=surfaceElevation(world,entity.x+sx,entity.y+sz);
        const shrubL=new THREE.Mesh(shrubLeafGeo,shrubLeafMat);shrubL.position.set(sx,sg,sz);shrubL.scale.setScalar(.72);shrubL.rotation.y=shrubAngle;shrubL.castShadow=true;shrubL.userData.skipStaticMerge=true;parkDecor.add(shrubL);
        const shrubF=new THREE.Mesh(shrubFlowerGeo,shrubFlowerMat);shrubF.position.set(sx,sg,sz);shrubF.scale.setScalar(.72);shrubF.rotation.y=shrubAngle;shrubF.userData.skipStaticMerge=true;parkDecor.add(shrubF);
      }
      // A colonial garden pavilion varies between island thatch and tiled shade.
      const shadeX=b.width/2,shadeZ=Math.min(b.depth-1.2,1.45),postMaterial=shackMaterial(renderer,THREE,'plywood',0x8b6847,0),thatch=new THREE.MeshLambertMaterial({color:0xb99255});
      for(const x of [shadeX-.58,shadeX+.58])for(const z of [shadeZ-.42,shadeZ+.42]){const post=new THREE.Mesh(new THREE.CylinderGeometry(.055,.075,1.75,5),postMaterial);post.position.set(x,surfaceElevation(world,entity.x+x,entity.y+z)+.875,z);post.castShadow=true;parkDecor.add(post);}
      for(const z of [shadeZ-.42,shadeZ+.42]){const beam=new THREE.Mesh(new THREE.BoxGeometry(1.3,.1,.1),postMaterial);beam.position.set(shadeX,surfaceElevation(world,entity.x+shadeX,entity.y+z)+1.72,z);parkDecor.add(beam);}
      for(let slat=0;slat<6;slat++){const roof=new THREE.Mesh(new THREE.BoxGeometry(.1,.07,1.02),parkVariant===0?thatch:new THREE.MeshLambertMaterial({color:parkStyle.roof}));roof.position.set(shadeX-.52+slat*.208,surfaceElevation(world,entity.x+shadeX,entity.y+shadeZ)+1.82,shadeZ);roof.castShadow=true;parkDecor.add(roof);}
      if(parkVariant!==0){const fascia=new THREE.Mesh(new THREE.BoxGeometry(1.42,.12,.08),new THREE.MeshLambertMaterial({color:parkStyle.trim}));fascia.position.set(shadeX,surfaceElevation(world,entity.x+shadeX,entity.y+shadeZ+.45)+1.76,shadeZ+.45);parkDecor.add(fascia);}
      // Real street benches (same colonial furnitureModel used outside parks)
      for(let seat=0;seat<2;seat++){
        const x=seat===0?.92:b.width-.92,z=seat===0?b.depth*.55:b.depth*.56,ground=surfaceElevation(world,entity.x+x,entity.y+z);
        const bench=furnitureModel(THREE,{type:'bench',colonialStyle:(parkVariant+seat)%4,variant:((Number(b.id)||0)+seat)%8});
        bench.position.set(x,ground+.02,z);
        bench.rotation.y=seat===0?Math.PI/2:-Math.PI/2;
        parkDecor.add(bench);
      }
      mergeStaticMeshes(THREE,parkDecor,{recursive:true,mergeShadowFlags:true,filter:m=>!m.userData?.skipStaticMerge&&!m.material?.map});group.add(parkDecor);renderer.parkPalmWindDecorations.set(entity.id,palmCrowns);
    }
    group.userData.sheds = [];
    if (['quarry', 'farm'].includes(b.type)) {
      const addShed = (unit, kind) => {
        if (!unit) return;
        const style=HOUSE_STYLES[architectureFor(b.type,b.id,world.seed??0)]||HOUSE_STYLES.modern,seed=(Math.imul((Number(b.id)||0)+unit.id*13,2654435761)>>>0);
        const shed = new THREE.Group();shed.rotation.y=(b.rotation||0)*Math.PI/2;
        const wallColor=b.wallColors?.[unit.id]||b.wallColor||(kind==='bathroom'?0xd8d5c8:style.wall),trimColor=style.trim??0xe3d5b8;
        const walls = new THREE.Mesh(new THREE.BoxGeometry(.86, CITY_FLOOR_HEIGHT-.12, .86), buildingMaterial(renderer,THREE,kind==='bathroom'?'wall':'wood',wallColor));
        walls.position.set(0, CITY_FLOOR_HEIGHT/2, 0); shed.add(walls);
        const door = new THREE.Mesh(new THREE.BoxGeometry(.42, 1.4, .04), new THREE.MeshLambertMaterial({ color: kind === 'bathroom' ? style.accent??0x346c8b : style.accent??0x533624 }));
        door.position.set(0, .72, .45); shed.add(door);
        for(const [x,y,w,h]of [[-.25,.72,.06,1.44],[.25,.72,.06,1.44],[0,1.47,.56,.07]]){const frame=new THREE.Mesh(new THREE.BoxGeometry(w,h,.07),new THREE.MeshLambertMaterial({color:trimColor}));frame.position.set(x,y,.475);frame.castShadow=true;shed.add(frame);}
        const sign = new THREE.Mesh(new THREE.BoxGeometry(.22, .13, .05), new THREE.MeshLambertMaterial({ color: kind === 'bathroom' ? 0xffffff : style.accent??0xe4c775 }));
        sign.position.set(0, 1.52, .46); shed.add(sign);
        const roofKind=style.roofKind||'hip',roof=buildingRoofMaterial(renderer,THREE,style,seed%32),roofHost=new THREE.Group();shed.add(roofHost);
        addBuildingRoof(THREE,roofHost,{width:.86,depth:.86,roofAxis:style.roofAxis},roof,roofKind,CITY_FLOOR_HEIGHT-.04,{roofAxis:style.roofAxis,roofPitch:style.roofPitch,roofOverhang:style.roofOverhang,wallMaterial:buildingMaterial(renderer,THREE,'wall',wallColor,seed%32)});
        mergeStaticMeshes(THREE,shed,{mergeShadowFlags:true});
        group.add(shed);
        group.userData.sheds.push({ unit, mesh: shed });
      };
      addShed(b.units.find(u => u.roomType === 'bathroom'), 'bathroom');
      addShed(b.units.find(u => u.roomType === 'dining'), 'dining');
    }
    const highlight = new THREE.Mesh(new THREE.BoxGeometry(1.02, .10, 1.02), new THREE.MeshBasicMaterial({ color: 0xf8b800, wireframe: true }));
    highlight.visible = false; group.add(highlight); group.userData.highlight = highlight;
    renderer.decorateCityMaterials?.(group);
    renderer.cityMeshes.set(entity.id, group); renderer.scene.add(group);
  }
  group.visible=true;
  if (group.userData.terrainRevision !== (world.revision || 0)) {
    b.terrain = buildingGround(world, entity.x, entity.y, b.width, b.depth,b.door);
    const matrix = new THREE.Matrix4();
    b.units.forEach((u, i) => {
      const ground = surfaceElevation(world, entity.x + u.x + .5, entity.y + u.y + .5);
      matrix.makeTranslation(u.x + .5, ground + .035, u.y + .5); group.userData.patches.setMatrixAt(i, matrix);
    });
    for (const { unit, mesh } of group.userData.sheds || []) mesh.position.set(unit.x + .5, surfaceElevation(world, entity.x + unit.x + .5, entity.y + unit.y + .5) + .06, unit.y + .5);
    group.userData.patches.instanceMatrix.needsUpdate = true;
    if(group.userData.retailFixtures)positionMarketFixtures(THREE,group.userData.retailFixtures,b,u=>surfaceElevation(world,entity.x+u.x+.5,entity.y+u.y+.5)+.06);
    group.userData.terrainRevision = world.revision || 0;
  }
  group.position.set(entity.x, 0, entity.y);
  syncTreeDirt(THREE,group,b,{height:1.4});
  if(b.type==='farm'&&group.userData.cropPlants){const minute=world.clock?Math.max(0,world.clock.day-1)*1440+world.clock.hour*60+world.clock.minute:0;if(group.userData.farmVisualMinute!==minute){syncFarmPlants(renderer,THREE,b,world,group.userData.cropPlants,minute);group.userData.farmVisualMinute=minute;}}
  const unit = renderer.selectedEntityId === entity.id ? b.units.find(u => u.id === renderer.selectedCityUnitId) : null;
  group.userData.highlight.visible = renderer.selectedEntityId === entity.id && !!unit;
  if (unit) group.userData.highlight.position.set(unit.x + .5, surfaceElevation(world, entity.x + unit.x + .5, entity.y + unit.y + .5) + .08, unit.y + .5);
  group.userData.patches.material.emissive.setHex(renderer.selectedEntityId === entity.id ? 0x26351a : 0);
}

function syncTownhallFlag(renderer,group,THREE,b,shade=1){
  const flag=b.governingFlag,flags=b.type==='townhall'?[{flag,size:2.2,height:1.39,y:2.6},{flag:b.governingPartyFlag,size:.9,height:.57,y:1.35}].filter(row=>row.flag):[{flag,size:1.65,height:1.04,y:1.9}].filter(row=>row.flag),key=flags.length?JSON.stringify(flags.map(row=>row.flag))+':'+(b.rotation||0)+':'+b.floors:null;
  if(group.userData.governingFlagKey===key){for(const material of group.userData.governingFlagMaterials||[])material.color.setScalar(shade);for(const {cloth,phase} of group.userData.governingFlagCloths||[])animateClothFlag(cloth,flagWindTime(renderer),phase);return;}
  const old=group.userData.governingFlagMesh;
  if(old){group.remove(old);old.traverse(o=>{o.geometry?.dispose();o.material?.dispose();o.userData.partyFlagTexture?.dispose();});}
  group.userData.governingFlagKey=key;group.userData.governingFlagMesh=null;group.userData.governingFlagMaterials=[];group.userData.governingFlagCloths=[];
  if(!flags.length)return;
  const mast=new THREE.Group(),roof=b.floors*CITY_FLOOR_HEIGHT+.18;
  const poleHeight=b.type==='townhall'?3.5:2.5,pole=new THREE.Mesh(new THREE.CylinderGeometry(.035,.045,poleHeight,6),new THREE.MeshLambertMaterial({color:0xc8c6b4}));
  pole.position.set(b.width*.5,roof+poleHeight*.5,b.depth*.5);mast.add(pole);
  for(const row of flags){let texture;const canvas=partyFlagCanvas(row.flag,()=>{if(texture)texture.needsUpdate=true;});texture=new THREE.CanvasTexture(canvas);texture.magFilter=THREE.NearestFilter;texture.minFilter=THREE.NearestFilter;texture.generateMipmaps=false;texture.colorSpace=THREE.SRGBColorSpace;const material=new THREE.MeshLambertMaterial({map:texture,side:THREE.DoubleSide,emissive:0x000000});material.color.setScalar(shade);const banner=new THREE.Mesh(clothFlagGeometry(THREE,row.size,row.height),material);banner.rotation.y=Math.PI;animateClothFlag(banner,flagWindTime(renderer),0);banner.userData.partyFlagTexture=texture;banner.position.set(b.width*.5-row.size*.5,roof+row.y,b.depth*.5);mast.add(banner);group.userData.governingFlagMaterials.push(material);group.userData.governingFlagCloths.push({cloth:banner,phase:0});}
  group.add(mast);group.userData.governingFlagMesh=mast;
}

function addFarmFence(THREE,group,b,world,style){
 const variant=(Math.imul((Number(b.id)||0)+13,2654435761)>>>0)%3,postColor=style?.motif==='dutch_colonial'?0xdbc9a6:variant===1?0xbdb092:0x82583d,railColor=style?.motif==='dutch_colonial'?style.accent:variant===2?0x5e7960:0x9b7950,wood=new THREE.MeshLambertMaterial({color:railColor}),stone=new THREE.MeshLambertMaterial({color:postColor}),fence=new THREE.Group(),postGeometry=variant===1?new THREE.CylinderGeometry(.06,.09,.7,6):new THREE.BoxGeometry(.075,.7,.075),capGeometry=variant===1?new THREE.ConeGeometry(.08,.12,4):new THREE.BoxGeometry(.12,.08,.12),capMaterial=new THREE.MeshLambertMaterial({color:style?.trim??0xe3d5b8}),fenceMaterial=variant===1?stone:wood;
 const post=(x,y,z)=>{const m=new THREE.Mesh(postGeometry,variant===1?stone:wood);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;fence.add(m);const cap=new THREE.Mesh(capGeometry,capMaterial);cap.position.set(x,y+.4,z);fence.add(cap);};
 const placedPosts=new Set(),postOnce=(x,y,z)=>{const key=`${x.toFixed(3)},${z.toFixed(3)}`;if(placedPosts.has(key))return;placedPosts.add(key);post(x,y,z);};
 const base=(x1,z1,x2,z2,y)=>{if(variant!==2)return;const length=Math.hypot(x2-x1,z2-z1),m=new THREE.Mesh(new THREE.BoxGeometry(length,.2,.13),stone);m.position.set((x1+x2)/2,y,(z1+z2)/2);m.rotation.y=-Math.atan2(z2-z1,x2-x1);fence.add(m);};
 const segment=(x1,z1,x2,z2)=>{const mx=(x1+x2)/2,mz=(z1+z2)/2;if(Math.hypot(b.entity.x+mx-b.door.x,b.entity.y+mz-b.door.y)<1.35)return;const h1=surfaceElevation(world,b.entity.x+x1,b.entity.y+z1),h2=surfaceElevation(world,b.entity.x+x2,b.entity.y+z2);
  postOnce(x1,h1+.35,z1);postOnce(x2,h2+.35,z2);base(x1,z1,x2,z2,(h1+h2)/2+.12);
  for(const y of [.25,.55]){const rail=new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(x2-x1,z2-z1,h2-h1),.055,.055),fenceMaterial);rail.position.set(mx,(h1+h2)/2+y,mz);rail.rotation.y=-Math.atan2(z2-z1,x2-x1);rail.rotation.z=Math.atan2(h2-h1,Math.hypot(x2-x1,z2-z1));fence.add(rail);}
 };
 for(let x=0;x<b.width;x++){segment(x+.04,.04,Math.min(b.width-.04,x+1+.04),.04);segment(x+.04,b.depth-.04,Math.min(b.width-.04,x+1+.04),b.depth-.04);}for(let y=0;y<b.depth;y++){segment(.04,y+.04,.04,Math.min(b.depth-.04,y+1+.04));segment(b.width-.04,y+.04,b.width-.04,Math.min(b.depth-.04,y+1+.04));}for(const m of fence.children)m.castShadow=m.receiveShadow=true;mergeStaticMeshes(THREE,fence);group.add(fence);
}
function syncStreetBenches(renderer,THREE,world){
 const furniture=renderer.cityDevelopment?.city?.furniture;if(!furniture)return;const meshes=renderer.streetBenchMeshes??=new Map(),active=new Set(furniture.benches.map(b=>b.id));for(const [id,g]of meshes)if(!active.has(id)){renderer.scene.remove(g);g.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});meshes.delete(id);}
 for(const b of furniture.benches){let g=meshes.get(b.id);if(g&&g.userData.colonialVersion!==5){renderer.scene.remove(g);g.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});meshes.delete(b.id);g=null;}if(!g){let styleHash=0;for(const char of String(b.id))styleHash=Math.imul(styleHash^char.charCodeAt(0),16777619);const style=(styleHash>>>0)%8;g=furnitureModel(THREE,{type:'bench',colonialStyle:style%4,variant:style});g.userData.colonialVersion=5;mergeStaticMeshes(THREE,g);renderer.scene.add(g);meshes.set(b.id,g);}if(g.userData.terrainRevision!==(world.revision||0)||g.position.x!==b.x||g.position.z!==b.y){g.position.set(b.x,surfaceElevation(world,b.x,b.y)+.02,b.y);g.userData.terrainRevision=world.revision||0;}g.rotation.y=b.angle;g.visible=b.x>=(renderer.renderedMinTx??0)&&b.x<=(renderer.renderedMaxTx??world.width)&&b.y>=(renderer.renderedMinTy??0)&&b.y<=(renderer.renderedMaxTy??world.height);if(g.visible)syncTreeDirt(THREE,g,b,{height:.85});}
}
function syncBeachLeisureProps(renderer,THREE,world){
 const citizens=renderer.cityDevelopment?.city?.citizens||[],props=renderer.beachLeisureProps??=new Map(),active=new Map();
 for(const c of citizens){const setup=c.beachLeisure;if(!c.entity.destroyed&&c.task==='beach_leisure'&&setup&&!c.path?.length)active.set(c.id,{c,setup});}
 for(const [id,g]of props)if(!active.has(id)){renderer.scene.remove(g);g.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});props.delete(id);}
 for(const [id,{setup}]of active){let g=props.get(id);const styleKey=`${setup.kind}:${setup.variant}:${setup.umbrellaStyle}`;if(g&&g.userData.styleKey!==styleKey){renderer.scene.remove(g);g.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});props.delete(id);g=null;}
  if(!g){g=furnitureModel(THREE,{type:setup.kind,variant:setup.variant,umbrellaStyle:setup.umbrellaStyle});mergeStaticMeshes(THREE,g);g.userData.styleKey=styleKey;renderer.scene.add(g);props.set(id,g);}
  g.position.set(setup.x,surfaceElevation(world,setup.x,setup.y)+.02,setup.y);g.rotation.y=setup.angle;g.visible=setup.x>=(renderer.renderedMinTx??0)&&setup.x<=(renderer.renderedMaxTx??world.width)&&setup.y>=(renderer.renderedMinTy??0)&&setup.y<=(renderer.renderedMaxTy??world.height);
 }
}
