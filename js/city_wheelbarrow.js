import {outdoorPropCell} from './outdoor_prop_materials.js';

const rubber=outdoorPropCell('rubber'),paint=0xffffff,steel=0xd1d9de,iron=0x30383e;
const radius=.165,axleZ=.45,halfTire=.045;
export const WHEELBARROW_CONTACT=[0,axleZ,2*halfTire];
// At rest both feet touch the ground. Raise the handles about the axle to
// meet the palms of the empurrar_carrinho pose, keeping the wheel planted.
export const WHEELBARROW_BEHIND=.88;
const gripRise=.552-radius,gripReach=axleZ+.608,arm=Math.hypot(gripRise,gripReach);
const restAngle=Math.atan2(gripRise,gripReach);
export function wheelbarrowPose(heightScale=1,groundRise=0,size=1,out={}){
  const lift=(.638*heightScale*size-groundRise-radius)/arm;
  const slope=Math.atan2(-groundRise,axleZ+WHEELBARROW_BEHIND);
  const reach=Math.asin(Math.min(1,Math.max(-1,lift)))-restAngle;
  const tilt=Math.max(slope+.02,Math.min(slope+.36,reach));
  const sin=Math.sin(tilt),cos=Math.cos(tilt);
  out.tilt=tilt;
  out.lift=radius*(1-cos)+axleZ*sin;
  out.forward=axleZ*(1-cos)-radius*sin;
  // The palms extend .306 in front of the body. Tilting the handles also
  // brings them closer to the axle, particularly when pushing downhill.
  out.behind=gripReach*cos-gripRise*sin-axleZ+.306*size;
  return out;
}

// Half-width, front and rear overhang, corner radius, and height of the lip.
const styles=[
  {width:.319,front:.54,rear:.282,corner:.124,height:.483,frame:iron,hub:0xc13a37,grip:0xe13d3a},
  {width:.292,front:.513,rear:.263,corner:.079,height:.543,frame:steel,hub:steel,grip:0x2858de},
  {width:.26,front:.577,rear:.284,corner:.178,height:.505,frame:paint,hub:0x343c41,grip:0x34393f},
];
export function wheelbarrowStyle(vehicle){
  return vehicle.good==='carrinho'&&Number.isSafeInteger(vehicle.id)?Math.abs(vehicle.id)%styles.length:0;
}

function tray(s,p,style){
  // Each contour follows the stamping from the underside, over the rolled
  // rim and back down the inside. The front flares out over the tire.
  const contour=(height,width,front,rear,corner)=>{
    const points=[];
    for(const [x,z,start] of [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]]){
      const r=z>0?corner:corner*.7,w=z>0?width:width*.91;
      for(let i=0;i<=4;i++){
        const angle=(start+i/4)*Math.PI/2;
        points.push([x*(w-r)+r*Math.cos(angle),height,z*((z>0?front:rear)-r)+r*Math.sin(angle)]);
      }
    }
    return points;
  };
  const {width,front,rear,corner,height}=style;
  const shoulder=(extra,dy)=>contour(height+dy,width+extra,front+extra,rear+extra,corner+extra);
  const rings=[
    contour(.303,.172,.238,.146,.068),contour(.314,.197,.268,.166,.084),
    shoulder(-.016,-.038),shoulder(0,-.014),shoulder(.012,-.012),
    shoulder(.016,-.005),shoulder(.011,.001),shoulder(0,.001),shoulder(-.008,-.006),
    shoulder(-.026,-.033),contour(.325,.19,.26,.159,.08),contour(.314,.168,.23,.14,.066),
  ];
  for(let i=0;i<rings[0].length;i++){
    const next=(i+1)%rings[0].length;
    for(let row=1;row<rings.length;row++){
      const a=rings[row-1],b=rings[row];
      p.quad(a[i],b[i],b[next],a[next],paint);
    }
    p.tri([0,.303,0],rings[0][i],rings[0][next],paint);
    p.tri([0,.314,0],rings.at(-1)[next],rings.at(-1)[i],paint);
  }
  for(const side of [-1,1])for(const z of [-.095,.173]){
    const x=side*(z<0?.133:.106);
    const bolt=(i,r,y)=>[x+r*Math.cos(i*Math.PI/3),y,z+r*Math.sin(i*Math.PI/3)];
    for(let i=0;i<6;i++){
      s.quad(bolt(i,.013,.314),bolt(i,.008,.319),bolt(i+1,.008,.319),bolt(i+1,.013,.314),0x89939b);
      s.tri([x,.319,z],bolt(i+1,.008,.319),bolt(i,.008,.319),steel);
    }
  }
}

