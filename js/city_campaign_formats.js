import {initializeBodyMetrics} from './city_body_metrics.js';
import {campaignPortraitPose} from './city_campaign_pose.js';
// Physical formats share the existing printed-sheet, cloth and paint chains.
// Dimensions describe finished pieces in centimetres; they are not election law.
const format=(id,label,kind,good,quantity,width,height,distribution,options={})=>Object.freeze({id,label,kind,good,quantity,width,height,distribution,shape:'rectangle',sides:1,panels:1,...options});
export const CAMPAIGN_FORMATS=Object.freeze([
  format('santinho','Santinho','pamphlet','panfletos',3,7,10,'handout',{sides:2,location:'portable',description:'Retrato e identificação na frente; apresentação e propostas no verso.'}),
  format('colinha','Colinha de votação','pamphlet','panfletos',3,7,10,'handout',{sides:2,location:'portable',description:'Cargos e números da chapa para consulta na votação.'}),
  format('santao','Santão','pamphlet','panfletos',3,15,21,'handout',{sides:2,location:'portable',description:'Apresentação e pautas em uma folha maior.'}),
  format('folder','Folder dobrado','pamphlet','panfletos',3,29.7,21,'handout',{sides:2,panels:4,fold:'half',location:'portable',description:'Folha dobrada com capa, apresentação e propostas.'}),
  format('praguinha','Praguinha circular','pamphlet','panfletos',3,7.5,7.5,'handout',{shape:'circle',location:'portable',description:'Exemplar circular portátil de identificação da candidatura.'}),
  format('cartazete','Cartazete','poster','panfletos',1,29.7,42,'wall',{location:'authorized-wall',description:'Cartaz de papel instalado em parede autorizada.'}),
  format('adesivo','Adesivo de parede','poster','panfletos',1,30,10,'wall',{shape:'strip',location:'authorized-wall',description:'Impresso horizontal fixado em parede autorizada.'}),
  format('bandeira','Bandeira','flag','bandeiras',1,110,80,'roadside',{shape:'flag',location:'street',description:'Bandeira de tecido instalada à beira da estrada.'}),
  format('faixa','Faixa de fachada','banner','faixas',1,240,90,'facade',{shape:'strip',location:'authorized-facade',description:'Faixa de tecido em fachada autorizada.'}),
  format('pintura','Pintura de fachada','paint','tinta',1,240,120,'facade',{location:'authorized-facade',description:'Pintura executada em fachada autorizada.'}),
]);
const formats=new Map(CAMPAIGN_FORMATS.map(row=>[row.id,row]));
const defaults=Object.freeze({pamphlet:'santinho',poster:'cartazete',flag:'bandeira',banner:'faixa',paint:'pintura',window_flag:'bandeira',roof_flag:'bandeira'});
export const campaignFormat=id=>typeof id==='string'?formats.get(id)||null:null;
export const campaignFormatsForKind=kind=>CAMPAIGN_FORMATS.filter(row=>row.kind===kind);
export function campaignFormatOrDefault(id,legacyKind=null){
  const row=campaignFormat(id),kind=['window_flag','roof_flag'].includes(legacyKind)?'flag':legacyKind;
  return row&&(!kind||row.kind===kind)?row:campaignFormat(defaults[kind])||campaignFormat('cartazete');
}

/** Snapshot only real nomination data; the renderer does not invent ballot digits. */
export function campaignMaterialData(city,election,nomination,{campaignFormat:formatId=null}={}){
  const party=city.politics.party(nomination.partyId),council=(election?.councilCandidates||[]).some(n=>n.citizenId===nomination.citizenId),role=nomination.candidateRole||(council?'vereador':'prefeito');
  const snapshot=n=>({candidateId:n.citizenId,candidateName:n.name,candidateRole:(election?.councilCandidates||[]).some(c=>c.citizenId===n.citizenId)?'vereador':'prefeito',candidateNumber:n.candidateNumber??n.number??n.partyNumber??city.politics.party(n.partyId)?.number??null,partyId:n.partyId,partyName:city.politics.party(n.partyId)?.name||'',partyShort:city.politics.party(n.partyId)?.short||''});
  const vice=nomination.viceId!=null?city.society.citizen(nomination.viceId):null,candidate=city.society.citizen(nomination.citizenId);
  const data={...snapshot(nomination),candidateRole:role,cargo:role==='vereador'?'Vereador':'Prefeito',campaignFormat:(campaignFormat(formatId)||campaignFormatOrDefault(null,council?'pamphlet':'poster')).id,electionId:election?.id??null,partyNumber:nomination.partyNumber??party?.number??null,flag:party?.flag?{...party.flag}:null,color:party?.flag?.background||null,slogan:nomination.slogan||null,viceId:nomination.viceId??null,viceName:nomination.viceName||vice?.entity?.properties?.name||null,vicePartyId:nomination.vicePartyId??null,vicePartyName:city.politics.party(nomination.vicePartyId)?.name||null,promises:(nomination.promises||[]).map(p=>({...p})),endorsements:(nomination.endorsementPartyIds||[nomination.partyId]).map(id=>city.politics.party(id)).filter(Boolean).map(p=>({partyId:p.id,name:p.name,short:p.short})),slate:[...(election?.candidates||[]).filter(n=>n.citizenId===nomination.citizenId),...(election?.round===2?[]:election?.councilCandidates||[]).filter(n=>n.partyId===nomination.partyId)].map(snapshot)};
  if(candidate){const render=candidate.entity?.properties?.render||{},metrics=initializeBodyMetrics({id:candidate.id,bodyHeightCm:candidate.bodyHeightCm,bodyWeightKg:candidate.bodyWeightKg,bodyMetricsSeed:candidate.bodyMetricsSeed},city.initialSeed??0);data.candidateSkinColor=candidate.skinColor??render.color??0xe8e8e8;data.candidateClothingColor=candidate.wardrobe?.[candidate.wearingIndex]?.color??null;data.candidateAppearance={id:candidate.id,skinColor:data.candidateSkinColor,bodyHeightCm:metrics.bodyHeightCm,bodyWeightKg:metrics.bodyWeightKg,bodyMetricsSeed:metrics.bodyMetricsSeed,render:{color:render.color??data.candidateSkinColor,size:render.size??1}};data.candidatePose={...campaignPortraitPose(data)};}
  return data;
}
