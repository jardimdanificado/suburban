import {CityCampaignMaterials,POSTER_DISPATCH_MINUTES} from './city_campaign_materials.js?v=upper-wall-advertising-1';
import {describePromise} from './city_mandates.js?v=mandate-one-pass-1';
import { ROAD_TILES, tileAt } from './city_terrain.js?v=entrance-retaining-clearance-1';
import {issuePartyCap} from './city_party_caps.js?v=party-apparel-1';
import {SUBSTANCES} from './city_substance_catalog.js';
import {substanceStance} from './city_substances.js?v=economic-flow-7';
import {gerarFalaCampanha} from './gerador_falas_campanha.js';
import {campaignMaterialData} from './city_campaign_formats.js';
import {gerarSloganPartidario} from './gerador_slogans_politicos.js';
const clamp=(n,a=0,b=100)=>Math.max(a,Math.min(b,n));
const DEBATE_METRICS=[
  [/emprego|renda/,['employed','wage','publicJobs','companyProductivity','smallFirms']],
  [/habita|aluguel/,['housed','publicHomes','rentVouchers']],
  [/imposto|receita/,['treasuryHealth','operatingHealth','tax','inflation']],
  [/sa[uú]de|alimenta/,['health','fed','foodReserve','foodVariety','kitchens']],
  [/ruas|transporte|ilumina/,['connected','lamps','deliveries']],
  [/pequenos neg[oó]cios|mercados/,['smallFirms','marketRecoveries','companyProductivity']],
  [/educa[cç][aã]o|cultura/,['literacy','readers','publishedTexts']],
];
function topicalPromises(topic,nomination){const metrics=DEBATE_METRICS.find(([pattern])=>pattern.test(topic.toLocaleLowerCase('pt-BR')))?.[1];return (nomination.promises||[]).filter(promise=>metrics?.includes(promise.metric)||topic.toLocaleLowerCase('pt-BR').includes('imposto')&&promise.metric.startsWith('salesTax_'));}
function issuePosition(city,nomination,topic){
  const person=city.society.citizen(nomination.citizenId),lower=topic.toLocaleLowerCase('pt-BR'),matches=Object.entries(SUBSTANCES).filter(([id,spec])=>lower.includes(spec.label.toLocaleLowerCase('pt-BR'))||lower.includes(id.replace('_',' ')));
  if(matches.length)return matches.map(([id,spec])=>{const stance=substanceStance(person,id);return `${spec.label}: ${stance>.5?'regulamentar com baixa restrição':stance<-.35?'proibir':'manter sob regulação'}`;}).join('; ');
  if(/seguran[cç]a|liberdade/.test(lower)){const liberty=city.politics.party(nomination.partyId)?.ideology.liberty??0;return liberty>.3?'proteger liberdades civis e fiscalizar a atuação policial':liberty<-.3?'reforçar a autoridade pública com fiscalização e responsabilização':'combinar segurança pública com garantias civis';}
  return 'publicar metas, custos e resultados para acompanhamento dos moradores';
}

