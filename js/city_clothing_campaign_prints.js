import {campaignMaterialData} from './city_campaign_formats.js';

const copyFrozen=value=>{
  if(Array.isArray(value))return Object.freeze(value.map(copyFrozen));
  if(value&&typeof value==='object')return Object.freeze(Object.fromEntries(Object.entries(value).map(([key,item])=>[key,copyFrozen(item)])));
  return value;
};

/** Photograph only a real nomination while its election is campaigning.
 * The physical print retains the nomination and appearance from manufacture. */
export function makeCampaignShirtPrint(city,party,serial=1){
  const politics=city?.politics,election=politics?.active;
  if(!party?.flag||party.active===false||election?.status!=='campaign'||election.id==null)return null;
  if(Number.isFinite(election.voteAt)&&Number.isFinite(city.minute)&&city.minute>=election.voteAt)return null;
  const seen=new Set(),nominations=[
    ...(election.candidates||[]).map(nomination=>({nomination,office:'mayor'})),
    ...(election.round===2?[]:election.councilCandidates||[]).map(nomination=>({nomination,office:'council'}))
  ].filter(({nomination,office})=>{
    if(nomination.partyId!==party.id||nomination.citizenId==null||seen.has(nomination.citizenId))return false;
    const candidate=city.society?.citizen?.(nomination.citizenId);
    if(!candidate||candidate.dead||candidate.entity?.destroyed||candidate.political?.partyId!=null&&candidate.political.partyId!==party.id)return false;
    if(typeof politics.canRun==='function'?!politics.canRun(candidate,office,true):typeof politics.eligible==='function'&&!politics.eligible(candidate))return false;
    seen.add(nomination.citizenId);return true;
  });
  if(!nominations.length)return null;
  const index=Math.max(0,Math.floor(Number(serial)||1)-1),nomination=nominations[Math.floor(index/2)%nominations.length].nomination;
  const data=copyFrozen(campaignMaterialData(city,election,nomination,{campaignFormat:'santinho'}));
  const photoSide=index%2?'back':'front',layoutId=photoSide==='front'?'foto-retrato-frente':'foto-retrato-costas';
  return Object.freeze({
    artId:`campaign-shirt-${election.id}-${party.id}-${index+1}`,
    cacheKey:`campaign-shirt:${layoutId}:${JSON.stringify(data)}`,
    kind:'campaign-photo',garmentUV:'panels-v1',layoutId,photoSide,
    picture:Object.freeze({kind:'candidate',data}),
    electionId:data.electionId,candidateId:data.candidateId,candidateName:data.candidateName,candidateNumber:data.candidateNumber,
    partyNumber:data.partyNumber,partyFlag:data.flag,message:data.candidateName,color:data.flag.foreground,printedAt:city.minute??0
  });
}
