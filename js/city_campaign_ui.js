import {CAMPAIGN_FORMATS,campaignFormat,campaignFormatOrDefault,campaignMaterialData} from './city_campaign_formats.js';
import {createCampaignCanvas} from './city_campaign_composition.js';
import {campaignMaterialKey} from './city_campaign_identity.js';
import {campaignPreviewPortrait} from './city_campaign_renderer.js';
import {campaignCandidates,campaignTracking,campaignInstallationActive} from './city_campaign_tracking.js';
import {formatMoney} from './city_ui_format.js';

const statusLabels={assigned:'Equipe a caminho',active:'Em execução',completed:'Concluído',interrupted:'Interrompido'};
export const campaignMissionLabel=mission=>campaignFormatOrDefault(mission.campaignFormat,mission.kind).label;
export const campaignMissionStatus=mission=>statusLabels[mission.status]||mission.status;

/** A window owns one preview; changing candidate, format or side replaces its cached image. */
export function renderCampaignStudio(ui,p,election,nomination,{formatId=null}={}){
  const selected=campaignFormat(formatId||ui.campaignPreviewFormat)||campaignFormat('santinho');
  if(!formatId)ui.selectControl(p,'Material da identidade eleitoral',CAMPAIGN_FORMATS.map(f=>[f.id,f.label]),selected.id,value=>{ui.campaignPreviewFormat=value;ui.campaignPreviewSide='front';});
  const data=campaignMaterialData(ui.city,election,nomination,{campaignFormat:selected.id});
  renderCampaignMaterialPreview(ui,p,data,{formatId:selected.id});
  p.kv('Material por contrato',`${selected.quantity} ${ui.city.economy.goods[selected.good]?.label||selected.good}`);
  return selected;
}

/** Render the preserved contents of an actual printed copy as well as a studio draft. */
export function renderCampaignMaterialPreview(ui,p,data,{formatId=null}={}){
  const selected=campaignFormat(formatId||data.campaignFormat)||campaignFormatOrDefault(null,data.kind||'pamphlet');
  const side=selected.sides===2&&ui.campaignPreviewSide==='back'?'back':'front';
  if(selected.sides===2)p.buttons([{label:'FRENTE',selected:side==='front',click:()=>{ui.campaignPreviewSide='front';}},{label:selected.id==='folder'?'INTERIOR':'VERSO',selected:side==='back',click:()=>{ui.campaignPreviewSide='back';}}]);
  p.note(selected.description);
  const aspect=selected.width/selected.height,
    height=Math.min(310,p.w*.8),width=Math.min(p.w,height*aspect),drawHeight=width/aspect;
  if(p.visible(drawHeight)&&p.ui?.ctx&&typeof document!=='undefined'){
    const photo=campaignPreviewPortrait(ui.city,data),key=campaignMaterialKey(data,photo.version,{format:selected,side,width:512,height:512});
    let preview=ui.campaignPreview;
    if(preview?.key!==key){
      preview={key,canvas:null};ui.campaignPreview=preview;
      const refresh=()=>{if(ui.campaignPreview===preview)preview.canvas=createCampaignCanvas(data,{format:selected,side,portrait:photo.portrait,onReady:refresh,longEdge:768});};
      refresh();
    }
    if(preview.canvas){const ctx=p.ui.ctx;ctx.save();ctx.imageSmoothingEnabled=true;ctx.drawImage(preview.canvas,p.x+(p.w-width)/2,p.y,width,drawHeight);ctx.restore();}
  }
  p.y+=drawHeight+8;
  p.kv(selected.fold?'Formato aberto':'Formato acabado',`${selected.width} × ${selected.height} cm${selected.sides===2?' · frente e verso':''}${selected.fold?' · uma dobra':''}`);
  return selected;
}

