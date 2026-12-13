import {vegetationColor as rgb,foliageColor} from './vegetation_color.js';
import {lamina,ribbon,offset,mix,tone,stem} from './botanical_shapes.js';

// Dimensions are in scene units.
// The peduncle, rachis, keeled bracts and protruding flowers are separate.
const heliconia=(height,leaf,blade,bract,options={})=>({
  kind:'heliconia',height,leaf,blade,bract,axis:0xbb2931,petiole:0x769850,...options
});
export const HELICONIAS={
  // blade = [length, half-width, petiole length], bract = [count, spacing,
  // length, depth, pitch, basal colour, distal colour, margin, sepal colour].
  heliconia_bihai:heliconia(2.32,0x557e3d,[1.06,.182,.57],
    [7,.081,.32,.103,.38,0xe53122,0xffc62a,0x708832,0x8cb853],{variant:{spiral:true}}),
  heliconia_rostrata:heliconia(2.1,0x53853f,[.97,.173,.48],
    [13,.069,.28,.134,.16,0xc91425,0xff3329,0xffdb48,0xffec9c],{pendant:true,hook:true}),
  heliconia_chartacea:heliconia(2.58,0x498152,[1.12,.182,.42],
    [10,.126,.33,.126,.29,0xb82d62,0xf18eb1,0xb5cf76,0x89ad43],{spiral:true,pendant:true,fringe:true}),
  heliconia_acuminata:heliconia(1.32,0x507d46,[.61,.088,.245],
    [5,.059,.23,.044,.2,0xc11b29,0xf53734,0xff5d4a,0xfff7de],{petiole:0x9b4439,darkTip:true,
      variant:{height:1.62,blade:[.69,.106,.36],axis:0xe7ab16,petiole:0x89a646,
        bract:[7,.057,.24,.05,.34,0xefad20,0xffdd26,0xfff585,0xffbe32]}}),
  heliconia_hirsuta:heliconia(1.8,0x629544,[.55,.11,.014],
    [5,.039,.213,.052,.78,0xc52020,0xff4423,0xff6a1f,0xffc429],{cannoid:true,darkTip:true}),
  heliconia_psittacorum:heliconia(1.47,0x5e8841,[.6,.069,.155],
    [6,.053,.195,.05,.63,0xb12b44,0xe75550,0xff8e68,0xff8415],{cannoid:true,axis:0x99b447,darkTip:true,flag:true,
      variant:{bract:[5,.055,.22,.044,.69,0xba8996,0xf7bbbb,0xf6e2ce,0xff8116]}}),
  heliconia_spathocircinata:heliconia(2.22,0x577f41,[.93,.16,.55],
    [9,.076,.263,.087,.16,0xb60722,0xf43124,0xffb92e,0xffdb42],{spiral:true,flag:true,spotted:true}),
  heliconia_velutina:heliconia(1.99,0x568748,[.795,.153,.46],
    [8,.063,.244,.075,.44,0xeed63b,0xf5442e,0xff8651,0x99b92f],{support:true,axis:0x98a645}),
};

function flowerBoat(b,s,p,angle,t,basal){
  const [,,length,depth,pitch,start,end,edge,sepal]=s.bract;
  const len=length*1.17*(1-.55*t*t),d=depth*1.22*(1-.42*t*t);
  const rise=len*(pitch+(s.pendant?-.34:.42)*t),sign=s.pendant?-1:1;
  const keel=u=>offset(p,angle,len*u,rise*u-sign*d*.31*Math.sin(Math.PI*u)-(s.hook?.65*d*u**4:s.spotted?.27*d*u**4:0));
  const base=rgb(start),apex=rgb(end),rim=rgb(edge);
  const columns=4;
  ribbon(b,b.mobile?3:6,columns,2,u=>{
    const root=keel(u),w=Math.sin(Math.PI*u)**.67*d*(1.15-.4*u);
    const pigment=mix(base,apex,Math.min(1,u*2));
    const row=[];
    for(let j=0;j<=columns;j++){
      const side=j*2/columns-1,k=Math.abs(side);
      const col=u===1&&s.hook?rgb(0x619642):s.hook&&u>.78?rim:k===1?rim:tone(pigment,1+.16*k);
      row.push({p:offset(root,angle,0,sign*w*(k===.5?.85:k),side*w*(k===.5?1.1:.46)),uv:[j/columns,u],c:col,bend:0});
    }
    return row;
  });
  if(basal&&s.flag)lamina(b,keel(1),angle,.19,.021,.65,foliageColor(s.leaf),{part:2,segments:3});
  if(t>.84)return;
  for(let j=0;j<(b.mobile||s.pendant?1:2);j++){
    const u=s.hook?.67:.2+j*.16,base=keel(u),exposed=d*(s.pendant?.87:1.21)+len*(s.cannoid?.42:.23);
    const q=offset(base,angle,len*.14,sign*exposed*.65,j*.018);
    const tip=offset(q,angle,len*(s.support?.23:.12),sign*exposed*.35,j*.012);
    const mid=mix(q,tip,.6),r=s.cannoid?.016:.013;
    stem(b,[base,q,mid],r,r*.77,rgb(sepal),2,4);
    b.tube(mid,tip,r*.77,.002,s.darkTip?rgb(0x313725):rgb(sepal),3,false,2);
  }
}

