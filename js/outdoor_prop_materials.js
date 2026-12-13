// Surface detail lives in a single shared atlas: no subdivisions or decals.
// Materials belong to their meshes; these two bounded maps live with Three.
const atlases=new WeakMap(),CELL=128,COLS=8,ROWS=4;
const PALETTES=[[185,73,57],[43,111,135],[99,124,56],[116,82,137],[199,133,48],[45,112,89],[176,63,99],[62,101,152]];
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const noise=(x,y,s)=>{let n=Math.imul(x^Math.imul(y,374761393)^Math.imul(s+1,668265263),1274126177);return ((n^(n>>>13))>>>0)/4294967295;};
const smooth=t=>t*t*(3-2*t);
const glyphs={C:['111','100','100','100','111'],E:['111','100','110','100','111'],A:['010','101','111','101','101'],S:['111','100','111','001','111'],F:['111','100','110','100','100'],R:['110','101','110','101','101']};
function stencil(text,u,v){
 const x=Math.floor(u*text.length*4),y=4-Math.floor(v*5),letter=Math.floor(x/4);
 return y>=0&&y<5&&letter>=0&&letter<text.length&&x%4<3&&glyphs[text[letter]]?.[y][x%4]==='1';
}
const spot=(u,v,x,y,w,h)=>Math.exp(-(((u-x)/w)**2+((v-y)/h)**2));
function field(u,v,seed,scale=5){
 const x=u*scale,y=v*scale,ix=Math.floor(x),iy=Math.floor(y),a=smooth(x-ix),b=smooth(y-iy),n=(dx,dy)=>noise(ix+dx,iy+dy,seed);
 return (n(0,0)*(1-a)+n(1,0)*a)*(1-b)+(n(0,1)*(1-a)+n(1,1)*a)*b;
}

