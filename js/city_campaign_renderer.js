import {createCampaignCanvas} from './city_campaign_composition.js';
import {campaignMaterialKey} from './city_campaign_identity.js';
import {clothFlagGeometry,animateClothFlag,flagWindTime} from './city_flag_animation.js?v=flag-wind-tick-13';
import {surfaceElevation,flagNightFactor} from './city_terrain.js?v=entrance-retaining-clearance-1';
import {createWallPosterMesh,wallPosterRenderOrder} from './city_wall_posters.js';
import {advertisementSurfaceExists} from './city_advertising_surfaces.js';
import {campaignPortrait,campaignPortraitKey} from './city_campaign_portraits.js';
import {isCityBuildingMeshVisible} from './city_building_geometry.js';
import {addCottonWeave} from './cc0_surface_textures.js';
const campaignPreviewRenderers=new WeakMap();

/** Share the world's photographed citizen with the campaign desk under the same render budget. */
export function campaignPreviewPortrait(city,data){
  const host=city&&campaignPreviewRenderers.get(city);
  if(!host||!data)return {portrait:null,version:0};
  const {renderer,THREE}=host,candidate=city.society?.citizen?.(data?.candidateId),
    portrait=campaignPortrait(renderer,THREE,data,candidate),key=campaignPortraitKey(data,candidate);
  renderer.campaignPreviewKeys??=new Set();renderer.campaignPreviewKeys.add(key);
  return {portrait,version:renderer.campaignPortraits?.get(key)?.version||0};
}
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
function poster(d,portrait,onReady=null){return createCampaignCanvas(d,{portrait,onReady});}
export function syncCampaignDecorations(renderer,THREE,entities,world){
  renderer.campaignMeshes??=new Map();renderer.activeCampaignPortraits=new Set(renderer.campaignPreviewKeys||[]);renderer.campaignPreviewKeys=new Set();renderer.campaignPortraitBudget=1;const active=new Set(),city=renderer.cityDevelopment?.city;
  if(city)campaignPreviewRenderers.set(city,{renderer,THREE});
  for(const e of entities){const d=e.properties?.campaignDecoration;if(!d||e.destroyed||d.kind==='paint')continue;const candidate=city?.society?.citizen(d.candidateId),portraitKey=campaignPortraitKey(d,candidate);renderer.activeCampaignPortraits.add(portraitKey);const offscreen=Number.isFinite(renderer.renderedMinTx)&&(e.x<renderer.renderedMinTx+2||e.x>renderer.renderedMaxTx-1||e.y<renderer.renderedMinTy+2||e.y>renderer.renderedMaxTy-1);if(offscreen||!campaignDecorationHostVisible(renderer,city,d)){const old=renderer.campaignMeshes.get(e.id);if(old)old.visible=false;active.add(e.id);continue;}active.add(e.id);let group=renderer.campaignMeshes.get(e.id);const portrait=campaignPortrait(renderer,THREE,d,candidate),portraitVersion=renderer.campaignPortraits?.get(portraitKey)?.version||0,materialKey=campaignMaterialKey(d,portraitVersion);
     if(!group){group=new THREE.Group();group.userData.campaignDecoration=d;const isPoster=d.kind==='poster'&&d.support?.paper,isWindow=d.kind==='window_flag',isFlag=['flag','window_flag','roof_flag'].includes(d.kind),w=isWindow?.7:isFlag?1.4:2.4,h=isWindow?.45:isFlag?.8:1.2;let texture;const canvas=poster(d,portrait,()=>{if(texture){texture.image=poster(group.userData.campaignDecoration,group.userData.candidatePortrait);texture.needsUpdate=true;}});group.userData.candidatePortrait=portrait;texture=new THREE.CanvasTexture(canvas);texture.magFilter=THREE.NearestFilter;texture.minFilter=THREE.NearestFilter;texture.generateMipmaps=false;texture.colorSpace=THREE.SRGBColorSpace;
      const sign=isPoster?createWallPosterMesh(THREE,texture,d.support):new THREE.Mesh(isFlag?clothFlagGeometry(THREE,w,h):new THREE.PlaneGeometry(w,h),new THREE.MeshLambertMaterial({map:texture,side:THREE.DoubleSide}));sign.userData.partyFlagTexture=texture;if(isPoster)group.renderOrder=sign.renderOrder=wallPosterRenderOrder(d.installedAt,e.id??d.id);if(isFlag)sign.userData.flutterPhase=0;if(!isPoster)sign.position.set(isFlag&&!isWindow?w*.5:0,isWindow?0:isFlag?1.6:1.35,0);group.add(sign);
      if(isFlag||d.kind==='banner')addCottonWeave(THREE,sign.material);
      group.userData.candidatePortraitKey=portraitKey;group.userData.candidatePortraitVersion=portraitVersion;group.userData.campaignMaterialKey=materialKey;
      if(isFlag&&!isWindow){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.035,.04,2,5),new THREE.MeshLambertMaterial({color:0xa58a60}));pole.position.y=1;group.add(pole);}renderer.scene.add(group);renderer.campaignMeshes.set(e.id,group);
    }
    group.userData.campaignDecoration=d;
    if(group.userData.candidatePortraitKey!==portraitKey||group.userData.campaignMaterialKey!==materialKey){group.userData.candidatePortrait=portrait;group.userData.candidatePortraitKey=portraitKey;group.userData.candidatePortraitVersion=portraitVersion;group.userData.campaignMaterialKey=materialKey;const texture=group.children[0].userData.partyFlagTexture;texture.image=poster(d,portrait,()=>{texture.image=poster(group.userData.campaignDecoration,group.userData.candidatePortrait);texture.needsUpdate=true;});texture.needsUpdate=true;}
    group.visible=true;if(group.children[0]?.material)group.children[0].material.color.setScalar(flagNightFactor(world));group.traverse(object=>object.material?.emissive?.setHex(renderer.selectedEntityId===e.id?0x3b2d0c:0));if(['flag','window_flag','roof_flag'].includes(d.kind))animateClothFlag(group.children[0],flagWindTime(renderer),0);group.rotation.y=d.kind==='banner'?(d.rotation||0)*Math.PI/2:0;
    if(d.kind==='poster'&&d.support?.paper){const city=renderer.cityDevelopment?.city;group.position.set(0,0,0);group.visible=!!city&&advertisementSurfaceExists(city,d.support);}
    else group.position.set(e.x,d.height??surfaceElevation(world,e.x,e.y),e.y);
  }
  for(const [id,group]of renderer.campaignMeshes)if(!active.has(id)){renderer.scene.remove(group);group.traverse(o=>{o.userData.partyFlagTexture?.dispose();o.geometry?.dispose();o.material?.dispose();});renderer.campaignMeshes.delete(id);}
  for(const key of renderer.campaignPortraits?.keys()||[])if(!renderer.activeCampaignPortraits.has(key))renderer.campaignPortraits.delete(key);
}
