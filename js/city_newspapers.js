import {gerarInformativoJornal,gerarMancheteJornal} from './gerador_textos_jornal.js';
import {anuncioDoEstabelecimento} from './city_commercial_text.js';
import {advertisementIdentity} from './city_advertisement_identity.js';
export const NEWS_GENRES=['política','cotidiano','fofocas','alimentação','moda','economia','cultura','esportes'];
const interests=(c,g)=>((Math.imul(c.id+5,g.length*97)>>>0)%100)/100;
// Editorial variation must not consume the random draws used by campaign ads.
function editionRandom(city,b){let state=(Math.imul((b.id||0)+1,2654435761)^Math.imul(city.day+1,1597334677)^(city.initialSeed||0))>>>0;return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);}
export function newsroomGenre(b){return b.newsGenre||NEWS_GENRES[b.id%NEWS_GENRES.length];}
export function newspaperOffer(city,c,b){
  if(c.balance<city.economy.goods.jornais.price+city.currency.price(1500)||!b.inventory.jornais||interests(c,newsroomGenre(b))<.25)return null;
  const doc=city.publications.owned(b.accountId).find(d=>d.good==='jornais'&&!c.newspaperEditions?.includes(d.editionKey));
  return doc?{good:'jornais',documentId:doc.id,price:city.economy.goods.jornais.price,spec:{use:{need:'leisure',boost:8}}}:null;
}
export function printNewspaper(city,b,pages,editor){
  if(b.officialJournal)return city.officialJournal.print(b,pages,editor);
  const library=city.publications,genre=newsroomGenre(b);b.newsGenre=genre;
  // A single editorial selection per day; copies still require paper and paid labor.
  if(b.newsEditionDay!==city.day){
    b.newsEditionDay=city.day;const recent=city.history.entries.slice(-2500),random=editionRandom(city,b);
    const events=(Array.isArray(recent)?recent:[]).length?recent:city.events;
    const words={política:/govern|elei|corrup|prefeit|vereador|partid|promess|debate|entrevista/i,cotidiano:/moradia|fome|obra|morreu|nasceu|inaugur|estrada/i,fofocas:/romanc|amizad|inimig|casou|separ|escând|famil/i,alimentação:/colheu|alimenta|comida|marmita|cozinha|fome/i,moda:/roupa|tecido|confecção|loja/i,economia:/empresa|infla|preço|negócio|produção|emprego/i,cultura:/livro|publica|papel|cultura/i,esportes:/esport|jogo|lazer/i};
    const culturalSkill=city.politics?.secretaries?.find(row=>row.officeId==='education_culture')?.skill||0;
    b.newsArticles=[...events].filter(e=>e?.message&&!['finance','sale','publication'].includes(e.kind)&&city.minute-(e.minute||0)<7*1440).map(e=>({e,score:(words[genre].test(e.message)?10:0)+(/elei|inaugur|morreu|escând|promess|fome/i.test(e.message)?3:0)})).filter(r=>r.score>0).sort((a,b)=>b.score-a.score||(b.e.minute||0)-(a.e.minute||0)).slice(0,5+Math.floor(culturalSkill/25)).map(({e})=>({sourceEventId:e.id,sourceMinute:e.minute,text:e.message,headline:gerarMancheteJornal({genero:genre,texto:e.message,random}),truth:e.objectiveTruth??e.truth??null,type:'event',targetId:e.targetId??null,corruptionCaseId:e.corruptionCaseId??null}));
    if(!b.newsArticles.length)b.newsArticles=[{type:'information',...gerarInformativoJornal({genero:genre,random}),truth:null}];
    b.newsSponsored=[];const election=city.politics.active;
    for(const order of b.campaignAdOrders||[]){
      if(order.status!=='queued')continue;
      const nomination=election?.candidates?.find(n=>n.citizenId===order.candidateId&&n.partyId===order.partyId),party=city.politics.party(order.partyId),candidate=city.society.citizen(order.candidateId);
      if(election?.id!==order.electionId||election.status!=='campaign'||city.minute>=order.until||!nomination||!party?.active||!candidate||candidate.entity.destroyed){order.status='cancelled';order.cancelledAt=city.minute;continue;}
      if(b.newsSponsored.length>=2||b.newsSponsored.some(a=>a.candidateId===order.candidateId))continue;
      const payer=city.politics.partyAccount(party);if(!city.transfer(payer.accountId,b.accountId,order.fee,'Serviço: Anúncio político encomendado em jornal',{electionId:election.id,partyId:party.id,buildingId:b.id,adOrderId:order.id}))continue;
      const data={...order.campaignMaterial,printerName:b.entity.properties.name,producerName:b.entity.properties.name,producerId:b.id,contractorName:party.name,contractorAccountId:payer.accountId,printedAt:city.minute},text=`Publicidade paga: ${data.candidateName}, ${data.cargo}, número ${data.candidateNumber}.${data.viceName?` Vice: ${data.viceName}.`:''}${data.slogan?` ${data.slogan}.`:''} ${data.promises.map(p=>p.title).join('; ')}.`;
      b.newsSponsored.push({type:'propaganda',truth:null,text,targetId:nomination.citizenId,candidateId:nomination.citizenId,electionId:election.id,sponsorAccountId:payer.accountId,paidAmount:order.fee,adOrderId:order.id,campaignMaterial:data});
      nomination.campaignFinance??={received:0,spent:0,donors:[]};nomination.campaignFinance.spent+=order.fee;order.status='published';order.publishedAt=city.minute;order.editionKey=`${b.id}:${city.day}`;
      city.politics.campaigns.event(election,`${b.entity.properties.name} imprimiu anúncio pago de ${nomination.name}.`,'campaign-newspaper-published',[nomination.citizenId],{adOrderId:order.id,buildingId:b.id,paidAmount:order.fee});
    }
    if(election?.status==='campaign')for(const n of election.candidates.slice((b.id+city.day)%Math.max(1,election.candidates.length)).concat(election.candidates).slice(0,2)){
      if(b.newsSponsored.length>=2)break;
      if(city.politics.campaigns?.playerDirects?.(n)||b.newsSponsored.some(a=>a.candidateId===n.citizenId))continue;
      const candidate=city.society.citizen(n.citizenId),party=city.politics.party(n.partyId),payer=city.politics.partyAccount(party),fee=city.currency.price(1600);
      if(!candidate||!city.transfer(payer.accountId,b.accountId,fee,'Serviço: Anúncio político em jornal',{electionId:election.id,partyId:party.id,buildingId:b.id}))continue;
      const lie=city.random()>(candidate.traits?.honesty??.5),rival=election.candidates.find(a=>a.citizenId!==n.citizenId);
      b.newsSponsored.push({type:lie&&rival?'lie':'propaganda',truth:lie&&rival?false:null,text:lie&&rival?`Publicidade paga de ${n.name}: acusa ${rival.name} de um desvio inventado de verbas municipais.`:`Publicidade paga: ${n.name}, ${party.number} · ${n.promises.map(p=>p.title).join('; ')}.`,targetId:lie&&rival?rival.citizenId:n.citizenId,candidateId:n.citizenId,electionId:election.id,sponsorAccountId:payer.accountId,paidAmount:fee});
    }
    const businesses=(city.economy?.businesses||[]).filter(company=>company.active&&!company.municipal&&!company.entity?.destroyed&&company.ownerId!=null&&company.id!==b.id&&!b.newsSponsored.some(a=>a.type==='advertisement'&&a.buildingId===company.id));
    if(businesses.length){
      const cursor=b.commercialAdCursor||0;b.commercialAdCursor=cursor+businesses.length;
      const commercialFee=city.currency.price(180);
      let added=0;
      for(let k=0;k<businesses.length&&added<2&&b.newsSponsored.length<4;k++){
        const company=businesses[(cursor+k)%businesses.length];
        if((city.accounts?.get?.(company.accountId)?.balance||0)<commercialFee*2)continue;
        if(!city.transfer?.(company.accountId,b.accountId,commercialFee,'Serviço: Anúncio comercial em jornal',{companyId:company.id,buildingId:b.id}))continue;
        b.newsSponsored.push({type:'advertisement',truth:null,buildingId:company.id,text:anuncioDoEstabelecimento(city,company),...advertisementIdentity(city,company,editor),sponsorAccountId:company.accountId,paidAmount:commercialFee});
        added++;
      }
    }
  }
  const doc=library.stock(b,'jornais',pages);Object.assign(doc,{sealed:true,genre,editionKey:`${b.id}:${city.day}`,title:`${b.entity.properties.name} · ${genre} · dia ${city.day}`,editorId:editor.id});
  for(const article of [...b.newsSponsored,...b.newsArticles].slice(0,library.capacity(doc))){const item={...article,id:library.nextEntryId++,authorId:editor.id,authorName:editor.entity.properties.name,writtenAt:city.minute};const event=city.history.record('publication',item.text,[b.accountId],{kind:'newspaper-article',publicationId:doc.id,originalEventId:item.sourceEventId,truth:item.truth,sponsorAccountId:item.sponsorAccountId});item.eventId=event.id;doc.entries.push(Object.freeze(item));library.eventIndex.set(event.id,{documentId:doc.id,entry:item});}
  return doc;
}
