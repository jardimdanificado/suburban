import {cargoCrateSurface,crateGeometry,CARGO_CRATE_DIMENSIONS} from './city_cargo_crate.js';
import {outdoorPropCell} from './outdoor_prop_materials.js';

export {cargoCrateSurface} from './city_cargo_crate.js';

// Contact dimensions match the wheels built by city_mobility_models.js.
export const MOBILITY_GROUND_CONTACTS = {
  bicicleta: [[0,-.43,.044],[0,.43,.044]],
  bicicleta_carga: [[0,-.43,.044],[0,.63,.044]],
  carrinho: [[-.24,.22,.044],[.24,.22,.044]],
  patinete: [[0,-.28,.044],[0,.28,.044]],
  skate: [[-.14,-.22,.038],[.14,-.22,.038],[-.14,.22,.038],[.14,.22,.038]],
  patins: [-.13,.13].flatMap(x=>[-.046,.046].flatMap(dx=>[-.075,.075].map(z=>[x+dx,z,.028]))),
};

const WOOD=0x986c43,WICKER=0xb88d58,STEEL=0x6b7475,RUBBER=0x292d2c,LEATHER=0x49392e;
const linear=c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;};
const rgb=hex=>[linear(hex>>>16&255),linear(hex>>>8&255),linear(hex&255)];
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,n)=>a.map(v=>v*n);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>mul(a,1/(Math.hypot(...a)||1));
const steel=outdoorPropCell('metal'),wood=outdoorPropCell('wood'),rubber=outdoorPropCell('rubber');
const wicker=outdoorPropCell('burlap'),cloth=outdoorPropCell('cloth');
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
function woodenCrate(s,x,y,z,w,d,h){
  for(let i=0;i<5;i++)s.box(x+(i-2)*w/5,y,z,w/5-.007,.032,d,i%2?0x9c7046:0xad8051,wood);
  for(let course=0;course<3;course++){
    const cy=y+.045+course*(h-.04)/3,ch=(h-.04)/3-.008;
    for(const sign of [-1,1]){s.box(x+sign*(w/2-.014),cy,z,.028,ch,d,course%2?WOOD:0xac7f50,wood);s.box(x,cy,z+sign*(d/2-.014),w,ch,.028,course%2?0xa27548:0xb18b5b,wood);}
  }
  for(const dx of [-1,1])for(const dz of [-1,1]){
    s.box(x+dx*(w/2-.025),y+h*.48,z+dz*(d/2-.025),.035,h,.035,0x654a35,wood);
    s.box(x+dx*(w/2+.002),y+h*.48,z+dz*(d/2-.04),.009,h*.86,.032,0x4c5654);
  }
}
function saddle(s){
  const outline=[[-.065,-.34],[.065,-.34],[.085,-.28],[.035,-.12],[-.035,-.12],[-.085,-.28]];
  for(let i=0;i<outline.length;i++){
    const [x,z]=outline[i],[nx,nz]=outline[(i+1)%outline.length];
    s.tri([0,.695,-.25],[nx,.676,nz],[x,.676,z],LEATHER,null,rubber);
    s.quad([x,.65,z],[nx,.65,nz],[nx,.676,nz],[x,.676,z],0x352c26,rubber);
  }
}
function skateDeck(s,y,width,depth,thickness,color){
  const points=[];
  for(let end=0;end<2;end++)for(let i=0;i<=6;i++){
    const angle=end*Math.PI+i*Math.PI/6,x=Math.cos(angle)*width/2,z=(end?-1:1)*(depth-width)/2+Math.sin(angle)*width/2;
    points.push([x,y+Math.max(0,(Math.abs(z)-depth*.28)/depth)*.11,z]);
  }
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length],bottomA=[a[0],a[1]-thickness,a[2]],bottomB=[b[0],b[1]-thickness,b[2]];
    s.tri([0,y,0],b,a,color,null,wood);s.tri([0,y-thickness,0],bottomA,bottomB,color,null,wood);s.quad(a,b,bottomB,bottomA,color,wood);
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
    basket(s,0,.64,.48);
    for(const dx of [-.065,.065]){
      s.tube([dx,.58,.34],[dx,.67,.39],.007,STEEL);
      s.box(dx,.76,.356,.018,.08,.009,0x6c5038,rubber);
    }
    // Short painted mudguards, following each wheel instead of squared bars.
    for(const z of [-.43,.43])for(let i=0;i<9;i++){
      const a=-1.1+i*2.2/9,b=-1.1+(i+1)*2.2/9;
      p.tube([0,.229+Math.cos(a)*.245,z+Math.sin(a)*.245],[0,.229+Math.cos(b)*.245,z+Math.sin(b)*.245],.015,0xffffff,5);
    }
  }
}
function rollerSkate(s,p,x){
  s.box(x,.082,0,.105,.016,.24,0x3b3532,rubber);
  for(const z of [-.075,.075]){
    s.tube([x-.048,.042,z],[x+.048,.042,z],.008,STEEL,6);
    s.tube([x,.080,z],[x,.042,z],.010,STEEL,5);
    for(const dx of [-.046,.046]){
      s.ring(x+dx,.042,z,.026,.014,RUBBER,14,5,rubber);
      s.ring(x+dx,.042,z,.012,.006,0xd6a86e,10,4);
    }
  }
  s.box(x,.045,.124,.034,.024,.024,0xd45b4a,rubber);
  p.box(x,.128,.01,.096,.076,.22,0xffffff);
  p.box(x,.215,-.042,.092,.125,.108,0xffffff);
  s.box(x,.282,-.042,.098,.020,.114,LEATHER,rubber);
  s.box(x,.182,.045,.052,.11,.024,0xede4d3,cloth);
  for(let i=0;i<4;i++)s.box(x,.225-i*.024,.068-i*.014,.066,.009,.014,0xd2c4a4,cloth);
  s.box(x,.116,.116,.092,.048,.026,0xede4d3,cloth);
}
export function mobilityModelSurface(kind){
  const s=new Surface(),p=new Surface(true);
  if(kind==='bicicleta'||kind==='bicicleta_carga')bicycle(s,p,kind==='bicicleta_carga');
  else if(kind==='carrinho'){
    for(const [x,z,width] of MOBILITY_GROUND_CONTACTS.carrinho)wheel(s,x,z,.14,width/2);
    woodenCrate(s,0,.30,.20,.44,.58,.24);
    for(const x of [-.21,.21]){
      p.tube([x,.24,.44],[x,.63,-.52],.020,0xffffff,6);
      s.tube([x,.63,-.52],[x,.65,-.64],.024,LEATHER,6,rubber);
      p.tube([x,.31,-.08],[x,.035,-.14],.016,0xffffff,5);
    }
    p.tube([-.24,.164,.22],[.24,.164,.22],.020,0xffffff);
  }else if(kind==='patinete'){
    for(const [x,z,width] of MOBILITY_GROUND_CONTACTS.patinete)wheel(s,x,z,.055,width/2);
    p.box(0,.12,0,.20,.035,.61,0xffffff);s.box(0,.141,-.02,.15,.009,.43,0x5d645c,rubber);
    p.tube([0,.09,.28],[0,.76,.27],.017,0xffffff);
    s.tube([-.20,.78,.27],[.20,.78,.27],.014,STEEL);
    for(const x of [-.175,.175])s.box(x,.78,.27,.085,.035,.04,LEATHER,rubber);
    basket(s,0,.48,.35,.22,.17,.17,12,8);
  }else if(kind==='skate'){
    skateDeck(s,.13,.25,.66,.035,0xb68a55);skateDeck(p,.136,.225,.625,.006,0xffffff);
    for(const z of [-.22,.22])s.tube([-.13,.067,z],[.13,.067,z],.015,STEEL);
    for(const [x,z,width] of MOBILITY_GROUND_CONTACTS.skate)s.ring(x,.052,z,.031,width/2,0xceae7d,12,5,rubber);
  }else{
    for(const x of [-.13,.13])rollerSkate(s,p,x);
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
export function patinsSkateGeometry(THREE){
  const s=new Surface(),p=new Surface(true);
  rollerSkate(s,p,0);
  return {fixed:surfaceGeometry(THREE,s.data()),paint:surfaceGeometry(THREE,p.data())};
}
export function mobilityModelGeometry(THREE,kind){
  const surface=mobilityModelSurface(kind);
  const result={fixed:surfaceGeometry(THREE,surface.fixed),paint:surfaceGeometry(THREE,surface.paint)};
  if(surface.cargo)result.cargo=crateGeometry(THREE,CARGO_BIKE_CRATE);
  return result;
}
