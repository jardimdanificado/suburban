// Persistent surface dirt shared by the simulation and all model renderers.
export const DIRT_COLORS=Object.freeze({sangue:0x7a1216,bosta:0x4e3618,barro:0x4a3520,terra:0x6b5338,areia:0xb69b70,tinta:0x3b78b8});
export const DIRT_LABELS=Object.freeze({sangue:'Sangue',bosta:'Fezes',barro:'Barro',terra:'Terra',areia:'Areia',tinta:'Tinta'});
const MAX_TINT_COLORS=6;
const srgbToLinear=c=>{const n=c/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4;};
const linearToSrgb=v=>Math.max(0,Math.min(255,Math.round((v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)*255)));

function normalizeHex(color){
  if(typeof color==='number'&&Number.isFinite(color))return (Math.round(color)>>>0)&0xffffff;
  if(typeof color==='string'&&/^#[0-9a-f]{6}$/i.test(color))return parseInt(color.slice(1),16);
  return null;
}

export function blendWeightedColors(entries){
  let rSum=0,gSum=0,bSum=0,total=0,singleHex=null,distinct=0;
  for(const item of entries){
    const w=Number(item?.amount)||0,hex=normalizeHex(item?.hex);
    if(!(w>0)||hex==null)continue;
    if(singleHex==null){singleHex=hex;distinct=1;}
    else if(singleHex!==hex)distinct++;
    rSum+=srgbToLinear((hex>>16)&255)*w;
    gSum+=srgbToLinear((hex>>8)&255)*w;
    bSum+=srgbToLinear(hex&255)*w;
    total+=w;
  }
  if(!(total>0))return 0x62584b;
  if(distinct<=1&&singleHex!=null)return singleHex;
  return (linearToSrgb(rSum/total)<<16)|(linearToSrgb(gSum/total)<<8)|linearToSrgb(bSum/total);
}

function rgbDistance2(a,b){
  const dr=((a>>16)&255)-((b>>16)&255),dg=((a>>8)&255)-((b>>8)&255),db=(a&255)-(b&255);
  return dr*dr+dg*dg+db*db;
}

function tintEntries(subject){
  const tints=subject?.dirtTints;if(!tints||typeof tints!=='object')return [];
  const entries=[];
  for(const [k,v]of Object.entries(tints)){
    const hex=normalizeHex(Number(k)),amount=Number(v)||0;
    if(hex!=null&&amount>0)entries.push({hex,amount});
  }
  return entries;
}

function mergeExcessTints(tints){
  let keys=Object.keys(tints).filter(k=>(tints[k]||0)>0);
  for(const k of Object.keys(tints))if(!(tints[k]>0))delete tints[k];
  while(keys.length>MAX_TINT_COLORS){
    let bestA=keys[0],bestB=keys[1],bestDist=Infinity;
    for(let i=0;i<keys.length;i++)for(let j=i+1;j<keys.length;j++){
      const d=rgbDistance2(Number(keys[i]),Number(keys[j]));
      if(d<bestDist){bestDist=d;bestA=keys[i];bestB=keys[j];}
    }
    const wa=tints[bestA]||0,wb=tints[bestB]||0,merged=blendWeightedColors([{hex:Number(bestA),amount:wa},{hex:Number(bestB),amount:wb}]);
    delete tints[bestA];delete tints[bestB];
    const mk=String(merged);tints[mk]=(tints[mk]||0)+wa+wb;
    keys=Object.keys(tints);
  }
}

export function syncDirtTints(subject,targetTotal){
  if(!subject)return;
  const total=Math.max(0,Number(targetTotal)||0);
  if(total<=.001){
    delete subject.dirtTints;
    delete subject.dirtTintColor;
    return;
  }
  const entries=tintEntries(subject);
  if(!entries.length)return;
  const sum=entries.reduce((n,e)=>n+e.amount,0);
  if(!(sum>0)){delete subject.dirtTints;return;}
  const scale=total/sum;
  const next={};let kept=0;
  for(const {hex,amount}of entries){
    const scaled=Number((amount*scale).toFixed(3));
    if(scaled>.005){const k=String(hex);next[k]=(next[k]||0)+scaled;kept+=scaled;}
  }
  if(!kept){
    const top=entries.sort((a,b)=>b.amount-a.amount)[0];
    next[String(top.hex)]=Number(total.toFixed(3));
  }
  subject.dirtTints=next;
  subject.dirtTintColor=blendWeightedColors(tintEntries(subject));
}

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
  let sourceTotal=0;
  const layers=[];
  if(sources){
    const tints=tintEntries(subject);
    for(const [kind,value]of Object.entries(sources)){
      const n=value||0;if(!(n>0))continue;
      sourceTotal+=n;
      if(kind==='tinta'&&tints.length){
        let tintSum=0;
        for(const item of tints){tintSum+=item.amount;layers.push({kind:'tinta',hex:item.hex,amount:item.amount});}
        if(n-tintSum>.02)layers.push({kind:'tinta',hex:normalizeHex(subject.dirtTintColor)??DIRT_COLORS.tinta,amount:n-tintSum});
      }else{
        const hex=kind==='tinta'?(normalizeHex(subject.dirtTintColor)??DIRT_COLORS.tinta):(DIRT_COLORS[kind]??0x62584b);
        layers.push({kind,hex,amount:n});
      }
    }
  }
  layers.sort((a,b)=>b.amount-a.amount);
  const level=Math.min(100,Math.max(garmentDirt||0,hygieneDirt*.45,sourceTotal));
  if(!layers.length)return {level,hex:0x62584b,secondaryHex:0x62584b,secondaryRatio:0,mixHex:0x62584b,layers};
  const primary=layers[0];
  const rest=layers.slice(1);
  if(!rest.length)return {level,hex:primary.hex,secondaryHex:primary.hex,secondaryRatio:0,mixHex:primary.hex,layers};
  const restAmount=rest.reduce((n,item)=>n+item.amount,0);
  const secondaryHex=blendWeightedColors(rest);
  const secondaryRatio=Number(Math.max(0,Math.min(.92,restAmount/(primary.amount+restAmount))).toFixed(4));
  const mixHex=blendWeightedColors(layers);
  return {level,hex:primary.hex,secondaryHex,secondaryRatio,mixHex,layers};
}

