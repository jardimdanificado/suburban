import {vegetationColor as rgb,foliageColor} from './vegetation_color.js';
import {lamina,offset,mix,tone,stem,TAU} from './botanical_shapes.js';

// Selectable plants and terrain accents share these traits.
// The terrain accents use their own tiny meshes.
const herb=(height,leaf,flower,habit,extra={})=>({kind:'meadow',height,leaf,flower,habit,...extra});
export const MEADOW_HERBS={
  praxelis_diffusa:herb(.42,0x59883e,0xb48cfc,'head'),
  chamaecrista_diphylla:herb(.46,0x709746,0xffce18,'paired'),
  mimosa_pudica:herb(.39,0x468448,0xea8cdf,'puff'),
  ageratum_conyzoides:herb(.59,0x598038,0xe0d6ff,'corymb',{variant:{flower:0xfff6ff}}),
  clitoria_guianensis:herb(.78,0x528445,0x9988ed,'trifoliate'),
  crotalaria_maypurensis:herb(.92,0x728c38,0xffbe15,'raceme'),
};

function capitulum(b,p,r,leaf,color,single){
  // A cup of involucral bracts and a shared raised receptacle. Praxelis has
  // a long peduncle, Ageratum a cluster with individual shorter peduncles.
  const center=offset(p,0,0,r*.87),bracts=b.mobile?7:single?18:12;
  b.tube(p,center,r*.37,r*.95,leaf,b.mobile?4:8,false,2);
  b.ellipsoid(center,[r,r*(single?.71:.36),r],tone(color,.73),2,b.mobile?5:9,3);
  for(let i=0;i<bracts;i++){
    const a=i*2.4,at=offset(p,a,r*.35,i%2*r*.22);
    b.blade(at,offset(center,a,r,.28*r),r*.21,tone(leaf,1.23),{part:2,segments:2});
  }
  const count=b.mobile?9:single?36:23;
  for(let i=0;i<count;i++){
    const a=i*2.4,t=Math.sqrt((i+.5)/count),base=offset(center,a,t*r*.86,r*(1-t)*.4);
    const tip=offset(base,a,r*t*.32,r*(single?1.36:.98)-r*t*.32);
    b.tube(base,tip,r*.102,r*.173,tone(color,.86+i%4*.074),3,false,2);
    if(!b.mobile)b.blade(tip,offset(tip,a,r*.16,r*.29),r*.049,mix(color,[1,1,1],.55),{part:2,segments:1});
  }
}

function mimosa(b,p,h,a,leaf,color){
  const end=offset(p,a,h*.26,h*.085);
  stem(b,[p,end],.004,.0025,leaf,0,4);
  for(let i=0;i<4;i++){
    const d=a+(i-1.5)*.78,tip=offset(end,d,h*.42,h*.09);
    stem(b,[end,tip],.0025,.0013,leaf,0,3);
    const count=b.mobile?7:13;
    for(let j=0;j<count;j++){
      const t=(j+.5)/count,start=mix(end,tip,t),len=h*(.058+.049*Math.sin(t*Math.PI));
      for(const side of [-1,1])b.blade(start,offset(start,d,len*.33,.01,len*side),h*.24/count,tone(leaf,.75+.45*t),{segments:1});
    }
  }
  const head=offset(p,a+.52,h*.16,h*.35),r=h*.115;
  stem(b,[p,head],.003,.002,leaf,2,3);
  b.ellipsoid(head,[r*.74,r*.71,r*.74],tone(color,.78),2,7,4);
  const n=b.mobile?17:59;
  for(let i=0;i<n;i++){
    const d=2.4*i,u=(i+.5)*2/n-1,tip=offset(head,d,r*Math.sqrt(1-u*u),u*r);
    b.blade(mix(head,tip,.44),tip,r*(b.mobile?.16:.076),mix(color,[1,1,1],i%4*.16),{segments:1,part:2});
  }
}

