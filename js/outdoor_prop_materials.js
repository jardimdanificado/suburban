// Surface detail lives in a single shared atlas: no subdivisions or decals.
// Materials belong to their meshes; these two bounded maps live with Three.
const atlases=new WeakMap(),CELL=128,COLS=8,ROWS=4;
const PALETTES=[[185,73,57],[43,111,135],[99,124,56],[116,82,137],[199,133,48],[45,112,89],[176,63,99],[62,101,152]];
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const noise=(x,y,s)=>{let n=Math.imul(x^Math.imul(y,374761393)^Math.imul(s+1,668265263),1274126177);return ((n^(n>>>13))>>>0)/4294967295;};
const smooth=t=>t*t*(3-2*t);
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
   // End-grain knots, long fibers, pale rubbed edges and old nail marks.
   const warp=.035*Math.sin(v*8)+.025*field(u,v,tile+41,3),grain=Math.sin((u+warp)*155+Math.sin(v*12)*1.5),fiber=Math.sin((u+warp)*420+v*19);
   const knot=Math.hypot((u-.31)*2.8,(v-.63)*1.1),rings=Math.sin(knot*165),split=Math.abs(u-.72-.008*Math.sin(v*20))<.004&&v>.22&&v<.82;
   const rub=clamp(1-edge/.06),nail=Math.hypot(u-.12,v-.12)<.016||Math.hypot(u-.88,v-.88)<.016;
   light=.76+grain*.07+fiber*.025+(cloud-.5)*.24+rub*.16-(knot<.19?(1-knot/.19)*(.24+rings*.09):0)-(split?.22:0)-(nail?.45:0);
   rgb=[247,225,190];h=grain*.06+fiber*.022-(split?.22:0)-(nail?.3:0);
   if(tile===7){
    // A faded crate stamp, painted into the existing wood surface.
    const stamp=u>.22&&u<.78&&(Math.abs(v-.28)<.008||Math.abs(v-.51)<.008)||v>.28&&v<.51&&(Math.abs(u-.22)<.008||Math.abs(u-.78)<.008);
    if(stamp&&fine>.28){rgb=[94,101,81];light=.9;}
   }
  }else if(tile===2||tile===15){
   const scratch=fine>.985&&Math.sin(u*390+v*2)>.7,oxide=clamp((wear-.64)*2.6)*(v>.7?1:.25);
   rgb=tile===15?[203,207,196]:[236+oxide*16,240-oxide*65,240-oxide*105];light=.93+(cloud-.5)*.04+(scratch?.06:0)-oxide*.1;h=(fine-.5)*.014+(scratch?.018:0);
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
   const chair=tile>=16&&tile<24,umbrella=tile>=24,colored=chair||umbrella;
   const weave=((x+y)%2?-.022:.022)+(x%3===0?.018:0),fold=Math.sin(u*33+Math.sin(v*7)*.5),crease=Math.exp(-(((v-.47-.065*Math.sin(u*5))/.012)**2));
   const grime=clamp((.2-edge)/.2)*(.07+.09*wear),stain=clamp((wear-.61)*1.7),faded=.1*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
   const hem=u<.014||u>.986||v<.014||v>.986,stitch=(u<.018||u>.982)&&y%5<2||(v<.018||v>.982)&&x%5<2;
   const patch=(tile===4||tile===5||chair&&tile%3===0)&&u>.57&&u<.82&&v>.67&&v<.84;
   const patchEdge=patch&&(u<.585||u>.805||v<.687||v>.823);
   rgb=tile===6?[237,213,166]:[247,241,224];
   if(colored){
    const style=tile%8,color=PALETTES[style],stripe=chair?Math.floor(u*7)%2===0:u<.5;
    rgb=stripe?color.map((c,i)=>c+(rgb[i]-c)*(.1+faded)):rgb;
   }
   light=.93+fold*.035-crease*.065+weave+(cloud-.5)*.11-grime-stain*.12;
   h=weave*.5+fold*.04-crease*.08;
   if(hem){light*=.84;h+=.06;}
   if(stitch){rgb=[207,196,171];light=.91;h+=.06;}
   if(patch){rgb=[214,202,170];light=.90+(cloud-.5)*.08;if(patchEdge&&((x+y)%7<3)){light=.47;h+=.1;}}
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
  // Bake with scripts/generate-outdoor-prop-textures.mjs. Loading the shared
  // images keeps pixel generation out of the first visible prop's frame.
  const loader=new THREE.TextureLoader(),load=(file,color)=>configure(loader.load(new URL(`../data/textures/outdoor-props/${file}`,import.meta.url).href),color);
  result={map:load('color.png',true),normalMap:load('normal.png',false)};
 }else{
  // Node geometry tests have no image loader; use the same authoritative pixels.
  const pixels=outdoorPropAtlasPixels(),texture=(bytes,color)=>{
   const map=configure(new THREE.DataTexture(bytes,pixels.width,pixels.height,THREE.RGBAFormat),color);map.needsUpdate=true;return map;
  };
  result={map:texture(pixels.data,true),normalMap:texture(pixels.normal,false)};
 }
 atlases.set(THREE,result);return result;
}

export function createOutdoorPropPainter(THREE,variant=0){
 const maps=atlas(THREE),style=Math.abs(variant)%8;
 const material=(color=0xffffff)=>new THREE.MeshStandardMaterial({color,...maps,roughness:.86,metalness:0,normalScale:new THREE.Vector2(.5,.5)});
 const apply=(mesh,kind='wood',options={})=>{
  const cells={wood:style%2,metal:2,canvas:3+style%3,burlap:6,crate:7,bottle:8,bread:9,produce:10,textile:11,book:12,pottery:13,cloth:14,rubber:15,chair:16+style,umbrella:24+style};
  const tile=cells[kind]??0,uv=mesh.geometry.getAttribute('uv');
  if(uv)for(let i=0;i<uv.count;i++){
   let u=uv.getX(i),v=uv.getY(i);if(options.rotation){const c=Math.cos(options.rotation),s=Math.sin(options.rotation),a=u-.5,b=v-.5;u=a*c-b*s+.5;v=a*s+b*c+.5;}
   if(options.range){const [u0,v0,u1,v1]=options.range;u=u0+u*(u1-u0);v=v0+v*(v1-v0);}
   const px=(tile%COLS)*CELL+2.5+clamp(u)*(CELL-5),py=Math.floor(tile/COLS)*CELL+2.5+clamp(v)*(CELL-5);uv.setXY(i,px/(COLS*CELL),py/(ROWS*CELL));
  }
  if(uv)uv.needsUpdate=true;
  const old=mesh.material;mesh.material=material(old.color);mesh.material.side=old.side;mesh.material.vertexColors=old.vertexColors;old.dispose();return mesh;
 };
 return {material,apply};
}
