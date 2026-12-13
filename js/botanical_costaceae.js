import {vegetationColor as rgb,foliageColor} from './vegetation_color.js';
import {lamina,ribbon,offset,mix,tone,stem,TAU} from './botanical_shapes.js';

// Dimensions in world units. Each bract row overlaps the next one.
const cane=(height,leaf,leafCount,blade,bractCount,spike,bloom,extra={})=>({
  kind:'zingiberale',height,leaf,leafCount,blade,bractCount,spike,bloom,...extra
});
export const COSTACEAE={
  // blade [length, half width], spike [length, radius, base, edge],
  // bloom [length, lip radius, corolla, throat, inclination].
  chamaecostus_congestiflorus:cane(.66,0x447953,7,[.26,.044],6,[.124,.031,0x477739,0x94b355],
    [.154,.078,0xfff8eb,0xffdc83,.29],{frill:true,openBracts:true,sheath:0x997f67}),
  costus_arabicus:cane(1.48,0x51834a,9,[.47,.128],10,[.32,.069,0x678344,0xabbb75],
    [.236,.11,0xfffdf5,0xeeb513,.51],{heart:.77,frill:true,variant:{basal:true}}),
  costus_guanaiensis:cane(2.19,0x69884e,12,[.74,.138],6,[.255,.114,0x7c9736,0xc3ce54],
    [.28,.157,0xffdfaf,0xffb824,.84],{stripe:true,appendage:true}),
  costus_lasius:cane(.98,0x6a9648,8,[.315,.066],6,[.171,.047,0xdb8120,0xffdb37],
    [.112,.038,0xffdc15,0xff9d05,.78],{spindle:true,sheath:0xa36331}),
  costus_scaber:cane(1.73,0x467b43,10,[.49,.103],9,[.32,.086,0xd52713,0xff7815],
    [.16,.048,0xff891b,0xffda12,.22],{straight:true}),
  canela_de_ema:cane(1.65,0x557f43,7,[.54,.105],7,[.33,.094,0xb30a2b,0xf63231],
    [.212,.042,0xf85c66,0xff9682,1.05],{variant:{bloom:[.2,.045,0xff876b,0xfda099,1.2]}}),
};

// Open on the dorsal side. The rim recurs underneath the throat. The hood
// above the opening and the labellum below share a narrow tubular base.
function costusFlower(b,s,base,angle){
  const [length,radius,petal,throat,pitch]=s.bloom;
  const white=rgb(petal),yellow=rgb(throat),red=rgb(0xd53624);
  const wide=s.frill||s.stripe,columns=b.mobile?8:wide?32:12;
  const axis=t=>offset(base,angle,length*t*Math.cos(pitch),length*(t*Math.sin(pitch)+.14*Math.sin(Math.PI*t)));
  ribbon(b,b.mobile?3:6,columns,2,t=>{
    const row=[],root=axis(t);
    for(let j=0;j<=columns;j++){
      const phi=(j/columns-.5)*(TAU-(wide?.83:.38)*t),d=Math.cos(phi);
      const ripple=wide?Math.cos(phi*12)*t**6*.078:0;
      const r=radius*(.2+.24*t+.56*t**3+ripple);
      const lip=r*d,overhang=(wide?.65:.23)*lip*t*t;
      const p=offset(root,angle,overhang*Math.cos(pitch)+lip*Math.sin(pitch),
        overhang*Math.sin(pitch)-lip*Math.cos(pitch)-r*.23*t*t,r*Math.sin(phi));
      let c=mix(white,yellow,Math.max(0,d)**6*(1-.6*t));
      if(s.stripe&&d<.91)c=mix(c,red,(j%2?.35:.96)*Math.min(1,t*2));
      row.push({p,c:tone(c,.76+.34*t),uv:[j/columns,t],bend:0});
    }
    return row;
  });
  // Fertile stamen over the throat, tucked inside the hood.
  const center=offset(axis(.58),angle,0,radius*.17);
  b.ellipsoid(center,[radius*.3,radius*.37,radius*.29],mix(yellow,white,.38),2,b.mobile?4:7,3);
  lamina(b,base,angle,length*.91,radius*.49,pitch+.09,white,{arch:.18,fold:.68,part:2,segments:5,bend:0});
}