export function outdoorPropAtlasPixels(){
 const width=COLS*CELL,height=ROWS*CELL,data=new Uint8Array(width*height*4),normal=new Uint8Array(data.length),heights=new Float32Array(width*height);
 for(let tile=0;tile<32;tile++)for(let y=0;y<CELL;y++)for(let x=0;x<CELL;x++){
  const u=clamp((x-2)/(CELL-5)),v=clamp((y-2)/(CELL-5)),fine=noise(x,y,tile),cloud=field(u,v,tile),wear=field(u,v,tile+71,9),edge=Math.min(u,1-u,v,1-v);
  let rgb=[232,226,213],light=1,h=0;
  if(tile<2||tile===7){
   // Irregular fibers run along the timber; knots and scratches stay local.
   // Crate planks run horizontally, while structural posts run vertically.
   const a=tile===7?v:u,b=tile===7?u:v,warp=(field(a,b,tile+41,3)-.5)*.045;
   const grain=field(a+warp,b*.055,tile+29,38),fiber=field(a+warp,b*.025,tile+59,103),bleach=field(a,b*.3,tile+67,7);
   const knot=spot(a,b,tile===1?.67:.29,tile===1?.36:.71,.047,.15),knotRings=Math.sin(Math.hypot((a-.29)*3,(b-.71)*.8)*105+grain*2);
   const split=Math.abs(a-.73-(field(b,0,tile+8,9)-.5)*.012)<.003&&b>.27&&b<.81;
   const rub=clamp(1-edge/.055)*(.3+.7*wear),scuff=spot(a,b,.62,.28,.15,.09)*field(a,b,17,18),nail=tile===7&&(Math.hypot(u-.065,v-.17)<.014||Math.hypot(u-.93,v-.83)<.014);
   light=.88+(grain-.5)*.21+(fiber-.5)*.065+(bleach-.5)*.11+rub*.07+scuff*.07-knot*(.18+knotRings*.035)-(split?.18:0)-(nail?.48:0);
   rgb=[250,237,216];h=(grain-.5)*.07+(fiber-.5)*.022-(split?.12:0)-(nail?.17:0);
   if(tile===7){
    const joint=Math.abs(v-.49)<.008,stamp=stencil('CEASA',(u-.26)/.49,(v-.60)/.15),mud=clamp((wear-.48)*1.5)*clamp((.20-v)/.2);
    light-=(joint?.15:0)+mud*.16;h-=joint?.07:0;
    if(stamp&&wear>.26&&fine>.18){rgb=[99,118,100];light=.84+(fine-.5)*.18;}
   }
  }else if(tile===2||tile===15){
   const scratch=Math.abs(u-.64-(field(v,0,43,12)-.5)*.012)<.004&&v>.2&&v<.61,oxide=clamp((wear-.58)*3)*clamp((.11-edge)/.11),polish=spot(u,v,.45,.52,.28,.4);
   rgb=tile===15?[153,159,151]:[236+oxide*14,241-oxide*74,242-oxide*117];light=.90+polish*.06+(cloud-.5)*.055+(scratch?.08:0)-oxide*.09;h=(fine-.5)*.009+(scratch?-.014:0);
  }else if(tile===8){
   // Scuffed glass, paper band and a slightly crooked printed label.
   const label=v>.32&&v<.64,ink=label&&u>.22&&u<.78&&(Math.abs(v-.40)<.013||Math.abs(v-.52)<.009),shine=Math.exp(-(((u-.23)/.04)**2));
   rgb=label?[242,223,174]:[195,224,205];light=ink?.43:.8+shine*.22+(cloud-.5)*.10;h=label?.05:0;
  }else if(tile===9){
   const slash=Math.abs(v-.3-.2*u)<.016||Math.abs(v-.6-.2*u)<.016,toast=field(u,v,113,6);
   rgb=slash?[254,243,205]:[244,214,165];light=.78+toast*.2+(fine-.5)*.1-(slash?.01:0);h=slash?-.18:fine*.035;
  }else if(tile===10){
   const freckle=fine>.975,crease=Math.abs(u-.5-.02*Math.sin(v*11))<.012;
   rgb=[230,243,204];light=.83+cloud*.14+(freckle?-.22:0)-(crease?.08:0);h=freckle?.1:crease?-.07:0;
  }else if(tile===12){
   const cover=v<.15||v>.85,pages=Math.sin(v*470)>.4,rule=Math.abs(v-.26)<.012||Math.abs(v-.7)<.007;
   rgb=cover?[189,204,194]:[245,231,202];light=cover?.78:rule?.49:.83+(pages?.09:0)+(cloud-.5)*.1;h=pages?.018:0;
  }else if(tile===13){
   const bands=Math.sin(v*125),spot=wear>.72;
   rgb=[239,219,191];light=.83+bands*.025+(cloud-.5)*.19-(spot?.16:0);h=bands*.025+(fine-.5)*.025;
  }else{
   const chair=tile>=16&&tile<24,umbrella=tile>=24,colored=chair||umbrella,style=tile%8;
   const warpThread=((x+y)%2?-.006:.006)+(x%4===0?.003:0),weave=warpThread+(fine-.5)*.012;
   const contact=spot(u,v,.49,.32,.29,.23),sun=spot(u,v,.39,.72,.65,.49),grime=clamp((.12-edge)/.12)*(.025+.07*wear);
   const stain=spot(u,v,.18+(style%3)*.19,.18+(style%2)*.54,.09,.13)*clamp((wear-.36)*2.1);
   // Interrupted pressure creases are subtle relief, not a uniform dark stripe.
   const fold=(field(u*.5,v,style+57,9)-.5)*spot(u,v,.71,.22,.24,.33),seamU=umbrella?Math.abs(Math.abs(u%0.5-.25)-.24*(1-v)):Math.min(u,1-u);
   const seam=Math.min(seamU,v,1-v),hem=seam<(umbrella?.005:.009),stitch=seam<(umbrella?.004:.008)&&(x+y)%4<1;
   const patch=tile===4||chair&&style===0,patchU=u+.06*v,patchV=v-.025*u,insidePatch=patch&&patchU>.62&&patchU<.84&&patchV>.18&&patchV<.34,patchEdge=insidePatch&&(patchU<.633||patchU>.827||patchV<.193||patchV>.327);
   rgb=tile===6?[235,215,171]:[247,242,227];
   if(colored){
    const color=PALETTES[style],pin=Math.abs((u*7)%1-.5)<.045;
    const patterns=[Math.floor(u*7)%2===0,Math.floor(u*7)%2===0||pin,u<.28||u>.72,u>.10&&u<.90&&!(u>.15&&u<.17)&&!(u>.83&&u<.85),Math.floor(u*5)%2===0,Math.floor(u*9)%3!==1,Math.floor(u*6)%2===Math.floor(v*9)%2,Math.floor(u*7)%2===0];
    const stripe=chair?patterns[style]:u<.5;
    rgb=stripe?color.map((c,i)=>c+(rgb[i]-c)*(.09+sun*.11)):rgb;
    if(chair&&style===7&&pin)rgb=PALETTES[4].map(c=>c*.85);
    if(umbrella&&v<.065&&v>.027)rgb=stripe?[238,225,194]:color.map(c=>c*.9);
   }
   light=.97-contact*.035+weave+(cloud-.5)*.065-grime-stain*.15;h=weave*.55+fold*.13;
   if(tile===6){light-=.06;h+=((x%4<2?1:-1)+(y%4<2?1:-1))*.025;}
   if(hem){light*=umbrella?.96:.92;h+=.025;}
   if(stitch){rgb=rgb.map(c=>c*.86);h+=.018;}
   if(insidePatch){rgb=[220,212,189];light=.90+(cloud-.5)*.06;if(patchEdge&&(x+y)%6<2){light=.48;h+=.065;}}
   if(umbrella&&style%3===1){const salt=spot(u,v,.78,.16,.16,.045)*clamp((wear-.32)*2);for(let c=0;c<3;c++)rgb[c]+=(242-rgb[c])*salt*.25;}
  }
  const i=((Math.floor(tile/COLS)*CELL+y)*width+(tile%COLS)*CELL+x),p=i*4;
  for(let c=0;c<3;c++)data[p+c]=clamp(Math.round(rgb[c]*light+(fine-.5)*8),0,255);
  data[p+3]=255;heights[i]=h;
 }
 // Clamp derivatives inside each cell; unrelated materials never bleed across.
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const x0=Math.floor(x/CELL)*CELL,y0=Math.floor(y/CELL)*CELL,sample=(dx,dy)=>heights[clamp(y+dy,y0,y0+CELL-1)*width+clamp(x+dx,x0,x0+CELL-1)],dx=(sample(-1,0)-sample(1,0))*.8,dy=(sample(0,-1)-sample(0,1))*.8,len=Math.hypot(dx,dy,1),p=(y*width+x)*4;
  normal[p]=(dx/len*.5+.5)*255;normal[p+1]=(dy/len*.5+.5)*255;normal[p+2]=(1/len*.5+.5)*255;normal[p+3]=255;
 }
 return {width,height,data,normal};
}