export function soilDirt(subject,kind='terra',amount=4,color=null,zone=null){
  if(!subject||subject.dead||subject.destroyed||subject.entity?.destroyed||!Number.isFinite(amount)||amount<=0)return;
  subject.dirtSources??={sangue:0,tinta:0,barro:0,bosta:0,terra:0};
  const prevTinta=subject.dirtSources.tinta||0;
  subject.dirtSources[kind]=Math.min(100,(subject.dirtSources[kind]||0)+amount);
  if(kind==='tinta'){
    const ink=normalizeHex(color);
    if(ink!=null){
      if(!subject.dirtTints&&prevTinta>0){
        const legacy=normalizeHex(subject.dirtTintColor)??ink;
        subject.dirtTints={[String(legacy)]:prevTinta};
      }
      subject.dirtTints??={};
      const k=String(ink);
      subject.dirtTints[k]=(subject.dirtTints[k]||0)+amount;
      mergeExcessTints(subject.dirtTints);
      syncDirtTints(subject,subject.dirtSources.tinta);
    }else if(subject.dirtTints){
      const fallback=String(DIRT_COLORS.tinta);
      subject.dirtTints[fallback]=(subject.dirtTints[fallback]||0)+amount;
      mergeExcessTints(subject.dirtTints);
      syncDirtTints(subject,subject.dirtSources.tinta);
    }
  }
  subject.dirtZones??={feet:0,legs:0,arms:0,head:0,seat:0,back:0,side:0,torso:0};
  const z=zone==='cabeça'?'head':(zone==='braço'||zone==='mão')?'arms':zone==='perna'?'legs':zone==='costas'?'back':zone;
  if(z==='feet'){
    const prev=subject.dirtZones.feet||0,next=Math.min(100,prev+amount*1.4);
    subject.dirtZones.feet=next;
    if(next>35){const prevLegs=subject.dirtZones.legs||0,legNext=Math.min(100,prevLegs+(next-Math.max(35,prev))*.85);subject.dirtZones.legs=legNext;if(legNext>55)subject.dirtZones.torso=Math.min(100,(subject.dirtZones.torso||0)+(legNext-Math.max(55,prevLegs))*.5);}
  }else if(z&&z in subject.dirtZones)subject.dirtZones[z]=Math.min(100,(subject.dirtZones[z]||0)+amount*1.3);
  else{subject.dirtZones.torso=Math.min(100,(subject.dirtZones.torso||0)+amount*.7);subject.dirtZones.legs=Math.min(100,(subject.dirtZones.legs||0)+amount*.7);}
  const heavy=kind==='sangue'||kind==='bosta';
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
  const sources=subject.dirtSources,zones=subject.dirtZones,wardrobe=subject.wardrobe;
  if(sources){
    for(const key of Object.keys(sources)){
      const value=sources[key];if(stableZero&&Object.is(value,0))continue;
      const old=value||0,next=Number((old*keep).toFixed(2));
      sources[key]=next;removed+=old-next;
    }
    syncDirtTints(subject,sources.tinta);
  }
  if(zones)for(const key of Object.keys(zones)){
    const old=zones[key];if(stableZero&&Object.is(old,0))continue;
    zones[key]=Number((old*keep).toFixed(2));
  }
  if(wardrobe){
    // A single garment can occupy several of the five slots. Wash it once.
    const worn=[subject.wearingIndex,subject.lowerWearIndex,subject.footwearIndex,subject.headwearIndex,subject.handwearIndex];
    for(let i=0;i<worn.length;i++){
      const idx=worn[i];if(!Number.isInteger(idx)||idx<0||worn.indexOf(idx)!==i)continue;
      const garment=wardrobe[idx];
      if(garment&&garment.dirt>0){const old=garment.dirt;garment.dirt=Number((old*keep).toFixed(2));removed+=old-garment.dirt;}
    }
  }
  if(Number.isFinite(subject.cleanliness))subject.cleanliness=Math.min(100,subject.cleanliness+(100-subject.cleanliness)*(1-keep));
  return removed;
}