export class CityCampaigns {
  constructor(city){this.city=city;this.lastRallyHour=null;}
  streetPoints(limit=48,origin=null){
    const city=this.city,hour=Math.floor(city.minute/60);
    if(this.trafficPointHour!==hour){this.trafficPointCache=[...city.traffic].sort((a,b)=>b[1]-a[1]).map(([key])=>{const [x,y]=key.split(',').map(Number);return {x:x+.5,y:y+.5};}).filter(p=>ROAD_TILES.has(tileAt(city.world,Math.floor(p.x),Math.floor(p.y))));this.trafficPointHour=hour;}
    const traffic=this.trafficPointCache||[];
    const revision=city.world.revision??0;
    if(this.roadPointRevision!==revision){const points=[];for(let y=0;y<city.world.height;y++)for(let x=0;x<city.world.width;x++)if(ROAD_TILES.has(tileAt(city.world,x,y)))points.push({x:x+.5,y:y+.5});this.roadPointCache=points;this.roadPointRevision=revision;}
    const roads=this.roadPointCache||[],points=[...traffic,...roads.filter((_,i)=>i%4===0)];
    if(origin)points.sort((a,b)=>Math.hypot(a.x-origin.x,a.y-origin.y)-Math.hypot(b.x-origin.x,b.y-origin.y));
    const spread=[];for(const point of points)if(spread.every(p=>Math.hypot(p.x-point.x,p.y-point.y)>=3)){spread.push(point);if(spread.length>=limit)break;}return spread;
  }
  getMaterials(){return this.materials??=new CityCampaignMaterials(this.city);}
  syncPresence(election){
    const city=this.city,p=city.politics,visible=new Set();
    for(const party of p.parties.filter(x=>x.active))for(const id of party.memberIds){const c=city.society.citizen(id);if(!c||c.entity.destroyed)continue;visible.add(id);c.campaignPresence={electionId:election.id,partyId:party.id,partyFlag:party.flag,color:party.flag.background};issuePartyCap(p,party,c);}
    for(const c of city.citizens)if(c.campaignPresence?.electionId===election.id&&!visible.has(c.id))c.campaignPresence=null;
    // Walking to work, meals or the toilet still exposes nearby residents to the
    // party's clothing and flag. A short, bounded pass records incidental contact.
    const activeParties=p.parties.filter(x=>x.active),partyLimit=Math.max(2,Math.floor(48/Math.max(1,activeParties.length))),nearbyVoters=new Map();let voterOrder=0,total=0;
    for(const voter of city.citizens){const order=voterOrder++;if(voter.entity.destroyed||voter.indoorLocation||!city.society.isAdult(voter))continue;const key=`${Math.floor(voter.entity.x/2)},${Math.floor(voter.entity.y/2)}`;let bucket=nearbyVoters.get(key);if(!bucket)nearbyVoters.set(key,bucket=[]);bucket.push({voter,order});}
    for(const party of activeParties){let remaining=partyLimit;for(const id of party.memberIds){if(!remaining||total>=96)break;const member=city.society.citizen(id);if(!member||member.entity.destroyed||member.indoorLocation||member.mobilityTrip||member.ridingVehicleId)continue;
      const bx=Math.floor(member.entity.x/2),by=Math.floor(member.entity.y/2),candidates=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)candidates.push(...(nearbyVoters.get(`${bx+dx},${by+dy}`)||[]));candidates.sort((a,b)=>a.order-b.order);
      for(const {voter} of candidates){if(!remaining||total>=96)break;if(voter===member)continue;const dx=voter.entity.x-member.entity.x,dy=voter.entity.y-member.entity.y;if(dx*dx+dy*dy>3.2)continue;
        p.initializeCitizen(voter);const key=`passby:${election.id}:${party.id}:${Math.floor(city.minute/180)}`;if(voter.political.memories.some(m=>m.promiseKey===key))continue;const affinity=1-p.distance(voter.political.ideology,party.ideology)/2.8,effect=Math.max(-.35,Math.min(.65,(affinity-.4)*.8));p.remember(voter,{kind:'campaign-passing',electionId:election.id,partyId:party.id,promiseKey:key,effect,description:`Viu integrantes de ${party.short} passando pela rua com roupas e bandeiras do partido.`});remaining--;total++;}
    }}
  }
  media(election){
    const city=this.city;if(city.minute>=election.voteAt){for(const media of election.mediaEvents||[])if(['scheduled','live'].includes(media.status)){media.status='cancelled';for(const n of media.candidates){const c=city.society.citizen(n.citizenId);if(c?.task==='campaign-media'&&c.targetId===media.buildingId){c.task=null;c.targetId=null;c.path=[];}}}return;}election.mediaEvents??=[];
    const live=election.mediaEvents.slice().reverse().find(r=>['scheduled','live'].includes(r.status));if(live){live.buildingId??=live.hostId;live.scores??={};live.turns??=[];live.panelIds??=this.audience(Math.max(1,Math.ceil(city.citizens.length*.16))).map(voter=>voter.id);if(city.minute-live.startedAt>2*1440){live.status='cancelled';for(const n of live.candidates){const c=city.society.citizen(n.citizenId);if(c?.task==='campaign-media'&&c.targetId===live.buildingId){c.task=null;c.targetId=null;c.path=[];}}return;}const playerParty=city.mayorCampaign?.mode==='play'?city.mayorCampaign.partyId:null;if(live.candidates.some(n=>n.partyId===playerParty)&&!live.playerAccepted)return;if(!this.routeMediaCandidates(live))return;if(live.status==='scheduled'){live.status='live';live.liveAt=city.minute;}
      const slot=live.turns.length%live.candidates.length,nomination=live.kind==='debate'?live.candidates[slot]:live.candidates[0],round=Math.floor(live.turns.length/live.candidates.length)+1;
      if(nomination.partyId===playerParty&&!live.playerReply)return;
      const dialog=this.mediaDialog(live,nomination),turn={minute:city.minute,candidateId:nomination.citizenId,name:nomination.name,partyId:nomination.partyId,round,question:dialog.question,text:dialog.answer,tone:dialog.tone};
      if(['debate','interview'].includes(live.kind)){
        const person=city.society.citizen(nomination.citizenId),party=city.politics.party(nomination.partyId),panel=(live.panelIds||[]).map(id=>city.society.citizen(id)).filter(voter=>voter&&!voter.entity.destroyed),communication=clamp((person?.skills?.social??50)*(person?.substanceModifiers?.speech||1)),preparation=clamp((person?.skills?.governance??50)*(person?.substanceModifiers?.cognition||1)),relevantPromises=topicalPromises(live.topic,nomination).filter(pr=>!dialog.chosenMetric||pr.metric===dialog.chosenMetric),topicalPlan=relevantPromises.length>1?100:relevantPromises.length?80:45,affinity=panel.length&&party?panel.reduce((sum,voter)=>sum+clamp((1-city.politics.distance(voter.political.ideology,party.ideology)/2.8)*100),0)/panel.length:50,score=Math.max(0,Math.min(100,Math.round(communication*.35+preparation*.35+topicalPlan*.15+affinity*.15+(dialog.approach==='accountability'?(city.politics.partyOfId(city.economy.mayorId)?.id===nomination.partyId?(city.politics.approval-50)*.2:0):dialog.approach==='proposal'?3:dialog.approach==='attack'?-2:0)+(dialog.tone==='confrontational'?-4:dialog.tone==='cordial'?2:0)))),row=live.scores[nomination.citizenId]??={candidateId:nomination.citizenId,name:nomination.name,partyId:nomination.partyId,turns:0,total:0,communication:0,preparation:0,topicalPlan:0,audienceAffinity:0};row.turns++;row.total+=score;row.communication+=communication;row.preparation+=preparation;row.topicalPlan+=topicalPlan;row.audienceAffinity+=affinity;turn.score=score;turn.breakdown={communication,preparation,topicalPlan,audienceAffinity:Math.round(affinity)};
        const responseEffect=Math.max(-1.5,Math.min(1.5,(score-60)/24));for(const voter of panel){this.hearPromises(voter,nomination,election,'Debate transmitido pelo jornal');const voterAffinity=party?1-city.politics.distance(voter.political.ideology,party.ideology)/2.8:.5;city.politics.remember(voter,{kind:'debate-performance',electionId:election.id,partyId:nomination.partyId,candidateId:nomination.citizenId,mediaId:live.id,effect:responseEffect*(.6+Math.max(0,voterAffinity)*.4),description:`Avaliou a fala de ${nomination.name} na imprensa sobre ${live.topic}.`});}
      }else{for(const voter of (live.panelIds||[]).map(id=>city.society.citizen(id)).filter(voter=>voter&&!voter.entity.destroyed))this.hearPromises(voter,nomination,election,'Entrevista publicada pelo jornal');}
      live.turns.push(turn);this.event(election,`${nomination.name}, em ${live.kind==='debate'?'debate':'entrevista'} no jornal ${live.hostName}. ${turn.question?`Pergunta: “${turn.question}” `:''}Resposta: “${turn.text}”`,'campaign-media',[nomination.citizenId],{candidateId:nomination.citizenId,partyId:nomination.partyId,mediaId:live.id,topic:live.topic,host:live.hostName,round,score:turn.score,tone:turn.tone});
      const requiredTurns=live.kind==='debate'?live.candidates.length*2:2;if(live.turns.length>=requiredTurns){live.status='completed';live.finishedAt=city.minute;if(live.kind==='debate'){const ranking=Object.values(live.scores).map(row=>({...row,average:row.total/Math.max(1,row.turns)})).sort((a,b)=>b.average-a.average||a.candidateId-b.candidateId);live.winnerId=ranking.length&&(!ranking[1]||ranking[0].average-ranking[1].average>1)?ranking[0].candidateId:null;live.winnerName=live.winnerId==null?'Empate técnico':ranking[0].name;}for(const candidate of live.candidates){const person=city.society.citizen(candidate.citizenId);if(person?.task==='campaign-media'&&person.targetId===live.buildingId){person.task=null;person.targetId=null;person.path=[];person.action='Saiu da entrevista ou do debate no jornal';}}}
      return;}
    if(election.partyOnly)return;
    const last=election.mediaEvents.at(-1),interval=city.citizens.length>260?720:360;if(last&&city.minute-last.startedAt<interval)return;
    const hosts=city.economy.businesses.filter(b=>b.active&&!b.entity.destroyed&&b.type==='newsroom');if(!hosts.length)return;
    const kind=election.mediaEvents.length%3===2?'interview':'debate',candidates=this.sample(election.candidates.filter(n=>city.politics.party(n.partyId)?.active&&city.society.citizen(n.citizenId)),kind==='debate'?Math.min(3,election.candidates.length):1);if(!candidates.length)return;
    const topics=['emprego e renda','habitação e aluguel','impostos e receita municipal','saúde e alimentação','ruas, transporte e iluminação','pequenos negócios e mercados','educação e cultura','segurança e liberdade','café, álcool e tabaco','cannabis e aproveitamento do cânhamo','folha de coca, refinamento e fiscalização'];
    const host=hosts[Math.floor(city.random()*hosts.length)],topic=topics[Math.floor(city.random()*topics.length)],panelIds=this.audience(Math.max(1,Math.ceil(city.citizens.length*.16))).map(voter=>voter.id),record={id:(election.nextMediaId||1),kind,hostId:host.id,buildingId:host.id,hostName:host.entity.properties.name,topic,startedAt:city.minute,status:'scheduled',candidates,turns:[],panelIds,scores:{}};election.nextMediaId=record.id+1;election.mediaEvents.push(record);if(election.mediaEvents.length>24)election.mediaEvents.shift();city.log(`${record.hostName} convocou ${kind==='debate'?'um debate político':'uma entrevista de campanha'} presencial sobre ${topic}; as falas começam quando as candidaturas chegarem à redação.`,'government',candidates.map(n=>n.citizenId),{kind:'campaign-media-opened',electionId:election.id,mediaId:record.id,hostId:host.id,topic});
  }
  routeMediaCandidates(media){
    const city=this.city,host=city.building(media.buildingId);if(!host||host.entity.destroyed||!host.active){media.status='cancelled';media.cancelledAt=city.minute;return false;}
    if(city.minute-(media.startedAt||city.minute)>2*1440){media.status='cancelled';media.cancelledAt=city.minute;for(const n of media.candidates){const c=city.society.citizen(n.citizenId);if(c?.task==='campaign-media'&&c.targetId===host.id){c.task=null;c.targetId=null;c.path=[];}}return false;}
    let ready=true;for(const nomination of media.candidates){const c=city.society.citizen(nomination.citizenId);if(!c||c.entity.destroyed){media.status='cancelled';media.cancelledAt=city.minute;return false;}
      if(c.indoorLocation?.buildingId===host.id&&!c.indoorLocation.exiting&&!c.path.length&&c.task==='campaign-media'&&c.targetId===host.id)continue;
      if(c.sleep?.active||c.sleep?.minutes>0||c.ridingVehicleId||c.mobilityTrip||c.custody||city.urgentNeed(c)){ready=false;continue;}
      if(c.task!=='campaign-media'||c.targetId!==host.id){const path=city.findPath(c.entity,host.door);if(path===null){ready=false;continue;}c.task='campaign-media';c.targetId=host.id;c.path=path;c.action=`Indo presencialmente ao jornal ${media.hostName}`;}
      if(c.path.length||c.indoorLocation?.buildingId!==host.id||c.indoorLocation.exiting)ready=false;
    }
    if(!ready)return false;return true;
  }
  mediaDialog(media,nomination){
    const city=this.city,person=city.society.citizen(nomination.citizenId),trait=person?.traits||{},mods=person?.substanceModifiers||{},aggression=clamp((trait.riskTolerance??.5)*.42+(trait.empathy==null?0:(.5-trait.empathy)*.42)+(mods.aggression||0)*.55+(mods.intoxication||0)*.035,0,1),confusion=clamp((1-(mods.cognition||1))*.55+(mods.intoxication||0)*.035,0,.8),warmth=clamp((trait.empathy??.5)*.65+(person?.mood||0)/70,0,1),tone=aggression>.62?'confrontador':warmth>.62?'cordial':confusion>.32?'desinibido':'analítico',choice=nomination.partyId===city.mayorCampaign?.partyId?media.playerReply:null,selected=choice&&(nomination.promises||[]).find(pr=>pr.metric===choice.promiseMetric),proposalPromise=selected||topicalPromises(media.topic,nomination)[0],proposal=proposalPromise?describePromise(proposalPromise):issuePosition(city,nomination,media.topic),topic=media.topic.trim();
    const {question,answer}=gerarFalaCampanha({tema:topic,proposta:proposal,random:()=>city.random()});
    if(nomination.partyId===city.mayorCampaign?.partyId&&media.playerReply){
      delete media.playerReply;
      const text=choice.reply==='proposal'?answer:choice.reply==='accountability'?`Vamos prestar contas: ${city.politics.partyOfId(city.economy.mayorId)?.id===nomination.partyId?'a avaliação atual do governo é '+Math.round(city.politics.approval)+'%.':'atuamos na oposição e publicaremos nossos votos e compromissos.'}`:`Cobramos dos adversários resultados verificáveis sobre ${topic}. Nossa proposta: ${proposal}${/[.!?]$/u.test(proposal)?'':'.'}`;
      return {question,answer:text,tone:choice.tone,approach:choice.reply,chosenMetric:choice.promiseMetric};
    }
    return {question,answer,tone};
  }
  sample(rows,size){const pool=rows.slice();for(let i=0;i<Math.min(size,pool.length);i++){const j=i+Math.floor(this.city.random()*(pool.length-i));[pool[i],pool[j]]=[pool[j],pool[i]];}return pool.slice(0,size);}
  audience(size){const rows=this.city.citizens.filter(c=>!c.entity.destroyed&&this.city.society.isAdult(c)),independent=rows.filter(c=>!c.political?.partyId),first=this.sample(independent,Math.ceil(size*.85)),selected=new Set(first.map(c=>c.id));return first.concat(this.sample(rows.filter(c=>!selected.has(c.id)),Math.max(0,size-first.length)));}
  event(election,message,kind,ids=[],details={}){const event=this.city.log(message,'government',ids,{kind,electionId:election.id,...details});election.events.push({eventId:event.id,minute:this.city.minute,message,kind,...details});if(election.events.length>120)election.events.shift();const author=this.city.society.citizen(ids[0]);if(author&&['campaign-program','campaign-defamation','campaign-accountability','campaign-rally','campaign-media'].includes(kind))this.city.publications.preserveEvent(author,event,'propaganda');return event;}
  hearPromises(voter,nomination,election,source='Programa divulgado') {
    const p=this.city.politics,party=p.party(nomination.partyId);if(!party?.active||!this.city.society.citizen(nomination.citizenId))return;p.campaignContact(voter,nomination,election,source);
    voter.political.candidateContacts??={};const keys=Object.keys(voter.political.candidateContacts);if(keys.length>=96){const oldest=keys.sort((a,b)=>voter.political.candidateContacts[a].minute-voter.political.candidateContacts[b].minute)[0];delete voter.political.candidateContacts[oldest];}for(const [key,value]of Object.entries(voter.political.candidateContacts))if(value.electionId!==election.id&&this.city.minute-value.minute>30*1440)delete voter.political.candidateContacts[key];const contactKey=`${election.id}:${nomination.citizenId}`,old=voter.political.candidateContacts[contactKey];
    if(!old||this.city.minute-old.minute>=20){voter.political.candidateContacts[contactKey]={electionId:election.id,candidateId:nomination.citizenId,partyId:nomination.partyId,count:(old?.count||0)+1,minute:this.city.minute,source};election.contactedIds??=new Set();election.contactedIds.add(voter.id);}
    nomination.memoryPromises??=Object.freeze(nomination.promises.map(pr=>Object.freeze({title:pr.title,metric:pr.metric,baseline:pr.campaignBaseline,target:pr.target,attention:pr.attention,ambitionLabel:pr.ambitionLabel})));
    p.remember(voter,{kind:'campaign-promise',electionId:election.id,partyId:party.id,candidateId:nomination.citizenId,promiseKey:`promises:${election.id}:${nomination.citizenId}`,description:nomination.promises.length?`${source}: ${nomination.name} (${party.short}) prometeu ${nomination.promises.map(describePromise).join('; ')}.`:`${source}: conheceu ${nomination.name}, candidatura à Câmara por ${party.short}.`,effect:1,promises:nomination.memoryPromises});
  }
  poll(election){return this.city.politics.getResearch().request(election);}
  defame(nomination,election) {
    const city=this.city,p=city.politics,candidate=city.society.citizen(nomination.citizenId);if(!candidate||city.random()>(1-(candidate.traits?.honesty??.5))*.65)return;
    const opponents=election.candidates.filter(c=>c.citizenId!==nomination.citizenId);if(!opponents.length)return;const target=opponents[Math.floor(city.random()*opponents.length)];
    const accusations=['vai desviar o óleo dos postes','pretende abandonar as moradias populares','esconde um acordo para encarecer a comida','vai fechar as empresas e acabar com os empregos'];
    const claim=`${nomination.name} espalhou a alegação falsa de que ${target.name} ${accusations[Math.floor(city.random()*accusations.length)]}.`;
    const event=this.event(election,claim,'campaign-defamation',[nomination.citizenId,target.citizenId],{truth:false,accuserId:nomination.citizenId,targetId:target.citizenId});
    const listeners=this.sample(city.citizens.filter(c=>!c.entity.destroyed&&city.society.isAdult(c)),Math.max(1,Math.ceil(city.citizens.length*.12)));
    for(const listener of listeners){p.initializeCitizen(listener);const believes=city.random()<Math.max(.05,.65-(listener.political.criticalSense??.5)*.4-(p.distance(listener.political.ideology,p.party(target.partyId).ideology)<.4?.15:0));p.remember(listener,{kind:'defamation',electionId:election.id,partyId:target.partyId,candidateId:target.citizenId,accuserId:nomination.citizenId,eventId:event.id,believes,truth:false,effect:believes?-8:0,description:`Ouviu a acusação não comprovada contra ${target.name}; ${believes?'acreditou':'desconfiou'}.`});}
  }
  criticize(nomination,election){
    const city=this.city,p=city.politics,targets=election.candidates.filter(n=>n.citizenId!==nomination.citizenId);if(!targets.length)return;
    const target=targets[Math.floor(city.random()*targets.length)],scandal=p.scandals.filter(s=>s.proven&&(s.accusedId===target.citizenId||s.participantIds?.includes(target.citizenId))).sort((a,b)=>(b.severity||0)-(a.severity||0))[0];
    const term=p.mandates.terms.filter(t=>t.mayorId===target.citizenId||t.partyId===target.partyId).at(-1),broken=term?.promises.filter(pr=>!pr.fulfilled).sort((a,b)=>a.progress-b.progress)[0];
    if(!scandal&&!broken)return;
    const message=scandal?`${nomination.name} divulgou documentos de ${scandal.type}, envolvendo ${target.name} e ${(scandal.participantIds||[]).length} participantes.`:`${nomination.name} cobrou de ${target.name} o governo de ${term.mayorName}${term.mayorId!==target.citizenId?' de seu partido':''}: “${broken.title}”: início ${broken.baseline}, situação ${broken.current}, meta ${broken.target}.`;
    const event=this.event(election,message,'campaign-accountability',[nomination.citizenId,target.citizenId],{truth:true,targetId:target.citizenId,caseId:scandal?.id,termId:term?.id,metric:broken?.metric});
    for(const voter of this.sample(city.citizens.filter(c=>!c.entity.destroyed&&city.society.isAdult(c)),Math.ceil(city.citizens.length*.2))){p.initializeCitizen(voter);const loyalty=voter.political.partyId===target.partyId?voter.political.loyalty:0,critical=.5+(voter.political.criticalSense??.5)*.7-loyalty*.35;
      p.remember(voter,{kind:'campaign-accountability',electionId:election.id,candidateId:target.citizenId,partyId:target.partyId,caseId:scandal?.id,eventId:event.id,truth:true,effect:-(scandal?15:10+(broken?.attention??.4)*8)*critical,description:message});
      if(scandal){scandal.awareIds??=[];if(!scandal.awareIds.includes(voter.id))scandal.awareIds.push(voter.id);}
    }
  }
  factCheck(election) {
    const p=this.city.politics;
    for(const c of this.sample(this.city.citizens.filter(c=>!c.entity.destroyed&&c.political),Math.min(24,this.city.citizens.length))){const index=c.political.memories.findIndex(m=>m.electionId===election.id&&m.kind==='defamation'&&m.believes&&this.city.minute-m.minute>=360);if(index<0||this.city.random()>(c.political.criticalSense??.5)*.4)continue;const old=c.political.memories[index];c.political.memories[index]=Object.freeze({...old,believes:false,effect:0,corrected:true,description:'Verificou que a acusação de campanha era falsa.'});p.remember(c,{kind:'campaign-correction',electionId:election.id,candidateId:old.accuserId,effect:-5,description:'Perdeu confiança em quem difundiu uma mentira eleitoral.'});this.event(election,`${c.entity.properties.name} contestou uma mentira eleitoral.`,'campaign-fact-check',[c.id,old.accuserId],{parentEventId:old.eventId});}
  }
  buyVotes(nomination,election) {
    const city=this.city,p=city.politics,candidate=city.society.citizen(nomination.citizenId);if(!candidate||(candidate.traits?.honesty??.5)>.5||city.random()>.45)return;
    const targets=this.sample(city.citizens.filter(c=>!c.entity.destroyed&&city.society.isAdult(c)&&c.id!==candidate.id&&c.balance<city.currency.price(15000)&&!c.political?.bribes.some(b=>b.electionId===election.id)),3);
    for(const voter of targets){p.initializeCitizen(voter);const accepted=city.random()<Math.max(.02,.8-(voter.traits?.honesty??.5)*.7+(voter.needs.food<35?.15:0)),amount=city.currency.price(500+Math.floor(city.random()*1500));if(!accepted||p.partyAccount(p.party(nomination.partyId)).balance<amount)continue;const crime=p.crime(candidate,'vote-buying',p.partyAccount(p.party(nomination.partyId)).accountId,voter.accountId,amount,{electionId:election.id,voterId:voter.id});if(!crime)continue;const commitment=city.random()<.25+(voter.traits?.honesty??.5)*.5;voter.political.bribes.push(Object.freeze({electionId:election.id,candidateId:candidate.id,amount,accepted:true,commitment,caseId:crime.id}));if(voter.political.bribes.length>12)voter.political.bribes.shift();p.remember(voter,{kind:'vote-selling',electionId:election.id,candidateId:candidate.id,description:`Recebeu R$ ${(amount/100).toFixed(2)} por uma promessa ilegal de voto; o voto continua individual.`,effect:0});}
  }
  playerDirects(n){const s=this.city.mayorCampaign;return s?.mode==='play'&&s.status==='active'&&s.partyId===n.partyId&&(s.campaignControl==='manual'||s.programReview&&(s.programReview.originalCandidateId??s.programReview.candidateId)===n.citizenId);}
  recruit(n,e){
    const city=this.city,p=city.politics,party=p.party(n.partyId);if(!party||city.hour<7||city.hour>=21)return;
    const active=city.citizens.filter(c=>c.campaign?.electionId===e.id&&c.campaign.partyId===party.id).length;
    if(active>=Math.max(2,Math.min(6,Math.ceil(city.citizens.length/100))))return;
    const essential=new Set(['food','water','health','energy','hygiene','toilet','provisions','care','caregiving','workmeal','construction','vote','council-session','research','interview']);
    const essentialWork=new Set(['farm','bakery','kitchen','popular_refectory','builder','quarry','carrier','utility','clinic','mill','cleaner','waste_collector']);
    const candidates=city.citizens.filter(c=>!c.playerControlled&&!c.entity.destroyed&&city.society.isAdult(c)&&!p.officeHolder(c)&&!c.campaign&&!c.mobilityTrip&&!c.ridingVehicleId&&!c.deliveryId&&!c.cleaningJobId&&!c.conversation&&!c.workMeal&&!essential.has(c.task)&&!city.urgentNeed(c)&&Math.min(c.needs.food,c.needs.water,c.needs.energy,c.needs.toilet)>35&&(!['work','manage'].includes(c.task)||!essentialWork.has(city.building(c.jobId)?.type)&&!c.businessIds.some(id=>essentialWork.has(city.building(id)?.type)))&&p.distance(c.political?.ideology||party.ideology,party.ideology)<1.7);
    candidates.sort((a,b)=>Number(b.political?.partyId===party.id)-Number(a.political?.partyId===party.id)+(b.skills.social-a.skills.social)/300);
    const points=this.streetPoints(1);
    if(!points.length)return;
    for(const c of candidates.slice(0,8)){
      const localPoints=this.streetPoints(12,c.entity);let dest,path;
      const occupied=city.citizens.filter(other=>other.campaign?.destination&&other.campaign.electionId===e.id).map(other=>other.campaign.destination);
      const spread=localPoints.slice().sort((a,b)=>Math.min(30,...occupied.map(p=>Math.hypot(p.x-b.x,p.y-b.y)))-Math.min(30,...occupied.map(p=>Math.hypot(p.x-a.x,p.y-a.y))));
      for(let i=0;i<Math.min(12,spread.length);i++){const option=spread[i],route=city.findPath(c.entity,option);if(route!==null&&route.length<=60){dest=option;path=route;break;}}
      if(!dest)continue;
      const volunteer=c.political?.partyId===party.id&&(c.political.loyalty||0)>.6,fee=volunteer?0:city.currency.price(900);
      if(fee&&!city.transfer(p.partyAccount(party).accountId,c.accountId,fee,'Serviço: turno de campanha de rua',{electionId:e.id,partyId:party.id,workerId:c.id}))continue;
      n.campaignFinance??={received:0,spent:0,donors:[]};n.campaignFinance.spent+=fee;
      c.campaignInventory??={};
      if(!c.campaignInventory.bandeiras){const shop=city.economy.businesses.find(b=>b.active&&b.inventory.bandeiras>0);if(shop&&p.partyAccount(party).balance>=city.economy.goods.bandeiras.price&&city.transfer(p.partyAccount(party).accountId,shop.accountId,city.economy.goods.bandeiras.price,'Compra de bandeira para militante',{electionId:e.id,partyId:party.id})){shop.inventory.bandeiras--;n.campaignFinance.spent+=city.economy.goods.bandeiras.price;c.campaignInventory.bandeiras=1;city.economy.recordGoods('campaign-pickup','bandeiras',1,shop.id,c.id);}}
      const capGarmentId=issuePartyCap(p,party,c)?.garmentId||null;
      c.path=path;c.task='campaign';c.targetId=null;c.campaign={type:'canvass',electionId:e.id,candidateId:n.citizenId,partyId:party.id,partyNumber:party.number,speechColor:party.flag.background,partyFlag:party.flag,flag:c.campaignInventory.bandeiras?party.flag:null,capGarmentId,until:Math.min(e.voteAt,city.minute+240),destination:dest,fee};
      e.streetCampaign??={turns:0,paid:0};e.streetCampaign.turns++;e.streetCampaign.paid+=fee;
      c.action=`Campanha de rua: ${n.name}, ${party.number}`;break;
    }
  }
  rally(nomination,election,point=null) {
    const city=this.city,p=city.politics,party=p.party(nomination.partyId);if(!party?.active)return 0;
    const eligible=city.citizens.filter(c=>(c.political?.partyId===party.id||c.campaign?.partyId===party.id)&&!['paid','membership'].includes(c.campaign?.type)&&!p.officeHolder(c)&&!c.mobilityTrip&&!c.ridingVehicleId&&!c.entity.destroyed&&(!c.path.length||c.task==='campaign')&&!c.conversation&&!c.deliveryId&&!c.cleaningJobId&&!c.workMeal&&!['work','construction','manage','caregiving','food','provisions','water','energy','health','toilet','hygiene','care','workmeal'].includes(c.task)&&!city.urgentNeed(c));
    const participants=this.sample(eligible,6).sort((a,b)=>(b.campaignInventory?.bandeiras||0)-(a.campaignInventory?.bandeiras||0));if(!participants.length)return 0;
    const routes=this.streetPoints(12,point||participants[0].entity).filter(p=>!point||Math.hypot(p.x-point.x,p.y-point.y)<3);if(!routes.length)return 0;
    const destination=routes[Math.floor(city.random()*Math.min(4,routes.length))],gathering=this.streetPoints(24,destination).filter(point=>Math.hypot(point.x-destination.x,point.y-destination.y)<=5),planned=[];
    for(const c of participants){const point=gathering[planned.length%Math.max(1,gathering.length)]||destination,path=city.findPath(c.entity,point);if(path!==null&&path.length<=60)planned.push({c,path,point});}if(!planned.length)return 0;
    const event=this.event(election,`Bandeiraço ${party.short}: ${election.round===2?'campanha de segundo turno para prefeitura':'campanha conjunta para prefeitura e Câmara'}; ${planned.length} participantes a caminho.`,'campaign-rally',planned.map(r=>r.c.id),{partyId:party.id,candidateId:nomination.citizenId,x:destination.x,y:destination.y});
    for(const {c,path,point}of planned){const capGarmentId=issuePartyCap(p,party,c)?.garmentId||null;c.path=path;c.task='campaign';c.campaign={type:'rally',electionId:election.id,candidateId:nomination.citizenId,partyId:party.id,partyNumber:party.number,partyFlag:party.flag,flag:c.campaignInventory?.bandeiras?party.flag:null,capGarmentId,until:Math.min(election.voteAt,city.minute+240),destination:point,eventId:event.id};c.action=`Bandeiraço ${party.short}`;}return planned.length;
  }
  arrive(c) {
    if(c.campaign?.type==='paid')return this.getMaterials().work(c);
    if(c.campaign?.type==='membership')return this.city.politics.organization.arrive(c);
    const city=this.city,p=city.politics,campaign=c.campaign,e=p.active;if(!campaign||!e||e.status!=='campaign'||e.id!==campaign.electionId||city.minute>=campaign.until||city.urgentNeed(c)){c.campaign=null;c.task=null;return;}
    c.action=`${campaign.flag||campaign.type==='rally'?'Bandeiraço':'Conversa de campanha'} ${p.party(campaign.partyId).short}: apresentando propostas`;
    const nomination=e.candidates.find(n=>n.citizenId===campaign.candidateId);if(!nomination)return;
    if(campaign.type==='rally'&&!campaign.flagPlanted&&c.campaignInventory?.bandeiras>0&&campaign.destination&&Math.hypot(c.entity.x-campaign.destination.x,c.entity.y-campaign.destination.y)<=1.5){
      const party=p.party(campaign.partyId),candidate=city.society.citizen(nomination.citizenId),materials=this.getMaterials(),d={id:materials.nextId++,kind:'flag',source:'rally',partyId:party.id,partyNumber:party.number,candidateId:nomination.citizenId,candidateName:nomination.name,candidateSkinColor:candidate?.skinColor,candidateClothingColor:candidate?.wardrobe?.[candidate.wearingIndex]?.color,partyName:party.name,flag:party.flag,color:party.flag.background,electionId:e.id,until:e.voteAt,installedAt:city.minute,rallyEventId:campaign.eventId};
      Object.assign(d,campaignMaterialData(city,e,nomination,{campaignFormat:'bandeira'}));
      c.campaignInventory.bandeiras--;city.economy.consumed.bandeiras++;city.economy.recordGoods('campaign-rally-planting','bandeiras',1,null,null,{electionId:e.id,partyId:party.id,candidateId:nomination.citizenId});
      d.entity=city.createEntity({x:campaign.destination.x,y:campaign.destination.y,properties:{name:`Bandeira de ${nomination.name} · ${party.number}`,campaignDecoration:d,render:{size:1,color:parseInt(d.color.slice(1),16)}}});materials.decorations.push(d);campaign.flagPlanted=true;campaign.flag=null;
      this.event(e,`${c.entity.properties.name} fincou uma bandeira de ${party.short}, número ${party.number}, com a candidatura de ${nomination.name}.`,'campaign-flag-planted',[c.id,nomination.citizenId],{partyId:party.id,partyNumber:party.number,candidateId:nomination.citizenId,decorationId:d.id,x:d.entity.x,y:d.entity.y,rallyEventId:campaign.eventId});
    }
    if(city.minute-(campaign.lastOutreachAt??-Infinity)<30)return;campaign.lastOutreachAt=city.minute;
    for(const voter of city.citizens.filter(v=>!v.entity.destroyed&&!v.indoorLocation&&city.society.isAdult(v)&&Math.hypot(v.entity.x-c.entity.x,v.entity.y-c.entity.y)<5).slice(0,16)){this.hearPromises(voter,nomination,e,campaign.flag?'Bandeiraço de rua':'Conversa de campanha na rua');const council=e.councilCandidates.filter(n=>n.partyId===nomination.partyId);if(council.length){const n=council[(voter.id+c.id+Math.floor(city.minute/30))%council.length];this.hearPromises(voter,{...n,promises:[],endorsementPartyIds:[n.partyId]},e,'Candidato a vereador apresentado na rua');}p.remember(voter,{kind:'campaign-rally',electionId:e.id,partyId:nomination.partyId,candidateId:nomination.citizenId,promiseKey:`rally:${e.id}:${nomination.citizenId}`,effect:3,description:e.round===2?'Conheceu a chapa do segundo turno num bandeiraço.':'Conheceu a chapa conjunta para prefeitura e Câmara num bandeiraço.'});}
  }
  conversation(a,b) {
    const p=this.city.politics,e=p.active;const scandal=p.scandals.find(s=>s.awareIds?.includes(a.id)&&!s.awareIds.includes(b.id));if(scandal&&this.city.random()<.2){scandal.awareIds.push(b.id);p.remember(b,{kind:scandal.proven?'proven-scandal':'corruption-rumor',candidateId:scandal.accusedId,partyId:scandal.partyId,caseId:scandal.id,effect:scandal.proven?-10:-2,description:'Debateu uma denúncia de corrupção numa conversa.'});}if(!e||e.status!=='campaign'||this.city.random()>.2||!this.city.society.isAdult(a)||!this.city.society.isAdult(b))return;
    p.initializeCitizen(a);p.initializeCitizen(b);const nomination=e.candidates.find(n=>n.endorsementPartyIds.includes(a.political.partyId??a.political.sympathyPartyId));if(nomination)this.hearPromises(b,nomination,e,`Conversa com ${a.entity.properties.name}`);
  }
  daily(election) {
    for(const party of this.city.politics.parties){delete party.slogan;delete party.sloganVersion;}
    for(const nomination of election.candidates||[]){if(!nomination.slogan)nomination.slogan=gerarSloganPartidario({random:()=>this.city.random(),proposta:nomination.promises?.[0],cityName:this.city.municipalIdentity?.name});delete nomination.partySlogan;}
    for(const nomination of election.councilCandidates||[])delete nomination.slogan;
    const day=Math.floor((this.city.minute-election.startedAt)/1440);if(election.lastCampaignDay===day)return false;election.lastCampaignDay=day;
    for(const nomination of election.candidates.filter(n=>this.city.mayorCampaign?.programReview?.candidateId!==n.citizenId&&this.city.politics.party(n.partyId)?.active&&this.city.society.citizen(n.citizenId))){const candidate=this.city.society.citizen(nomination.citizenId);if(candidate)this.event(election,`${nomination.name} apresentou o programa sob o slogan “${nomination.slogan||'—'}”, pelo partido ${this.city.politics.party(nomination.partyId).name}: ${nomination.promises.map(describePromise).join('; ')}.`,'campaign-program',[nomination.citizenId],{candidateId:nomination.citizenId,partyId:nomination.partyId,truth:true,slogan:nomination.slogan,promises:nomination.promises.map(pr=>({...pr}))});const audience=this.audience(Math.max(1,Math.ceil(this.city.citizens.length*.2)));for(const c of audience)this.hearPromises(c,nomination,election);this.defame(nomination,election);this.criticize(nomination,election);this.buyVotes(nomination,election);}
    const materials=this.getMaterials();materials.plan(election);
    election.lastDailyPlanMinute=this.city.minute;
    if(this.city.hour>=7&&this.city.hour<22)materials.lastPosterPlanMinute=this.city.minute;
    this.poll(election);
    return true;
  }
  hourly(election){for(const c of this.city.citizens)if(c.campaign&&(this.city.minute>=c.campaign.until||this.city.urgentNeed(c))){if(c.campaign.type==='paid')this.getMaterials().release(c,'Necessidade pessoal ou fim do turno');else{c.campaign=null;if(c.task==='campaign'){c.task=null;c.path=[];}}}if(this.city.minute>=election.voteAt)return;this.syncPresence(election);this.media(election);for(const n of election.candidates)if(!this.playerDirects(n))this.recruit(n,election);const plannedDaily=this.daily(election);if(!plannedDaily&&election.lastDailyPlanMinute!==this.city.minute){const materials=this.getMaterials(),skipPoster=materials.lastPosterPlanMinute!=null&&this.city.minute-materials.lastPosterPlanMinute<POSTER_DISPATCH_MINUTES;materials.plan(election,skipPoster?{skipKinds:['poster']}:{});}this.city.politics.getResearch().request(election);this.factCheck(election);const hour=Math.floor(this.city.minute/60);if(this.lastRallyHour!==hour&&this.city.hour>=7&&this.city.hour<20&&this.city.hour%3===0){this.lastRallyHour=hour;for(const nomination of this.sample(election.candidates.filter(n=>!this.playerDirects(n)),2))this.rally(nomination,election);}}
}
