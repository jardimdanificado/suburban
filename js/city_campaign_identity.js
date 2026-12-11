import {campaignFormat,campaignFormatOrDefault} from './city_campaign_formats.js';

const HEX=/^#?(?:[\da-f]{3}|[\da-f]{6})$/i;
const SIGNATURE_COLORS=['#f2c14e','#51c7b4','#ed745c','#849bff'];

export function stableCampaignHash(value){
  const text=String(value??'');let hash=2166136261;
  for(let i=0;i<text.length;i++){hash^=text.charCodeAt(i);hash=Math.imul(hash,16777619);}
  return hash>>>0;
}

export function normalizeCampaignColor(value,fallback='#26364a'){
  if(typeof value!=='string'||!HEX.test(value.trim()))return fallback;
  let hex=value.trim().replace('#','');
  if(hex.length===3)hex=[...hex].map(c=>c+c).join('');
  return `#${hex.toLowerCase()}`;
}

export function relativeLuminance(color){
  const hex=normalizeCampaignColor(color).slice(1),channels=[0,2,4].map(index=>parseInt(hex.slice(index,index+2),16)/255)
    .map(value=>value<=.04045?value/12.92:((value+.055)/1.055)**2.4);
  return .2126*channels[0]+.7152*channels[1]+.0722*channels[2];
}

export function campaignContrast(a,b){
  const first=relativeLuminance(a),second=relativeLuminance(b);
  return (Math.max(first,second)+.05)/(Math.min(first,second)+.05);
}

export function readableCampaignInk(background){
  return campaignContrast('#ffffff',background)>=campaignContrast('#000000',background)?'#ffffff':'#000000';
}

export function campaignFormatId(data={},requested=null){
  const raw=requested??data.campaignFormat??data.format;
  const id=typeof raw==='string'?raw:raw?.id;
  if(id&&campaignFormat(id))return id;
  if(data.kind==='flag'||data.kind==='window_flag'||data.kind==='roof_flag')return 'bandeira';
  if(data.kind==='banner')return 'faixa';
  if(data.kind==='pamphlet')return 'santinho';
  return 'cartazete';
}

export function campaignCanvasAspect(data={},format=null){
  const fromSupport=data.kind==='poster'&&data.support?.paper,
    physical=fromSupport&&Number(fromSupport.width)/Number(fromSupport.height);
  if(Number.isFinite(physical)&&physical>=.45&&physical<=4)return physical;
  if(data.kind==='window_flag')return .7/.45;
  if(data.kind==='flag'||data.kind==='roof_flag')return 1.4/.8;
  if(data.kind==='banner'||data.kind==='poster')return 2;
  const value=format?.aspect??(typeof format==='number'?format:null),aspect=Number(value);
  if(Number.isFinite(aspect)&&aspect>=.45&&aspect<=4)return aspect;
  const objectAspect=Number(format?.width)/Number(format?.height);
  if(Number.isFinite(objectAspect)&&objectAspect>=.45&&objectAspect<=4)return objectAspect;
  const definition=campaignFormatOrDefault(campaignFormatId(data,format));
  return definition.width/definition.height;
}

export function campaignIdentity(data={}){
  const partyId=data.partyId??data.partyNumber??data.partyName??'party',candidateId=data.candidateId??data.candidateName??'candidate',
    partySeed=stableCampaignHash(`party:${partyId}`),candidateSeed=stableCampaignHash(`candidate:${candidateId}`),
    background=normalizeCampaignColor(data.flag?.background||data.color),foreground=normalizeCampaignColor(data.flag?.foreground,'#ffffff'),
    brandInk=readableCampaignInk(background),signature=SIGNATURE_COLORS[partySeed%SIGNATURE_COLORS.length],
    signatureInk=readableCampaignInk(signature);
  return Object.freeze({
    partyId,candidateId,background,foreground,brandInk,
    signature,signatureInk,paper:'#f4f2ec',paperInk:'#172334',muted:'#526175',
    family:partySeed%4,variant:candidateSeed%4,
    displayFont:partySeed%3===0?'Arial Black, Arial, Helvetica, sans-serif':'Arial, Helvetica, sans-serif',
    heavyFont:'Arial Black, Arial, Helvetica, sans-serif',
    numberFont:'Arial Black, Arial, Helvetica, sans-serif',
    readingFont:'Arial, Helvetica, sans-serif'
  });
}

export function campaignMaterialKey(data={},portraitVersion=0,options={}){
  return JSON.stringify([
    data.kind,campaignFormatId(data,options.format),options.side||'front',options.width||0,options.height||0,portraitVersion,
    data.partyId,data.partyNumber,data.partyName,data.partyShort,data.candidateId,data.candidateName,data.candidateNumber,data.candidateRole,data.officeLabel,data.cargo,
    data.slogan,data.flag,data.color,data.candidateAppearance,data.candidatePose,data.candidateSkinColor,data.candidateClothingColor,data.viceId,data.viceNumber,data.viceCandidateNumber,data.viceCandidateName,data.viceName,data.vicePartyName,data.endorsements,data.ticket,data.slate,data.promises,data.printRun,data.printerName,
    data.support?.paper?.width,data.support?.paper?.height,data.shape
  ]);
}

export function campaignTicketLines(data={}){
  const rows=Array.isArray(data.ticket)?data.ticket:Array.isArray(data.slate)?data.slate:[];
  const ticket=rows.map(row=>({
    role:String(row.role||row.office||row.cargo||row.candidateRole||''),
    name:String(row.name||row.candidateName||''),
    number:String(row.number??row.candidateNumber??row.partyNumber??''),
    partyName:String(row.partyName||'')
  })).filter(row=>row.role||row.name||row.number);
  const viceName=data.viceCandidateName||data.viceName||'';
  const viceNumber=data.viceNumber??data.viceCandidateNumber??'';
  if((viceName||viceNumber)&&!ticket.some(row=>row.name===String(viceName)&&/vice/iu.test(row.role)))ticket.push({role:'VICE-PREFEITO',name:String(viceName),number:String(viceNumber),partyName:String(data.vicePartyName||'')});
  return ticket;
}

export const campaignCompositionKey=campaignMaterialKey;

export function campaignPromiseLines(data={},limit=5){
  const source=data.promises||data.candidatePromises||data.proposals||[];
  if(!Array.isArray(source))return [];
  return source.slice(0,limit).map(item=>String(typeof item==='string'?item:item?.title||item?.label||'').trim()).filter(Boolean);
}
