import {GIG_SERVICES,gigServiceLabel} from './city_gig_services.js';
import {GOODS} from './city_economy.js?v=regional-supply-5';
import {formatMoney as money} from './city_ui_format.js';
import {UI_COLORS as C} from './city_ui_widgets.js';

const PAGE_SIZE=20;
const ACTIVE=new Set(['open','working']);
const STATUS_FILTERS=[['all','Todos'],['open','Abertos'],['working','Em execução'],['completed','Concluídos'],['cancelled','Cancelados']];
const CATEGORIES=[
  ['all','Todas'],
  ['cleaning','Faxina'],
  ['repair','Reparos'],
  ['care','Cuidados'],
  ['garden','Jardinagem'],
  ['teaching','Ensino'],
  ['production','Produção'],
  ['art','Arte e anúncios'],
  ['resale','Revenda'],
  ['haul','Entregas'],
];
const CATEGORY_LABELS=Object.fromEntries(CATEGORIES);
const STATUS_LABELS={open:'Aberto',working:'Em execução',completed:'Concluído',cancelled:'Cancelado'};
const STATUS_COLORS={open:C.gold,working:C.cyan,completed:C.green,cancelled:C.red};
const AD_FORMATS={poster:'Cartaz colado',banner:'Faixa',graffiti:'Pichação publicitária'};
const stamp=n=>n==null?'—':`D${Math.floor(n/1440)+1} ${String(Math.floor(n%1440/60)).padStart(2,'0')}:${String(Math.floor(n%60)).padStart(2,'0')}`;
const entityName=entity=>entity?.properties?.name||'';

function gigCategory(job){
  const kind=job?.kind;
  if(kind==='street-resale')return 'resale';
  if(!kind||kind==='cleaning'||kind==='public-cleaning'||kind==='vehicle-wash')return 'cleaning';
  if(kind==='gardening')return 'garden';
  if(['art-installation','art-cleaning','art-removal'].includes(kind))return 'art';
  if(kind==='household-care')return 'care';
  if(kind==='repair'||kind==='equipment-repair')return 'repair';
  const effect=GIG_SERVICES[kind]?.effect;
  if(effect==='teaching')return 'teaching';
  if(effect==='production')return 'production';
  if(['care','sewing','laundry'].includes(effect))return 'care';
  if(['repair','equipment','vehicle'].includes(effect))return 'repair';
  return 'repair';
}

function accountOwnerTargets(city,accountId){
  if(!accountId)return {};
  const citizen=city.citizens?.find(c=>!c.entity?.destroyed&&c.accountId===accountId)||null;
  const building=city.buildings?.find(b=>!b.entity?.destroyed&&b.accountId===accountId)||null;
  return {citizen,building};
}

function findBuildingById(city,id){
  if(id==null)return null;
  return city.building?.(id)||city.buildings?.find(b=>b.id===id)||null;
}

function findCitizenById(city,id){
  if(id==null)return null;
  return city.society?.citizen?.(id)||city.citizens?.find(c=>c.id===id)||null;
}

function accountDisplay(city,accountId,fallback='Não identificado'){
  if(!accountId)return fallback;
  return city.accountName?.(accountId)||city.accounts?.get?.(accountId)?.name||fallback;
}

function gigLocationPoint(item){
  if(item.point&&Number.isFinite(item.point.x)&&Number.isFinite(item.point.y))return item.point;
  if(item.building?.door)return item.building.door;
  if(item.building?.entity)return item.building.entity;
  if(item.shipment?.seller?.door)return item.shipment.seller.door;
  if(item.shipment?.seller?.entity)return item.shipment.seller.entity;
  return null;
}

