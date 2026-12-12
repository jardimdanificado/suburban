import {buildingFloorDesign} from './city_facade_patterns.js';
import {CITY_FLOOR_HEIGHT} from './city_building_geometry.js';
import {HOUSE_STYLES} from './city_culture.js?v=architecture-silhouette-1';
import {INDUSTRIES} from './city_industries.js';

import {mergeStaticMeshes} from './city_static_mesh.js?v=static-batch-3';
import {architecturePlanFor} from './city_architecture_plans.js';
import {addEstateStructuralDetails} from './city_estate_variations.js';
import {addGalleryStructuralDetails} from './city_gallery_architecture.js';

const archTextureCache=new WeakMap();
export function resolveDutchGableForm(style,variant){
 if(style?.dutchForm!=='context_gable')return style?.dutchForm;
 return style.architectureContext==='new_amsterdam'&&variant%3===0?'curved':'stepped';
}
/** Divide an Amsterdam frontage into narrow bays.
 * All bays belong to one simulated building. */
export function amsterdamTownhouseBays(width,maxBayWidth=3.6){
 const frontage=Number(width),limit=Number(maxBayWidth);
 if(!(frontage>0&&Number.isFinite(frontage))||!(limit>0&&Number.isFinite(limit)))return [];
 const count=Math.max(1,Math.ceil(frontage/limit)),bayWidth=frontage/count;
 return Array.from({length:count},(_,index)=>({index,x:index*bayWidth,width:bayWidth}));
}
/** Each attached house receives its own two-slope roof and street gable. */
export function amsterdamTownhouseRoofSections(width,depth,pitch=.58){
 const buildingDepth=Number(depth);
 if(!(buildingDepth>0&&Number.isFinite(buildingDepth)))return [];
 return amsterdamTownhouseBays(width).map(bay=>({x:bay.x,y:0,width:bay.width,depth:buildingDepth,kind:'gable',axis:'z',pitch,overhang:.045}));
}
/** Exterior joints for New Amsterdam's plank or brick wall fabric. */
export function dutchFacadeCourses(width,depth,floors,material,floorHeight=CITY_FLOOR_HEIGHT){
 const w=Number(width),d=Number(depth),levels=Math.max(0,Math.floor(Number(floors)||0)),h=Number(floorHeight);
 if(!(w>0&&d>0&&h>0)||!Number.isFinite(w)||!Number.isFinite(d)||!Number.isFinite(h))return [];
 if(!['wood_siding','brick'].includes(material))return [];
 const spacing=material==='wood_siding'?.22:.34,lines=[];
 for(let floor=0;floor<levels;floor++){
  const base=floor*h,phase=material==='brick'&&floor%2?spacing/2:0;
  for(let y=base+spacing;y<base+h-.08;y+=spacing){
   lines.push({kind:'horizontal',y,width:w,depth:d,offset:phase,material});
   if(material==='brick')for(let x=phase+.42;x<w;x+=.84)lines.push({kind:'joint',x,y:y-spacing/2,height:spacing,width:.018,depth:d*.025,material});
  }
 }
 return lines;
}
export function architectureGalleryPlan(width,depth,floors,galleryDepth,floorHeight=CITY_FLOOR_HEIGHT){
 const levels=Math.max(1,Math.floor(floors||1)),postsAt=[];
 const frontPostCount=Math.max(2,Math.ceil(width/1.55));
 for(let index=0;index<=frontPostCount;index++)postsAt.push({x:index*width/frontPostCount,z:depth+galleryDepth});
 const sidePostCount=Math.max(2,Math.ceil((depth+galleryDepth)/1.55));
 for(let index=0;index<=sidePostCount;index++){
  const z=index*(depth+galleryDepth)/sidePostCount;
  postsAt.push({x:-galleryDepth,z},{x:width+galleryDepth,z});
 }
 const posts=[...new Map(postsAt.map(point=>[`${Math.round(point.x*100)}:${Math.round(point.z*100)}`,point])).values()];
 const faces=[
  {side:'front',width,depth:galleryDepth,x:width/2,z:depth+galleryDepth/2,rotationAxis:'x',rotation:.1},
  {side:'left',width:galleryDepth,depth:depth+galleryDepth,x:-galleryDepth/2,z:(depth+galleryDepth)/2,rotationAxis:'z',rotation:.1},
  {side:'right',width:galleryDepth,depth:depth+galleryDepth,x:width+galleryDepth/2,z:(depth+galleryDepth)/2,rotationAxis:'z',rotation:-.1},
 ];
 return Array.from({length:levels},(_,floor)=>({floor,deckY:floor*floorHeight+.06,coverY:floor*floorHeight+1.72,faces,posts}));
}
function architectureSurfaceTextures(THREE,kind){
 if(!THREE?.DataTexture)return null;
 let byKind=archTextureCache.get(THREE);
 if(!byKind){byKind=new Map();archTextureCache.set(THREE,byKind);}
 if(byKind.has(kind))return byKind.get(kind);
 const size=32,shade=new Float32Array(size*size),height=new Float32Array(size*size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const n=((Math.imul(x*73856093^y*19349663^(kind.length*83492791),2654435761)>>>0)%100)/100;
  let h=.5,s=.88;
  if(kind==='wood'){
   const grain=Math.sin((x*.9+Math.sin(y*.35)*1.4))*.12,plank=(x%8===0)?-.18:0;
   h=.5+grain+plank+n*.06;s=.84+grain*.4+(x%8===0?-.1:0)+n*.08;
  }else if(kind==='stone'){
   const row=Math.floor(y/8),bx=(x+(row%2)*8)%16,mortar=(y%8===0||bx===0);
   h=mortar?.22:.62+n*.18;s=mortar?.72:.86+n*.14;
  }else if(kind==='roof'){
   const tile=Math.abs(Math.sin((x/size)*Math.PI*4))*.18,course=(y%8===0)?-.14:0;
   h=.45+tile+course+n*.06;s=.82+tile*.5+course+n*.08;
  }else if(kind==='metal'){
   const seam=(x%16===0||y%16===0)?-.12:0;
   h=.52+seam+n*.04;s=.88+seam+n*.06;
  }else if(kind==='foliage'){
   h=.45+Math.sin(x*.7+y*.5)*.16+n*.18;s=.8+n*.2;
  }else{
   h=.5+(n-.5)*.16;s=.90+(n-.5)*.1;
  }
  height[y*size+x]=h;shade[y*size+x]=Math.max(.55,Math.min(1,s));
 }
 const color=new Uint8Array(size*size*4),normal=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x,j=i*4,s=Math.round(shade[i]*255);
  color[j]=s;color[j+1]=s;color[j+2]=s;color[j+3]=255;
  const dx=(height[y*size+(x+1)%size]-height[y*size+(x+size-1)%size])*.7;
  const dy=(height[((y+1)%size)*size+x]-height[((y+size-1)%size)*size+x])*.7;
  const len=Math.hypot(dx,dy,1);
  normal[j]=Math.round((-dx/len*.5+.5)*255);normal[j+1]=Math.round((-dy/len*.5+.5)*255);normal[j+2]=Math.round((1/len*.5+.5)*255);normal[j+3]=255;
 }
 const makeTex=(data,isColor)=>{const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.NearestFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;if(isColor&&THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;};
 const pair={map:makeTex(color,true),normalMap:makeTex(normal,false)};
 byKind.set(kind,pair);
 return pair;
}

