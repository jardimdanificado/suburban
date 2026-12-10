export const POLITICS_SECTIONS=[['overview','Governo'],['interventions','Intervenções'],['approval','Avaliação'],['parties','Partidos'],['council','Câmara'],['secretariats','Secretarias'],['substances','Substâncias e licenças'],['campaign','Campanha'],['polls','Pesquisas'],['institutes','Institutos de pesquisa'],['promises','Promessas'],['results','Resultados']];
export const POLITICS_GROUPS=[['management','Gestão',['overview','approval','promises','interventions']],['institutions','Instituições',['parties','council','secretariats','institutes']],['regulation','Regulação',['substances']],['elections','Eleições',['campaign','polls','results']]];
const details={profile:'Perfil',botany:'Ficha botânica',skills:'Trabalho',resume:'Currículo',history:'Histórico',family:'Família',memories:'Memórias',politics:'Política',finance:'Finanças',infrastructure:'Infraestrutura',assets:'Conta',stock:'Estoque',staff:'Equipe',services:'Serviços',units:'Unidades'};
export function sectionTitle(state){
  if(state.tab==='mayor')return 'Modo prefeito';
  if(state.tab==='family')return 'Minha família';
  if(state.tab==='newgame'||state.tab==='new-game')return 'Novo Mundo…';
  if(state.tab==='economy'&&!state.selected&&state.employmentCompanyId!=null)return `Trabalho · ${state.city.building(state.employmentCompanyId)?.entity.properties.name||'Empresa'}${state.employmentCitizenId!=null?' · Candidatura':''}`;
  if(state.tab==='party-organization')return state.partyProposalId?`Fundação partidária #${state.partyProposalId}`:state.partyOrganizationView==='membership'?'Campanhas de filiação':'Registro de partidos';
  if(state.tab==='land'&&state.recordWindow)return `Terreno ${state.selectedPlotId}`;
  if(state.tab==='publications'&&state.selectedPublicationId)return `${state.city.publications.documents.get(state.selectedPublicationId)?.title||'Publicação'} · ${state.publicationTab==='write'?'Escrita':'Conteúdo'}`;
  if(state.tab==='publications'&&state.publicationTab==='official')return 'Publicações · Jornal oficial';
  if(state.tab==='transport'&&state.selectedVehicleId!=null)return `Transportes · Veículo ${state.selectedVehicleId}`;
  if(state.tab==='transport'&&state.selectedShipmentId!=null)return `Transportes · Frete ${state.selectedShipmentId}`;
  if(state.tab==='party')return `Partido · ${state.city.politics.party(state.partyId)?.name||state.partyId}`;
  if(state.tab==='contract')return `Contrato · ${state.city.development.projects.find(p=>p.id===state.projectId)?.name||state.projectId}`;
  if(state.tab==='poll-response')return `Pesquisa ${state.pollId} · ${state.city.accountName(`citizen:${state.pollResponseCitizenId}`)}`;
  if(state.tab==='government'&&state.view()==='contracts'&&state.contractPlotId)return `Contratos · Terreno ${state.contractPlotId}`;
  if(state.tab==='government'&&state.politicsTab==='institutes'&&state.studyId)return `Coleta de pesquisa #${state.studyId}`;
  if(state.tab==='government'&&state.billId)return `Projeto de lei #${state.billId}`;
  if(state.selected)return `${state.selected.properties.name} · ${details[state.detailTab]||state.detailTab}`;
  if(state.tab==='government'&&state.view()==='elections')return `Governo · ${POLITICS_SECTIONS.find(([id])=>id===(state.politicsTab||'overview'))?.[1]||(state.politicsTab==='directory'?'Política':'Eleições')}${state.politicsTab==='approval'?' · '+({summary:'Resumo',changes:'Desde a posse',promise:'Promessa',conditions:'Condições e penalidades'}[state.approvalView||'summary']):state.politicsTab==='promises'?' · '+({promise:'Meta e resultado',indicators:'Indicadores',measurements:'Medições',events:'Acontecimentos'}[state.mandateView||'promise']):state.politicsTab==='council'?' · '+({bills:'Projetos',members:'Vereadores',propose:'Pedidos'}[state.councilView||'bills']):state.politicsTab==='institutes'&&state.researchDirectoryView==='services'?' · Pesquisas não eleitorais':''}`;
  if(state.tab==='election')return `Eleição ${state.electionId} · ${{polls:'Pesquisas',count:'Apuração',results:'Resultado'}[state.electionView||'count']}`;
  if(state.tab==='event')return `Evento #${state.selectedEventId} · ${{summary:'Resumo',details:'Detalhes',timeline:'Linha do tempo'}[state.eventTab||'summary']}`;
  const module={market:'Mercado e riquezas',city:'Cidade',government:'Governo',land:'Terrenos',production:'Produção',transport:'Transportes',sanitation:'Saneamento',log:'Histórico',people:'Cidadãos',economy:'Empresas',buildings:'Imóveis',publications:'Publicações',corruption:'Corrupção'}[state.tab]||state.tab;
  const view=state.view(),labels={people:'Pessoas',companies:'Empresas',locations:'Localizações',goods:'Mercado',sales:'Vendas',gigs:state.tab==='sanitation'?'Bicos de faxina':'Bicos',vacancies:'Vagas de emprego',applications:'Seleções',workers:'Funcionários',services:'Saúde e lazer',arts:'Arte urbana e justiça',overview:'Panorama',identity:'Identidade municipal',needs:'Necessidades',activity:'Atividade',nature:'Vegetação',contracts:'Contratos',finance:'Tesouro',world:'Terreno',plots:'Terrenos',projects:'Obras',stocks:'Estoques',demand:'Demandas',flow:'Movimentações',lighting:'Iluminação',parking:'Bicicletários',vehicles:'Frota',rentals:'Aluguel de bicicletas',models:'Montadoras e modelos',active:'Em andamento',finished:'Encerrados',facilities:'Banheiros',cleaning:'Faxina',waste:'Resíduos',deaths:'Mortes'};
  return `${module}${labels[view]?' · '+labels[view]:''}`;
}