/** Collect all CityGigs orders and informal freight hauls into one normalized list. */
export function collectUnifiedGigs(city){
  const items=[];
  for(const job of city.gigs?.jobs||[]){
    const building=findBuildingById(city,job.buildingId);
    const workerId=job.completedBy??job.workerId??null;
    const worker=findCitizenById(city,workerId);
    const beneficiary=findCitizenById(city,job.beneficiaryId);
    const category=gigCategory(job);
    const baseLabel=gigServiceLabel(job);
    const service=job.advertisement?`Anúncio comercial (${AD_FORMATS[job.advertisement.format]||job.advertisement.format||'publicidade'})`:baseLabel;
    const buildingLabel=job.kind==='street-resale'&&job.supplierIds?.length>1?`${job.supplierIds.length} empresas fornecedoras`:entityName(building?.entity)||(job.kind==='public-cleaning'?'Via pública':'Imóvel removido');
    const payerName=accountDisplay(city,job.payerAccountId);
    const workerName=entityName(worker?.entity);
    const status=job.status||'open';
    const consign=job.consignment;
    const resaleProgress=consign?`${consign.totalSold||0} vend. / ${consign.totalBorrowed||0} empr.`:'';
    const subtitleParts=[
      CATEGORY_LABELS[category],
      STATUS_LABELS[status]||status,
      workerName||payerName,
      consign?resaleProgress:(status==='working'&&job.required?`${Math.floor(job.progress||0)}/${job.required}`:''),
      status==='cancelled'&&job.cancelReason?job.cancelReason:'',
      status==='open'&&job.waitingReason?job.waitingReason:'',
    ].filter(Boolean);
    items.push({
      id:`gig:${job.id}`,
      source:'gig',
      rawId:job.id,
      category,
      categoryLabel:CATEGORY_LABELS[category],
      status,
      statusLabel:STATUS_LABELS[status]||status,
      title:`#${job.id} · ${service} · ${buildingLabel}`,
      service,
      subtitle:subtitleParts.join(' · '),
      fee:job.fee||0,
      job,
      building,
      buildingLabel,
      payerAccountId:job.payerAccountId,
      payerName,
      workerId,
      worker,
      workerName,
      beneficiary,
      point:job.point||null,
      createdAt:job.createdAt??0,
      completedAt:job.completedAt??null,
      searchText:[
        `#${job.id}`,job.id,service,baseLabel,CATEGORY_LABELS[category],STATUS_LABELS[status]||status,
        buildingLabel,payerName,workerName,entityName(beneficiary?.entity),
        job.artwork?.message,job.program,job.cancelReason,job.waitingReason,
      ].filter(Boolean).join(' '),
    });
  }
  for(const s of city.logistics?.shipments||[]){
    if(s.carrierId||!(s.fee>0))continue;
    let status=null;
    if(!s.driverId&&!['delivered','cancelled'].includes(s.status))status='open';
    else if(s.driverId&&s.informalDriverId===s.driverId&&!['delivered','cancelled'].includes(s.status))status='working';
    else if(s.status==='delivered'&&s.informalDriverId!=null)status='completed';
    if(!status)continue;
    const goodLabel=city.economy?.goods?.[s.good]?.label||GOODS[s.good]?.label||s.good;
    const sellerBuilding=s.seller?.id!=null?findBuildingById(city,s.seller.id):null;
    const buyerBuilding=s.buyer?.id!=null?findBuildingById(city,s.buyer.id):null;
    const sellerName=entityName(sellerBuilding?.entity)||s.seller?.entity?.properties?.name||s.seller?.name||'Origem';
    const buyerName=entityName(buyerBuilding?.entity)||s.buyer?.entity?.properties?.name||s.buyer?.name||'Destino';
    const workerId=status==='open'?null:(s.informalDriverId??s.driverId??null);
    const worker=findCitizenById(city,workerId);
    const workerName=entityName(worker?.entity);
    const payerAccountId=s.payerAccountId||s.buyer?.accountId||null;
    const payerName=accountDisplay(city,payerAccountId,buyerName);
    const leg=status==='working'?(worker?.deliveryLeg==='delivery'?'a caminho do destino':'indo buscar a carga'):'';
    const subtitleParts=[
      'Entregas',
      status==='working'?'Em entrega':status==='completed'?'Entregue':'Aberto',
      `${sellerName} → ${buyerName}`,
      workerName||'',
      leg,
    ].filter(Boolean);
    items.push({
      id:`haul:${s.id}`,
      source:'haul',
      rawId:s.id,
      category:'haul',
      categoryLabel:'Entregas',
      status,
      statusLabel:status==='working'?'Em entrega':status==='completed'?'Entregue':'Aberto',
      title:`Frete #${s.id} · ${goodLabel} × ${s.quantity}`,
      service:`Frete informal (${goodLabel} × ${s.quantity})`,
      subtitle:subtitleParts.join(' · '),
      fee:s.fee||0,
      shipment:s,
      goodLabel,
      sellerBuilding,
      buyerBuilding,
      sellerName,
      buyerName,
      payerAccountId,
      payerName,
      workerId,
      worker,
      workerName,
      point:s.position||null,
      createdAt:s.createdAt??0,
      completedAt:s.completedAt??null,
      searchText:[
        `#${s.id}`,s.id,'frete informal entregas transporte',goodLabel,s.good,
        sellerName,buyerName,payerName,workerName,STATUS_LABELS[status]||status,
      ].filter(Boolean).join(' '),
    });
  }
  const rank=item=>item.status==='working'?0:item.status==='open'?1:item.status==='completed'?2:3;
  items.sort((a,b)=>rank(a)-rank(b)||((b.completedAt??b.createdAt)-(a.completedAt??a.createdAt))||(b.rawId-a.rawId));
  return items;
}

