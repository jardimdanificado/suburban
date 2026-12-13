import {TAU,offset,mix} from './botanical_shapes.js';

// Low-poly silhouettes for the turf. Local horizontal dimensions are scaled
// by the width of the specimen, vertical dimensions by its changing height.
// Parts are foliage (0), corolla or stamens (1), bracts (2) and throat (3).
export function meadowSurface(habit){
  const positions=[],parts=[];
  const tri=(a,b,c,part=0)=>{positions.push(...a,...b,...c);parts.push(part,part,part);};
  const stem=(p,q,r=.026)=>{
    const a=offset(p,.13,r),b=offset(p,.13,-r),c=offset(q,.13,-r*.58),d=offset(q,.13,r*.58);
    tri(a,b,c);tri(a,c,d);
  };
  function blade(p,a,l,w,y,part=0){
    const center=offset(p,a,l*.57,y*.6+.021),tip=offset(p,a,l,y);
    const left=offset(center,a,0,0,-w),right=offset(center,a,0,-.018,w);
    tri(p,left,right,part);tri(left,tip,right,part);
  }
  function head(p,r,n,scale=1){
    const center=offset(p,0,0,.087*scale);
    for(let i=0;i<8;i++){
      const a=TAU*i/8,left=offset(p,a-.396,r,.057*scale),right=offset(p,a+.396,r,.057*scale);
      tri(center,left,right,3);
      const tip=offset(p,a,r*1.04,.078*scale);
      tri(p,left,tip,2);tri(p,tip,right,2);
    }
    for(let i=0;i<n;i++){
      const a=i*2.4,t=Math.sqrt((i+.5)/n),q=offset(p,a,r*t*.85,(.083-.03*t)*scale);
      const end=offset(q,a,r*t*.27,(.073-.014*t)*scale);
      tri(offset(q,a,-r*.31,-.015*scale),offset(end,a,0,0,r*.33),offset(end,a,0,0,-r*.33),1);
    }
  }
  function pea(p,a,r,inverted){
    const q=offset(p,a,r*.19,.04);
    blade(p,a,r*.47,r*.27,.061,2);
    const left=offset(q,a,r*.6,.084,-r*.92),right=offset(q,a,r*.6,.084,r*.92);
    const tip=offset(q,a,inverted?r*1.48:r*.65,inverted?.045:.172);
    for(const side of [-1,1]){
      const corner=offset(tip,a,-r*.16,.004,side*r*.62);
      tri(q,side<0?left:right,corner,1);tri(q,corner,tip,1);
      blade(q,a+side*.34,r*.94,r*.4,inverted?.118:.048,1);
    }
    blade(q,a,r*1.16,r*.23,inverted?.088:.039,3);
  }
  const root=[0,0,0],top=[.06,.82,.04];
  if(habit==='head'){
    stem(root,top);
    for(let i=0;i<4;i++)blade(mix(root,top,.35+.19*(i>>1)),i*Math.PI+(i>>1)*1.4,.57,.17,.107);
    head(top,.31,16);
  }else if(habit==='corymb'){
    const fork=[0,.73,0];stem(root,fork);
    for(let i=0;i<6;i++)blade(mix(root,fork,.42+.255*(i>>1)),i*Math.PI+(i>>1)*1.65,.84,.29,.142);
    for(let i=0;i<3;i++){
      const end=offset(fork,i*TAU/3,.28,.22+i*.018);
      stem(fork,end,.017);head(end,.227,12,.52);
    }
  }else if(habit==='paired'){
    stem(root,top);
    for(let i=0;i<5;i++){
      const p=mix(root,top,.27+.135*i),a=i*2.4;
      for(const side of [-1,1])blade(p,a+side*.65,.42,.09,.115);
    }
    for(const q of [top,[-.39,.72,.1]]){
      if(q!==top)stem(mix(root,top,.68),q,.018);
      for(let i=0;i<5;i++)blade(q,TAU*i/5,.31+.027*i,.165,.02+.024*i,1);
      tri(q,offset(q,1,.09,.132),offset(q,2.75,.16,.062),3);
    }
  }else if(habit==='puff'){
    const fork=[0,.6,0],center=[.1,.88,.18];stem(root,fork);stem(fork,center);
    for(let i=0;i<4;i++){
      const a=(i-1.5)*.95,tip=offset(fork,a,1.04,.09);
      stem(fork,tip,.021);
      for(let k=0;k<3;k++){
        const p=mix(fork,tip,.16+k*.267);
        for(const side of [-1,1])tri(p,offset(p,a,.21,.01,side*.17),offset(p,a,.21,.01));
      }
    }
    for(let i=0;i<14;i++){
      const a=i*2.4,u=(i+.5)/7-1;
      tri(offset(center,a,-.14,-.018,-.14),offset(center,a,.16,.026,.14),offset(center,a,.33*Math.sqrt(1-u*u),.088*u),1);
    }
  }else if(habit==='trifoliate'){
    stem(root,top);
    for(let i=0;i<5;i++){
      const a=i*2.4,p=mix(root,top,.23+.16*i),end=offset(p,a,.4,.061);stem(p,end,.016);
      for(const side of [-1,0,1])blade(end,a+side*.46,.71,.116,.117);
    }
    for(let i=0;i<2;i++){
      const tip=offset(top,i*2.9,.48,.12-.08*i);stem(top,tip);pea(tip,i*2.9,.55,true);
    }
  }else if(habit==='raceme'){
    const end=[.01,1.1,.09];stem(root,end);
    for(let i=0;i<8;i++)blade(mix(root,end,.17+.068*i),i*2.4,.81,.067,.14);
    for(let i=0;i<5;i++){
      const a=i*2.4,p=mix(root,end,.65+i*.085),tip=offset(p,a,.23,.033);
      stem(p,tip,.014);pea(tip,a,.36-i*.028,false);
    }
  }else throw new Error('Unsupported field herb: '+habit);
  return {positions,parts};
}
