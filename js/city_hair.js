export const HAIR_STYLES=Object.freeze([
  ['raspado','Raspado / militar'],['social','Social com risca'],['penteado-tras','Penteado para trás'],
  ['cacheado-curto','Cacheado curto'],['afro-curto','Afro curto'],['black-power','Black power'],
  ['flat-top','Topo reto / flat-top'],['jheri-curl','Jheri curl curto'],['mullet','Mullet'],
  ['surfista','Surfista curto'],['chanel','Chanel / pajem'],['coque','Coque'],
].map(([id,label])=>Object.freeze({id,label})));

export const HAIR_COLORS=Object.freeze([
  ['preto','Preto','#181313'],['castanho-escuro','Castanho escuro','#38251c'],
  ['castanho','Castanho','#69422c'],['loiro','Loiro','#c49b53'],['ruivo','Ruivo','#a64c28'],
  ['grisalho','Grisalho','#93928c'],['branco','Branco','#e7e3d5'],
  ['descolorido','Descolorido','#f1d985'],['vermelho','Vermelho','#c12f35'],
  ['azul','Azul','#355cae'],['roxo','Roxo','#8d409d'],
].map(([id,label,color])=>Object.freeze({id,label,color})));

const styles=new Set(HAIR_STYLES.map(item=>item.id));
const colors=new Map(HAIR_COLORS.flatMap(item=>[[item.id,item.color],[item.color,item.color]]));
const cache=new WeakMap();
export const isHairStyle=style=>styles.has(style);
export const isHairColor=color=>typeof color==='string'&&(colors.has(color.toLowerCase())||/^#[0-9a-f]{6}$/i.test(color));
export const hairColorValue=color=>isHairColor(color)?colors.get(color.toLowerCase())||color.toLowerCase():null;
export const validHairSelection=selection=>!!selection&&isHairStyle(selection.style)&&isHairColor(selection.color);

function citizenSeed(citizen){
  const value=`${citizen?.bodyMetricsSeed??0}:${citizen?.id??citizen?.entity?.id??0}`;
  let seed=2166136261;
  for(let i=0;i<value.length;i++)seed=Math.imul(seed^value.charCodeAt(i),16777619);
  return seed>>>0;
}

/** Old saves receive a stable visual without changing simulation state during rendering. */
export function citizenHair(citizen){
  const stored=citizen?.appearance?.hair,previous=citizen&&cache.get(citizen),bodySeed=citizen?.bodyMetricsSeed??0,id=citizen?.id??citizen?.entity?.id??0;
  if(previous&&previous.style===stored?.style&&previous.color===stored?.color&&previous.bodySeed===bodySeed&&previous.id===id)return previous.value;
  const seed=citizenSeed(citizen);
  const value=Object.freeze({
    style:isHairStyle(stored?.style)?stored.style:HAIR_STYLES[seed%HAIR_STYLES.length].id,
    color:hairColorValue(stored?.color)||HAIR_COLORS[(seed>>>8)%5].color,
  });
  if(citizen)cache.set(citizen,{style:stored?.style,color:stored?.color,bodySeed,id,value});
  return value;
}

/** The barber commits a complete, validated selection after successful service. */
export function setCitizenHair(citizen,selection){
  if(!citizen||!validHairSelection(selection))return false;
  citizen.appearance={...citizen.appearance,hair:{style:selection.style,color:hairColorValue(selection.color)}};
  cache.delete(citizen);
  return true;
}
