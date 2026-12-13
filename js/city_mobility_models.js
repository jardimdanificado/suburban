import {cargoCrateSurface,crateGeometry,CARGO_CRATE_DIMENSIONS} from './city_cargo_crate.js';
import {wheelbarrow,WHEELBARROW_CONTACT} from './city_wheelbarrow.js';
import {outdoorPropCell} from './outdoor_prop_materials.js';

export {cargoCrateSurface} from './city_cargo_crate.js';

// Contact dimensions match the wheels built by city_mobility_models.js.
export const MOBILITY_GROUND_CONTACTS = {
  bicicleta: [[0,-.43,.044],[0,.43,.044]],
  bicicleta_carga: [[0,-.43,.044],[0,.63,.044]],
  carrinho: [WHEELBARROW_CONTACT],
  patinete: [[0,-.28,.044],[0,.28,.044]],
  skate: [[-.14,-.22,.038],[.14,-.22,.038],[-.14,.22,.038],[.14,.22,.038]],
};

const WICKER=0xb88d58,STEEL=0x6b7475,RUBBER=0x292d2c,LEATHER=0x49392e;
const linear=c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;};
const rgb=hex=>[linear(hex>>>16&255),linear(hex>>>8&255),linear(hex&255)];
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,n)=>a.map(v=>v*n);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>mul(a,1/(Math.hypot(...a)||1));
const steel=outdoorPropCell('metal'),wood=outdoorPropCell('wood'),rubber=outdoorPropCell('rubber');
const wicker=outdoorPropCell('burlap');
class Surface{
  constructor(paint=false){this.positions=[];this.normals=[];this.colors=[];this.uvs=[];this.paint=paint;}
  tri(a,b,c,color,normals=null,cell=steel,uvs=null){
    const normal=normals?null:unit(cross(sub(b,a),sub(c,a))),tint=rgb(color);
    // Project planar faces on their widest plane. The deck grain runs front to back.
    let uAxis=0,vAxis=1;
    if(!uvs){
      const [x,y,z]=normal.map(Math.abs);
      if(y>=x&&y>=z)vAxis=2;
      else if(x>=z)uAxis=2;
    }
    for(const [i,p]of [a,b,c].entries()){
      this.positions.push(...p);this.normals.push(...(normal||normals[i]));this.colors.push(...tint);
      if(this.paint){
        if(uvs)this.uvs.push(...uvs[i]);
        else this.uvs.push(p[uAxis]/.38,p[vAxis]/.38);
      }else{
        const u=uvs?uvs[i][0]:.5+p[uAxis]*(uAxis===2?.55:1);
        const v=uvs?uvs[i][1]:vAxis===2?.5+p[vAxis]*.55:p[vAxis];
        this.uvs.push(cell.x+u*cell.width,cell.y+v*cell.height);
      }
    }
  }
  quad(a,b,c,d,color,cell){this.tri(a,b,c,color,null,cell);this.tri(a,c,d,color,null,cell);}
  box(x,y,z,w,h,d,color,cell){
    const p=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(([a,b,c])=>[x+a*w/2,y+b*h/2,z+c*d/2]);
    for(const [a,b,c,d]of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]])this.quad(p[a],p[b],p[c],p[d],color,cell);
  }
  tube(a,b,r,color,sides=6,cell){
    const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),v=cross(axis,u);
    // Unroll each tube so a thin frame does not squeeze a whole scan onto each facet.
    const circumference=this.paint?2*Math.PI*r/.38:1,length=this.paint?Math.hypot(...sub(b,a))/.38:1;
    for(let i=0;i<sides;i++){
      const t=i*Math.PI*2/sides,next=(i+1)*Math.PI*2/sides,n=add(mul(u,Math.cos(t)),mul(v,Math.sin(t))),m=add(mul(u,Math.cos(next)),mul(v,Math.sin(next)));
      const p=add(a,mul(n,r)),q=add(a,mul(m,r)),s=add(b,mul(m,r)),t2=add(b,mul(n,r));
      const u0=i/sides*circumference,u1=(i+1)/sides*circumference;
      this.tri(p,q,s,color,[n,m,m],cell,[[u0,0],[u1,0],[u1,length]]);
      this.tri(p,s,t2,color,[n,m,n],cell,[[u0,0],[u1,length],[u0,length]]);
    }
  }
  // Sweep one continuous polygonal section through the bends of a metal tube.
  pipe(path,r,color,up=[0,1,0],sides=8){
    const rings=path.map((center,i)=>{
      const before=unit(sub(center,path[i-1]||center)),after=unit(sub(path[i+1]||center,center));
      const axis=unit(add(before,after)),u=unit(cross(axis,up)),v=cross(axis,u);
      return Array.from({length:sides},(_,j)=>{
        const angle=j*2*Math.PI/sides;
        return add(center,add(mul(u,r*Math.cos(angle)),mul(v,r*Math.sin(angle))));
      });
    });
    for(let i=1;i<rings.length;i++)for(let j=0;j<sides;j++){
      const a=rings[i-1],b=rings[i],k=(j+1)%sides;
      this.quad(a[j],a[k],b[k],b[j],color);
    }
  }
  ring(x,y,z,r,tube,color,segments=20,sides=5,cell=steel){
    const point=(theta,phi)=>[x+tube*Math.cos(phi),y+(r+tube*Math.sin(phi))*Math.cos(theta),z+(r+tube*Math.sin(phi))*Math.sin(theta)];
    const normal=(theta,phi)=>[Math.cos(phi),Math.sin(phi)*Math.cos(theta),Math.sin(phi)*Math.sin(theta)];
    for(let i=0;i<segments;i++)for(let j=0;j<sides;j++){
      const a=i*Math.PI*2/segments,b=(i+1)*Math.PI*2/segments,c=j*Math.PI*2/sides,d=(j+1)*Math.PI*2/sides;
      const u0=i/segments,u1=(i+1)/segments,v0=j/sides,v1=(j+1)/sides;
      this.tri(point(a,c),point(b,c),point(b,d),color,[normal(a,c),normal(b,c),normal(b,d)],cell,[[u0,v0],[u1,v0],[u1,v1]]);
      this.tri(point(a,c),point(b,d),point(a,d),color,[normal(a,c),normal(b,d),normal(a,d)],cell,[[u0,v0],[u1,v1],[u0,v1]]);
    }
  }
  data(){return {positions:new Float32Array(this.positions),normals:new Float32Array(this.normals),colors:new Float32Array(this.colors),uvs:new Float32Array(this.uvs)};}
}
function wheel(s,x,z,r=.205,tireRadius=.022){
  const y=r+.024;
  s.ring(x,y,z,r,tireRadius,RUBBER,20,5,rubber);
  for(const dx of [-.013,.013])s.ring(x+dx,y,z,r-.012,.007,0xbaa17c,20,4);
  s.ring(x,y,z,r-.031,.008,0xb4b8b2,20,4);
  s.tube([x-.035,y,z],[x+.035,y,z],.014,STEEL);
  for(let i=0;i<8;i++){const t=i*Math.PI/4;s.tube([x+(i%2?.016:-.016),y,z],[x,y+Math.cos(t)*(r-.035),z+Math.sin(t)*(r-.035)],.0028,0xadb4af,3);}
}
function basket(s,x,y,z,width=.34,depth=.27,height=.23,segments=16,courses=12){
  const point=(i,t,extra=0)=>{const angle=i*Math.PI*2/segments,scale=.72+t*.28;return [x+Math.cos(angle)*(width*.5*scale+extra),y+t*height,z+Math.sin(angle)*(depth*.5*scale+extra)];};
  for(let row=0;row<=courses;row++){
    const t=row/courses;
    for(let i=0;i<segments;i++){
      const a=point(i,t,(i%2?.0015:-.0015)*(row%2?1:-1)),b=point(i+1,t),half=height/courses*.38;
      if(row===courses)s.tube(a,b,.011,WICKER,4,wicker);
      else s.quad([a[0],a[1]-half,a[2]],[b[0],b[1]-half,b[2]],[b[0],b[1]+half,b[2]],[a[0],a[1]+half,a[2]],row%2?0xc5a16a:WICKER,wicker);
    }
  }
  for(let i=0;i<segments;i++)s.tube(point(i,0),point(i,1),.0048,i%3?WICKER:0x977143,4,wicker);
  // The bottom is also woven. No solid lid or cube hides the open interior.
  for(let i=-3;i<=3;i++){
    const f=i/4,span=Math.sqrt(1-f*f);
    s.tube([x-width*.36*span,y+.004,z+f*depth*.36],[x+width*.36*span,y+.004,z+f*depth*.36],.0045,0x9e7849,4,wicker);
    s.tube([x+f*width*.36,y+.008,z-depth*.36*span],[x+f*width*.36,y+.008,z+depth*.36*span],.0045,0xbe975e,4,wicker);
  }
}
export function wickerBasketSurface({x=0,y=0,z=0,width=.34,depth=.27,height=.23,segments=16,courses=12}={}){
  const surface=new Surface();basket(surface,x,y,z,width,depth,height,segments,courses);return surface.data();
}
// The crate's outer base sits on the rack deck; preserve the OBJ proportions.
export const CARGO_BIKE_CRATE=Object.freeze({x:0,y:.5625,z:-.57,...CARGO_CRATE_DIMENSIONS});
function saddle(s){
  const outline=[[-.065,-.34],[.065,-.34],[.085,-.28],[.035,-.12],[-.035,-.12],[-.085,-.28]];
  for(let i=0;i<outline.length;i++){
    const [x,z]=outline[i],[nx,nz]=outline[(i+1)%outline.length];
    s.tri([0,.695,-.25],[nx,.676,nz],[x,.676,z],LEATHER,null,rubber);
    s.quad([x,.65,z],[nx,.65,nz],[nx,.676,nz],[x,.676,z],0x352c26,rubber);
  }
}
function skateDeck(s,p){
  // Front is +Z. Each cross section gives z, half width, kick and chevron depth.
  // Cut the graphics into the grip itself so there are no coplanar decals.
  const grip=0x42454a,maple=0xffce8a,ivory=0xfff0c9;
  const sections=[
    [-.411,.027,.052],[-.404,.063,.049],[-.384,.095,.041],[-.35,.116,.027],
    [-.30,.126,.008],[-.26,.128,0],[-.16,.125,0],
    [-.113,.123,0,.074,ivory],[-.098,.123,0,.074],[-.077,.123,0,.074,'paint'],
    [-.009,.123,0,.074],[.012,.123,0,.074,'paint'],[.035,.123,0,.074],
    [.16,.125,0],[.26,.128,0],[.30,.127,.008,0,'paint'],[.341,.121,.025,0,ivory],
    [.354,.117,.031],[.394,.098,.050],[.421,.064,.063],[.431,.028,.068],
  ];
  const rows=sections.map(([z,half,kick,bend=0])=>[-1,-.92,-.45,0,.45,.92,1].map(t=>{
    const x=t*half,concave=.011*(x/.128)**2;
    return [x,.136+kick+concave,z+bend*(1-Math.abs(t))];
  }));
  const lower=([x,y,z],depth)=>[x,y-depth,z];
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<rows[i].length-1;j++){
    const a=rows[i][j],b=rows[i+1][j],c=rows[i+1][j+1],d=rows[i][j+1];
    const finish=j===0||j===rows[i].length-2?maple:sections[i][4]??grip;
    if(finish==='paint')p.quad(a,b,c,d,0xffffff);
    else s.quad(a,b,c,d,finish,finish===grip?rubber:wood);
    const bottom=sections[i][4]==='paint'?grip:sections[i][4];
    const face=bottom?s:p;
    face.quad(lower(d,.021),lower(c,.021),lower(b,.021),lower(a,.021),bottom??0xffffff,wood);
  }
  // Three exposed bands of laminated maple wrap continuously around both kicks.
  const rim=[...rows.map(row=>row[0]),...rows.at(-1).slice(1,-1),
    ...rows.map(row=>row.at(-1)).reverse(),...rows[0].slice(1,-1).reverse()];
  for(const [i,a] of rim.entries()){
    const b=rim[(i+1)%rim.length];
    for(const [top,base,tint] of [[0,.007,maple],[.007,.013,0x85452e],[.013,.021,0xedac64]])
      s.quad(lower(a,top),lower(a,base),lower(b,base),lower(b,top),tint,wood);
  }
}
function skateWheel(s,x,z,width){
  // Revolve the urethane tread, rounded shoulders, inset bearing and axle nut.
  const ivory=0xffefcb,r=.044,side=Math.sign(x),half=width/2,segments=12;
  const profile=[[-half,.015],[-half,.038],[-half+.006,r],[half-.006,r],
    [half,.038],[half,.025],[half,.019],[half-.003,.012],[half+.002,.008]];
  const colors=[ivory,ivory,0xdacdb2,ivory,ivory,0xe08344,0x3a4144,0xbec5c7];
  const point=([dx,radius],i)=>{
    const angle=side*i*2*Math.PI/segments;
    return [x+side*dx,r+radius*Math.cos(angle),z+radius*Math.sin(angle)];
  };
  for(let i=0;i<segments;i++){
    for(let j=0;j<colors.length;j++){
      const a=profile[j],b=profile[j+1];
      s.quad(point(a,i),point(a,i+1),point(b,i+1),point(b,i),colors[j]);
    }
    s.tri(point([-half,0],i),point(profile[0],i+1),point(profile[0],i),STEEL);
    s.tri(point([half+.002,0],i),point(profile.at(-1),i),point(profile.at(-1),i+1),STEEL);
  }
}
function skateTruck(s,z){
  const end=Math.sign(z),alloy=0xbfc7c7;
  s.box(0,.11,z,.084,.012,.098,STEEL);
  s.tube([-.145,.044,z],[.145,.044,z],.009,0x545c61,8);
  s.tube([-.118,.044,z],[.118,.044,z],.016,alloy,8);
  s.tube([0,.044,z],[0,.109,z+end*.032],.018,alloy);
  s.tube([0,.109,z-end*.034],[0,.038,z-end*.012],.012,STEEL);
  s.tube([0,.097,z-end*.030],[0,.067,z-end*.021],.021,0xd36d35,8,rubber);
  for(const x of [-.029,.029])for(const dz of [-.032,.032]){
    const bolt=(i,r)=>[x+r*Math.cos(i*Math.PI/3),.138,z+dz+r*Math.sin(i*Math.PI/3)];
    for(let i=0;i<6;i++)s.tri(bolt(0,0),bolt(i+1,.008),bolt(i,.008),alloy);
  }
}
function bicycle(s,p,cargo){
  const rear=[0,.229,-.43],bb=[0,.29,-.07],seat=[0,.60,-.20],head=[0,.64,.24],lowerHead=[0,.45,.29],front=[0,.229,.43];
  for(const [a,b]of [[rear,seat],[seat,bb],[bb,rear],[bb,lowerHead],[seat,head],[head,lowerHead]])p.tube(a,b,.018,0xffffff);
  if(!cargo)for(const side of [-.028,.028])p.tube([side,lowerHead[1],lowerHead[2]],[side,front[1],front[2]],.012,0xffffff);
  s.tube(seat,[0,.66,-.22],.011,STEEL);saddle(s);
  s.tube(head,[0,.78,.30],.012,STEEL);
  for(const sign of [-1,1]){
    s.tube([0,.78,.30],[sign*.17,.78,.28],.012,STEEL);
    s.tube([sign*.17,.78,.28],[sign*.21,.76,.21],.017,LEATHER,6,rubber);
    s.tube([sign*.05,.29,-.07],[sign*.09,.23,sign*.035-.07],.009,STEEL);
    s.box(sign*.11,.23,sign*.035-.07,.10,.025,.055,0x393f3a,rubber);
    s.tube([sign*.10,.28,-.42],[sign*.10,.55,-.44],.007,STEEL);
  }
  s.box(0,.55,cargo?CARGO_BIKE_CRATE.z:-.44,cargo?.54:.20,.025,cargo?.36:.30,STEEL);
  s.ring(.03,.29,-.07,.043,.006,0x969b91,14,4);
  s.tube([.032,.333,-.07],[.032,.246,-.43],.004,0x747975,4);
  s.tube([.032,.247,-.07],[.032,.213,-.43],.004,0x747975,4);
  if(cargo){
    for(const [x,z,width] of MOBILITY_GROUND_CONTACTS.bicicleta_carga)wheel(s,x,z,.205,width/2);
    p.tube([0,.29,-.07],[0,.29,-.82],.025,0xffffff);
    p.tube([-.20,.25,-.42],[-.22,.52,-.68],.019,0xffffff);p.tube([.20,.25,-.42],[.22,.52,-.68],.019,0xffffff);
    p.tube([-.22,.52,-.68],[.22,.52,-.68],.018,0xffffff);p.tube([-.22,.52,-.68],[-.22,.52,-.35],.016,0xffffff);p.tube([.22,.52,-.68],[.22,.52,-.35],.016,0xffffff);
    p.tube(lowerHead,[0,.27,.63],.02,0xffffff);
  }else{
    for(const [x,z,width] of MOBILITY_GROUND_CONTACTS.bicicleta)wheel(s,x,z,.205,width/2);
    // Short painted mudguards, following each wheel instead of squared bars.
    for(const z of [-.43,.43])for(let i=0;i<9;i++){
      const a=-1.1+i*2.2/9,b=-1.1+(i+1)*2.2/9;
      p.tube([0,.229+Math.cos(a)*.245,z+Math.sin(a)*.245],[0,.229+Math.cos(b)*.245,z+Math.sin(b)*.245],.015,0xffffff,5);
    }
  }
}
export function mobilityModelSurface(kind,style=0){
  const s=new Surface(),p=new Surface(true);
  if(kind==='bicicleta'||kind==='bicicleta_carga')bicycle(s,p,kind==='bicicleta_carga');
  else if(kind==='carrinho')wheelbarrow(s,p,style);
  else if(kind==='patinete'){
    for(const [x,z,width] of MOBILITY_GROUND_CONTACTS.patinete)wheel(s,x,z,.055,width/2);
    p.box(0,.12,0,.20,.035,.61,0xffffff);s.box(0,.141,-.02,.15,.009,.43,0x5d645c,rubber);
    p.tube([0,.09,.28],[0,.76,.27],.017,0xffffff);
    s.tube([-.20,.78,.27],[.20,.78,.27],.014,STEEL);
    for(const x of [-.175,.175])s.box(x,.78,.27,.085,.035,.04,LEATHER,rubber);
  }else if(kind==='skate'){
    skateDeck(s,p);
    for(const [x,z,width] of MOBILITY_GROUND_CONTACTS.skate){
      if(x>0)skateTruck(s,z);
      skateWheel(s,x,z,width);
    }
  }
  const model={fixed:s.data(),paint:p.data()};
  if(kind==='bicicleta_carga')model.cargo=cargoCrateSurface(CARGO_BIKE_CRATE);
  return model;
}
function surfaceGeometry(THREE,data){
  const geometry=new THREE.BufferGeometry();
  for(const [name,values,size]of [['position',data.positions,3],['normal',data.normals,3],['color',data.colors,3],['uv',data.uvs,2]]){
    geometry.setAttribute(name,new THREE.Float32BufferAttribute(values,size));
  }
  geometry.computeBoundingSphere();return geometry;
}
export {Surface as MobilitySurface,surfaceGeometry};
export function mobilityModelGeometry(THREE,kind,style=0){
  const surface=mobilityModelSurface(kind,style);
  const result={fixed:surfaceGeometry(THREE,surface.fixed),paint:surfaceGeometry(THREE,surface.paint)};
  if(surface.cargo)result.cargo=crateGeometry(THREE,CARGO_BIKE_CRATE);
  return result;
}