export function renderCampaignProduction(ui,p,election,{candidateId=null}={}){
  const city=ui.city,materials=city.politics.campaigns.getMaterials(),rows=materials.missions.filter(m=>m.electionId===election.id&&(candidateId==null||m.candidateId===candidateId));
  if(!rows.length){p.note('Nenhum material contratado nesta campanha.');return;}
  const active=rows.filter(m=>['assigned','active'].includes(m.status)),completed=rows.filter(m=>m.status==='completed');
  p.metrics([['CONTRATOS EM EXECUÇÃO',active.length],['CONTRATOS CONCLUÍDOS',completed.length]]);
  const formats=new Map();
  for(const row of rows){const label=campaignMissionLabel(row),entry=formats.get(label)||{count:0,spent:0};entry.count++;entry.spent+=row.paid||0;formats.set(label,entry);}
  p.table([{label:'Material',weight:2},{label:'Contratos'}],[...formats].map(([label,row])=>({cells:[label,row.count]})));
  for(const mission of rows.slice(-8).reverse())p.record(`${campaignMissionLabel(mission)} · ${campaignMissionStatus(mission)}`,`${mission.quantity} ${city.economy.goods[mission.good]?.label||mission.good}${mission.reason?` · ${mission.reason}`:''}`,()=>mission.eventId&&ui.openEvent(mission.eventId));
}

const trackingViews=[['overview','Resumo'],['installations','Instalações no mapa'],['contracts','Contratos'],['copies','Exemplares'],['advertisements','Jornais'],['identity','Prévia dos formatos']];
const stamp=value=>Number.isFinite(value)?`Dia ${Math.floor(value/1440)+1}, ${String(Math.floor(value%1440/60)).padStart(2,'0')}:${String(Math.floor(value%60)).padStart(2,'0')}`:'Não registrado';
const installationLabel=d=>d.kind==='window_flag'?'Bandeira de janela':d.kind==='roof_flag'?'Bandeira de telhado':d.source==='rally'?'Bandeira de bandeiraço':campaignMissionLabel(d);
const installationStatus=(city,d)=>campaignInstallationActive(city,d)?'Instalada':d.entity?.destroyed?'Retirada':'Prazo encerrado';
const pointLabel=point=>Number.isFinite(point?.x)&&Number.isFinite(point?.y)?`(${point.x.toFixed(1)}, ${point.y.toFixed(1)})`:'Local não registrado';
const buildingName=(city,id)=>city.building?.(id)?.entity?.properties?.name||null;
const accountName=(city,id)=>id==null?'Não registrado':city.accountName?.(id)||String(id);
const formatId=row=>campaignFormatOrDefault(row.campaignFormat,row.kind).id;

export function openCampaignTracking(ui,election,candidateId=null,{view='overview',itemId=null}={}){
  return ui.openPanel({tab:'government',selected:null,views:{government:'elections'},politicsTab:'campaign',campaignElectionId:election?.id??null,campaignCandidateId:candidateId,campaignTrackingView:view,campaignTrackingItemId:itemId,campaignTrackingStatus:'all',campaignTrackingFormat:'all',campaignTrackingPage:0,query:'',recordWindow:false});
}

export function renderBuildingCampaignMaterials(ui,p,building){
  const city=ui.city,rows=(city.politics.campaigns.materials?.decorations||[]).filter(d=>d.buildingId===building.id&&campaignInstallationActive(city,d));
  if(!rows.length)return;
  ui.section(p,`campaign-materials:${building.id}`,`Propaganda eleitoral (${rows.length})`,()=>{
    p.table([{label:'Material',weight:2},{label:'Candidatura',weight:2},{label:'Instalado em'}],rows.map(d=>({cells:[installationLabel(d),d.candidateName,stamp(d.installedAt)],click:()=>{
      const election=[city.politics.active,city.politics.lastResult,...(city.politics.elections||[])].find(e=>e?.id===d.electionId);
      if(election)openCampaignTracking(ui,election,d.candidateId,{view:'installations',itemId:`installation:${d.id}`});
      else ui.select?.(d.entity);
    }})));
  });
}

