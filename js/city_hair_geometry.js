import {isHairStyle} from './city_hair.js';

const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const length=Math.hypot(...a);if(!(length>1e-10))throw Error('Referencial da cabeça degenerado');return mul(a,1/length);};
const vector=a=>({x:a[0],y:a[1],z:a[2]});
// Face order is shared, but OBJ exporters rotate corners and flip quad diagonals.
// Intersections of anatomical face pairs identify the same vertex in every pose.
// Left/right and jaw landmarks distinguish head twist from the body's heading.
const HEAD_LANDMARKS=Object.freeze([
  [[17],[19],[140],[142]],[[17,18],[19],[20,21]],[[140,141],[142],[143,144]],
  [[24,25],[28,29],[31,32]],[[147,148],[151,152],[154,155]],
  [[15,16],[17,18],[138,139],[140,141]],[[19],[20,21],[142],[143,144]],
].map(groups=>Object.freeze(groups.map(Object.freeze))));
const REFERENCE_WIDTH=.15952448546886444;
const REFERENCE_HEIGHT=.261074423789978;
const REFERENCE_DEPTH=.22163298353552818;

export function citizenHairFrame(data,morphVertex=null){
  if(data.positions?.length!==246*9)throw Error('Topologia incompatível com o cabelo');
  const p=data.positions;
  const landmarks=HEAD_LANDMARKS.map(groups=>{
    for(const first of groups[0])for(let corner=0;corner<3;corner++){
      const offset=first*9+corner*3,point=Array.from(p.slice(offset,offset+3));
      if(groups.every(faces=>faces.some(face=>{
        for(let i=face*9;i<face*9+9;i+=3)if(point[0]===p[i]&&point[1]===p[i+1]&&point[2]===p[i+2])return true;
        return false;
      })))return point;
    }
    throw Error('Modelo sem vértice anatômico compartilhado no cabelo');
  });
  const morphDeltas=landmarks.map(point=>morphVertex?Array.from(morphVertex(point)):[0,0,0]);
  return {...frameFromLandmarks(landmarks),landmarks,morphDeltas};
}

function frameFromLandmarks([crown,left,right,lowerLeft,lowerRight,front,back]){
  const lower=mul(add(lowerLeft,lowerRight),.5),vertical=sub(crown,lower),up=unit(vertical);
  const lateral=sub(right,left),rightAxis=unit(sub(lateral,mul(up,dot(lateral,up))));
  const forward=unit(cross(rightAxis,up)),orthogonalUp=unit(cross(forward,rightAxis));
  return {position:vector(crown),right:vector(rightAxis),up:vector(orthogonalUp),forward:vector(forward),scale:{
    x:dot(lateral,rightAxis)/REFERENCE_WIDTH,
    y:Math.hypot(...vertical)/REFERENCE_HEIGHT,
    z:Math.abs(dot(sub(front,back),forward))/REFERENCE_DEPTH,
  }};
}

/** Rebuild only seven landmarks when body weight changes; no posed geometry is retained. */
export function hairFrameAtWeight(frame,fat=0){
  if(!Number.isFinite(fat)||!fat)return frame;
  const points=frame.landmarks.map((point,i)=>add(point,mul(frame.morphDeltas[i],fat)));
  return frameFromLandmarks(points);
}