function renderGigDetail(ui,p,item,clearDetail){
  const city=ui.city;
  p.button('‹ VOLTAR AOS BICOS',clearDetail);
  if(!item){p.note('Bico não encontrado ou já removido do histórico recente.');return;}
  p.heading(item.title,STATUS_COLORS[item.status]||C.ink);
  p.kv('Categoria',item.categoryLabel);
  p.kv('Situação',item.statusLabel);
  p.kv('Pagamento',money(item.fee));
  p.kv('Anunciado em',stamp(item.createdAt));
  if(item.completedAt!=null)p.kv(item.status==='cancelled'?'Cancelado em':'Concluído em',stamp(item.completedAt));
  p.kv('Contratante',item.payerName);
  if(item.workerName)p.kv('Trabalhador',item.workerName);
  if(item.source==='gig'){
    const job=item.job;
    if(job.startedAt!=null)p.kv('Iniciado em',stamp(job.startedAt));
    if(job.expiresAt!=null)p.kv('Expira em',stamp(job.expiresAt));
    if(job.required)p.kv('Progresso',`${Math.floor(job.progress||0)}/${job.required}`);
    if(item.building)p.kv('Local',item.buildingLabel);
    if(item.beneficiary)p.kv('Beneficiário',entityName(item.beneficiary.entity));
    if(job.program==='environment-cleanup')p.kv('Programa','Faxina urbana emergencial');
    if(job.waitingReason)p.kv('Aguardando',job.waitingReason);
    if(job.cancelReason)p.kv('Motivo do cancelamento',job.cancelReason);
    if(job.artwork){
      p.kv('Obra / anúncio',job.artwork.message||'Sem texto');
      if(job.artworkMaterial?.good)p.kv('Material',`${city.economy?.goods?.[job.artworkMaterial.good]?.label||job.artworkMaterial.good} × ${job.artworkMaterial.quantity}`);
    }
    if(job.consignment){
      const c=job.consignment,suppliers=(job.supplierIds||[]).map(id=>entityName(findBuildingById(city,id)?.entity)).filter(Boolean);
      p.kv('Fase da consignação',({pickup:'Retirada de mercadorias',vending:'Vendendo na feira',returning:'Devolvendo sobra sem prejuízo',completed:'Acerto diário concluído'})[c.phase]||c.phase);
      p.kv('Fornecedores',suppliers.join(', ')||'—');
      p.kv('Comissão diária',`${Math.round((c.commissionRate||.2)*100)}% · ${money(c.dailyCommission||0)}`);
      p.kv('Movimentação',`${c.totalBorrowed||0} emprestados · ${c.totalSold||0} vendidos · ${c.totalReturned||0} devolvidos`);
      p.kv('Vendas brutas',money(c.totalSalesRevenue||0));
    }
  }else{
    const s=item.shipment;
    p.kv('Mercadoria',`${item.goodLabel} × ${s.quantity}`);
    p.kv('Origem',item.sellerName);
    p.kv('Destino',item.buyerName);
    if(s.routeLength!=null)p.kv('Trajeto',`${s.routeLength} tiles`);
    if(item.status==='working'&&item.worker?.deliveryLeg)p.kv('Etapa',item.worker.deliveryLeg==='delivery'?'A caminho do destino':'Indo buscar a carga');
  }
  const links=[];
  const point=gigLocationPoint(item);
  if(point&&ui.camera)links.push({label:'LOCALIZAR NO MAPA',click:()=>ui.camera(point.x,point.y)});
  if(item.worker&&ui.openCitizen)links.push({label:'VER TRABALHADOR',click:()=>ui.openCitizen(item.worker.id)});
  if(item.beneficiary&&ui.openCitizen)links.push({label:'VER BENEFICIÁRIO',click:()=>ui.openCitizen(item.beneficiary.id)});
  if(item.building&&ui.openBuilding)links.push({label:'VER IMÓVEL',click:()=>ui.openBuilding(item.building.id)});
  const payerTarget=accountOwnerTargets(city,item.payerAccountId);
  if(payerTarget.citizen&&payerTarget.citizen.id!==item.worker?.id&&ui.openCitizen)links.push({label:'VER CONTRATANTE',click:()=>ui.openCitizen(payerTarget.citizen.id)});
  else if(payerTarget.building&&payerTarget.building.id!==item.building?.id&&ui.openBuilding)links.push({label:'VER CONTRATANTE',click:()=>ui.openBuilding(payerTarget.building.id)});
  if(item.payerAccountId&&ui.openPanel&&city.accounts?.has?.(item.payerAccountId))links.push({label:'CONTA DO CONTRATANTE',click:()=>{ui.remember?.();ui.openPanel({marketGigId:null,wealthAccountId:item.payerAccountId,wealthLocationId:null,wealthGoodId:null,marketSaleId:null});}});
  if(item.source==='haul'){
    const s=item.shipment;
    if(item.sellerBuilding&&ui.openBuilding)links.push({label:'VER ORIGEM',click:()=>ui.openBuilding(item.sellerBuilding.id)});
    if(item.buyerBuilding&&ui.openBuilding)links.push({label:'VER DESTINO',click:()=>ui.openBuilding(item.buyerBuilding.id)});
    if(ui.openPanel)links.push({label:`VER FRETE #${s.id}`,click:()=>ui.openPanel({tab:'transport',selectedShipmentId:s.id,views:{transport:s.status==='delivered'?'finished':'active'}})});
  }else if(item.category==='art'&&ui.openPanel){
    const targetView=item.job.advertisement?'advertising':item.job.kind==='art-cleaning'?'damage':'orders';
    links.push({label:'ABRIR EM ARTE URBANA',click:()=>ui.openPanel({tab:'urban-art',views:{'urban-art':targetView}})});
  }
  if(links.length)p.buttons(links);
}