function trackingRoute(ui,view,itemId=null){
  ui.openPanel({campaignTrackingView:view,campaignTrackingItemId:itemId,campaignTrackingPage:0,...(view!==ui.campaignTrackingView?{campaignTrackingStatus:'all',campaignTrackingFormat:'all'}:{})});
}
function trackingPages(ui,p,rows){
  const pages=Math.max(1,Math.ceil(rows.length/8)),page=Math.max(0,Math.min(pages-1,ui.campaignTrackingPage||0));
  p.note(`${rows.length} registro(s) · página ${page+1} de ${pages}`);
  if(pages>1)p.buttons([...(page>0?[{label:'ANTERIOR',click:()=>{ui.campaignTrackingPage=page-1;ui.resetScroll?.();}}]:[]),...(page+1<pages?[{label:'PRÓXIMA',click:()=>{ui.campaignTrackingPage=page+1;ui.resetScroll?.();}}]:[])]);
  return rows.slice(page*8,page*8+8);
}
function trackingFilters(ui,p,{formats=true,statuses=[]}={}){
  const change=(key,value)=>{ui[key]=value;ui.campaignTrackingItemId=null;ui.campaignTrackingPage=0;ui.resetScroll?.();};
  if(formats)ui.selectControl(p,'Formato do material',[['all','Todos os formatos'],...CAMPAIGN_FORMATS.map(f=>[f.id,f.label])],ui.campaignTrackingFormat||'all',value=>change('campaignTrackingFormat',value));
  if(statuses.length)ui.selectControl(p,'Situação',[['all','Todas as situações'],...statuses],ui.campaignTrackingStatus||'all',value=>change('campaignTrackingStatus',value));
  p.note('Use a busca para procurar por candidatura, material ou local.');
}
function matchesTracking(ui,text){return !ui.query||ui.matches?.(text)===true||(!ui.matches&&String(text).toLocaleLowerCase('pt-BR').includes(ui.query.toLocaleLowerCase('pt-BR')));}
function matchesFormat(ui,row){return !ui.campaignTrackingFormat||ui.campaignTrackingFormat==='all'||formatId(row)===ui.campaignTrackingFormat;}
function locateTracking(ui,p,point,label='LOCALIZAR NO MAPA'){
  if(Number.isFinite(point?.x)&&Number.isFinite(point?.y))p.button(label,()=>ui.camera?.(point.x,point.y));
}
function openPrintedCopy(ui,id){ui.openPanel({tab:'publications',selected:null,selectedPublicationId:id,publicationTab:'read',publicationOwner:null,publicationSourceEventId:null,query:''});}
function preservedMaterial(ui,p,data){
  if(!data){p.note('Este registro antigo não preservou uma composição gráfica.');return;}
  p.heading('MATERIAL PRESERVADO');
  if(data.candidateName)p.kv('Candidatura impressa',data.candidateName);
  if(data.slogan)p.kv('Slogan impresso',data.slogan);
  if(data.kind==='paint'||data.campaignFormat==='pintura'){
    p.kv('Cor da fachada',data.color||data.flag?.background||'Não registrada');
    p.note('Pintura com a cor partidária; este suporte não inclui letreiro com nome e número.');
  }else if(data.candidateAppearance)renderCampaignMaterialPreview(ui,p,data);
  else p.note('Registro antigo sem retrato preservado. O texto acima corresponde aos dados disponíveis da peça.');
  if(data.producerName||data.printerName)p.kv('Produção',data.producerName||data.printerName);
  if(data.contractorName)p.kv('Contratante',data.contractorName);
  if(data.printedAt!=null)p.kv('Produzido em',stamp(data.printedAt));
  if(data.printRun!=null)p.kv('Tiragem do contrato',data.printRun);
}
function trackingDetail(ui,p,rows,prefix,draw){
  const id=ui.campaignTrackingItemId;
  if(!id?.startsWith(`${prefix}:`))return false;
  p.button('VOLTAR À LISTA',()=>{ui.openPanel({campaignTrackingItemId:null});});
  const row=rows.find(row=>`${prefix}:${row.key??row.id}`===id);
  if(row)draw(row);else p.note('Este registro não está mais disponível nesta candidatura ou eleição.');
  return true;
}
/** Inspect the physical snapshot, including installations whose election was pruned from a legacy save. */
export function renderCampaignInstallationInspector(ui,p,d,{election=null}={}){
  const city=ui.city;
  election??=[city.politics?.active,city.politics?.lastResult,...(city.politics?.elections||[])].find(e=>e?.id===d.electionId);
  p.heading(installationLabel(d));p.kv('Candidatura',d.candidateName||'Não registrada');
  p.kv('Partido impresso',d.partyName||'Não registrado');
  p.kv('Número impresso',d.candidateNumber??d.partyNumber??'Não registrado');
  p.kv('Situação',installationStatus(city,d));
  p.kv('Local',buildingName(city,d.buildingId)||'Espaço aberto');p.kv('Coordenadas',pointLabel(d.entity));
  if(d.kind==='window_flag'){const unit=city.units?.get(d.unitId);p.kv('Janela',unit?`${unit.z+1}º andar · unidade ${unit.id}`:'Unidade não disponível');}
  if(d.controllerId!=null)p.kv('Autorização',d.voluntary?'Cedida voluntariamente':`Remunerada · ${formatMoney(d.fee||0)}`);
  p.kv('Instalada em',stamp(d.installedAt));p.kv('Prazo previsto',stamp(d.until));
  if(!d.entity?.destroyed)locateTracking(ui,p,d.entity);
  if(city.building?.(d.buildingId))p.button('ABRIR IMÓVEL',()=>ui.openBuilding(d.buildingId));
  if(city.society?.citizen?.(d.candidateId))p.button('ABRIR CANDIDATO',()=>ui.openCitizen(d.candidateId));
  if(d.partyId!=null&&city.politics?.party?.(d.partyId)&&ui.host)p.button('ABRIR PARTIDO',()=>ui.openParty(d.partyId));
  if(d.controllerId!=null&&city.society?.citizen?.(d.controllerId))p.button('RESPONSÁVEL PELO LOCAL',()=>ui.openCitizen(d.controllerId));
  if(election){
    p.button('ACOMPANHAR CAMPANHA',()=>openCampaignTracking(ui,election,d.candidateId));
    p.button('VER INSTALAÇÃO NA CENTRAL',()=>openCampaignTracking(ui,election,d.candidateId,{view:'installations',itemId:`installation:${d.id}`}));
    if(d.missionId!=null)p.button('VER CONTRATO',()=>openCampaignTracking(ui,election,d.candidateId,{view:'contracts',itemId:`mission:${d.missionId}`}));
  }
  if(d.rallyEventId!=null)p.button('VER BANDEIRAÇO',()=>ui.openEvent(d.rallyEventId));
  preservedMaterial(ui,p,d);
}
function renderInstallations(ui,p,election,tracking){
  const city=ui.city,rows=tracking.installations;
  if(trackingDetail(ui,p,rows,'installation',d=>renderCampaignInstallationInspector(ui,p,d,{election})))return;
  trackingFilters(ui,p,{statuses:[['installed','Instaladas'],['ended','Encerradas ou retiradas']]});
  const filtered=rows.filter(d=>matchesFormat(ui,d)&&(ui.campaignTrackingStatus==='all'||!ui.campaignTrackingStatus||(ui.campaignTrackingStatus==='installed')===campaignInstallationActive(city,d))&&matchesTracking(ui,`${d.candidateName} ${installationLabel(d)} ${buildingName(city,d.buildingId)||'Espaço aberto'}`));
  p.note('Inclui fachadas, paredes, bandeiras de janela e telhado e bandeiras plantadas em atos de rua.');
  for(const d of trackingPages(ui,p,filtered))p.record(`${installationLabel(d)} · ${d.candidateName}`,`${installationStatus(city,d)} · ${buildingName(city,d.buildingId)||'Espaço aberto'} · ${pointLabel(d.entity)} · ${stamp(d.installedAt)}`,()=>trackingRoute(ui,'installations',`installation:${d.id}`));
  if(!filtered.length)p.note('Nenhuma instalação neste filtro. Peças já removidas podem permanecer apenas no histórico dos contratos.');
}
function renderContracts(ui,p,tracking){
  const city=ui.city;
  if(trackingDetail(ui,p,tracking.missions,'mission',m=>{
    p.heading(`${campaignMissionLabel(m)} · contrato #${m.id}`);p.kv('Candidatura',m.candidateName);p.kv('Situação',campaignMissionStatus(m));
    p.kv('Etapa',m.stage==='pickup'?'Retirada no fornecedor':m.stage==='descending'?'Descida após instalação':m.kind==='pamphlet'?'Distribuição de exemplares':'Instalação no destino');
    p.kv('Quantidade',`${m.quantity} ${city.economy?.goods?.[m.good]?.label||m.good}`);p.kv('Pago',formatMoney(m.paid||0));
    p.kv('Contratado em',stamp(m.startedAt));p.kv('Fornecedor',buildingName(city,m.shopId)||accountName(city,m.shopId));
    p.kv('Destino',`${buildingName(city,m.destination?.buildingId)||'Ponto de rua'} · ${pointLabel(m.destination)}`);
    if(m.reason)p.kv('Ocorrência',m.reason);
    const worker=city.society?.citizen(m.workerId);p.kv('Trabalhador',worker?.entity?.properties?.name||'Não disponível');
    if(worker){p.button('ABRIR TRABALHADOR',()=>ui.openCitizen(worker.id));locateTracking(ui,p,worker.entity,'LOCALIZAR EQUIPE');}
    locateTracking(ui,p,m.destination,'LOCALIZAR DESTINO');
    if(city.building?.(m.shopId))p.button('ABRIR FORNECEDOR',()=>ui.openBuilding(m.shopId));
    if(m.eventId!=null)p.button('VER EVENTO DO CONTRATO',()=>ui.openEvent(m.eventId));
    const installation=tracking.installations.find(d=>d.missionId===m.id);if(installation)p.button('VER PEÇA INSTALADA',()=>trackingRoute(ui,'installations',`installation:${installation.id}`));
    if(m.kind==='pamphlet')p.kv('Entregues / produzidos',`${m.distributedCount||0} / ${m.docIds?.length||0}`);
    for(const id of m.docIds||[])if(city.publications?.documents.has(id))p.button(`ABRIR EXEMPLAR #${id}`,()=>openPrintedCopy(ui,id));
    if(m.materialData)preservedMaterial(ui,p,m.materialData);
    else p.note('A produção ainda não registrou uma tiragem. A aba Prévia dos formatos mostra a identidade atual da candidatura.');
  }))return;
  trackingFilters(ui,p,{statuses:[['assigned','Equipe a caminho'],['active','Em execução'],['completed','Concluídos'],['interrupted','Interrompidos']]});
  const rows=tracking.missions.filter(m=>matchesFormat(ui,m)&&(!ui.campaignTrackingStatus||ui.campaignTrackingStatus==='all'||m.status===ui.campaignTrackingStatus)&&matchesTracking(ui,`${m.candidateName} ${campaignMissionLabel(m)} ${buildingName(city,m.destination?.buildingId)||''} ${buildingName(city,m.shopId)||''} ${m.reason||''}`));
  for(const m of trackingPages(ui,p,rows))p.record(`${campaignMissionLabel(m)} · ${m.candidateName}`,`#${m.id} · ${campaignMissionStatus(m)} · ${m.quantity} unidade(s) · ${formatMoney(m.paid||0)}`,()=>trackingRoute(ui,'contracts',`mission:${m.id}`));
  if(!rows.length)p.note('Nenhum contrato neste filtro.');
}
function renderCopies(ui,p,tracking){
  const city=ui.city;
  if(trackingDetail(ui,p,tracking.copies,'copy',doc=>{
    p.heading(`#${doc.id} · ${doc.title}`);p.kv('Dono atual',accountName(city,doc.ownerAccountId));p.kv('Situação',doc.lost?'Perdido ou descartado':'Em circulação');p.kv('Edição',doc.sealed?'Impressa e fechada':'Registro antigo');
    p.button('ABRIR EXEMPLAR NO ACERVO',()=>openPrintedCopy(ui,doc.id));
    const owner=city.accounts?.get(doc.ownerAccountId);if(!doc.lost&&owner?.entity&&!owner.entity.destroyed)locateTracking(ui,p,owner.entity,'LOCALIZAR PORTADOR');
    preservedMaterial(ui,p,doc.campaignMaterial);
  }))return;
  trackingFilters(ui,p,{statuses:[['held','Em circulação'],['lost','Perdidos ou descartados']]});
  const rows=tracking.copies.filter(doc=>matchesFormat(ui,doc.campaignMaterial)&&(!ui.campaignTrackingStatus||ui.campaignTrackingStatus==='all'||(ui.campaignTrackingStatus==='lost')===!!doc.lost)&&matchesTracking(ui,`${doc.title} ${doc.campaignMaterial?.candidateName} ${accountName(city,doc.ownerAccountId)}`));
  p.note('Exemplares já produzidos, incluindo registros de perdas. O dono pode ser a equipe ou um eleitor; entregas são contadas pelos contratos.');
  for(const doc of trackingPages(ui,p,rows))p.record(`#${doc.id} · ${doc.title}`,`${doc.lost?'Perdido ou descartado':accountName(city,doc.ownerAccountId)} · ${stamp(doc.campaignMaterial?.printedAt)}`,()=>trackingRoute(ui,'copies',`copy:${doc.id}`));
  if(!rows.length)p.note('Nenhum exemplar neste filtro.');
}
const adStatus=order=>({queued:'Aguardando impressão',published:'Publicado',cancelled:'Cancelado'}[order.status]||order.status);
function renderAdvertisements(ui,p,tracking){
  const city=ui.city;
  if(trackingDetail(ui,p,tracking.advertisements,'advertisement',ad=>{
    p.heading('Anúncio eleitoral em jornal');p.kv('Redação',ad.building?.entity?.properties?.name||'Redação não disponível');p.kv('Situação',adStatus(ad));
    p.kv('Candidatura',ad.materialData?.candidateName||accountName(city,`citizen:${ad.order?.candidateId??ad.entry?.candidateId}`));
    if(ad.order)p.kv('Encomendado em',stamp(ad.order.requestedAt));
    p.kv('Custo da edição',formatMoney(ad.entry?.paidAmount??ad.order?.fee??0));
    if(ad.building){p.button('ABRIR REDAÇÃO',()=>ui.openBuilding(ad.building.id));locateTracking(ui,p,ad.building.door||ad.building.entity,'LOCALIZAR REDAÇÃO');}
    if(ad.entry){p.heading('ANÚNCIO IMPRESSO');p.note(ad.entry.text);}
    const copies=ad.documents.filter(doc=>!doc.lost);
    for(const doc of trackingPages(ui,p,copies))p.button(`ABRIR JORNAL #${doc.id}`,()=>openPrintedCopy(ui,doc.id));
    if(!copies.length)p.note(ad.status==='queued'?'Aguarda a próxima edição, papel e trabalho. A cobrança ocorre na impressão.':'Nenhum exemplar desta edição permanece em circulação.');
    if(ad.materialData){p.kv('Slogan preservado',ad.materialData.slogan||'Sem slogan');for(const promise of ad.materialData.promises||[])p.note(promise.title);}
  }))return;
  trackingFilters(ui,p,{formats:false,statuses:[['queued','Aguardando impressão'],['published','Publicados'],['cancelled','Cancelados']]});
  const rows=tracking.advertisements.filter(ad=>(!ui.campaignTrackingStatus||ui.campaignTrackingStatus==='all'||ad.status===ui.campaignTrackingStatus)&&matchesTracking(ui,`${ad.materialData?.candidateName||''} ${ad.building?.entity?.properties?.name||''} ${ad.entry?.text||''}`));
  for(const ad of trackingPages(ui,p,rows))p.record(ad.building?.entity?.properties?.name||'Jornal',`${ad.materialData?.candidateName||accountName(city,`citizen:${ad.order?.candidateId??ad.entry?.candidateId}`)} · ${adStatus(ad)} · ${ad.documents.filter(doc=>!doc.lost).length} exemplar(es) em circulação`,()=>trackingRoute(ui,'advertisements',`advertisement:${ad.key}`));
  if(!rows.length)p.note('Nenhum anúncio eleitoral neste filtro.');
}

