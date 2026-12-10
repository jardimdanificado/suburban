import {drawPartyFlag} from './city_party_flags.js';
import {drawPixelText} from './pixel_text.js?v=pixel-text-1';
import {clothFlagGeometry,animateClothFlag,flagWindTime} from './city_flag_animation.js?v=flag-wind-tick-13';
import {surfaceElevation,flagNightFactor} from './city_terrain.js?v=entrance-retaining-clearance-1';
import {createWallPosterMesh} from './city_wall_posters.js';
import {advertisementSurfaceExists} from './city_advertising_surfaces.js';
import {campaignPortrait,campaignPortraitKey} from './city_campaign_portraits.js';
import {isCityBuildingMeshVisible} from './city_building_geometry.js';
function campaignDecorationHostVisible(renderer,city,d){
  if(!d)return true;
  if(d.kind==='poster'){
    const floor=Number.isInteger(d.support?.floor)?d.support.floor:null;
    const floorSpan=d.support?.tileHeight||d.support?.floorSpan||1;
    return isCityBuildingMeshVisible(renderer,city,d.support?.buildingId??d.buildingId,{floor,floorSpan,exterior:true});
  }
  if(d.kind==='window_flag'){
    const unit=d.unitId!=null?city?.units?.get?.(d.unitId):null;
    return isCityBuildingMeshVisible(renderer,city,d.buildingId,{floor:unit?.z??null,exterior:true});
  }
  if(d.kind==='roof_flag')return isCityBuildingMeshVisible(renderer,city,d.buildingId,{roof:true,exterior:true});
  if(d.kind==='banner'){
    const buildingId=d.support?.buildingId??d.buildingId;
    if(buildingId==null)return true;
    const floor=Number.isInteger(d.support?.floor)?d.support.floor:0;
    return isCityBuildingMeshVisible(renderer,city,buildingId,{floor,exterior:true});
  }
  return true;
}
function drawCandidateModel(ctx,portrait,x,y,w,h,accent){
  ctx.save();ctx.fillStyle=accent;ctx.fillRect(x,y,w,h);
  if(portrait)ctx.drawImage(portrait,x,y,w,h);
  ctx.restore();
}
function poster(d,portrait,onReady=null){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;ctx.fillStyle=d.flag.background;ctx.fillRect(0,0,512,256);ctx.fillStyle=d.flag.foreground;ctx.fillRect(12,12,488,8);ctx.fillRect(12,236,488,8);
  const isFlag=['flag','window_flag','roof_flag'].includes(d.kind);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 96px sans-serif';if(isFlag){drawPartyFlag(ctx,d.flag,18,38,172,160,onReady);drawCandidateModel(ctx,portrait,206,34,118,174,d.flag.background);ctx.fillStyle=d.flag.foreground;drawPixelText(ctx,String(d.partyNumber).padStart(2,'0'),408,108);ctx.font='bold 18px monospace';drawPixelText(ctx,String(d.candidateName||'').slice(0,20),392,202,188);}else{drawPartyFlag(ctx,d.flag,22,30,118,72,onReady);drawCandidateModel(ctx,portrait,352,31,132,174,d.flag.background);drawPixelText(ctx,String(d.partyNumber).padStart(2,'0'),245,100);ctx.font='bold 28px sans-serif';const words=String(d.candidateName||'').split(' '),line=[];let y=166;for(const word of words){if(ctx.measureText([...line,word].join(' ')).width>275){drawPixelText(ctx,line.join(' '),224,y);line.length=0;y+=32;}line.push(word);}if(line.length&&y<226)drawPixelText(ctx,line.join(' '),224,y);}
  return canvas;
}
export function syncCampaignDecorations(renderer,THREE,entities,world){
  renderer.campaignMeshes??=new Map();renderer.activeCampaignPortraits=new Set();renderer.campaignPortraitBudget=1;const active=new Set(),city=renderer.cityDevelopment?.city;
  for(const e of entities){const d=e.properties?.campaignDecoration;if(!d||e.destroyed||d.kind==='paint')continue;const candidate=city?.society?.citizen(d.candidateId),portraitKey=campaignPortraitKey(d,candidate);renderer.activeCampaignPortraits.add(portraitKey);const offscreen=Number.isFinite(renderer.renderedMinTx)&&(e.x<renderer.renderedMinTx+2||e.x>renderer.renderedMaxTx-1||e.y<renderer.renderedMinTy+2||e.y>renderer.renderedMaxTy-1);if(offscreen||!campaignDecorationHostVisible(renderer,city,d)){const old=renderer.campaignMeshes.get(e.id);if(old)old.visible=false;active.add(e.id);continue;}active.add(e.id);let group=renderer.campaignMeshes.get(e.id);const portrait=campaignPortrait(renderer,THREE,d,candidate),portraitVersion=renderer.campaignPortraits?.get(portraitKey)?.version||0;
     if(!group){group=new THREE.Group();group.userData.campaignDecoration=d;const isPoster=d.kind==='poster'&&d.support?.paper,isWindow=d.kind==='window_flag',isFlag=['flag','window_flag','roof_flag'].includes(d.kind),w=isWindow?.7:isFlag?1.4:2.4,h=isWindow?.45:isFlag?.8:1.2;let texture;const canvas=poster(d,portrait,()=>{if(texture){texture.image=poster(group.userData.campaignDecoration,group.userData.candidatePortrait);texture.needsUpdate=true;}});group.userData.candidatePortrait=portrait;texture=new THREE.CanvasTexture(canvas);texture.magFilter=THREE.NearestFilter;texture.minFilter=THREE.NearestFilter;texture.generateMipmaps=false;texture.colorSpace=THREE.SRGBColorSpace;
      const sign=isPoster?createWallPosterMesh(THREE,texture,d.support):new THREE.Mesh(isFlag?clothFlagGeometry(THREE,w,h):new THREE.PlaneGeometry(w,h),new THREE.MeshLambertMaterial({map:texture,side:THREE.DoubleSide}));sign.userData.partyFlagTexture=texture;if(isPoster)group.renderOrder=31;if(isFlag)sign.userData.flutterPhase=0;if(!isPoster)sign.position.set(isFlag&&!isWindow?w*.5:0,isWindow?0:isFlag?1.6:1.35,0);group.add(sign);
      group.userData.candidatePortraitKey=portraitKey;group.userData.candidatePortraitVersion=portraitVersion;
      if(isFlag&&!isWindow){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.035,.04,2,5),new THREE.MeshLambertMaterial({color:0xa58a60}));pole.position.y=1;group.add(pole);}renderer.scene.add(group);renderer.campaignMeshes.set(e.id,group);
    }
    group.userData.campaignDecoration=d;
    if(group.userData.candidatePortraitKey!==portraitKey||group.userData.candidatePortraitVersion!==portraitVersion){group.userData.candidatePortrait=portrait;group.userData.candidatePortraitKey=portraitKey;group.userData.candidatePortraitVersion=portraitVersion;const texture=group.children[0].userData.partyFlagTexture;texture.image=poster(d,portrait,()=>{texture.image=poster(group.userData.campaignDecoration,group.userData.candidatePortrait);texture.needsUpdate=true;});texture.needsUpdate=true;}
    group.visible=true;if(group.children[0]?.material)group.children[0].material.color.setScalar(flagNightFactor(world));if(['flag','window_flag','roof_flag'].includes(d.kind))animateClothFlag(group.children[0],flagWindTime(renderer),0);group.rotation.y=d.kind==='banner'?(d.rotation||0)*Math.PI/2:0;
    if(d.kind==='poster'&&d.support?.paper){const city=renderer.cityDevelopment?.city;group.position.set(0,0,0);group.visible=!!city&&advertisementSurfaceExists(city,d.support);}
    else group.position.set(e.x,d.height??surfaceElevation(world,e.x,e.y),e.y);
  }
  for(const [id,group]of renderer.campaignMeshes)if(!active.has(id)){renderer.scene.remove(group);group.traverse(o=>{o.userData.partyFlagTexture?.dispose();o.geometry?.dispose();o.material?.dispose();});renderer.campaignMeshes.delete(id);}
  for(const key of renderer.campaignPortraits?.keys()||[])if(!renderer.activeCampaignPortraits.has(key))renderer.campaignPortraits.delete(key);
}
