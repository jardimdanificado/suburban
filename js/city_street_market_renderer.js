import {addGroundDisplayPost} from './city_display_supports.js';
import {drawPixelText} from './pixel_text.js?v=pixel-text-1';
import {surfaceElevation} from './city_terrain.js?v=entrance-retaining-clearance-1';
import {mergeStaticMeshes} from './city_static_mesh.js?v=static-batch-3';
import {addRetailSign} from './city_retail_signs.js?v=painted-retail-signs-2';
import {createOutdoorPropPainter} from './outdoor_prop_materials.js';
import {cc0PropMaterial,surfaceBoxGeometry,surfaceRepeatSize} from './cc0_surface_textures.js';

const AWNING_COLORS=[0xc44f3d,0x2e7a78,0xd99e32,0x497d4b,0x3c6990,0xa94d78,0xc46735,0x675b49];
const RETAIL_TYPES=new Set(['market','greengrocer','bakery','restaurant','cycle_shop','clothing_store','sports_shop','thrift_store','pharmacy','artisan','publisher','juice_bar','petiscaria','tailor','pottery','soapworks','shoemaker','jeweler','farm']);
const TYPE_COLORS={market:0xc35d43,greengrocer:0x4b8744,bakery:0xc8893d,restaurant:0x9c553f,clothing_store:0x5e729e,sports_shop:0x457d84,thrift_store:0x8c638e,pharmacy:0x46887e,artisan:0x9c6142,publisher:0x686599,cycle_shop:0x55756c,juice_bar:0xd27a44,petiscaria:0xb8583c,tailor:0x985b74,pottery:0xb26d47,soapworks:0x668e74,shoemaker:0x6f5542,jeweler:0x8b6796,farm:0x6f8d42};
const GOODS_PALETTES={
 produce:[0xc94235,0xe3a830,0x5f9b42,0xd86730],
 bakery:[0xd49448,0xe6be72,0xa76430],
 bottles:[0x528d76,0xc97b38,0x457399,0xb94d57],
 textile:[0xb84c56,0x497496,0xd6a948,0x5d8768],
 books:[0x8c4740,0x456b87,0xa88244,0x5a7f5d],
 craft:[0xb3744b,0x8a5842,0xd6c096,0x5e7a6d],
};
const hashValue=value=>{let hash=2166136261;for(const char of String(value??''))hash=Math.imul(hash^char.charCodeAt(0),16777619);return hash>>>0;};

function goodVisualCategory(good,businessType){
 const g=String(good||'').toLocaleLowerCase('pt-BR');
 if(['pao','bolo','biscoito','marmita','marmita_simples','marmita_rustica','marmita_peixe','massa','petisco','refeicoes'].includes(g))return 'bakery';
 if(['oleo','suco','remedio','cerveja','vinho','aguardente','bebida','conserva'].includes(g))return 'bottles';
 if(['roupas','tecido','bandeiras','faixas','calcados','botas'].includes(g))return 'textile';
 if(['livros','panfletos','jornais','papel'].includes(g))return 'books';
 if(['cesta','carrinho','ceramica','moveis','sabao','joias_artesanais','porrete','faca','ferramentas','capacete'].includes(g))return 'craft';
 if(g)return 'produce';
 if(['bakery','restaurant','petiscaria'].includes(businessType))return 'bakery';
 if(['pharmacy','juice_bar','brewery'].includes(businessType))return 'bottles';
 if(['clothing_store','thrift_store','tailor','shoemaker'].includes(businessType))return 'textile';
 if(['publisher','newsroom'].includes(businessType))return 'books';
 if(['artisan','pottery','furniture','soapworks','jeweler','sports_shop'].includes(businessType))return 'craft';
 return 'produce';
}