function legumeFlower(b,p,a,r,leaf,color,habit){
  const center=offset(p,a,r*.35,r*.36);
  b.tube(p,center,r*.12,r*.28,leaf,5,false,2);
  const petal={part:2,shape:.48,segments:6,skew:.42,fold:.28,ripple:.05,bend:0};
  if(habit==='paired'){
    for(let i=0;i<5;i++)lamina(b,center,a+i*TAU/5,r*(i===2?1.18:.92),r*.45,.095+i*.15,
      tone(color,.8+.097*i),{...petal,arch:-.18});
    for(let j=0;j<4;j++){
      const tip=offset(center,a+j*.68,r*.36,r*.36);
      b.tube(center,tip,.002,.004,rgb(0xae6617),3,false,2);
    }
    return;
  }
  // Resupinate Clitoria has its standard below the wings. Crotalaria bears a
  // large banner above a narrow pointed keel and smaller paired wings.
  const inverted=habit==='trifoliate',light=mix(color,[1,1,1],inverted?.54:.23);
  lamina(b,center,a,r*1.47,r*.94,inverted?.12:1.58,color,{...petal,arch:inverted?-.17:.15,fold:-.32,
    pattern:(t,side)=>Math.abs(side)<.24&&t<.75?(inverted?light:rgb(0xe65f22)):color});
  for(const side of [-1,1])lamina(b,center,a+side*.32,r,r*.33,inverted?.94:.28,light,petal);
  lamina(b,center,a,r*1.18,r*.23,inverted?.71:.035,tone(light,.95),{...petal,arch:-.16,fold:-.78});
}

export function buildMeadowHerb(b,s){
  const leaf=foliageColor(s.leaf),color=rgb(s.flower),habit=s.habit;
  const h=s.height,puff=habit==='puff',head=habit==='head',corymb=habit==='corymb';
  const raceme=habit==='raceme',paired=habit==='paired',triple=habit==='trifoliate';
  const shoots=puff?3:head?1:paired||triple?3:2;
  for(let j=0;j<shoots;j++){
    const a=j*2.4+.47+.41*b.random(),scale=j?.7+.18*b.random():1;
    const foot=offset([0,0,0],a,j*h*.034),length=h*scale;
    const top=offset(foot,a,length*(puff?.65:j?.34:.13),length*(puff?.57:raceme?.94:.76));
    const node=mix(foot,top,.52);node[0]-=length*.04;
    const at=t=>t<=.52?mix(foot,node,t/.52):mix(node,top,(t-.52)/.48);
    stem(b,[foot,node,top],.009,.004,puff?rgb(0x836841):tone(leaf,.86),0,4);
    if(puff){
      for(const t of [.48,1])mimosa(b,at(t),length,t===1?a:a+1.48,leaf,color);
      continue;
    }
    const count=head?4:corymb?3:paired?8:6;
    for(let i=0;i<count;i++){
      const t=(i+.85)/count,origin=at(t*(raceme?.71:.96)),d=a+i*(head||corymb?1.57:2.48);
      const len=length*(.28-.10*t),tint=tone(leaf,.79+t*.32);
      if(head||corymb){
        for(const angle of [d,d+Math.PI]){
          const root=offset(origin,angle,.25*len,.07*len);
          stem(b,[origin,root],.004,.002,tint,0,3);
          lamina(b,root,angle,len,len*(head?.265:.405),-.4+.72*t,tint,{ripple:.14,arch:.17,skew:-.27,vein:tone(tint,1.39),segments:9});
        }
      }else{
        const p=offset(origin,d,len*(triple?.4:.19),len*.21);
        stem(b,[origin,p],.003,.0018,tint,0,3);
        for(const k of (paired?[-1,1]:triple?[-1,0,1]:[0])){
          lamina(b,p,d+k*(paired?.69:.53),len*(paired?.69:1),len*(paired?.165:triple?.087:.048),-.12+.77*t-.27*Math.abs(k),tint,{segments:5,fold:.26});
        }
      }
    }
    const n=head?1:corymb?5:raceme?7:2;
    for(let i=0;i<n;i++){
      const d=a+i*2.4;
      if(head||corymb){
        const end=offset(top,d,head?length*.052:i?length*.135:0,length*(.132+b.random()*.046));
        stem(b,[top,end],.004,.002,leaf,2,4);
        capitulum(b,end,length*(head?.063:.047),leaf,color,head);
      }else{
        const q=at(raceme?.68+.32*i/(n-1):1-i*.28),tip=offset(q,d,length*.059,length*.074);
        stem(b,[q,tip],.0035,.002,leaf,2,3);
        legumeFlower(b,tip,d,length*(paired?.096:triple?.14:.073)*(raceme?1-i*.068:1),leaf,color,habit);
      }
    }
  }
}
