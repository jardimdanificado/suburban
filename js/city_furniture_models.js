import {createOutdoorPropPainter} from './outdoor_prop_materials.js';
import {cc0MaterialDetailTextures,cc0PropMaterial,surfaceBoxGeometry,surfaceCylinderGeometry,surfaceRepeatSize} from './cc0_surface_textures.js';

const detailKinds=new Set(['plastic','leather','cardboard','cotton','farm','plaster','paintedMetal']);

export function furnitureModel(THREE,item){
 const g=new THREE.Group(),wood=0x86603f,metal=0x727d80,cream=0xe2dfcf;
 let painter;
 const box=(w,h,d,x,y,z,color=wood,kind=color===wood?'wood':color===metal?'metal':null)=>{
  const scan=detailKinds.has(kind),surface=kind==='paintedMetal'?'metal':kind;
  const material=scan?cc0PropMaterial(THREE,surface,kind==='farm'?0xffffff:color):new THREE.MeshLambertMaterial({color});
  const geometry=scan?surfaceBoxGeometry(THREE,w,h,d,surfaceRepeatSize(surface)):new THREE.BoxGeometry(w,h,d);
  const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);
  if(kind&&!scan)(painter??=createOutdoorPropPainter(THREE,item.variant||0)).apply(m,kind);
  return m;
 };
 const cylinder=(r,h,x,y,z,color=metal,kind=color===metal?'metal':null)=>{const m=new THREE.Mesh(surfaceCylinderGeometry(THREE,r,r,h,8,kind&&surfaceRepeatSize(kind)),kind?cc0PropMaterial(THREE,kind,color):new THREE.MeshLambertMaterial({color}));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m;};
 const type=item.type;
 if(type==='beach_chair'){
  addBeachChair(THREE,g,item.variant||0);
  if(item.umbrellaStyle!=null)addBeachUmbrella(THREE,g,item.umbrellaStyle,-.02,-.46);
 }
 else if(type==='beach_ground'){
  if(item.umbrellaStyle!=null)addBeachUmbrella(THREE,g,item.umbrellaStyle,0,-.12);
 }
 else if(type==='planter'){
  box(.44,.2,.76,0,.12,0);
  box(.39,.025,.7,0,.23,0,0x59412b,'farm');
 }
 else if(type==='chair'||type==='meeting_chair'||type==='council_chair'||type==='bench'){
  const bench=type==='bench',w=bench?.78:.28,seatY=bench?.24:.30,legH=seatY-.025;
  if(bench&&Number.isInteger(item.colonialStyle)){
   const style=item.colonialStyle,seatColor=style===0?0x586c61:style===1?0x815538:style===2?0x714c37:0xc5b99f,frameColor=style===0?0x30383a:style===1?0xddd0b4:style===2?0x37423d:0x96866d;
   const slat=(w,h,d,x,y,z)=>{
    const mesh=box(w,h,d,x,y,z,seatColor,null),scan=cc0MaterialDetailTextures(THREE,'wood');
    if(!scan){(painter??=createOutdoorPropPainter(THREE,item.variant||0)).apply(mesh,'wood');return;}
    const {position,normal,uv}=mesh.geometry.attributes,offset=y*3.73+z*1.83+style*.37;
    for(let i=0;i<uv.count;i++){
     const end=Math.abs(normal.getX(i))>.5;
     uv.setXY(i,offset+(Math.abs(normal.getY(i))>.5?position.getZ(i):position.getY(i))*5.5,
      (end?position.getZ(i):position.getX(i))*.83+offset*.21);
    }
    mesh.material.dispose();mesh.material=new THREE.MeshStandardMaterial({color:seatColor,map:scan.map,normalMap:scan.normalMap,
     roughness:.83,normalScale:new THREE.Vector2(.32,.32)});
   };
   const masonry=style===1||style===3?cc0MaterialDetailTextures(THREE,'plaster'):null;
   const frame=(w,h,d,x,y,z)=>{
    const mesh=box(w,h,d,x,y,z,frameColor,masonry?null:'metal');
    if(masonry){mesh.material.map=masonry.map;mesh.material.normalMap=masonry.normalMap;mesh.material.normalScale.setScalar(.35);}
   };
   for(let i=0;i<4;i++)slat(w,.045,.052,0,seatY,(i-1.5)*.066);
   for(const x of [-.31,.31]){
    if(style===1||style===3){frame(.12,.24,.3,x,.12,0);slat(.15,.05,.33,x,.265,0);}
    else{for(const z of [-.11,.11])frame(.055,.24,.055,x,.12,z);frame(.055,.06,.28,x,.22,0);}
    frame(.055,.62,.055,x,.48,-.145);
   }
   for(let i=0;i<3;i++)slat(w,.07,.045,0,.39+i*.12,-.145);
   if(style===0||style===2)for(const x of [-.36,.36])frame(.05,.055,.28,x,.43,-.005);
   if(style===1)for(const x of [-.31,.31])slat(.11,.09,.09,x,.77,-.145);
  }else{
   box(w,.055,.27,0,seatY,0);
   box(w,bench?.28:.30,.045,0,seatY+(bench?.15:.17),-.115);
   for(const x of [-w*.4,w*.4])for(const z of [-.1,.1])box(.04,legH,.04,x,legH/2,z,metal);
  }
  if(item.facing)g.rotation.y=Math.atan2(item.facing.x-item.x,item.facing.y-item.y);
 }
 else if(type==='table'||type==='desk'||type==='counter'||type==='workbench'){const h=type==='counter'?.7:.68;box(.65,.08,.4,0,h,0);for(const x of [-.25,.25])for(const z of [-.13,.13])box(.05,h,.05,x,h/2,z);if(type==='desk')box(.22,.05,.16,.12,h+.08,0,0xd6d1bd,'cardboard');}
 else if(type==='bed'){box(.7,.16,.45,0,.2,0);box(.67,.15,.42,0,.35,0,0xdad4bd,'cloth');box(.2,.07,.35,-.22,.46,0,cream,'cloth');box(.04,item.bunk?1:.54,.46,-.36,item.bunk?.5:.27,0);if(item.bunk){box(.7,.12,.45,0,.68,0);box(.67,.12,.42,0,.79,0,0xdad4bd,'cloth');box(.2,.055,.35,-.22,.9,0,cream,'cloth');for(const x of [-.31,.31])box(.035,.9,.035,x,.49,0);}}
 else if(type==='cot'||type==='exam_bed'||type==='gurney'){box(.68,.1,.38,0,.42,0,metal);box(.66,.08,.36,0,.51,0,cream,'cloth');for(const x of [-.27,.27])for(const z of [-.13,.13]){box(.035,.4,.035,x,.2,z,metal);if(type==='gurney')cylinder(.045,.035,x,.05,z,metal);}if(type==='exam_bed')box(.08,.08,.28,-.26,.58,0,cream,'cloth');}
 else if(type==='crib'){box(.6,.08,.4,0,.24,0,wood);for(const x of [-.3,.3])for(const z of [-.2,.2])box(.035,.46,.035,x,.48,z);for(let x=-.24;x<=.25;x+=.12)box(.025,.38,.025,x,.48,.2,wood);}
 else if(type==='shower'){box(.36,.04,.36,0,.04,0,0x99b9c1,'plastic');for(const x of [-.18,.18])for(const z of [-.18,.18])box(.025,.8,.025,x,.4,z,metal);box(.36,.035,.36,0,.8,0,0xa8c6cc,'plastic');cylinder(.045,.05,.1,.65,.1,metal);}
 else if(type==='sofa'){box(.62,.16,.32,0,.25,0,0x657a6d,'cloth');box(.62,.28,.07,0,.43,-.13,0x53695d,'cloth');for(const x of [-.3,.3])box(.07,.25,.32,x,.34,0,0x596f63,'cloth');for(const x of [-.23,.23])box(.035,.2,.035,x,.1,-.1,metal);}
 else if(type==='ballot_booth'){for(const x of [-.2,.2])box(.035,.75,.035,x,.37,0,wood);box(.45,.05,.4,0,.74,0,wood);box(.3,.04,.24,0,.66,.02,0x887d67,'wood');}
 else if(type==='evidence_board'){box(.55,.55,.035,0,.95,-.04,0xd5c7a3,'cardboard');for(const [x,y]of [[-.17,.08],[.14,.04],[0,-.12]]){const pin=cylinder(.018,.025,x,.95+y,0,0xa04c44,'plastic');pin.rotation.x=Math.PI/2;}}
 else if(['filing_cabinet','cabinet','pantry'].includes(type)){box(.28,.72,.3,0,.36,0,type==='pantry'?wood:metal);for(const y of [.2,.4,.6])box(.23,.025,.26,0,y,0,cream,type==='pantry'?'wood':'paintedMetal');}
 else if(['shelf','bookshelf'].includes(type)){for(const x of [-.24,.24])box(.035,.9,.035,x,.45,0,metal);for(const y of [.18,.44,.7])box(.55,.035,.28,0,y,0,wood);if(type==='bookshelf')for(let i=0;i<5;i++)box(.07,.22,.08,-.18+i*.09,.55,.02,[0x98764f,0x496884,0x9b5852][i%3],'leather');}
 else if(type==='play_mat'){box(.46,.035,.42,0,.025,0,0x7c9a69,'cotton');for(const [x,z,color]of [[-.12,0,0xe0c156],[.12,0,0x8b6c96],[0,.12,0x608b98]])cylinder(.045,.03,x,.05,z,color,'plastic');}
 else if(['broom','cleaning_kit','gardening_kit','equipment_locker'].includes(type)){box(type==='broom'?.05:.28,type==='broom'?.8:.6,.08,0,.35,0,type==='gardening_kit'?0x776242:metal,type==='gardening_kit'?'wood':'metal');if(type==='broom')box(.22,.08,.08,0,.05,0,wood);}
 else if(type==='podium'){box(.36,.62,.3,0,.31,0,wood);box(.45,.06,.36,0,.66,0,wood);}
 else if(['service_desk','dispatch_desk','evidence_counter','blueprint_table','loading_dock','paint_station','reservoir','tray_table'].includes(type)){const dims=type==='loading_dock'?[.65,.18,.48]:[.52,.66,.36];box(dims[0],.07,dims[1],0,dims[2]===.18?.55:.66,0,type==='reservoir'?0x6696a0:wood,type==='reservoir'?'plastic':'wood');if(type==='reservoir')cylinder(.22,.48,0,.25,0,0x6696a0,'plastic');else for(const x of [-dims[0]*.38,dims[0]*.38])box(.045,.62,.25,x,.31,0,metal);}
 else if(type==='fridge'){box(.23,.69,.23,0,.35,0,cream,'paintedMetal');box(.015,.18,.02,.075,.37,.125,metal);box(.23,.02,.01,0,.48,.125,metal);}
 else if(type==='chest'){box(.26,.28,.23,0,.14,0);box(.29,.05,.25,0,.3,0,0x9b764a,'wood');box(.035,.07,.025,0,.21,.13,metal);}
 else if(type==='water_cooler'){box(.18,.46,.18,0,.23,0,cream,'plastic');cylinder(.07,.2,0,.59,0,0x598faa,'plastic');box(.1,.02,.08,0,.36,.13,metal);}
 else if(type==='toilet'||type==='sink'){
  // Keep the fine grain of the white scan under a smooth glaze.
  const glaze=cc0PropMaterial(THREE,'plaster',cream,{normalStrength:.035});
  glaze.roughness=.23;
  const size=surfaceRepeatSize('plaster');
  const ceramic=(geometry,y,z)=>{const m=new THREE.Mesh(geometry,glaze);m.position.set(0,y,z);m.castShadow=m.receiveShadow=true;g.add(m);};
  if(type==='toilet'){
   ceramic(surfaceBoxGeometry(THREE,.24,.27,.3,size),.14,0);
   ceramic(surfaceBoxGeometry(THREE,.24,.24,.1,size),.4,-.12);
   ceramic(surfaceCylinderGeometry(THREE,.1,.1,.05,8,size),.3,.03);
  }else{
   ceramic(surfaceBoxGeometry(THREE,.29,.13,.23,size),.58,0);
   box(.035,.16,.035,0,.7,-.08,metal);
  }
 }
 else if(['furnace','kiln','stove'].includes(type)){box(.62,.64,.4,0,.32,0,0x676463,type==='kiln'?'plaster':'paintedMetal');box(.28,.24,.025,0,.3,.215,0x632d1b,'paintedMetal');cylinder(.06,.55,.2,.88,-.1);if(type==='stove')for(const x of [-.16,.16])cylinder(.09,.025,x,.66,0,0x242b2e,'metal');}
 else if(['vat','composter','tap'].includes(type)){const compost=type==='composter',kind=compost?'wood':'metal';cylinder(.26,.48,0,.26,0,compost?0x675333:0x8b9d8d,kind);cylinder(.22,.04,0,.51,0,compost?0x493820:0xb3bba7,kind);box(.04,.46,.04,.3,.25,0,metal);box(.12,.04,.04,.25,.49,0,metal);}
 else if(type==='rack'||type==='coop'){for(const x of [-.3,.3])box(.04,.95,.04,x,.48,0);for(const h of [.2,.52,.84])box(.64,.04,.28,0,h,0);if(type==='rack')for(const x of [-.18,0,.18])box(.12,.25,.07,x,.66,0,0x6f849e,'cotton');else for(const x of [-.17,.17])box(.2,.12,.22,x,.28,0,0xb39858,'burlap');}
 else if(type==='washer'){box(.44,.58,.4,0,.29,0,cream,'paintedMetal');const drum=cylinder(.15,.025,0,.29,.215,0x426374,'glass');drum.rotation.x=Math.PI/2;box(.2,.04,.03,0,.53,.215,metal);}
 else if(type==='sewing'){box(.59,.06,.32,0,.67,0);box(.045,.65,.045,-.23,.33,0);box(.045,.65,.045,.23,.33,0);box(.26,.04,.16,0,.72,0,metal);box(.06,.18,.08,-.1,.82,0,0x3f4b4c,'paintedMetal');box(.27,.07,.08,.01,.93,0,0x3f4b4c,'paintedMetal');}
 else if(type==='loom'){for(const x of [-.28,.28])box(.055,1,.055,x,.5,0);box(.6,.05,.05,0,1,0);for(let x=-.23;x<.25;x+=.06)box(.012,.67,.015,x,.58,0,0xcab995,'cotton');box(.5,.04,.12,0,.32,.07);}
 else if(type==='saw'||type==='wheel'||type==='mill'){box(.58,.09,.4,0,.63,0);for(const x of [-.24,.24])box(.06,.59,.25,x,.3,0,metal);const wheel=cylinder(.18,.035,0,.78,0,type==='saw'?0xa9b2b0:0x8c795f,type==='saw'?'metal':'wood');if(type!=='wheel')wheel.rotation.x=Math.PI/2;box(.44,.055,.12,.1,.71,.12,0xb19a69,'wood');}
 else if(type==='press'||type==='drill'){box(.55,.1,.42,0,.08,0,metal);for(const x of [-.22,.22])box(.07,.85,.07,x,.5,0,0x72735f,'paintedMetal');box(.53,.12,.22,0,.98,0,metal);cylinder(.045,.44,0,.69,0);box(.27,.07,.22,0,.44,0,metal);}
 else if(type==='rollers'||type==='lathe'){box(.62,.4,.32,0,.2,0,metal);for(const x of [-.2,.2]){const r=cylinder(.13,.3,x,.55,0,0x9ca9a6,'metal');r.rotation.z=Math.PI/2;}box(.06,.16,.06,0,.72,0,0x394e43,'paintedMetal');}
 else if(type==='welding'||type==='assembly'){box(.65,.1,.4,0,.63,0,metal);for(const x of [-.26,.26])box(.05,.6,.26,x,.3,0);box(.36,.05,.05,0,.82,0,0x4b7782,'paintedMetal');box(.04,.27,.04,-.18,.76,0,metal);}
 else if(type==='sieve'){box(.63,.12,.4,0,.53,0,metal);for(let x=-.25;x<=.25;x+=.1)box(.02,.03,.38,x,.61,0,0x303b39,'paintedMetal');box(.06,.5,.06,-.25,.25,0);box(.06,.5,.06,.25,.25,0);}
 else if(type==='lab'||type==='pump'){box(.6,.08,.32,0,.67,0,cream,'paintedMetal');for(const x of [-.24,.24])box(.05,.65,.05,x,.33,0,metal);for(const x of [-.15,.1])cylinder(.045,.18,x,.8,0,0x5a8e83,type==='lab'?'glass':'metal');}
 else {box(.6,.08,.36,0,.65,0);box(.05,.63,.26,-.23,.32,0);box(.05,.63,.26,.23,.32,0);}
 if(item.visualScale)g.scale.setScalar(item.visualScale);
 return g;
}