function addMerchandiseItem(THREE,parent,category,x,y,z,seed,slot,painter){
 const palette=GOODS_PALETTES[category]||GOODS_PALETTES.produce;
 const color=palette[(seed+slot)%palette.length];
 const mat=new THREE.MeshLambertMaterial({color});
 let mesh;
 if(category==='produce'){
  if(slot%3===0){mesh=new THREE.Mesh(new THREE.SphereGeometry(.044,7,5),mat);mesh.scale.set(1,.88,1);}
  else if(slot%3===1){mesh=new THREE.Mesh(new THREE.DodecahedronGeometry(.046,0),new THREE.MeshLambertMaterial({color:0x5b9640,flatShading:true}));mesh.scale.set(1.05,.82,1.05);}
  else{mesh=new THREE.Mesh(new THREE.CylinderGeometry(.022,.028,.105,6),mat);mesh.rotation.z=.65;mesh.rotation.y=(slot*.7)%Math.PI;}
 }else if(category==='bakery'){
  if(slot%2===0){mesh=new THREE.Mesh(new THREE.SphereGeometry(.046,7,5),mat);mesh.scale.set(1.45,.66,.86);mesh.rotation.y=(slot%3)*.35;}
  else{mesh=new THREE.Mesh(new THREE.CylinderGeometry(.048,.052,.038,8),mat);}
 }else if(category==='bottles'){
  mesh=new THREE.Mesh(new THREE.CylinderGeometry(.020,.026,.095,7),mat);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.011,.013,.025,6),new THREE.MeshLambertMaterial({color:0xe8d9b5}));
  cap.position.y=.058;painter.apply(cap,'metal');mesh.add(cap);
 }else if(category==='textile'){
  mesh=new THREE.Mesh(new THREE.BoxGeometry(.11,.034,.09),mat);
  mesh.rotation.y=((slot%3)-1)*.18;
 }else if(category==='books'){
  mesh=new THREE.Mesh(new THREE.BoxGeometry(.034,.095,.075),mat);
  mesh.rotation.z=((slot%3)-1)*.14;
 }else{
  mesh=new THREE.Mesh(new THREE.CylinderGeometry(.044,.032,.072,8),mat);
 }
 mesh.position.set(x,y,z);
 painter.apply(mesh,({bakery:'bread',bottles:'bottle',books:'book',craft:'pottery'})[category]||category);
 mesh.castShadow=true;mesh.receiveShadow=true;
 mesh.userData.skipStaticMerge=true;
 parent.add(mesh);
 return mesh;
}

function addResellerBadgeTexture(THREE,label){
 const canvas=document.createElement('canvas');canvas.width=192;canvas.height=84;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#243133';ctx.fillRect(0,0,192,84);
 ctx.strokeStyle='#f2d27a';ctx.lineWidth=4;ctx.strokeRect(5,5,182,74);
 ctx.fillStyle='#fff6de';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.font='bold 24px monospace';drawPixelText(ctx,label,96,30,164);
 ctx.fillStyle='#f2d27a';ctx.font='bold 18px monospace';drawPixelText(ctx,'CONSIGNADO',96,58,164);
 const texture=new THREE.CanvasTexture(canvas);
 texture.magFilter=texture.minFilter=THREE.NearestFilter;texture.generateMipmaps=false;texture.colorSpace=THREE.SRGBColorSpace;
 return texture;
}

function updateProduce(produceGroup,THREE,vendor,business,seed){
 while(produceGroup.children.length){
  const child=produceGroup.children.pop();
  child.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
 }
 const stock=Object.entries(vendor?.stock||{}).filter(([,quantity])=>quantity>0).sort((a,b)=>b[1]-a[1]);
 const totalUnits=stock.reduce((sum,[,quantity])=>sum+quantity,0);
 if(totalUnits<=0){produceGroup.visible=false;return 0;}
 produceGroup.visible=true;
 const categories=[];
 for(const [good,qty] of stock){
  const cat=goodVisualCategory(good,business?.type);
  const weight=Math.min(3,Math.max(1,Math.ceil(qty/3)));
  for(let i=0;i<weight;i++)categories.push(cat);
 }
 if(!categories.length)categories.push(goodVisualCategory('',business?.type));
 const slotsPerCrate=Math.min(18,Math.max(3,totalUnits));
 const crateXs=[-.29,0,.29],painter=createOutdoorPropPainter(THREE,seed);
 const tilt=.22,sin=Math.sin(tilt),cos=Math.cos(tilt);
 for(let i=0;i<slotsPerCrate;i++){
  const crateIndex=i%3,localIdx=Math.floor(i/3),row=localIdx<3?0:1,col=localIdx%3;
  const localZ=(row-.5)*.09,localY=.055;
  const cx=crateXs[crateIndex]+(col-1)*.068,cz=.20+sin*localY+cos*localZ,cy=.495+cos*localY-sin*localZ;
  const cat=categories[i%categories.length];
  addMerchandiseItem(THREE,produceGroup,cat,cx,cy,cz,seed,i,painter);
 }
 return stock.length;
}