// These additions are architectural meshes, not extra simulated rooms. They
// sit on the roof or above head height and never reserve street tiles.
export function addArchitectureVariations(THREE,parent,b,spaces=[],windowDetails=[],entryDoorDetails=null){
 const residential=['residential','super_popular_housing','popular_housing','popular_luxury_housing','luxury_housing'].includes(b.type),civic=['townhall','council_chamber'].includes(b.type),industrial=['industrial_tower','builder','mill','sawmill','foundry','steel_mill','brickworks','glassworks','paper_mill','weaving','cycle_assembler','rubberworks'].includes(b.type)||INDUSTRIES[b.type]?.category==='industry';
 const seed=(Math.imul(b.id+37,2654435761)>>>0),variant=seed%15,mats=new Map(),root=new THREE.Group(),windowControls=new THREE.Group(),windowShutters=[];parent.add(root,windowControls);
 const inferKind=color=>{
  if(color===0x543b2e||color===0x76533b||color===0x80583d)return 'wood';
  if(color===0x303b43||color===0x343a3a)return 'metal';
  if(color===0x59834e||color===0x709b55||color===0x718b43||color===0x547846||color===0x77974e||color===0x4e7542||color===0x6f934c||color===0x4e7948)return 'foliage';
  if(color===0xb77856||color===0xb8ad98||color===0xc7bca7||color===0x879a91)return 'stone';
  return 'plaster';
 };
 const mat=(color,kind=inferKind(color))=>{
  const key=`${color}:${kind}`;
  if(!mats.has(key)){
   const tex=architectureSurfaceTextures(THREE,kind);
   mats.set(key,new THREE.MeshLambertMaterial(tex?{color,map:tex.map,normalMap:tex.normalMap}:{color}));
  }
  return mats.get(key);
 };
 const addBox=(w,h,d,x,y,z,color,kind)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color,kind));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;root.add(m);return m;};
 const box=(w,h,d,x,y,z,color,kind)=>{
  if(w<=0||h<=0||d<=0)return;
  const opening=entryDoorDetails?.unit,side=entryDoorDetails?.side,bandBottom=y-h/2,bandTop=y+h/2;
  if(opening&&h<=.24&&bandBottom<1.45&&bandTop>0){
   const frontSide=side==='front'||side==='back',along=frontSide?opening.x+.5:opening.y+.5,halfOpening=.25;
   const onFacade=frontSide?d<=.24&&Math.abs(z-(side==='front'?b.depth:0))<=.24:w<=.24&&Math.abs(x-(side==='right'?b.width:0))<=.24;
   if(onFacade){
    const start=frontSide?x-w/2:z-d/2,end=frontSide?x+w/2:z+d/2,left=along-halfOpening,right=along+halfOpening;
    if(start<right&&end>left){
     let first=null;
     if(start<left)first=addBox(frontSide?left-start:w,h,frontSide?d:left-start,frontSide?(start+left)/2:x,y,frontSide?z:(start+left)/2,color);
     if(end>right){const second=addBox(frontSide?end-right:w,h,frontSide?d:end-right,frontSide?(right+end)/2:x,y,frontSide?z:(right+end)/2,color);first??=second;}
     return first;
    }
   }
  }
  return addBox(w,h,d,x,y,z,color,kind);
 };
 const cylinder=(r,h,x,y,z,color,kind)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,8),mat(color,kind));m.position.set(x,y,z);m.castShadow=true;root.add(m);return m;};
 const leaf=(r,x,y,z,color)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,6,5),mat(color,'foliage'));m.position.set(x,y,z);m.castShadow=true;root.add(m);return m;};
 const style=HOUSE_STYLES[b.architecture]||HOUSE_STYLES.modern,roofColor=style.roof,wood=0x543b2e,metal=0x303b43,cream=style.trim??0xfff3df,green=0x59834e,clay=0xb77856,roof=b.floors*CITY_FLOOR_HEIGHT,front=b.depth,roofX=b.roofX??0,roofY=b.roofY??0,roofWidth=b.roofWidth??b.width,roofDepth=b.roofDepth??b.depth;
 const structuralPlan=architecturePlanFor(b); if(structuralPlan){addEstateStructuralDetails(THREE,root,b,style,structuralPlan);addGalleryStructuralDetails(THREE,root,b,style,structuralPlan);}
 const balcony=space=>{
  const {floor,side,width,depth,planters}=space,along=space.doorAlong??space.along,y=floor*CITY_FLOOR_HEIGHT,axisX=side==='front'||side==='back',normal=side==='front'?1:side==='back'?-1:side==='left'?-1:1,colonial=style.motif==='portuguese_colonial',railStyle=space.balconyStyle||'iron',deckColor=colonial?(colonialForm==='rural'?0x76533b:colonialForm==='quinta'?0xd1c09e:0xc9b99d):railStyle==='wood'?0x76533b:roofColor,railColor=railStyle==='stone'?style.trim:railStyle==='wood'?0x76533b:colonial&&colonialForm==='rural'?0x76533b:metal;
  const wall=side==='front'?b.depth:side==='back'?0:side==='left'?0:b.width,center=wall+normal*depth/2,edge=wall+normal*(depth+.04);
  if(axisX){box(width,.13,depth+.08,along,y+.06,center,deckColor);box(width,.085,.07,along,y+.7,edge,railColor);
   for(const dx of [-width/2+.04,width/2-.04])box(.07,.68,depth,along+dx,y+.37,wall+normal*depth/2,colonial?cream:railColor);
   const count=Math.max(2,Math.floor(width/(railStyle==='stone'?.38:.5)));for(let n=0;n<=count;n++){const x=along-width/2+n*width/count,postWidth=railStyle==='stone'?.075:railStyle==='wood'?.06:.035;box(postWidth,railStyle==='stone'?.48:.64,.045,x,y+(railStyle==='stone'?.31:.37),edge,railColor);if(railStyle==='lattice'&&n<count){for(const direction of [-1,1]){const brace=box(.035,.62,.035,x+width/count*.5,y+.37,edge,railColor);brace.rotation.z=direction*.48;}}else if(colonial&&n<count)box(.12,.1,.045,x+width/count*.5,y+.37,edge,railColor);}
   if(planters)for(const dx of [-width*.28,width*.28]){const px=along+dx,pz=wall+normal*(depth-.12);box(.3,.18,.2,px,y+.17,pz,clay);for(let leafIndex=0;leafIndex<3;leafIndex++)leaf(.1,px+(leafIndex-1)*.1,y+.32+(leafIndex%2)*.07,pz,leafIndex===1?green:0x709b55);}
  }else{box(depth+.08,.13,width,center,y+.06,along,deckColor);box(.07,.085,width,edge,y+.7,along,railColor);
   for(const dz of [-width/2+.04,width/2-.04])box(depth,.68,.07,wall+normal*depth/2,y+.37,along+dz,colonial?cream:railColor);
   const count=Math.max(2,Math.floor(width/(railStyle==='stone'?.38:.5)));for(let n=0;n<=count;n++){const z=along-width/2+n*width/count,postWidth=railStyle==='stone'?.075:railStyle==='wood'?.06:.035;box(.045,railStyle==='stone'?.48:.64,postWidth,edge,y+(railStyle==='stone'?.31:.37),z,railColor);if(railStyle==='lattice'&&n<count){for(const direction of [-1,1]){const brace=box(.035,.62,.035,edge,y+.37,z+width/count*.5,railColor);brace.rotation.x=direction*.48;}}else if(colonial&&n<count)box(.045,.1,.12,edge,y+.37,z+width/count*.5,railColor);}
   if(planters)for(const dz of [-width*.28,width*.28]){const px=wall+normal*(depth-.12),pz=along+dz;box(.2,.18,.3,px,y+.17,pz,clay);for(let leafIndex=0;leafIndex<3;leafIndex++)leaf(.1,px,y+.32+(leafIndex%2)*.07,pz+(leafIndex-1)*.1,leafIndex===1?green:0x709b55);}
  }
  return {y,axisX,wall,normal};
 };
 const furnishedBalcony=space=>{
  const pos=balcony(space),{y,axisX,wall,normal}=pos,door=space.doorAlong,gallery=space.balconyStyle==='wood'||style.dutchForm==='gallery'||style.dutchForm==='shed_gallery',postColor=style.motif==='portuguese_colonial'?(colonialForm==='rural'?0x76533b:colonialForm==='barroco'?style.accent:metal):wood;
  if(gallery){
   if(axisX){for(const dx of [-space.width/2+.08,space.width/2-.08])box(.09,1.42,.09,door+dx,y+.72,wall+normal*(space.depth-.04),postColor);box(space.width,.09,space.depth,door,y+1.45,wall+normal*space.depth*.5,roofColor);for(let beam=0;beam<4;beam++)box(.035,.05,space.depth,door-space.width*.42+beam*space.width*.28,y+1.52,wall+normal*space.depth*.5,wood);}
   else{for(const dz of [-space.width/2+.08,space.width/2-.08])box(.09,1.42,.09,wall+normal*(space.depth-.04),y+.72,door+dz,postColor);box(space.depth,.09,space.width,wall+normal*space.depth*.5,y+1.45,door,roofColor);for(let beam=0;beam<4;beam++)box(space.depth,.05,.035,wall+normal*space.depth*.5,y+1.52,door-space.width*.42+beam*space.width*.28,wood);}
  }else if(space.balconyStyle==='stone'){
   const cap=axisX?box(space.width,.06,.08,door,y+.66,wall+normal*(space.depth+.04),style.trim):box(.08,.06,space.width,wall+normal*(space.depth+.04),y+.66,door,style.trim);
  }else if(space.balconyStyle==='iron'){
   if(axisX){for(const dx of [-.25,.25])box(.035,.8,.05,door+dx,y+.4,wall+normal*(space.depth+.04),style.accent);}
   else for(const dz of [-.25,.25])box(.05,.8,.035,wall+normal*(space.depth+.04),y+.4,door+dz,style.accent);
  }
 };
 const motif=style.motif,colonialFacade=motif==='portuguese_colonial'||motif==='dutch_colonial',accent=style.accent??clay,trim=style.trim??cream,colonialForm=style.colonialForm??style.dutchForm??'sobrado',sertanejoForm=style.sertanejoForm??'taipa';
 // Only the legacy kit with two differently colored side panels needs compact ornaments.
 const compactWindowDecorations=!style.motif&&variant%3===0;
 const frontWindows=new Set(windowDetails.filter(d=>d.side==='front').map(d=>`${d.unit.z}:${Math.floor(d.unit.x)}`));
 const frontDoorAlong=entryDoorDetails?.side==='front'?entryDoorDetails.unit.x+.5:null,frontDoorGap=(x,half=.48)=>frontDoorAlong!==null&&Math.abs(x-frontDoorAlong)<half;
 const frontRail=(start,end,height,depth,y,z,color)=>{
  if(frontDoorAlong===null||frontDoorAlong+.48<=start||frontDoorAlong-.48>=end){box(end-start,height,depth,(start+end)/2,y,z,color);return;}
  const gapStart=frontDoorAlong-.48,gapEnd=frontDoorAlong+.48;
  if(gapStart>start)box(gapStart-start,height,depth,(start+gapStart)/2,y,z,color);
  if(gapEnd<end)box(end-gapEnd,height,depth,(gapEnd+end)/2,y,z,color);
 };
 if(!residential&&b.type!=='jail'&&style.motif){
  box(b.width+.12,.11,.16,b.width/2,1.58,front+.08,trim);
  if(motif==='gingerbread')for(let i=0;i<Math.max(3,Math.floor(b.width*1.5));i++){const x=.12+i*(b.width-.24)/Math.max(2,Math.floor(b.width*1.5)-1);box(.07,.2,.07,x,1.8,front+.16,i%2?accent:roofColor);box(.19,.055,.08,x,1.92,front+.16,trim);}
  else if(motif==='chattel'||motif==='shotgun')for(let x=.4;x<b.width-.12;x+=.8){for(const side of [-1,1])box(.09,.48,.09,x+side*.29,1.05,front+.15,accent);box(.7,.07,.13,x,1.31,front+.17,trim);}
  else if(motif==='stilt')for(const x of [.22,b.width-.22]){box(.12,1.15,.12,x,.58,front+.12,accent);box(.19,.1,.19,x,1.17,front+.12,trim);}
  else if(motif==='coral')for(const x of [.13,b.width-.13])for(let row=0;row<4;row++)box(.15,.2,.1,x,.36+row*.32,front+.1,row%2?accent:trim);
  else if(motif==='breeze')for(let i=0;i<Math.max(3,Math.floor(b.width*1.3));i++){const x=.16+i*(b.width-.32)/Math.max(2,Math.floor(b.width*1.3)-1);if(i%2===0){box(.18,.18,.1,x,.82,front+.16,accent);box(.18,.18,.1,x,1.1,front+.16,trim);}}
  else if(motif==='colonial')for(const x of [.25,b.width-.25]){cylinder(.075,1.5,x,.78,front+.16,trim);box(.17,.1,.17,x,1.55,front+.16,accent);}
  else if(motif==='art_deco')for(const x of [.18,b.width-.18]){box(.13,1.8,.14,x,.9,front+.12,accent);box(.24,.1,.2,x,1.75,front+.13,trim);}
  else if(motif==='courtyard'){for(const x of [.2,b.width-.2])box(.08,.6,.08,x,1.3,front+.15,accent);box(b.width-.3,.08,.12,b.width/2,1.65,front+.15,trim);}
  else if(motif==='sertanejo'){for(const x of [.14,b.width-.14]){box(.16,1.25,.11,x,.63,front+.08,accent);box(.24,.09,.15,x,1.28,front+.11,trim);}box(b.width-.28,.1,.14,b.width/2,1.52,front+.08,trim);}
  else if(motif==='tin')for(let i=0;i<=Math.max(3,Math.floor(b.width/.3));i++){const x=.12+i*(b.width-.24)/Math.max(3,Math.floor(b.width/.3));box(.035,.12,.18,x,1.65,front+.12,i%2?accent:trim);}
 }
 if(residential){
  // Several recognizable silhouettes, rather than one tiny accessory.
  for(const space of spaces.filter(s=>s.kind==='balcony'))furnishedBalcony(space);
  if(motif==='sertanejo'){
   const porch=sertanejoForm==='alpendre'||sertanejoForm==='fazenda'?Math.min(.78,Math.max(.52,b.depth*.25)):.34;
   if(sertanejoForm==='alpendre'||sertanejoForm==='fazenda'){
    box(b.width+.12,.11,porch,b.width/2,1.67,front+porch*.43,roofColor);
    const postCount=Math.max(2,Math.floor(b.width/1.7));for(let i=0;i<=postCount;i++){const x=.2+i*(b.width-.4)/postCount;if(frontDoorGap(x,.16))continue;box(.1,1.62,.1,x,.81,front+porch*.78,sertanejoForm==='fazenda'?wood:trim);box(.18,.09,.18,x,1.64,front+porch*.78,accent);}
    if(sertanejoForm==='fazenda'){frontRail(.16,b.width-.16,.075,.07,.72,front+porch*.94,wood);for(let i=0;i<=Math.max(2,Math.floor(b.width/.48));i++){const x=.16+i*(b.width-.32)/Math.max(2,Math.floor(b.width/.48));if(!frontDoorGap(x))box(.035,.5,.04,x,.39,front+porch*.94,trim);}}
   }else if(sertanejoForm==='platibanda'){
    box(b.width+.12,.15,.17,b.width/2,roof+.12,front+.04,trim);for(const x of [.2,b.width-.2])box(.12,.3,.14,x,roof+.33,front+.05,accent);
   }else{
    for(const x of [.16,b.width-.16]){box(.16,1.25,.12,x,.63,front+.08,accent);box(.24,.09,.16,x,1.28,front+.11,trim);}
    box(b.width+.08,.1,.32,b.width/2,.2,front+.04,style.sertanejoForm==='pedra'?accent:roofColor);
   }
   const frame=style.trim;for(const {unit,side} of windowDetails){if(side!=='front'&&side!=='back')continue;if(!unit?.hasWindow)continue;const sign=side==='front'?1:-1,x=unit.x+.5,z=unit.y+(sign>0?1:0)+sign*.075,y=unit.z*CITY_FLOOR_HEIGHT+.96;for(const shutterSide of [-1,1])box(.12,.52,.055,x+shutterSide*.22,y,z,frame);box(.5,.055,.08,x,y+.32,z,accent);}
  }else if(motif==='gingerbread'){
   const porch=.72;box(b.width+.12,.1,porch,b.width/2,1.68,front+porch*.42,roofColor);
   for(const x of [.22,b.width-.22]){box(.09,1.62,.09,x,.81,front+porch*.76,wood);box(.18,.09,.18,x,1.65,front+porch*.76,trim);}
   for(let i=0;i<Math.max(3,Math.floor(b.width*2));i++){const x=.12+i*(b.width-.24)/Math.max(2,Math.floor(b.width*2)-1);box(.07,.22,.07,x,1.88,front+.18,i%2?accent:trim);box(.2,.055,.08,x,1.99,front+.18,roofColor);}
   for(let floor=0;floor<b.floors;floor++)for(let x=.35;x<b.width-.2;x+=1.15){box(.07,.28,.08,x,floor*CITY_FLOOR_HEIGHT+1.05,front+.15,accent);box(.36,.055,.08,x,floor*CITY_FLOOR_HEIGHT+1.21,front+.15,trim);}
  }else if(motif==='chattel'){
   const porch=.58;box(b.width+.14,.1,porch,b.width/2,1.58,front+porch*.42,roofColor);
   for(const x of [.2,b.width-.2]){box(.1,1.54,.1,x,.77,front+porch*.78,wood);box(.15,.11,.15,x,1.56,front+porch*.78,trim);}
   for(let i=0;i<Math.max(3,Math.floor(b.width*2));i++){const x=.16+i*(b.width-.32)/Math.max(2,Math.floor(b.width*2)-1);box(.055,.55,.07,x,.35,front+.12,i%2?accent:trim);}
   for(let floor=0;floor<b.floors;floor++)for(let x=.45;x<b.width-.2;x+=1.1){box(.11,.42,.09,x-.34,floor*CITY_FLOOR_HEIGHT+.94,front+.14,accent);box(.11,.42,.09,x+.34,floor*CITY_FLOOR_HEIGHT+.94,front+.14,accent);}
  }else if(motif==='shotgun'){
   const porch=Math.max(.62,Math.min(.9,b.depth*.28));box(b.width+.16,.11,porch,b.width/2,1.72,front+porch*.42,roofColor);
   const count=Math.max(2,Math.floor(b.width/.8));for(let i=0;i<=count;i++){const x=.16+i*(b.width-.32)/count;if(frontDoorGap(x,.16))continue;box(.07,1.68,.08,x,.84,front+porch*.76,wood);box(.15,.1,.15,x,1.7,front+porch*.76,trim);}
   frontRail(.15,b.width-.15,.07,.07,.72,front+porch*.94,accent);
   for(let x=.4;x<b.width-.2;x+=1.05)for(const side of [-1,1])box(.085,.42,.09,x+side*.34,.98,front+.15,accent);
  }else if(motif==='stilt'){
   for(const x of [.24,b.width-.24])for(const z of [.22,b.depth-.22]){box(.12,1.12,.12,x,.56,z,wood,'wood');box(.2,.11,.2,x,1.12,z,trim,'stone');}
   for(const x of [.32,b.width-.32]){box(.09,1.25,.09,x,.625,front+.1,accent);box(.09,1.25,.09,x,.625,.1,accent);}
   const porch=.68;box(b.width+.12,.1,porch,b.width/2,1.45,front+porch*.42,roofColor,'roof');
   for(const x of [.2,b.width-.2])if(!frontDoorGap(x,.16)){box(.09,1.42,.09,x,.71,front+porch*.82,wood,'wood');box(.16,.08,.16,x,1.4,front+porch*.82,trim,'wood');}
   frontRail(.15,b.width-.15,.06,.06,.86,front+porch*.88,trim,'wood');
   for(let i=0;i<=Math.max(2,Math.floor(b.width/.5));i++){const x=.15+i*(b.width-.3)/Math.max(2,Math.floor(b.width/.5));if(!frontDoorGap(x))box(.04,.56,.045,x,1.15,front+porch*.88,trim,'wood');}
  }else if(motif==='coral'){
   for(const x of [.12,b.width-.12])for(let floor=0;floor<b.floors;floor++)for(let row=0;row<4;row++)box(.16,.22,.1,x,floor*CITY_FLOOR_HEIGHT+.32+row*.36,front+.08,row%2?accent:trim);
   for(let x=.3;x<b.width-.15;x+=.9){box(.48,.08,.11,x,1.52,front+.1,accent);box(.34,.055,.13,x,1.62,front+.1,trim);}
   box(b.width+.1,.12,.34,b.width/2,.22,front+.05,roofColor);
  }else if(motif==='breeze'){
   for(let floor=0;floor<b.floors;floor++){
    const y=floor*CITY_FLOOR_HEIGHT+.43,columns=Math.max(3,Math.floor(b.width*1.5));
    for(let i=0;i<columns;i++){const x=.15+i*(b.width-.3)/Math.max(1,columns-1);if(i%2===0){box(.16,.18,.1,x,y,front+.14,accent);box(.16,.18,.1,x,y+.27,front+.14,trim);}}
   }
   for(const x of [.16,b.width-.16])box(.12,b.floors*CITY_FLOOR_HEIGHT,.12,x,b.floors*CITY_FLOOR_HEIGHT/2,front+.05,trim);
   box(b.width+.12,.12,.52,b.width/2,1.68,front+.22,roofColor,'roof');
   for(const x of [.22,b.width-.22])box(.07,.24,.28,x,1.52,front+.16,trim,'stone');
  }else if(motif==='colonial'){
   const porch=Math.min(.74,Math.max(.5,b.depth*.24));box(b.width+.16,.12,porch,b.width/2,1.7,front+porch*.4,roofColor);
   const count=Math.max(2,Math.floor(b.width/1.2));for(let i=0;i<=count;i++){const x=.22+i*(b.width-.44)/count;cylinder(.075,1.62,x,.82,front+porch*.78,trim);box(.18,.1,.18,x,1.65,front+porch*.78,accent);}
   frontRail(.15,b.width-.15,.075,.07,.75,front+porch*.94,accent);
   for(let x=.4;x<b.width-.2;x+=1.05){box(.11,.36,.1,x-.34,1.05,front+.13,accent);box(.11,.36,.1,x+.34,1.05,front+.13,accent);box(.82,.07,.16,x,1.27,front+.15,trim);}
  }else if(motif==='art_deco'){
   for(const x of [.2,b.width-.2]){box(.14,b.floors*CITY_FLOOR_HEIGHT,.15,x,b.floors*CITY_FLOOR_HEIGHT/2,front+.06,accent);box(.25,.12,.2,x,b.floors*CITY_FLOOR_HEIGHT-.18,front+.07,trim);}
   const width=Math.min(1.25,b.width-.3);for(let tier=0;tier<4;tier++)box(Math.max(.25,width-tier*.18,.1),.1,.14,b.width/2,1.32+tier*.15,front+.13, tier%2?trim:accent);
   for(let x=.32;x<b.width-.1;x+=1.15)for(let floor=0;floor<b.floors;floor++){box(.09,.68,.1,x,floor*CITY_FLOOR_HEIGHT+.92,front+.14,accent);box(.22,.08,.13,x,floor*CITY_FLOOR_HEIGHT+1.28,front+.16,trim);}
  }else if(motif==='courtyard'&&b.architecturePlan!=='courtyard'){
   const pergolaY=roof+1.22;
   for(const x of [.25,b.width-.25]){box(.11,1.2,.11,x,roof+.6,b.depth*.6,wood,'wood');box(.2,.12,.2,x,roof+1.16,b.depth*.6,accent,'wood');}
   for(let i=0;i<Math.max(3,Math.floor(b.width/.45));i++){const x=.2+i*(b.width-.4)/Math.max(2,Math.floor(b.width/.45)-1);box(.055,.07,b.depth*.35,x,pergolaY,b.depth*.6,trim,'wood');}
   box(b.width+.1,.1,.36,b.width/2,1.7,front+.18,roofColor,'roof');
   for(const x of [.24,b.width-.24])box(.07,.22,.22,x,1.55,front+.12,trim,'stone');
   for(let x=.4;x<b.width-.2;x+=1.1){box(.38,.18,.24,x,.42,front+.14,accent,'stone');box(.3,.22,.2,x,.62,front+.14,green,'foliage');}
  }else if(motif==='tin'){
   for(let i=0;i<=Math.max(3,Math.floor(b.width/.28));i++){const x=.12+i*(b.width-.24)/Math.max(3,Math.floor(b.width/.28));box(.035,.08,.52,x,b.floors*CITY_FLOOR_HEIGHT+.04,b.depth/2,metal,'metal');}
   box(b.width+.16,.1,.2,b.width/2,1.62,front+.08,accent,'metal');
   for(const x of [.2,b.width-.2]){box(.12,.18,.18,x,1.49,front+.1,trim,'metal');box(.08,1.42,.08,x,.71,front+.12,wood,'wood');}
   for(let floor=0;floor<b.floors;floor++)for(let x=.42;x<b.width-.1;x+=1.15){box(.1,.38,.08,x-.32,floor*CITY_FLOOR_HEIGHT+.92,front+.14,accent);box(.1,.38,.08,x+.32,floor*CITY_FLOOR_HEIGHT+.92,front+.14,accent);}
  }
  // Distinct horizontal floor bands leave the window openings unobstructed.
  if(b.type!=='jail'&&!colonialFacade&&(variant===2||variant===4))for(let floor=1;floor<b.floors;floor++)box(b.width+.1,.12,.16,b.width/2,floor*CITY_FLOOR_HEIGHT+.12,front+.045,variant===2?cream:roofColor);
  if(b.type!=='jail'&&!colonialFacade)for(let floor=0;floor<b.floors;floor++)for(let col=0;col<b.width;col++){
   const x=col+.5,y=floor*CITY_FLOOR_HEIGHT;if(!frontWindows.has(`${floor}:${col}`))continue;if(spaces.some(s=>s.kind==='balcony'&&s.floor===floor&&['front','back'].includes(s.side)&&Math.abs(s.doorAlong-x)<.1))continue;
   if(compactWindowDecorations){
    if((col+variant)%3===0){box(.4,.08,.13,x,y+.6,front+.12,wood);box(.32,.08,.1,x,y+.69,front+.14,green);}
   }else{
    if((col+variant)%3===0){box(.52,.12,.22,x,y+.62,front+.13,clay);box(.4,.18,.18,x,y+.76,front+.14,green);}
    else if((col+variant)%4===0){const awning=box(.65,.08,.32,x,y+1.32,front+.16,variant%2?0xb97a60:0x90a6a0);if(awning)awning.rotation.x=.15;}
   }
  }
  if(b.type!=='jail'&&!colonialFacade&&['gingerbread','island_cottage','shotgun','chattel_house','colonial_veranda','pastel_cottage','veranda_duplex','stilt_house','breezeway_house','coral_gable','wraparound_veranda','st_lucia_villa'].includes(b.architecture)){
   const porchDepth=['shotgun','stilt_house','wraparound_veranda'].includes(b.architecture)?.78:.62,porchY=1.72,postXs=[.28,b.width-.28];
   box(b.width+.16,.12,porchDepth,b.width/2,porchY,front+porchDepth*.42,roofColor);
   for(const x of postXs)if(!frontDoorGap(x,.16)){box(.11,1.68,.11,x,.84,front+porchDepth*.75,wood);box(.2,.1,.2,x,1.7,front+porchDepth*.75,cream);}
   const railStart=.18,railEnd=b.width-.18;frontRail(railStart,railEnd,.07,.07,.72,front+porchDepth*.94,wood);
   const railCount=Math.max(2,Math.floor(b.width/.42));for(let i=0;i<=railCount;i++){const x=railStart+i*(railEnd-railStart)/railCount;if(!frontDoorGap(x))box(.045,.62,.045,x,.39,front+porchDepth*.94,cream);}
   for(let col=0;col<b.width;col++)if((col+variant)%2===0){
    const x=col+.5;for(const side of [-1,1])box(.12,.52,.11,x+side*.34,1.08,front+.14,variant%2?0x4c7573:0x9b5f4e);
    if(b.architecture==='gingerbread')for(const side of [-1,1])box(.25,.07,.12,x+side*.4,1.43,front+.2,cream);
   }
   if(b.architecture==='gingerbread')for(let i=0;i<Math.min(7,b.width*2);i++)box(.07,.2,.07,.2+i*(b.width-.4)/Math.max(1,Math.min(7,b.width*2)-1),1.82,front+.31,i%2?0xe7cb9e:0xc47768);
  }
  if(b.type!=='jail'&&!colonialFacade&&b.architecture==='coastal_concrete'){
   for(const x of [.12,b.width-.12])box(.12,.32,b.depth+.08,x,roof+.12,b.depth/2,cream);
   const cistern=new THREE.Mesh(new THREE.CylinderGeometry(.38,.4,.72,8),mat(0x879a91));cistern.position.set(b.width*.72,roof+.55,b.depth*.68);cistern.castShadow=true;root.add(cistern);
   for(let col=0;col<b.width;col+=2){box(.62,.72,.1,col+.5,.98,front+.15,variant%2?0x597e79:0x8c6555);box(.72,.09,.15,col+.5,1.38,front+.19,cream);}
  }
  // Fifteen facade treatments add recognizable island details: shutters,
  // jalousie screens, painted brackets, breeze blocks and deep shade eaves.
  const facadePalette=[0x42847c,0xd4775e,0xe3bd63,0x657d9a,0xa45d54,0x71936c,0x9e7798,0xc78358,0x528d91,0xdda77e,0x6d7d54,0x8498a6,0xb75f56,0x5e8173,0xd0ad59];
  if(b.type!=='jail'&&compactWindowDecorations){for(let col=0;col<b.width;col++){const x=col+.5;for(let floor=0;floor<b.floors;floor++)if(frontWindows.has(`${floor}:${col}`)){box(.07,.42,.05,x-.31,floor*CITY_FLOOR_HEIGHT+.94,front+.12,roofColor);box(.07,.42,.05,x+.31,floor*CITY_FLOOR_HEIGHT+.94,front+.12,roofColor);}}}
  else if(b.type!=='jail'&&!colonialFacade&&variant%3===0){for(let col=0;col<b.width;col++){const x=col+.5;for(let floor=0;floor<b.floors;floor++)if(frontWindows.has(`${floor}:${col}`)){box(.12,.5,.1,x-.34,floor*CITY_FLOOR_HEIGHT+.9,front+.14,facadePalette[variant]);box(.12,.5,.1,x+.34,floor*CITY_FLOOR_HEIGHT+.9,front+.14,facadePalette[(variant+3)%15]);}}}
  else if(b.type!=='jail'&&!colonialFacade&&variant%3===1){const count=Math.max(2,b.width*2);for(let i=0;i<count;i++){const x=.2+i*Math.max(.1,(b.width-.4)/(count-1));box(.075,.34,.07,x,1.08,front+.16,facadePalette[variant]);box(.23,.055,.12,x,1.29,front+.19,cream);}}
  else if(b.type!=='jail'&&!colonialFacade){for(const x of [.22,b.width-.22]){box(.14,1.25,.14,x,.62,front+.1,facadePalette[variant]);box(.34,.12,.2,x,1.28,front+.14,cream);}}
 if(b.type!=='jail'&&style.roofKind==='flat'){
   // A sizable roof garden or shaded terrace, inside the roof footprint.
   const y=roof+.17;
   for(const z of [roofY+.12,roofY+roofDepth-.12])box(roofWidth-.2,.38,.1,roofX+roofWidth/2,y+.19,z,cream);
   for(const x of [roofX+.12,roofX+roofWidth-.12])box(.1,.38,roofDepth-.2,x,y+.19,roofY+roofDepth/2,cream);
   if(variant===0||variant===3){
    for(const x of [roofX+.45,roofX+roofWidth-.45])for(const z of [roofY+.45,roofY+roofDepth-.45]){box(.13,1.35,.13,x,y+.7,z,wood);box(.6,.24,.45,x,y+.12,z,clay);box(.5,.42,.35,x,y+.42,z,green);}
    for(const z of [roofY+.45,roofY+roofDepth-.45])box(Math.max(.2,roofWidth-.9),.12,.12,roofX+roofWidth/2,y+1.4,z,wood);
    for(let i=0;i<4;i++)box(.1,.09,Math.max(.3,roofDepth-.9),roofX+.55+i*Math.max(.15,(roofWidth-1.1)/3),y+1.48,roofY+roofDepth/2,wood);
   }else{
    for(const x of [roofX+.4,roofX+roofWidth-.4])box(.07,1.15,.07,x,y+.58,roofY+roofDepth*.5,wood);
    box(Math.max(.1,roofWidth-.8),.04,.04,roofX+roofWidth/2,y+1.1,roofY+roofDepth*.5,metal);
    for(let i=0;i<4;i++)box(.3,.5,.035,roofX+.65+i*Math.max(.28,(roofWidth-1.3)/3),y+.84,roofY+roofDepth*.5,[cream,0x9eb9c7,0xc7836d,0xe0c773][i]);
   }
  }
 }else if(!civic){
  if(b.type==='office_tower'){
   // Recessed terraces keep the roofline clear of the old post-and-slab cap.
   for(const space of spaces.filter(s=>s.kind==='balcony'))furnishedBalcony(space);
  }else if(industrial){
   // Large roof equipment and alternating shed forms identify workshops.
   if(variant===0||variant===2){const count=1+seed%2;for(let i=0;i<count;i++){const x=b.width*(i+1)/(count+1);cylinder(.25,1.75,x,roof+.98,b.depth*.48,metal);cylinder(.34,.16,x,roof+1.88,b.depth*.48,cream);}}
   else if(variant===1){for(const x of [b.width*.3,b.width*.7]){cylinder(.38,1.15,x,roof+.68,b.depth*.5,0x9aabb0);cylinder(.43,.13,x,roof+1.3,b.depth*.5,metal);}}
   else {box(Math.max(.8,b.width*.65),1.1,Math.max(.65,b.depth*.45),b.width*.5,roof+.67,b.depth*.5,variant===3?0xb97559:0x7d9598);box(Math.max(.9,b.width*.72),.15,Math.max(.75,b.depth*.53),b.width*.5,roof+1.3,b.depth*.5,metal);}
   box(Math.max(.8,b.width*.55),.35,Math.max(.65,b.depth*.36),b.width*.5,roof+.29,b.depth*.7,0x89999a);
   for(const space of spaces.filter(s=>s.kind==='balcony'))furnishedBalcony(space);
 }else if(['police_station','jail','crematorium','iml','courthouse','council_oversight_office','clinic','library'].includes(b.type)){
   const palettes={police_station:[0x314a63,0xe1d5b8],jail:[0x5d574f,0xb9a88c],crematorium:[0x8c5f4b,0xe8d9bd],iml:[0x557078,0xe8eae2],courthouse:[0x4f6168,0xf2eadb],council_oversight_office:[0x53736b,0xded4b7],clinic:[0x447d6d,0xf2f4ef],library:[0x7a513b,0xe9dcc2]},[accent,light]=palettes[b.type];
   const porch=Math.min(.88,Math.max(.58,b.depth*.24)),frontZ=b.depth+porch*.52,brass=0xc8a454,copper=0x4f7d6e;
   // Full-height corner pilasters and continuous cornice tie all floors together.
   for(const px of [.1,b.width-.1])for(const pz of [.1,b.depth-.1])box(.18,roof,.18,px,roof/2,pz,light,'stone');
   for(let f=1;f<=b.floors;f++){
    const cy=f*CITY_FLOOR_HEIGHT-.04;
    box(b.width+.18,.1,.14,b.width/2,cy,b.depth+.02,light,'stone');
    box(b.width+.18,.1,.14,b.width/2,cy,-.02,light,'stone');
    box(.14,.1,b.depth+.18,-.02,cy,b.depth/2,light,'stone');
    box(.14,.1,b.depth+.18,b.width+.02,cy,b.depth/2,light,'stone');
   }
   if(b.type==='courthouse'){
    // Monumental multi-story colonnade (never blocking the doorway), classical pediment, and rooftop justice dome.
    const porticoZ=b.depth+porch*.56,colH=Math.min(roof-.08,Math.max(1.72,Math.min(2,b.floors)*CITY_FLOOR_HEIGHT-.12));
    const columns=Math.max(4,Math.floor(b.width/1.05)-(Math.floor(b.width/1.05)%2)),columnStart=Math.max(.34,(b.width-(columns-1)*Math.min(1.15,(b.width-.68)/(columns-1)))/2),columnGap=(b.width-2*columnStart)/(columns-1);
    box(b.width+.32,.22,.34,b.width/2,.11,b.depth+.16,0xb8ad98,'stone');
    box(b.width+.18,.14,porch,b.width/2,colH+.07,b.depth+porch*.5,light,'stone');
    for(let i=0;i<columns;i++){
     const x=columnStart+i*columnGap;
     if(frontDoorGap(x,.46))continue;
     cylinder(.13,colH-.22,x,colH/2+.02,porticoZ,light,'stone');
     cylinder(.2,.14,x,.2,porticoZ,0xc7bca7,'stone');
     cylinder(.2,.12,x,colH-.04,porticoZ,0xc7bca7,'stone');
    }
    box(b.width+.28,.22,.24,b.width/2,colH+.14,porticoZ,light,'stone');
    box(b.width+.36,.09,.28,b.width/2,colH+.28,porticoZ,accent,'stone');
    const pedY=colH+.32,pedimentShape=new THREE.Shape();pedimentShape.moveTo(0,0);pedimentShape.lineTo(b.width/2,.58);pedimentShape.lineTo(b.width,0);pedimentShape.closePath();
    const pediment=new THREE.Mesh(new THREE.ExtrudeGeometry(pedimentShape,{depth:.14,bevelEnabled:false}),mat(light,'stone'));pediment.position.set(0,pedY,porticoZ-.04);pediment.castShadow=true;root.add(pediment);
    const seal=new THREE.Mesh(new THREE.TorusGeometry(.2,.038,6,16),mat(brass,'metal'));seal.position.set(b.width/2,pedY+.24,porticoZ+.12);root.add(seal);
    // Rooftop parapet balustrade + stepped drum + dome + finial spire.
    for(const z of [.12,b.depth-.12])box(b.width-.2,.28,.1,b.width/2,roof+.14,z,light,'stone');
    for(const x of [.12,b.width-.12])box(.1,.28,b.depth-.2,x,roof+.14,b.depth/2,light,'stone');
    const drumR=Math.max(.45,Math.min(b.width,b.depth)*.28);
    box(drumR*2.2,.28,drumR*2.2,b.width/2,roof+.14,b.depth/2,light,'stone');
    cylinder(drumR,.86,b.width/2,roof+.71,b.depth/2,light,'stone');
    cylinder(drumR*1.08,.11,b.width/2,roof+1.18,b.depth/2,brass,'metal');
    const dome=new THREE.Mesh(new THREE.SphereGeometry(drumR*.96,12,8,0,Math.PI*2,0,Math.PI/2),mat(variant%2?copper:brass,'metal'));dome.position.set(b.width/2,roof+1.23,b.depth/2);dome.castShadow=true;root.add(dome);
    cylinder(.045,.55,b.width/2,roof+1.23+drumR*.96+.25,b.depth/2,brass,'metal');
   }else{
    box(b.width+.16,.14,porch,b.width/2,1.74,frontZ,accent,'stone');
    for(const x of [.28,b.width-.28])if(!frontDoorGap(x,.4)){cylinder(.09,1.66,x,.83,frontZ+porch*.34,light,'stone');box(.22,.12,.22,x,.12,frontZ+porch*.34,0xb8ad98,'stone');box(.22,.12,.22,x,1.66,frontZ+porch*.34,accent,'stone');}
   }
   if(b.type==='police_station'){
    // Imposing precinct watchtower, radio mast, and shield crest.
    const tw=Math.min(1.4,b.width*.38),td=Math.min(1.4,b.depth*.38),tx=b.width*(variant%2?.72:.28),tz=b.depth*.32;
    box(tw,.95,td,tx,roof+.48,tz,light,'stone');
    box(tw+.16,.14,td+.16,tx,roof+.98,tz,accent,'metal');
    box(tw*.65,.22,td*.65,tx,roof+1.16,tz,metal,'metal');
    cylinder(.035,1.35,tx,roof+1.88,tz,metal,'metal');
    box(.16,.12,.16,tx,roof+2.56,tz,0x3c79c8,'metal');
    box(.46,.38,.08,b.width/2,1.98,frontZ+porch*.48,accent,'metal');
    box(.28,.22,.1,b.width/2,1.98,frontZ+porch*.49,brass,'metal');
   }else if(b.type==='jail'){
    // Keep the custody facade simple; windows follow the building's real openings.
   }else if(b.type==='crematorium'){
    // Monumental stone chimney tower + memorial clerestory.
    const stackX=b.width*.74,stackZ=b.depth*.3;
    box(.54,2.25,.54,stackX,roof+1.12,stackZ,accent,'stone');
    for(const ry of [.65,1.45,2.2])box(.64,.1,.64,stackX,roof+ry,stackZ,light,'stone');
    box(.68,.14,.68,stackX,roof+2.3,stackZ,metal,'metal');
    box(b.width*.42,.52,b.depth*.38,b.width*.34,roof+.26,b.depth*.48,light,'stone');
    box(b.width*.48,.14,b.depth*.44,b.width*.34,roof+.56,b.depth*.48,copper,'roof');
   }else if(b.type==='iml'){
    // Clinical modernist fins + rooftop skylight atrium & ventilation penthouse.
    for(let i=1;i<Math.max(3,Math.floor(b.width*1.4));i++){const fx=i*b.width/Math.max(3,Math.floor(b.width*1.4));box(.06,roof-.2,.12,fx,roof/2,b.depth+.08,metal,'metal');}
    box(b.width*.52,.58,b.depth*.44,b.width*.5,roof+.29,b.depth*.48,light,'stone');
    box(b.width*.46,.16,b.depth*.38,b.width*.5,roof+.64,b.depth*.48,0x85b3bc,'metal');
   }else if(b.type==='clinic'){
    // Medical cross crest + covered portico + rooftop clinical skylight.
    box(.14,.46,.08,b.width/2,2.04,frontZ+porch*.48,0xc93b3b,'metal');
    box(.46,.14,.08,b.width/2,2.04,frontZ+porch*.48,0xc93b3b,'metal');
    box(b.width*.48,.52,b.depth*.42,b.width*.5,roof+.26,b.depth*.5,light,'stone');
    box(b.width*.54,.12,b.depth*.48,b.width*.5,roof+.56,b.depth*.5,accent,'roof');
   }else if(b.type==='library'){
    // Classical pilasters + rooftop reading-room rotunda & lantern.
    for(let x=.5;x<b.width-.2;x+=1)box(.12,roof,.1,x,roof/2,b.depth+.05,light,'stone');
    cylinder(Math.min(b.width,b.depth)*.24,.62,b.width/2,roof+.31,b.depth/2,light,'stone');
    const libDome=new THREE.Mesh(new THREE.SphereGeometry(Math.min(b.width,b.depth)*.23,10,6,0,Math.PI*2,0,Math.PI/2),mat(copper,'roof'));libDome.position.set(b.width/2,roof+.62,b.depth/2);libDome.castShadow=true;root.add(libDome);
   }else{
    // council_oversight_office: classical pediment + rooftop lantern.
    const ped=new THREE.Mesh(new THREE.ConeGeometry(Math.max(.7,b.width*.45),.48,3),mat(accent,'stone'));ped.rotation.y=Math.PI/2;ped.position.set(b.width/2,2.02,frontZ);root.add(ped);
    box(b.width*.36,.52,b.depth*.36,b.width*.5,roof+.26,b.depth*.5,light,'stone');
    box(b.width*.42,.14,b.depth*.42,b.width*.5,roof+.58,b.depth*.5,copper,'roof');
   }
   const signColors=[0xd88d63,0x5d8c83,0xe1bd70,0x72879a];
   if(b.type!=='courthouse'&&b.type!=='clinic')box(Math.min(1.1,b.width*.52),.16,.06,b.width/2,2.22,b.depth+.17,signColors[variant%signColors.length],'metal');
   for(const space of spaces.filter(s=>s.kind==='balcony'))furnishedBalcony(space);
  }else{
   // Preserve the roof silhouette on small services; their facade already
   // carries the identifying sign and architectural details.
   for(const space of spaces.filter(s=>s.kind==='balcony'))furnishedBalcony(space);
  }
 }
 // Flower boxes belong to real windows and repeat with the floor composition.
 if(b.type!=='jail')for(const {unit,side} of windowDetails){
  const design=buildingFloorDesign(b,unit.z);
  if(unit.z===0||design.index!==2||(unit.x+unit.y+seed)%2!==0)continue;
  const y=unit.z*CITY_FLOOR_HEIGHT+.44,axisX=side==='front'||side==='back',sign=side==='front'||side==='right'?1:-1;
  const x=axisX?unit.x+.5:unit.x+(sign>0?1:0)+sign*.13,z=axisX?unit.y+(sign>0?1:0)+sign*.13:unit.y+.5;
  box(axisX?.46:.2,.13,axisX?.2:.46,x,y,z,clay);
  box(axisX?.38:.16,.16,axisX?.16:.38,x,y+.12,z,green);
 }
 if(b.type!=='jail'&&(motif==='portuguese_colonial'||motif==='dutch_colonial')){
  const dutch=motif==='dutch_colonial',colonialForm=dutch?style.dutchForm:style.colonialForm;
  // Preserve animated shutters, but replace their many scene nodes with a
  // handful of instanced batches per building facade.
  const shutterPanelMaterial=new THREE.MeshLambertMaterial({color:style.accent}),shutterSlatMaterial=new THREE.MeshLambertMaterial({color:style.trim});
  const shutterGeometry={front:{glass:new THREE.BoxGeometry(.135,.66,.012),panel:new THREE.BoxGeometry(.2,.76,.045),slat:new THREE.BoxGeometry(.2,.035,.07)},side:{glass:new THREE.BoxGeometry(.012,.66,.135),panel:new THREE.BoxGeometry(.045,.76,.2),slat:new THREE.BoxGeometry(.07,.035,.2)}};
  const shutterParts={front:[],side:[]},shutterMatrix=new THREE.Matrix4(),shutterPosition=new THREE.Vector3(),shutterQuaternion=new THREE.Quaternion(),shutterScale=new THREE.Vector3(1,1,1),shutterAxis=new THREE.Vector3(0,1,0);
  const makeShutterMaterial=(axis,parameters)=>{
   const material=new THREE.MeshLambertMaterial(parameters),baseProgramKey=material.customProgramCacheKey();
   material.customProgramCacheKey=()=>`${baseProgramKey}:shutter-facade-normal:${axis}:two-sided-shutters-1`;
   material.onBeforeCompile=shader=>{
    const facadeNormal=axis==='front'?'vec3(0.0,0.0,sign(instanceMatrix[2][2]))':'vec3(sign(instanceMatrix[0][0]),0.0,0.0)';
    shader.vertexShader=shader.vertexShader.replace('#include <defaultnormal_vertex>',`#include <defaultnormal_vertex>\n#ifdef USE_INSTANCING\ntransformedNormal = normalMatrix * ${facadeNormal};\n#endif`);
    if(parameters.side===THREE.DoubleSide){
     // These facade normals intentionally stay fixed on both sides. Three's
     // usual back-face normal flip would reintroduce mismatched illumination.
     const normalChunk=THREE.ShaderChunk.normal_fragment_begin.replace(/\bnormal\s*\*=\s*faceDirection\s*;/g,'');
     shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',normalChunk);
    }
   };
   return material;
  };
  const addShutter=(pivotX,pivotY,pivotZ,shutterSide,normal,axis,closed,floor)=>{
   const openAngle=axis==='front'?shutterSide*normal*Math.PI*.44:-shutterSide*normal*Math.PI*.44,parts=shutterParts[axis];
   const record={floor,axis,pivotX,pivotY,pivotZ,shutterSide,normal,closedAngle:0,openAngle,angle:closed?0:openAngle,targetAngle:closed?0:openAngle,partIndex:parts.length};
   parts.push(record);windowShutters.push(record);
  };
  const opaqueShutterGeometry=(axis)=>{
   const template=shutterGeometry[axis],positions=[],normals=[],colors=[],indices=[],append=(source,offset,color)=>{
    const p=source.attributes.position,n=source.attributes.normal,tint=new THREE.Color(color);
    const vertexOffset=positions.length/3;
    for(let i=0;i<p.count;i++){
     positions.push(p.getX(i)+offset[0],p.getY(i)+offset[1],p.getZ(i)+offset[2]);
     normals.push(n.getX(i),n.getY(i),n.getZ(i));colors.push(tint.r,tint.g,tint.b);
    }
    const sourceIndex=source.getIndex();
    if(sourceIndex){for(let i=0;i<sourceIndex.count;i++)indices.push(vertexOffset+sourceIndex.getX(i));}
    else{for(let i=0;i<p.count;i++)indices.push(vertexOffset+i);}
   };
   const front=axis==='front',panelCenter=front?[.1,0,.035]:[.035,0,.1],slatCenter=front?[.1,0,.065]:[.065,0,.1];
   append(template.panel,panelCenter,style.accent);
   for(let slat=0;slat<4;slat++)append(template.slat,[slatCenter[0],-.24+slat*.16,slatCenter[2]],style.trim);
   const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setIndex(indices);geometry.computeBoundingSphere();
   template.panel.dispose();template.slat.dispose();return geometry;
  };
  const buildShutterBatches=()=>{
   for(const axis of ['front','side']){
    const parts=shutterParts[axis];if(!parts.length){shutterGeometry[axis].glass.dispose();shutterGeometry[axis].panel.dispose();shutterGeometry[axis].slat.dispose();continue;}
    const makeBatch=(geometry,material)=>{const mesh=new THREE.InstancedMesh(geometry,material,parts.length);mesh.count=parts.length;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;windowControls.add(mesh);return mesh;};
    // Both sides keep their facade normal. Glass uses one transparent pass,
    // matching the former single draw without duplicated vertices/faces.
    const glassGeometry=shutterGeometry[axis].glass,opaqueGeometry=opaqueShutterGeometry(axis);
    const meshes={glass:makeBatch(glassGeometry,makeShutterMaterial(axis,{color:0x91bac3,transparent:true,opacity:.2,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true})),opaque:makeBatch(opaqueGeometry,makeShutterMaterial(axis,{color:0xffffff,vertexColors:true,side:THREE.DoubleSide}))};
    const write=record=>{
     shutterQuaternion.setFromAxisAngle(shutterAxis,record.angle);
     shutterPosition.set(record.pivotX,record.pivotY,record.pivotZ);
     shutterScale.set(axis==='front'?-record.shutterSide:record.normal,1,axis==='front'?record.normal:-record.shutterSide);
     shutterMatrix.compose(shutterPosition,shutterQuaternion,shutterScale);
     meshes.glass.setMatrixAt(record.partIndex,shutterMatrix);meshes.opaque.setMatrixAt(record.partIndex,shutterMatrix);
    };
    for(const record of parts){record.writeMatrices=()=>write(record);record.dirtyMeshes=meshes;write(record);}
    for(const mesh of Object.values(meshes))mesh.instanceMatrix.needsUpdate=true;
   }
  };
  for(const {unit:u,side,openingBit,closed=false} of windowDetails){
   const expectedBit=({back:1,front:2,left:4,right:8})[side];
   if(!u.hasWindow||openingBit!==expectedBit)continue;
   const floorY=u.z*CITY_FLOOR_HEIGHT,centerY=floorY+.96,windowStyle=buildingFloorDesign(b,u.z).windowStyle;
   if(side==='front'||side==='back'){
    const sign=side==='front'?1:-1,z=u.y+(sign>0?1:0)+sign*.055,x=u.x+.5;
    box(.05,.88,.14,x-.19,centerY,z+sign*.025,style.trim);box(.05,.88,.14,x+.19,centerY,z+sign*.025,style.trim);
    box(.42,.07,.15,x,floorY+1.46,z+sign*.02,style.trim);box(.42,.07,.15,x,floorY+.46,z+sign*.02,style.trim);
    for(const shutterSide of [-1,1])addShutter(x+shutterSide*.18,centerY,z+sign*.04,shutterSide,sign,'front',closed,u.z);
    if(style.facadeScreen==='timber_lattice'){
     const screenZ=z+sign*.14,screenWood=0x654b36;
     for(let rail=0;rail<5;rail++)box(.035,.84,.045,x-.25+rail*.125,centerY,screenZ,screenWood,'wood');
     for(let rail=0;rail<6;rail++)box(.54,.035,.05,x,floorY+.53+rail*.17,screenZ,screenWood,'wood');
    }
    // Four head treatments add variety without covering the open glazing.
    const hoodDepth=windowStyle===1?.32:windowStyle===3?.2:.25,hoodWidth=windowStyle===2?.54:.46;
    if(windowStyle===1){const arch=new THREE.Mesh(new THREE.TorusGeometry(.2,.035,5,12,Math.PI),mat(style.trim));arch.position.set(x,floorY+1.4,z+sign*.09);root.add(arch);}
    else if(windowStyle===2){box(.11,.14,.09,x-.27,floorY+1.53,z+sign*.08,style.accent);box(.11,.14,.09,x+.27,floorY+1.53,z+sign*.08,style.accent);}
    else if(windowStyle===3)box(.58,.045,.1,x,floorY+1.63,z+sign*.07,style.accent);
    if(windowStyle!==3){box(hoodWidth,.055,hoodDepth,x,floorY+1.55,z+sign*hoodDepth*.5,roofColor);for(const bracketSide of [-1,1])box(.04,windowStyle===2?.11:.15,hoodDepth*.55,x+bracketSide*hoodWidth*.38,floorY+1.45,z+sign*hoodDepth*.55,metal);}
    if(colonialForm==='barroco')for(const direction of [-1,1]){const hood=box(.22,.045,.08,x+direction*.13,floorY+1.62,z+sign*.1,style.trim);hood.rotation.z=-direction*.42;}
    if(colonialForm==='pombalino')box(.58,.04,.11,x,floorY+1.63,z+sign*.07,style.accent);
    if(colonialForm==='quinta')cylinder(.075,.035,x,floorY+1.61,z+sign*.09,style.accent);
   }else{
    const sign=side==='right'?1:-1,x=u.x+(sign>0?1:0)+sign*.055,z=u.y+.5;
    box(.14,.88,.05,x+sign*.025,centerY,z-.19,style.trim);box(.14,.88,.05,x+sign*.025,centerY,z+.19,style.trim);
    box(.14,.07,.42,x+sign*.02,floorY+1.46,z,style.trim);box(.14,.07,.42,x+sign*.02,floorY+.46,z,style.trim);
    for(const shutterSide of [-1,1])addShutter(x+sign*.04,centerY,z+shutterSide*.18,shutterSide,sign,'side',closed,u.z);
    const hoodDepth=windowStyle===1?.32:windowStyle===3?.2:.25,hoodWidth=windowStyle===2?.54:.46;
    if(windowStyle===1){const arch=new THREE.Mesh(new THREE.TorusGeometry(.2,.035,5,12,Math.PI),mat(style.trim));arch.position.set(x+sign*.09,floorY+1.4,z);arch.rotation.y=sign*Math.PI/2;root.add(arch);}
    else if(windowStyle===2){box(.09,.14,.11,x+sign*.08,floorY+1.53,z-.27,style.accent);box(.09,.14,.11,x+sign*.08,floorY+1.53,z+.27,style.accent);}
    else if(windowStyle===3)box(.1,.045,.58,x+sign*.07,floorY+1.63,z,style.accent);
    if(windowStyle!==3){box(hoodDepth,.055,hoodWidth,x+sign*hoodDepth*.5,floorY+1.55,z,roofColor);for(const bracketSide of [-1,1])box(hoodDepth*.55,windowStyle===2?.11:.15,.04,x+sign*hoodDepth*.55,floorY+1.45,z+bracketSide*hoodWidth*.38,metal);}
    if(colonialForm==='barroco')for(const direction of [-1,1]){const hood=box(.08,.045,.22,x+sign*.1,floorY+1.62,z+direction*.13,style.trim);hood.rotation.z=-direction*.42;}
    if(colonialForm==='quinta')cylinder(.075,.035,x+sign*.09,floorY+1.61,z,style.accent);
   }
   if(b.type!=='jail'&&u.z===0&&(u.x+u.y)%2===0){
    if(side==='front'||side==='back'){
     const sign=side==='front'?1:-1,z=u.y+(sign>0?1:0)+sign*.16,x=u.x+.5;
     box(.42,.035,.04,x,.51,z,metal);box(.42,.035,.04,x,.75,z,metal);
     for(let rail=0;rail<4;rail++)box(.03,.25,.04,x-.16+rail*.105,.63,z,metal);
    }else{
     const sign=side==='right'?1:-1,x=u.x+(sign>0?1:0)+sign*.16,z=u.y+.5;
     box(.04,.035,.42,x,.51,z,metal);box(.04,.035,.42,x,.75,z,metal);
     for(let rail=0;rail<4;rail++)box(.04,.25,.03,x,.63,z-.16+rail*.105,metal);
    }
   }
  }
  buildShutterBatches();
  if(dutch){
   const courses=dutchFacadeCourses(b.width,b.depth,b.floors,style.facadeMaterial);
   for(const course of courses){
    if(course.kind==='horizontal'){
     const band=style.facadeMaterial==='brick'?.018:.026,color=style.facadeMaterial==='brick'?style.trim:style.accent;
     box(b.width,band,.035,b.width/2,course.y,b.depth+.025,color,style.facadeMaterial==='brick'?'stone':'wood');
     box(b.width,band,.035,b.width/2,course.y,-.025,color,style.facadeMaterial==='brick'?'stone':'wood');
     box(.035,band,b.depth,-.025,course.y,b.depth/2,color,style.facadeMaterial==='brick'?'stone':'wood');
     box(.035,band,b.depth,b.width+.025,course.y,b.depth/2,color,style.facadeMaterial==='brick'?'stone':'wood');
    }else{
     const y=course.y,color=style.trim;
     const groundDoor=entryDoorDetails?.unit?.z===0&&(entryDoorDetails.side==='front'||entryDoorDetails.side==='back')?entryDoorDetails.unit.x+.5:null;
     if(groundDoor===null||course.y-course.height/2>1.55||Math.abs(course.x-groundDoor)>.46)
      for(const z of [.025,b.depth-.025])box(course.width,course.height,course.depth*.025,course.x,y,z,color,'stone');
    }
   }
   // The Amsterdam and New Amsterdam presets share a two-water
   // roof, but their visible gable profiles can differ. Amsterdam's stepped
   // edge is common; New Amsterdam also shows curved examples. Keep this
   // variation on the gable face and leave the roof planes to the roof model.
   const dutchGableForm=resolveDutchGableForm(style,variant);
   const gableZ=front+.13,baseY=roof+.17;
   const gableBays=style.architectureContext==='amsterdam'?amsterdamTownhouseBays(b.width):[{index:0,x:0,width:b.width}];
   if(style.architectureContext==='amsterdam'&&gableBays.length>1){
    for(const bay of gableBays.slice(1))box(.11,roof,b.depth,bay.x,roof/2,b.depth/2,style.trim,'stone');
   }
   if(dutchGableForm==='stepped'){
    for(const bay of gableBays){
     const rise=(style.roofPitch??.58)*bay.width/2,steps=Math.max(3,Math.ceil(rise/.14)),stepHeight=rise/steps;
     for(let tier=0;tier<steps;tier++){
      const progress=(tier+.5)/steps,courseWidth=Math.max(.12,bay.width*(1-progress)),y=baseY+stepHeight*(tier+.5);
      box(courseWidth,stepHeight*.72,.13,bay.x+bay.width/2,y,gableZ,tier%2?style.trim:style.accent);
      if(tier<steps-1){const ledgeWidth=Math.max(.16,bay.width*(1-tier/steps));box(ledgeWidth,.045,.15,bay.x+bay.width/2,y-stepHeight*.42,gableZ,style.trim);}
     }
     box(.17,.13,.14,bay.x+bay.width/2,baseY+rise+.04,gableZ,style.trim);
    }
   }else if(dutchGableForm==='neck'){
    box(b.width*.58,.12,.13,b.width/2,baseY,gableZ,style.trim);
    box(b.width*.38,.14,.13,b.width/2,baseY+.13,gableZ,style.accent);
    box(b.width*.2,.22,.14,b.width/2,baseY+.31,gableZ,style.trim);
    box(.28,.1,.15,b.width/2,baseY+.53,gableZ,style.accent);
   }else if(dutchGableForm==='curved'){
    for(const bay of gableBays){
     const rise=(style.roofPitch??.58)*bay.width/2,steps=Math.max(4,Math.ceil(rise/.14));
     for(let tier=0;tier<steps;tier++){
      const progress=(tier+.5)/steps,width=bay.width*(.96-progress*.9),y=baseY+rise*progress;
      box(width,.09,.13,bay.x+bay.width/2,y,gableZ,tier%2?style.trim:style.accent);
     }
     cylinder(.055,.12,bay.x+bay.width/2,baseY+rise+.03,gableZ,style.trim);
    }
   }else if(dutchGableForm==='straight'){
    box(b.width*.86,.12,.14,b.width/2,baseY,gableZ,style.trim);
    for(const x of [.2,b.width-.2])box(.11,.2,.15,x,baseY+.12,gableZ,style.accent);
   }else if(dutchGableForm==='gallery'||dutchGableForm==='shed_gallery'){
    // A gallery is an open covered route around the outside of the shell, not
    // a shallow two-post entry canopy. Its deck and cover wrap the front and
    // both side elevations while leaving the building plan and rooms intact.
    if(residential){
     const galleryDepth=Math.min(.62,Math.max(.44,b.depth*.15)),shed=dutchGableForm==='shed_gallery';
     const galleryCourses=architectureGalleryPlan(b.width,b.depth,b.floors,galleryDepth);
     const addPost=(x,z,y)=>{
      box(.09,1.56,.09,x,y+.82,z,wood,'wood');
     };
     for(const course of galleryCourses){
      const {floor,deckY,coverY,faces,posts}=course,y=floor*CITY_FLOOR_HEIGHT;
      const decks=[];
      for(const face of faces){
       const deck=addBox(face.width,.1,face.depth,face.x,deckY,face.z,wood,'wood');
       const cover=addBox(face.width,.09,face.depth,face.x,coverY,face.z,style.roof,'roof');
       decks.push(deck);
       if(shed&&cover)cover.rotation[face.rotationAxis]=face.rotation;
      }
      for(const post of posts)addPost(post.x,post.z,y);
      // The raised gallery shares its roof/floor line with the next storey;
      // it remains exterior detail rather than another simulated room.
      for(const deck of decks)if(deck){deck.castShadow=true;deck.receiveShadow=true;}
     }
    }
   }else if(dutchGableForm==='dormer'){
    const count=Math.max(1,Math.floor(b.width/2));
    for(let n=0;n<count;n++){
     const x=(n+.5)*b.width/count,w=Math.min(.62,b.width/count*.62);
     box(w,.34,.12,x,baseY+.23,gableZ,style.wall);
     box(w*.72,.055,.15,x,baseY+.43,gableZ+.02,style.trim);
     box(.045,.27,.16,x-w*.36,baseY+.29,gableZ+.02,style.trim);box(.045,.27,.16,x+w*.36,baseY+.29,gableZ+.02,style.trim);
     box(.06,.3,.16,x,baseY+.29,gableZ+.025,style.accent);
    }
   }
  }else if(colonialForm==='azulejo'){
   box(b.width,.22,.045,b.width/2,.2,front+.025,style.accent);
   for(let i=0;i<Math.floor(b.width/.22);i++)box(.1,.12,.055,.12+i*.22,.2,front+.06,i%2?style.trim:style.accent);
  }else if(colonialForm==='acores'){
   for(const x of [.12,b.width-.12])for(let row=0;row<Math.ceil(roof/.42);row++)box(.19,.2,.16,x,.24+row*.42,front+.08,row%2?style.trim:style.accent);
  }else if(colonialForm==='mercantil'){
   // A mercantile sobrado has a legible shop floor: a continuous fascia,
   // deep display bays and masonry piers that separate the public frontage
   // from the upper dwelling. It is more than a pair of decorative pilasters.
   const bays=Math.max(2,Math.min(5,Math.floor(b.width/1.2))),bayWidth=(b.width-.24)/bays;
   box(b.width+.08,.14,.18,b.width/2,1.62,front+.13,style.accent,'stone');
   box(b.width+.04,.08,.42,b.width/2,1.36,front+.25,style.roof,'roof');
   for(let index=0;index<=bays;index++){
    const x=.12+index*bayWidth;
    if(!frontDoorGap(x,.12))box(.11,1.3,.16,x,.69,front+.16,style.trim,'stone');
   }
   for(let index=0;index<bays;index++){
    const x=.12+(index+.5)*bayWidth;
    if(!frontDoorGap(x,bayWidth*.32)){
     box(Math.max(.26,bayWidth-.18),.055,.055,x,.34,front+.25,style.accent,'metal');
     box(Math.max(.26,bayWidth-.18),.055,.055,x,1.28,front+.25,style.accent,'metal');
    }
   }
   // Upper-floor string course and a compact loading/visitor balcony at the
   // stair bay make the vertical separation visible at isometric scale.
   box(b.width+.12,.07,.14,b.width/2,CITY_FLOOR_HEIGHT+.08,front+.1,style.trim,'stone');
   const stairBay=Math.min(b.width-.3,Math.max(.7,b.width*.22));
   box(stairBay,.08,.48,b.width-.2-stairBay/2,CITY_FLOOR_HEIGHT+.14,front+.27,style.trim,'stone');
   box(stairBay,.055,.06,b.width-.2-stairBay/2,CITY_FLOOR_HEIGHT+.78,front+.53,style.accent,'metal');
   for(let rail=0;rail<=Math.max(2,Math.floor(stairBay/.35));rail++)box(.035,.55,.04,b.width-.2-stairBay+rail*stairBay/Math.max(2,Math.floor(stairBay/.35)),CITY_FLOOR_HEIGHT+.45,front+.53,style.accent,'metal');
  }else if(colonialForm==='terrea'){
   box(b.width+.06,.08,.18,b.width/2,1.72,front+.08,style.accent);
  }
  // Colonial cornices are continuous around the whole footprint, at every
  // storey and along the roofline. Each profile is built as four overlapping
  // runs so the corners stay joined instead of disappearing on side walls.
  const corniceTiers=dutch?
   [{rise:0,height:.055,projection:.09,color:style.trim},{rise:.055,height:.04,projection:.13,color:style.accent}]:
   colonialForm==='barroco'?
   [{rise:0,height:.065,projection:.1,color:style.trim},{rise:.065,height:.045,projection:.15,color:style.accent},{rise:.11,height:.055,projection:.12,color:style.trim}]:
   colonialForm==='rural'?
   [{rise:0,height:.07,projection:.12,color:style.trim},{rise:.07,height:.035,projection:.1,color:style.accent}]:
   colonialForm==='pombalino'?
   [{rise:0,height:.05,projection:.08,color:style.trim},{rise:.05,height:.04,projection:.12,color:style.trim}]:
   colonialForm==='quinta'?
   [{rise:0,height:.055,projection:.11,color:style.accent},{rise:.055,height:.055,projection:.16,color:style.trim}]:
   [{rise:0,height:.055,projection:.1,color:style.trim},{rise:.055,height:.04,projection:.14,color:style.trim}];
  const addCornice=y=>{
   for(const tier of corniceTiers){
    const depth=.14+tier.projection,centerOffset=(tier.projection-.14)/2,cy=y+tier.rise+tier.height/2;
    box(b.width+tier.projection*2,tier.height,depth,b.width/2,cy,b.depth+centerOffset,tier.color);
    box(b.width+tier.projection*2,tier.height,depth,b.width/2,cy,-centerOffset,tier.color);
    box(depth,tier.height,b.depth+tier.projection*2, -centerOffset,cy,b.depth/2,tier.color);
    box(depth,tier.height,b.depth+tier.projection*2, b.width+centerOffset,cy,b.depth/2,tier.color);
   }
  };
  for(let floor=1;floor<b.floors;floor++)addCornice(floor*CITY_FLOOR_HEIGHT+.02);
  addCornice(roof-.2);
  if(entryDoorDetails?.side==='front'){
   const doorAlong=entryDoorDetails.unit.x+.5,leftEdge=doorAlong-.25,rightEdge=doorAlong+.25,leftStart=-.06,rightEnd=b.width+.06;
   if(leftEdge>leftStart)box(leftEdge-leftStart,.18,.2,(leftStart+leftEdge)/2,.09,front+.04,style.accent);
   if(rightEnd>rightEdge)box(rightEnd-rightEdge,.18,.2,(rightEdge+rightEnd)/2,.09,front+.04,style.accent);
  }else box(b.width+.12,.18,.2,b.width/2,.09,front+.04,style.accent);
  for(const x of [.09,b.width-.09])box(.15,roof,.14,x,roof/2,front+.045,style.trim);
  // Amsterdam's central hoist is an occasional, context-specific facade
  // fitting for narrow houses; it is not a universal Dutch ornament.
  if(dutch&&style.architectureContext==='amsterdam'&&b.width<=4.5){
   const hookY=roof+.43,hookZ=front+.18;
   box(.34,.035,.045,b.width/2,hookY+.12,hookZ,style.accent,'metal');
   box(.035,.2,.045,b.width/2,hookY+.02,hookZ,style.accent,'metal');
   const pulley=new THREE.Mesh(new THREE.TorusGeometry(.075,.018,5,12),mat(style.accent,'metal'));
   pulley.position.set(b.width/2,hookY-.11,hookZ+.025);pulley.castShadow=true;root.add(pulley);
  }
  if(colonialForm==='barroco'){
   const pediment=new THREE.Mesh(new THREE.ConeGeometry(Math.max(.38,b.width*.25),.44,3),mat(style.accent));pediment.position.set(b.width/2,roof+.35,front+.08);root.add(pediment);
   box(Math.min(1.5,b.width*.7),.08,.12,b.width/2,roof+.13,front+.08,style.trim);
  }
  // Door plaques and entrance canopies require a real ground-floor doorway.
  const entryUnit=entryDoorDetails?.unit,entrySide=entryDoorDetails?.side,validEntry=!!entryUnit&&!!entrySide;
  if(validEntry){
   const entryAlongLength=entrySide==='front'||entrySide==='back'?b.width:b.depth,doorAlong=entrySide==='front'||entrySide==='back'?entryUnit.x+.5:entryUnit.y+.5,plaqueAlong=Math.max(.2,Math.min(entryAlongLength-.2,doorAlong+(doorAlong<entryAlongLength/2?.42:-.42))),entryNormal=entrySide==='front'?1:entrySide==='back'?-1:entrySide==='left'?-1:1;
   if(!dutch){
    if(entrySide==='front'||entrySide==='back')box(.28,.36,.07,plaqueAlong,.28,(entrySide==='front'?b.depth:0)+entryNormal*.11,style.trim);
    else box(.07,.36,.28,(entrySide==='right'?b.width:0)+entryNormal*.11,.28,plaqueAlong,style.trim);
    for(let row=0;row<3;row++)for(let col=0;col<2;col++){
     const u=plaqueAlong-.075+col*.15,y=.18+row*.1;
     if(entrySide==='front'||entrySide==='back'){const z=(entrySide==='front'?b.depth:0)+entryNormal*.155;box(.04,.035,.085,u,y,z,style.accent);box(.085,.018,.085,u,y+.03,z+entryNormal*.002,style.accent);}
     else{const x=(entrySide==='right'?b.width:0)+entryNormal*.155;box(.085,.035,.04,x,y,u,style.accent);box(.085,.018,.085,x+entryNormal*.002,y+.03,u,style.accent);}
    }
   }
   const wall=entrySide==='front'?b.depth:entrySide==='back'?0:entrySide==='right'?b.width:0,available=Math.max(.4,Math.min(1.45,Math.min(doorAlong,entryAlongLength-doorAlong)*2-.1)),canopyDepth=colonialForm==='rural'?.76:.56,canopyY=1.77;
   if(entrySide==='front'||entrySide==='back'){
    box(available,.09,canopyDepth,doorAlong,canopyY,wall+entryNormal*canopyDepth/2,roofColor);
    for(const side of [-1,1]){const end=doorAlong+side*(available/2-.035);box(.07,.12,canopyDepth+.025,end,canopyY,wall+entryNormal*canopyDepth/2,style.trim);box(.06,.25,.2,doorAlong+side*available*.36,canopyY-.12,wall+entryNormal*canopyDepth*.66,metal);}
    if(colonialForm==='rural')for(const side of [-1,1]){const post=doorAlong+side*(available/2-.06);box(.1,1.68,.1,post,.84,wall+entryNormal*canopyDepth*.82,style.trim);box(.2,.1,.2,post,1.67,wall+entryNormal*canopyDepth*.82,style.accent);}
    if(colonialForm==='quinta')box(available*.72,.08,.1,doorAlong,canopyY+.08,wall+entryNormal*.04,style.trim);
   }else{
    box(canopyDepth,.09,available,wall+entryNormal*canopyDepth/2,canopyY,doorAlong,roofColor);
    for(const side of [-1,1]){const end=doorAlong+side*(available/2-.035);box(canopyDepth+.025,.12,.07,wall+entryNormal*canopyDepth/2,canopyY,end,style.trim);box(.2,.25,.06,wall+entryNormal*canopyDepth*.66,canopyY-.12,doorAlong+side*available*.36,metal);}
    if(colonialForm==='rural')for(const side of [-1,1]){const post=doorAlong+side*(available/2-.06);box(.1,1.68,.1,wall+entryNormal*canopyDepth*.82,.84,post,style.trim);box(.2,.1,.2,wall+entryNormal*canopyDepth*.82,1.67,post,style.accent);}
    if(colonialForm==='quinta')box(.1,.08,available*.72,wall+entryNormal*.04,canopyY+.08,doorAlong,style.trim);
   }
  }
 }
  parent.userData.portugueseWindowShutters=windowShutters;
 mergeStaticMeshes(THREE,root,{mergeShadowFlags:true});
}