function wheel(s,hub){
  const segments=24;
  const point=(x,r,i)=>{
    const a=i*2*Math.PI/segments;
    return [x,radius+r*Math.cos(a),axleZ+r*Math.sin(a)];
  };
  // Revolve the flat tread and both sidewalls, then dish the stamped rim.
  const tread=[[-.023,.096],[-.039,.111],[-halfTire,.135],[-.036,.156],[-.023,.161],
    [.023,.161],[.036,.156],[halfTire,.135],[.039,.111],[.023,.096]];
  const rim=[[.023,.098],[.03,.094],[.029,.087],[.018,.078],[.018,.052],[.032,.031],[.042,.025]];
  for(let i=0;i<segments;i++){
    for(let j=1;j<tread.length;j++){
      const a=tread[j-1],b=tread[j];
      s.quad(point(...a,i),point(...a,i+1),point(...b,i+1),point(...b,i),j===5?0x181b20:0x292c32,rubber);
    }
    for(const side of [-1,1]){
      // Chevron tread blocks straddle the center line, flush at the shoulders.
      const x=side*.028,u=i+.25;
      const a=point(0,.163,u),b=point(0,.163,u+.62);
      const c=point(x,radius,i+.62),d=point(x,radius,i);
      const foot=point(x,.157,i),heel=point(x,.157,i+.62);
      const block=(a,b,c,d,tint)=>side>0?s.quad(a,b,c,d,tint,rubber):s.quad(d,c,b,a,tint,rubber);
      block(a,b,c,d,0x393e44);
      block(a,point(0,.159,u),foot,d,0x26292d);
      block(c,heel,point(0,.159,u+.62),b,0x26292d);
      block(d,foot,heel,c,0x303338);
      const at=([x,r],t)=>point(side*x,r,t*side);
      for(let j=1;j<rim.length;j++){
        const a=rim[j-1],b=rim[j];
        s.quad(at(a,i),at(a,i+1),at(b,i+1),at(b,i),hub);
      }
      s.tri(at([.042,0],i),at(rim.at(-1),i),at(rim.at(-1),i+1),iron);
      // The darker recesses lie between the hub boss and the outer bead.
      if(i%2===0){
        const [x,y,z]=at([.0185,.066],i);
        const inset=k=>[x,y+.009*Math.cos(k*Math.PI/3),z+side*.009*Math.sin(k*Math.PI/3)];
        for(let k=1;k<5;k++)s.tri(inset(0),inset(k),inset(k+1),0x21282e);
      }
    }
  }
  s.tube([-.092,radius,axleZ],[.092,radius,axleZ],.014,iron,8);
  for(const side of [-1,1]){
    s.tube([side*.078,radius,axleZ],[side*.094,radius,axleZ],.019,steel,6);
    for(let i=0;i<6;i++)s.tri(point(side*.094,0,i),point(side*.094,.019,side*4*i),point(side*.094,.019,side*4*(i+1)),0x97a2a9);
  }
}

function chassis(s,p,style){
  const {frame,grip,front,height}=style,rails=frame===paint?p:s;
  const leg=frame===paint?steel:frame;
  // Both shafts are one bent tube, including the U-shaped wheel guard.
  const shaft=[
    [.208,.537,-.538],[.205,.524,-.492],[.2,.508,-.458],[.169,.329,-.225],
    [.155,.302,-.186],[.145,.288,-.152],[.106,.288,.177],[.1,.28,.214],
    [.09,.261,.244],[.07,.174,.394],[.068,radius,axleZ],[.068,radius,.589],
  ];
  const path=shaft.map(([x,y,z])=>[-x,y,z]);
  for(let i=1;i<8;i++)path.push([-.068*Math.cos(i*Math.PI/8),radius,.589+.068*Math.sin(i*Math.PI/8)]);
  rails.pipe(path.concat(shaft.reverse()),.016,frame);
  for(const side of [-1,1]){
    const x=side*.208;
    // Closed rubber handles with a raised collar at either end.
    const section=(i,y,z,r)=>[x+r*Math.cos(i*Math.PI/4),y+r*Math.sin(i*Math.PI/4),z];
    const sleeve=[[.535,-.532,.024],[.537,-.544,.024],[.539,-.546,.021],
      [.566,-.672,.021],[.567,-.678,.023],[.569,-.686,.02]];
    for(let i=0;i<8;i++){
      for(let j=1;j<sleeve.length;j++){
        const a=sleeve[j-1],b=sleeve[j];
        s.quad(section(i,...a),section(i,...b),section(i+1,...b),section(i+1,...a),grip,rubber);
      }
      s.tri([x,.535,-.532],section(i,...sleeve[0]),section(i+1,...sleeve[0]),grip,null,rubber);
      s.tri([x,.569,-.686],section(i+1,...sleeve.at(-1)),section(i,...sleeve.at(-1)),grip,null,rubber);
    }
    s.pipe([[.142,.288,-.135],[.154,.267,-.149],[.175,.061,-.18],[.175,.026,-.17],
      [.175,.012,-.148],[.175,.012,-.115],[.171,.023,-.086],[.109,.286,.166]].map(([a,y,z])=>[side*a,y,z]),.012,leg,[1,0,0]);
    s.tube([side*.068,radius,axleZ],[side*.102,height-.019,front-.01],.01,leg,6);
  }
  s.box(0,.17,-.163,.33,.035,.011,leg);
}

export function wheelbarrow(s,p,index){
  const style=styles[index];
  tray(s,p,style);
  wheel(s,style.hub);
  chassis(s,p,style);
  // Use a clean panel between the vertical rust streaks in the shared scan.
  for(let i=0;i<p.uvs.length;i+=2){
    p.uvs[i]=.488+p.uvs[i]*.012;
    p.uvs[i+1]=.74+p.uvs[i+1]*.13;
  }
}
