import {smoothCitizenNormals} from './city_citizen_shading.js';
import {citizenDrawGeometry} from './city_citizen_index.js';
import {citizenHeadAttachment,createHeadFlag} from './city_head_flag.js';
import {CityCitizenHair,headwearWorldMatrix} from './city_citizen_hair_renderer.js';
import {advanceCitizenGait} from './city_citizen_gait.js';
import {wickerBasketSurface} from './city_mobility_models.js?v=cargo-box-rear-1';
import {crateGeometry,cargoCrateMaterial,cargoCrateColor,CARGO_CRATE_DIMENSIONS} from './city_cargo_crate.js';
import {partyFlagCanvas,drawPartyFlag} from './city_party_flags.js';
import {clothingPrintEmblems} from './city_clothing_layouts.js';
import {clothingPanelUV} from './city_clothing_uv.js';
import {clothingPhotoImage,drawClothingPhotoPanel} from './city_clothing_photo_art.js';
import {campaignPortrait,campaignPortraitKey} from './city_campaign_portraits.js';
import {clothFlagGeometry,animateClothFlag} from './city_flag_animation.js?v=flag-wind-tick-13';
import {bodyFatAmount} from './city_body_metrics.js?v=citizen-access-1';
import {HEADWEAR_TYPES,TROPICAL_PRINTS,wornGarment,wornLowerGarment} from './city_clothing.js?v=party-apparel-1';
import {CITIZEN_BODY_FACE_COUNT,CITIZEN_GARMENT_FACES} from './city_garment_faces.js?v=continuous-dress-fit-1';
import {fittedSkirtSurface,fittedDressSurface} from './city_citizen_skirts.js?v=continuous-dress-fit-1';
import {TOP_PIECES,fittedTopSurface} from './city_citizen_tops.js?v=independent-garments-1';
import {TROUSER_PIECES,fittedTrouserSurface} from './city_citizen_trousers.js?v=independent-garments-1';
import {createPoseWeightMorph,createCarryWeightMorph,fitCarryPose,computeWeightMorphAttributes} from './city_citizen_weight_morph.js?v=close-carry-grip-1';
import {citizenHairFrame} from './city_hair_geometry.js';
import {dirtVisual} from './city_dirt.js';
import {addCottonWeave} from './cc0_surface_textures.js';
import {wasteBagColor,wasteBagFit,wasteBagGeometry,wasteBagMaterial} from './city_waste_cargo.js';
/** OBJ snapshots share one geometry per frame and one instanced draw per visible frame. */
export const CITIZEN_MODEL_FRAMES=Object.freeze({idle:[0],run:[0,1,2,3,4],caminhar:[0,1,2,3,4,5],use:[0,1,2],use_alt:[0,1,2],a_postos:[0,1],chute:[0,1],derrotado:[0,1],dormindo:[0],morto:[0],murro:[0,1],sentado_no_banco:[0],sentado_no_chao:[0],acenar:[0,1,2,3,4,5],comemorar:[0,1,2,3],conversar:[0,1,2,3],cavar:[0,1,2,3],colher:[0,1,2,3],aplaudir:[0,1,2,3,4,5],beber:[0,1,2,3],pescar:[0],chorar:[0,1,2,3],tocar_violao:[0,1,2,3],escalar:[0,1,2,3,4,5],pichar:[0,1,2,3],pedalar:[0,1,2,3],patinete:[0,1,2,3],skate:[0,1,2,3],empurrar_carrinho:[0,1,2,3],dancar_samba:[0,1,2,3,4,5,6,7,8,9],dancar_salsa:[0,1,2,3,4,5,6,7,8,9],dancar_rumba:[0,1,2,3,4,5,6,7,8,9],dancar_hiphop:[0,1,2,3,4,5,6,7,8,9],dancar_boba:[0,1,2,3,4,5,6,7,8,9],dancar_breakdance:[0,1,2,3,4,5,6,7,8,9],dancar_macarena:[0,1,2,3,4,5,6,7,8,9],nadar:[0,1,2,3,4,5],boiar:[0,1,2,3],carregar:[0,1,2,3,4,5],carregar_parado:[0,1,2,3],droga_cafe_andar:[0,1,2,3,4,5],droga_cafe_idle:[0,1,2,3],droga_alcool_andar:[0,1,2,3,4,5],droga_alcool_idle:[0,1,2,3],droga_folha_coca_andar:[0,1,2,3,4,5],droga_folha_coca_idle:[0,1,2,3],droga_tabaco_andar:[0,1,2,3,4,5],droga_tabaco_idle:[0,1,2,3],droga_cannabis_andar:[0,1,2,3,4,5],droga_cannabis_idle:[0,1,2,3],droga_coca_andar:[0,1,2,3,4,5],droga_coca_idle:[0,1,2,3],droga_cubensis_andar:[0,1,2,3,4,5],droga_cubensis_idle:[0,1,2,3],droga_amanita_andar:[0,1,2,3,4,5],droga_amanita_idle:[0,1,2,3],droga_peyote_andar:[0,1,2,3,4,5],droga_peyote_idle:[0,1,2,3],droga_trombeta_anjo_andar:[0,1,2,3,4,5],droga_trombeta_anjo_idle:[0,1,2,3]});
const citizenHasPath=c=>c?._renderPathActive??!!c?.path?.length;
export function citizenIsSleeping(c){
 if(c?.task!=='energy'||!c.sleep?.active||citizenHasPath(c)||c.mobilityTrip||c.ridingVehicleId||c.deliveryId)return false;
 const s=c._renderInside===false?null:c.indoorLocation;
 if(s)return s.roomType==='bedroom'&&!s.exiting&&!s.path?.length;
 return !!c.homelessSleepSpot&&!!c.entity&&Math.hypot(c.entity.x-c.homelessSleepSpot.x,c.entity.y-c.homelessSleepSpot.y)<=.3;
}
const WORK_TASKS=new Set(['work','manage','construction','clean','cleaning','research','campaign','care','caregiving','food','provisions','water','hygiene','supplies','shopping','health','vote','council-session','informal-service','informal-frontage','informal-gardening','fishing']);
const CASUAL_WALK_TASKS=new Set(['walk','leisure','social','visit','shopping','street-market-shopping']);
const BIKE_KINDS=new Set(['bicicleta','bicicleta_carga']),GLIDE_KINDS=new Set(['patinete','skate']);
const ALT_USE_TASKS=new Set(['food','workmeal','provisions','toilet','hygiene','water','health','shopping','supplies','care','caregiving','leisure','social','vote']);
const DANCE_CLIPS=Object.freeze(['dancar_samba','dancar_salsa','dancar_rumba','dancar_hiphop','dancar_boba','dancar_breakdance','dancar_macarena']);
const SUBSTANCE_PRIORITY=Object.freeze(['trombeta_anjo','amanita','cubensis','peyote','coca','alcool','cannabis','folha_coca','tabaco','cafe']);
function activeSubstanceEffect(c){
  const effects=c?.substanceState?.effects;
  if(!effects?.length)return null;
  for(const id of SUBSTANCE_PRIORITY)if(effects.some(e=>e?.id===id))return id;
  return null;
}
const TOOL_CLIPS=Object.freeze({cavar:'shovel',colher:'scythe',pescar:'rod',tocar_violao:'guitar',beber:'mug',pichar:'spray'});
const ACTION_CLIPS=new Set(['run','caminhar','pedal','pedalar','patinete','skate','empurrar_carrinho','murro','chute','derrotado','nadar','carregar','escalar','pichar']);
const PRINTED_GARMENTS=new Set(['camisa social','camisa estampada','vestido estampado']),PATTERNED_GARMENTS=new Set(['camisa estampada','vestido estampado']),DRESS_PIECES=new Set(['vestido','vestido estampado','vestido solto']),SKIRT_PIECES=new Set(['saia','saia longa','saia solta','saia longa solta']),HAND_PIECES=new Set(['luvas']);
const COMBINABLE_GARMENTS=new Set(['camisa','camiseta','regata','terno','casaco','trapos','macacão']);
const HEADWEAR_PIECES=new Set([...HEADWEAR_TYPES,'cesta']);
const LOWER_PIECES=new Set(['sapatos','botas','calça','calça social','shorts','bermuda','sunga','saia','saia longa','saia solta','saia longa solta']);
const RENDERED_ACCESSORIES=new Set([...HEADWEAR_PIECES,...LOWER_PIECES,...HAND_PIECES]);
export function citizenAnimation(c,moving=false,inWater=undefined){
  if(c.dead)return 'morto';
  if(c.unconsciousUntil)return 'derrotado';
  if(c.surrenderedUntil)return 'sentado_no_chao';
  if(c.mobilityTrip?.stage==='boarding')return moving?'run':'idle';
  if(c.ridingVehicleId){
    if(c.ridingVehicleKind==='carrinho')return moving?'empurrar_carrinho':'empurrar_carrinho_parado';
    if(BIKE_KINDS.has(c.ridingVehicleKind))return c.ridingAsPassenger?'sentado_no_banco':(moving?'pedalar':'pedalar_parado');
    if(GLIDE_KINDS.has(c.ridingVehicleKind))return moving?c.ridingVehicleKind:`${c.ridingVehicleKind}_parado`;
    return 'passenger';
  }
  if(c.climbing){
    if(c._renderIndoorPosition===null&&c.climbing.phase==='down'){}
    else if(c.climbing.phase==='painting')return 'escalar_parado';
    else if(c.climbing.phase!=='down'||(c._renderIndoorPosition?.z??c.climbing.z)>.05)return 'escalar';
  }
  const substance=activeSubstanceEffect(c);
  if(inWater!==undefined?inWater:c.swimming)return moving?'nadar':'boiar';
  if(c._renderEmergencyRelief??!!c.emergencyRelief)return 'sentado_no_banco';
  if(moving){
    if(c.deliveryId||c.forestryJob?.stage==='return'||c.carryLoad)return 'carregar';
    if(substance&&CITIZEN_MODEL_FRAMES[`droga_${substance}_andar`])return `droga_${substance}_andar`;
    if(c.task==='combat-flee'||c.task==='police-response'||c.running||(c.playerControlled&&c.playerRunning))return 'run';
    if(CASUAL_WALK_TASKS.has(c.task)||c.task==='outdoor_leisure'||c.task==='swim-leisure')return 'caminhar';
    return 'run';
  }
  if(c.fishingPose)return c.fishingPose.boat?'sentado_no_banco':'colher';
  if(c.combatReaction)return 'derrotado';
  if(c.combatAnimation?.clip)return c.combatAnimation.clip;
  if(citizenIsSleeping(c))return 'dormindo';
  const indoorExit=c._renderInside===false&&c.indoorLocation,furnitureUse=indoorExit?null:c.furnitureUse;
  const reliefFinished=c._renderEmergencyRelief===false&&c.emergencyRelief;
  const seated=!indoorExit&&(!reliefFinished||!!furnitureUse?.seated)&&c.seated;
  if(furnitureUse?.pose==='ground_sit')return 'sentado_no_chao';
  if(c.task==='sit'&&seated||furnitureUse?.type==='bench'||furnitureUse?.type==='beach_chair')return 'sentado_no_banco';
  if(seated)return 'seated';
  if(c.policePatrol)return 'a_postos';
  if(c.graffitiMission?.status==='painting')return 'pichar';
  if(c.deliveryId||c.forestryJob?.stage==='return'||c.carryLoad)return 'carregar_parado';
  if(c.conversation)return 'conversar';
  if(c.celebrating||c.task==='celebrate')return 'comemorar';
  if(c.clapping||c.task==='clap')return 'aplaudir';
  if(c.playingGuitar||c.task==='music')return 'tocar_violao';
  if(c.dancing||c.task==='dance')return c.danceStyle&&CITIZEN_MODEL_FRAMES[c.danceStyle]?c.danceStyle:DANCE_CLIPS[(c.id||0)%DANCE_CLIPS.length];
  if(c.waving||c.task==='wave')return 'acenar';
  if(c.crying)return 'chorar';
  const activelyUsingFurniture=!!furnitureUse&&!furnitureUse.seated;
  const activelyWorkingOutside=!!c.workCell||!!c.forestryJob||!!c.paintWorkId||!!c.washWorkId||(c.task==='wash-vehicle-water'&&c.shoreWashLabor>0);
  const activelyInsideWork=c._renderInside!==false&&!!c.indoorLocation?.unitId&&WORK_TASKS.has(c.task);
  const activelyOnGig=!!c.informalJobId&&!citizenHasPath(c);
  const activelyWorking=WORK_TASKS.has(c.task)&&!citizenHasPath(c)&&(activelyUsingFurniture||activelyWorkingOutside||activelyInsideWork||activelyOnGig||c.task==='construction'&&c.workProjectId!=null);
  if(!activelyWorking)return substance&&CITIZEN_MODEL_FRAMES[`droga_${substance}_idle`]?`droga_${substance}_idle`:(c.mood??0)<=-20?'chorar':'idle';
  if(c.task==='water'||c.task==='drink')return 'beber';
  if(c.task==='fishing')return 'pescar';
  if(c.task==='farm'||c.forestryJob?.stage==='plant'||c.task==='informal-gardening')return 'colher';
  if(c.task==='construction'||c.forestryJob?.stage==='cut')return 'cavar';
  if(c.task==='campaign')return 'acenar';
  return ALT_USE_TASKS.has(c.task)?'use_alt':'use';
}
export function citizenFrame(clip,time,phase=0,oneShot=false){
  if(clip==='mount'||clip==='passenger')return FRAME_POSES.use[0];
  if(clip==='seated')return FRAME_POSES.use[2];
  if(clip==='glide')return FRAME_POSES.use[1];
  if(clip==='escalar_parado')return FRAME_POSES.escalar[0];
  if(clip==='pedalar_parado')return FRAME_POSES.pedalar[0];
  if(clip==='patinete_parado')return FRAME_POSES.patinete[0];
  if(clip==='skate_parado')return FRAME_POSES.skate[0];
  if(clip==='empurrar_carrinho_parado')return FRAME_POSES.empurrar_carrinho[0];
  const sequence=clip==='pedal'?[0,2,4]:clip==='use'?[0,1]:CITIZEN_MODEL_FRAMES[clip]||CITIZEN_MODEL_FRAMES.idle,poseClip=clip==='pedal'?'run':clip in CITIZEN_MODEL_FRAMES?clip:'idle';
  if(sequence.length===1)return FRAME_POSES[poseClip][sequence[0]];
  const fps=clip==='caminhar'?6.5:clip.endsWith('_andar')?6:ACTION_CLIPS.has(clip)?8:clip.startsWith('dancar_')?5:clip==='conversar'?2.5:4,index=Math.floor(Math.max(0,time)*fps+phase),frame=sequence[oneShot?Math.min(index,sequence.length-1):index%sequence.length];
  return FRAME_POSES[poseClip][frame]||{clip:poseClip,frame};
}
const FRAME_POSES=Object.fromEntries(Object.entries(CITIZEN_MODEL_FRAMES).map(([clip,frames])=>[clip,Object.fromEntries(frames.map(frame=>[frame,Object.freeze({clip,frame})]))]));
export function parseCitizenOBJ(text){
  const vertices=[],normals=[],triangles=[];
  const index=(raw,length)=>{const n=Number(raw);if(!Number.isInteger(n)||n===0)throw Error('OBJ: índice inválido');const i=n<0?length+n:n-1;if(i<0||i>=length)throw Error('OBJ: índice fora da geometria');return i;};
  for(const line of text.split(/\r?\n/)){
    const row=line.trim();if(!row||row.startsWith('#'))continue;const fields=row.split(/\s+/),tag=fields.shift();
    if(tag==='v'||tag==='vn'){const v=fields.slice(0,3).map(Number);if(v.length!==3||!v.every(Number.isFinite))throw Error('OBJ: coordenadas inválidas');(tag==='v'?vertices:normals).push(v);}
    else if(tag==='f'){
      if(fields.length<3)throw Error('OBJ: face incompleta');
      const face=fields.map(part=>{const bits=part.split('/');return {vertex:index(bits[0],vertices.length),normal:bits[2]?index(bits[2],normals.length):null};});
      for(let i=1;i<face.length-1;i++)triangles.push([face[0],face[i],face[i+1]]);
    }
  }
  // Several exports pad each real triangle with a zero-area triangle whose
  // vertices repeat. Remove that padding to recover the shared anatomical
  // face order (246 useful faces in every supplied pose).
  for(let i=triangles.length-1;i>=0;i--){
    const [a,b,c]=triangles[i].map(point=>vertices[point.vertex]);
    const u=b.map((n,axis)=>n-a[axis]),v=c.map((n,axis)=>n-a[axis]);
    const area=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]);
    if(area<1e-12)triangles.splice(i,1);
  }
  if(!triangles.length)throw Error('OBJ: modelo sem faces');
  const positions=new Float32Array(triangles.length*9),normalData=new Float32Array(positions.length),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];let offset=0;
  for(const face of triangles){
    const [a,b,c]=face.map(p=>vertices[p.vertex]),u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-a[i]),cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],length=Math.hypot(...cross)||1,flat=cross.map(v=>v/length);
    for(const point of face){const xyz=vertices[point.vertex],normal=point.normal==null?flat:normals[point.normal];for(let axis=0;axis<3;axis++){positions[offset+axis]=xyz[axis];normalData[offset+axis]=normal[axis];min[axis]=Math.min(min[axis],xyz[axis]);max[axis]=Math.max(max[axis],xyz[axis]);}offset+=3;}
  }
  return {positions,normals:normalData,bounds:{min,max},triangles:triangles.length};
}
// Anatomical masks retain body coverage for legacy cuts and garment anchors.
export const RENDERED_GARMENTS=Object.freeze(['camisa','camisa social','camisa estampada','camiseta','regata','terno','calça','calça social','vestido','vestido estampado','vestido solto','casaco','saia','saia longa','saia solta','saia longa solta','macacão','shorts','bermuda','sunga','biquíni','maiô','sapatos','botas','luvas','trapos']);
export function garmentSurface(faceCount,piece){
  if(faceCount!==CITIZEN_BODY_FACE_COUNT)throw Error(`Topologia de roupa incompatível: ${faceCount} faces`);
  const mask=new Uint8Array(faceCount);
  for(const face of CITIZEN_GARMENT_FACES[piece]||[])mask[face]=1;
  return mask;
}
const smoothWeight=(low,high,value)=>{const t=Math.max(0,Math.min(1,(value-low)/(high-low)));return t*t*(3-2*t);};
export function citizenVertexWeightMorph(x,y){
  const smooth=smoothWeight,ax=Math.abs(x);
  const torso=smooth(.40,.53,y)*(1-smooth(.78,.89,y))*(1-smooth(.12,.19,ax));
  const arm=smooth(.48,.57,y)*(1-smooth(.78,.86,y))*smooth(.09,.16,ax);
  const leg=smooth(.12,.22,y)*(1-smooth(.42,.52,y))*smooth(.05,.12,ax);
  const head=smooth(.83,.91,y)*(1-smooth(1.02,1.10,y))*(1-smooth(.06,.12,ax));
  return [torso*.60+leg*.22,torso*.60+arm*.40+leg*.46+head*.22];
}
export function citizenVertexWeightDelta(point){
  const [x,z]=citizenVertexWeightMorph(point[0],point[1]);return [point[0]*x,0,point[2]*z];
}
// Headwear uses a separate mesh so a hat and the main garment can be worn together.
// Its anchor is computed independently for each animated OBJ frame.
export function headwearSurface(data,piece){
  const anchor=citizenHeadAttachment(data).position;
  // Shared shapes use normalized idle-body units, with the anatomical crown at zero.
  // The head frame supplies pose rotation, authored head size and weight changes.
  const positions=[],normals=[],tri=(a,b,c)=>{const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,len=Math.hypot(nx,ny,nz);if(len<1e-12)return;for(const q of [a,b,c]){positions.push(...q);normals.push(nx/len,ny/len,nz/len);}};
  if(piece==='cesta'){
    const basket=wickerBasketSurface({y:.004,width:.25,depth:.22,height:.13,segments:12,courses:4});
    return {positions:basket.positions,normals:basket.normals,anchor};
  }
  const base=-.043,rx=.048,rz=.059,centerZ=.003,slices=16;
  const finish=(crownLength=positions.length,{openingY=base,openTop=false}={})=>{
    if(piece==='boné para trás'){
      for(let i=0;i<positions.length;i+=3){positions[i]=-positions[i];positions[i+2]=2*centerZ-positions[i+2];normals[i]=-normals[i];normals[i+2]=-normals[i+2];}
    }
    const surface=new Float32Array(positions);
    // Keep the fitted shell separate from trim so brim and ornament geometry
    // cannot mask a skull intersection when inspecting an accessory's fit.
    return {positions:surface,normals:new Float32Array(normals),anchor,crownPositions:surface.subarray(0,crownLength),openingY,openTop};
  };
  const ring=(xRadius,zRadius,y,i,tilt=0)=>{const angle=i*Math.PI*2/slices;return [Math.cos(angle)*xRadius,y+Math.sin(angle)*tilt,centerZ+Math.sin(angle)*zRadius];};
  const loft=(profiles,{count=slices,close=true,warp=null}={})=>{
    const point=(row,i)=>{
      const [xRadius,zRadius,y,x=0,z=centerZ]=profiles[row],angle=i*Math.PI*2/count;
      const p=[x+Math.cos(angle)*xRadius,y,z+Math.sin(angle)*zRadius];
      return warp?warp(p,angle,row):p;
    };
    for(let row=0;row<profiles.length-1;row++)for(let i=0;i<count;i++){
      const a=point(row,i),b=point(row,i+1),c=point(row+1,i+1),d=point(row+1,i);tri(a,d,b);tri(b,d,c);
    }
    if(close){const row=profiles.length-1,[,,y,x=0,z=centerZ]=profiles[row];for(let i=0;i<count;i++)tri(point(row,i),[x,y,z],point(row,i+1));}
  };
  const dome=(xRadius,zRadius,height)=>loft(Array.from({length:7},(_,row)=>{const angle=row*Math.PI/12;return [xRadius*Math.cos(angle),zRadius*Math.cos(angle),base+height*Math.sin(angle)];}));
  const roll=(xRadius,zRadius,y,width,height,tilt=0)=>{
    const point=(i,j)=>{const a=i*Math.PI*2/slices,b=j*Math.PI/2;return [Math.cos(a)*(xRadius+width*Math.cos(b)),y+height*Math.sin(b)+Math.sin(a)*tilt,centerZ+Math.sin(a)*(zRadius+width*Math.cos(b))];};
    for(let i=0;i<slices;i++)for(let j=0;j<4;j++){const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);tri(a,d,b);tri(b,d,c);}
  };
  const ellipsoid=(center,radii)=>{
    const point=(row,i)=>{const a=i*Math.PI/6,b=-Math.PI/2+row*Math.PI/6;return [center[0]+Math.cos(a)*Math.cos(b)*radii[0],center[1]+Math.sin(b)*radii[1],center[2]+Math.sin(a)*Math.cos(b)*radii[2]];};
    for(let row=0;row<6;row++)for(let i=0;i<12;i++){const a=point(row,i),b=point(row,i+1),c=point(row+1,i+1),d=point(row+1,i);tri(a,d,b);tri(b,d,c);}
  };
  const brim=(outerX,outerZ,y=base,drop=0)=>{
    for(let i=0;i<slices;i++){const a=ring(rx,rz,y,i),b=ring(rx,rz,y,i+1),c=ring(outerX,outerZ,y+drop,i+1),d=ring(outerX,outerZ,y+drop,i);tri(a,b,d);tri(b,c,d);}
  };
  const visor=(depth=.068,length=.040,y=base)=>{
    const point=(i,outer)=>{const angle=Math.PI/2+(i/8-.5)*Math.PI*.78,front=Math.max(0,Math.sin(angle));return [Math.cos(angle)*(outer?.052:rx),y-(outer?.006*front:0),centerZ+Math.sin(angle)*depth+(outer?length*front:0)];};
    for(let i=0;i<8;i++){const a=point(i,false),b=point(i+1,false),c=point(i+1,true),d=point(i,true);tri(a,b,d);tri(b,c,d);}
  };
  if(piece==='boné'||piece==='boné para trás'){
    // A fitted dome and a front visor; a cap has no brim at the sides or back.
    const rows=6,capDepth=.068,capHeight=.063,point=(row,i)=>{const theta=row*Math.PI/(2*rows);return ring(rx*Math.cos(theta),capDepth*Math.cos(theta),base+capHeight*Math.sin(theta),i);};
    for(let row=0;row<rows;row++)for(let i=0;i<slices;i++){
      const a=point(row,i),b=point(row,i+1),c=point(row+1,i+1),d=point(row+1,i);
      tri(a,d,b);if(row<rows-1)tri(b,d,c);
    }
    const crownLength=positions.length;visor();return finish(crownLength);
  }
  if(piece==='viseira'){
    // The band sits on the forehead; no crown covers the hairstyle above it.
    loft([[.052,.068,-.060],[.051,.067,base]],{close:false});
    const crownLength=positions.length;visor(.068,.044,-.057);
    return finish(crownLength,{openingY:-.060,openTop:true});
  }
  if(piece==='chapéu de pescador'){
    loft([[rx,.063,base],[.046,.060,.020]]);
    const crownLength=positions.length;brim(.076,.089,base,-.017);
    roll(.0465,.0605,.012,.0015,.0015);return finish(crownLength);
  }
  if(piece==='boina'){
    loft([[rx,.063,base],[.063,.073,-.024,-.010],[.065,.075,-.010,-.013],[.048,.060,.014,-.016],[.022,.030,.022,-.016]],{
      warp:(p,angle,row)=>[p[0],p[1]-(row?.18*p[0]:0),p[2]],
    });
    const crownLength=positions.length;roll(.049,.064,base+.003,.002,.003);
    ellipsoid([-.016,.029,centerZ],[.004,.005,.004]);return finish(crownLength);
  }
  if(piece==='gorro'){
    dome(.050,.065,.086);
    const crownLength=positions.length;roll(.050,.065,-.032,.004,.010);
    ellipsoid([0,.053,centerZ],[.014,.014,.014]);return finish(crownLength);
  }
  if(piece==='turbante'){
    dome(.054,.070,.092);
    const crownLength=positions.length;
    roll(.053,.069,-.030,.005,.008,.009);roll(.051,.066,-.009,.005,.008,-.012);roll(.042,.055,.019,.005,.008,.009);
    ellipsoid([.007,.042,.047],[.017,.022,.018]);return finish(crownLength);
  }
  if(piece==='capacete de obra'){
    dome(.053,.070,.079);
    const crownLength=positions.length;brim(.064,.080);
    // Raised center rib follows the shell instead of floating above it.
    const ridge=(i,side,raised)=>{const angle=-1.35+i*2.7/8,z=.070*Math.sin(angle),y=base+.079*Math.sqrt(Math.max(0,1-(.004/.053)**2-(z/.070)**2));return [side*.004,y+(raised?.005:0),centerZ+z];};
    for(let i=0;i<8;i++){
      const a=ridge(i,-1,true),b=ridge(i,1,true),c=ridge(i+1,1,true),d=ridge(i+1,-1,true);tri(a,d,b);tri(b,d,c);
      for(const side of [-1,1]){const a=ridge(i,side,false),b=ridge(i+1,side,false),c=ridge(i+1,side,true),d=ridge(i,side,true);if(side>0){tri(a,d,b);tri(b,d,c);}else{tri(a,b,d);tri(b,c,d);}}
    }
    return finish(crownLength);
  }
  if(piece==='quepe'){
    loft([[.049,.063,base],[.058,.071,.004],[.056,.068,.018]]);
    const crownLength=positions.length;visor(.063,.030);roll(.050,.064,-.034,.002,.005);return finish(crownLength);
  }
  if(piece==='chapéu de festa'){
    loft([[.051,.065,base],[.050,.064,-.018],[0,0,.145]]);
    const crownLength=positions.length;roll(.051,.065,base+.002,.002,.003);
    ellipsoid([0,.148,centerZ],[.008,.009,.008]);return finish(crownLength);
  }
  if(piece==='chapéu de cozinheiro'){
    loft([[.049,.063,base],[.049,.063,.025],[.064,.077,.049],[.067,.080,.076],[.045,.054,.099],[0,0,.108]],{
      count:32,warp:(p,angle,row)=>{const ripple=row>=2&&row<=4?.004*Math.cos(angle*8):0;return [p[0]+Math.cos(angle)*ripple,p[1],p[2]+Math.sin(angle)*ripple];},
    });
    const crownLength=positions.length;roll(.049,.063,-.034,.002,.009);return finish(crownLength);
  }
  const hat=piece==='cartola'?{brim:.078,height:.140,top:.044,tilt:0}:
    piece==='chapéu de cangaceiro'?{brim:.086,height:.078,top:.046,tilt:.025}:
    piece==='chapéu nordestino'?{brim:.094,height:.073,top:.046,tilt:0}:
    piece==='chapéu de couro'?{brim:.080,height:.065,top:.046,tilt:-.007}:
    piece==='chapéu de vaqueiro'?{brim:.116,height:.075,top:.046,tilt:.016}:
    piece==='chapéu de palha grande'?{brim:.140,height:.065,top:.046,tilt:.008}:
    piece==='chapéu de palha pequeno'?{brim:.081,height:.062,top:.046,tilt:0}:
    piece==='chapéu de palha médio'?{brim:.108,height:.064,top:.046,tilt:.004}:
    {brim:.090,height:.070,top:.046,tilt:0};
  const crownTop=base+hat.height;
  for(let i=0;i<slices;i++){
    const a=ring(rx,rz,base,i),b=ring(rx,rz,base,i+1),c=ring(hat.top,hat.top*rz/rx,crownTop,i+1),d=ring(hat.top,hat.top*rz/rx,crownTop,i);
    tri(a,d,b);tri(b,d,c);tri(d,[0,crownTop,centerZ],c);
  }
  const crownLength=positions.length;
  for(let i=0;i<slices;i++){
    const a=ring(rx,rz,base,i),b=ring(rx,rz,base,i+1);
    const outerA=ring(hat.brim,hat.brim*1.08,base,i,hat.tilt),outerB=ring(hat.brim,hat.brim*1.08,base,i+1,hat.tilt);
    tri(a,outerB,outerA);tri(a,b,outerB);
  }
  return finish(crownLength);
}
function partyNumberSurface(THREE,number){
  const positions=[],normals=[],digits=String(number).slice(-3),height=.018,width=Math.min(.035,height*.64*digits.length),digitW=width/digits.length,thickness=.0023,centerY=-.020,segments={0:[0,1,2,4,5,6],1:[2,5],2:[0,2,3,4,6],3:[0,2,3,5,6],4:[1,2,3,5],5:[0,1,3,5,6],6:[0,1,3,4,5,6],7:[0,2,5],8:[0,1,2,3,4,5,6],9:[0,1,2,3,5,6]};
  // The number shares the cap's local frame and hugs the front of its dome.
  const point=(x,y)=>[x,y,.003+.068*Math.sqrt(Math.max(0,1-(x/.048)**2-((y+.043)/.063)**2))+.0007];
  const rect=(cx,cy,w,h)=>{const a=point(cx-w/2,cy-h/2),b=point(cx+w/2,cy-h/2),c=point(cx+w/2,cy+h/2),d=point(cx-w/2,cy+h/2);for(const v of [a,b,c,a,c,d]){positions.push(...v);normals.push(0,0,1);}};
  for(let i=0;i<digits.length;i++){const digit=digits[i],cx=-width/2+digitW*(i+.5),barW=digitW*.68,barH=thickness,sideW=thickness,midY=centerY;for(const seg of segments[digit]||[]){if(seg===0)rect(cx,midY+height*.43,barW,barH);if(seg===3)rect(cx,midY,barW,barH);if(seg===6)rect(cx,midY-height*.43,barW,barH);if(seg===1)rect(cx-barW*.49,midY+height*.22,sideW,height*.38);if(seg===2)rect(cx+barW*.49,midY+height*.22,sideW,height*.38);if(seg===4)rect(cx-barW*.49,midY-height*.22,sideW,height*.38);if(seg===5)rect(cx+barW*.49,midY-height*.22,sideW,height*.38);}}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geometry.computeBoundingSphere();return geometry;
}
export function carryBoxGeometry(THREE){
  return crateGeometry(THREE,CARGO_CRATE_DIMENSIONS);
}
export function carryBoxAnchor(data,morphVertex=()=>[0,0,0]){
  const hand=base=>{
    const position=handCenter(data.positions,base),delta=[0,0,0];
    for(let face=base;face<base+12;face++)for(let corner=0;corner<3;corner++){
      const at=face*9+corner*3,morph=morphVertex(Array.from(data.positions.subarray(at,at+3)));
      for(let axis=0;axis<3;axis++)delta[axis]+=morph[axis]/36;
    }
    return {position,delta};
  };
  return {left:hand(82),right:hand(205)};
}
function carryHands(anchor,fat,body){
  const point=hand=>{
    const p=hand.position.map((v,i)=>v+fat*hand.delta[i]),a=body?.elements;
    return a?[0,1,2].map(row=>a[row]*p[0]+a[4+row]*p[1]+a[8+row]*p[2]+a[12+row]):p;
  };
  return [point(anchor.left),point(anchor.right)];
}
/** Every hand-carried crate has a level, ninety-degree turn and fixed world dimensions. */
export function carryBoxFit(anchor,fat=0,body=null){
  const [left,right]=carryHands(anchor,fat,body),{width,height,depth}=CARGO_CRATE_DIMENSIONS;
  const dx=right[0]-left[0],dz=right[2]-left[2],span=Math.hypot(dx,dz);
  const across=span>1e-6?{x:dx/span,y:0,z:dz/span}:{x:1,y:0,z:0},ahead={x:-across.z,y:0,z:across.x};
  const reach=width/2-.009-Math.max(0,span-(depth-.04))*.15;
  return {
    position:{x:(left[0]+right[0])*.5+ahead.x*reach,y:(left[1]+right[1])*.5-height*.45,z:(left[2]+right[2])*.5+ahead.z*reach},
    right:ahead,up:{x:0,y:1,z:0},forward:{x:-across.x,y:0,z:-across.z},
    scale:{x:1,y:1,z:1},width,height,depth
  };
}
function handCenter(pos,base){
  let x=0,y=0,z=0,count=0;
  for(let f=base;f<base+12;f++)for(let c=0;c<3;c++){const i=f*9+c*3;x+=pos[i];y+=pos[i+1];z+=pos[i+2];count++;}
  return [x/(count||1),y/(count||1),z/(count||1)];
}
export function toolAnchor(data,kind){
  const l=handCenter(data.positions,82),r=handCenter(data.positions,205);
  if(kind==='mug')return {x:r[0],y:r[1]+.01,z:r[2]+.03,ax:0,ay:1,az:0,angle:0};
  if(kind==='spray')return {x:r[0],y:r[1]+.02,z:r[2]+.03,ax:1,ay:0,az:0,angle:.2};
  const mx=(l[0]+r[0])*.5,my=(l[1]+r[1])*.5,mz=(l[2]+r[2])*.5;
  if(kind==='rod')return {x:mx,y:my+.02,z:mz+.02,ax:1,ay:0,az:0,angle:-.55};
  if(kind==='guitar')return {x:mx,y:my-.01,z:mz+.14,ax:0,ay:0,az:1,angle:-.45};
  let dx=r[0]-l[0],dy=r[1]-l[1],dz=r[2]-l[2];
  if(dy<0){dx=-dx;dy=-dy;dz=-dz;}
  const len=Math.hypot(dx,dy,dz);
  if(len<1e-3)return {x:mx,y:my,z:mz+.02,ax:1,ay:0,az:0,angle:.36};
  dx/=len;dy/=len;dz/=len;
  const ax=dz,az=-dx,alen=Math.hypot(ax,az),angle=Math.acos(Math.max(-1,Math.min(1,dy)));
  if(alen<1e-4)return {x:mx,y:my,z:mz+.02,ax:1,ay:0,az:0,angle:0};
  return {x:mx,y:my-.04,z:mz+.02,ax:ax/alen,ay:0,az:az/alen,angle};
}
export function toolPropGeometry(THREE,kind){
  const p=[],n=[],col=[];
  const box=(cx,cy,cz,w,h,d,hex)=>{
    const hw=w/2,hh=h/2,hd=d/2,cr=((hex>>16)&255)/255,cg=((hex>>8)&255)/255,cb=(hex&255)/255;
    const q=(a,b,c,e,nx,ny,nz)=>{for(const v of [a,b,c,a,c,e]){p.push(...v);n.push(nx,ny,nz);col.push(cr,cg,cb);}};
    q([cx-hw,cy-hh,cz+hd],[cx+hw,cy-hh,cz+hd],[cx+hw,cy+hh,cz+hd],[cx-hw,cy+hh,cz+hd],0,0,1);
    q([cx+hw,cy-hh,cz-hd],[cx-hw,cy-hh,cz-hd],[cx-hw,cy+hh,cz-hd],[cx+hw,cy+hh,cz-hd],0,0,-1);
    q([cx-hw,cy+hh,cz+hd],[cx+hw,cy+hh,cz+hd],[cx+hw,cy+hh,cz-hd],[cx-hw,cy+hh,cz-hd],0,1,0);
    q([cx-hw,cy-hh,cz-hd],[cx+hw,cy-hh,cz-hd],[cx+hw,cy-hh,cz+hd],[cx-hw,cy-hh,cz+hd],0,-1,0);
    q([cx+hw,cy-hh,cz+hd],[cx+hw,cy-hh,cz-hd],[cx+hw,cy+hh,cz-hd],[cx+hw,cy+hh,cz+hd],1,0,0);
    q([cx-hw,cy-hh,cz-hd],[cx-hw,cy-hh,cz+hd],[cx-hw,cy+hh,cz+hd],[cx-hw,cy+hh,cz-hd],-1,0,0);
  };
  if(kind==='shovel'){
    box(0,.04,0,.028,.56,.028,0x8a5e3b);
    box(0,.33,0,.09,.026,.028,0x6e472b);
    box(0,-.30,.01,.13,.15,.018,0x6d777d);
  }else if(kind==='scythe'){
    box(0,.02,0,.028,.62,.028,0x8a5e3b);
    box(.08,-.28,.02,.18,.045,.014,0x7b858b);
    box(.17,-.26,.04,.07,.035,.012,0x9aa4aa);
  }else if(kind==='rod'){
    box(0,.02,.04,.024,.024,.14,0x7d5333);
    box(0,.06,.34,.014,.014,.52,0x4a3b2c);
    box(0,.08,.62,.009,.009,.12,0x8c7a62);
  }else if(kind==='guitar'){
    box(-.04,0,0,.20,.14,.065,0xa86434);
    box(.08,0,0,.13,.11,.065,0xb8723e);
    box(.02,0,.035,.045,.045,.006,0x2a1b12);
    box(.24,0,.01,.24,.032,.024,0x6e4324);
    box(.37,0,.01,.055,.044,.026,0x3c2618);
  }else if(kind==='mug'){
    box(0,0,0,.065,.08,.065,0xc7b293);
    box(.04,0,0,.024,.045,.018,0xa69072);
    box(0,.042,0,.056,.008,.056,0xf2eadc);
  }else if(kind==='spray'){
    box(0,0,0,.048,.105,.048,0xd6453a);
    box(0,.062,0,.032,.022,.032,0xdfe6ea);
    box(0,.076,.012,.014,.012,.018,0x2b3036);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeBoundingSphere();return g;
}
function copyFaceAttribute(source, faces) {
  const result = new Float32Array(faces.length * 9);
  let offset = 0;
  for (const face of faces) {
    const start = face * 9;
    for (let i = start; i < start + 9; i++) result[offset++] = source[i];
  }
  return result;
}
export function splitGarmentSurface(data, mask) {
  const bodyFaces = [], clothesFaces = [];
  for (let face = 0; face < data.positions.length / 9; face++) {
    (mask[face] ? clothesFaces : bodyFaces).push(face);
  }
  return {
    body: copyFaceAttribute(data.positions, bodyFaces), bodyNormals: copyFaceAttribute(data.normals, bodyFaces), bodyFaces,
    clothes: copyFaceAttribute(data.positions, clothesFaces), clothesNormals: copyFaceAttribute(data.normals, clothesFaces), clothesFaces
  };
}
function independentGarmentCut(data,surface){
  const parts=splitGarmentSurface(data,surface.bodyMask);
  const smooth=smoothCitizenNormals(surface.positions,surface.normals,[surface.normalLinear,surface.normalQuadratic]);
  parts.clothes=surface.positions;parts.clothesNormals=smooth.normals;
  return {mask:surface.bodyMask,parts,printRegions:surface.printRegions,attributes:{weightMorph:surface.morphDeltas,weightNormalLinear:smooth.derivatives[0],weightNormalQuadratic:smooth.derivatives[1]}};
}
const CORE_CITIZEN_CLIPS = new Set(['idle']);
const PRELOAD_WALK_CLIPS = ['caminhar', 'run'];
const PORTRAIT_SOURCE_LIMIT=16,PORTRAIT_QUEUE_LIMIT=8,PORTRAIT_RETRY_DELAY=5000;
// Four 6-bit channels fit exactly in one Float32 integer and save vertex inputs.
const packCitizenChannels=values=>values.reduce((packed,value)=>packed*64+Math.round(Math.max(0,Math.min(1,value))*63),0);
const yieldFrame = () => new Promise(resolve => setTimeout(resolve, 0));

export class CityCitizenModels {
  constructor(THREE,group,{fetchAsset=globalThis.fetch?.bind(globalThis),baseURL=new URL('../data/animals/humano/',import.meta.url),decorateMaterial=()=>{},lazySecondaryClips=false}={}){
    this.THREE=THREE;this.group=group;this.decorateMaterial=decorateMaterial;this.fetchAsset=fetchAsset;this.baseURL=baseURL;this.lazySecondaryClips=!!lazySecondaryClips;this._loadedClips=new Set();this._loadingClips=new Set();this._clipChain=Promise.resolve();this._loadContext=null;this.frames=new Map();this.outfits=new Map();this.headwear=new Map();this.headwearAnchors=new Map();this.carryAnchors=new Map();this.headAttachments=new Map();this.headwearBatches=new Map();this.batches=new Map();this.activeBatches=new Set();this.activeHeadwearBatches=new Set();this.motion=new WeakMap();this.bodyShapeCache=new WeakMap();this.appearanceCache=new WeakMap();this.printMaterials=new Map();this.combinedSurfaces=new WeakMap();this.clock=0;this.frameToken=0;this.ready=false;this.error=null;
    this.portraitSources=new Map();this._loadingPortraits=new Set();this._portraitRetryAfter=new Map();this._portraitChain=Promise.resolve();
    this.matrix=new THREE.Matrix4();this.accessoryMatrix=new THREE.Matrix4();this.position=new THREE.Vector3();this.accessoryOffset=new THREE.Vector3();this.scale=new THREE.Vector3();this.quaternion=new THREE.Quaternion();this.axis=new THREE.Vector3(0,1,0);this.headFlagNormal=new THREE.Vector3();this.lyingRotation=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),Math.PI/2);this.color=new THREE.Color();this.dirtColor=new THREE.Color(0x62584b);this.activeDirtColor=new THREE.Color(0x62584b);this.activeAltDirtColor=new THREE.Color(0x62584b);this.dirtPalette={sangue:0x7a1216,bosta:0x4e3618,barro:0x4a3520,terra:0x6b5338,tinta:0x3b78b8};this.flyCount=0;this.flyCapacity=0;this.flyMesh=null;this.swimFoamCount=0;this.swimFoamCapacity=0;this.swimFoamMesh=null;
    this.material=new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide});this.enableWeightMorph(this.material);this.combinedMaterial=this.enableWeightMorph(new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide}));const morphCompile=this.combinedMaterial.onBeforeCompile;this.combinedMaterial.onBeforeCompile=shader=>{morphCompile(shader);shader.vertexShader=shader.vertexShader.replace('attribute vec3 citizenBodyPos;','attribute vec4 citizenBodyPos;\nattribute vec3 instanceGarmentColor;\nvarying float vCitizenSurfaceType;\nvarying vec3 vCitizenGarmentColor;').replace('vCitizenLocalPos = citizenBodyPos;','vCitizenLocalPos = citizenBodyPos.xyz;').replace('#include <begin_vertex>','#include <begin_vertex>\nvCitizenSurfaceType = citizenBodyPos.w;\nvCitizenGarmentColor = instanceGarmentColor;');shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying float vCitizenSurfaceType;\nvarying vec3 vCitizenGarmentColor;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vCitizenGarmentColor, vCitizenSurfaceType);');};this.combinedMaterial.customProgramCacheKey=()=> 'citizen-combined-surface-weight-morph-5';this.dressMaterial=this.enableDressMorph(new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide}));this.skirtMaterial=this.enableSkirtMorph(new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide}));this.campaignFlags=new Map();this.campaignFlagMaterials=new Map();this.activeCampaignFlags=new Set();
    // Bias fitted face materials in depth instead of moving each triangle
    // along its flat normal, which tears open seams around knees and ankles.
    this.fittedMaterial=this.enableWeightMorph(new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
    this.footwearMaterial=this.enableWeightMorph(new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
    this.clothingMaterial=this.enableWeightMorph(new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide}));
    this.decorateClothingMaterial(this.combinedMaterial,'combined');
    for(const material of [this.clothingMaterial,this.dressMaterial,this.skirtMaterial,this.fittedMaterial])this.decorateClothingMaterial(material);
    for(const material of [this.material,this.footwearMaterial])this.decorateMaterial(material);
    this.hair=new CityCitizenHair(THREE,group,this.decorateMaterial);
    this.loading=this.load().catch(error=>{this.error=error.message;console.warn('Modelos dos cidadãos indisponíveis; usando sprites.',error.message);return false;});
  }
  decorateClothingMaterial(material,projection='citizen'){
    if(this.THREE.InstancedBufferAttribute)addCottonWeave(this.THREE,material,{projection});
    this.decorateMaterial(material);
  }
  applyPixelDirtShader(shader){
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nattribute vec3 citizenBodyPos;\nattribute vec2 instanceDirtPacked;\nattribute vec2 instanceDirtZones;\nvarying vec4 vCitizenDirt;\nvarying vec4 vCitizenDirtAlt;\nvarying vec4 vCitizenDirtZoneA;\nvarying vec4 vCitizenDirtZoneB;\nvarying vec3 vCitizenLocalPos;\nvec4 decodeCitizenChannels(float packed) {\n  float a = floor(packed / 262144.0); packed -= a * 262144.0;\n  float b = floor(packed / 4096.0); packed -= b * 4096.0;\n  float c = floor(packed / 64.0);\n  float d = mod(packed, 64.0);\n  return vec4(a, b, c, d) / 63.0;\n}')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvCitizenDirt = decodeCitizenChannels(instanceDirtPacked.x);\nvCitizenDirtAlt = decodeCitizenChannels(instanceDirtPacked.y);\nvCitizenDirtZoneA = decodeCitizenChannels(instanceDirtZones.x);\nvCitizenDirtZoneB = decodeCitizenChannels(instanceDirtZones.y);\nvCitizenLocalPos = citizenBodyPos;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec4 vCitizenDirt;\nvarying vec4 vCitizenDirtAlt;\nvarying vec4 vCitizenDirtZoneA;\nvarying vec4 vCitizenDirtZoneB;\nvarying vec3 vCitizenLocalPos;')
      .replace('#include <color_fragment>',`#include <color_fragment>
if (vCitizenDirt.a > 0.05) {
  float y = vCitizenLocalPos.y, x = vCitizenLocalPos.x, z = vCitizenLocalPos.z;
  float feetMask = smoothstep(0.08 + vCitizenDirtZoneA.x * 0.28, 0.02 + vCitizenDirtZoneA.x * 0.24, y) * smoothstep(0.01, 0.12, vCitizenDirtZoneA.x);
  float armMask = step(0.10, abs(x)) * step(0.45, y) * step(y, 0.88) * vCitizenDirtZoneA.y;
  float headMask = step(0.84, y) * vCitizenDirtZoneA.z;
  float seatMask = (step(z, 0.04) * step(0.38, y) * step(y, 0.58) + step(0.24, y) * step(y, 0.48) * step(z, 0.07)) * vCitizenDirtZoneA.w;
  float backMask = step(z, -0.01) * step(0.44, y) * step(y, 0.88) * vCitizenDirtZoneB.x;
  float sideMask = step(x, -0.05) * step(0.18, y) * step(y, 0.92) * vCitizenDirtZoneB.y;
  float torsoMask = step(abs(x), 0.14) * step(0.50, y) * step(y, 0.86) * vCitizenDirtZoneB.z;
  float garmentMask = vCitizenDirtZoneB.w * (1.0 - smoothstep(0.76, 0.84, y)) * 0.55;
  float zoneWeight = clamp(max(max(feetMask, armMask), max(max(headMask, seatMask), max(max(backMask, sideMask), max(torsoMask, garmentMask)))), 0.0, 1.0);
  if (zoneWeight > 0.02) {
    vec3 pCell = floor(vCitizenLocalPos * 32.0);
    float h = fract(sin(dot(pCell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    float h2 = fract(sin(dot(floor(vCitizenLocalPos * 14.0), vec3(41.13, 19.7, 73.9))) * 29431.7);
    float altWeight = clamp(vCitizenDirtAlt.a, 0.0, 1.0);
    float colorField = fract(sin(dot(floor(vCitizenLocalPos * 10.0 + 3.7), vec3(73.1, 31.7, 19.3))) * 19341.7) * 0.55 + fract(sin(dot(floor(vCitizenLocalPos * 22.0 + 1.3), vec3(17.7, 59.3, 43.1))) * 31729.3) * 0.45;
    float patchBias = mix(-0.25, 1.25, altWeight);
    float altMask = altWeight > 0.001 ? (1.0 - smoothstep(patchBias - 0.22, patchBias + 0.22, colorField)) : 0.0;
    vec3 washRgb = mix(vCitizenDirt.rgb, vCitizenDirtAlt.rgb, altWeight);
    vec3 speckRgb = mix(vCitizenDirt.rgb, vCitizenDirtAlt.rgb, altMask);
    float threshold = clamp(zoneWeight * (0.08 + vCitizenDirt.a * 0.72), 0.0, 0.85);
    float speck = step(1.0 - threshold, h * 0.72 + h2 * 0.28);
    diffuseColor.rgb = mix(diffuseColor.rgb, washRgb, zoneWeight * vCitizenDirt.a * 0.35);
    diffuseColor.rgb = mix(diffuseColor.rgb, speckRgb * (0.68 + 0.35 * h2), speck * 0.96);
  }
}`);
  }
  enableWeightMorph(material){
    if(!this.THREE.InstancedBufferAttribute)return material;
    material.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 instanceFat;\nattribute vec3 weightMorph;\nattribute vec3 weightNormalLinear;\nattribute vec3 weightNormalQuadratic;');
      shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal = normalize(objectNormal + instanceFat.x * weightNormalLinear + instanceFat.x * instanceFat.x * weightNormalQuadratic);');
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed += instanceFat.x * weightMorph;');
      this.applyPixelDirtShader(shader);
    };
    material.customProgramCacheKey=()=> 'citizen-weight-morph-22';
    return material;
  }
  enableSkirtMorph(material){
    if(!this.THREE.InstancedBufferAttribute)return material;
    material.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 instanceFat;\nattribute vec3 skirtMorph;\nattribute vec3 skirtNormalLinear;\nattribute vec3 skirtNormalQuadratic;');
      shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal = normalize(objectNormal + instanceFat.x * skirtNormalLinear + instanceFat.x * instanceFat.x * skirtNormalQuadratic);');
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed += instanceFat.x * skirtMorph;');
      this.applyPixelDirtShader(shader);
    };
    material.customProgramCacheKey=()=> 'citizen-skirt-anatomical-fit-7';
    return material;
  }
  enableDressMorph(material){
    return this.enableSkirtMorph(material);
  }
  instancedGeometry(source,capacity){
    if(!this.THREE.InstancedBufferAttribute)return source;
    const drawable=this.THREE.BufferGeometry.prototype.setIndex?citizenDrawGeometry(this.THREE,source):source,geometry=new this.THREE.BufferGeometry();
    (this.instanceGeometries??=new WeakSet()).add(geometry);
    for(const [name,attribute]of Object.entries(drawable.attributes))geometry.setAttribute(name,attribute);
    if(geometry.setIndex)geometry.setIndex(drawable.index||null);
    geometry.boundingBox=drawable.boundingBox;geometry.boundingSphere=drawable.boundingSphere;geometry.userData={...drawable.userData};
    geometry.setAttribute('instanceFat',new this.THREE.InstancedBufferAttribute(new Float32Array(capacity*2),2));geometry.setAttribute('instanceDirtPacked',new this.THREE.InstancedBufferAttribute(new Float32Array(capacity*2),2));geometry.setAttribute('instanceDirtZones',new this.THREE.InstancedBufferAttribute(new Float32Array(capacity*2),2));if(source.userData?.citizenCombinedSurface)geometry.setAttribute('instanceGarmentColor',new this.THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3));return geometry;
  }
  disposeBatchMesh(mesh){
    mesh.dispose();
    const geometry=mesh.geometry;
    if(!this.instanceGeometries?.delete(geometry))return;
    // Three keeps VAOs and their attributes until geometry disposal. Detach
    // borrowed static buffers first; other batches still render those buffers.
    for(const [name,attribute]of Object.entries(geometry.attributes))if(!attribute.isInstancedBufferAttribute)geometry.deleteAttribute(name);
    geometry.setIndex(null);
    geometry.dispose();
  }
  combinedCitizenSurface(body,clothes){
    let byClothes=this.combinedSurfaces.get(body);if(!byClothes)this.combinedSurfaces.set(body,byClothes=new WeakMap());let cached=byClothes.get(clothes);if(cached)return cached;
    const bodyPositions=body.attributes.position.array,clothingPositions=clothes.attributes.position.array,bodyNormals=body.attributes.normal.array,clothingNormals=clothes.attributes.normal.array,bodyCanonical=body.attributes.citizenBodyPos?.array||bodyPositions,clothingCanonical=clothes.attributes.citizenBodyPos?.array||clothingPositions,positions=new Float32Array(bodyPositions.length+clothingPositions.length),canonical=new Float32Array(positions.length),normals=new Float32Array(positions.length),weightMorph=new Float32Array(positions.length),weightNormalLinear=new Float32Array(positions.length),weightNormalQuadratic=new Float32Array(positions.length),bodyVertices=bodyPositions.length/3;
    positions.set(bodyPositions);positions.set(clothingPositions,bodyPositions.length);canonical.set(bodyCanonical);canonical.set(clothingCanonical,bodyPositions.length);normals.set(bodyNormals);normals.set(clothingNormals,bodyNormals.length);
    if(body.attributes.weightMorph)weightMorph.set(body.attributes.weightMorph.array);if(clothes.attributes.weightMorph)weightMorph.set(clothes.attributes.weightMorph.array,bodyPositions.length);
    if(body.attributes.weightNormalLinear)weightNormalLinear.set(body.attributes.weightNormalLinear.array);if(clothes.attributes.weightNormalLinear)weightNormalLinear.set(clothes.attributes.weightNormalLinear.array,bodyPositions.length);
    if(body.attributes.weightNormalQuadratic)weightNormalQuadratic.set(body.attributes.weightNormalQuadratic.array);if(clothes.attributes.weightNormalQuadratic)weightNormalQuadratic.set(clothes.attributes.weightNormalQuadratic.array,bodyPositions.length);
    // Pack the cloth selector with the canonical position to keep the
    // combined shader within the WebGL vertex attribute limit.
    const packedCanonical=new Float32Array(positions.length/3*4);
    for(let i=0;i<positions.length/3;i++){
      packedCanonical.set(canonical.subarray(i*3,i*3+3),i*4);
      packedCanonical[i*4+3]=Number(i>=bodyVertices);
    }
    const geometry=new this.THREE.BufferGeometry();geometry.setAttribute('position',new this.THREE.BufferAttribute(positions,3));geometry.setAttribute('citizenBodyPos',new this.THREE.BufferAttribute(packedCanonical,4));geometry.setAttribute('normal',new this.THREE.BufferAttribute(normals,3));geometry.setAttribute('weightMorph',new this.THREE.BufferAttribute(weightMorph,3));geometry.setAttribute('weightNormalLinear',new this.THREE.BufferAttribute(weightNormalLinear,3));geometry.setAttribute('weightNormalQuadratic',new this.THREE.BufferAttribute(weightNormalQuadratic,3));geometry.computeBoundingSphere();geometry.userData.citizenCombinedSurface=true;byClothes.set(clothes,geometry);return geometry;
  }
  setInstanceGarmentColor(mesh,index,color){
    const attribute=mesh.geometry.attributes.instanceGarmentColor;if(!attribute)return;const offset=index*3;
    if(Math.abs(attribute.array[offset]-color.r)<1e-6&&Math.abs(attribute.array[offset+1]-color.g)<1e-6&&Math.abs(attribute.array[offset+2]-color.b)<1e-6)return;
    attribute.array[offset]=color.r;attribute.array[offset+1]=color.g;attribute.array[offset+2]=color.b;mesh.userData.instanceGarmentColorDirty=true;
  }
  bodyShapeFor(citizen){
    let shape=this.bodyShapeCache.get(citizen);
    if(!shape||shape.weight!==citizen.bodyWeightKg||shape.height!==citizen.bodyHeightCm){shape={weight:citizen.bodyWeightKg,height:citizen.bodyHeightCm,fat:bodyFatAmount(citizen)};this.bodyShapeCache.set(citizen,shape);}
    return shape;
  }
  setInstanceFat(mesh,index,shape){
    const attribute=mesh.geometry.attributes.instanceFat;if(!attribute)return;const offset=index*attribute.itemSize;
    // The per-citizen shape is looked up once and shared by body, clothing,
    // and fitted accessories for this render frame.
    if(attribute.array[offset]!==shape.fat){attribute.array[offset]=shape.fat;mesh.userData.instanceFatDirty=true;}
  }
  setInstancePattern(mesh,index,patternId){
    const attribute=mesh.geometry.attributes.instanceFat;if(!attribute)return;const offset=index*attribute.itemSize+1;
    const pattern=Math.max(0,TROPICAL_PRINTS.indexOf(patternId));
    if(attribute.array[offset]!==pattern){attribute.array[offset]=pattern;mesh.userData.instancePatternDirty=true;}
  }
  flushInstanceFatPattern(mesh){
    const attribute=mesh.geometry.attributes.instanceFat;
    if(attribute&&(mesh.userData.instanceFatDirty||mesh.userData.instancePatternDirty))attribute.needsUpdate=true;
    mesh.userData.instanceFatDirty=false;mesh.userData.instancePatternDirty=false;
  }
  setInstanceDirt(mesh,index,color,level01,zones=null,altColor=null,altRatio=0){
    const packed=mesh.geometry.attributes.instanceDirtPacked,zonesPacked=mesh.geometry.attributes.instanceDirtZones;
    if(packed&&zonesPacked){
      const altColorValue=altColor||color,alternateRatio=altRatio||0;
      const feet=zones?Math.min(1,((zones.feet||0)+(zones.legs||0)*1.3)/150):0;
      const arms=zones?Math.min(1,(zones.arms||0)/60):0,head=zones?Math.min(1,(zones.head||0)/60):0,seat=zones?Math.min(1,(zones.seat||0)/60):0;
      const back=zones?Math.min(1,(zones.back||0)/60):0,side=zones?Math.min(1,(zones.side||0)/60):0,torso=zones?Math.min(1,(zones.torso||0)/70):0;
      const garment=level01>.15?Math.min(1,(level01-.15)*1.05):0,offset=index*2;
      const primaryValue=packCitizenChannels([color.r,color.g,color.b,level01]),alternateValue=packCitizenChannels([altColorValue.r,altColorValue.g,altColorValue.b,alternateRatio]);
      const zoneAValue=packCitizenChannels([feet,arms,head,seat]),zoneBValue=packCitizenChannels([back,side,torso,garment]);
      if(packed.array[offset]===primaryValue&&packed.array[offset+1]===alternateValue&&zonesPacked.array[offset]===zoneAValue&&zonesPacked.array[offset+1]===zoneBValue)return;
      packed.array[offset]=primaryValue;packed.array[offset+1]=alternateValue;zonesPacked.array[offset]=zoneAValue;zonesPacked.array[offset+1]=zoneBValue;
      mesh.userData.instanceDirtDirty=true;return;
    }
    const attribute=mesh.geometry.attributes.instanceDirt;if(!attribute)return;const o=index*4,a=attribute.array;
    const alt=mesh.geometry.attributes.instanceDirtAlt?.array,za=mesh.geometry.attributes.instanceDirtZoneA?.array,zb=mesh.geometry.attributes.instanceDirtZoneB?.array;
    const ac=altColor||color,ar=altRatio||0;
    const f=zones?Math.min(1,((zones.feet||0)+(zones.legs||0)*1.3)/150):0;
    const arZone=zones?Math.min(1,(zones.arms||0)/60):0,hd=zones?Math.min(1,(zones.head||0)/60):0,st=zones?Math.min(1,(zones.seat||0)/60):0;
    const bk=zones?Math.min(1,(zones.back||0)/60):0,sd=zones?Math.min(1,(zones.side||0)/60):0,tr=zones?Math.min(1,(zones.torso||0)/70):0;
    const gn=level01>.15?Math.min(1,(level01-.15)*1.05):0;
    const sameDirt=a[o]===Math.fround(color.r)&&a[o+1]===Math.fround(color.g)&&a[o+2]===Math.fround(color.b)&&a[o+3]===Math.fround(level01);
    const sameAlt=!alt||alt[o]===Math.fround(ac.r)&&alt[o+1]===Math.fround(ac.g)&&alt[o+2]===Math.fround(ac.b)&&alt[o+3]===Math.fround(ar);
    const sameZoneA=!za||za[o]===Math.fround(f)&&za[o+1]===Math.fround(arZone)&&za[o+2]===Math.fround(hd)&&za[o+3]===Math.fround(st);
    const sameZoneB=!zb||zb[o]===Math.fround(bk)&&zb[o+1]===Math.fround(sd)&&zb[o+2]===Math.fround(tr)&&zb[o+3]===Math.fround(gn);
    if(sameDirt&&sameAlt&&sameZoneA&&sameZoneB)return;
    a[o]=color.r;a[o+1]=color.g;a[o+2]=color.b;a[o+3]=level01;mesh.userData.instanceDirtDirty=true;
    if(alt){alt[o]=ac.r;alt[o+1]=ac.g;alt[o+2]=ac.b;alt[o+3]=ar;}
    if(za){za[o]=f;za[o+1]=arZone;za[o+2]=hd;za[o+3]=st;}
    if(zb){zb[o]=bk;zb[o+1]=sd;zb[o+2]=tr;zb[o+3]=gn;}
  }
  flushInstanceDirt(mesh){
    for(const name of ['instanceDirtPacked','instanceDirtZones','instanceDirt','instanceDirtAlt','instanceDirtZoneA','instanceDirtZoneB']){
      const attribute=mesh.geometry.attributes[name];
      if(attribute&&mesh.userData.instanceDirtDirty)attribute.needsUpdate=true;
    }
    mesh.userData.instanceDirtDirty=false;
  }
  setInstanceColor(mesh,index,color){
    const attribute=mesh.instanceColor,offset=index*3;
    if(attribute&&Math.abs(attribute.array[offset]-color.r)<1e-6&&Math.abs(attribute.array[offset+1]-color.g)<1e-6&&Math.abs(attribute.array[offset+2]-color.b)<1e-6)return;
    mesh.setColorAt(index,color);mesh.userData.instanceColorDirty=true;
  }
  appearanceFor(c,entity){
    const wardrobe=c.wardrobe,wearingIndex=c.wearingIndex,garment=wornGarment(c),lowerIndex=c.lowerWearIndex,lower=wornLowerGarment(c),headwearIndex=c.headwearIndex,headwear=Number.isInteger(headwearIndex)&&headwearIndex>=0?wardrobe?.[headwearIndex]:null,footwearIndex=c.footwearIndex,footwear=Number.isInteger(footwearIndex)&&footwearIndex>=0?wardrobe?.[footwearIndex]:null,handwearIndex=c.handwearIndex,handwear=Number.isInteger(handwearIndex)&&handwearIndex>=0?wardrobe?.[handwearIndex]:null,capId=c.political?.partyCapId||c.campaign?.capGarmentId,cesta=!!c.equipment?.cesta;
    let appearance=this.appearanceCache.get(c),currentPartyCap=null;
    if(capId&&!cesta){
      const cachedCap=appearance?.capId===capId?appearance.partyCap:null,cachedIndex=appearance?.partyCapIndex;
      currentPartyCap=cachedCap&&wardrobe?.[cachedIndex]===cachedCap&&cachedCap.garmentId===capId?cachedCap:wardrobe?.find(item=>item.garmentId===capId)||null;
    }
    const capStillMatches=!capId||appearance?.capId===capId&&(cesta||currentPartyCap===appearance.partyCap&&currentPartyCap?.garmentId===capId);
    if(appearance&&capStillMatches&&appearance.wardrobe===wardrobe&&appearance.wearingIndex===wearingIndex&&appearance.garment===garment&&appearance.garmentPiece===garment?.piece&&appearance.garmentColor===garment?.color&&appearance.printIdValue===garment?.printId&&appearance.patternIdValue===garment?.patternId&&appearance.patternFlagValue===garment?.patternFlag&&appearance.artPrintValue===garment?.artPrint&&appearance.artworkIdValue===garment?.artworkId&&appearance.lowerIndex===lowerIndex&&appearance.lower===lower&&appearance.lowerPiece===lower?.piece&&appearance.lowerColor===lower?.color&&appearance.headwearIndex===headwearIndex&&appearance.headwear===headwear&&appearance.headwearPiece===headwear?.piece&&appearance.headwearColor===headwear?.color&&appearance.footwearIndex===footwearIndex&&appearance.footwear===footwear&&appearance.footwearPiece===footwear?.piece&&appearance.footwearColor===footwear?.color&&appearance.handwearIndex===handwearIndex&&appearance.handwear===handwear&&appearance.handwearPiece===handwear?.piece&&appearance.handwearColor===handwear?.color&&appearance.partyCapPiece===currentPartyCap?.piece&&appearance.partyCapColor===currentPartyCap?.color&&appearance.partyCapNumber===currentPartyCap?.partyNumber&&appearance.partyCapFlag===currentPartyCap?.partyFlag&&appearance.capId===capId&&appearance.cesta===cesta)return appearance;
    const piece=RENDERED_GARMENTS.includes(garment?.piece)?garment.piece:null,hasPatternFlag=!!garment?.patternFlag,printed=PRINTED_GARMENTS.has(piece)||!!garment?.artPrint?.companyLogo||garment?.artPrint?.garmentUV==='panels-v1'||hasPatternFlag,patterned=PATTERNED_GARMENTS.has(piece)&&!garment?.artPrint&&!hasPatternFlag,garmentHex=typeof garment?.color==='number'?`#${garment.color.toString(16).padStart(6,'0')}`:typeof garment?.color==='string'&&/^#[0-9a-f]{6}$/i.test(garment.color)?garment.color:'#8d806e',printId=garment?.printId||TROPICAL_PRINTS[entity.id%TROPICAL_PRINTS.length],garmentMaterial=printed?this.printedMaterial(piece,garmentHex,printId,garment?.artPrint,garment?.patternFlag,garment?.patternId):null,lowerSkirt=SKIRT_PIECES.has(lower?.piece)?lower.piece:null;
    let partyCap=currentPartyCap||null,partyCapIndex=partyCap?wardrobe.indexOf(partyCap):-1;
    const hat=cesta?{piece:'cesta',color:0xb8874f}:partyCap||headwear,items=[hat,footwear,lower,handwear].filter(Boolean);if(partyCap?.partyNumber!=null)items.push({piece:`party-number-${partyCap.partyNumber}`,color:partyCap.partyFlag?.foreground||'#f7f0dc'});
    const colorHex=raw=>typeof raw==='number'?raw:typeof raw==='string'&&/^#[0-9a-f]{6}$/i.test(raw)?parseInt(raw.slice(1),16):0x8d806e;
    appearance={wardrobe,wearingIndex,garment,garmentPiece:garment?.piece,garmentColor:garment?.color,garmentColorHex:colorHex(garmentHex),printIdValue:garment?.printId,patternIdValue:garment?.patternId,patternFlagValue:garment?.patternFlag,artPrintValue:garment?.artPrint,artworkIdValue:garment?.artworkId,lowerIndex,lower,lowerPiece:lower?.piece,lowerColor:lower?.color,headwearIndex,headwear,headwearPiece:headwear?.piece,headwearColor:headwear?.color,footwearIndex,footwear,footwearPiece:footwear?.piece,footwearColor:footwear?.color,handwearIndex,handwear,handwearPiece:handwear?.piece,handwearColor:handwear?.color,capId,cesta,partyCap,partyCapIndex,partyCapPiece:partyCap?.piece,partyCapColor:partyCap?.color,partyCapNumber:partyCap?.partyNumber,partyCapFlag:partyCap?.partyFlag,piece,printed,patterned,garmentHex,printId,garmentMaterial,lowerSkirt,items,itemColorHexes:items.map(item=>colorHex(item?.color))};
    appearance.coversHair = items.some(item => HEADWEAR_PIECES.has(item.piece) && item.piece !== 'viseira');
    this.appearanceCache.set(c,appearance);return appearance;
  }
  accessoryBatch(key, piece) {
    const isPartyNumber = piece.startsWith('party-number-');
    const isStaticHeadwear = isPartyNumber || HEADWEAR_PIECES.has(piece);
    const batchKey = isStaticHeadwear ? piece : key + ':' + piece;
    let batch = this.headwearBatches.get(batchKey);
    if (batch) return batch;
    const sourceKey = isStaticHeadwear ? 'static:' + piece : batchKey;
    let source = this.headwear.get(sourceKey);
    if (!source && isPartyNumber) {
      source = partyNumberSurface(this.THREE, piece.slice('party-number-'.length));
      this.headwear.set(sourceKey, source);
    }
    // Do not cache a missing source. A later frame may finish loading it.
    if (!source) return null;
    const isHandwear = HAND_PIECES.has(piece);
    const isFittedClothing = LOWER_PIECES.has(piece) || isHandwear;
    batch = {count: 0, capacity: 0, mesh: null, source, isPartyNumber, isStaticHeadwear, isHandwear, isFittedClothing};
    this.headwearBatches.set(batchKey, batch);
    return batch;
  }
  setInstanceMatrix(mesh,index,matrix){
    const attribute=mesh.instanceMatrix,offset=index*16,elements=matrix.elements;
    let changed=false;
    for(let i=0;i<16;i++)if(Math.abs(attribute.array[offset+i]-elements[i])>1e-6){changed=true;break;}
    if(!changed)return;
    mesh.setMatrixAt(index,matrix);mesh.userData.instanceMatrixDirty=true;
    mesh.userData.matrixDirtyMin=Math.min(mesh.userData.matrixDirtyMin??index,index);
    mesh.userData.matrixDirtyMax=Math.max(mesh.userData.matrixDirtyMax??index,index);
  }
  flushInstanceMatrix(mesh){
    if(!mesh.userData.instanceMatrixDirty)return;
    const attribute=mesh.instanceMatrix,min=mesh.userData.matrixDirtyMin,max=mesh.userData.matrixDirtyMax;
    if(typeof attribute.addUpdateRange==='function'&&Number.isFinite(min)&&Number.isFinite(max))attribute.addUpdateRange(min*16,(max-min+1)*16);
    attribute.needsUpdate=true;mesh.userData.instanceMatrixDirty=false;mesh.userData.matrixDirtyMin=null;mesh.userData.matrixDirtyMax=null;
  }
  clothingPrintGeometry(source){
    if(!source)return source;
    const cache=this._clothingPrintGeometries??=new WeakMap();
    if(cache.has(source))return cache.get(source);
    const geometry=new this.THREE.BufferGeometry();
    for(const [name,attribute]of Object.entries(source.attributes))if(name!=='uv')geometry.setAttribute(name,attribute);
    if(source.index&&geometry.setIndex)geometry.setIndex(source.index);
    geometry.setAttribute('uv',new this.THREE.Float32BufferAttribute(clothingPanelUV(source),2));
    geometry.boundingBox=source.boundingBox;geometry.boundingSphere=source.boundingSphere;
    geometry.userData={...source.userData};
    source.addEventListener?.('dispose',()=>{
      for(const name of Object.keys(geometry.attributes))if(name!=='uv')geometry.deleteAttribute(name);
      geometry.setIndex?.(null);geometry.dispose();cache.delete(source);
    });
    cache.set(source,geometry);return geometry;
  }
  printedMaterial(piece,baseColor='#ffffff',printId='hibisco',artPrint=null,patternFlag=null,patternId=null){
    const dress=DRESS_PIECES.has(piece);
    if(patternFlag)return this.clothingPatternMaterial(patternFlag,dress,patternId||printId);
    if(artPrint)return this.artworkPrintMaterial(artPrint,dress);
    if(piece==='camisa estampada'||piece==='vestido estampado')return this.tropicalPrintMaterial(dress);
    return this.legacyPrintedMaterial(piece,baseColor,printId);
  }
  clothingPatternMaterial(patternFlag,dress=false,patternKey=null){
    const panels=patternFlag.garmentUV==='panels-v1';
    const key=`clothing-pattern:${dress?'dress:':''}${patternKey||patternFlag.patternId||''}:${JSON.stringify(patternFlag)}`;
    if(this.printMaterials.has(key))return this.printMaterials.get(key);
    if(typeof document==='undefined'||!this.THREE.CanvasTexture)return this.material;
    const canvas=document.createElement('canvas');canvas.width=panels?384:128;canvas.height=128;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    let texture;
    const repeat=Math.max(1,Math.min(4,Math.floor(Number(patternFlag.tileRepeat)||1))),motifs=clothingPrintEmblems(patternFlag);
    const repaint=()=>{
      const onReady=()=>{repaint();if(texture)texture.needsUpdate=true;};
      if(!panels){drawPartyFlag(ctx,patternFlag,0,0,128,128,onReady,{border:false});return;}
      // Each panel has its own field. Only textile motifs continue onto sleeves.
      for(const [index,surface]of ['front','back','sleeves'].entries()){
        const emblems=motifs.filter(emblem=>surface==='sleeves'?patternFlag.repeated&&emblem.surface==='both':!emblem.surface||emblem.surface===surface||emblem.surface==='both');
        const flag={...patternFlag,skin:null,emblems,texts:[]},tiles=patternFlag.repeated?repeat:1,size=124/tiles;
        ctx.fillStyle=patternFlag.background;ctx.fillRect(index*128,0,128,128);
        for(let row=0;row<tiles;row++)for(let col=0;col<tiles;col++)drawPartyFlag(ctx,flag,index*128+2+col*size,2+row*size,size,size,onReady,{border:false,fitSymbols:true});
      }
    };
    repaint();
    texture=new this.THREE.CanvasTexture(canvas);texture.magFilter=this.THREE.NearestFilter;texture.minFilter=this.THREE.NearestFilter;texture.generateMipmaps=false;texture.colorSpace=this.THREE.SRGBColorSpace;
    if(!panels&&repeat>1&&this.THREE.RepeatWrapping!=null){texture.wrapS=this.THREE.RepeatWrapping;texture.wrapT=this.THREE.RepeatWrapping;texture.repeat?.set?.(repeat,repeat);}
    const material=(dress?this.enableDressMorph.bind(this):this.enableWeightMorph.bind(this))(new this.THREE.MeshLambertMaterial({color:0xffffff,map:texture,side:this.THREE.DoubleSide}));
    this.decorateClothingMaterial(material);this.printMaterials.set(key,material);return material;
  }
  artworkPrintMaterial(artPrint,dress=false){
    if(artPrint.garmentUV==='panels-v1')return this.photoPrintMaterial(artPrint,dress);
    const key=`artwork-print:${dress?'dress:':''}${artPrint.cacheKey||artPrint.artId}`;if(this.printMaterials.has(key))return this.printMaterials.get(key);if(typeof document==='undefined'||!this.THREE.CanvasTexture)return this.material;const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d',{willReadFrequently:!!artPrint.partyFlag}),ink='#352c27',color=/^#[0-9a-f]{6}$/i.test(artPrint.color)?artPrint.color:'#9b5944';ctx.fillStyle=artPrint.companyLogo?.background||'#eee2cc';ctx.fillRect(0,0,128,128);ctx.strokeStyle=ink;ctx.lineWidth=5;ctx.strokeRect(5,5,118,118);
    let texture;if(artPrint.partyFlag||artPrint.companyLogo){const repaint=()=>{drawPartyFlag(ctx,artPrint.partyFlag||artPrint.companyLogo,13,13,102,67,()=>{repaint();if(texture)texture.needsUpdate=true;});};repaint();ctx.fillStyle='#f7f0dc';ctx.fillRect(12,84,104,30);ctx.fillStyle=ink;ctx.font='bold 22px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(artPrint.companyLogo?artPrint.message:artPrint.partyNumber??''),64,99,96);}
    else{ctx.fillStyle=color;ctx.fillRect(21,15,86,65);ctx.fillStyle='rgba(255,255,255,.62)';ctx.beginPath();ctx.arc(64,47,22,0,Math.PI*2);ctx.fill();ctx.fillStyle=color;ctx.beginPath();if(artPrint.kind==='flags'){ctx.moveTo(38,31);ctx.lineTo(52,31);ctx.lineTo(45,52);ctx.closePath();ctx.moveTo(58,31);ctx.lineTo(72,31);ctx.lineTo(65,52);ctx.closePath();ctx.moveTo(78,31);ctx.lineTo(92,31);ctx.lineTo(85,52);ctx.closePath();}else if(['statue','monument'].includes(artPrint.kind)){ctx.rect(45,35,38,26);ctx.arc(64,28,10,0,Math.PI*2);}else{ctx.moveTo(39,57);ctx.lineTo(47,39);ctx.lineTo(56,54);ctx.lineTo(67,29);ctx.lineTo(79,55);ctx.lineTo(89,43);ctx.lineTo(96,59);ctx.closePath();}ctx.fill();ctx.fillStyle=ink;ctx.font='bold 11px sans-serif';ctx.textAlign='center';const words=String(artPrint.message||'ARTE').split(/\s+/);let lines=[],line='';for(const word of words){if(line&&ctx.measureText(`${line} ${word}`).width>112){lines.push(line);line=word;}else line=line?`${line} ${word}`:word;}if(line)lines.push(line);for(let i=0;i<Math.min(3,lines.length);i++)ctx.fillText(lines[i],64,91+i*12,112);}
    texture??=new this.THREE.CanvasTexture(canvas);texture.magFilter=this.THREE.NearestFilter;texture.minFilter=this.THREE.NearestFilter;texture.generateMipmaps=false;texture.colorSpace=this.THREE.SRGBColorSpace;const material=(dress?this.enableDressMorph.bind(this):this.enableWeightMorph.bind(this))(new this.THREE.MeshLambertMaterial({color:0xffffff,map:texture,side:this.THREE.DoubleSide}));this.decorateClothingMaterial(material);this.printMaterials.set(key,material);return material;
  }
  resolveClothingPhoto(artPrint,onReady=null){
    if(artPrint.picture?.kind==='candidate'){
      const host=this.clothingPhotoHost,data=artPrint.picture.data;
      if(!host||!data)return {canvas:null,version:0};
      // The saved nomination supplies the appearance even after the election
      // or the citizen changes. Share the world's portrait rendering budget.
      const key=campaignPortraitKey(data),canvas=campaignPortrait(host,this.THREE,data);
      (host.campaignPreviewKeys??=new Set()).add(key);
      return {canvas,version:host.campaignPortraits?.get(key)?.version||0};
    }
    const canvas=clothingPhotoImage(artPrint.picture?.photo,onReady);
    return {canvas,version:canvas?1:0};
  }
  photoPrintMaterial(artPrint,dress=false){
    // Serial identifiers can repeat after loading another city. The saved
    // pixels, layout and nomination are all part of the material identity.
    const {artId,cacheKey,printedAt,...content}=artPrint;
    const key=`clothing-photo:${dress?'dress:':''}${JSON.stringify(content)}`;
    if(this.printMaterials.has(key))return this.printMaterials.get(key);
    if(typeof document==='undefined'||!this.THREE.CanvasTexture)return this.material;
    const canvas=document.createElement('canvas');canvas.width=384;canvas.height=128;
    const ctx=canvas.getContext('2d',{willReadFrequently:true}),texture=new this.THREE.CanvasTexture(canvas);
    texture.magFilter=this.THREE.NearestFilter;texture.minFilter=this.THREE.NearestFilter;texture.generateMipmaps=false;texture.colorSpace=this.THREE.SRGBColorSpace;
    const entry={artPrint,source:undefined,version:undefined,refresh:null};
    entry.refresh=()=>{
      const resolved=this.resolveClothingPhoto(artPrint,entry.refresh)||{},source=resolved.canvas||null,version=resolved.version||0;
      if(entry.source===source&&entry.version===version)return false;
      entry.source=source;entry.version=version;
      for(const [index,surface]of ['front','back','sleeves'].entries()){
        // Match the UV gutter of the symbolic garment atlas.
        ctx.fillStyle=artPrint.background||artPrint.partyFlag?.background||'#f3eee3';ctx.fillRect(index*128,0,128,128);
        drawClothingPhotoPanel(ctx,artPrint,surface,index*128+2,2,124,124,source);
      }
      texture.needsUpdate=true;return true;
    };
    const material=(dress?this.enableDressMorph.bind(this):this.enableWeightMorph.bind(this))(new this.THREE.MeshLambertMaterial({color:0xffffff,map:texture,side:this.THREE.DoubleSide}));
    material.userData??={};material.userData.clothingPhoto=entry;
    this.decorateClothingMaterial(material);this.printMaterials.set(key,material);entry.refresh();
    (this._activeClothingPhotos??=new Set()).add(entry);return material;
  }
  refreshClothingPhotos(){
    for(const entry of this._activeClothingPhotos||[])entry.refresh();
  }
  tropicalPrintMaterial(dress=false){
    const cacheKey=dress?'dressPrintAtlasMaterial':'printAtlasMaterial';if(this[cacheKey])return this[cacheKey];
    if(typeof document==='undefined'||!this.THREE.CanvasTexture)return this.material;
    const tileSize=128,canvas=document.createElement('canvas');canvas.width=tileSize*TROPICAL_PRINTS.length;canvas.height=tileSize;
    const ctx=canvas.getContext('2d');
    for(let i=0;i<TROPICAL_PRINTS.length;i++){
      const id=TROPICAL_PRINTS[i],source=this.legacyPrintedMaterial('camisa estampada','#ffffff',id).map.image;
      const tile=document.createElement('canvas');tile.width=tile.height=tileSize;const tileCtx=tile.getContext('2d');tileCtx.drawImage(source,0,0);
      const image=tileCtx.getImageData(0,0,tileSize,tileSize),pixels=image.data;
      for(let p=0;p<pixels.length;p+=4){const alpha=255-Math.min(pixels[p],pixels[p+1],pixels[p+2]);if(alpha<12){pixels[p+3]=0;continue;}pixels[p]=Math.min(255,Math.round(pixels[p]*255/alpha));pixels[p+1]=Math.min(255,Math.round(pixels[p+1]*255/alpha));pixels[p+2]=Math.min(255,Math.round(pixels[p+2]*255/alpha));pixels[p+3]=alpha;}
      tileCtx.putImageData(image,0,0);ctx.drawImage(tile,i*tileSize,0);
    }
    for(const id of TROPICAL_PRINTS){const key=`camisa estampada:#ffffff:${id}`,temporary=this.printMaterials.get(key);if(temporary){temporary.map?.dispose();temporary.dispose();this.printMaterials.delete(key);}}
    const texture=new this.THREE.CanvasTexture(canvas);texture.magFilter=this.THREE.NearestFilter;texture.minFilter=this.THREE.NearestFilter;texture.generateMipmaps=false;texture.colorSpace=this.THREE.SRGBColorSpace;
    const material=(dress?this.enableDressMorph.bind(this):this.enableWeightMorph.bind(this))(new this.THREE.MeshLambertMaterial({color:0xffffff,map:texture,side:this.THREE.DoubleSide})),baseCompile=material.onBeforeCompile,baseCacheKey=material.customProgramCacheKey;
    material.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying float vCitizenPattern;');
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCitizenPattern = instanceFat.y;');
      baseCompile(shader);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying float vCitizenPattern;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#ifdef USE_MAP\n  vec2 patternUv = vec2((mod(floor(vCitizenPattern + 0.5), 6.0) + fract(vMapUv.x * 2.0)) / 6.0, fract(vMapUv.y * 2.0));\n  vec4 tropicalPattern = texture2D(map, patternUv);\n  diffuseColor.rgb = mix(diffuseColor.rgb, tropicalPattern.rgb * vColor, tropicalPattern.a);\n#endif');
    };
    material.customProgramCacheKey=()=>`${baseCacheKey()}:citizen-print-atlas-2`;
    this.decorateClothingMaterial(material);this[cacheKey]=material;return material;
  }
  legacyPrintedMaterial(piece,baseColor='#ffffff',printId='hibisco'){
    const baseHex=typeof baseColor==='number'?`#${baseColor.toString(16).padStart(6,'0')}`:typeof baseColor==='string'&&/^#[0-9a-f]{6}$/i.test(baseColor)?baseColor:'#ffffff',patternId=TROPICAL_PRINTS.includes(printId)?printId:'hibisco',key=`${piece}:${baseHex}:${patternId}`;
    if(this.printMaterials.has(key))return this.printMaterials.get(key);
    if(typeof document==='undefined'||!this.THREE.CanvasTexture)return this.material;
    const social=piece==='camisa social',canvas=document.createElement('canvas');canvas.height=128;canvas.width=social?384:128;const ctx=canvas.getContext('2d'),rgb=[1,3,5].map(i=>parseInt(baseHex.slice(i,i+2),16)),luminance=(rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722)/255,ink=luminance>.5?'#17495c':'#f7edce',leaf=luminance>.5?'#17633f':'#66d99a',leafLight=luminance>.5?'#2e9862':'#a4efb9',coral=luminance>.5?'#cf365f':'#ff7585',sun=luminance>.5?'#efb932':'#ffe26b',lagoon=luminance>.5?'#168a91':'#65e0d3';ctx.fillStyle=baseHex;ctx.fillRect(0,0,canvas.width,128);
    const flower=(x,y,r,petal=coral,center=sun)=>{ctx.fillStyle=petal;for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ctx.beginPath();ctx.ellipse(x+Math.cos(a)*r*.64,y+Math.sin(a)*r*.64,r*.38,r*.7,a,0,Math.PI*2);ctx.fill();}ctx.fillStyle=center;ctx.beginPath();ctx.arc(x,y,r*.27,0,Math.PI*2);ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=Math.max(1,r*.1);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+r*.58,y-r*.18);ctx.stroke();ctx.fillStyle=sun;ctx.beginPath();ctx.arc(x+r*.62,y-r*.2,r*.11,0,Math.PI*2);ctx.fill();};
    const tropicalLeaf=(x,y,length,angle,color=leaf)=>{ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(length*.45,-length*.18,length,0);ctx.quadraticCurveTo(length*.48,length*.22,0,0);ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(length*.48,length*.02,length,0);ctx.stroke();ctx.restore();};
    const palm=(x,y,scale=1,angle=0)=>{ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.strokeStyle=leafLight;ctx.lineWidth=3*scale;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(10*scale,-15*scale,2*scale,-48*scale);ctx.stroke();for(let side of [-1,1])for(let i=0;i<5;i++){const t=i/5,px=2*scale+side*t*5*scale,py=-8*scale-t*39*scale;ctx.strokeStyle=i%2?leaf:leafLight;ctx.lineWidth=2*scale;ctx.beginPath();ctx.moveTo(px,py);ctx.quadraticCurveTo(px+side*12*scale,py-3*scale,px+side*25*scale,py+side*5*scale);ctx.stroke();}ctx.restore();};
    const pineapple=(x,y,scale=1)=>{ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.fillStyle=sun;ctx.beginPath();ctx.ellipse(0,6,11,17,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=2;for(let d=-10;d<=10;d+=8){ctx.beginPath();ctx.moveTo(d,-6);ctx.lineTo(d+8,18);ctx.stroke();}for(let d=-10;d<=10;d+=10){ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(d,-23);ctx.lineTo(4,-9);ctx.fillStyle=leaf;ctx.fill();}ctx.restore();};
    if(social){
      ctx.fillStyle='#374052';ctx.beginPath();ctx.moveTo(56,16);ctx.lineTo(72,16);ctx.lineTo(70,34);ctx.lineTo(78,86);ctx.lineTo(64,114);ctx.lineTo(50,86);ctx.lineTo(58,34);ctx.closePath();ctx.fill();
      ctx.strokeStyle='#a8a39a';ctx.lineWidth=3;ctx.strokeRect(83,41,15,20);
    }else if(patternId==='ondas-caribenhas'){
      for(let row=-1;row<6;row++){const y=row*27;for(const [color,phase]of [[lagoon,0],[ink,9],[leafLight,18]]){ctx.strokeStyle=color;ctx.lineWidth=8;ctx.beginPath();for(let x=-8;x<=136;x+=4){const py=y+phase+Math.sin((x+row*11)/18)*8;if(x===-8)ctx.moveTo(x,py);else ctx.lineTo(x,py);}ctx.stroke();}}
      for(const x of [22,86]){ctx.fillStyle=sun;ctx.beginPath();ctx.arc(x,30+(x%3)*14,8,0,Math.PI*2);ctx.fill();}
    }else if(patternId==='palmeiras'){
      palm(28,60,.82,-.14);palm(95,127,.9,Math.PI);palm(112,31,.62,.65);tropicalLeaf(13,105,34,-.35,leaf);tropicalLeaf(66,67,30,.5,leafLight);
    }else if(patternId==='folhagem'){
      for(let row=0;row<3;row++)for(let col=0;col<3;col++){const x=col*54+12+(row%2)*20,y=row*52+12;tropicalLeaf(x,y,37,-.65+(col%2)*.5,(row+col)%2?leaf:leafLight);tropicalLeaf(x+15,y+17,32,.7,leaf);ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+22,y-15);ctx.stroke();if((row+col)%2===0){ctx.fillStyle=coral;ctx.beginPath();ctx.arc(x+28,y+25,4,0,Math.PI*2);ctx.fill();}}
    }else if(patternId==='frutas-tropicais'){
      pineapple(30,40,.92);pineapple(99,108,.76);for(const [x,y,scale]of [[91,38,.8],[37,104,.75],[99,72,.56]]){ctx.fillStyle=coral;ctx.beginPath();ctx.ellipse(x,y,12*scale,18*scale,-.5,0,Math.PI*2);ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y-13*scale);ctx.quadraticCurveTo(x+9*scale,y-26*scale,x+17*scale,y-20*scale);ctx.stroke();tropicalLeaf(x+5*scale,y-16*scale,15*scale,-.5,leafLight);}
    }else if(patternId==='flores-miudas'){
      for(let y=12,row=0;y<136;y+=30,row++)for(let x=10+(row%2)*15;x<136;x+=30){flower(x,y,8,(row%2)?coral:sun,(x+y)%2?ink:leafLight);tropicalLeaf(x+7,y+12,13,.7,leaf);}
    }else{
      for(let y=24,row=0;y<152;y+=64,row++)for(let x=28+(row%2)*37;x<152;x+=72){flower(x,y,22,coral,sun);tropicalLeaf(x-28,y+22,29,-.8,leaf);tropicalLeaf(x+27,y+24,25,.55,leafLight);}
    }
    const texture=new this.THREE.CanvasTexture(canvas);texture.wrapS=this.THREE.ClampToEdgeWrapping;texture.wrapT=this.THREE.ClampToEdgeWrapping;texture.magFilter=this.THREE.NearestFilter;texture.minFilter=this.THREE.NearestFilter;texture.generateMipmaps=false;texture.colorSpace=this.THREE.SRGBColorSpace;
    const material=this.enableWeightMorph(new this.THREE.MeshLambertMaterial({color:0xffffff,map:texture,side:this.THREE.DoubleSide}));this.decorateClothingMaterial(material);this.printMaterials.set(key,material);return material;
  }
  async load(){
    if(!this.fetchAsset)throw Error('Carregamento de OBJ indisponível');
    const initialClips=Object.entries(CITIZEN_MODEL_FRAMES).filter(([clip])=>!this.lazySecondaryClips||CORE_CITIZEN_CLIPS.has(clip));
    const entries=await Promise.all(initialClips.flatMap(([clip,frames])=>frames.map(async frame=>{
      const response=await this.fetchAsset(new URL(`${clip}/${frame}.obj`,this.baseURL));if(!response.ok)throw Error(`Falha em ${clip}/${frame}.obj (${response.status})`);
      return {key:`${clip}:${frame}`,clip,data:parseCitizenOBJ(await response.text())};
    })));
    // All cleaned exports preserve the anatomical face order. One face set per
    // garment follows the chest, thighs, hands and feet through every pose.
    for(const {key,data} of entries)if(data.triangles!==CITIZEN_BODY_FACE_COUNT)throw Error(`Topologia de roupa incompatível em ${key}: ${data.triangles} faces`);
    const masks=Object.fromEntries(RENDERED_GARMENTS.map(piece=>[piece,garmentSurface(CITIZEN_BODY_FACE_COUNT,piece)]));
    const idleIdx=entries.findIndex(e=>e.key==='idle:0');if(idleIdx>0){const [idleEntry]=entries.splice(idleIdx,1);entries.unshift(idleEntry);}
    const idle=entries[0].data.bounds,height=idle.max[1]-idle.min[1];if(!(height>0))throw Error('Modelo sem altura');
    const origin=[(idle.min[0]+idle.max[0])/2,Math.min(...entries.map(e=>e.data.bounds.min[1])),(idle.min[2]+idle.max[2])/2],factor=1.05/height;
    let idleBodyPos=null;
    const attachCanonicalBodyPos=(geometry,pos,ref=null)=>{const src=ref&&ref.length===pos.length?ref:pos;geometry.setAttribute('citizenBodyPos',new this.THREE.Float32BufferAttribute(src,3));return geometry;};
    const attachElevatedBodyPos=(geometry,yShift=0.92)=>{const pos=geometry.attributes.position.array,elev=new Float32Array(pos.length);elev.set(pos);for(let i=1;i<elev.length;i+=3)elev[i]+=yShift;geometry.setAttribute('citizenBodyPos',new this.THREE.Float32BufferAttribute(elev,3));return geometry;};
    this._loadContext={masks,origin,factor,idleBodyPos:null};
    for(let idx=0;idx<entries.length;idx++){
      const {key,clip,data}=entries[idx];
      this._processLoadedFrame(key,data,masks,origin,factor,attachCanonicalBodyPos,attachElevatedBodyPos);
      this._loadedClips.add(clip);
      if(this.lazySecondaryClips&&idx>0&&idx%4===0)await yieldFrame();
    }
    this.ready=true;
    if(this.lazySecondaryClips){
      for(const walkClip of PRELOAD_WALK_CLIPS)this.ensureClipLoaded(walkClip);
    }
    return true;
  }
  ensureClipLoaded(clip){
    if(!this.ready||!this.fetchAsset||!this._loadContext||this._loadedClips.has(clip)||this._loadingClips.has(clip))return;
    const frames=CITIZEN_MODEL_FRAMES[clip];if(!frames?.length)return;
    this._loadingClips.add(clip);
    const {masks,origin,factor}=this._loadContext;
    const attachCanonicalBodyPos=(geometry,pos,ref=null)=>{const src=ref&&ref.length===pos.length?ref:pos;geometry.setAttribute('citizenBodyPos',new this.THREE.Float32BufferAttribute(src,3));return geometry;};
    const attachElevatedBodyPos=(geometry,yShift=0.92)=>{const pos=geometry.attributes.position.array,elev=new Float32Array(pos.length);elev.set(pos);for(let i=1;i<elev.length;i+=3)elev[i]+=yShift;geometry.setAttribute('citizenBodyPos',new this.THREE.Float32BufferAttribute(elev,3));return geometry;};
    const fetched=Promise.all(frames.map(async frame=>{
      const response=await this.fetchAsset(new URL(`${clip}/${frame}.obj`,this.baseURL));if(!response.ok)throw Error(`Falha em ${clip}/${frame}.obj (${response.status})`);
      return {key:`${clip}:${frame}`,data:parseCitizenOBJ(await response.text())};
    }));
    this._clipChain=this._clipChain.then(async()=>{
      const entries=await fetched;
      for(const {key,data}of entries){
        if(data.triangles!==CITIZEN_BODY_FACE_COUNT)continue;
        this._processLoadedFrame(key,data,masks,origin,factor,attachCanonicalBodyPos,attachElevatedBodyPos);
        if(this.lazySecondaryClips)await yieldFrame();
      }
      this._loadedClips.add(clip);
    }).catch(()=>{}).finally(()=>this._loadingClips.delete(clip));
  }
  portraitSource(clip,frame){
    const key=`${clip}:${frame}`,outfit=this.outfits.get(`${key}:camisa estampada`);
    if(outfit)return {outfit,headFrame:this.hair.frames.get(key)};
    const source=this.portraitSources.get(key);
    if(source){this.portraitSources.delete(key);this.portraitSources.set(key,source);}
    return source;
  }
  ensurePortraitPoseLoaded(clip,frame){
    const key=`${clip}:${frame}`;
    if(!this.ready||!this.fetchAsset||!this._loadContext||!CITIZEN_MODEL_FRAMES[clip]?.includes(frame)||this.portraitSource(clip,frame)||this._loadingPortraits.has(key)||this._loadingPortraits.size>=PORTRAIT_QUEUE_LIMIT||(this._portraitRetryAfter.get(key)||0)>performance.now())return;
    this._loadingPortraits.add(key);
    // Fetch and prepare one photographic pose at a time. Never warm an animation
    // clip, its other clothes, or citizen batches on behalf of a photograph.
    this._portraitChain=this._portraitChain.then(async()=>{
      await yieldFrame();
      if(this.portraitSource(clip,frame))return;
      const response=await this.fetchAsset(new URL(`${clip}/${frame}.obj`,this.baseURL));
      if(!response.ok)throw Error(`Falha em ${clip}/${frame}.obj (${response.status})`);
      const data=parseCitizenOBJ(await response.text());
      if(data.triangles!==CITIZEN_BODY_FACE_COUNT)throw Error(`Topologia de retrato incompatível em ${key}`);
      await yieldFrame();
      const source=await this._preparePortraitSource(data,clip);
      this._portraitRetryAfter.delete(key);
      this.portraitSources.set(key,source);
      while(this.portraitSources.size>PORTRAIT_SOURCE_LIMIT){
        const oldest=this.portraitSources.keys().next().value,retired=this.portraitSources.get(oldest);
        retired.outfit.body.dispose?.();retired.outfit.clothes.dispose?.();this.portraitSources.delete(oldest);
      }
    // A missing asset must not refill every queue slot ahead of healthy poses.
    // Retry on a later visible request; no timer keeps an unused pose alive.
    }).catch(()=>{this._portraitRetryAfter.set(key,performance.now()+PORTRAIT_RETRY_DELAY);}).finally(()=>this._loadingPortraits.delete(key));
  }
  async _preparePortraitSource(data,clip){
    const {origin,factor}=this._loadContext,positions=data.positions;
    for(let i=0;i<positions.length;i++)positions[i]=(positions[i]-origin[i%3])*factor;
    if(clip==='carregar'||clip==='carregar_parado')fitCarryPose(data);
    const morphVertex=clip==='carregar'||clip==='carregar_parado'?createCarryWeightMorph(data):createPoseWeightMorph(data),headFrame=citizenHairFrame(data,morphVertex);
    data.normals=smoothCitizenNormals(positions,data.normals).normals;
    const cut=independentGarmentCut(data,fittedTopSurface(data,'camisa estampada',morphVertex)),{parts}=cut;
    const geometry=(positions,normals,withUV=false,attributes=null)=>{
      const g=new this.THREE.BufferGeometry(),morph=new Float32Array(positions.length);
      if(!attributes)for(let i=0;i<positions.length;i+=3)morph.set(morphVertex([positions[i],positions[i+1],positions[i+2]]),i);
      g.setAttribute('position',new this.THREE.Float32BufferAttribute(positions,3));
      g.setAttribute('normal',new this.THREE.Float32BufferAttribute(normals,3));
      if(attributes)for(const [name,array]of Object.entries(attributes))g.setAttribute(name,new this.THREE.Float32BufferAttribute(array,3));
      else g.setAttribute('weightMorph',new this.THREE.Float32BufferAttribute(morph,3));
      if(withUV){
        let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
        for(let i=0;i<positions.length;i+=3){minX=Math.min(minX,positions[i]);maxX=Math.max(maxX,positions[i]);minY=Math.min(minY,positions[i+1]);maxY=Math.max(maxY,positions[i+1]);}
        const width=Math.max(.001,maxX-minX),height=Math.max(.001,maxY-minY),uv=new Float32Array(positions.length/3*2);
        for(let i=0,j=0;i<positions.length;i+=3){uv[j++]=(positions[i]-minX)/width;uv[j++]=(positions[i+1]-minY)/height;}
        g.setAttribute('uv',new this.THREE.Float32BufferAttribute(uv,2));
      }
      g.computeBoundingSphere();return g;
    };
    await yieldFrame();
    const body=geometry(parts.body,parts.bodyNormals);
    await yieldFrame();
    const clothes=geometry(parts.clothes,parts.clothesNormals,true,cut.attributes);
    return {outfit:{body,clothes},headFrame};
  }
  _processLoadedFrame(key,data,masks,origin,factor,attachCanonicalBodyPos,attachElevatedBodyPos){
    {const positions=data.positions;for(let i=0;i<positions.length;i++)positions[i]=(positions[i]-origin[i%3])*factor;
      if(key==='idle:0')this._loadContext.idleBodyPos=new Float32Array(positions);
      const idleBodyPos=this._loadContext.idleBodyPos;
      if(key.startsWith('carregar:')||key.startsWith('carregar_parado:'))fitCarryPose(data);
      const morphVertex=key.startsWith('carregar:')||key.startsWith('carregar_parado:')?createCarryWeightMorph(data):createPoseWeightMorph(data);
      if(key==='sentado_no_banco:0'){
        // The shared pelvic faces retain the seat contact in every body size.
        // Measure after normalization, whose origin also depends on lazy loading.
        let at=9*9;
        for(const face of [9,10,132,133])for(let corner=0;corner<3;corner++){const i=face*9+corner*3;if(positions[i+1]<positions[at+1])at=i;}
        const point=Array.from(positions.subarray(at,at+3));
        this.benchSeatAnchor={y:point[1],morphY:morphVertex(point)[1]};
      }
      this.hair.setFrame(key,data,morphVertex);
      const attachment=citizenHeadAttachment(data);
      const attachPt=attachment.position;
      let bestDist=Infinity,bestDelta=[0,0,0];
      for(let i=0;i<positions.length;i+=3){const dx=positions[i]-attachPt.x,dy=positions[i+1]-attachPt.y,dz=positions[i+2]-attachPt.z,d2=dx*dx+dy*dy+dz*dz;if(d2<bestDist){bestDist=d2;bestDelta=morphVertex([positions[i],positions[i+1],positions[i+2]]);}}
      attachment.morphDelta=bestDelta;
      this.headAttachments.set(key,attachment);
      data.normals=smoothCitizenNormals(positions,data.normals).normals;
      // Garments select original triangles. Their raw displacements and normal
      // derivatives match the body's, but smoothing depends on the cut edges.
      const bodyMorph = computeWeightMorphAttributes(positions, morphVertex);
      const morphForFaces = faces => ({
        weightMorph: copyFaceAttribute(bodyMorph.weightMorph, faces),
        weightNormalLinear: copyFaceAttribute(bodyMorph.weightNormalLinear, faces),
        weightNormalQuadratic: copyFaceAttribute(bodyMorph.weightNormalQuadratic, faces)
      });
      const attachWeightMorph=(geometry,pos,norm,faces)=>{
        const attrs=faces ? morphForFaces(faces) : bodyMorph;
        const smoothed=smoothCitizenNormals(pos,norm,[attrs.weightNormalLinear,attrs.weightNormalQuadratic]);
        geometry.setAttribute('weightMorph',new this.THREE.Float32BufferAttribute(attrs.weightMorph,3));
        geometry.setAttribute('weightNormalLinear',new this.THREE.Float32BufferAttribute(smoothed.derivatives[0],3));
        geometry.setAttribute('weightNormalQuadratic',new this.THREE.Float32BufferAttribute(smoothed.derivatives[1],3));
      };
      const geometry=new this.THREE.BufferGeometry();geometry.setAttribute('position',new this.THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('normal',new this.THREE.Float32BufferAttribute(data.normals,3));attachCanonicalBodyPos(geometry,positions,idleBodyPos);attachWeightMorph(geometry,positions,data.normals);geometry.computeBoundingSphere();this.frames.set(key,geometry);
      const skirtCuts={};
      for(const piece of SKIRT_PIECES){
        const surface=fittedSkirtSurface(data,piece,morphVertex),mask=surface.bodyMask,parts=splitGarmentSurface(data,mask);
        const smooth=smoothCitizenNormals(surface.positions,surface.normals,[surface.normalLinear,surface.normalQuadratic]);
        surface.normals=smooth.normals;[surface.normalLinear,surface.normalQuadratic]=smooth.derivatives;
        parts.clothes=surface.positions;parts.clothesNormals=surface.normals;skirtCuts[piece]={mask,parts,surface};
      }
      const dressCuts={};
      for(const piece of ['vestido','vestido solto']){
        const surface=fittedDressSurface(data,piece,morphVertex),parts=splitGarmentSurface(data,surface.bodyMask);
        const smooth=smoothCitizenNormals(surface.positions,surface.normals,[surface.normalLinear,surface.normalQuadratic]);
        parts.clothes=surface.positions;parts.clothesNormals=smooth.normals;
        const attributes={weightMorph:surface.morphDeltas,weightNormalLinear:smooth.derivatives[0],weightNormalQuadratic:smooth.derivatives[1],skirtMorph:surface.morphDeltas,skirtNormalLinear:smooth.derivatives[0],skirtNormalQuadratic:smooth.derivatives[1]};
        dressCuts[piece]={parts,attributes,printRegions:surface.printRegions};
      }
      dressCuts['vestido estampado']=dressCuts.vestido;
      const trouserCuts={};
      for(const piece of TROUSER_PIECES)trouserCuts[piece]=independentGarmentCut(data,fittedTrouserSurface(data,piece,morphVertex));
      const topCuts=new Map();
      const topCutFor=(piece,tuckedMask=null)=>{
        const family=piece==='camisa estampada'?'camisa':piece;
        // Supported lower cuts cover the pelvis and leave the same top
        // panels exposed; printed fabric preserves its family's geometry.
        const signature=`${family}:${tuckedMask?'tucked':'full'}`;
        if(!topCuts.has(signature))topCuts.set(signature,independentGarmentCut(data,fittedTopSurface(data,family,morphVertex,{tuckedMask})));
        return topCuts.get(signature);
      };
      // Different garment styles often use the same anatomical cut. Within
      // this pose, those face indices also select identical normals, morphs
      // and canonical coordinates. Share the source geometry; instance
      // attributes are still installed on separate batch geometries by instancedGeometry.
      const garmentGeometries=new Map(),independentGeometries=new WeakMap();
      const makeGarmentGeometry = (positions, normals, {faces, attributes, reference, withUV, hideBack,printRegions}) => {
        let cache=garmentGeometries;
        if(attributes){if(!independentGeometries.has(attributes))independentGeometries.set(attributes,new Map());cache=independentGeometries.get(attributes);}
        const cacheKey=attributes?`${withUV?1:0}:${hideBack?1:0}`:faces?`${withUV?1:0}:${hideBack?1:0}:${faces.join(',')}`:null;
        if(cacheKey!==null&&cache.has(cacheKey))return cache.get(cacheKey);
        const geometry = new this.THREE.BufferGeometry();
        geometry.setAttribute('position', new this.THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('normal', new this.THREE.Float32BufferAttribute(normals, 3));
        attachCanonicalBodyPos(geometry, positions, reference?.attributes.position.array);
        if(printRegions)(geometry.userData??={}).clothingPrintRegions=reference?.userData?.clothingPrintRegions||printRegions;
        if (withUV&&printRegions?.length===positions.length/9) {
          geometry.setAttribute('uv',new this.THREE.Float32BufferAttribute(clothingPanelUV(geometry),2));
        } else if (withUV) {
          let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
          for (let i = 0; i < positions.length; i += 3) {
            minX = Math.min(minX, positions[i]); maxX = Math.max(maxX, positions[i]);
            minY = Math.min(minY, positions[i+1]); maxY = Math.max(maxY, positions[i+1]);
          }
          const width = Math.max(.001, maxX-minX), height = Math.max(.001, maxY-minY);
          const uv = new Float32Array(positions.length / 3 * 2);
          for (let i = 0, j = 0; i < positions.length; i += 3) {
            uv[j++] = hideBack && normals[i+2] < -.25 ? 2 : (positions[i]-minX) / width;
            uv[j++] = (positions[i+1]-minY) / height;
          }
          geometry.setAttribute('uv', new this.THREE.Float32BufferAttribute(uv, 2));
        }
        if (attributes) {
          for (const [name, array] of Object.entries(attributes)) {
            geometry.setAttribute(name, new this.THREE.Float32BufferAttribute(array, 3));
          }
        } else if (faces) {
          attachWeightMorph(geometry, positions, normals, faces);
        }
        geometry.computeBoundingSphere();
        if(cacheKey!==null)cache.set(cacheKey,geometry);
        return geometry;
      };
      for(const piece of RENDERED_GARMENTS){
        const independent=TOP_PIECES.has(piece)?topCutFor(piece):trouserCuts[piece];
        let parts;
        if(independent)parts=independent.parts;
        else if(SKIRT_PIECES.has(piece))parts=skirtCuts[piece].parts;
        else if(DRESS_PIECES.has(piece))parts=dressCuts[piece].parts;
        else parts=splitGarmentSurface(data,masks[piece]);
        const idleOutfit=key==='idle:0'?null:this.outfits.get(`idle:0:${piece}`);
        const printed=PRINTED_GARMENTS.has(piece);
        const garmentMaterial=printed?this.printedMaterial(piece):DRESS_PIECES.has(piece)?this.dressMaterial:SKIRT_PIECES.has(piece)?this.skirtMaterial:this.clothingMaterial;
        const outfit = {
          body: makeGarmentGeometry(parts.body, parts.bodyNormals, {faces: parts.bodyFaces, reference: idleOutfit?.body}),
          clothes: makeGarmentGeometry(parts.clothes, parts.clothesNormals, {
            withUV: printed || piece === 'macacão' || piece === 'vestido solto', hideBack: piece === 'camisa social',
            printRegions:independent?.printRegions||dressCuts[piece]?.printRegions,
            attributes: independent?.attributes || (DRESS_PIECES.has(piece) ? dressCuts[piece].attributes : null),
            faces: SKIRT_PIECES.has(piece) ? null : parts.clothesFaces, reference: idleOutfit?.clothes
          }),
          material: garmentMaterial
        };
        if(SKIRT_PIECES.has(piece)){
          const surface=skirtCuts[piece].surface;
          outfit.clothes.setAttribute('skirtMorph',new this.THREE.Float32BufferAttribute(surface.morphDeltas,3));
          outfit.clothes.setAttribute('skirtNormalLinear',new this.THREE.Float32BufferAttribute(surface.normalLinear,3));
          outfit.clothes.setAttribute('skirtNormalQuadratic',new this.THREE.Float32BufferAttribute(surface.normalQuadratic,3));
        }
        if(['camisa','camisa social','camisa estampada','camiseta','regata','terno','casaco','trapos'].includes(piece))for(const lowerPiece of ['saia','saia longa','calça']){
          const lowerCut=skirtCuts[lowerPiece]||trouserCuts[lowerPiece],topCut=TOP_PIECES.has(piece)?topCutFor(piece,lowerCut.mask):null;
          const union=new Uint8Array(lowerCut.mask.length),tucked=new Uint8Array(union.length),upperMask=topCut?.mask||masks[piece];
          for(let i=0;i<union.length;i++){union[i]=Number(lowerCut.mask[i]||upperMask[i]);tucked[i]=Number(upperMask[i]&&!lowerCut.mask[i]);}
          const combined=splitGarmentSurface(data,union),top=topCut?.parts||splitGarmentSurface(data,tucked);
          const suffix=lowerPiece==='saia'?'Saia':lowerPiece==='saia longa'?'SaiaLonga':'Trousers',bodyKey=`bodyWith${suffix}`,clothesKey=`clothesWith${suffix}`;
          outfit[bodyKey] = makeGarmentGeometry(combined.body, combined.bodyNormals, {
            faces: combined.bodyFaces, reference: idleOutfit?.[bodyKey]
          });
          outfit[clothesKey] = makeGarmentGeometry(top.clothes, top.clothesNormals, {
            withUV: printed, hideBack: piece === 'camisa social', printRegions:topCut?.printRegions,attributes:topCut?.attributes,faces: top.clothesFaces, reference: idleOutfit?.[clothesKey]
          });
        }
        this.outfits.set(`${key}:${piece}`,outfit);
        if(LOWER_PIECES.has(piece)||HAND_PIECES.has(piece))this.headwear.set(`${key}:${piece}`,outfit.clothes);
      }
      for(const piece of HEADWEAR_PIECES){
        this.headwearAnchors.set(`${key}:${piece}`,attachment.position);
        if(!this.headwear.has(`static:${piece}`)){
          const part=headwearSurface(data,piece),g=new this.THREE.BufferGeometry();
          g.setAttribute('position',new this.THREE.Float32BufferAttribute(part.positions,3));g.setAttribute('normal',new this.THREE.Float32BufferAttribute(part.normals,3));attachElevatedBodyPos(g,0.92);g.computeBoundingSphere();this.headwear.set(`static:${piece}`,g);
        }
      }
      if(key.startsWith('carregar:')||key.startsWith('carregar_parado:')){this.carryAnchors.set(key,carryBoxAnchor(data,morphVertex));if(!this.headwear.has('static:carry-box'))this.headwear.set('static:carry-box',attachElevatedBodyPos(carryBoxGeometry(this.THREE),0.55));}
      const toolKind=TOOL_CLIPS[key.split(':')[0]];
      if(toolKind){this.carryAnchors.set(key,toolAnchor(data,toolKind));if(!this.headwear.has(`static:tool:${toolKind}`))this.headwear.set(`static:tool:${toolKind}`,attachElevatedBodyPos(toolPropGeometry(this.THREE,toolKind),0.55));}
    }
  }
  citizenDirtVisual(c,garmentDirt=0){
    return dirtVisual(c,garmentDirt);
  }
  begin(dt=0,speed=1,simTick=null){this._activeClothingPhotos?.clear();this.hair.begin();this.frameToken++;this.animationPaused=speed<=0;this.frameDelta=Math.max(0,Math.min(.1,dt));this.clock+=this.frameDelta*Math.max(0,Math.min(2,speed));this.campaignFlagTime=Number.isFinite(simTick)?Math.floor(simTick/20)*.1:Math.floor(this.clock*3)/10;this.activeCampaignFlags.clear();this.flyCount=0;if(this.flyMesh){this.flyMesh.count=0;this.flyMesh.visible=false;}this.swimFoamCount=0;if(this.swimFoamMesh){this.swimFoamMesh.count=0;this.swimFoamMesh.visible=false;}for(const batch of this.activeBatches){batch.count=0;if(batch.mesh){batch.mesh.count=0;batch.mesh.visible=false;}if(batch.clothingMesh){batch.clothingMesh.count=0;batch.clothingMesh.visible=false;}}this.activeBatches.clear();for(const batch of this.activeHeadwearBatches){batch.count=0;if(batch.mesh){batch.mesh.count=0;batch.mesh.visible=false;}}this.activeHeadwearBatches.clear();}
  add(entity,surfaceH,{hidden=false,dimmed=false,perspective=false,smoothMovement=false,vehicleAngle=null,visualOffset=null,indoorBounds=null,activeCampaignElectionId=null,activeCampaignStatus=null,inWater=undefined,waterSurfaceY=null,waterBedY=null,outline=null,mobileMode=false}={}){
    if(!this.ready)return false;
    const c=entity.properties.citizen;if(!c)return false;
    if(hidden)return true;
    const location=c._renderInside===false?null:c.indoorLocation,furnitureUse=c._renderInside===false&&c.indoorLocation?null:c.furnitureUse;
    const inside=c.ridingVehicleId?null:c._renderIndoorPosition===undefined?location?.position:c._renderIndoorPosition,settledFurniture=!!furnitureUse?.seated||furnitureUse?.pose==='lying',posePoint=!citizenHasPath(c)&&!location?.path?.length&&settledFurniture?furnitureUse.posePoint:null;
    let x=posePoint?.x??inside?.x??entity.x,y=posePoint?.y??inside?.y??entity.y;const bodyShape=this.bodyShapeFor(c);
    // Large body morphs can cross the exterior wall when an indoor route
    // passes close to a window. Keep the rendered body inside the shell while
    // moving as well as while stationary; simulation coordinates stay intact.
    if(inside&&indoorBounds&&!location?.exiting){
      const desiredMargin=Math.min(.47,.28+Math.max(0,bodyShape.fat)*.105);
      if(bodyShape.fat>.35){
        const marginX=Math.min(desiredMargin,Math.max(0,(indoorBounds.maxX-indoorBounds.minX)/2-.02));
        const marginY=Math.min(desiredMargin,Math.max(0,(indoorBounds.maxY-indoorBounds.minY)/2-.02));
        const minX=indoorBounds.minX+marginX,maxX=indoorBounds.maxX-marginX,minY=indoorBounds.minY+marginY,maxY=indoorBounds.maxY-marginY;
        x=Math.max(minX,Math.min(maxX,x));y=Math.max(minY,Math.min(maxY,y));
      }
    }
    let motion=this.motion.get(entity);
     if(!motion){motion={x,y,renderX:x,renderY:y,angle:0,renderAngle:0,walkDistance:0,walkFrame:0,renderClimbZ:c.climbing?.z||0};this.motion.set(entity,motion);}
    const dx=x-motion.x,dy=y-motion.y;
    const moved=dx*dx+dy*dy>1e-7;
     if(moved){motion.angle=Math.atan2(dx,dy);if(!this.animationPaused)motion.walkDistance+=Math.hypot(dx,dy);motion.x=x;motion.y=y;}
    if(c.ridingVehicleId&&Number.isFinite(vehicleAngle))motion.angle=vehicleAngle+(c.ridingAsPassenger?Math.PI/2:0);
    if((!moved||settledFurniture)&&!citizenHasPath(c)&&!location?.path?.length&&c.facingTarget&&c.ridingVehicleKind!=='carrinho')motion.angle=Math.atan2(c.facingTarget.x-x,c.facingTarget.y-y);
    if(c.fishingPose)motion.angle=Math.atan2(c.fishingPose.water.x-x,c.fishingPose.water.y-y);
    let renderX=x,renderY=y,renderAngle=motion.angle;
    // Vehicle entities already receive bridge interpolation; smoothing riders
    // a second time leaves them visibly trailing their vehicle.
    if(smoothMovement&&!c.ridingVehicleId){
      const alpha=1-Math.exp(-Math.max(0.001,this.frameDelta||0.016)*14);
      const displayDx=(x-motion.renderX)*alpha,displayDy=(y-motion.renderY)*alpha;
      motion.renderX+=(x-motion.renderX)*alpha;motion.renderY+=(y-motion.renderY)*alpha;
      const angleDelta=Math.atan2(Math.sin(motion.angle-motion.renderAngle),Math.cos(motion.angle-motion.renderAngle));
      motion.renderAngle+=angleDelta*alpha;
      // A sharp turn must not slide the walking body against its facing.
      if(!settledFurniture&&!c.fishingPose&&!c.climbing&&displayDx*displayDx+displayDy*displayDy>1e-7&&Math.sin(motion.renderAngle)*displayDx+Math.cos(motion.renderAngle)*displayDy<0)motion.renderAngle=Math.atan2(displayDx,displayDy);
      renderX=motion.renderX;renderY=motion.renderY;renderAngle=motion.renderAngle;
    }else{motion.renderX=x;motion.renderY=y;motion.renderAngle=motion.angle;}
    const workerClimb=!location&&c.climbing&&c._renderIndoorPosition!==undefined?(c._renderIndoorPosition?.z||0):null;
    const simClimbZ=workerClimb!==null?workerClimb:(c.climbing?.z||0);
    if(c.dead||c.unconsciousUntil||simClimbZ<=0&&(!c.climbing||c.climbing.phase==='down')){motion.renderClimbZ=0;}
    else if(this.frameDelta>0&&!this.animationPaused){
      const goal=c.climbing?.phase==='down'?0:Math.max(simClimbZ,c.climbing?.targetZ||simClimbZ);
      const cur=motion.renderClimbZ??simClimbZ,diff=goal-cur,speed=c.climbing?.phase==='down'?.62:.48,maxStep=this.frameDelta*speed;
      motion.renderClimbZ=Math.abs(diff)<=maxStep?goal:cur+Math.sign(diff)*maxStep;
    }else{motion.renderClimbZ=simClimbZ;}
    if(visualOffset){renderX+=visualOffset.x;renderY+=visualOffset.y;}
    if((furnitureUse?.type==='bench'||furnitureUse?.type==='beach_chair')&&furnitureUse.seated){renderX+=Math.sin(renderAngle)*.16;renderY+=Math.cos(renderAngle)*.16;}
    // Match gait to the distance displayed, including high-speed interpolation.
    if(moved)advanceCitizenGait(motion,this.animationPaused);
    // Keep the travel pose for the full route, including frames between
    // simulation movement updates. A sit task can be assigned before arrival.
    // Once a seat is confirmed, stale delivery/mobility flags must not turn
    // the seated body back into the walking one at the seat anchor.
    const traveling=citizenHasPath(c)||!!location?.path?.length||!settledFurniture&&(moved||!!c.deliveryId||!!c.mobilityTrip&&c.mobilityTrip.stage!=='boarding');
    const size=(entity.properties.render.size||1)*(perspective?1.05:1),heightScale=(c.bodyHeightCm||170)/170;
    const sleeping=citizenIsSleeping(c),lying=!sleeping&&!traveling&&furnitureUse?.pose==='lying',rawClip=citizenAnimation(c,traveling,inWater),resolvedClip=(rawClip==='escalar'&&c.climbing?.phase==='down'&&(motion.renderClimbZ??0)<=.05)?citizenAnimation({...c,climbing:null},traveling,inWater):rawClip,clip=(resolvedClip==='boiar'&&waterBedY!=null&&(waterSurfaceY??(surfaceH+.32))-waterBedY<0.60*size*heightScale)?'nadar':resolvedClip,actionState=clip==='murro'||clip==='chute'||clip==='derrotado',actionToken=c.combatAnimation?.sequence??c.combatReaction?.sequence??c.unconsciousUntil??null;
    // The seated OBJ pose puts the legs in the same vertical bands used by
    // the standing-body fat mask. Cap its morph so those vertices do not
    // balloon sideways while sitting; standing citizens retain the full shape.
    const poseBodyShape=clip==='sentado_no_banco'&&bodyShape.fat>.9?{...bodyShape,fat:.9}:bodyShape;
    if(actionState){const token=`${clip}:${actionToken??''}`;if(motion.actionToken!==token){motion.actionToken=token;motion.actionStartedAt=this.clock;}}
    else motion.actionToken=null;
    const animationTime=(clip==='run'||clip==='caminhar'||clip==='pedal'||clip==='pedalar'||clip==='patinete'||clip==='skate'||clip==='empurrar_carrinho'||clip.endsWith('_andar'))?motion.walkFrame/8:actionState?this.clock-(motion.actionStartedAt??this.clock):this.clock,pose=citizenFrame(clip,animationTime,actionState?0:(entity.id*13)%17,actionState);
    const frameIndex=mobileMode&&(pose.clip==='caminhar'||pose.clip==='run')?(pose.frame&~1):pose.frame;
    let key=`${pose.clip}:${frameIndex}`;
    if(!this.frames.has(key)){
      this.ensureClipLoaded(pose.clip);
      const walkFrame=mobileMode?((pose.frame&~1)%6):(pose.frame%6);
      key=traveling&&this.frames.has(`caminhar:${walkFrame}`)?`caminhar:${walkFrame}`:'idle:0';
    }
    if(c.climbing){motion.angle=Math.atan2(c.climbing.facingX-x,c.climbing.facingY-y);renderAngle=motion.angle;}
    else if(!traveling&&!sleeping&&c.facingTarget)motion.angle=Math.atan2(c.facingTarget.x-x,c.facingTarget.y-y);
    const appearance=this.appearanceFor(c,entity),{piece,printed,patterned,garment,garmentHex,garmentColorHex,printId,garmentMaterial,lower,lowerSkirt,itemColorHexes}=appearance;
    const photo=garmentMaterial?.userData?.clothingPhoto;
    if(photo)(this._activeClothingPhotos??=new Set()).add(photo);
    // Replaced appearances never return. Keep pose resolution for the current
    // appearance instead of retaining every daily wardrobe-array replacement.
    if(motion.poseAppearance!==appearance){motion.poseBatches?.clear();motion.poseAppearance=appearance;}
    let poseBatch=motion.poseBatches?.get(key);if(!poseBatch){poseBatch=new Map();motion.poseBatches??=new Map();motion.poseBatches.set(key,poseBatch);}
    let resolved=poseBatch.get(appearance);
    if(!resolved){
      const outfit=piece?this.outfits.get(`${key}:${piece}`):null;
      const lowerPiece=lowerSkirt||(TROUSER_PIECES.has(lower?.piece)?lower.piece:null),lowerOutfit=lowerPiece?this.outfits.get(`${key}:${lowerPiece}`):null;
      const suffix=lowerSkirt?(lowerSkirt.includes('longa')?'SaiaLonga':'Saia'):lowerPiece?'Trousers':null;
      const bodySource=(suffix?outfit?.[`bodyWith${suffix}`]:null)||lowerOutfit?.body||outfit?.body||this.frames.get(key);
      const rawClothingSource=(suffix?outfit?.[`clothesWith${suffix}`]:null)||outfit?.clothes;
      const panelPrint=garment?.patternFlag?.garmentUV==='panels-v1'||garment?.artPrint?.garmentUV==='panels-v1';
      const clothingSource=panelPrint?this.clothingPrintGeometry(rawClothingSource):rawClothingSource;
      const combine=!!(outfit&&COMBINABLE_GARMENTS.has(piece)&&!printed&&!lowerSkirt&&this.THREE.InstancedBufferAttribute);
      const combinedSource=combine?this.combinedCitizenSurface(bodySource,clothingSource):null;
      const batchKey=`${piece?`${key}:${piece}:${garmentMaterial?.uuid||'shared'}${lowerPiece?`+${lowerPiece}`:''}`:lowerPiece?`${key}:lower:${lowerPiece}`:key}${combine?':combined':''}`;
      let batch = this.batches.get(batchKey);
      if (!batch) {
        batch = {count: 0, capacity: 0, mesh: null, clothingMesh: null, combined: !!combinedSource};
        this.batches.set(batchKey, batch);
      }
      // A pose and appearance keep the same batches until clear(). Their meshes
      // can still grow independently, and their instance slots change each frame.
      resolved = {batch, outfit, bodySource, clothingSource, combinedSource, accessories: []};
      poseBatch.set(appearance, resolved);
    }
    const {batch, outfit, bodySource, clothingSource, combinedSource, accessories} = resolved;
    this.activeBatches.add(batch);
    if(batch.count===batch.capacity){
      // Citizen bodies are already rendered in shared animation/outfit batches.
      // Let the sun light them, but keep hundreds of moving low-poly bodies out
      // of the directional shadow-map pass on mobile GPUs.
      const capacity=Math.max(32,batch.capacity*2),mesh=new this.THREE.InstancedMesh(this.instancedGeometry(combinedSource||bodySource,capacity),combinedSource?this.combinedMaterial:this.material,capacity);mesh.instanceMatrix.setUsage(this.THREE.DynamicDrawUsage);mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;
      if(batch.mesh){for(let i=0;i<batch.count;i++){batch.mesh.getMatrixAt(i,this.matrix);mesh.setMatrixAt(i,this.matrix);batch.mesh.getColorAt(i,this.color);this.setInstanceColor(mesh,i,this.color);const oldFat=batch.mesh.geometry.attributes.instanceFat,newFat=mesh.geometry.attributes.instanceFat;if(oldFat&&newFat){newFat.array.set(oldFat.array.subarray(i*oldFat.itemSize,(i+1)*oldFat.itemSize),i*newFat.itemSize);mesh.userData.instanceFatDirty=true;}const oldGarment=batch.mesh.geometry.attributes.instanceGarmentColor,newGarment=mesh.geometry.attributes.instanceGarmentColor;if(oldGarment&&newGarment){newGarment.array.set(oldGarment.array.subarray(i*3,i*3+3),i*3);mesh.userData.instanceGarmentColorDirty=true;}}if(batch.count){mesh.userData.instanceMatrixDirty=true;mesh.userData.matrixDirtyMin=0;mesh.userData.matrixDirtyMax=batch.count-1;}this.group.remove(batch.mesh);this.disposeBatchMesh(batch.mesh);}
      this.group.add(mesh);batch.mesh=mesh;
      if(outfit&&!combinedSource){const clothing=new this.THREE.InstancedMesh(this.instancedGeometry(clothingSource,capacity),garmentMaterial||outfit.material||this.material,capacity);clothing.instanceMatrix.setUsage(this.THREE.DynamicDrawUsage);clothing.frustumCulled=false;clothing.castShadow=false;clothing.receiveShadow=false;
        if(batch.clothingMesh){for(let i=0;i<batch.count;i++){batch.clothingMesh.getMatrixAt(i,this.matrix);clothing.setMatrixAt(i,this.matrix);batch.clothingMesh.getColorAt(i,this.color);this.setInstanceColor(clothing,i,this.color);const oldFat=batch.clothingMesh.geometry.attributes.instanceFat,newFat=clothing.geometry.attributes.instanceFat;if(oldFat&&newFat){newFat.array.set(oldFat.array.subarray(i*oldFat.itemSize,(i+1)*oldFat.itemSize),i*newFat.itemSize);clothing.userData.instanceFatDirty=true;}}if(batch.count){clothing.userData.instanceMatrixDirty=true;clothing.userData.matrixDirtyMin=0;clothing.userData.matrixDirtyMax=batch.count-1;}this.group.remove(batch.clothingMesh);this.disposeBatchMesh(batch.clothingMesh);}
        this.group.add(clothing);batch.clothingMesh=clothing;
      }batch.capacity=capacity;
    }
    const bikeRider=c.ridingVehicleId&&BIKE_KINDS.has(c.ridingVehicleKind),riderLift=bikeRider?(c.ridingAsPassenger?0.23:0.38):c.ridingVehicleKind==='patinete'?0.14:c.ridingVehicleKind==='skate'?0.136:c.ridingVehicleKind==='carrinho'?0:c.ridingVehicleId?0.18:0;
    const seatAnchor=key==='sentado_no_banco:0'&&!traveling&&!lying&&furnitureUse?.seated&&(furnitureUse.type==='bench'||furnitureUse.type==='beach_chair')?this.benchSeatAnchor:null;
    // Furniture stays at world scale: place the scaled, morphed pelvis on the
    // bench slats or beach-chair fabric instead of shrinking it into the seat.
    const seatLift=seatAnchor?(furnitureUse.type==='beach_chair'?.33:.2825)-(seatAnchor.y+poseBodyShape.fat*seatAnchor.morphY)*size*heightScale:0;
    const baseSurfaceH=waterSurfaceY!=null&&(clip==='nadar'||clip==='boiar')?(clip==='boiar'?waterSurfaceY-0.77*size*heightScale:waterSurfaceY-0.32*size):surfaceH,insideZ=location?(inside?.z??0):0,positionY=baseSurfaceH+(posePoint?.z??insideZ)+(motion.renderClimbZ||0)+riderLift+seatLift,bodyIndex=batch.count;
    const transformUnchanged=motion.bodyBatch===batch&&motion.bodyMesh===batch.mesh&&motion.clothingMesh===batch.clothingMesh&&motion.bodyIndex===bodyIndex&&motion.bodyFrame===this.frameToken-1&&motion.bodyX===renderX&&motion.bodyY===positionY&&motion.bodyZ===renderY&&motion.bodyAngle===renderAngle&&motion.bodySize===size&&motion.bodyHeightScale===heightScale&&motion.bodyLying===lying;
    this.position.set(renderX,positionY,renderY);
    // Accessory meshes can change batch/index even while the body keeps its
    // previous instance transform. Rebuild this citizen's matrix before an
    // accessory uses it; otherwise it inherits the matrix left by the prior
    // citizen added to the batch.
    let matrixReady=false;
    if(!transformUnchanged){this.quaternion.setFromAxisAngle(this.axis,renderAngle);if(lying)this.quaternion.multiply(this.lyingRotation);this.scale.set(size,size*heightScale,size);this.matrix.compose(this.position,this.quaternion,this.scale);this.setInstanceMatrix(batch.mesh,bodyIndex,this.matrix);motion.bodyBatch=batch;motion.bodyMesh=batch.mesh;motion.clothingMesh=batch.clothingMesh;motion.bodyIndex=bodyIndex;motion.bodyX=renderX;motion.bodyY=positionY;motion.bodyZ=renderY;motion.bodyAngle=renderAngle;motion.bodySize=size;motion.bodyHeightScale=heightScale;motion.bodyLying=lying;matrixReady=true;}
    motion.bodyFrame=this.frameToken;
    if(!transformUnchanged||motion.bodyFatToken!==poseBodyShape.fat){this.setInstanceFat(batch.mesh,bodyIndex,poseBodyShape);motion.bodyFatToken=poseBodyShape.fat;}
    const presence=c.campaignPresence?.electionId===activeCampaignElectionId&&activeCampaignStatus==='campaign'?c.campaignPresence:null;
    const flag=c.campaign?.partyFlag||c.campaign?.flag||presence?.partyFlag;
    if(flag&&!c.ridingVehicleId&&!c.mobilityTrip&&!c.deliveryId){
      const flagKey=JSON.stringify(flag);let carrier=this.campaignFlags.get(entity.id);
      if(!carrier||carrier.flagKey!==flagKey){if(carrier){this.group.remove(carrier.group);carrier.group.traverse(o=>{o.geometry?.dispose();if(o.material!==carrier.material)o.material?.dispose();});}let material=this.campaignFlagMaterials.get(flagKey);if(!material){let texture;const canvas=partyFlagCanvas(flag,()=>{if(texture)texture.needsUpdate=true;});texture=new this.THREE.CanvasTexture(canvas);texture.magFilter=this.THREE.NearestFilter;texture.minFilter=this.THREE.NearestFilter;texture.generateMipmaps=false;texture.colorSpace=this.THREE.SRGBColorSpace;material=new this.THREE.MeshLambertMaterial({map:texture,side:this.THREE.DoubleSide});this.campaignFlagMaterials.set(flagKey,material);}const group=createHeadFlag(this.THREE,material);this.group.add(group);carrier={group,material,flagKey};this.campaignFlags.set(entity.id,carrier);}
      addCottonWeave(this.THREE,carrier.material);
      if(!matrixReady){this.quaternion.setFromAxisAngle(this.axis,renderAngle);if(lying)this.quaternion.multiply(this.lyingRotation);this.scale.set(size,size*heightScale,size);this.matrix.compose(this.position,this.quaternion,this.scale);matrixReady=true;}
      const attachment=this.headAttachments.get(key),point=attachment.position,normal=attachment.normal,delta=attachment.morphDelta||citizenVertexWeightDelta([point.x,point.y,point.z]),mount=carrier.group.userData.mount;
      mount.position.set(point.x+poseBodyShape.fat*delta[0],point.y+poseBodyShape.fat*delta[1],point.z+poseBodyShape.fat*delta[2]);this.headFlagNormal.copy(normal).normalize();mount.quaternion.setFromUnitVectors(this.axis,this.headFlagNormal);
      carrier.group.matrix.copy(this.matrix);carrier.group.matrixWorldNeedsUpdate=true;
      animateClothFlag(carrier.group.userData.cloth,this.campaignFlagTime??Math.floor(this.clock*3)/10,(entity.id%19)*.31);this.activeCampaignFlags.add(entity.id);
    }
    const dz=c.dirtZones,zoneToken=dz?`${Math.round(dz.feet||0)}:${Math.round(dz.legs||0)}:${Math.round(dz.arms||0)}:${Math.round(dz.head||0)}:${Math.round(dz.seat||0)}:${Math.round(dz.back||0)}:${Math.round(dz.side||0)}:${Math.round(dz.torso||0)}`:'';
    const combatFlash = entity.combatFlash > 0;
    const dirtVisual = this.citizenDirtVisual(c, garment?.dirt || 0);
    const altHex = dirtVisual.secondaryHex ?? dirtVisual.hex;
    const altRatio = dimmed || combatFlash ? 0 : (dirtVisual.secondaryRatio || 0);
    const dirtLevel01 = dirtVisual.level > 22 ? Math.min(1, (dirtVisual.level - 22) / 78) : 0;
    const roundedDirt = Math.round(dirtVisual.level);
    const dirtColors = dirtVisual.hex + ':' + altHex + ':' + Math.round((dirtVisual.secondaryRatio || 0) * 20);
    const dirtToken = roundedDirt + ':' + dirtColors + ':' + zoneToken;
    const bodyColorToken=combatFlash?'flash':dimmed?'dim':`${entity.properties.render.color??0xe8e8e8}:${dirtToken}`;
    if(!transformUnchanged||motion.bodyColorToken!==bodyColorToken){this.color.setHex(combatFlash?0xff3333:dimmed?0x555555:entity.properties.render.color??0xe8e8e8);this.setInstanceColor(batch.mesh,batch.count,this.color);this.activeDirtColor.setHex(dirtVisual.hex);this.activeAltDirtColor.setHex(altHex);this.setInstanceDirt(batch.mesh,batch.count,this.activeDirtColor,dimmed||combatFlash?0:dirtLevel01,dz,this.activeAltDirtColor,altRatio);motion.bodyColorToken=bodyColorToken;}
    const presenceColor=presence?.color,clothingColorUnchanged=transformUnchanged&&motion.clothingColorAppearance===appearance&&motion.clothingColorDirt===dirtToken&&motion.clothingColorCombat===combatFlash&&motion.clothingColorDimmed===dimmed&&motion.clothingColorPresence===presenceColor;
    if(batch.clothingMesh){if(!transformUnchanged)this.setInstanceMatrix(batch.clothingMesh,bodyIndex,this.matrix);if(!transformUnchanged||motion.clothingFatToken!==poseBodyShape.fat){this.setInstanceFat(batch.clothingMesh,bodyIndex,poseBodyShape);motion.clothingFatToken=poseBodyShape.fat;}if(patterned&&(!transformUnchanged||motion.bodyPatternToken!==printId)){this.setInstancePattern(batch.clothingMesh,bodyIndex,printId);motion.bodyPatternToken=printId;}if(!clothingColorUnchanged){this.color.setHex(combatFlash?0xff3333:dimmed?0x555555:patterned?garmentColorHex:printed?0xffffff:presenceColor?Number.parseInt(String(presenceColor).replace('#',''),16):garmentColorHex);this.setInstanceColor(batch.clothingMesh,bodyIndex,this.color);this.activeDirtColor.setHex(dirtVisual.hex);this.activeAltDirtColor.setHex(altHex);this.setInstanceDirt(batch.clothingMesh,bodyIndex,this.activeDirtColor,dimmed||combatFlash?0:dirtLevel01,dz,this.activeAltDirtColor,altRatio);}}
    else if(batch.combined&&!clothingColorUnchanged){this.color.setHex(combatFlash?0xff3333:dimmed?0x555555:presenceColor?Number.parseInt(String(presenceColor).replace('#',''),16):garmentColorHex);this.setInstanceGarmentColor(batch.mesh,bodyIndex,this.color);this.activeDirtColor.setHex(dirtVisual.hex);this.activeAltDirtColor.setHex(altHex);this.setInstanceDirt(batch.mesh,bodyIndex,this.activeDirtColor,dimmed||combatFlash?0:dirtLevel01,dz,this.activeAltDirtColor,altRatio);}
    if(batch.clothingMesh||batch.combined){motion.clothingColorAppearance=appearance;motion.clothingColorDirt=dirtToken;motion.clothingColorCombat=combatFlash;motion.clothingColorDimmed=dimmed;motion.clothingColorPresence=presenceColor;}
    batch.count++;
    if(outline){
      if(!matrixReady){this.quaternion.setFromAxisAngle(this.axis,renderAngle);if(lying)this.quaternion.multiply(this.lyingRotation);this.scale.set(size,size*heightScale,size);this.matrix.compose(this.position,this.quaternion,this.scale);matrixReady=true;}
      outline.add(combinedSource||bodySource,this.matrix,poseBodyShape.fat);
      if(outfit&&!combinedSource)outline.add(clothingSource,this.matrix,poseBodyShape.fat);
    }
    if(this.hair.frames.has(key)){
      if(!matrixReady){this.quaternion.setFromAxisAngle(this.axis,renderAngle);if(lying)this.quaternion.multiply(this.lyingRotation);this.scale.set(size,size*heightScale,size);this.matrix.compose(this.position,this.quaternion,this.scale);matrixReady=true;}
      this.hair.add(c,key,this.matrix,{fat:poseBodyShape.fat,covered:appearance.coversHair,dimmed,combatFlash,outline});
    }
    const items=appearance.items;
    motion.accessoryTransforms??=[];
    for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
      const item = items[itemIndex];
      const accessoryTransform = motion.accessoryTransforms[itemIndex] ??= {};
      if (!RENDERED_ACCESSORIES.has(item.piece) && !item.piece.startsWith('party-number-')) {
        accessoryTransform.key = null;
        continue;
      }
      if (mobileMode && !perspective && (item.piece === 'sapatos' || item.piece === 'botas' || item.piece === 'luvas')) {
        accessoryTransform.key = null;
        continue;
      }
      const head = accessories[itemIndex] ??= this.accessoryBatch(key, item.piece);
      if (!head) continue;
      const {source, isPartyNumber, isStaticHeadwear, isFittedClothing} = head;
      this.activeHeadwearBatches.add(head);
      if(head.count===head.capacity){
        const capacity=Math.max(32,head.capacity*2),itemMaterial=SKIRT_PIECES.has(item.piece)?this.skirtMaterial:['sapatos','botas'].includes(item.piece)?this.footwearMaterial:isFittedClothing?this.fittedMaterial:isStaticHeadwear?this.hair.material:this.material,mesh=new this.THREE.InstancedMesh(isFittedClothing?this.instancedGeometry(source,capacity):source,itemMaterial,capacity);mesh.instanceMatrix.setUsage(this.THREE.DynamicDrawUsage);mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;
        if(head.mesh){for(let i=0;i<head.count;i++){head.mesh.getMatrixAt(i,this.matrix);mesh.setMatrixAt(i,this.matrix);head.mesh.getColorAt(i,this.color);this.setInstanceColor(mesh,i,this.color);const oldFat=head.mesh.geometry.attributes.instanceFat,newFat=mesh.geometry.attributes.instanceFat;if(oldFat&&newFat){newFat.array.set(oldFat.array.subarray(i*oldFat.itemSize,(i+1)*oldFat.itemSize),i*newFat.itemSize);mesh.userData.instanceFatDirty=true;}}if(head.count){mesh.userData.instanceMatrixDirty=true;mesh.userData.matrixDirtyMin=0;mesh.userData.matrixDirtyMax=head.count-1;}this.group.remove(head.mesh);this.disposeBatchMesh(head.mesh);}
        this.group.add(mesh);head.mesh=mesh;head.capacity=capacity;this.matrix.compose(this.position,this.quaternion,this.scale);
      }
      const accessoryIndex = head.count;
      // After a hidden or mobile frame, another citizen may have used this slot.
      const sameAccessorySlot = accessoryTransform.frame === this.frameToken - 1 && accessoryTransform.batch === head &&
        accessoryTransform.mesh === head.mesh && accessoryTransform.index === accessoryIndex;
      const accessoryUnchanged = transformUnchanged && sameAccessorySlot && accessoryTransform.key === key &&
        (!isStaticHeadwear || accessoryTransform.fatToken === poseBodyShape.fat);
      if (!accessoryUnchanged || outline) {
        if (!matrixReady) {
          this.quaternion.setFromAxisAngle(this.axis, renderAngle);
          if (lying) this.quaternion.multiply(this.lyingRotation);
          this.scale.set(size, size * heightScale, size);
          this.matrix.compose(this.position, this.quaternion, this.scale);
          matrixReady = true;
        }
        if (isStaticHeadwear) {
          const anchor = this.headwearAnchors.get('idle:0:' + (isPartyNumber ? 'boné' : item.piece));
          const posedHead = this.hair.frameFor(c, key, poseBodyShape.fat);
          if (anchor && posedHead) {
            headwearWorldMatrix(this.accessoryMatrix, this.matrix, posedHead, this.hair.frames.get('idle:0'), anchor);
          } else {
            const fallback = this.headwearAnchors.get(key + ':' + item.piece);
            this.accessoryOffset.set(fallback?.x || 0, fallback?.y || 0, fallback?.z || 0).applyMatrix4(this.matrix);
            this.accessoryMatrix.copy(this.matrix).setPosition(this.accessoryOffset);
          }
        }
        if (!accessoryUnchanged) this.setInstanceMatrix(head.mesh, accessoryIndex, isStaticHeadwear ? this.accessoryMatrix : this.matrix);
      }
      accessoryTransform.key = key;
      accessoryTransform.batch = head;
      accessoryTransform.mesh = head.mesh;
      accessoryTransform.index = accessoryIndex;
      if (isFittedClothing && (!accessoryUnchanged || accessoryTransform.fatToken !== poseBodyShape.fat)) {
        this.setInstanceFat(head.mesh, accessoryIndex, poseBodyShape);
      }
      accessoryTransform.fatToken = poseBodyShape.fat;
      const hex = itemColorHexes[itemIndex];
      const bodyDirt = isStaticHeadwear ? dz?.head || 0 : head.isHandwear ? dz?.arms || 0 : dirtVisual.level;
      const itemDirt = Math.max(item.dirt || 0, bodyDirt);
      const roundedItemDirt = Math.round(itemDirt);
      const itemDirtToken = !isStaticHeadwear && roundedItemDirt === roundedDirt
        ? dirtToken : roundedItemDirt + ':' + dirtColors + ':' + (isStaticHeadwear ? Math.round(dz?.head || 0) : zoneToken);
      const accessoryColorUnchanged = sameAccessorySlot && accessoryTransform.colorItem === item &&
        accessoryTransform.colorHex === hex && accessoryTransform.colorDirt === itemDirtToken &&
        accessoryTransform.colorCombat === combatFlash && accessoryTransform.colorDimmed === dimmed;
      if (!accessoryColorUnchanged) {
        const itemDirtLevel01 = itemDirt > 22 ? Math.min(1, (itemDirt - 22) / 78) : 0;
        const itemZones = isStaticHeadwear ? (item.dirt > 22 || dz?.head > 0 ? {head: itemDirt} : null) : dz;
        this.color.setHex(combatFlash ? 0xff3333 : dimmed ? 0x555555 : hex);
        this.setInstanceColor(head.mesh, head.count, this.color);
        this.activeDirtColor.setHex(dirtVisual.hex);
        this.activeAltDirtColor.setHex(altHex);
        this.setInstanceDirt(head.mesh, head.count, this.activeDirtColor, dimmed || combatFlash ? 0 : itemDirtLevel01, itemZones, this.activeAltDirtColor, altRatio);
        accessoryTransform.colorItem = item;
        accessoryTransform.colorHex = hex;
        accessoryTransform.colorDirt = itemDirtToken;
        accessoryTransform.colorCombat = combatFlash;
        accessoryTransform.colorDimmed = dimmed;
      }
      accessoryTransform.frame = this.frameToken;
      head.count++;
      if(outline){
        outline.add(source,isStaticHeadwear?this.accessoryMatrix:this.matrix,isFittedClothing?poseBodyShape.fat:0);
      }
    }
    if((clip==='carregar'||clip==='carregar_parado')&&this.headwear.has('static:carry-box')&&this.carryAnchors.has(key)){
      const wasteGood=this.wasteLoads?.get(c.id),carryBatchKey=wasteGood?'waste-bag':'carry-box';
      const source=wasteGood
        ?(this.wasteGeometry??=wasteBagGeometry(this.THREE))
        :this.headwear.get('static:carry-box');
      const materialKey=wasteGood?'wasteBagMaterial':'carryBoxMaterial';
      if(!this[materialKey]){
        this[materialKey]=wasteGood?wasteBagMaterial(this.THREE):cargoCrateMaterial(this.THREE);
        this.decorateMaterial(this[materialKey]);
      }
      let boxBatch=this.headwearBatches.get(carryBatchKey);
      if(!boxBatch){boxBatch={count:0,capacity:0,mesh:null};this.headwearBatches.set(carryBatchKey,boxBatch);}
      this.activeHeadwearBatches.add(boxBatch);
      if(boxBatch.count===boxBatch.capacity){
        const capacity=Math.max(16,boxBatch.capacity*2),mesh=new this.THREE.InstancedMesh(source,this[materialKey],capacity);
        mesh.instanceMatrix.setUsage(this.THREE.DynamicDrawUsage);mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;
        if(boxBatch.mesh){for(let i=0;i<boxBatch.count;i++){boxBatch.mesh.getMatrixAt(i,this.accessoryMatrix);mesh.setMatrixAt(i,this.accessoryMatrix);boxBatch.mesh.getColorAt(i,this.color);this.setInstanceColor(mesh,i,this.color);}mesh.userData.instanceMatrixDirty=true;mesh.userData.matrixDirtyMin=0;mesh.userData.matrixDirtyMax=boxBatch.count-1;this.group.remove(boxBatch.mesh);boxBatch.mesh.dispose();}
        this.group.add(mesh);boxBatch.mesh=mesh;boxBatch.capacity=capacity;
      }
      if(!matrixReady){this.quaternion.setFromAxisAngle(this.axis,renderAngle);if(lying)this.quaternion.multiply(this.lyingRotation);this.scale.set(size,size*heightScale,size);this.matrix.compose(this.position,this.quaternion,this.scale);matrixReady=true;}
      const anchor=this.carryAnchors.get(key);
      if(!transformUnchanged||motion.carryFitAnchor!==anchor||motion.carryFitFat!==poseBodyShape.fat||motion.carryBatchKey!==carryBatchKey){
        motion.carryFit=wasteGood
          ?wasteBagFit(...carryHands(anchor,poseBodyShape.fat,this.matrix),clip==='carregar_parado')
          :carryBoxFit(anchor,poseBodyShape.fat,this.matrix);
        motion.carryFitAnchor=anchor;motion.carryFitFat=poseBodyShape.fat;motion.carryBatchKey=carryBatchKey;
      }
      const fit=motion.carryFit,elements=this.accessoryMatrix.elements;
      for(const [column,axis]of [fit.right,fit.up,fit.forward].entries()){const at=column*4;elements[at]=axis.x;elements[at+1]=axis.y;elements[at+2]=axis.z;elements[at+3]=0;}
      elements[12]=fit.position.x;elements[13]=fit.position.y;elements[14]=fit.position.z;elements[15]=1;
      this.setInstanceMatrix(boxBatch.mesh,boxBatch.count,this.accessoryMatrix);
      this.color.setHex(combatFlash?0xff3333:dimmed?0x555555:wasteGood?wasteBagColor(wasteGood):cargoCrateColor(c.id??entity.id));
      this.setInstanceColor(boxBatch.mesh,boxBatch.count,this.color);
      boxBatch.count++;
    }
    const toolKind=TOOL_CLIPS[clip];
    if(toolKind&&this.headwear.has(`static:tool:${toolKind}`)){
      const source=this.headwear.get(`static:tool:${toolKind}`);
      if(!this.toolMaterial){const mat=new this.THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true,side:this.THREE.DoubleSide});this.decorateMaterial(mat);this.toolMaterial=mat;}
      const batchKey=`tool:${toolKind}`;
      let toolBatch=this.headwearBatches.get(batchKey);
      if(!toolBatch){toolBatch={count:0,capacity:0,mesh:null};this.headwearBatches.set(batchKey,toolBatch);}
      this.activeHeadwearBatches.add(toolBatch);
      if(toolBatch.count===toolBatch.capacity){
        const capacity=Math.max(16,toolBatch.capacity*2),mesh=new this.THREE.InstancedMesh(source,this.toolMaterial,capacity);
        mesh.instanceMatrix.setUsage(this.THREE.DynamicDrawUsage);mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;
        if(toolBatch.mesh){for(let i=0;i<toolBatch.count;i++){toolBatch.mesh.getMatrixAt(i,this.accessoryMatrix);mesh.setMatrixAt(i,this.accessoryMatrix);toolBatch.mesh.getColorAt(i,this.color);this.setInstanceColor(mesh,i,this.color);}mesh.userData.instanceMatrixDirty=true;mesh.userData.matrixDirtyMin=0;mesh.userData.matrixDirtyMax=toolBatch.count-1;this.group.remove(toolBatch.mesh);toolBatch.mesh.dispose();}
        this.group.add(mesh);toolBatch.mesh=mesh;toolBatch.capacity=capacity;
      }
      if(!matrixReady){this.quaternion.setFromAxisAngle(this.axis,renderAngle);if(lying)this.quaternion.multiply(this.lyingRotation);this.scale.set(size,size*heightScale,size);this.matrix.compose(this.position,this.quaternion,this.scale);matrixReady=true;}
      const anchor=this.carryAnchors.get(key);
      this.accessoryOffset.set(anchor?.x||0,anchor?.y||.55,anchor?.z||.2).applyMatrix4(this.matrix);
      this.propAxis??=new this.THREE.Vector3();
      this.propLocalQuat??=new this.THREE.Quaternion();
      this.propQuat??=new this.THREE.Quaternion();
      this.propAxis.set(anchor?.ax||0,anchor?.ay||1,anchor?.az||0);
      this.propLocalQuat.setFromAxisAngle(this.propAxis,anchor?.angle||0);
      this.propQuat.setFromAxisAngle(this.axis,renderAngle);
      if(lying)this.propQuat.multiply(this.lyingRotation);
      this.propQuat.multiply(this.propLocalQuat);
      this.accessoryMatrix.compose(this.accessoryOffset,this.propQuat,this.scale);
      this.setInstanceMatrix(toolBatch.mesh,toolBatch.count,this.accessoryMatrix);
      this.color.setHex(combatFlash?0xff3333:dimmed?0x555555:0xffffff);
      this.setInstanceColor(toolBatch.mesh,toolBatch.count,this.color);
      toolBatch.count++;
    }
    if((c.dead||(dirtVisual.level>=90&&!c.swimming))&&!dimmed&&this.THREE.BoxGeometry&&this.THREE.MeshBasicMaterial){
      const fliesPerCitizen=c.dead?6:Math.min(6,3+Math.floor((dirtVisual.level-90)/4));
      if(this.flyCount+fliesPerCitizen>this.flyCapacity){
        const cap=Math.max(64,(this.flyCapacity||32)*2),geo=new this.THREE.BoxGeometry(.025,.016,.025),mat=new this.THREE.MeshBasicMaterial({color:0x16181c}),mesh=new this.THREE.InstancedMesh(geo,mat,cap);
        mesh.instanceMatrix.setUsage(this.THREE.DynamicDrawUsage);mesh.frustumCulled=false;
        if(this.flyMesh){for(let i=0;i<this.flyCount;i++){this.flyMesh.getMatrixAt(i,this.matrix);mesh.setMatrixAt(i,this.matrix);}this.group.remove(this.flyMesh);this.flyMesh.geometry.dispose();this.flyMesh.material.dispose();}
        this.group.add(mesh);this.flyMesh=mesh;this.flyCapacity=cap;
      }
      const baseFlyY=c.dead?surfaceH+.22:surfaceH+.85*size*heightScale;
      for(let i=0;i<fliesPerCitizen;i++){
        const t=this.clock*5.2+(entity.id||0)*1.37+i*2.09,r=.18+(i%3)*.09;
        const fx=renderX+Math.cos(t+Math.sin(t*.7))*r,fz=renderY+Math.sin(t*1.15+i)*r,fy=baseFlyY+Math.abs(Math.sin(t*1.8+i))*.24+(i%2)*.06;
        this.position.set(fx,fy,fz);this.quaternion.setFromAxisAngle(this.axis,t*2);this.scale.set(1,1,1);this.matrix.compose(this.position,this.quaternion,this.scale);
        this.flyMesh.setMatrixAt(this.flyCount++,this.matrix);
      }
    }
    if((clip==='nadar'||clip==='boiar')&&!dimmed&&this.THREE.BoxGeometry&&(this.THREE.MeshLambertMaterial||this.THREE.MeshBasicMaterial)){
      const floating=clip==='boiar',foamCount=floating?4:6;
      if(this.swimFoamCount+foamCount>this.swimFoamCapacity){
        const cap=Math.max(64,(this.swimFoamCapacity||32)*2),geo=new this.THREE.BoxGeometry(.22,.008,.22);
        const Mat=this.THREE.MeshLambertMaterial||this.THREE.MeshBasicMaterial;
        const mat=new Mat({color:0xe2f5f2,transparent:false,depthWrite:false,dithering:true});
        mat.onBeforeCompile=shader=>{
          shader.vertexShader=shader.vertexShader
            .replace('#include <common>',`#include <common>
varying vec2 vFoamLocal;
varying vec2 vFoamWorld;`)
            .replace('#include <begin_vertex>',`#include <begin_vertex>
vFoamLocal = position.xz / 0.11;
vec4 foamWorldPos = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
foamWorldPos = instanceMatrix * foamWorldPos;
#endif
foamWorldPos = modelMatrix * foamWorldPos;
vFoamWorld = foamWorldPos.xz;`);
          shader.fragmentShader=shader.fragmentShader
            .replace('#include <common>',`#include <common>
varying vec2 vFoamLocal;
varying vec2 vFoamWorld;`)
            .replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
float r = length(vFoamLocal);
vec2 fp = vFoamWorld * 18.0;
float n = 0.5 + 0.25 * sin(fp.x * 1.7 + sin(fp.y * 1.3)) + 0.25 * cos(fp.y * 2.1 - sin(fp.x * 1.1));
float density = smoothstep(0.96, 0.16, r + (n - 0.5) * 0.36);
if (density <= 0.04) discard;
vec2 dCell = mod(floor(gl_FragCoord.xy), 4.0);
float dIdx = dCell.x + dCell.y * 4.0;
float bayer = (
  dIdx < 1.0 ? 0.5 : dIdx < 2.0 ? 8.5 : dIdx < 3.0 ? 2.5 : dIdx < 4.0 ? 10.5 :
  dIdx < 5.0 ? 12.5 : dIdx < 6.0 ? 4.5 : dIdx < 7.0 ? 14.5 : dIdx < 8.0 ? 6.5 :
  dIdx < 9.0 ? 3.5 : dIdx < 10.0 ? 11.5 : dIdx < 11.0 ? 1.5 : dIdx < 12.0 ? 9.5 :
  dIdx < 13.0 ? 15.5 : dIdx < 14.0 ? 7.5 : dIdx < 15.0 ? 13.5 : 5.5
) / 16.0;
if (density < bayer) discard;`);
        };
        mat.customProgramCacheKey=()=> 'citizen-swim-foam-dither-2';
        this.decorateMaterial(mat);
        const mesh=new this.THREE.InstancedMesh(geo,mat,cap);
        mesh.instanceMatrix.setUsage(this.THREE.DynamicDrawUsage);mesh.frustumCulled=false;mesh.renderOrder=2;
        if(this.swimFoamMesh){for(let i=0;i<this.swimFoamCount;i++){this.swimFoamMesh.getMatrixAt(i,this.matrix);mesh.setMatrixAt(i,this.matrix);}this.group.remove(this.swimFoamMesh);this.swimFoamMesh.geometry.dispose();this.swimFoamMesh.material.dispose();}
        this.group.add(mesh);this.swimFoamMesh=mesh;this.swimFoamCapacity=cap;
      }
      const foamY=(waterSurfaceY??(surfaceH+.32))+.014,fwdX=Math.sin(renderAngle),fwdZ=Math.cos(renderAngle),sideX=fwdZ,sideZ=-fwdX,baseT=this.clock*(floating?2.0:3.6)+(entity.id||0)*.73;
      for(let i=0;i<foamCount;i++){
        const phase=(baseT+i/foamCount)%1,side=i%2===0?1:-1;
        const along=floating?(i<2?.12:-.12)*(.7+phase*.4):(i<2?.12-phase*.18:i<4?-.08-phase*.32:-.26-phase*.36);
        const lat=floating?side*(.16+phase*.12):side*(.15+phase*.16+Math.sin(baseT*2+i)*.03);
        const s=(1-phase*.55)*(.85+.35*Math.sin(baseT+i))*size;
        this.position.set(renderX+fwdX*along+sideX*lat,foamY,renderY+fwdZ*along+sideZ*lat);
        this.quaternion.setFromAxisAngle(this.axis,renderAngle+i*.4);
        this.scale.set(s,1,s);
        this.matrix.compose(this.position,this.quaternion,this.scale);
        this.swimFoamMesh.setMatrixAt(this.swimFoamCount++,this.matrix);
      }
    }
    return true;
  }
  end(){
    this.refreshClothingPhotos();
    this.hair.end();
    const flushBatch=batch=>{
      batch.mesh.count=batch.count;
      batch.mesh.visible=batch.count>0;
      if(batch.count){this.flushInstanceMatrix(batch.mesh);if(batch.mesh.instanceColor&&batch.mesh.userData.instanceColorDirty){batch.mesh.instanceColor.needsUpdate=true;batch.mesh.userData.instanceColorDirty=false;}this.flushInstanceFatPattern(batch.mesh);const garmentColor=batch.mesh.geometry.attributes.instanceGarmentColor;if(garmentColor&&batch.mesh.userData.instanceGarmentColorDirty){garmentColor.needsUpdate=true;batch.mesh.userData.instanceGarmentColorDirty=false;}this.flushInstanceDirt(batch.mesh);}
      if(batch.clothingMesh){batch.clothingMesh.count=batch.count;batch.clothingMesh.visible=batch.count>0;if(batch.count){this.flushInstanceMatrix(batch.clothingMesh);if(batch.clothingMesh.instanceColor&&batch.clothingMesh.userData.instanceColorDirty){batch.clothingMesh.instanceColor.needsUpdate=true;batch.clothingMesh.userData.instanceColorDirty=false;}this.flushInstanceFatPattern(batch.clothingMesh);this.flushInstanceDirt(batch.clothingMesh);}}
    };
    for(const batch of this.activeBatches)flushBatch(batch);
    for(const batch of this.activeHeadwearBatches){batch.mesh.count=batch.count;batch.mesh.visible=batch.count>0;if(batch.count){this.flushInstanceMatrix(batch.mesh);if(batch.mesh.instanceColor&&batch.mesh.userData.instanceColorDirty){batch.mesh.instanceColor.needsUpdate=true;batch.mesh.userData.instanceColorDirty=false;}this.flushInstanceFatPattern(batch.mesh);this.flushInstanceDirt(batch.mesh);}}
    if(this.flyMesh){this.flyMesh.count=this.flyCount;this.flyMesh.visible=this.flyCount>0;if(this.flyCount>0)this.flyMesh.instanceMatrix.needsUpdate=true;}
    if(this.swimFoamMesh){this.swimFoamMesh.count=this.swimFoamCount;this.swimFoamMesh.visible=this.swimFoamCount>0;if(this.swimFoamCount>0)this.swimFoamMesh.instanceMatrix.needsUpdate=true;}
    for(const [id,carrier]of this.campaignFlags)if(!this.activeCampaignFlags.has(id)){this.group.remove(carrier.group);carrier.group.traverse(o=>{o.geometry?.dispose();if(o.material!==carrier.material)o.material?.dispose();});this.campaignFlags.delete(id);}
  }
  clear(){this._activeClothingPhotos?.clear();this.hair.clear();for(const b of this.batches.values()){this.group.remove(b.mesh);this.disposeBatchMesh(b.mesh);if(b.clothingMesh){this.group.remove(b.clothingMesh);this.disposeBatchMesh(b.clothingMesh);}}for(const b of this.headwearBatches.values()){this.group.remove(b.mesh);this.disposeBatchMesh(b.mesh);}if(this.flyMesh){this.group.remove(this.flyMesh);this.flyMesh.geometry.dispose();this.flyMesh.material.dispose();this.flyMesh=null;this.flyCapacity=0;this.flyCount=0;}if(this.swimFoamMesh){this.group.remove(this.swimFoamMesh);this.swimFoamMesh.geometry.dispose();this.swimFoamMesh.material.dispose();this.swimFoamMesh=null;this.swimFoamCapacity=0;this.swimFoamCount=0;}for(const carrier of this.campaignFlags.values()){this.group.remove(carrier.group);carrier.group.traverse(o=>{o.geometry?.dispose();if(o.material!==carrier.material)o.material?.dispose();});}for(const material of this.campaignFlagMaterials.values()){material.map?.dispose();material.dispose();}this.campaignFlags.clear();this.campaignFlagMaterials.clear();this.activeCampaignFlags.clear();this.activeBatches.clear();this.activeHeadwearBatches.clear();this.batches.clear();this.headwearBatches.clear();this.motion=new WeakMap();this.clock=0;}
}
