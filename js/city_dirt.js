// Persistent surface dirt shared by the simulation and all model renderers.
export const DIRT_COLORS=Object.freeze({sangue:0x7a1216,bosta:0x4e3618,barro:0x4a3520,terra:0x6b5338,areia:0xb69b70,tinta:0x3b78b8});
export const DIRT_LABELS=Object.freeze({sangue:'Sangue',bosta:'Fezes',barro:'Barro',terra:'Terra',areia:'Areia',tinta:'Tinta'});

export function topDirtKind(subject){
  const sources=subject?.dirtSources;if(!sources)return null;
  let topKind=null,topAmount=0;
  for(const [kind,value]of Object.entries(sources)){const n=value||0;if(n>topAmount){topAmount=n;topKind=kind;}}
  return topKind;
}

export function clearDirtLoads(subject,fraction=1){
  const loads=subject?.dirtContactLoads;if(!loads)return;
  if(fraction>=1){delete subject.dirtContactLoads;return;}
  const keep=Math.max(0,1-fraction);
  for(const [contact,load]of Object.entries(loads)){
    if(!load){delete loads[contact];continue;}
    load.amount=Number(((load.amount||0)*keep).toFixed(3));
    load.remaining=Number(((load.remaining||0)*keep).toFixed(3));
    if(load.amount<.02||load.remaining<=0)delete loads[contact];
  }
  if(!Object.keys(loads).length)delete subject.dirtContactLoads;
}

export function dirtVisual(subject,garmentDirt=0){
  const hygieneDirt=Math.max(0,100-(subject?.needs?.hygiene??100)),sources=subject?.dirtSources;
  let topKind=null,topAmount=0,sourceTotal=0;
  if(sources)for(const [kind,value]of Object.entries(sources)){const n=value||0;sourceTotal+=n;if(n>topAmount){topAmount=n;topKind=kind;}}
  const level=Math.min(100,Math.max(garmentDirt||0,hygieneDirt*.85,sourceTotal));
  const hex=topKind?(topKind==='tinta'?(subject.dirtTintColor??DIRT_COLORS.tinta):(DIRT_COLORS[topKind]??0x62584b)):0x62584b;
  return {level,hex};
}

export function soilDirt(subject,kind='terra',amount=4,color=null,zone=null){
  if(!subject||subject.dead||subject.destroyed||subject.entity?.destroyed||!Number.isFinite(amount)||amount<=0)return;
  subject.dirtSources??={sangue:0,tinta:0,barro:0,bosta:0,terra:0};
  subject.dirtSources[kind]=Math.min(100,(subject.dirtSources[kind]||0)+amount);
  if(kind==='tinta'&&color!=null)subject.dirtTintColor=color;
  subject.dirtZones??={feet:0,legs:0,arms:0,head:0,seat:0,back:0,side:0,torso:0};
  const z=zone==='cabeça'?'head':(zone==='braço'||zone==='mão')?'arms':zone==='perna'?'legs':zone==='costas'?'back':zone;
  if(z==='feet'){
    const prev=subject.dirtZones.feet||0,next=prev+amount*1.4;
    subject.dirtZones.feet=Math.min(100,next);
    if(next>35){const legNext=(subject.dirtZones.legs||0)+(next-Math.max(35,prev))*.85;subject.dirtZones.legs=Math.min(100,legNext);if(legNext>55)subject.dirtZones.torso=Math.min(100,(subject.dirtZones.torso||0)+(legNext-55)*.5);}
  }else if(z&&z in subject.dirtZones)subject.dirtZones[z]=Math.min(100,(subject.dirtZones[z]||0)+amount*1.3);
  else{subject.dirtZones.torso=Math.min(100,(subject.dirtZones.torso||0)+amount*.7);subject.dirtZones.legs=Math.min(100,(subject.dirtZones.legs||0)+amount*.7);}
  const heavy=kind==='sangue'||kind==='bosta'||kind==='tinta';
  if(subject.needs&&Number.isFinite(subject.needs.hygiene))subject.needs.hygiene=Math.max(0,subject.needs.hygiene-amount*(heavy?.25:.08));
  const garment=subject.wardrobe?.[subject.wearingIndex];
  if(garment)garment.dirt=Math.min(100,(garment.dirt||0)+amount*(heavy?.35:.15));
  if(Number.isFinite(subject.cleanliness))subject.cleanliness=Math.max(0,subject.cleanliness-amount);
}

export function washDirt(subject,fraction=1){
  if(!subject)return 0;
  const keep=Math.max(0,1-fraction),stableZero=Number.isFinite(keep);let removed=0;
  // Water keeps washing clean records every frame. Zero needs no decimal
  // conversion; non-finite fractions retain the original multiplication.
  if(subject.dirtSources){for(const key of Object.keys(subject.dirtSources)){const old=subject.dirtSources[key]||0;subject.dirtSources[key]=old===0&&stableZero?0:Number((old*keep).toFixed(2));removed+=old-subject.dirtSources[key];}if((subject.dirtSources.tinta||0)<=1)delete subject.dirtTintColor;}
  if(subject.dirtZones)for(const key of Object.keys(subject.dirtZones)){const old=subject.dirtZones[key];subject.dirtZones[key]=old===0&&stableZero?0:Number((old*keep).toFixed(2));}
  const garment=subject.wardrobe?.[subject.wearingIndex];if(garment&&garment.dirt>0){const old=garment.dirt;garment.dirt=Number((old*keep).toFixed(2));removed+=old-garment.dirt;}
  if(Number.isFinite(subject.cleanliness))subject.cleanliness=Math.min(100,subject.cleanliness+(100-subject.cleanliness)*(1-keep));
  return removed;
}