function atlas(THREE){
 if(atlases.has(THREE))return atlases.get(THREE);
 const configure=(map,color)=>{
  map.flipY=false;map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;map.generateMipmaps=true;map.anisotropy=4;if(color)map.colorSpace=THREE.SRGBColorSpace;return map;
 };
 let result;
 if(typeof document!=='undefined'&&THREE.TextureLoader){
  // CC0 fibers/grain are baked by scripts/generate-outdoor-prop-textures.mjs.
  // Shared images keep pixel generation out of the first visible prop's frame.
  const loader=new THREE.TextureLoader(),load=(file,color)=>configure(loader.load(new URL(`../data/textures/outdoor-props/${file}?v=cc0-fibers-4`,import.meta.url).href),color);
  result={map:load('color.png',true),normalMap:load('normal.png',false)};
 }else{
  // Geometry-only Node tests use the base painted atlas without decoded scans.
  const pixels=outdoorPropAtlasPixels(),texture=(bytes,color)=>{
   const map=configure(new THREE.DataTexture(bytes,pixels.width,pixels.height,THREE.RGBAFormat),color);map.needsUpdate=true;return map;
  };
  result={map:texture(pixels.data,true),normalMap:texture(pixels.normal,false)};
 }
 atlases.set(THREE,result);return result;
}

// The same padded cell bounds apply to standalone props and mixed-material batches.
const bounds=Array.from({length:COLS*ROWS},(_,tile)=>({
 x:((tile%COLS)*CELL+2.5)/(COLS*CELL),y:(Math.floor(tile/COLS)*CELL+2.5)/(ROWS*CELL),
 width:(CELL-5)/(COLS*CELL),height:(CELL-5)/(ROWS*CELL),
}));
export function outdoorPropCell(kind,style=0){
 const cells={wood:style%2,metal:2,canvas:3+style%3,burlap:6,crate:7,bottle:8,bread:9,produce:10,textile:11,book:12,pottery:13,cloth:14,rubber:15,chair:16+style,umbrella:24+style};
 return bounds[cells[kind]??0];
}

export function createOutdoorPropPainter(THREE,variant=0){
 const maps=atlas(THREE),style=Math.abs(variant)%8;
 const material=(color=0xffffff)=>new THREE.MeshStandardMaterial({color,...maps,roughness:.86,metalness:0,normalScale:new THREE.Vector2(.5,.5)});
 const apply=(mesh,kind='wood',options={})=>{
  const cell=outdoorPropCell(kind,style),uv=mesh.geometry.getAttribute('uv'),partSeed=Math.round(mesh.position.x*971)^Math.round(mesh.position.y*991)^Math.round(mesh.position.z*997)^style;
  if(uv)for(let i=0;i<uv.count;i++){
   let u=uv.getX(i),v=uv.getY(i);if(options.rotation){const c=Math.cos(options.rotation),s=Math.sin(options.rotation),a=u-.5,b=v-.5;u=a*c-b*s+.5;v=a*s+b*c+.5;}
   if(kind==='wood'){if(partSeed&1)u=1-u;if(partSeed&2)v=1-v;}
   if(options.range){const [u0,v0,u1,v1]=options.range;u=u0+u*(u1-u0);v=v0+v*(v1-v0);}
   uv.setXY(i,cell.x+clamp(u)*cell.width,cell.y+clamp(v)*cell.height);
  }
  if(uv)uv.needsUpdate=true;
  const old=mesh.material;mesh.material=material(old.color);mesh.material.side=old.side;mesh.material.vertexColors=old.vertexColors;old.dispose();return mesh;
 };
 return {material,apply};
}
