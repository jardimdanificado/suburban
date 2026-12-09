import {anuncioDoEstabelecimento} from './city_commercial_text.js';
import {advertisementQuote,companySellers} from './city_advertising.js';
import {advertisementSurfaces,advertisementSurfaceLabel} from './city_advertising_surfaces.js';
import {renderCompanyLogo} from './city_company_identity.js';
const money=value=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(value/100);
const surfaces=[['facade','Prédios / fachadas'],['wall','Paredes'],['ground','Chão'],['bench','Bancos de rua'],['sign','Placas'],['retaining','Muros de arrimo']];

export function renderAdvertising(ui,p){
  const city=ui.city,gigs=city.gigs,companies=city.economy.businesses.filter(b=>b.active&&!b.municipal&&!b.entity.destroyed),
    company=companies.find(b=>b.id===Number(ui.advertisingCompanyId))||companies[0];
  p.heading('ANÚNCIOS PELA CIDADE');
  p.note('A empresa paga material, instalação e autorização dos proprietários. Um anunciante caminha até o local e conclui o serviço. A autorização é paga uma vez; o anúncio fica exposto por sete dias. Pichação publicitária contratada não gera crime.');
  if(!company){p.note('Nenhuma empresa ativa pode anunciar.');return;}
  ui.advertisingCompanyId=company.id;
  if(ui.advertisingDraftCompanyId!==company.id){ui.advertisingDraft.value='';ui.advertisingDraftCompanyId=company.id;}
  ui.selectControl(p,'Empresa anunciante',companies.map(b=>[String(b.id),b.entity.properties.name]),String(company.id),value=>{ui.advertisingCompanyId=Number(value);ui.advertisingSellerId=null;ui.advertisingSupportKey=null;ui.advertisingDraft.value='';});
  const sellers=companySellers(city,company),seller=sellers.find(c=>c.id===Number(ui.advertisingSellerId))||sellers.find(c=>c.id===company.ownerId)||sellers[0];
  if(!seller){p.note('A empresa precisa de um vendedor adulto para identificar o anúncio.');return;}
  ui.advertisingSellerId=seller.id;
  ui.selectControl(p,'Vendedor',sellers.map(c=>[String(c.id),c.entity.properties.name]),String(seller.id),value=>{ui.advertisingSellerId=Number(value);});
  const references=city.buildings.filter(b=>b.id!==company.id&&b.entity&&!b.entity.destroyed),
    area=references.find(b=>b.id===Number(ui.advertisingAreaBuildingId)),areaBuildingId=area?.id??null;
  if((ui.advertisingAreaBuildingId??null)!==areaBuildingId)ui.advertisingSupportKey=null;
  ui.advertisingAreaBuildingId=areaBuildingId;
  ui.selectControl(p,'Região da instalação',[['','Perto da empresa'],...references.map(b=>{
    const point=b.door||b.entity;return [String(b.id),`${b.entity.properties.name} (${Math.floor(point.x)}, ${Math.floor(point.y)})`];
  })],areaBuildingId==null?'':String(areaBuildingId),value=>{ui.advertisingAreaBuildingId=value===''?null:Number(value);ui.advertisingSupportKey=null;});
  const surface=ui.advertisingSurface||'wall',format=ui.advertisingFormat||'poster';
  ui.selectControl(p,'Onde instalar',surfaces,surface,value=>{ui.advertisingSurface=value;ui.advertisingSupportKey=null;});
  ui.selectControl(p,'Formato',[['poster','Cartaz colado · usa panfleto'],['banner','Faixa · usa faixa física'],['graffiti','Pichação publicitária · usa tinta']],format,value=>{ui.advertisingFormat=value;});
  if(format==='poster'&&['wall','facade','retaining'].includes(surface)){
    p.note('Cartazes podem cobrir pinturas e pixos. A inclinação varia entre instalações.');
    ui.selectControl(p,'Inclinação do cartaz',[['auto','Variada'],['-12','−12°'],['-6','−6°'],['0','Alinhado'],['6','+6°'],['12','+12°']],ui.advertisingPosterAngle??'auto',value=>{ui.advertisingPosterAngle=value;});
  }
  const available=advertisementSurfaces(city,company,{surface,areaBuildingId,format}),floors=[...new Set(available.map(s=>s.floor||0))].sort((a,b)=>a-b);
  const floor=floors.includes(ui.advertisingFloor)?ui.advertisingFloor:floors[0]??0;
  ui.advertisingFloor=floor;
  if(['wall','facade'].includes(surface)&&floors.some(value=>value>0)){
    ui.selectControl(p,'Andar',floors.map(value=>[String(value),value===0?'Térreo':`${value}º andar`]),String(floor),value=>{ui.advertisingFloor=Number(value);ui.advertisingSupportKey=null;});
    p.note('Nos andares superiores, o instalador escala a parede para instalar e depois desce.');
  }
  const supports=available.filter(s=>(s.floor||0)===floor).slice(0,80),support=supports.find(s=>s.key===ui.advertisingSupportKey)||supports[0];
  ui.advertisingSupportKey=support?.key??null;
  if(support)ui.selectControl(p,'Local disponível',supports.map(s=>[s.key,`${advertisementSurfaceLabel(s)} · ${city.building(s.buildingId)?.entity.properties.name||'Espaço público'} (${Math.floor(s.position.x)}, ${Math.floor(s.position.y)})`]),support.key,value=>{ui.advertisingSupportKey=value;});
  else p.note(area?'Nenhuma superfície livre desse tipo na região selecionada.':'Nenhuma superfície livre desse tipo nas proximidades da empresa.');
  p.button('GERAR TEXTO DO PRODUTO',()=>{ui.advertisingDraft.value=anuncioDoEstabelecimento(city,company);});
  p.note('Texto do anúncio');const y=p.y;p.space(24);ui.paneInput(p,ui.advertisingDraft,p.x,y,p.w);
  const quote=support&&advertisementQuote(gigs,company,support,format);
  if(quote){
    p.kv('Material / instalação / autorização',`${money(quote.materialCost)} / ${money(quote.laborFee)} / ${money(quote.permissionFee)}`);
    p.kv('Proprietários',quote.owners.map(owner=>`${city.accountName(owner.accountId)} · ${money(owner.amount)}`).join('; '));
    p.button(`CONTRATAR INSTALAÇÃO · ${money(quote.fee)}`,()=>{
      const angle=ui.advertisingPosterAngle,job=gigs.createAdvertisementOrder(company.id,{surface,areaBuildingId,supportKey:support.key,format,sellerId:seller.id,text:ui.advertisingDraft.value,...(format==='poster'&&angle!=null&&angle!=='auto'?{posterAngle:Number(angle)*Math.PI/180}:{})});
      ui.notice=job===true?'Pedido de anúncio enviado à simulação.':job?`Anúncio #${job.id} contratado. Pagamento reservado até a instalação.`:'Não foi possível contratar. Confira o saldo e a disponibilidade do local.';
    });
  }
  p.heading('INSTALAÇÕES CONTRATADAS');
  const orders=gigs.jobs.filter(job=>job.advertisement?.companyId===company.id).slice(-20).reverse();
  for(const job of orders)p.record(`#${job.id} · ${advertisementSurfaceLabel(job.artworkFacadeSupport)}`,
    `${({open:'Aguardando anunciante',working:'Instalando',completed:'Instalado',cancelled:'Cancelado'})[job.status]||job.status} · ${city.society.citizen(job.workerId)?.entity.properties.name||job.advertisement.sellerName} · ${Math.floor(job.progress)}/${job.required}${job.cancelReason?` · ${job.cancelReason}`:job.waitingReason?` · ${job.waitingReason}`:''}`,
    ()=>ui.camera(job.point.x,job.point.y));
  if(!orders.length)p.note('Nenhuma instalação contratada por esta empresa.');
  p.heading('ANÚNCIOS EXPOSTOS');
  for(const piece of city.justice.art.filter(a=>a.companyId===company.id&&a.commercial&&!a.entity.destroyed)){
    if(piece.companyLogo)renderCompanyLogo(p,piece.companyLogo);
    p.record(piece.message,`${piece.sellerName} · ${advertisementSurfaceLabel(piece.support)} · autorização paga: ${money(piece.permissionPaid||0)} · ${piece.viewCount||0} leitor(es)`,()=>ui.camera(piece.entity.x,piece.entity.y));
  }
}