// Color, stitching, patches and wear are in the atlas. The silhouette stays
// deliberately coarse; stripes do not need their own boxes or subdivisions.
function addBeachChair(THREE,group,variant){
 const painter=createOutdoorPropPainter(THREE,variant),frame=[0xaab8b9,0xbfc7bf,0xabae9c,0xb5bdbe][Math.abs(variant)%4];
 const box=(w,h,d,x,y,z,color,kind)=>{
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color}));mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);painter.apply(mesh,kind);return mesh;
 };
 const rail=(a,b,w=.022)=>{
  const length=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),m=box(w,length,w,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,frame,'metal');
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize());
 };
 const cloth=(rows)=>{
  const positions=[],uvs=[],indices=[];
  for(let row=0;row<rows.length;row++){const [y,z]=rows[row];positions.push(-.204,y,z,.204,y,z);uvs.push(0,row/(rows.length-1),1,row/(rows.length-1));if(row){const a=(row-1)*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide}));mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);painter.apply(mesh,'chair');
 };
 cloth([[.329,-.13],[.755,-.285]]);cloth([[.329,-.13],[.305,.04],[.329,.21]]);
 // Square-section folding rails use fewer triangles than the original boxes
 // plus raised fabric stripes; small fittings are painted into the material.
 for(const x of [-.22,.22]){
  rail([x,.02,-.235],[x,.356,.19]);rail([x,.02,.26],[x,.358,-.155]);
  rail([x,.329,-.13],[x,.77,-.29]);rail([x,.34,.15],[x,.45,.13],.016);
  box(.043,.022,.32,x,.455,.02,0xc9c7b8,'metal');
 }
 for(const [y,z]of [[.02,-.235],[.02,.26],[.329,.21],[.77,-.29]])rail([-.22,y,z],[.22,y,z]);
}