function costusSpike(b,s,base){
  const [length,radius,baseColor,rim]=s.spike,dark=rgb(baseColor),light=rgb(rim);
  const point=t=>offset(base,1.12,t*length*.085,t*length);
  const count=s.bractCount*(s.openBracts?2:3),pitch=s.openBracts?2.7:2.4;
  const width=t=>radius*(.34+.66*Math.sin(Math.PI*t)**(s.spindle?.9:.43))*(1.12-.28*t);
  // The inner axis remains visible only in the gaps between adjacent bracts.
  for(let i=0;i<5;i++)b.tube(point(i/5),point((i+1)/5),width(i/5)*.89,width((i+1)/5)*.89,dark,b.mobile?4:5,false,2);
  for(let i=0;i<count;i++){
    const t=i/count*.88,a=i*pitch,top=Math.min(1,t+(s.openBracts?.26:.21));
    const size=width(t),tip=point(top),columns=b.mobile?2:4;
    ribbon(b,b.mobile?2:4,columns,2,u=>{
      const v=t+(top-t)*u,w=(1-u**(s.openBracts?1.1:2))**.54;
      const r=width(v)*(.86+.32*Math.sin(Math.PI*u))+(s.openBracts||s.appendage?size*.38*u:0);
      const row=[];
      for(let j=0;j<=columns;j++){
        const side=j*2/columns-1;
        row.push({p:offset(point(v),a+side*w*(s.openBracts?.58:1.03),r),
          c:mix(dark,light,u**1.5),uv:[j/columns,u],bend:0});
      }
      return row;
    });
    if(s.appendage)lamina(b,offset(tip,a,width(top)*.86+size*.38),a,size*.83,size*.5,.34+1.1*t,light,{part:2,arch:.29,segments:4,bend:0});
  }
  costusFlower(b,s,point(s.straight?.62:.73),s.straight?2.43:s.frill?1.82:1.07);
}

export function buildCostus(b,s){
  const [length,width]=s.blade,green=foliageColor(s.leaf),sheath=s.sheath?rgb(s.sheath):tone(green,.81);
  const main=s.height-s.spike[0],radius=length*.044;
  for(let shoot=0;shoot<(s.straight||s.appendage?3:2);shoot++){
    const azimuth=shoot*2.38+.39,scale=shoot?.64+.2*b.random():1;
    const firstLeaf=azimuth+(s.spindle?.72:s.straight?1.5:s.heart?2.21:.2)+.55*b.random();
    const foot=offset([0,0,0],azimuth,shoot?main*.1:0),height=main*scale;
    const count=shoot?Math.ceil(s.leafCount*.68):s.leafCount;
    let node=foot;
    for(let leaf=0;leaf<count;leaf++){
      const t=leaf/(count-1),y=.19+.81*(1-(1-t)**1.32);
      const angle=firstLeaf+leaf*(s.spindle?1.25:1.01),factor=(.58+.65*t)*Math.sqrt(scale);
      const bend=height*(s.straight?.018:.038);
      const p=offset(offset(foot,azimuth,y*height*(shoot?.32:.12),height*y),angle,bend*Math.sin(Math.PI*y));
      stem(b,[node,p],radius*(1.06-.38*t),radius*(1.02-.39*t),mix(sheath,green,.48));
      const attach=offset(p,angle,radius*1.37,radius*.76);
      stem(b,[mix(node,p,.79),p,attach],radius*(1.17-.43*t),radius*.33,sheath);
      lamina(b,attach,angle,length*factor,width*factor*1.17,-.59+.74*t+.23*b.random(),tone(green,.81+.34*t),{
        skew:s.heart?.28:-.1,heart:s.heart,shape:s.openBracts?.9:.61,twist:.32,arch:.19,
        vein:tone(green,1.52),ripple:s.appendage?.09:.035,segments:7
      });
      node=p;
    }
    if(!shoot&&!s.basal)costusSpike(b,s,node);
  }
  if(s.basal){
    const foot=offset([0,0,0],1.5,.21),base=offset(foot,1.5,.09,.18);
    stem(b,[foot,base],radius,radius*.8,sheath,2);
    costusSpike(b,s,base);
  }
}