function stallGroup(THREE,site,vendor,business){
 const group=new THREE.Group(),seed=hashValue(vendor.id||`${site.id}:${vendor.businessId}`),variant=seed%4;
 const wood=variant===1?0x684831:variant===2?0x7b5338:0x8a5e3c;
 const iron=0x373c3f,cream=0xf3e4c3,burlap=0xb89660;
 const canopy=vendor.multiSource?0x2f7d78:(TYPE_COLORS[business?.type]||AWNING_COLORS[seed%AWNING_COLORS.length]);
 const accent=vendor.multiSource?0xd99b32:AWNING_COLORS[(seed>>>5)%AWNING_COLORS.length];
 const stripeThird=vendor.multiSource?0xc44f3d:cream;
 const painter=createOutdoorPropPainter(THREE,seed);

 const box=(w,h,d,x,y,z,color,{rx=0,ry=0,rz=0,parent=group,kind=color===iron?'metal':'wood',rotation=kind==='wood'&&w>h&&w>d?Math.PI/2:0,range}={})=>{
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color}));
  mesh.position.set(x,y,z);
  if(rx)mesh.rotation.x=rx;if(ry)mesh.rotation.y=ry;if(rz)mesh.rotation.z=rz;
  painter.apply(mesh,kind,{rotation,range});
  mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
 };
 const cyl=(r1,r2,h,x,y,z,color,{segs=8,rx=0,rz=0,parent=group,kind='metal'}={})=>{
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segs),new THREE.MeshLambertMaterial({color}));
  mesh.position.set(x,y,z);if(rx)mesh.rotation.x=rx;if(rz)mesh.rotation.z=rz;
  painter.apply(mesh,kind);
  mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
 };

 // Timber posts matched to 1.05u citizens, with iron feet and diagonal braces.
 for(const x of [-.47,.47]){
  box(.048,1.40,.048,x,.70,-.30,wood);
  box(.078,.06,.078,x,.03,-.30,iron);
  box(.048,1.24,.048,x,.62,.27,wood);
  box(.078,.06,.078,x,.03,.27,iron);
  box(.04,.04,.60,x,1.24,-.01,wood,{rx:.26});
  box(.032,.22,.032,x,1.12,.17,wood,{rx:.78});
  box(.032,.22,.032,x,1.22,-.20,wood,{rx:-.78});
 }
 box(.98,.045,.048,0,1.38,-.30,wood);
 box(.98,.045,.048,0,1.22,.27,wood);

 // Pitched striped canvas awning with scalloped valance.
 const roof=new THREE.Group();roof.position.set(0,1.33,.03);roof.rotation.x=.25;group.add(roof);
 for(let i=0;i<7;i++){
  const col=vendor.multiSource?[canopy,cream,stripeThird,accent][i%4]:(i%2?cream:canopy);
  box(.156,.038,.88,-.468+i*.156,0,0,col,{parent:roof,kind:'canvas',range:[i/7,0,(i+1)/7,1]});
 }
 box(1.12,.022,.04,0,.02,-.43,wood,{parent:roof});
 box(1.12,.022,.04,0,.02,.43,wood,{parent:roof});
 for(let i=0;i<7;i++){
  const col=vendor.multiSource?[canopy,cream,stripeThird,accent][i%4]:(i%2?cream:canopy);
  box(.156,.085,.025,-.468+i*.156,1.17,.45,col,{kind:'canvas',range:[i/7,0,(i+1)/7,.24]});
  if(i%2===0)box(.11,.03,.025,-.468+i*.156,1.115,.45,col,{kind:'canvas',range:[i/7,0,(i+1)/7,.08]});
 }

 // Warm hanging stall lantern under front beam.
 box(.016,.09,.016,0,1.18,.21,iron);
 cyl(.038,.052,.035,0,1.13,.21,iron);
 const bulb=new THREE.Mesh(new THREE.SphereGeometry(.032,7,5),new THREE.MeshLambertMaterial({color:0xfff0b2,emissive:0xffcf6a,emissiveIntensity:.45}));
 bulb.position.set(0,1.105,.21);bulb.userData.skipStaticMerge=true;group.add(bulb);

 // Waist-height counter (y=0.45) so seller torso and head stay cleanly visible.
 for(const x of [-.43,.43])for(const z of [-.01,.34])box(.04,.44,.04,x,.22,z,wood);
 box(.94,.032,.36,0,.13,.16,wood);
 for(let plank=0;plank<4;plank++)box(.98,.034,.095,0,.45,.02+plank*.10,plank%2?wood:0x9c6e46);
 // Front striped fabric counter skirt + trim.
 for(let i=0;i<7;i++){
  const col=vendor.multiSource?[canopy,cream,stripeThird,accent][i%4]:(i%2?cream:canopy);
  box(.128,.31,.02,-.384+i*.128,.275,.365,col,{kind:'canvas',range:[i/7,0,(i+1)/7,1]});
 }
 box(.92,.035,.028,0,.42,.368,accent,{kind:'canvas'});

 // Under-counter burlap grain sacks and reserve crate.
 for(const [sx,sz]of [[-.26,.16],[-.11,.18]]){
  cyl(.072,.084,.16,sx,.22,sz,burlap,{kind:'burlap'});
  cyl(.035,.055,.04,sx,.31,sz,0x997947,{kind:'burlap'});
 }
 box(.26,.14,.22,.22,.21,.17,0x8c633b,{kind:'crate'});

 // Three tilted wooden display crates facing the customer.
 for(const cx of [-.29,0,.29]){
  const crate=new THREE.Group();crate.position.set(cx,.495,.20);crate.rotation.x=.22;group.add(crate);
  const kind=cx===0?'wood':'crate';
  box(.25,.02,.24,0,0,0,0x91673c,{parent:crate,kind});
  box(.25,.075,.02,0,.04,.11,0xa17648,{parent:crate,kind});
  box(.25,.09,.02,0,.048,-.11,0x825b34,{parent:crate,kind});
  for(const sx of [-.115,.115])box(.02,.08,.24,sx,.042,0,0x8d6338,{parent:crate,kind});
 }

 // Counter scale or wicker basket + chalkboard price/reseller sign.
 const propX=.40,propZ=.04;
 cyl(.038,.045,.02,propX,.48,propZ,iron);
 cyl(.008,.008,.11,propX,.54,propZ,iron);
 box(.12,.01,.012,propX,.59,propZ,0xc7a354,{kind:'metal'});
 for(const panX of [-.05,.05])cyl(.026,.02,0.015,propX+panX,.545,propZ,0xd6b462);

 if(vendor.multiSource){
  const tagTex=addResellerBadgeTexture(THREE,'REVENDEDOR');
  const board=new THREE.Mesh(new THREE.BoxGeometry(.26,.13,.02),new THREE.MeshLambertMaterial({color:0x684831}));
  painter.apply(board,'wood');board.position.set(.47,.88,.29);board.rotation.y=-.3;group.add(board);
  const tagFace=new THREE.Mesh(new THREE.PlaneGeometry(.24,.11),new THREE.MeshLambertMaterial({map:tagTex,side:THREE.DoubleSide}));
  tagFace.position.set(.47,.88,.302);tagFace.rotation.y=-.3;tagFace.userData.skipStaticMerge=true;tagFace.userData.marketTagTexture=tagTex;group.add(tagFace);
  group.userData.marketTagTexture=tagTex;
 }

 const produceGroup=new THREE.Group();
 produceGroup.userData.skipStaticMerge=true;
 const stockCount=updateProduce(produceGroup,THREE,vendor,business,seed);
 group.add(produceGroup);group.userData.produceGroup=produceGroup;

 // Painted overhead shop sign mounted cleanly on the canopy crest.
 const signName=vendor.multiSource?(vendor.name||'REVENDEDOR'):(vendor.name||'FEIRA');
 const sign=addRetailSign(THREE,group,{type:business?.type||'market',id:vendor.businessId,name:signName,width:.96,height:.26,y:1.43,z:.31});
 if(sign)for(const part of sign.children){
  const texture=part.userData.marketSignTexture;
  if(!texture){if(part.isMesh)painter.apply(part,'wood');continue;}
  // Sun-faded paint and a few chips belong on the existing sign canvas.
  const canvas=texture.image,ctx=canvas.getContext('2d');ctx.save();
  ctx.fillStyle='rgba(226,216,186,.12)';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#d8c9a5';ctx.globalAlpha=.32;
  for(let i=0;i<38;i++){const n=hashValue(`${seed}:paint:${i}`),x=n%canvas.width,y=i%2?(n>>>10)%9:canvas.height-1-(n>>>10)%9;ctx.fillRect(x,y,2+(n>>>18)%9,1+(n>>>23)%2);}
  ctx.restore();texture.needsUpdate=true;
 }
 for(const x of [-.49,.49])box(.045,.20,.045,x,1.40,.31,wood);

 mergeStaticMeshes(THREE,group,{recursive:true});
 group.userData.marketStockCount=stockCount;group.userData.marketSeed=seed;group.userData.retailSign=sign;
 return group;
}