/** Unified read-only dashboard of CityGigs services and informal freight hauls. */
export function renderMarketGigs(ui,p){
  const city=ui.city,all=collectUnifiedGigs(city);
  const openDetail=id=>{ui.remember?.();ui.marketGigId=id;ui.resetScroll?.();};
  const clearDetail=()=>{ui.remember?.();ui.marketGigId=null;ui.resetScroll?.();};
  if(ui.marketGigId!=null){
    const item=all.find(row=>row.id===ui.marketGigId)||null;
    renderGigDetail(ui,p,item,clearDetail);
    return;
  }
  const openCount=all.filter(i=>i.status==='open').length;
  const workingCount=all.filter(i=>i.status==='working').length;
  const completedCount=(city.gigs?.completed??all.filter(i=>i.source==='gig'&&i.status==='completed').length)+all.filter(i=>i.source==='haul'&&i.status==='completed').length;
  const escrowTotal=all.filter(i=>ACTIVE.has(i.status)).reduce((sum,i)=>sum+i.fee,0);
  p.heading('BICOS E SERVIÇOS AUTÔNOMOS');
  p.note('Serviços urbanos, turnos temporários, arte e fretes informais disponíveis para adultos sem vínculo formal. Clique em um registro para ver detalhes e atalhos.');
  p.metrics([
    ['ABERTOS',openCount,C.gold],
    ['EM EXECUÇÃO',workingCount,C.cyan],
    ['CONCLUÍDOS',completedCount,C.green],
    ['EM GARANTIA',money(escrowTotal),C.blue],
  ]);
  const statusFilter=ui.marketGigStatus||'all';
  const categoryFilter=ui.marketGigCategory||'all';
  p.buttons(STATUS_FILTERS.map(([id,label])=>({label,selected:statusFilter===id,click:()=>{ui.marketGigStatus=id;ui.marketGigPage=0;ui.resetScroll?.();}})));
  p.buttons(CATEGORIES.map(([id,label])=>({label,selected:categoryFilter===id,click:()=>{ui.marketGigCategory=id;ui.marketGigPage=0;ui.resetScroll?.();}})));
  const filtered=all.filter(item=>
    (statusFilter==='all'||item.status===statusFilter)&&
    (categoryFilter==='all'||item.category===categoryFilter)&&
    (!ui.matches||ui.matches(item.searchText))
  );
  const pages=Math.max(1,Math.ceil(filtered.length/PAGE_SIZE));
  const page=Math.min(pages-1,Math.max(0,ui.marketGigPage||0));
  if(filtered.length>PAGE_SIZE){
    p.buttons([
      {label:'‹ ANTERIORES',click:()=>{ui.marketGigPage=Math.max(0,page-1);ui.resetScroll?.();}},
      {label:`${page+1}/${pages} · ${filtered.length} registros`,click:()=>{}},
      {label:'PRÓXIMOS ›',click:()=>{ui.marketGigPage=Math.min(pages-1,page+1);ui.resetScroll?.();}},
    ]);
  }else if(filtered.length){
    p.note(`${filtered.length} registro(s) encontrado(s).`);
  }
  for(const item of filtered.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE)){
    p.record(item.title,item.subtitle,()=>openDetail(item.id),false,{value:money(item.fee),color:STATUS_COLORS[item.status]||C.blue});
  }
  if(!filtered.length)p.note(all.length?'Nenhum bico corresponde aos filtros atuais.':'Ainda não há bicos ou fretes informais registrados.');
}