const surfaces=new Map();
/** Geometry uses bind-pose OBJ units, with the crown at zero and the face toward +Z. */
export function hairSurface(style,{covered=false}={}){
  if(!isHairStyle(style))throw Error(`Corte desconhecido: ${style}`);
  const key=`${style}:${covered?1:0}`;
  if(surfaces.has(key))return surfaces.get(key);
  const positions=[],normals=[];
  const tri=(a,b,c)=>{
    const normal=cross(sub(b,a),sub(c,a)),length=Math.hypot(...normal);
    if(length<1e-12)return;
    for(const point of [a,b,c]){positions.push(...point);normals.push(...mul(normal,1/length));}
  };
  const ellipsoid=(center,radii,{slices=12,rings=5,end=()=>Math.PI,warp=null,start=0}={})=>{
    const point=(row,column)=>{
      const angle=column*Math.PI*2/slices,theta=start+(end(angle)-start)*row/rings;
      const p=[center[0]+Math.sin(theta)*Math.cos(angle)*radii[0],center[1]+Math.cos(theta)*radii[1],center[2]+Math.sin(theta)*Math.sin(angle)*radii[2]];
      return warp?warp(p,theta,angle):p;
    };
    for(let row=0;row<rings;row++)for(let column=0;column<slices;column++){
      const a=point(row,column),b=point(row+1,column),c=point(row+1,column+1),d=point(row,column+1);
      tri(a,c,b);tri(a,d,c);
    }
  };
  const cap=(rx=.105,ry=.145,rz=.125,cy=-.13,warp=null)=>ellipsoid([0,cy,.009],[rx,ry,rz],{
    slices:16,rings:5,end:angle=>1.50-.49*Math.max(0,Math.sin(angle))+.33*Math.max(0,-Math.sin(angle)),warp,
  });
  const curls=(count,rx,rz,height,radius)=>{
    for(let i=0;i<count;i++){
      const angle=i*Math.PI*2/count,front=Math.max(0,Math.sin(angle));
      ellipsoid([Math.cos(angle)*rx,height+front*.035,Math.sin(angle)*rz+.005],[radius,radius*.9,radius],{slices:7,rings:4});
    }
    for(const [x,z]of [[-.045,0],[.045,0],[0,.055],[0,-.055]])ellipsoid([x,height+.09,z],[radius,radius*.85,radius],{slices:7,rings:4});
  };
  if(covered){
    // Compact side/back strips stay below a hat brim. Front remains open.
    const slices=14,backLength=['mullet','chanel','jheri-curl'].includes(style)?.27:.20;
    for(let i=0;i<slices;i++){
      const angle=.18+(Math.PI*2-.36)*i/slices,next=.18+(Math.PI*2-.36)*(i+1)/slices;
      const point=(a,bottom)=>{
        const nearFront=Math.max(0,Math.sin(a));
        return [Math.cos(a)*.105,bottom?-(backLength-.095*nearFront):-.095-.035*nearFront,.005+Math.sin(a)*.12];
      };
      if(Math.sin((angle+next)/2)>.7)continue;
      const a=point(angle,false),b=point(angle,true),c=point(next,true),d=point(next,false);
      tri(a,c,b);tri(a,d,c);
    }
  }else if(style==='raspado'){
    cap(.102,.139,.128,-.127);
  }else if(style==='social'){
    cap(.111,.178,.132,-.128,(p,theta)=>[p[0]-.017*Math.max(0,Math.cos(theta)),p[1],p[2]]);
    for(const [x,height,width]of [[-.056,.035,.026],[-.019,.047,.025],[.048,.024,.027]])ellipsoid([x,height,.014],[width,.024,.095],{slices:8,rings:3});
  }else if(style==='penteado-tras'){
    cap(.111,.174,.137,-.125,(p,theta,angle)=>[p[0],p[1]+.035*Math.max(0,Math.sin(angle))*Math.max(0,Math.cos(theta)),p[2]-.025*Math.max(0,Math.cos(theta))]);
    for(let i=-2;i<=2;i++)ellipsoid([i*.036,.033,-.018],[.019,.026,.12],{slices:8,rings:3});
  }else if(style==='cacheado-curto'){
    cap(.115,.173,.14,-.127);
    curls(10,.091,.10,-.042,.038);
  }else if(style==='afro-curto'){
    cap(.139,.194,.15,-.115);
    curls(12,.111,.119,-.025,.038);
  }else if(style==='black-power'){
    // Round the side/back silhouette while keeping the forehead open. The
    // crown clusters protrude above the base instead of disappearing inside it.
    ellipsoid([0,-.089,.009],[.185,.20,.192],{slices:16,rings:7,end:angle=>2.08-1.02*Math.max(0,Math.sin(angle))});
    curls(14,.151,.151,.005,.049);
  }else if(style==='flat-top'){
    cap(.104,.139,.121,-.127);
    const slices=12,top=.12,bottom=-.09;
    for(let i=0;i<slices;i++){
      const angle=i*Math.PI*2/slices,next=(i+1)*Math.PI*2/slices;
      const point=(a,y,r)=>[Math.cos(a)*r,y,.006+Math.sin(a)*r];
      const a=point(angle,bottom,.098),b=point(next,bottom,.098),c=point(next,top,.119),d=point(angle,top,.119);
      tri(a,c,b);tri(a,d,c);tri(d,[0,top,.006],c);
    }
  }else if(style==='jheri-curl'){
    cap(.137,.193,.15,-.11);
    curls(12,.112,.124,-.035,.042);
    for(let i=0;i<7;i++){const angle=Math.PI+Math.PI*i/6;ellipsoid([Math.cos(angle)*.115,-.177,.009+Math.sin(angle)*.12],[.037,.067,.035],{slices:7,rings:4});}
  }else if(style==='mullet'){
    cap(.112,.184,.138,-.124);
    ellipsoid([0,-.222,-.095],[.096,.136,.062],{slices:12,rings:5});
    ellipsoid([0,.029,.048],[.086,.048,.103],{slices:10,rings:4});
  }else if(style==='surfista'){
    cap(.126,.188,.145,-.124);
    for(let i=-2;i<=2;i++)ellipsoid([i*.039,-.068-Math.abs(i)*.016,.104],[.028,.078,.039],{slices:7,rings:3,warp:p=>[p[0]+(p[1]+.07)*.35,p[1],p[2]]});
    ellipsoid([-.065,.035,-.013],[.07,.035,.12],{slices:8,rings:4});
  }else if(style==='chanel'){
    cap(.126,.175,.145,-.116);
    const slices=16;
    for(let i=0;i<slices;i++){
      const angle=i*Math.PI*2/slices,next=(i+1)*Math.PI*2/slices;
      if(Math.sin((angle+next)/2)>.68)continue;
      const point=(a,bottom)=>[Math.cos(a)*(bottom?.139:.125),bottom?-.285:-.11,.007+Math.sin(a)*(bottom?.14:.142)];
      const a=point(angle,false),b=point(angle,true),c=point(next,true),d=point(next,false);
      tri(a,c,b);tri(a,d,c);
    }
    ellipsoid([0,-.051,.113],[.113,.042,.033],{slices:12,rings:3});
  }else if(style==='coque'){
    cap(.107,.151,.128,-.128);
    ellipsoid([0,-.051,-.139],[.074,.072,.071],{slices:10,rings:5});
  }
  const result={positions:new Float32Array(positions),normals:new Float32Array(normals)};
  surfaces.set(key,result);
  return result;
}