export function advertiserGroup(THREE,vendor,business){
 const group=new THREE.Group(),color=TYPE_COLORS[business?.type]||0x527e83,label=String(vendor.name||'ANÚNCIO').toLocaleUpperCase('pt-BR');
 const canvas=document.createElement('canvas');canvas.width=320;canvas.height=192;const ctx=canvas.getContext('2d');ctx.fillStyle='#f1e2bd';ctx.fillRect(0,0,320,192);ctx.fillStyle=`#${color.toString(16).padStart(6,'0')}`;ctx.fillRect(9,9,302,174);ctx.fillStyle='#f6edda';ctx.textAlign='center';ctx.textBaseline='middle';drawPixelText(ctx,'ANÚNCIO',160,58,260);ctx.fillStyle='#fff8e9';ctx.font='bold 25px monospace';drawPixelText(ctx,label.length>22?`${label.slice(0,20)}…`:label,160,126,268);
 const texture=new THREE.CanvasTexture(canvas);texture.magFilter=THREE.NearestFilter;texture.minFilter=THREE.NearestFilter;texture.generateMipmaps=false;texture.colorSpace=THREE.SRGBColorSpace;
 const frame=cc0PropMaterial(THREE,'wood',0x564536);
 const back=new THREE.Mesh(surfaceBoxGeometry(THREE,.72,.48,.045,surfaceRepeatSize('wood')),frame);back.position.set(0,1.08,.22);group.add(back);
 const sign=new THREE.Mesh(new THREE.PlaneGeometry(.66,.42),new THREE.MeshLambertMaterial({map:texture,side:THREE.DoubleSide}));sign.position.set(0,1.08,.247);sign.userData.skipStaticMerge=true;sign.userData.marketAdTexture=texture;group.add(sign);
 addGroundDisplayPost(THREE,group,{height:1.32,z:.20,color:0x564536});
 mergeStaticMeshes(THREE,group);group.userData.marketAdTexture=texture;return group;
}