function addBeachUmbrella(THREE,group,style,x,z){
 const painter=createOutdoorPropPainter(THREE,style),make=(geometry,color,px,py,pz,kind)=>{
  const mesh=new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({color}));mesh.position.set(px,py,pz);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);painter.apply(mesh,kind);return mesh;
 };
 make(new THREE.CylinderGeometry(.025,.032,1.75,7),0xb3a588,x,.88,z,'wood');
 make(new THREE.CylinderGeometry(.11,.1,.045,8),0x776a58,x,.035,z,'metal');
 const canopyY=1.78,segments=8,positions=[],uvs=[];
 // Eight original canopy faces, a UV per panel. No smoothed replacement mesh.
 for(let i=0;i<segments;i++){
  const a=i*Math.PI*2/segments,b=(i+1)*Math.PI*2/segments;
  positions.push(0,.1,0,Math.cos(a)*.68,-.1,Math.sin(a)*.68,Math.cos(b)*.68,-.1,Math.sin(b)*.68);
  const left=i%2?.52:0,right=i%2?1:.48;
  uvs.push((left+right)/2,1,left,0,right,0);
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.computeVertexNormals();
 // Alternating panels use the two halves of the same patterned fabric tile.
 const canopy=make(geometry,0xffffff,x,canopyY,z,'umbrella');canopy.material.side=THREE.DoubleSide;
 make(new THREE.SphereGeometry(.055,6,4),0xd9c89e,x,canopyY+.105,z,'metal');
 for(let i=0;i<4;i++){const spoke=make(new THREE.BoxGeometry(.55,.018,.022),0x706654,x,canopyY-.075,z,'metal');spoke.rotation.y=i*Math.PI/2;}
}