/** Inspect existing campaign records; opening a preview never produces a physical copy. */
export function renderCampaignTracking(ui,p,election,nomination=null,{renderProfile=null}={}){
  const city=ui.city,tracking=campaignTracking(city,election,nomination?.citizenId??null),view=trackingViews.some(([id])=>id===ui.campaignTrackingView)?ui.campaignTrackingView:'overview';
  p.links(trackingViews.map(([id,label])=>({label,selected:view===id,click:()=>{ui.openPanel({campaignTrackingView:id,campaignTrackingItemId:null,campaignTrackingPage:0,campaignTrackingStatus:'all',campaignTrackingFormat:'all'});}})));
  if(view==='installations'){renderInstallations(ui,p,election,tracking);return;}
  if(view==='contracts'){renderContracts(ui,p,tracking);return;}
  if(view==='copies'){renderCopies(ui,p,tracking);return;}
  if(view==='advertisements'){renderAdvertisements(ui,p,tracking);return;}
  if(view==='identity'){
    p.heading('PRÉVIA ANTES DA PRODUÇÃO');p.note('Esta prévia usa a identidade atual. Exemplares e instalações já produzidos conservam o conteúdo da sua tiragem.');
    if(nomination)renderCampaignStudio(ui,p,election,nomination);else p.note('Escolha uma candidatura para visualizar os formatos.');return;
  }
  const s=tracking.summary;
  p.metrics([['CONTRATOS EM EXECUÇÃO',s.activeContracts],['CONTRATOS CONCLUÍDOS',s.completedContracts],['PEÇAS INSTALADAS',s.installed],['EXEMPLARES REGISTRADOS',s.producedCopies],['EXEMPLARES ENTREGUES',s.distributedCopies],['ANÚNCIOS PUBLICADOS',s.publishedAds],['ANÚNCIOS NA FILA',s.queuedAds]]);
  p.buttons([{label:'VER INSTALAÇÕES NO MAPA',click:()=>trackingRoute(ui,'installations')},{label:'ACOMPANHAR PRODUÇÃO',click:()=>trackingRoute(ui,'contracts')}]);
  p.note('Contratos concluídos incluem distribuição. Instalações contam apenas peças ativas; exemplares registrados incluem perdas preservadas no acervo.');
  if(nomination){
    const party=city.politics.party(nomination.partyId),finance=nomination.campaignFinance,team=(city.citizens||[]).filter(c=>c.campaign?.electionId===election.id&&c.campaign.candidateId===nomination.citizenId),known=(city.citizens||[]).filter(c=>c.political?.candidateContacts?.[`${election.id}:${nomination.citizenId}`]).length;
    p.kv('Slogan atual',nomination.slogan||'Sem slogan');p.kv('Equipe atual / eleitores que conhecem',`${team.length} / ${known}`);
    if(finance)p.kv('Doações recebidas / gastos',`${formatMoney(finance.received||0)} / ${formatMoney(finance.spent||0)}`);
    if(party){const account=city.accounts?.get(party.accountId??`party:${party.id}`);p.kv('Caixa atual do partido',account?formatMoney(account.balance):'Não registrado');}
    p.button('ABRIR FICHA DO CANDIDATO',()=>ui.openCitizen(nomination.citizenId));
    if(renderProfile)renderProfile(p);
  }else{
    p.heading('CANDIDATURAS');p.table([{label:'Candidatura',weight:2},{label:'Cargo'},{label:'Partido'}],campaignCandidates(election).map(c=>({cells:[c.name,(election.councilCandidates||[]).some(n=>n.citizenId===c.citizenId)?'Vereador':'Prefeito',city.politics.party(c.partyId)?.short||'Partido encerrado'],click:()=>openCampaignTracking(ui,election,c.citizenId)})));
  }
  const events=(election.events||[]).filter(event=>!nomination||event.citizenIds?.includes(nomination.citizenId)||event.candidateId===nomination.citizenId||city.history?.get(event.eventId)?.citizenIds?.includes(nomination.citizenId)).slice().reverse();
  p.heading('ACONTECIMENTOS DA CAMPANHA');for(const event of trackingPages(ui,p,events))p.record(stamp(event.minute),event.message,event.eventId!=null?()=>ui.openEvent(event.eventId):null);
}