export function buildHeliconia(b,s){
  const [length,width,petiole]=s.blade,[bracts,spacing]=s.bract;
  const h=s.height,green=foliageColor(s.leaf),stalk=rgb(s.petiole);
  const spikeHeight=(bracts-1)*spacing;
  const startY=s.pendant?h*.87:h*.95-spikeHeight;
  const stemTop=startY*(s.pendant?.83:s.cannoid?.89:s.spotted?.7:.73);
  const a=.27+.19*(b.random()-.5);
  for(let shoot=0;shoot<(s.cannoid?4:3);shoot++){
    const azimuth=shoot===0?1.15:shoot*2.4+.62*b.random(),scale=shoot===0?1:.54+.32*b.random();
    const foot=offset([0,0,0],azimuth,shoot?.115:0);
    const top=offset(foot,azimuth,shoot?.23:.085,stemTop*scale);
    const count=shoot===0?(s.cannoid?8:s.fringe?7:6):s.cannoid?5:4;
    const r=(s.cannoid?.021:.017*h)*scale;
    stem(b,[foot,top],r*1.3,r*.66,mix(stalk,green,.72));
    for(let i=0;i<count;i++){
      const t=i/(count-1),angle=a+shoot*2.21+i*Math.PI+.64*(b.random()-.5);
      const attach=mix(foot,top,(s.cannoid?.12:.36)+(s.cannoid?.88:.64)*t);
      const f=(.78+.2*Math.sin(t*2.47)+.04*b.random())*Math.sqrt(scale);
      const slope=.54+t*.71;
      const base=offset(attach,angle,petiole*f*Math.cos(slope),petiole*f*Math.sin(slope));
      if(petiole>0){
        stem(b,[attach,base],r*.62,r*.34,stalk);
        if(s.spotted&&!b.mobile)for(const u of [.24,.5,.71]){
          const spot=mix(attach,base,u);
          b.ellipsoid(spot,[r*.56,.021,r*.54],rgb(0x72393b),0,5,2);
        }
      }
      lamina(b,base,angle,length*f,width*f*(s.cannoid?1.08:1.22),-.43+t*(s.cannoid?.97:1.27)+b.random()*.13,
        tone(green,.79+.29*t+.12*b.random()),{fringe:s.fringe&&i<2,shape:s.cannoid?.78:.57,
          arch:.16,fold:.16,twist:.19,vein:tone(stalk,1.23),skew:s.cannoid?-.23:0});
    }
    if(shoot)continue;
    const axis=rgb(s.axis),out=a+Math.PI/2;
    const base=offset(top,out,s.pendant?length*.76:petiole*.58+.05,startY-top[1]);
    const path=s.pendant?[top,offset(top,out,length*.22,h*.185),offset(top,out,length*.55,h*.204),
      offset(base,out,-.046,.12),base]:[top,base];
    stem(b,path,.02,.014,stalk,2);
    if(s.support)lamina(b,base,a+Math.PI,.38,.085,.49,green,{part:2});
    let prev=base;
    for(let i=0;i<bracts;i++){
      const t=i/(bracts-1),angle=a+i*(s.spiral?2.4:Math.PI);
      const p=offset(base,out,Math.sin(t*4)*(s.pendant?.04:.018),spacing*i*(s.pendant?-1:1));
      if(i)b.tube(prev,p,.016-.006*t,.015-.006*t,axis,b.mobile?3:5,false,2);
      flowerBoat(b,s,p,angle,t,i===0);
      prev=p;
    }
  }
}