function disposeStallMesh(renderer,id,mesh){
 renderer.scene.remove(mesh);
 mesh.traverse(o=>{
  o.geometry?.dispose();
  o.material?.dispose();
  o.userData.marketSignTexture?.dispose();
  o.userData.marketAdTexture?.dispose();
  o.userData.marketTagTexture?.dispose();
 });
 mesh.userData.marketAdTexture?.dispose();
 mesh.userData.marketTagTexture?.dispose();
 renderer.streetMarketStallMeshes.delete(id);
}

export function syncStreetMarketStalls(renderer,THREE,world){
 const city=renderer.cityDevelopment?.city,active=new Set(),markets=city?.economy?.streetMarkets||[];
 renderer.streetMarketStallMeshes??=new Map();
 const open=city&&city.hour>=8&&city.hour<17&&city.economy.streetMarketsDay===city.day;
 if(open)for(const site of markets)for(const vendor of site.vendors||[]){
  const id=vendor.id||`${site.id}:${vendor.businessId}`;active.add(id);const x=vendor.position.x,y=vendor.position.y;
  let mesh=renderer.streetMarketStallMeshes.get(id);const business=city.building(vendor.businessId),retail=vendor.multiSource||RETAIL_TYPES.has(business?.type),signature=`${vendor.name}:${business?.type||''}:${retail}:${!!vendor.multiSource}:${!!vendor.credentialed}:${city.day}`,stockRev=vendor.stockRevision||0;
  if(mesh&&mesh.userData.signature!==signature){disposeStallMesh(renderer,id,mesh);mesh=null;}
  if(!mesh){mesh=retail?stallGroup(THREE,site,vendor,business):advertiserGroup(THREE,vendor,business);mesh.userData.signature=signature;mesh.userData.stockRevision=stockRev;renderer.streetMarketStallMeshes.set(id,mesh);renderer.scene.add(mesh);}
  else if(retail&&mesh.userData.stockRevision!==stockRev&&mesh.userData.produceGroup){updateProduce(mesh.userData.produceGroup,THREE,vendor,business,mesh.userData.marketSeed);mesh.userData.stockRevision=stockRev;}
  const dx=site.x-x,dy=site.y-y,angle=Math.hypot(dx,dy)>.1?Math.atan2(dx,dy):((hashValue(id)%4)*Math.PI/2);
  // Keep the real vendor at their assigned spot, just behind the counter.
  // The stall faces inward toward the market gathering point.
  const stallX=x+Math.sin(angle)*.1,stallY=y+Math.cos(angle)*.1;
  mesh.rotation.y=angle;mesh.position.set(stallX,surfaceElevation(world,stallX,stallY),stallY);
  mesh.visible=!Number.isFinite(renderer.renderedMinTx)||(x>=renderer.renderedMinTx-1&&x<=renderer.renderedMaxTx+1&&y>=renderer.renderedMinTy-1&&y<=renderer.renderedMaxTy+1);
 }
 for(const [id,mesh]of renderer.streetMarketStallMeshes)if(!active.has(id))disposeStallMesh(renderer,id,mesh);
}
