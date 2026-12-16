// Commercial installations need four times the effort to wear down or remove.
// Derive resistance from the artwork so existing saved advertisements benefit too.
export function artworkResistance(piece){
  return piece?.commercial?4:1;
}

const clampedWear=value=>Number.isFinite(value)?Math.max(0,Math.min(1,value)):0;

/** Physical foot traffic affects the material that is currently visible. */
export function artworkTrafficFace(piece){
  if(!piece?.commercial)return piece||null;
  const face=piece.layers?.at(-1);
  if(!face||face.companyLogo)return null;
  return face.kind==='graffiti'?face:null;
}

// A fresh top layer covers the weathering of the artwork beneath it.
// Foot smudges are already applied separately to the painted image.
export function artworkSurfaceWear(piece,face=piece?.layers?.at(-1)||piece,cleaningProgress=0){
  return Math.max(clampedWear(face?.rainWear),clampedWear(face?.cleaningProgress),clampedWear(cleaningProgress));
}

export function artworkConditionLabel(piece,cleaningProgress=0){
  if(piece?.entity?.destroyed)return 'Destruída';
  if(piece?.damaged>0)return `Danificada · ${piece.damaged}`;
  const trafficFace=artworkTrafficFace(piece),wear=Math.max(artworkSurfaceWear(piece,undefined,cleaningProgress),clampedWear(trafficFace?.wearProgress));
  if(wear>0)return `Desgastada · ${Math.max(1,Math.round(wear*100))}%`;
  if(trafficFace?.groundSmudges?.some(smudge=>(smudge.strength??1)>0))return 'Borrada por pisadas';
  return 'Inteira';
}
