import {GIG_SERVICES,serviceNeeded} from './city_gig_services.js';
import {farmFloorStartupCost} from './city_farm_towers.js';
import {businessStartupCapital} from './city_business_startup.js';
import {economicPolicy} from './city_economic_policies.js';
import {companyLogo,renderCompanyLogo} from './city_company_identity.js';
import {ANIMAL_SPECIES,ANIMAL_GOODS} from './animal_catalog.js';
import {graffitiSurfaceLabel,graffitiCameraFocus} from './city_graffiti_surfaces.js';
import {renderMayorCampaign} from './city_mayor_ui.js';
import {renderFamilyCampaign} from './city_family_ui.js';
import {canFarmVertically,isVerticalFarm} from './city_farm_layout.js';
import {renderCitizenSubstances} from './city_substances_ui.js';
import {funeralSpec} from './city_funeral_services.js';
import {artworkParticipants} from './city_art_narratives.js';
import {artworkConditionLabel,artworkSurfaceWear} from './city_artwork_durability.js';
import {drawArtworkPreview} from './city_renderer_3d.js?v=boats-transport-23';
import {gerarTituloTematico} from './gerador_frases.js?v=economic-flow-7';
import {roomFurnitureForCity} from './city_furniture_catalog.js?v=fast-speeds-1';
import {renderEducation,renderStudentEducation,renderSchool} from './city_education_ui.js';
import {officeFloors,OFFICE_BUSINESSES,INDUSTRIAL_BUSINESSES,industrialOperatingCapital,ownsOfficeTower} from './city_offices.js?v=office-demand-rollout-1';
import {buildingLeisureSpaces} from './city_balconies.js?v=sertanejo-house-styles-1';
import {equityShares,equityValue} from './city_equity.js?v=daily-mayor-privatization-2';
import {contextActions} from './city_context_actions.js';
import {renderMarket} from './city_wealth_ui.js?v=landlord-stock-market-1';
import {renderColorPreferences,renderFactoryPaint,renderBuildingPaint} from './city_paint_ui.js';
import {colorName,favoriteColors} from './city_colors.js';
import {civicSpec,civicStatus,renderCivicServices} from './city_public_services.js';
import {renderEmployment,renderCompanyRecruitment} from './city_employment_ui.js';
import {renderResume,requirements,occupiedPositions,ownerSelfHire} from './city_employment.js?v=fast-speeds-1';
import {renderFiscalReport} from './city_fiscal_ui.js';
import {renderMobility,renderVehicle,renderWorldVessel,renderAssembly,renderParking} from './city_vehicles_ui.js?v=shared-crossings-1';
import {SOAP_CHARGES_PER_BAR} from './city_vehicle_wash.js';
import {appearance,clothingOdor,wornGarment,wornLowerGarment,wornHeadwear,wornFootwear,wornHandwear,GARMENT_TYPES,CLOTHING_STYLES,brandPreference,clothingPreference} from './city_clothing.js?v=party-apparel-1';
import {captureClothingCityPhoto} from './city_clothing_photo_capture.js';
import {newsroomGenre} from './city_newspapers.js';
import {renderPartyOrganizationWindow} from './city_party_organization_ui.js';
import {renderPartyDossier,renderContractDossier,renderPollResponseDossier} from './city_government_records_ui.js?v=custom-history-filters-1';
import {renderElectionMonitor} from './city_election_ui.js?v=no-party-slogans-1';
import {sectionTitle} from './city_ui_sections.js?v=municipal-identity-in-prefeitura-1';
import {renderGovernmentDashboard} from './city_ui_dashboard.js';
import {ROTATION_LABELS,buildingFacadeBannerSupport} from './city_building_geometry.js';
import { renderPublications } from './city_publications_ui.js';
import {renderAdvertising} from './city_advertising_ui.js';
import { renderCorruptionDirectory, renderCorruptionInspector, corruptionCases } from './city_corruption_ui.js';
import {renderEventInspector} from './city_event_inspector.js?v=landlord-stock-market-1';
import { formatMoney } from './city_ui_format.js';
import { carryCapacity } from './city_markets.js?v=market-one-pass-1';
import {renderCaseDossier,renderUrbanArt,renderSafety,renderForensics,renderJustice,renderCustody} from './city_justice_ui.js?v=exterior-only-interiors-1';
import { renderPolitics, renderCitizenPolitics, renderPoliticsNavigation } from './city_politics_ui.js?v=institutions-cleanup-2';
import {renderBuildingCampaignMaterials,renderCampaignInstallationInspector} from './city_campaign_ui.js';
import {renderMunicipalIdentity} from './city_municipal_identity_ui.js';
import { BOND_LABELS, ROMANCE_LABELS, ORIENTATION_LABELS, GENDER_LABELS, RELATIONSHIP_RULES } from './city_relationships.js?v=wardrobe-expansion-1';
import { PREJUDICE_TYPES, initializePrejudices } from './city_prejudice.js?v=discrimination-laws-1';
import { describePoliticalOrientation, POLITICAL_POSITIONS } from './city_ideology.js';
import { TRAIT_LABELS, HOUSE_STYLES } from './city_culture.js?v=colonial-colored-trim-1';
import { REPUTATION_LABELS } from './city_reputation.js';
import { PLANT_SPECIES, NATURE_RULES, NATURE_SPECIES_RULES } from './city_nature.js?v=royal-palm-control-1';
import { HISTORY_LIMIT } from './city_history.js';
import { FAVORITE_GLYPH_COUNT, GOVERNMENT_TOPICS, HISTORY_FILTER_GROUPS } from './city_favorites.js';
import {drawFavoriteSymbol,drawPartyFlag} from './city_party_flags.js';
import {favoriteSymbols} from './city_symbols.js';
import { INDUSTRIES } from './city_industries.js';
import { SANITATION_RULES } from './city_sanitation.js?v=ff2-speed-2';
import { inventoryUsed, inventoryFree, incomingItems } from './city_inventory.js';
import { MANAGEMENT_THEME as T, readableLabel, bevel } from './management_ui.js';
import { clipCanvasRegion } from './canvas_widgets.js';
import { UIPage as Page, UI_COLORS as C, fitText as trim } from './city_ui_widgets.js';
import { SKILLS, CROPS, GOODS, JOB_SKILL } from './city_economy.js?v=regional-supply-5';
import { WORLD_PRESETS, DEFAULT_SETTLEMENT_PRESET, randomWorldSeed, randomWorldPreset, randomSettlementPreset } from './world_settings.js?v=random-presets-1';
import { SETTLEMENT_PRESETS } from './city_terrain.js?v=minimal-settlement-2';
import { EVENT_CATEGORIES, relationLabel, SOCIAL_RULES } from './city_society.js?v=ff2-speed-1';
import { BUILDING_TYPES, NEED_LABELS } from './city_simulation.js?v=game-approach-camera-9';
import { renderWorldManagement } from './city_world_ui.js?v=world-management-9';
export const money = formatMoney;
export const TABS = [
  ['mayor', 'MODO PARTIDÁRIO', 'CAMPANHA', 'Controle do partido, bancada, eleições e governo.'],
  ['family', 'MINHA FAMÍLIA', 'CAMPANHA', 'Trabalho, negócios, contratos e legado familiar.'],
  ['city', 'PANORAMA', 'CIDADE', 'A cidade em um olhar: habitantes, sustento e atividade.'],
  ['government', 'GOVERNO', 'CIDADE', 'Prefeito, patrimônio público e orçamento municipal.'],
  ['people', 'PESSOAS', 'HABITANTES', 'Rotinas, necessidades, famílias e condições de vida.'],
  ['land', 'TERRENOS', 'TERRITÓRIO', 'Terrenos, contratos e a expansão sobre o relevo.'],
  ['buildings', 'IMÓVEIS', 'TERRITÓRIO', 'Edifícios, moradias e seus espaços negociáveis.'],
  ['economy', 'EMPRESAS', 'ECONOMIA', 'Negócios, equipes e as finanças de quem produz.'],
  ['market', 'MERCADO E RIQUEZAS', 'ECONOMIA', 'Patrimônio, distribuição de riqueza, preços e vendas.'],
  ['production', 'PRODUÇÃO', 'ECONOMIA', 'Estoques, consumo e oportunidades na cadeia produtiva.'],
  ['transport', 'TRANSPORTES', 'ECONOMIA', 'Cargas reais: da reserva à entrega.'],
  ['world', 'MUNDO E ROTAS', 'MUNDO', 'Cidades, portos, comércio regional e migração entre cidades.'],
  ['urban-art', 'ARTE URBANA', 'CIDADANIA E JUSTIÇA', 'Obras, mensagens, patrocínio, depredação e limpeza.'],
  ['safety', 'SEGURANÇA', 'CIDADANIA E JUSTIÇA', 'Delegacias, patrulhas, denúncias e investigações.'],
  ['forensics', 'IML E CORPOS', 'CIDADANIA E JUSTIÇA', 'Coleta, transporte funerário, laudos e cremação.'],
  ['justice', 'JUSTIÇA', 'CIDADANIA E JUSTIÇA', 'Provas, defesa, audiências, sentenças e recursos.'],
  ['custody', 'PRISÕES', 'CIDADANIA E JUSTIÇA', 'Vagas, custódia, saúde, alimentação e cumprimento de pena.'],
  ['sanitation', 'SANEAMENTO', 'VIDA URBANA', 'Banheiros, serviços de limpeza e ciclo dos resíduos.'],
  ['log', 'HISTÓRICO', 'VIDA URBANA', 'Os acontecimentos e as decisões de cada pessoa.'],
  ['favorites', 'FAVORITOS', 'VIDA URBANA', 'Pessoas, empresas e partidos acompanhados no histórico.'],
  ['custom-history', 'HISTÓRICO PERSONALIZADO', 'VIDA URBANA', 'Acontecimentos importantes do governo e das pessoas favoritas.'],
];
export const VIEWS = {
  market: [['overview','PANORAMA'],['shares','AÇÕES'],['people','PESSOAS'],['companies','EMPRESAS'],['locations','LOCALIZAÇÕES'],['goods','MERCADO'],['sales','VENDAS'],['gigs','BICOS'],['analysis','ANÁLISE DE DEMANDA']],
  economy: [['overview','EMPRESAS'],['vacancies','VAGAS'],['applications','SELEÇÕES'],['workers','FUNCIONÁRIOS'],['analysis','ANÁLISE']],
  city: [['overview', 'PANORAMA'], ['needs', 'NECESSIDADES'], ['activity', 'ATIVIDADE'], ['services','SAÚDE E LAZER'], ['analysis','ANÁLISE DE NECESSIDADES'], ['nature','VEGETAÇÃO'], ['fauna','FAUNA']],
  government: [['overview', 'PREFEITURA'], ['elections','POLÍTICA'], ['identity','IDENTIDADE'], ['contracts', 'CONTRATOS'], ['finance', 'TESOURO']],
  land: [['plots', 'TERRENOS'], ['projects', 'OBRAS']],
  production: [['stocks', 'ESTOQUES'], ['demand', 'DEMANDAS'], ['flow', 'MOVIMENTAÇÕES'], ['lighting','ILUMINAÇÃO'],['analysis','ANÁLISE DAS CADEIAS']],
  transport: [['active', 'FRETES'], ['imports','DEPÓSITO DE IMPORTAÇÃO'], ['informal','BICOS'], ['finished', 'ENCERRADOS'], ['vehicles','FROTA'], ['parking','BICICLETÁRIOS'], ['rentals','ALUGUEL'], ['models','MODELOS']],
  world: [['cities','CIDADES E PORTOS'],['fleet','EMBARCAÇÕES'],['routes','ROTAS E VIAGENS'],['trade','COMÉRCIO'],['migration','MIGRAÇÃO']],
  'urban-art': [['overview','OBRAS E MENSAGENS'],['advertising','ANÚNCIOS COMERCIAIS'],['orders','ENCOMENDAS'],['damage','DANOS E LIMPEZA'],['create','CRIAR / NEGOCIAR']],
  safety: [['overview','OPERAÇÃO'],['calls','CHAMADOS'],['cases','OCORRÊNCIAS']],
  forensics: [['overview','VISÃO GERAL'],['bodies','CORPOS'],['reports','LAUDOS']],
  justice: [['overview','VISÃO GERAL'],['cases','PROCESSOS'],['recovery','RECUPERAÇÃO'],['laws','CÓDIGO PENAL'],['services','TRIBUNAIS E DEFESA']],
  custody: [['overview','VISÃO GERAL'],['people','CUSTODIADOS'],['orders','VAGAS E MANDADOS']],
  sanitation: [['facilities', 'BANHEIROS'], ['queues','FILAS'], ['cleaning', 'FAXINA'], ['gigs','BICOS DE FAXINA'], ['cleanliness','CIDADE LIMPA'], ['waste', 'RESÍDUOS'], ['deaths', 'MORTES']],
};
VIEWS.favorites=[['people','PESSOAS'],['businesses','EMPRESAS'],['parties','PARTIDOS'],['settings','RETENÇÃO']];
VIEWS['custom-history']=[['overview','ACONTECIMENTOS'],['settings','FILTROS']];
export const FILTERS = {
  people: [['all','TODOS'], ['homeless','SEM CASA'], ['unemployed','SEM TRABALHO'], ['critical','EM RISCO'], ['food','COM FOME'], ['children','CRIANÇAS']],
      buildings: [['all','TODOS'], ['residential','MORADIAS'], ['public','PÚBLICOS'], ['private','PRIVADOS']],
  economy: [['all','TODAS'], ['food','ALIMENTAÇÃO'], ['services','SERVIÇOS'], ['industry','INDÚSTRIA']],
  land: [['all','TODOS'], ['sale','À VENDA'], ['built','EDIFICADOS'], ['works','EM OBRAS']],
  sanitation: [['all','TODOS'], ['public','GRATUITOS'], ['paid','PAGOS'], ['private','PRIVADOS'], ['dirty','SUJOS']],
};
const stamp = minute => `D${Math.floor(minute / 1440) + 1} ${String(Math.floor(minute % 1440 / 60)).padStart(2, '0')}:${String(Math.floor(minute % 60)).padStart(2, '0')}`;
const openUnifiedGigs = ui => ui.openPanel({ tab: 'market', views: { market: 'gigs' }, wealthAccountId: null, wealthLocationId: null, wealthGoodId: null, marketSaleId: null, marketGigId: null, marketGigStatus: 'all', marketGigCategory: 'all', marketGigPage: 0 });
const name = entity => entity?.properties?.name || 'Ausente';
const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Management windows for observing the city and navigating its records. */
export class CityUI {
  constructor({ city, root, select, camera, host = null }) {
    Object.assign(this, { city, select, camera, host, tab: 'city', selected: null, unitId: null, visible: true, expanded: false, notice: '' });
    this.scrolls = {}; this.zones = []; this.query = ''; this.detailTab = 'profile'; this.mobileDetail = false; this.logLimit = 80;
    this.logCategory = 'all'; this.logCitizenId = null; this.logLive = true;
    this.frozenEvents = null; this.views = {}; this.filters = {}; this.sorts = {}; this.history = []; this.menuOpen = false; this.helpOpen = {};
    this.element = document.createElement('div'); this.element.className = 'city-inputs ui-panel'; root.append(this.element);
    this.search = document.createElement('input'); this.search.type = 'search'; this.search.placeholder = 'Pesquisar...'; this.search.setAttribute('aria-label', 'Pesquisar no observatório');
    this.search.addEventListener('input', () => { this.query = this.search.value; this.logLimit = 80; this.resetScroll(); });
    this.search.addEventListener('keydown', e => { if (e.key === 'Escape') { this.search.blur(); e.stopPropagation(); } });
    this.seed = document.createElement('input'); this.seed.type = 'number'; this.seed.min = '1'; this.seed.max = '2147483647'; this.seed.value = city.world.seed ?? city.initialSeed; this.seed.setAttribute('aria-label', 'Semente do próximo terreno');
    this.worksBudgetInput=document.createElement('input');this.worksBudgetInput.type='number';this.worksBudgetInput.min='0';this.worksBudgetInput.step='1';this.worksBudgetInput.value='5000000';this.worksBudgetInput.setAttribute('aria-label','Novo orçamento de obras solicitado');
    this.worksTransferInput=document.createElement('input');this.worksTransferInput.type='number';this.worksTransferInput.min='1';this.worksTransferInput.step='1';this.worksTransferInput.value='250000';this.worksTransferInput.setAttribute('aria-label','Valor da transferência solicitada para obras');
    this.municipalNameInput=document.createElement('input');this.municipalNameInput.type='text';this.municipalNameInput.maxLength=48;this.municipalNameInput.placeholder='Novo nome da cidade…';this.municipalNameInput.setAttribute('aria-label','Novo nome oficial da cidade');
    this.municipalSloganInput=document.createElement('input');this.municipalSloganInput.type='text';this.municipalSloganInput.maxLength=120;this.municipalSloganInput.placeholder='Novo slogan da prefeitura…';this.municipalSloganInput.setAttribute('aria-label','Novo slogan da prefeitura');
    this.municipalSloganFromInput=document.createElement('input');this.municipalSloganFromInput.type='text';this.municipalSloganFromInput.maxLength=120;this.municipalSloganFromInput.placeholder='Trecho atual…';this.municipalSloganFromInput.setAttribute('aria-label','Trecho atual do slogan');
    this.municipalSloganToInput=document.createElement('input');this.municipalSloganToInput.type='text';this.municipalSloganToInput.maxLength=120;this.municipalSloganToInput.placeholder='Substituir por…';this.municipalSloganToInput.setAttribute('aria-label','Novo trecho do slogan');
    this.municipalFlagColorInput=document.createElement('input');this.municipalFlagColorInput.type='text';this.municipalFlagColorInput.maxLength=7;this.municipalFlagColorInput.placeholder='#RRGGBB';this.municipalFlagColorInput.setAttribute('aria-label','Cor hexadecimal para a bandeira municipal');
    this.municipalFlagTextInput=document.createElement('input');this.municipalFlagTextInput.type='text';this.municipalFlagTextInput.maxLength=48;this.municipalFlagTextInput.placeholder='Palavra ou frase curta…';this.municipalFlagTextInput.setAttribute('aria-label','Texto para a bandeira municipal');
    this.mapSizeInput=document.createElement('input');this.mapSizeInput.type='number';this.mapSizeInput.min='128';this.mapSizeInput.max='1024';this.mapSizeInput.step='1';this.mapSizeInput.value=String(city.world.width||128);this.mapSizeInput.setAttribute('aria-label','Tamanho do próximo mapa');
    this.populationInput = document.createElement('input'); this.populationInput.type = 'number'; this.populationInput.min = '1'; this.populationInput.max = '2000'; this.populationInput.step = '1'; this.populationInput.value = String(city.initialPopulation ?? 512); this.populationInput.setAttribute('aria-label', 'Número de cidadãos da próxima cidade');
    this.filterInput=document.createElement('select');this.filterInput.setAttribute('aria-label','Filtrar registros');this.filterInput.addEventListener('change',()=>this.setFilter(this.filterInput.value));
    this.analyticsTypeInput=document.createElement('select');this.analyticsTypeInput.setAttribute('aria-label','Filtrar empresas por ramo');this.analyticsTypeInput.addEventListener('change',()=>{this.analyticsBusinessType=this.analyticsTypeInput.value;this.resetScroll();});
    this.sortInput=document.createElement('select');this.sortInput.setAttribute('aria-label','Ordenar registros');this.sortInput.addEventListener('change',()=>{this.sorts[this.tab]=this.sortInput.value;this.resetScroll();});
    this.publicationDraft=document.createElement('input');this.publicationDraft.type='text';this.publicationDraft.maxLength=1200;this.publicationDraft.placeholder='Escreva um relato, informação, anúncio ou invenção…';this.publicationDraft.setAttribute('aria-label','Conteúdo a escrever no livro ou panfleto');
    this.advertisingDraft=document.createElement('input');this.advertisingDraft.type='text';this.advertisingDraft.maxLength=1200;this.advertisingDraft.placeholder='Produto, preço e chamada de venda…';this.advertisingDraft.setAttribute('aria-label','Texto do anúncio comercial');
    this.artworkBuildingInput=document.createElement('select');this.artworkBuildingInput.setAttribute('aria-label','Prédio patrocinador da arte urbana');
    this.artworkBuyerInput=document.createElement('select');this.artworkBuyerInput.setAttribute('aria-label','Pessoa compradora ou copiadora de obra');
    this.artworkPlacementInput=document.createElement('select');this.artworkPlacementInput.setAttribute('aria-label','Fachada ou cômodo para instalar a arte urbana');
    this.artworkKindInput=document.createElement('select');this.artworkKindInput.setAttribute('aria-label','Tipo de obra urbana');
    this.artworkMaterialInput=document.createElement('select');this.artworkMaterialInput.setAttribute('aria-label','Material da obra urbana');
    this.artworkSubjectInput=document.createElement('select');this.artworkSubjectInput.setAttribute('aria-label','Pessoa retratada pela obra urbana');
    this.artworkPartyInput=document.createElement('select');this.artworkPartyInput.setAttribute('aria-label','Partido associado à obra urbana');
    this.artworkTruthInput=document.createElement('select');this.artworkTruthInput.setAttribute('aria-label','Natureza da mensagem urbana');
    this.artworkPurposeInput=document.createElement('select');this.artworkPurposeInput.setAttribute('aria-label','Finalidade narrativa da obra urbana');
    this.artworkNarrativeInput=document.createElement('select');this.artworkNarrativeInput.setAttribute('aria-label','Versão do acontecimento retratado');
    this.artworkEventInput=document.createElement('select');this.artworkEventInput.setAttribute('aria-label','Acontecimento retratado pela obra');
    this.artworkClaimedPlaceInput=document.createElement('input');this.artworkClaimedPlaceInput.type='text';this.artworkClaimedPlaceInput.maxLength=120;this.artworkClaimedPlaceInput.placeholder='Local alegado…';this.artworkClaimedPlaceInput.setAttribute('aria-label','Local alegado do acontecimento retratado');
    this.artworkClaimedDateInput=document.createElement('input');this.artworkClaimedDateInput.type='text';this.artworkClaimedDateInput.maxLength=80;this.artworkClaimedDateInput.placeholder='Data ou período alegado…';this.artworkClaimedDateInput.setAttribute('aria-label','Data alegada do acontecimento retratado');
    this.artworkSourceClaimInput=document.createElement('input');this.artworkSourceClaimInput.type='text';this.artworkSourceClaimInput.maxLength=180;this.artworkSourceClaimInput.placeholder='Fonte alegada…';this.artworkSourceClaimInput.setAttribute('aria-label','Fonte alegada da narrativa artística');
    this.artworkRoleInputs=Array.from({length:6},(_,i)=>{const input=document.createElement('select');input.setAttribute('aria-label',`Papel da figura ${i+1} na narrativa artística`);return input;});
    this.artworkDraft=document.createElement('input');this.artworkDraft.type='text';this.artworkDraft.maxLength=180;this.artworkDraft.placeholder='Mensagem da obra…';this.artworkDraft.setAttribute('aria-label','Mensagem da obra urbana');
    this.artworkDraft.value=gerarTituloTematico('arte');
    this.element.append(this.advertisingDraft);
    this.element.append(this.search,this.seed,this.populationInput,this.mapSizeInput,this.filterInput,this.analyticsTypeInput,this.sortInput,this.publicationDraft,this.artworkBuildingInput,this.artworkBuyerInput,this.artworkPlacementInput,this.artworkKindInput,this.artworkMaterialInput,this.artworkSubjectInput,this.artworkPartyInput,this.artworkTruthInput,this.artworkPurposeInput,this.artworkNarrativeInput,this.artworkEventInput,this.artworkClaimedPlaceInput,this.artworkClaimedDateInput,this.artworkSourceClaimInput,...this.artworkRoleInputs,this.artworkDraft,this.worksBudgetInput,this.worksTransferInput,this.municipalNameInput,this.municipalSloganInput,this.municipalSloganFromInput,this.municipalSloganToInput,this.municipalFlagColorInput,this.municipalFlagTextInput);
    for(const input of this.inputs)input.hidden=true;
    this.terrain = city.world?.preset || randomWorldPreset();
    this.settlementPreset = city.settlementPreset || DEFAULT_SETTLEMENT_PRESET;
    this.profileNextWorld=new URLSearchParams(window.location?.search||'').has('profile');
  }
  get inputs(){return [...Object.values(this.dynamicSelects||{}),...Object.values(this.favoriteColorInputs||{}),this.search,this.seed,this.populationInput,this.mapSizeInput,this.filterInput,this.analyticsTypeInput,this.sortInput,this.publicationDraft,this.advertisingDraft,this.artworkBuildingInput,this.artworkBuyerInput,this.artworkPlacementInput,this.artworkKindInput,this.artworkMaterialInput,this.artworkSubjectInput,this.artworkPartyInput,this.artworkTruthInput,this.artworkPurposeInput,this.artworkNarrativeInput,this.artworkEventInput,this.artworkClaimedPlaceInput,this.artworkClaimedDateInput,this.artworkSourceClaimInput,...this.artworkRoleInputs,this.artworkDraft,this.worksBudgetInput,this.worksTransferInput,this.municipalNameInput,this.municipalSloganInput,this.municipalSloganFromInput,this.municipalSloganToInput,this.municipalFlagColorInput,this.municipalFlagTextInput];}
  resetScroll() { this.scrolls = {}; }
  cachedList(key,build){
    this.listCache??=new Map();const signature=`${this.city.minute}:${this.city.structureRevision}:${this.city._uiRevision||0}:${this.query}:${this.filter()}:${this.sorts[this.tab]}:${Math.floor(performance.now()/250)}`;
    const old=this.listCache.get(key);if(old?.signature===signature)return old.rows;const rows=build();if(this.listCache.size>=32&&!this.listCache.has(key))this.listCache.delete(this.listCache.keys().next().value);this.listCache.set(key,{signature,rows});return rows;
  }
  section(p,key,title,render,initial=false){if(!/journalFilters|historyRetention/.test(key)){p.deferSection(key,title,()=>render(p));return;}const open=this.helpOpen[key]??initial;p.disclosure(title,open,()=>{this.helpOpen[key]=!open;});if(open)render(p);}
  remember() {
    const route={};for(const key of ['wealthAccountId','wealthLocationId','wealthGoodId','marketSaleId','marketKindId','marketGigId','marketGigStatus','marketGigCategory','marketGigPage','politicsTab','approvalView','councilView','mandateView','memoryView','demandTab','stockView','projectView','selectedShipmentId','selectedVehicleId','publicationSourceEventId','eventTab','corruptionTab','publicationTab','partyOrganizationView','electionDetailView','billId','termId','pollId','electionId','studyId','partyProposalId','selectedPublicationId','recordWindow','employmentCompanyId','employmentCitizenId','employmentApplicationAt','employmentStatus','employmentPage','employmentCandidatesPage','advertisingCompanyId','advertisingSellerId','advertisingDraftCompanyId','advertisingAreaBuildingId','advertisingSurface','advertisingFormat','advertisingFloor','advertisingPosterAngle','advertisingSupportKey'])route[key]=this[key];
    for(const key of ['campaignElectionId','campaignCandidateId','campaignTrackingView','campaignTrackingItemId','campaignTrackingStatus','campaignTrackingFormat','campaignTrackingPage'])route[key]=this[key];
    this.history.push({ ...route, tab: this.tab, selected: this.selected, selectedPlotId: this.selectedPlotId, unitId: this.unitId, detailTab: this.detailTab, mobileDetail: this.mobileDetail, query: this.query, views: { ...this.views }, filters: { ...this.filters }, scrolls: { ...this.scrolls } });
    if (this.history.length > 40) this.history.shift();
  }
  back() {
    const state = this.history.pop(); if (!state) return;
    if (state.selected !== this.selected) { const trail=[...this.history]; this.select(state.selected,state.unitId); this.history=trail; }
    Object.assign(this, state); this.search.value = this.query; this.menuOpen = false;
  }
  navigate(tab) {
    if (this.tab !== tab) { this.remember(); this.detailTab = 'profile'; }
    this.tab = tab; this.query = ''; this.search.value = ''; this.mobileDetail = false; this.menuOpen = false; this.resetScroll();
  }
  go(tab,{filter=null,view=null}={}) {
    if(this.host&&(filter||view))return this.openPanel({tab,views:{[tab]:view||VIEWS[tab]?.[0][0]||'overview'},filters:{[tab]:filter||'all'}});
    const target=this.host?this.host.openModule(tab):this;if(!this.host)this.navigate(tab);if(filter!==null)target.setFilter(filter);if(view!==null)target.setView(view);return target;
  }
  sectionTitle(){return sectionTitle(this);}
  openPanel(overrides={}){return this.host?this.host.openPanel(this,overrides):Object.assign(this,overrides);}
  showView(id){return this.openPanel({...(this.tab==='market'?{wealthAccountId:null,wealthLocationId:null,wealthGoodId:null,marketSaleId:null,marketGigId:null,marketGigPage:0}:{}),...(this.tab==='economy'?{employmentStatus:'all',employmentPage:0,employmentCompanyId:null,employmentCitizenId:null,employmentApplicationAt:null}:{}),views:{...this.views,[this.tab]:id},...(this.tab==='government'&&id==='elections'?{politicsTab:this.politicsTab||'overview'}:{} )});}
  openCurrentInWindow(){if(!this.host)return;return this.host.openPanel(this,{tab:this.tab,views:{...this.views},filters:{...this.filters},sorts:{...this.sorts}},{separate:true});}
  openParty(id){return this.host?.openParty(id);}
  openContract(id){return this.host?.openContract(id);}
  openHistory(reference=null,overrides={}){return this.openPanel({tab:'log',query:'',selected:null,logCategory:'all',logReference:reference,logCitizenId:null,logBuildingId:null,logAccountId:null,logLimit:80,logLive:true,scrolls:{},...overrides});}
  view() { return this.views[this.tab] || VIEWS[this.tab]?.[0][0] || 'overview'; }
  setView(id) { this.selectedProjectId=null; this.views[this.tab] = id; this.resetScroll(); }
  filter() { return this.filters[this.tab] || 'all'; }
  setFilter(id) { this.filters[this.tab] = id; this.resetScroll(); }
  setSelection(entity, unitId = null) {
    if (entity !== this.selected || unitId !== this.unitId) this.remember();
    const target = entity?.properties.campaignDecoration?'campaign-material':entity?.properties.cityUrbanArt?'urban-art':entity?.properties.cityVehicle?'transport':entity?.properties.citizen ? 'people' : entity?.properties.cityBuilding ? (this.tab === 'economy' && this.city.economy.businesses.some(b=>b.id===entity.id) ? 'economy' : 'buildings') : this.tab;
    const sameDirectory = this.tab === target, listScroll = this.scrolls.list || 0;
    this.tab = target; if(target==='economy')this.views.economy='overview'; this.selected = entity; this.unitId = unitId; this.detailTab = unitId ? 'units' : 'profile'; this.visible = true;
    this.mobileDetail = !!entity; if (!sameDirectory) { this.query = ''; this.search.value = ''; } this.menuOpen = false; this.resetScroll(); if (sameDirectory) this.scrolls.list=listScroll;
  }
  toggle() { this.visible = !this.visible; this.element.hidden = !this.visible; }
  setPlotSelection(id) { if(this.host)return this.host.setPlotSelection(id); if(this.tab==='land')this.remember(); this.navigate('land'); this.selectedPlotId = id; this.setView('plots'); this.visible = true; }
  openCitizen(id) { const c = this.city.society.citizen(id); if (c) this.select(c.entity); }
  openBuilding(id) { const b = this.city.building(id); if (b) this.select(b.entity); }
  personLog(id) { this.openHistory(null,{logCitizenId:id}); }
  matches(value) { if(!this.query)return true;if(this.normalizedQuerySource!==this.query){this.normalizedQuerySource=this.query;this.normalizedQuery=normalize(this.query);}return normalize(value).includes(this.normalizedQuery); }
  scrollAt(x, y, delta) {
    if (this.element.hidden || !this.visible) return false;
    const z = this.zones.find(z => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h);
    if (!z) return false;
    this.scrolls[z.key] = Math.max(0, Math.min(z.max, (this.scrolls[z.key] || 0) + delta)); return true;
  }
  key(event) {
    if (event.code === 'KeyC' && !event.repeat) { this.toggle(); return true; }
    if (!this.visible) return false;
    if (event.code === 'Escape') { if (this.menuOpen) this.menuOpen = false; else this.toggle(); return true; }
    if (event.code === 'Backspace' && this.history.length) { this.back(); return true; }
    if (event.code === 'Slash') { this.search.focus(); return true; }
    if (['PageDown', 'PageUp', 'Home', 'End'].includes(event.code)) {
      const z = this.zones.at(-1); if (!z) return false;
      this.scrolls[z.key] = event.code === 'Home' ? 0 : event.code === 'End' ? z.max : Math.max(0, Math.min(z.max, (this.scrolls[z.key] || 0) + z.h * (event.code === 'PageUp' ? -1 : 1))); return true;
    }
    return false;
  }
  beginInputs(){this.frameInputs??=new Set();this.frameInputs.clear();}
  finishInputs(){for(const input of this.inputs){const hidden=!this.frameInputs?.has(input);if(input.hidden!==hidden)input.hidden=hidden;}}
  inputAt(input,x,y,w){this.frameInputs?.add(input);const signature=`${x}:${y}:${w}`;if(input.layoutSignature!==signature){Object.assign(input.style,{left:`${x}px`,top:`${y}px`,width:`${w}px`});input.layoutSignature=signature;}if(input.hidden)input.hidden=false;}
  drawFloating(ui,window) {
    this.floating=true;this.politicsNavigationPinned=false;this.floatingDossier=window.kind==='dossier';if(this.element.hidden)this.element.hidden=false;this.visible=true;this.zones=[];this.beginInputs();
    this.bounds={x:window.x,y:window.y,w:window.w,h:window.h};if(window.shaded){this.finishInputs();return;}
    const x=window.x+5,w=window.w-10,bottom=window.y+window.h-21;let y=window.y+25;
    if(!this.floatingDossier&&!this.recordWindow){
      const search=!['event','corruption-case','newgame','custom-history'].includes(this.tab)&&(this.tab!=='favorites'||['people','businesses','parties'].includes(this.view()))&&(this.tab!=='city'||this.view()!=='overview')&&(this.tab!=='government'||this.view()!=='overview');
      if(search){this.search.placeholder=this.tab==='people'?'Buscar pessoa…':'Pesquisar…';this.inputAt(this.search,x+5,y,w-10);y+=23;}
      const views=VIEWS[this.tab];if(views){const p=new Page(ui,x+4,y,w-8,y,bottom);p.links(views.map(([id,label])=>({label,selected:this.view()===id,click:()=>this.showView(id)})));y=p.y;}
      if(this.tab==='government'&&this.view()==='elections'){const nav=new Page(ui,x+4,y,w-8,y,bottom);renderPoliticsNavigation(this,nav);y=nav.y;this.politicsNavigationPinned=true;}
    }
    if(this.notice){const alert=new Page(ui,x+4,y,w-8,y,bottom);alert.status('AVISO',this.notice);y=alert.y;}
    this.pane(ui,this.floatingDossier?`detail:${this.selected?.id}:${this.detailTab}`:['people','buildings'].includes(this.tab)||this.tab==='economy'&&this.view()==='overview'?'list':this.tab+':'+this.view(),x,y,w,Math.max(24,bottom-y),p=>{
      if(this.floatingDossier)this.detail(p);else if(['people','buildings'].includes(this.tab)||this.tab==='economy'&&this.view()==='overview')this.directory(p);else this.content(p);
    });this.finishInputs();
  }
  draw(ui) {
    this.politicsNavigationPinned=false;
    this.element.hidden=!this.visible;this.beginInputs();this.zones=[];
    if(!this.visible){this.finishInputs();return;}
    const w=Math.min(ui.width-12,this.expanded?ui.width-24:1088),x=ui.width-w-6,y=42,h=Math.max(140,ui.height-y-(ui.width<700?78:48)),desktop=w>=940;
    this.bounds={x,y,w,h};this.layout={desktop,compact:w<700};const info=TABS.find(t=>t[0]===this.tab)||TABS[0];
    ui.panel(x,y,w,h,'Suburban — Administração da cidade','');ui.button(x+w-92,y+4,50,22,this.expanded?'><':'<>',()=>{this.expanded=!this.expanded;});ui.button(x+w-36,y+4,28,22,'X',()=>this.toggle(),{danger:true});
    const navWidth=desktop?158:0;
    if(desktop)this.pane(ui,'navigation',x+8,y+36,navWidth-12,h-68,p=>{p.y=this.navigation(ui,p.x,p.y,p.w,p.top,p.bottom);});
    const bx=x+navWidth+16,bw=w-navWidth-32;let by=y+39;
    if(desktop){ui.text(info[1],bx,by,T.ink,2);if(this.host&&!this.sectionWindow)ui.button(bx+bw-112,by,108,26,'↗ OUTRA JANELA',()=>this.openCurrentInWindow());if(this.history.length)ui.button(bx+bw-218,by,92,26,'< VOLTAR',()=>this.back());by+=38;}
    else{ui.button(bx,by,78,28,'MENU',()=>{this.menuOpen=!this.menuOpen;},{selected:this.menuOpen});ui.text(trim(info[1],bw-160),bx+90,by+6,T.ink);if(this.host&&!this.sectionWindow)ui.button(bx+bw-(this.history.length?94:62),by,62,28,'↗',()=>this.openCurrentInWindow());if(this.history.length)ui.button(bx+bw-28,by,28,28,'<',()=>this.back());by+=38;}
    const listMode=['people','buildings'].includes(this.tab)||this.tab==='economy'&&this.view()==='overview',split=listMode&&bw>=680;
    this.search.placeholder=this.tab==='people'?'Buscar nome ou atividade…':this.tab==='log'?'Buscar acontecimento…':'Pesquisar nesta janela…';this.inputAt(this.search,bx,by,split?254:bw);by+=38;
    const views=VIEWS[this.tab];if(views){const row=new Page(ui,bx,by,bw,by,y+h-24);row.links(views.map(([id,label])=>({label,selected:this.view()===id,click:()=>this.showView(id)})));by=row.y;}
    if(listMode&&!split){const tw=Math.floor((bw-6)/2);ui.button(bx,by,tw,28,'LISTA',()=>{this.mobileDetail=false;},{selected:!this.mobileDetail});ui.button(bx+tw+6,by,tw,28,'FICHA',()=>{this.mobileDetail=true;},{selected:this.mobileDetail});by+=38;}
    const bh=Math.max(16,y+h-by-29);
    if(split){this.pane(ui,'list',bx,by,254,bh,p=>this.directory(p));this.pane(ui,`detail:${this.selected?.id}:${this.detailTab}`,bx+268,by,bw-268,bh,p=>this.detail(p));}
    else this.pane(ui,listMode?(this.mobileDetail?`detail:${this.selected?.id}:${this.detailTab}`:'list'):this.tab+':'+this.view(),bx,by,bw,bh,p=>{if(listMode){if(this.mobileDetail)this.detail(p);else this.directory(p);}else this.content(p);});
    const s=this.city.stats(),footer=bw>600?`${stamp(this.city.minute)}  •  ${s.population} habitantes  •  Tesouro: ${money(s.treasury)}`:`${stamp(this.city.minute)}  •  ${s.population} habitantes`;
    ui.text(trim(footer,w-28),x+14,y+h-22,T.muted);
    if(this.menuOpen&&!desktop){
      this.frameInputs.clear();this.zones=[];const my=y+74,mh=h-102;
      ui.panel(bx-3,my,bw+6,mh,'Janelas da cidade','');this.pane(ui,'navigation',bx+6,my+34,bw-12,mh-42,p=>{p.y=this.navigation(ui,p.x,p.y,p.w,p.top,p.bottom);});
    }this.finishInputs();
  }
  navigation(ui, x, y, w, top, bottom) {
    const p = new Page(ui,x,y,w,top,bottom); let group='';
    for (const [id,label,section] of TABS) {
      if(group!==section){ p.space(10); p.note(section,C.muted); group=section; }
      p.button(label,()=>this.go(id),this.tab===id);
    }
    return p.y;
  }
  selectControl(p,key,options,value,change) {
    this.dynamicSelects??={};let input=this.dynamicSelects[key];
    if(!input){input=document.createElement('select');input.setAttribute('aria-label',key);this.dynamicSelects[key]=input;this.element.append(input);input.addEventListener('pointerdown',()=>this.host?.manager.raise(this.windowId));}
    input.onchange=()=>{change(input.value);this.resetScroll();};this.nativeSelect(input,p,options,String(value??''));p.space(24);
  }
  paneInput(p,input,x,y,w){
    const focused=typeof document!=='undefined'&&document.activeElement===input;
    if(y>=p.top&&y+20<=p.bottom){this.inputAt(input,x,y,w);return;}
    if(!focused)return;
    if(this.currentPane){
      if(y<p.top)this.scrolls[this.currentPane]=Math.max(0,(this.scrolls[this.currentPane]||0)-(p.top-y+4));
      else if(y+20>p.bottom)this.scrolls[this.currentPane]=(this.scrolls[this.currentPane]||0)+(y+24-p.bottom);
    }
    this.inputAt(input,x,Math.max(p.top,Math.min(p.bottom-20,y)),w);
  }
  nativeSelect(input,p,options,value,x=p.x,y=p.y,w=p.w) {
    const signature=JSON.stringify(options);if(input.optionSignature!==signature){input.innerHTML=options.map(([id,label])=>{const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));return `<option value="${escape(id)}">${escape(readableLabel(label))}</option>`;}).join('');input.optionSignature=signature;}
    if(document.activeElement!==input&&input.value!==value)input.value=value;this.paneInput(p,input,x,y,w);
  }
  filterButtons(p) {
    const options=FILTERS[this.tab];if(!options)return;p.note('Mostrar',T.muted);this.nativeSelect(this.filterInput,p,options,this.filter(),p.x,p.y,Math.min(p.w,320));p.space(24);
  }
  pane(ui, key, x, y, w, h, draw) {
    const scroll = this.scrolls[key] || 0;
    bevel(ui.ctx,x,y,w,h,{inset:true,fill:key==='navigation'?T.face:T.paper});
    const p = new Page(ui, x+8, y+4 - scroll, w - 22, y+4, y + h-4);
    const prevPane=this.currentPane;this.currentPane=key;
    try{clipCanvasRegion(ui, x+3, y+3, w-6, h-6, () => {draw(p);p.flushSections(this,key);});}finally{this.currentPane=prevPane;}
    const height = p.y - (y+4 - scroll), max = Math.max(0, height - h+8), nextScroll = this.scrolls[key] ?? scroll;
    this.scrolls[key] = Math.min(nextScroll, max); this.zones.push({ key, x, y, w, h, max });
    if (max > 0) {
      ui.ctx.fillStyle = T.track; ui.ctx.fillRect(x + w - 8, y, 6, h);
      const thumb = Math.max(16, h * h / height), top = y + (h - thumb) * Math.min(scroll, max) / max;
      bevel(ui.ctx,x+w-11,top,9,thumb);
      ui.regions.push({ x: x + w - 12, y, w: 12, h, onClick: () => { this.scrolls[key] = scroll >= max ? 0 : Math.min(max, scroll + h * .7); } });
    }
  }
  directory(p) {
    const city=this.city, people=this.tab==='people', business=this.tab==='economy';
    p.heading(people ? `CIDADÃOS / ${city.citizens.length}` : `${business?'EMPRESAS':'PRÉDIOS'} / ${business?city.economy.businesses.length:city.buildings.length}`);
    const sorts=people?[['name','NOME'],['cash','SALDO'],['needs','NECESSIDADE']]:[['name','NOME'],['cash','CAIXA']];
    const sort=this.sorts[this.tab]||'name';
    const cw=Math.floor((p.w-6)/2),iy=p.y+13;
    if(p.visible(18)){p.ui.text('Mostrar',p.x,p.y,T.muted);p.ui.text('Ordenar',p.x+cw+6,p.y,T.muted);}
    this.nativeSelect(this.filterInput,p,FILTERS[this.tab],this.filter(),p.x,iy,cw);this.nativeSelect(this.sortInput,p,sorts,sort,p.x+cw+6,iy,cw);p.space(36);
    const filter=this.filter();
    if(people){
      const rows=this.cachedList('people',()=>{const rows=city.citizens.filter(c=>this.matches(`${name(c.entity)} ${c.action} ${c.profession}`)).filter(c=>filter==='all'||filter==='homeless'&&!c.homeUnitId||filter==='unemployed'&&city.society.isAdult(c)&&!c.jobId&&!c.businessIds.length||filter==='critical'&&Math.min(...Object.values(c.needs))<20||filter==='food'&&c.needs.food<30||filter==='children'&&!city.society.isAdult(c));
      rows.sort((a,b)=>sort==='cash'?b.balance-a.balance:sort==='needs'?Math.min(...Object.values(a.needs))-Math.min(...Object.values(b.needs)):name(a.entity).localeCompare(name(b.entity),'pt-BR'));return rows;});
      p.note(`${rows.length} resultados`,C.muted);
      p.rows(rows,c=>{const critical=Math.min(...Object.values(c.needs))<20,role=c.id===city.economy.mayorId?(city.politics.isProvisionalMayor(c)?'Prefeito provisório':'Prefeito'):c.id===city.politics.viceMayorId?'Vice-prefeito':!city.society.isAdult(c)?'Criança':c.landlordSince!=null?'Locador':c.businessIds.length?'Empresário':city.building(c.jobId)?.entity.properties.name||'Sem trabalho';
        p.record(name(c.entity),`${city.society.age(c)} anos · ${c.homeUnitId?role:'Sem casa · '+role}`,()=>this.openCitizen(c.id),this.selected?.id===c.id,{value:money(c.balance),color:critical?C.red:!c.homeUnitId?C.gold:C.green});
      });
      if(!rows.length)p.note('Nenhuma pessoa com estes filtros.');
    } else {
      const residences=['residential','super_popular_housing','popular_housing','popular_luxury_housing','luxury_housing'],food=['farm','farm_tower','bakery','market','greengrocer','restaurant','popular_refectory'],services=['cleaner','carrier','lamp_service','paid_toilet','public_toilet','waste_collector'],rows=this.cachedList(`buildings:${business}`,()=>{const rows=(business?city.economy.businesses:city.buildings.filter(b=>!b.entity.destroyed)).filter(b=>this.matches(`${name(b.entity)} ${BUILDING_TYPES[b.type].label} ${CROPS[b.crop]?.label||''}`)).filter(b=>filter==='all'||filter==='residential'&&residences.includes(b.type)||filter==='public'&&!b.ownerId&&!residences.includes(b.type)||filter==='private'&&!!b.ownerId||filter==='food'&&(food.includes(b.type)||INDUSTRIES[b.type]?.category==='food')||filter==='services'&&(services.includes(b.type)||INDUSTRIES[b.type]?.category==='services')||filter==='industry'&&(['industrial_tower','builder','quarry','recycler','mill'].includes(b.type)||INDUSTRIES[b.type]?.category==='industry'));
      rows.sort((a,b)=>sort==='cash'?b.balance-a.balance:name(a.entity).localeCompare(name(b.entity),'pt-BR'));return rows;});p.note(`${rows.length} resultados`,C.muted);
      p.rows(rows,b=>p.record(name(b.entity),`${CROPS[b.crop]?.label||BUILDING_TYPES[b.type].label} · ${business?occupiedPositions(city,b)+'/'+b.jobs+' na equipe':b.units.length+' espaços'}`,()=>this.openBuilding(b.id),this.selected?.id===b.id,{value:business?money(b.balance):b.floors+' andares',color:b.active?C.green:residences.includes(b.type)?C.cyan:C.gold}));
      if(!rows.length)p.note('Nenhuma instalação com estes filtros.');
    }
  }
  detail(p) {
    if(this.selected?.properties?.campaignDecoration){
      const d=this.selected.properties.campaignDecoration,piece=this.city.justice?.art?.find(a=>a.id===d.urbanArtId||a.campaignDecorationId===d.id);
      if(piece?.layers?.length){
        p.links([['profile','Material eleitoral'],['interventions','Intervenções na peça']].map(([id,label])=>({label,selected:this.detailTab===id,click:()=>this.openPanel({detailTab:id})})));
        if(this.detailTab==='interventions')return this.artworkInspector(p,piece);
      }
      return renderCampaignInstallationInspector(this,p,d);
    }
    if(this.selected?.properties?.cityUrbanArt)return this.artworkInspector(p,this.selected.properties.cityUrbanArt);
    if(this.selected?.properties?.cityPlant)return this.plantInspector(p,this.selected.properties.cityPlant);
    if(this.selected?.properties?.cityAnimal)return this.animalInspector(p,this.selected.properties.cityAnimal);
    if(this.selected?.properties?.cityNest)return this.nestInspector(p,this.selected.properties.cityNest);
    if(this.selected?.properties?.worldVessel)return renderWorldVessel(this,p,this.selected.properties.worldVessel);
    if(this.selected?.properties.cityVehicle)return renderVehicle(this,p,this.selected.properties.cityVehicle);
    const c = this.selected?.properties.citizen, b = this.selected?.properties.cityBuilding;
    if (this.tab === 'people' && c && this.city.society.citizen(c.id)) return this.citizen(p, c);
    if (this.tab !== 'people' && b && !b.entity.destroyed) return this.building(p, b);
    p.heading('FICHA DE OBSERVAÇÃO'); p.note('Selecione alguém na lista para acompanhar sua rotina, seus vínculos e suas finanças. A seleção no mapa também abre a ficha.');
    if (this.tab === 'economy') this.demands(p);
  }
  animalInspector(p,animal) {
    const spec=ANIMAL_SPECIES[animal.species]||{};
    const stateLabel={idle:'Em repouso',walk:'Caminhando',eat:spec.grazesGrass?'Pastando grama':'Se alimentando',sleep:'Dormindo',flee:'Fugindo'}[animal.state]||'Ativo';
    const dietLabel={herbivore:'Herbívoro',omnivore:'Onívoro',carnivore:'Carnívoro'}[spec.diet]||spec.diet;
    const tempLabel={docile:'Dócil',shy:'Arisco',defensive:'Defensivo',predator:'Predador'}[spec.temperament]||spec.temperament;
    const ranch=animal.buildingId!=null?this.city.building(animal.buildingId):null;
    const owner=animal.ownerId!=null?this.city.society?.citizen?.(animal.ownerId):null;
    const playerCitizen=this.city.characterGame?.citizenId!=null?this.city.society?.citizen?.(this.city.characterGame.citizenId):this.city.citizens?.find(c=>!c.dead);
    const roleLabel=spec.role==='mount'?'Montaria':'Companhia';
    p.heading(`CRIATURA · ${(spec.label||animal.species).toUpperCase()}`);
    if(spec.scientific)p.note(`${spec.scientific} · ${animal.tamed?'Domesticado':animal.category==='livestock'?'Pecuária':'Fauna silvestre'} · ${roleLabel}`);
    p.kv('Comportamento atual',animal.dead?(animal.action||'Abatido'):(animal.action||stateLabel));
    p.kv('Dieta / Temperamento',`${dietLabel} · ${tempLabel}`);
    p.kv('Localização',`${animal.x.toFixed(1)}, ${animal.y.toFixed(1)}`);
    if(owner)p.kv('Tutor',owner.entity.properties.name);
    if(ranch)p.kv('Rancho / Propriedade',ranch.entity.properties.name);
    if(spec.marketPrice)p.kv('Valor de mercado',money(spec.marketPrice));
    p.meters([['Saciedade',animal.hunger??100,C.green],['Saúde',animal.health??100,C.gold]]);
    const products=Object.entries(spec.products||{}).map(([g,q])=>`${q}× ${ANIMAL_GOODS[g]?.label||GOODS[g]?.label||g}`).join(', ');
    if(products)p.kv('Recursos possíveis',products);
    const actions=[
      {label:'LOCALIZAR NO MAPA',click:()=>{this.camera(animal.x,animal.y);if(!this.host)this.visible=false;}},
      ...(this.host?.controls?.observe?[{label:'SEGUIR EM 3ª PESSOA',click:()=>this.host.controls.observe('third',animal.id)},{label:'SEGUIR NO MAPA',click:()=>this.host.controls.observe('follow',animal.id)}]:[]),
    ];
    if(!animal.dead&&playerCitizen&&this.city.fauna){
      if(!animal.tamed&&spec.tameable)actions.push({label:'DOMESTICAR',click:()=>{this.city.fauna.tameAnimal(playerCitizen,animal);}});
      else if(animal.tamed&&animal.role==='mount'){
        if(animal.riderId===playerCitizen.id)actions.push({label:'DESMONTAR',click:()=>{this.city.fauna.dismountAnimal(playerCitizen);}});
        else if(animal.riderId==null)actions.push({label:'MONTAR',click:()=>{this.city.fauna.mountAnimal(playerCitizen,animal);}});
      }
      if(animal.tamed&&animal.ownerId!==playerCitizen.id&&spec.marketPrice){
        actions.push({label:`COMPRAR (${money(spec.marketPrice)})`,click:()=>{this.city.fauna.tradeAnimal(owner,playerCitizen,animal,spec.marketPrice);}});
      }
    }
    p.buttons(actions);
  }
  artworkInspector(p,piece) {
    contextActions(this,p,{artwork:piece});
    const city=this.city,justice=city.justice,creatorName=justice.artistName?.(piece.creatorId)??city.society.citizen(piece.creatorId)?.entity.properties.name??'Desconhecido',latest=piece.layers?.at(-1),support=piece.support;
    const type=justice.labelArt(piece.kind),material={pedra:'Pedra',argila:'Argila',ferro:'Ferro',aco:'Aço',ceramica:'Cerâmica',fezes:'Material orgânico'}[piece.materialUsed]||'Tinta';
    const location=support?.kind==='street-graffiti'?graffitiSurfaceLabel(support):support?.kind==='facade-banner'?'Fachada':support?.kind==='interior-wall'?'Parede interna':support?.kind==='interior-floor'?'Interior do prédio':support?.kind==='window'?'Janela':support?.kind==='roof-terrace'?'Cobertura':support?.kind==='skybridge'?'Passarela elevada':piece.buildingId?`Prédio · ${city.building(piece.buildingId)?.entity.properties.name||'desconhecido'}`:'Espaço público';
    const locate=()=>{if(piece.entity.destroyed)return;if(support?.kind==='interior-wall'){const building=city.building(support.buildingId),unit=city.units.get(support.unitId);if(building&&unit){this.openBuilding(building.id);this.camera(building.entity.x+unit.x+.5,building.entity.y+unit.y+.5);return;}}this.camera(piece.entity.x,piece.entity.y,graffitiCameraFocus(support));};
    p.heading(`FICHA DA OBRA · ${type.toUpperCase()}`);p.heading('PRÉVIA VISUAL');
    const cleaningJob=city.gigs?.jobs?.find(job=>job.kind==='art-cleaning'&&job.artId===piece.id&&job.layerId===(latest||piece).id&&job.status==='working'&&job.progress>0);
    const cleaningProgress=cleaningJob?cleaningJob.progress/Math.max(1,cleaningJob.required||18):0,previewWear=artworkSurfaceWear(piece,latest||piece,cleaningProgress);
    const previewKey=`${piece.id}:${piece.kind}:${piece.layers?.length||0}:${latest?.message||piece.message}:${JSON.stringify(latest?.design||null)}:${JSON.stringify(latest?.narrative||null)}:${JSON.stringify((latest||piece).companyLogo||null)}:${piece.companyName||''}:${piece.sellerName||''}:${piece.color??''}:${piece.materialUsed||''}:${previewWear}:${piece.smudgeRevision||0}:${piece.groundSmudges?.length||0}`;this.artworkPreviewCache??=new Map();let preview=this.artworkPreviewCache.get(previewKey);if(!preview){preview=document.createElement('canvas');preview.width=512;preview.height=256;drawArtworkPreview(preview.getContext('2d',{willReadFrequently:!!latest?.design||!!piece.design||previewWear>0||(piece.kind==='painting'&&piece.support?.kind==='street-graffiti'&&!piece.layers?.length&&piece.materialUsed!=='fezes')}),piece,{cleaningProgress});this.artworkPreviewCache.clear();this.artworkPreviewCache.set(previewKey,preview);}
    const previewWidth=Math.min(p.w,360),previewHeight=previewWidth/2,previewX=p.x+(p.w-previewWidth)/2;if(p.visible(previewHeight+8)){const ctx=p.ui.ctx;ctx.fillStyle='#40372e';ctx.fillRect(previewX-4,p.y-4,previewWidth+8,previewHeight+8);ctx.drawImage(preview,previewX,p.y,previewWidth,previewHeight);ctx.strokeStyle='#d4bd8e';ctx.lineWidth=2;ctx.strokeRect(previewX-1,p.y-1,previewWidth+2,previewHeight+2);}p.y+=previewHeight+8;
    p.kv('Obra / mensagem',`#${piece.id} · “${latest?.message||piece.message}”`);p.kv('Artista',creatorName);p.kv('Material',material);p.kv('Local',location);p.kv('Coordenadas',`${piece.entity.x.toFixed(1)}, ${piece.entity.y.toFixed(1)}`);
    if(piece.companyName)p.kv('Empresa anunciante',piece.companyName);
    if(piece.sellerName)p.kv('Vendedor',piece.sellerName);
    if(piece.permissionPaidAt!=null){
      p.kv('Publicidade autorizada',`${money(piece.permissionPaid)} pela superfície · ${stamp(piece.permissionPaidAt)}`);
      p.kv('Recebedores',piece.owners.map(owner=>`${city.accountName(owner.accountId)} · ${money(owner.amount)}`).join(' / '));
      p.kv('Validade do anúncio',stamp(piece.expiresAt));
    }
    p.kv('Conservação',artworkConditionLabel(piece,cleaningProgress));p.kv('Visualizações / aprovação / interesse',`${piece.viewCount||0} / ${piece.positiveOpinions||0} / ${piece.demand||0}`);p.kv('Valor estimado',money(justice.artworkValue(piece)));p.kv('Proprietário',city.accountName(piece.ownerAccountId)||'Não registrado');
    if(justice.isAuthoredArtwork?.(piece)){const artistProfile=justice.artistProfile?.(piece.creatorId);if(artistProfile)p.kv(`${artistProfile.stageLabel} do artista`,`${artistProfile.score}${artistProfile.deceased?' · em memória':''}`);}
    if(piece.subjectId!=null)p.kv('Pessoa retratada ou mencionada',city.society.citizen(piece.subjectId)?.entity.properties.name||'Desconhecida');
    if(piece.partyId!=null)p.kv('Partido associado',city.politics.party(piece.partyId)?.name||`Partido #${piece.partyId}`);
    p.heading('HISTÓRICO DE PROPRIEDADE');for(const owner of piece.ownershipHistory||[])p.record(city.accountName(owner.accountId)||'Proprietário anterior',`${owner.reason}${owner.price?` · ${money(owner.price)}`:''} · dia ${Math.floor(owner.minute/1440)+1}`);
    p.buttons([...(piece.entity.destroyed?[]:[{label:'LOCALIZAR NO MAPA',click:locate}]),{label:'ABRIR CATÁLOGO DE ARTE',click:()=>this.openPanel({tab:'urban-art',views:{'urban-art':'overview'},selectedArtworkId:piece.id})}]);
  }
  dossierTabs(p, tabs) {
    p.links(tabs.map(([id, label]) => ({ label, selected: this.detailTab === id, click:()=>this.openPanel({detailTab:id}) })));
    p.space(3);
  }
  homeLabel(id) {
    const home=this.city.housing.homes.get(id);if(!home)return 'Sem moradia';
    const homes=[...this.city.housing.homes.values()].filter(h=>h.buildingId===home.buildingId),room=this.city.units.get(home.unitIds[0]);
    return `Casa ${homes.indexOf(home)+1} / ${(room?.z||0)+1}º andar`;
  }
  citizen(p, c) {
    const city = this.city, society = city.society;
    if(!this.floatingDossier)p.heading(name(c.entity), C.gold); p.note(`${society.age(c)} anos · ${c.id===city.economy.mayorId?(city.politics.isProvisionalMayor(c)?'Prefeito provisório':'Prefeito'):c.landlordSince!=null?'Locador / investidor imobiliário':c.businessIds.length?'Empresário':'Morador'} · Carga: ${city.vehicles?.cargoCapacity(c)??carryCapacity(c)} itens`);p.kv('Altura',`${Math.round(c.bodyHeightCm||170)} cm`);p.kv('Peso',`${(c.bodyWeightKg||24*((c.bodyHeightCm||170)/100)**2).toFixed(1)} kg`);
    p.button('LOCALIZAR NO MAPA', () => { this.camera(c.entity.x, c.entity.y); if(!this.host)this.visible = false; });
    if(this.host?.controls.observe){const active=this.host.controls.observation?.();p.buttons([{label:'SEGUIR EM 3ª PESSOA',click:()=>this.host.controls.observe('third',c.id)},{label:'SEGUIR NO MAPA',click:()=>this.host.controls.observe('follow',c.id)},...(active? [{label:'SAIR DA CÂMERA',click:()=>this.host.controls.observe('off')}]:[])]);}
    if(this.host?.controls.observation?.())p.note('Arraste para olhar ao redor. Na 3ª pessoa, use a roda ou pinça para aproximar. Câmera livre em Ferramentas: WASD move, Espaço sobe, Control desce e Shift acelera. Esc sai da câmera.');
    if(this.host?.favorites)p.buttons([{label:this.host.favorites.has(c.id)?'REMOVER FAVORITO':'FAVORITAR',click:()=>this.host.favorites.togglePerson(c.id)},{label:'PESSOAS FAVORITAS',click:()=>this.host.favorites.open()}]);
    this.dossierTabs(p, [['profile', 'PERFIL'], ['wardrobe','ROUPAS'], ['personality','IDENTIDADE'], ['foodPreferences','ALIMENTAÇÃO'], ['personalVehicles','VEÍCULOS'], ['colors','CORES'], ['skills', 'TRABALHO'], ['resume','CURRÍCULO'], ['family', 'VÍNCULOS'], ['memories','MEMÓRIAS'], ['politics','POLÍTICA'], ['assets', 'CONTA'], ['history', 'HISTÓRICO']]);
    if(this.detailTab==='colors'){renderColorPreferences(this,p,c);return;}
    if (this.detailTab === 'profile') {
      contextActions(this,p,{person:c});
      p.heading('ROTINA ATUAL'); p.note(c.action, C.cyan);
      renderStudentEducation(this,p,c);
      if(c.furnitureUse)p.kv('Móvel em uso',c.furnitureUse.label||c.furnitureUse.type);
      if(c.workCell)p.kv('Célula de atividade',`${c.workCell.x+1}, ${c.workCell.y+1} · ${c.workCell.z+1}º andar`);
      if(c.indoorLocation?.path?.length)p.kv('Percurso interno',`${c.indoorLocation.path.length} etapas até ${c.indoorLocation.exiting?'a saída':c.indoorLocation.targetRoomType}`);
      if(c.ridingVehicleId)p.button('VER VEÍCULO EM USO',()=>this.openPanel({tab:'transport',views:{transport:'vehicles'},selectedVehicleId:c.ridingVehicleId,selected:null}));
      p.heading('MOBILIDADE');p.kv('Prioridade por transporte',`${Math.round(c.mobilityNeed||0)}%`);p.kv('Valoriza economizar tempo',`${Math.round((c.mobilityPriority||1)*100)}%`);if(c.mobilityTimeLostToday>0)p.kv('Tempo caminhando hoje',`${Math.round(c.mobilityTimeLostToday)} min`);
      const inside=city.building(c.indoorLocation?.buildingId);
      if(inside){p.kv('Localização',`${['balcony','roof_terrace'].includes(c.indoorLocation.roomType)?'Em':'Dentro de'} ${name(inside.entity)} · ${c.indoorLocation.floor+1}º andar`);p.kv('Cômodo',{bedroom:'Quarto',bathroom:'Banheiro',dining:'Refeitório',plenary:'Plenário',office:'Gabinete',workspace:'Área da empresa',cell:'Cela',circulation:'Circulação entre cômodos',service:'Área de atendimento',treatment:'Consultório',balcony:'Varanda',roof_terrace:'Cobertura'}[c.indoorLocation.roomType]||'Interior');p.button('VER PRÉDIO ATUAL',()=>this.openBuilding(inside.id));}
      p.metrics([['FELICIDADE',`${Math.round(c.happiness)}%`,c.happiness<30?C.red:C.green],['SALDO',money(c.balance),C.gold]]); p.kv('Comida carregada', `${(c.pocket?.food.length||0)+(c.provisions||0)} refeições · reposição quando restar 1`);p.kv('Água nas garrafas',`${c.pocket?.water||0}/6 porções · reposição quando restar 1`);p.kv('Papelão para dormir',c.cardboardShelterKey?`Estendido em ${c.cardboardShelterKey}`:`${c.inventory?.papelao||0} no inventário`);if(c.pocket?.waterSource)p.kv('Origem da água',`${c.pocket.waterSource} · contaminação ${(c.pocket.waterContamination||0).toFixed(1)}%`);if(c.equipment?.weapon)p.kv('Arma carregada',`${c.equipment.weapon.name} · ${c.equipment.weapon.kind==='firearm'?'disparos restantes':'durabilidade'} ${c.equipment.weapon.durability}`);if(c.pocket?.lastBasketAt!=null)p.kv('Última cesta básica',stamp(c.pocket.lastBasketAt)); p.kv('Estado da moradia', c.homeUnitId ? 'Abrigado' : 'Morando na rua');
      p.heading('NECESSIDADES'); p.meters(Object.entries(c.needs).map(([id,value])=>[NEED_LABELS[id],value]));if(c.custody?.cellStatus)p.kv('Situação da cela',({occupied:'Na cela designada', 'moving-to-cell':'A caminho da cela','waiting-for-cell':'Aguardando cela física','waiting-for-access':'Aguardando rota interna'})[c.custody.cellStatus]||c.custody.cellStatus);if(c.custody?.foodStatus)p.kv('Alimentação na cadeia',({'ration-issued':'Refeição retirada do estoque da cadeia','ration-in-transit':'Insumos em transporte físico','awaiting-ration-stock-or-carrier':'Aguardando estoque ou transportadora'})[c.custody.foodStatus]||c.custody.foodStatus);if(c.custody?.waterStatus)p.kv('Água na cadeia',({'supplied-from-jail-stock':'Recebeu água do estoque físico da cadeia','water-in-transit':'Funcionário levando água coletada à cadeia','water-in-jail-stock':'Água no estoque físico','awaiting-water-worker':'Aguardando funcionário da cadeia','awaiting-water-source':'Aguardando fonte acessível','awaiting-jail-exit-route':'Aguardando rota de saída'})[c.custody.waterStatus]||c.custody.waterStatus);if(c.custody?.medicalReferralNeeded||c.custody?.medical)p.note(`Atendimento médico sob custódia: ${{'awaiting-accessible-hospital':'aguardando hospital acessível','awaiting-hospital-team-or-supplies':'aguardando equipe ou insumos do hospital','awaiting-police-officer':'aguardando policial disponível','awaiting-officer-route':'aguardando rota para a escolta','awaiting-jail-exit-route':'aguardando saída da cadeia','awaiting-hospital-route':'aguardando rota hospitalar','awaiting-jail-return-route':'aguardando rota de retorno','awaiting-officer':'policial a caminho da cadeia','officer-at-jail':'policial aguardando na cadeia','to-hospital':'em escolta para o hospital','in-treatment':'em atendimento','returning':'retornando à cadeia','returning-to-cell':'retornando à cela','completed':'atendimento concluído','interrupted':'escolta interrompida'}[c.custody.medical?.status||c.custody.medicalStatus]||'necessário'}.`,C.red);if(c.corpseExposure>0)p.kv('Exposição sanitária a corpos',`${c.corpseExposure}%`);
      renderCitizenSubstances(this,p,c);
      if(c.combatInjuries?.length){p.heading('FERIMENTOS');p.kv('Capacidade pessoal de carga',`${carryCapacity(c)} itens`);p.kv('Mobilidade a pé',`${Math.round(city.justice.mobilityFactor(c)*100)}%`);for(const injury of c.combatInjuries){const bleeding=(injury.bleedingRate||0)>0&&!injury.bleedingStoppedAt?`sangramento ativo · ${injury.bleedingRate.toFixed(3)} saúde/min · ${Number(injury.bloodLoss||0).toFixed(2)} perdida`:`sem sangramento ativo${injury.bleedingStoppedAt?' · estancado em atendimento':''}`;p.record(`${injury.region[0].toUpperCase()+injury.region.slice(1)} · gravidade ${injury.severity}/8`,`${bleeding} · recuperação prevista: ${stamp(injury.recoversAt)} · mobilidade e habilidades podem ficar reduzidas.`,()=>{});}}
      if((c.surrenderedUntil||0)>city.minute)p.note(`Rendeu-se após uma agressão · permanece imóvel até ${stamp(c.surrenderedUntil)}.`,C.red);
      if(c.custody?.status==='awaiting-escort')p.note(`Prisão no caso #${c.custody.caseId}: aguardando policial chegar para revista e escolta física.`,C.red);
      if(c.lastSurrenderNegotiation&&city.minute-c.lastSurrenderNegotiation.minute<=15){const negotiation=c.lastSurrenderNegotiation,requester=city.society.citizen(negotiation.actorId),accepted=negotiation.status==='accepted';p.note(`${requester?.entity.properties.name||'Uma pessoa'} pediu que ${c.id===negotiation.targetId?'esta pessoa':city.society.citizen(negotiation.targetId)?.entity.properties.name||'a outra pessoa'} se rendesse; ${accepted?'o pedido foi aceito':'o pedido foi recusado'} · ${negotiation.weapon}.`,accepted?C.gold:C.red);}
      if(c.combatFlee){const safe=city.building(c.combatFlee.safeBuildingId);if(c.combatFlee.status==='running')p.note(`Fugindo por rota física para ${safe?.entity.properties.name||'local seguro'}${c.combatFlee.waitingReason?` · ${c.combatFlee.waitingReason}`:''}.`,C.red);else if(c.combatFlee.status==='arrived'&&c.combatFlee.endsAt>city.minute)p.note(`Chegou a ${safe?.entity.properties.name||'um local seguro'} após fugir de uma agressão.`,C.gold);}
      const home = city.units.get(c.homeUnitId), dwelling = city.housing.home(c); p.heading('MORADIA');
      if (dwelling) { p.kv('Casa', this.homeLabel(dwelling.id)); p.kv('Cômodos', city.housing.units(dwelling).map(u => ({ bathroom: 'Banheiro', dining: 'Refeitório', bedroom: 'Quarto' }[u.roomType] || 'Espaço')).join(' + ')); p.kv('Aluguel total/dia', money(city.housing.rent(dwelling, c))); p.kv(city.housing.isSocial(dwelling)?'Regime':'Valor de compra da casa',city.housing.isSocial(dwelling)?'Ocupação social gratuita':money(city.housing.price(dwelling))); }
      p.note(city.housing.isSocial(dwelling)?'Moradia popular municipal: ocupação gratuita, sem cobrança de aluguel e sem transferência de propriedade.':'Moradia e alimentação dependem da renda e das reservas. A falta de pagamento por três dias pode encerrar o aluguel.', C.gray);
      if (home) { p.kv('Espaço',`${home.x+1}, ${home.y+1} / ${home.z+1}º andar`); p.kv('Regime', city.housing.isSocial(dwelling)?'Moradia social gratuita':home.ownerId === c.accountId ? 'Proprietário' : home.tenantId !== c.accountId && dwelling ? 'Moradia compartilhada' : 'Inquilino'); p.button(name(city.building(home.buildingId)?.entity), () => this.openBuilding(home.buildingId)); }
      else p.note('Sem moradia', C.red);
      if(home&&society.isAdult(c)){const b=city.building(home.buildingId);if(b){const price=city.gigs.quote(b.id,'interior',c.accountId);p.button(`CONTRATAR FAXINA · ${money(price)}`,()=>{const order=city.gigs.createCleaningOrder(c.accountId,b.id,{scope:'interior'});this.notice=order?`Faxina #${order.id} anunciada; pagamento reservado.`:'Não foi possível contratar. Confira o saldo e se já há outra faxina ativa.';});const garden=city.gigs.gardenPoint(b);if(garden){const fee=city.gigs.quote(b.id,'garden',c.accountId);p.button(`CONTRATAR JARDINAGEM · ${money(fee)}`,()=>{const order=city.gigs.createGardenOrder(c.accountId,b.id);this.notice=order?`Jardinagem #${order.id} anunciada.`:'Não foi possível contratar a jardinagem.';});}if(b.repairNeeded||b.condition<85){const fee=city.gigs.quote(b.id,'repair',c.accountId);p.button(`CONTRATAR PEQUENO REPARO · ${money(fee)}`,()=>{const order=city.gigs.createRepairOrder(c.accountId,b.id);this.notice=order?`Reparo #${order.id} anunciado.`:'Não foi possível contratar o reparo.';});}}}
    } else if(this.detailTab==='wardrobe') {
      const mode=this.wardrobeView||'pieces';p.links([['pieces','PEÇAS'],['preferences','PREFERÊNCIAS'],['history','PROCEDÊNCIA E LAVAGENS'],['brands','MARCAS']].map(([id,label])=>({label,selected:mode===id,click:()=>{this.wardrobeView=id;this.resetScroll();}})));
      if(mode==='pieces'){p.metrics([['APRESENTAÇÃO',`${Math.round(appearance(c))}%`],['SUJEIRA / ODOR',`${Math.round(clothingOdor(c))}%`]]);p.table([{label:'Peça',weight:2},{label:'Estilo'},{label:'Cor'},{label:'Estado'},{label:'Sujeira'}],(c.wardrobe||[]).map(g=>({cells:[`${[wornGarment(c),wornLowerGarment(c),wornHeadwear(c),wornFootwear(c),wornHandwear(c)].includes(g)?'Em uso · ':''}${g.piece}`,g.style,colorName(g.color),`${Math.round(g.condition)}%`,`${Math.round(g.dirt||0)}%`],click:g.brandId?()=>this.openBuilding(g.brandId):null})),{empty:'Nenhuma peça registrada.'});}
      if(mode==='preferences'){
        const favSyms=favoriteSymbols(c),favCols=favoriteColors(c).slice(0,4);
        p.columns(q=>{
          q.heading('SÍMBOLOS FAVORITOS');
          if(q.visible(28)){favSyms.forEach((sym,idx)=>{drawFavoriteSymbol(q.ui.ctx,sym.index,q.x+idx*28,q.y,favCols[0]?.hex||C.ink,3);});q.space(28);}
          q.heading('PEÇAS');q.table([{label:'Peça',weight:2},{label:'Afinidade'}],GARMENT_TYPES.map(g=>({cells:[g,Math.round(clothingPreference(c.id,g)*100)]})));
        },q=>{
          q.heading('CORES FAVORITAS');
          q.note(favCols.map(col=>col.name).join(' · '));
          q.heading('ESTILOS');q.table([{label:'Estilo',weight:2},{label:'Afinidade'}],CLOTHING_STYLES.map(g=>({cells:[g,Math.round(clothingPreference(c.id,g)*100)]})));
        });
      }
      if(mode==='history')for(const g of c.wardrobe||[]){p.heading(`${g.piece} · ${g.brandName}`);p.table([{label:'Dono',weight:2},{label:'Desde',weight:2}],(g.ownerHistory||[]).map(h=>({cells:[h.ownerName,stamp(h.minute)]})));p.table([{label:'Lavagem',weight:2},{label:'Método'}],(g.washingHistory||[]).map(w=>({cells:[stamp(w.minute),w.method]})),{empty:'Nenhuma lavagem registrada.'});}
      if(mode==='brands')p.table([{label:'Estabelecimento',weight:2},{label:'Afinidade'}],city.economy.businesses.filter(b=>['tailor','clothing_store','thrift_store','laundromat'].includes(b.type)).map(b=>({cells:[b.entity.properties.name,Math.round(brandPreference(c,b.id)*100)],click:()=>this.openBuilding(b.id)})));
    } else if(this.detailTab==='personality') {
      p.heading('IDENTIDADE E PERSONALIDADE');p.kv('Gênero',GENDER_LABELS[c.socialProfile.gender]);p.kv('Interesse romântico',ORIENTATION_LABELS[c.socialProfile.orientation]);
      initializePrejudices(c,city.initialSeed);p.heading('PRECONCEITOS');const prejudiceTargets={'pele-escura':'pessoas de pele escura','pele-clara':'pessoas de pele clara','nao-hetero':'pessoas não heterossexuais','nao-binario':'pessoas não binárias','mulher':'mulheres','baixa':'pessoas baixas','alta':'pessoas altas','gorda':'pessoas gordas','magra':'pessoas magras'},prejudices=Object.entries(c.prejudices||{});if(prejudices.length){for(const [type,bias]of prejudices){const strength=bias.strength>=.75?'forte':bias.strength>=.5?'moderado':'leve';p.kv(PREJUDICE_TYPES[type]?.label||type,`${prejudiceTargets[bias.target]||bias.target} · intensidade ${strength} (${Math.round(bias.strength*100)}%)`);}}else p.note('Esta pessoa não tem preconceitos registrados.');
      p.kv('Luto',city.relationships.moodEffect(c)<0?'Em luto':'Sem perda recente');p.kv('Sobrenomes da família',(c.surnames||[]).join(' / '));p.meters(Object.entries(TRAIT_LABELS).map(([id,label])=>[label,(c.traits?.[id]??.5)*100,C.cyan]));p.note('Dedicação afeta aprendizado e contratação; empatia, honestidade, ceticismo e abertura afetam encontros e tolerância; risco influencia investimentos; frugalidade afeta poupança e preço da refeição; ambição influencia candidaturas; limpeza define frequência de banhos e incômodo com sujeira; disposição reduz desgaste de energia; paciência ajuda em filas.');this.reputationPanel(p,c);if(c.lastSocialEventId)p.button('ÚLTIMA INTERAÇÃO SOCIAL',()=>this.openEvent(c.lastSocialEventId));
    } else if(this.detailTab==='foodPreferences') {
      p.heading('PREFERÊNCIAS ALIMENTARES');for(const [good,value] of Object.entries(c.foodPreferences||{}).filter(([g])=>GOODS[g]&&!['girassol','trigo'].includes(g)))p.kv(GOODS[good].label,value>.2?`Gosta (${Math.round(value*100)})`:value<-.2?`Não gosta (${Math.round(value*100)})`:'Neutro');if(c.lastMealTaste!==undefined)p.kv('Última refeição',c.lastMealTaste>=0?'Agradou ao paladar':'Desagradou ao paladar');
    } else if(this.detailTab==='personalVehicles') {
      p.heading('VEÍCULOS PRÓPRIOS');const vehicles=[...city.vehicles.units.values()].filter(v=>v.active&&v.ownerAccountId===c.accountId);for(const v of vehicles)p.record(city.vehicles.model(v)?.name||v.good,`${v.condition.toFixed(0)}% de conservação · força humana`,()=>this.openPanel({tab:'transport',views:{transport:'vehicles'},selectedVehicleId:v.id,selected:null}));if(!vehicles.length)p.note('Esta pessoa não possui veículos.');
    } else if (this.detailTab === 'resume') {
      renderResume(this,p,c,money);
    } else if (this.detailTab === 'skills') {
      renderStudentEducation(this,p,c);
      p.heading('HISTÓRICO DE EMPREGO');
      for(const entry of city.history.rows(c.accountId,'employment').slice(-8).reverse()){p.note(`${stamp(entry.minute)} | ${entry.message}`);p.kv('Salário base/hora na ocasião',money(entry.wage*60));}
      p.heading('TRABALHO'); const job = city.building(c.jobId);
      if (job) p.button(name(job.entity), () => this.openBuilding(job.id));
      else p.note(c.businessIds.length ? 'Empresário' : society.isAdult(c) ? 'Sem emprego' : 'Criança');
      p.kv('Salário líquido hoje', money(c.salaryToday));p.kv('Imposto retido hoje',money(c.taxPaidToday||0));p.kv('Complemento municipal hoje',money(c.wageSubsidyToday||0)); p.kv('Vale-alimentação hoje', money(c.mealAllowanceToday)); p.note('As habilidades aumentam com a prática e influenciam contratação e remuneração.');
      if(c.forensicDisqualifiedAt!=null){p.status('INABILITAÇÃO PERICIAL',`Afastado por condenação · ${stamp(c.forensicDisqualifiedAt)}`,'#e8757a');p.button('ABRIR PROCESSO DE CONDENAÇÃO',()=>this.openPanel({tab:'justice',views:{justice:'cases'},justiceCaseId:c.forensicDisqualificationCaseId}));}
      if(c.judicialDisqualifiedAt!=null){p.status('INABILITAÇÃO JUDICIAL',`Impedido permanentemente de atuar como juiz · ${stamp(c.judicialDisqualifiedAt)}`,'#e8757a');p.button('ABRIR PROCESSO DE CONDENAÇÃO',()=>this.openPanel({tab:'justice',views:{justice:'cases'},justiceCaseId:c.judicialDisqualificationCaseId}));}
      p.meters(Object.entries(c.skills).map(([id,v])=>[SKILLS[id],v,C.cyan]));
    } else if (this.detailTab === 'history') {
      this.journal(p,c.accountId);
    } else if (this.detailTab === 'family') {
      p.heading('FAMÍLIA', C.pink);
      const link = (label, id) => { const person = society.citizen(id); p.note(label); if (person) p.button(name(person.entity), () => this.openCitizen(id)); else p.note(city.accountName(`citizen:${id}`)); };
      if (c.partnerId) link('Companheiro(a)', c.partnerId); else p.note('Sem relacionamento amoroso.');
      for (const id of c.parentIds) link('Filiação', id);
      for (const id of c.childIds) link('Filho(a)', id);
      if (!society.isAdult(c)) link('Responsável', c.guardianId);
      const knownLocalIds=new Set([c.partnerId,...c.parentIds,...c.childIds,c.guardianId].filter(id=>id!=null).map(id=>society.citizen(id)?.globalId).filter(Boolean));
      const familyRefs=[...(c.worldLinks?.parentGlobalIds||[]).map(id=>['Filiação',id]),...(c.worldLinks?.guardianGlobalId?[['Responsável',c.worldLinks.guardianGlobalId]]:[]),...(c.worldLinks?.partnerGlobalId?[['Companheiro(a)',c.worldLinks.partnerGlobalId]]:[]),...(c.worldLinks?.childGlobalIds||[]).map(id=>['Filho(a)',id])].filter(([,id])=>!knownLocalIds.has(id));
      for(const [label,globalId] of familyRefs){const person=this.worldCoordinator?.resolveCitizen(globalId);if(person?.cityId===this.worldCoordinator?.activeCityId)continue;p.note(`${label} · outra cidade`);if(person&&this.openWorldCitizen)p.button(`${person.name} · ${this.worldCoordinator.cities.get(person.cityId)?.metadata.name||person.cityId}`,()=>this.openWorldCitizen(globalId));else p.note(`Referência preservada (${globalId})`);}
      const pregnancy = society.expecting.find(e => e.id === c.expectingId); if (pregnancy) p.note(`Filho esperado: ${stamp(pregnancy.dueAt)}`, C.pink);
      p.note(`${c.personality.wantsRomance ? 'Aberto a relacionamentos' : 'Prefere ficar solteiro'} / ${c.personality.wantsChildren ? 'Deseja ter filhos' : 'Não planeja filhos'}`);
      this.relationshipPanel(p,c);
    } else if (this.detailTab === 'memories') {
      this.socialMemories(p,c);
    } else if (this.detailTab === 'politics') {
      renderCitizenPolitics(this,p,c);
      contextActions(this,p,{person:c});
      if(city.politics.canRun(c,'mayor',true)){p.buttons([{label:'PESQUISAR PRIORIDADES PARA PROMESSAS',click:()=>city.politics.getResearch().commissionService(c.accountId,'public-priorities',c.id)},{label:'PESQUISAR MINHA APROVAÇÃO',click:()=>city.politics.getResearch().commissionService(c.accountId,'candidate-potential',c.id)}]);}
    } else {
      p.heading('CONTA PESSOAL'); p.kv('Dinheiro disponível', money(c.balance)); p.kv('Salário líquido hoje', money(c.salaryToday));p.kv('Complemento municipal hoje',money(c.wageSubsidyToday||0));p.kv('Complementos recebidos',money(c.wageSubsidyTotal||0));if(c.wageSubsidyUnpaidToday)p.kv('Complemento não pago por falta de caixa',money(c.wageSubsidyUnpaidToday));p.kv('Benefícios recebidos',money(c.benefitsReceived||0));p.kv('Poupança total',money(city.bank.savings(c.accountId)));
      p.buttons([{label:`POUPAR ${Math.round((c.savingsRate??.2)*100)}% DO EXCEDENTE`,click:()=>{city.setCitizenFinance(c.id,{savingsRate:(c.savingsRate??.2)>=.5?0:(c.savingsRate??.2)+.1});}},{label:c.creditAllowed===false?'CRÉDITO AUTOMÁTICO: NÃO':'CRÉDITO AUTOMÁTICO: SIM',click:()=>{city.setCitizenFinance(c.id,{creditAllowed:c.creditAllowed===false});}}]);
      const units = [...city.units.values()].filter(u => u.ownerId === c.accountId);
      p.kv('Imóveis próprios', units.length); p.kv('Valor anunciado total', money(units.reduce((s, u) => s + u.price, 0)));
      p.kv('Aluguel contratado/dia', money(units.filter(u => u.tenantId && u.tenantId !== c.accountId).reduce((s, u) => s + u.rent, 0)));
      const rentals=[...city.housing.homes.values()].filter(h=>city.housing.units(h).some(u=>u.ownerId===c.accountId&&(u.forRent||u.tenantId&&u.tenantId!==c.accountId)));
      const rentalProjects=city.development.projects.filter(project=>project.landlordDevelopment&&project.ownerId===c.id&&!project.cancelled&&project.status!=='completed');
      if(rentals.length||rentalProjects.length){p.heading('CARTEIRA DE LOCAÇÃO');p.kv('Perfil','Locador / investidor imobiliário');p.kv('Moradias de investimento',rentals.length);p.kv('Receita de aluguel/dia',money(rentals.reduce((n,h)=>n+city.housing.units(h).filter(u=>u.ownerId===c.accountId&&u.tenantId&&u.tenantId!==c.accountId).reduce((s,u)=>s+u.rent,0),0)));p.kv('Unidades vagas',rentals.reduce((n,h)=>n+city.housing.units(h).filter(u=>u.ownerId===c.accountId&&!u.tenantId&&u.forRent).length,0));for(const home of rentals.slice(0,8)){const building=city.building(home.buildingId);if(building)p.button(`${building.entity.properties.name} · ${city.housing.units(home).length} cômodos`,()=>this.openBuilding(building.id));}for(const project of rentalProjects)p.record(`Obra de locação ${project.id}`,`${project.floors} andares · ${project.materialStatus||project.status} · crédito ${money(city.bank.loans.find(loan=>loan.id===project.loanId)?.remaining||0)}`,()=>this.openPanel({tab:'land',views:{land:'projects'}}));}
      const banks=city.buildings.filter(b=>b.type==='bank' && !b.entity.destroyed);
      for(const bank of banks) {
        const deposit=city.bank.deposits.get(`deposit:${bank.id}:${c.accountId}`);
        p.heading(name(bank.entity));p.kv('Seu depósito',money(deposit?.balance||0));p.kv('Rendimentos recebidos',money(deposit?.interestEarned||0));
        p.buttons([{label:'DEPOSITAR R$ 100',click:()=>{if(!city.bank.deposit(bank,c.accountId,10000))this.notice='Depósito indisponível: confira saldo e operação do banco.';}},{label:'SACAR DEPÓSITO',click:()=>city.bank.withdraw(bank,c.accountId,deposit?.balance||0)},{label:'PEDIR R$ 100',click:()=>{if(!city.bank.lend(bank,c.accountId,10000))this.notice='Crédito indisponível: é preciso ter renda, limite e caixa no banco.';}}]);
      }
      for(const loan of city.bank.loans.filter(l=>l.clientId===c.accountId)) {
        p.heading(`EMPRÉSTIMO ${loan.id}`);p.kv('Finalidade',loan.propertyDevelopment?'Construção de moradia para aluguel':loan.purpose==='business'?`Abertura de empresa / ${loan.installments||180} parcelas`:loan.purpose==='mortgage'?'Financiamento imobiliário':'Subsistência / 30 parcelas');if(loan.projectId)p.kv('Obra financiada',loan.projectId);if(loan.collateralHomeIds?.length)p.kv('Moradias em garantia',loan.collateralHomeIds.length);else if(loan.collateralHomeId)p.kv('Imóvel em garantia',loan.collateralHomeId);p.kv('Banco',city.accountName(`business:${loan.bankId}`));
        if(loan.initialChain){p.kv('Linha de crédito','Primeira instalação da cadeia produtiva');p.kv('Carência',loan.operatingStartedAt==null?'Durante a construção':city.day<loan.dueDay&&loan.paid===0?`Até o dia ${loan.dueDay}`:`${loan.graceDays} dias após a abertura`);p.kv('Recursos do refinanciamento municipal',money(loan.publicRefinance||0));}
        p.kv('Principal a pagar',money(loan.remaining));p.kv('Juros pendentes',money(loan.interest));p.kv('Total pago',money(loan.paid));p.kv('Parcela de principal/dia',money(loan.dailyPayment));p.kv('Dias consecutivos em atraso',loan.missed);
        p.kv('Contrato',({active:'Ativo',paid:'Quitado',arrears:'Em atraso',foreclosed:'Garantia retomada; dívida encerrada','written-off':'Encerrado com perda'})[loan.status]);p.kv('Taxa contratada/dia',`${(loan.rate*100).toFixed(2)}%`);
      }
      p.heading('EMPRESAS'); for (const id of c.businessIds) { const b = city.building(id); if (b) p.button(name(b.entity), () => this.openBuilding(id)); }
      p.heading('MOVIMENTAÇÕES RECENTES'); this.transactions(p, c.accountId);
    }
    p.button('LIVROS E PANFLETOS DESTA PESSOA',()=>{const state=this.go('publications');state.publicationOwner=c.accountId;state.selectedPublicationId=null;state.resetScroll();});
    p.button('VER HISTÓRICO DESTA PESSOA', () => this.personLog(c.id));
  }
  building(p, b) {
    const city = this.city;
    if(city.economy.businesses.includes(b)&&(!this.detailTab||this.detailTab==='profile'))renderCompanyLogo(p,companyLogo(city,b));
    if(this.host?.favorites&&city.economy.businesses.includes(b))p.button(this.host.favorites.hasBusiness(b.id)?'DEIXAR DE ACOMPANHAR EMPRESA':'ACOMPANHAR EMPRESA NO HISTÓRICO',()=>this.host.favorites.toggleBusiness(b.id));
    if(!this.floatingDossier)p.heading(name(b.entity)); p.note(`${BUILDING_TYPES[b.type].label} | ${b.width}x${b.depth}x${b.floors} | ${b.units.length} células`);
    p.button('LOCALIZAR NO MAPA', () => { this.camera(b.entity.x, b.entity.y); if(!this.host)this.visible = false; });
    this.dossierTabs(p, [['profile', 'OPERAÇÃO'], ['analysis','ANÁLISE'], ['stock', 'ESTOQUE'], ['staff', 'EQUIPE'], ['finance','FINANÇAS'], ['infrastructure','ESTRUTURA'], ['paint','PINTURA'], ...(['builder','road_paving','road_maintenance'].includes(b.type) ? [['services', 'SERVIÇOS']] : []), ['units', 'CÉLULAS'], ['history','HISTÓRICO']]);
    if(this.detailTab==='paint'){renderBuildingPaint(this,p,b);return;}
    if(this.detailTab==='analysis'){this.businessAnalysis(p,b);return;}
    if (this.detailTab === 'profile') {
      contextActions(this,p,{business:b});
      if(b.type==='bike_rack'){renderParking(this,p);return;}
      const sediados=city.politics.parties.filter(party=>party.active&&party.headquarters?.buildingId===b.id);if(sediados.length){p.heading('SEDES PARTIDÁRIAS');for(const party of sediados)p.record(party.name,`${party.headquarters.floor+1}º andar · ${party.headquarters.kind==='office'?'Alugado':'Provisório'}`,()=>this.openParty(party.id));}
      if(b.type==='farm_tower'){
        p.heading('ANDARES AGRÍCOLAS');p.note('Cada produtor aluga um andar inteiro, escolhe sua cultura e mantém equipe, colheita, estoque e caixa próprios. Árvores e palmeiras precisam de áreas ao ar livre.');
        const crops=Object.keys(CROPS).filter(canFarmVertically),crop=crops.includes(this.farmTowerCrop)?this.farmTowerCrop:crops.includes('alface')?'alface':crops[0];
        this.section(p,`farm-crop:${b.id}`,'Escolher cultura',()=>p.buttons(crops.map(key=>({label:CROPS[key].label,selected:key===crop,click:()=>{this.farmTowerCrop=key;}}))));
        for(const row of officeFloors(city,b)){
          p.heading(`${row.floor+1}º ANDAR`);p.kv('Aluguel diário',money(row.rent));
          if(row.tenant){p.record(name(row.tenant.entity),CROPS[row.tenant.crop]?.label||'Produtor agrícola',()=>this.openBuilding(row.tenant.id));continue;}
          p.note('Disponível para cultivo');const founders=city.citizens.filter(c=>city.politics.canOwnBusiness(c)&&!c.entity.destroyed&&c.balance>=farmFloorStartupCost(city,b,row,c)).sort((a,d)=>d.balance-a.balance).slice(0,8);
          for(const founder of founders)p.button(`ALUGAR · ${name(founder.entity)} · ${CROPS[crop].label}`,()=>{const result=city.economy.rentFarmFloor(b.id,row.floor,founder.id,crop);this.notice=result===true?'Locação enviada à simulação.':result?'Andar agrícola alugado.':city.lastError||'Não foi possível alugar o andar.';});
        }
      }
      if(b.type==='farm'&&!b.officeTenantOf&&b.constructionKind==='open-air'&&canFarmVertically(b.crop)){
        p.button('AMPLIAR PARA EMPRESARIAL AGRÍCOLA · 3 ANDARES',()=>{const result=city.economy.upgradeFarm(b.id,3);this.notice=result===true?'Conversão enviada à simulação.':result?'Obra de conversão contratada; materiais e trabalho são necessários.':city.lastError||'Não foi possível contratar a conversão.';});
      }
      if(['office_tower','industrial_tower'].includes(b.type)){
        const industrial=b.type==='industrial_tower',businessTypes=industrial?INDUSTRIAL_BUSINESSES:OFFICE_BUSINESSES;
        p.heading(industrial?'ANDARES INDUSTRIAIS':'ANDARES EMPRESARIAIS');p.note(industrial?'Cada fábrica aluga um andar e mantém equipe, caixa, estoque, insumos e entregas próprios. Atividades de extração e cultivo precisam de terreno.':'Cada empresa aluga um andar inteiro e mantém equipe, caixa e atividades próprias.');
        for(const row of officeFloors(city,b)){p.heading(`${row.floor+1}º ANDAR`);p.kv('Aluguel diário',money(row.rent));if(row.tenant){const tenantName=row.tenant.entity?.properties?.name||city.accountName(row.tenant.accountId);p.record(tenantName,row.tenant.partyId?'Sede partidária':'Empresa locatária',()=>row.tenant.partyId?this.openParty(row.tenant.partyId):this.openBuilding(row.tenant.id));const lease=b.officeLeases?.find(l=>l.buildingId===row.tenant.id&&l.status==='active');if(lease?.arrears)p.kv('Aluguel atrasado',money(lease.arrears));}else{p.note('Disponível para aluguel');this.section(p,`rent-office:${b.id}:${row.floor}`,'Fundar empresa neste andar',()=>{const type=businessTypes.has(this.officeBusinessType)?this.officeBusinessType:industrial?[...businessTypes][0]:'newsroom';p.buttons([...businessTypes].map(t=>({label:city.buildingTypes[t].label,selected:t===type,click:()=>{this.officeBusinessType=t;}})));const capital=industrial?industrialOperatingCapital(city,type):businessStartupCapital(city,type);p.kv('Capital de operação',money(capital));const founders=city.citizens.filter(c=>!c.entity.destroyed&&city.politics.canOwnBusiness(c)&&c.balance>=(ownsOfficeTower(b,c)?0:Math.max(city.currency.price(100),Math.round(row.rent*(b.municipal?1-economicPolicy(city,'municipalRentDiscount'):1))))+capital).sort((a,d)=>Number(ownsOfficeTower(b,d))-Number(ownsOfficeTower(b,a))||d.balance-a.balance).slice(0,8);if(!founders.length)p.note('Nenhum fundador tem saldo para o primeiro aluguel e capital.');for(const founder of founders)p.button(`${name(founder.entity)} · ${money(founder.balance)}`,()=>{const result=city.economy.rentOffice(b.id,row.floor,type,founder.id);this.notice=result===true?'Locação enviada à simulação.':result?'Andar alugado.':city.lastError||'Não foi possível alugar o andar.';});});}}
      }
      if(b.officeTenantOf){p.kv('Sede',`${city.building(b.officeTenantOf)?.entity.properties.name||'Empresarial'} · ${b.officeFloor+1}º andar`);p.button('VER EMPRESARIAL',()=>this.openBuilding(b.officeTenantOf));}

      p.metrics([['CAIXA',money(b.balance),b.balance<1000?C.red:C.cyan],['EQUIPE',`${occupiedPositions(city,b)}/${b.jobs}`,C.cyan]]);if(ownerSelfHire(city,b))p.note('O proprietário ocupa uma vaga e trabalha sem retirar salário.');
      if(b.type==='police_station'){const officer=city.society.citizen(b.patrolOfficerId),onDuty=officer?.policePatrol,shift=city.justice.policeShift(),investigator=city.society.citizen(b.policeInvestigatorId),investigation=city.justice.cases.find(r=>r.investigation?.officerId===investigator?.id&&r.status==='investigating'),responseCase=city.justice.cases.find(r=>r.response?.stationId===b.id&&r.response.status==='dispatched'),responder=city.society.citizen(responseCase?.response?.officerId),restitution=city.citizens.find(c=>c.policeRestitution?.stationId===b.id),restitutionPhase=({ 'to-suspect':'indo recolher o bem','collect':'apreendendo o bem','to-owner':'levando o bem à vítima','deliver':'entregando o bem','return':'voltando à delegacia'})[restitution?.policeRestitution?.phase]||'em diligência';p.heading('PATRULHA POLICIAL');p.kv('Escala','Diurna 08:00–17:00 · Noturna 20:00–05:00');p.kv('Turno atual',shift==='day'?'Diurno':shift==='night'?'Noturno':'Fora da escala');p.kv('Oficial de patrulha',onDuty?`${name(officer.entity)} · ${onDuty.shift==='night'?'turno noturno':'turno diurno'} · ${onDuty.phase==='return'?'retornando à delegacia':onDuty.phase==='respond'?'respondendo a chamado':'em ronda a pé'}`:'Sem oficial em ronda agora');p.kv('Resposta a chamado',responseCase?`${name(responder?.entity)} · caso #${responseCase.id} · ${responseCase.response.phase==='scene'?'a caminho da cena':'no local'}`:'Sem chamado em atendimento');p.kv('Investigador em campo',investigator?`${name(investigator.entity)} · caso #${investigation?.id??'—'} · ${investigation?.investigation?.phase||'diligência'}`:'Nenhum agente em diligência');p.kv('Restituição de bens',restitution?`${name(restitution.entity)} · caso #${restitution.policeRestitution.caseId} · ${restitutionPhase}${restitution.policeRestitution.waitingReason?` · ${restitution.policeRestitution.waitingReason}`:''}`:'Nenhuma entrega em andamento');p.kv('Ocorrências em investigação',city.justice.cases.filter(r=>r.investigation?.stationId===b.id&&r.status==='investigating').length);p.note('A patrulha percorre rotas acessíveis ao redor da delegacia e responde fisicamente às ocorrências que observa. A escala noturna exige ao menos dois funcionários para alternar a equipe. Investigações visitam as cenas e podem incluir entrevistas presenciais. Salário, necessidades e caminhos limitam o serviço.');}
      if(b.type==='jail'){p.heading('CUSTÓDIA');p.kv('Sabão / medicamentos',`${b.inventory.sabao||0} / ${b.inventory.remedio||0}`);p.kv('Água coletada / contaminação',`${b.waterStock||0} porções / ${(b.waterContamination||0).toFixed(1)}%`);p.kv('Pessoas presas e celas ocupadas',`${city.justice.jailOccupancy(b)} / ${city.justice.jailCapacity(b)}`);p.note('Cada vaga corresponde a uma cela física no interior. A condução reserva a cela antes de iniciar; sem cela, equipe ou rota, a ordem aguarda. Funcionários coletam água em uma fonte local acessível e levam o estoque até a cadeia.');}
      if(funeralSpec(b)){p.heading('ATENDIMENTO FUNERÁRIO');p.kv('Armazenamento e reservas',`${city.justice.funeralOccupancy(b)} / ${city.justice.funeralCapacity(b)} corpos`);for(const [good,n]of Object.entries(funeralSpec(b).inputs))p.kv(city.economy.goods[good]?.label||good,`${b.inventory[good]||0} no estoque · ${n} por procedimento`);p.note('Procedimentos avançam com funcionário presente. Falta de insumos ou equipe mantém o corpo aguardando atendimento.');}
      if(b.type==='school')renderSchool(this,p,b);
      if(civicSpec(b)){const service=civicStatus(city,b);p.heading('ATENDIMENTO');p.kv('Equipe presente / capacidade',`${service.team} / ${service.capacity}`);p.kv('Usuários atendidos agora',service.visitors);p.kv('Visitas concluídas',b.completedVisits||0);p.note(service.reason);}
      p.status(b.active?'EM ATIVIDADE':['residential','super_popular_housing','popular_housing','popular_luxury_housing','luxury_housing'].includes(b.type)?'MORADIA':'INSTALAÇÃO DISPONÍVEL',b.entity.properties.name,b.active?C.green:C.cyan);
      if(b.units?.length&&b.constructionKind!=='open-air'&&b.type!=='townhall'&&b.type!=='council_chamber'){const payer=b.ownerId?city.economy.citizen(b.ownerId)?.accountId:b.accountId,price=city.gigs.quote(b.id,'interior',payer),front=city.gigs.quote(b.id,'frontage',payer);if(payer&&city.accounts.has(payer)){p.heading('BICOS E SERVIÇOS AUTÔNOMOS');p.note('Faxina, jardinagem e pequenos reparos são pagos pelo contratante ao trabalhador que concluir o serviço.');const buttons=[{label:`LIMPAR INTERIOR · ${money(price)}`,click:()=>{const order=city.gigs.createCleaningOrder(payer,b.id,{scope:'interior'});this.notice=order?`Faxina #${order.id} anunciada.`:'Não foi possível contratar. Confira o saldo ou uma tarefa já ativa.';}},{label:`LIMPAR FRENTE · ${money(front)}`,click:()=>{const order=city.gigs.createCleaningOrder(payer,b.id,{scope:'frontage'});this.notice=order?`Faxina externa #${order.id} anunciada.`:'Não foi possível contratar. Confira o saldo ou uma tarefa já ativa.';}}];if(b.repairNeeded||b.condition<85){const fee=city.gigs.quote(b.id,'repair',payer);buttons.push({label:`PEQUENO REPARO · ${money(fee)}`,click:()=>{const order=city.gigs.createRepairOrder(payer,b.id);this.notice=order?`Reparo #${order.id} anunciado.`:'Não foi possível anunciar o reparo.';}});}const garden=city.gigs.gardenPoint(b);if(garden){const fee=city.gigs.quote(b.id,'garden',payer);buttons.push({label:`PLANTAR NO JARDIM · ${money(fee)}`,click:()=>{const order=city.gigs.createGardenOrder(payer,b.id);this.notice=order?`Serviço de jardinagem #${order.id} anunciado.`:'Não foi possível anunciar a jardinagem.';}});}for(const [kind,spec]of Object.entries(GIG_SERVICES)){if(!serviceNeeded(city,b,kind,payer))continue;const fee=city.gigs.quote(b.id,kind,payer);buttons.push({label:`${spec.label.toLocaleUpperCase('pt-BR')} · ${money(fee)}`,click:()=>{const job=city.gigs.createServiceOrder(payer,b.id,kind);this.notice=job?(job.id?`${spec.label} #${job.id} anunciado; pagamento reservado.`:'Pedido de serviço enviado à simulação.'):'Sem demanda, acesso, saldo ou já existe serviço equivalente.';}});}p.buttons(buttons);}}
      const missing=b.active&&INDUSTRIES[b.type]?Object.entries(INDUSTRIES[b.type].inputs).filter(([g,n])=>(b.inventory[g]||0)<n):[];
      if(missing.length)p.status('AGUARDANDO INSUMOS',missing.map(([g,n])=>`${GOODS[g].label}: ${b.inventory[g]||0}/${n}${b.incoming[g]?' · '+b.incoming[g]+' a receber':''}`).join(' · '),C.gold,()=>this.openPanel({detailTab:'stock'}));
      if(b.active&&b.jobs>0&&!occupiedPositions(city,b))p.status('SEM EQUIPE','Nenhum funcionário contratado para operar esta instalação.',C.red,()=>this.openPanel({detailTab:'staff'}));
      if(b.type==='council_chamber')p.kv('Bandeira da sede',b.governingFlagDescription||'Presidência ainda não eleita');
      const leisureSpaces=buildingLeisureSpaces(b);if(leisureSpaces.length)this.section(p,`leisure-spaces:${b.id}`,`Varandas e cobertura (${leisureSpaces.length})`,()=>{for(const s of leisureSpaces){const occupants=city.citizens.filter(c=>c.task==='outdoor_leisure'&&c.outdoorLeisure?.buildingId===b.id&&c.outdoorLeisure.spaceId===s.id);p.kv(s.kind==='balcony'?`Varanda · ${s.floor+1}º andar`:'Cobertura compartilhada',`${occupants.length}/${s.capacity} ocupados`);for(const c of occupants)p.button(name(c.entity),()=>this.openCitizen(c.id));}});
      renderBuildingCampaignMaterials(this,p,b);
      const occupants=city.citizens.filter(c=>c.indoorLocation?.buildingId===b.id);
      this.section(p,'inside',`Pessoas no interior (${occupants.length})`,()=>{p.kv('Presentes',occupants.length);for(const c of occupants)p.record(name(c.entity),`${c.action} · ${c.indoorLocation.floor+1}º andar`,()=>this.openCitizen(c.id));});
      if(b.type==='newsroom'){p.kv('Linha editorial',newsroomGenre(b));p.kv('Última edição',b.newsEditionDay??'Ainda não impressa');p.kv('Exemplares produzidos hoje',b.newsPrintedDay===city.day?b.newsCopies:0);p.note(b.officialJournal?'Jornal obrigatório, custeado pela prefeitura. Cada edição usa quatro folhas e preserva até oito atos públicos; inclui votos individuais.':'Papel chega por transporte. Cada cópia consome 3–5 folhas; anúncios pagos são identificados no acervo.');p.button('ACERVO DO JORNAL',()=>this.openPanel({tab:'publications',publicationOwner:b.accountId,selectedPublicationId:null}));}

      const industry=INDUSTRIES[b.type];
      if(['cycle_assembler','shipyard'].includes(b.type))renderAssembly(this,p,b);
      if(b.type==='vehicle_wash'){
        const activeWashes=(city.vehicles?.washJobs||[]).filter(j=>j.providerId===b.id&&!['completed','cancelled'].includes(j.status));
        const doneWashes=(city.vehicles?.washJobs||[]).filter(j=>j.providerId===b.id&&j.status==='completed').length;
        p.heading('OPERAÇÃO DO LAVA-JATO');
        p.kv('Sabão em estoque',`${b.inventory.sabao||0} barras · ${b.washSoapCharges||0}/${SOAP_CHARGES_PER_BAR} doses da barra aberta`);
        p.kv('Lavagens em andamento / concluídas',`${activeWashes.length} / ${doneWashes}`);
        p.note('Cada barra de sabão rende quatro lavagens completas, atendendo clientes no local ou em atendimento móvel.');
        for(const j of activeWashes)p.record(`Lavagem #${j.id} · veículo #${j.vehicleId}`,`${j.status} · ${j.labor}/${j.duration} min · ${money(j.price)}`,()=>this.openPanel({tab:'transport',views:{transport:'vehicles'},selectedVehicleId:j.vehicleId,selected:null}));
      }
      if(b.type==='paintworks')renderFactoryPaint(this,p,b);
      if(['builder','cycle_workshop'].includes(b.type))for(const j of city.paint.jobs.filter(j=>j.providerId===b.id&&!['completed','cancelled'].includes(j.status)))p.record(`Pintura #${j.id} · ${colorName(j.color)}`,`${j.status} · ${j.labor.toFixed(0)}/${j.requiredLabor}`,()=>{});
      if(['bearing_factory','frame_factory','deck_factory','tire_factory','chain_factory','safety_equipment','saddle_factory'].includes(b.type)){p.kv('Revisão da peça produzida',b.partDesign||1);p.button('INICIAR NOVA REVISÃO DA PEÇA',()=>city.vehicles.revisePart(b.id));}
      if(['cycle_shop','cycle_assembler','boat_shop','shipyard'].includes(b.type))for(const v of [...city.vehicles.units.values()].filter(v=>!v.active&&!v.scrapped&&v.holderAccountId===b.accountId))p.record(`${city.vehicles.model(v)?.brand} · ${city.vehicles.model(v)?.name}`,money(city.vehicles.vehiclePrice(v)),()=>this.openPanel({tab:'transport',views:{transport:'vehicles'},selectedVehicleId:v.id,selected:null}));
      if(b.type==='quarry'){const rem=city.economy.quarryStatus(b).remaining;p.kv('Pedra restante nos depósitos',Number.isFinite(rem)?rem:'Infinito');}
      if(b.type==='forestry'){const trees=[...city.nature.plants.values()].filter(t=>t.buildingId===b.id);p.kv('Árvores cultivadas / maduras',`${trees.length} / ${trees.filter(t=>t.stage==='mature').length}`);p.kv('Sementes disponíveis',b.seedStock);p.note('Os trabalhadores cortam árvores no local, replantam com sementes e carregam a madeira até o depósito.');for(const c of city.citizens.filter(c=>c.forestryJob?.buildingId===b.id))p.card(name(c.entity),`${c.action} · ${c.forestryJob.load||0} madeiras em transporte`,()=>this.openCitizen(c.id));}
      if(b.type==='council_chamber'){const chamber=city.politics.council.getChamber();p.kv('Plenário',`${b.width*b.depth} células no térreo`);p.kv('Gabinetes / vereadores',`${chamber.officeCount||0} / ${city.politics.council.members.length}`);for(const member of city.politics.council.members.filter(m=>city.units.get(m.officeUnitId)?.buildingId===b.id))p.record(member.name,`Gabinete ${member.officeUnitId}`,()=>this.select(b.entity,member.officeUnitId));}
      if(b.type==='research_institute'){
        const studies=city.politics.getResearch().studies.filter(s=>s.instituteId===b.id),current=studies.find(s=>s.mode==='service'&&s.status==='collecting');p.kv('Pesquisas publicadas / em coleta',`${studies.filter(s=>s.status==='published').length} / ${studies.filter(s=>['funding','collecting'].includes(s.status)).length}`);p.kv('Trabalho da próxima pesquisa',current?`${current.responses.length}/${current.target} entrevistas`:'Sem contrato em execução');p.note('Institutos atendem pesquisas eleitorais e contratos anuais de opinião pública, aprovação de candidatos e demanda de mercado.');
        p.windowLink('COLETAS, FINANCIADORES E ENTREVISTADORES',()=>this.openPanel({tab:'government',views:{government:'elections'},politicsTab:'institutes',studyId:null}));
        for(const s of studies.slice(-3).reverse())p.record(`Coleta #${s.id}`,`${s.responses.length}/${s.target} entrevistas · ${money(s.funded)} recebidos`,()=>this.openPanel({tab:'government',views:{government:'elections'},politicsTab:'institutes',studyId:s.id}));
      }
      if(b.ownerId&&b.type!=='research_institute'&&INDUSTRIES[b.type]){p.button('CONTRATAR PESQUISA DE DEMANDA',()=>city.politics.getResearch().commissionService(b.accountId,'market-demand',b.id));const reports=city.politics.getResearch().studies.filter(s=>s.serviceType==='market-demand'&&s.subjectId===b.id&&s.status==='published').slice(-1);for(const report of reports)p.record(`Pesquisa de mercado #${report.id}`,`${report.report?.rows?.[0]?.label||'Relatório disponível'} · amostra ${report.report?.sampleSize||report.target}`,()=>this.openPanel({tab:'government',views:{government:'elections'},politicsTab:'institutes',researchDirectoryView:'services',studyId:report.id}));}
      if(b.active&&!b.municipal&&city.economy.businesses.some(company=>company.id===b.id))p.button('ANUNCIAR PELA CIDADE',()=>this.openPanel({tab:'urban-art',selected:null,views:{'urban-art':'advertising'},advertisingCompanyId:b.id}));
      if(b.type==='publisher'){p.kv('Páginas por novo livro',b.bookPages||5);p.note('Cada livro consome uma folha por página; panfletos consomem uma folha. Dois registros por página.');p.buttons([2,5,10,20,32].map(pages=>({label:`${pages} PÁGINAS`,selected:(b.bookPages||5)===pages,click:()=>city.publications.configure(b.id,pages)})));}
      if(industry){p.heading('CADEIA PRODUTIVA');p.note(industry.impact);p.note('Insumos: '+(b.type==='paper_mill'?'3 madeiras ou 4 fibras de cânhamo':Object.entries(industry.inputs).map(([g,n])=>`${n} ${GOODS[g].label}`).join(', ')||'Trabalho e recursos locais'));p.note('Produtos: '+(Object.entries(industry.outputs).map(([g,n])=>`${n} ${GOODS[g].label}`).join(', ')||'Crédito e guarda de depósitos'));if(b.type==='bank'){const line=city.bank.developmentLines?.find(l=>l.bankId===b.id);if(line){p.kv('Refinanciamento municipal recebido',money(line.principal));p.kv('Dívida do banco com o município',money(line.remaining));p.kv('Devolvido ao município',money(line.repaid));}p.kv('Depósitos protegidos',money([...city.bank.deposits.values()].filter(d=>d.bankId===b.id).reduce((n,d)=>n+d.balance,0)));p.kv('Crédito a receber',money(city.bank.loans.filter(l=>l.bankId===b.id && !['paid','written-off'].includes(l.status)).reduce((n,l)=>n+l.remaining+l.interest,0)));p.note(`Novos empréstimos: ${(city.bank.policy.loanRate*100).toFixed(2)}% ao dia; poupança: ${(city.bank.policy.savingsRate*100).toFixed(2)}% ao dia. Prazos: 30 parcelas para subsistência; 180 para empresas; 240 para iniciar cadeias, com carência durante a obra e 14 dias após a abertura. Depósitos são protegidos; rendimentos dependem do caixa do banco.`);}}
      const queueEntrance=b.officeTenantOf?city.building(b.officeTenantOf)||b:b;
      const waiting=(queueEntrance.serviceQueue||[]).filter(q=>q.buildingId===b.id&&city.society.citizen(q.citizenId)?.task===q.kind).sort((a,z)=>a.sequence-z.sequence);
      if(waiting.length)this.section(p,`service-queue:${b.id}`,`Filas de atendimento (${waiting.length})`,()=>{for(const [i,q] of waiting.entries()){const person=city.society.citizen(q.citizenId);if(person)p.record(`${i+1}. ${name(person.entity)}`,q.kind==='toilet'?'Banheiro':'Alimentação',()=>this.openCitizen(person.id));}p.note('A ordem é respeitada para cada banheiro ou serviço de alimentação.');});
      p.kv('Arquitetura',HOUSE_STYLES[b.architecture]?.label||'Padrão');this.reputationPanel(p,b);
      if(b.type==='forestry'){const plants=[...city.nature.plants.values()].filter(t=>t.buildingId===b.id);p.kv('Árvores cultivadas',plants.length);p.kv('Maduras',plants.filter(t=>t.stage==='mature').length);p.kv('Sementes em germinação',city.nature.seeds.filter(t=>t.buildingId===b.id).length);p.note('Cada lote de madeira consome uma árvore madura a até 14 tiles. O corte replanta uma semente; árvores novas levam de 3 a 4 dias para crescer.');}
      p.kv('Tipo de ocupação', isVerticalFarm(b)?'Fazenda vertical / canteiros por andar':b.constructionKind === 'open-air' ? 'Ar livre / no nível do solo' : 'Edifício');
      p.button(`TERRENO ${b.plotId}`, () => this.setPlotSelection(b.plotId));
      p.kv('Situação', b.active ? 'Em atividade' : b.type === 'residential' ? 'Residencial' : 'Instalação disponível');
      if(b.type==='mint'){p.kv('Emitido hoje',money(city.currency.issuedToday));p.kv('Inflação acumulada',`${((city.currency.priceIndex-1)*100).toFixed(2)}%`);p.note('A cota diária entra no tesouro mesmo sem funcionário na casa da moeda.');}
      p.note('Gestor da empresa'); if (b.ownerId) p.button(name(city.economy.citizen(b.ownerId)?.entity), () => this.openCitizen(b.ownerId)); else p.note(b.municipal?'Empresa municipal / patrimônio público':b.equityShares?.length?'Sem gestor elegível no momento':'Serviço público');

      if(['super_popular_housing','popular_housing','popular_luxury_housing'].includes(b.type)){const social=[...city.housing.homes.values()].filter(h=>h.buildingId===b.id && city.housing.isSocial(h));if(social.length){p.heading('OCUPAÇÃO SOCIAL');p.kv('Famílias abrigadas / moradias',`${social.filter(h=>city.housing.residents(h).length>0).length} / ${social.length}`);p.kv('Moradores',city.citizens.filter(c=>!c.entity.destroyed && social.some(h=>h.id===c.homeId)).length);p.kv('Adultos sem teto na cidade',city.citizens.filter(c=>!c.entity.destroyed && city.society.isAdult(c) && !c.homeUnitId).length);p.note('Ocupação gratuita com propriedade municipal. Famílias sem teto com dependentes e menos recursos têm prioridade.');}}
    } else if(this.detailTab==='finance'){
      p.heading('FINANÇAS E PROPRIEDADE');
      for(const loan of city.bank.loans.filter(l=>l.clientId===b.accountId&&l.purpose==='vehicle')){p.kv(`Crédito do veículo ${loan.vehicleId}`,money(loan.remaining+loan.interest));p.kv('Parcela diária',money(loan.dailyPayment));}
      if(city.economy.businesses.includes(b)&&b.ownerId!=null){const loan=city.bank.businessLoan(b),plans=city.bank.recoveryPlans(),plan=plans.filter(x=>x.businessId===b.id).sort((a,d)=>d.filedAt-a.filedAt)[0];if(loan){p.heading('RECUPERAÇÃO JUDICIAL');p.kv('Dívida empresarial vinculada',money(loan.remaining+loan.interest));p.kv('Parcelas em atraso',loan.missed||0);if(plan){const status=({protection:'Proteção contra cobrança','under-review':'Aguardando decisão do tribunal',active:'Plano homologado e em cumprimento',completed:'Plano concluído',rejected:'Pedido não homologado',failed:'Plano encerrado por inadimplência'})[plan.status]||plan.status;p.kv('Processo',`#${plan.id} · ${status}`);p.kv('Condições propostas',`${plan.proposedTerms?.installments||360} parcelas · juros ${(100*(plan.proposedTerms?.rate||0)).toFixed(3)}% ao dia`);if(plan.reason)p.note(plan.reason);}if(!plan||!['protection','under-review','active'].includes(plan.status)){p.note('O plano pode suspender a cobrança por até três dias enquanto um tribunal com equipe avalia a continuidade da empresa.');p.button('REQUERER RECUPERAÇÃO JUDICIAL',()=>{const result=city.bank.fileRecoveryPlan(b.id,b.ownerId);this.notice=result===true?'Pedido de recuperação judicial enviado ao tribunal.':result?`Pedido de recuperação judicial #${result.id} protocolado.`:city.lastError||'Não foi possível protocolar o pedido.';});}}}
      p.metrics([[b.type==='townhall'?'SALDO MUNICIPAL':'CAIXA',money(b.balance),b.balance<1000?C.red:C.gold],['EQUIPE',`${occupiedPositions(city,b)}/${b.jobs}`,C.cyan]]); p.kv(b.type==='townhall'?'Entradas acumuladas':'Receita acumulada', money(b.totalRevenue)); p.kv(b.type==='townhall'?'Saídas acumuladas':'Despesas acumuladas', money(b.totalExpenses)); if(b.type==='townhall')p.note('Este saldo é o tesouro municipal, o mesmo exibido na barra. Recebe impostos e emissão e paga obras, benefícios e despesas da sede. Reservas de contratos já saíram do saldo disponível.');else p.kv('Dividendos pagos', money(b.dividends));
      const agreements=(city.economy.supplyAgreements||[]).filter(a=>a.buyerId===b.id||a.sellerId===b.id);if(agreements.length){p.heading('ACORDOS DE FORNECIMENTO');for(const a of agreements)p.note(`${GOODS[a.good].label}: ${city.accountName(city.building(a.sellerId)?.accountId)} → ${city.accountName(city.building(a.buyerId)?.accountId)}, ${money(a.unitPrice)}/unidade`);}if(b.active&&city.economy.businesses.includes(b)){
        const shares=equityShares(city,b),valuation=equityValue(city,b);p.heading('PARTICIPAÇÕES DA EMPRESA');p.kv('Valor estimado da empresa',money(valuation));p.note('Participações são frações da empresa. O maior acionista privado administra quando a prefeitura não detém mais da metade.');
        for(const share of shares){p.kv(city.accountName(share.accountId),`${(share.points/100).toFixed(2)}%`);if(share.accountId!=='treasury'&&share.points>0)this.section(p,`share-sale:${b.id}:${share.accountId}`,'Colocar participação à venda',()=>{for(const percent of [5,10,25,50,100]){const points=percent*100;if(points<=share.points)p.button(`VENDER ${percent}% DA EMPRESA`,()=>{const result=city.economy.offerShares(b.id,share.accountId,points);this.notice=result===true?'Oferta enviada à simulação.':result?'Oferta criada.':city.lastError||'Oferta indisponível.';});}});}
        const publicPoints=shares.find(s=>s.accountId==='treasury')?.points||0;if(publicPoints)this.section(p,`share-public:${b.id}`,'Propor privatização à Câmara',()=>{p.note('A cota diária do prefeito já coloca ações públicas no mercado. Uma venda adicional precisa ser aprovada pela Câmara.');for(const percent of [5,10,25,50,100])if(percent*100<=publicPoints)p.button(`PROPOR VENDA DE ${percent}%`,()=>{const bill=city.politics.submitBill('privatize',{buildingId:b.id,percent});this.notice=bill?`Projeto #${bill.id} enviado à Câmara para votação.`:city.lastError||'Não foi possível propor a privatização.';});});
        for(const offer of (b.shareOffers||[]).filter(o=>o.status==='open')){p.heading(`OFERTA #${offer.id}`);p.kv('Vendedor',city.accountName(offer.sellerId));p.kv('Disponível',`${(offer.remaining/100).toFixed(2)}%`);p.kv('Preço por 1%',money(Math.ceil(offer.valuation/100)));p.note('Investidores podem adquirir parcelas automaticamente.');this.section(p,`share-buy:${b.id}:${offer.id}`,'Comprar para um investidor',()=>{const points=Math.min(500,offer.remaining),price=Math.ceil(offer.valuation*points/10000),buyers=city.citizens.filter(c=>!c.entity.destroyed&&city.society.isAdult(c)&&c.accountId!==offer.sellerId&&c.balance>=price).sort((a,d)=>d.balance-a.balance).slice(0,8);if(!buyers.length)p.note('Nenhum investidor possui saldo para esta parcela.');for(const buyer of buyers)p.button(`${name(buyer.entity)} · ${(points/100).toFixed(2)}% · ${money(price)}`,()=>{const result=city.economy.buyShares(b.id,offer.id,buyer.accountId,points);this.notice=result===true?'Compra enviada à simulação.':result?'Participação comprada.':city.lastError||'Compra indisponível.';});});if(offer.sellerId!=='treasury')p.button('CANCELAR OFERTA',()=>city.economy.cancelShareOffer(b.id,offer.id,offer.sellerId));}
        if(b.shareHistory?.length)this.section(p,`share-history:${b.id}`,'Histórico de participações',()=>{for(const entry of [...b.shareHistory].slice(-20).reverse())p.note(`${stamp(entry.minute)} · ${city.accountName(entry.from)} → ${city.accountName(entry.to)} · ${(entry.points/100).toFixed(2)}% · ${money(entry.price||0)}`);});
      }
      p.heading('MOVIMENTAÇÕES RECENTES'); this.transactions(p, b.accountId);
    } else if(this.detailTab==='infrastructure'){
      p.heading('ESTRUTURA E SERVIÇOS DO IMÓVEL');const furnishings=b.units.flatMap(u=>roomFurnitureForCity(city,b,u)),types=new Map();for(const f of furnishings)types.set(f.label,(types.get(f.label)||0)+1);for(const [label,count]of types)p.kv(label,count);for(const store of b.homeFoodStores?.values()||[])p.kv(`Geladeira · ${city.society.citizen(store.ownerId)?.entity.properties.name||store.ownerId}`,`${store.meals.length} refeições guardadas`);
      p.kv('Andares / limite de ampliação',`${b.floors} / 12`);
      p.meter('Conservação',b.condition??100);
      const post = [...city.lighting.sites.values()].find(post => post.buildingId === b.id && !post.public && post.status !== 'cancelled');
      if (post) { p.kv('Responsável pela iluminação', city.accountName(post.payerId)); p.kv('Iluminação do imóvel', !post.built ? post.projectId ? 'Em construção' : 'Aguarda contratação' : post.lit ? 'Aceso' : post.fuel > 0 ? 'Apagado / dia' : 'Sem óleo'); p.kv('Óleo no poste', `${post.fuel} horas de iluminação`); }
      p.kv('Orientação da fachada',`${ROTATION_LABELS[b.rotation||0]} · ${(b.rotation||0)*90}°`);
      p.kv('Desnível do terreno',Number(b.terrain?.variation||0).toFixed(2));
      p.kv('Circulação comum',`${b.circulation?.length||0} células`);
      const facilities=[...city.sanitation.facilities.values()].filter(f=>f.buildingId===b.id);
      p.heading('BANHEIROS');
      if(!facilities.length)p.note('Nenhum banheiro cadastrado.');
      for(const f of facilities)p.meter(`Banheiro ${f.id} · limpeza`,f.cleanliness);
      p.heading('OBRAS NO IMÓVEL');
      const works=city.development.projects.filter(o=>o.buildingId===b.id&&!o.cancelled&&o.status!=='completed');
      if(!works.length)p.note('Nenhuma ampliação ou reparo em andamento.');
      for(const o of works)p.record(o.name,o.error||o.status,()=>this.openContract(o.id));
    } else if (this.detailTab === 'stock') {
      p.heading('INVENTÁRIO REAL'); p.kv('Capacidade', `${inventoryUsed(b)}/${b.inventoryCapacity} itens`); p.kv('Reservado para recebimento', incomingItems(b)); p.kv('Espaço livre', inventoryFree(b)); p.meter('Ocupação do armazém', inventoryUsed(b) / b.inventoryCapacity * 100, inventoryFree(b) < 12 ? C.red : C.cyan); for (const [id, spec] of Object.entries(GOODS)) p.kv(spec.label, b.inventory?.[id] || 0);
      if(['clothing_store','tailor'].includes(b.type)){
        p.heading('LINHAS DE ROUPA E TIRAGEM');
        p.buttons([
          {label:'CONFECCIONAR NOVO PADRÃO',click:()=>{const created=city.clothingAction('pattern',{buildingId:b.id});this.notice=created===true?'Padrão solicitado à confecção.':created?`Novo padrão ${created.patternId} confeccionado (${created.symbols.length} símbolos).`:city.lastError||'Não foi possível confeccionar padrão.';}},
          {label:'CRIAR NOVA LINHA',click:()=>{const line=city.clothingAction('line',{buildingId:b.id});this.notice=line===true?'Nova linha solicitada à confecção.':line?`${line.name} criada (tiragem fixa de ${line.editionSize} peças).`:city.lastError||'Não foi possível criar linha.';}}
        ]);
        p.note('Enquadre um lugar na vista 3D e fotografe este momento para uma tiragem de camisetas. A foto conserva o cenário e o horário atuais.');
        const photograph=layoutId=>{
          try{
            const photo=captureClothingCityPhoto(city);
            if(!photo){this.notice='Abra a vista 3D da cidade antes de fotografar.';return;}
            const line=city.clothingAction('photo-line',{buildingId:b.id,photo,layoutId});
            this.notice=line===true?'Linha fotográfica solicitada à confecção.':line?`${line.name} criada com a fotografia da cidade.`:city.lastError||'Não foi possível criar a linha fotográfica.';
          }catch{this.notice='Não foi possível fotografar esta vista. Aguarde o próximo quadro 3D e tente novamente.';}
        };
        p.buttons([{label:'FOTOGRAFAR VISTA · FRENTE',click:()=>photograph('foto-cartao-postal')},{label:'FOTOGRAFAR VISTA · COSTAS',click:()=>photograph('foto-cartao-costas')}]);
        const photographs=(city.clothingPhotos||[]);
        if(photographs.length){p.kv('Fotografias conservadas',photographs.length);for(const photo of photographs.slice(-3).reverse())p.record(photo.title||photo.place.label,`${stamp(photo.capturedAt)} · ${photo.place.label} · (${photo.place.x.toFixed(1)}, ${photo.place.y.toFixed(1)})`,()=>{});}
        const lines=(b.clothingLines||[]).slice(-8).reverse();
        if(!lines.length)p.note('Nenhuma linha de roupa criada ainda.');
        else for(const line of lines)p.record(line.name,`${colorName(line.color)}${line.artPrint?.kind==='city-photo'?' · fotografia da cidade':line.pattern?` · ${line.pattern.symbols.length} símbolos`:''} · tiragem ${line.produced}/${line.editionSize}`,()=>{});
        const patterns=(b.clothingPatterns||[]).slice(-6).reverse();
        if(patterns.length&&p.visible(44)){
          patterns.forEach((pat,idx)=>{drawPartyFlag(p.ui.ctx,pat.flag,p.x+idx*46,p.y,40,40,null,{border:false});});
          p.space(46);
        }
      }
      if(b.garments?.length){
        p.heading('PEÇAS INDIVIDUAIS E PROCEDÊNCIA');
        for(const g of b.garments.slice(-24).reverse()){
          const owners=(g.ownerHistory||[]).map(h=>`${h.ownerName} · ${stamp(h.minute)}`).join(' → ')||g.brandName,
            washes=(g.washingHistory||[]).map(w=>`${stamp(w.minute)} · ${w.method}`).join(' → ')||'nenhuma';
          p.record(`${g.piece} · ${g.style} · ${g.dirt<8?'limpa':'aguarda lavagem'}`,`${g.brandName}${g.editionSize?` · tiragem ${g.editionNumber}/${g.editionSize}`:''} · ${colorName(g.color)}${g.patternFlag?` · ${g.patternFlag.emblems?.length||0} símbolos`:''} · condição ${g.condition.toFixed(0)}% · sujeira ${(g.dirt||0).toFixed(0)}% · donos: ${owners} · lavagens: ${washes}`,g.brandId?()=>this.openBuilding(g.brandId):()=>{});
        }
      }
      if (b.type === 'quarry') p.kv('Reserva mineral restante', 'Infinito');
      if(b.type==='farm'){const farm=city.economy.farmCapacity(b);p.heading('ÁREA E CAPACIDADE AGRÍCOLA');p.kv('Solo ocupado / área de cultivo',`${b.width*b.depth} / ${farm.area} células`);if(isVerticalFarm(b))p.kv('Cultivo vertical',`${b.floors} andares · corredores e escadas fora dos canteiros`);p.kv('Talhões',farm.fields);p.kv('Funcionários / postos totais',`${occupiedPositions(city,b)} / ${farm.jobs}`);p.kv('Colheita com todos os talhões',`${farm.harvest} unidades`);p.kv('Potencial estimado/dia',`${farm.daily} unidades`);p.note('Estimativa para 480 minutos de trabalho. Sementes, crescimento, equipe, refeições, transporte e capacidade do armazém limitam a produção real.');}
      if(b.type==='forestry'){const license=city.nature.fellingLicense(b),pending=city.nature.fellingLicenses?.find(r=>r.holderId===b.id&&r.status==='pending');p.heading('LICENÇA DE CORTE SILVESTRE');p.kv('Situação',license?`${license.remaining} cortes · vence ${stamp(license.expiresAt)}`:pending?'Em análise municipal':'Sem licença vigente');p.note('Oito cortes por sete dias. Taxa municipal de 80. Árvores de manejo próprio e limpeza autorizada para obras são isentas.');p.buttons([{label:'REQUERER LICENÇA',click:()=>city.nature.requestFellingLicense(b)}]);}
      if (b.crop) { p.heading(`CULTIVO / ${CROPS[b.crop].label}`); p.kv('Sementes', b.seedStock); for (const [i, f] of b.fields.entries()) { p.note(`Talhão ${i + 1}: ${f.plantedAt === null ? 'aguarda plantio' : 'em crescimento'}`); p.meter('Trabalho', f.labor / (f.requiredLabor||120) * 100); p.meter('Crescimento', f.plantedAt === null ? 0 : (city.minute - f.plantedAt) / CROPS[b.crop].grow * 100); } }
      if (b.type === 'bakery') p.note('Receita: trigo transformado em pão pelo trabalho da equipe.');
      p.heading('INSUMOS PROCURADOS'); const missing = Object.entries(b.inputDemand || {}).filter(([, qty]) => qty > 0);
      for (const [id, qty] of missing) p.kv(GOODS[id].label, qty); if (!missing.length) p.note('Nenhum insumo pendente.');
      p.kv('Ocorrências de falta', b.stockouts);
    } else if (this.detailTab === 'history') {
      this.journal(p,b.accountId);
    } else if (this.detailTab === 'staff') {
      if(city.economy.businesses.includes(b)){
        const staff=city.citizens.filter(c=>!c.entity.destroyed&&(c.jobId===b.id||c.businessIds?.includes(b.id)));
        const issued=staff.filter(c=>c.wardrobe?.some(g=>g.uniformCompanyId===b.id&&g.condition>0&&!g.discarded)).length;
        p.kv('Uniformes entregues',`${issued}/${staff.length}`);
        p.note('A empresa encomenda uniformes às confecções e paga a compra e o frete. Funcionários usam o uniforme das 8h às 17h, inclusive em pausas e deslocamentos.');
      }
      p.kv('Postos ocupados', `${occupiedPositions(city,b)}/${b.jobs}`); if(ownerSelfHire(city,b))p.note('O proprietário ocupa um posto de trabalho e não recebe salário por esse trabalho.'); p.kv('Salário base/hora', money(b.wage * 60));
      const hiring=requirements(city,b);p.heading('RECRUTAMENTO E CARREIRA');p.kv('Habilidade mínima',hiring.minSkill);p.kv('Experiência mínima comprovada',`${(hiring.minExperienceMinutes/60).toFixed(1)} horas`);p.kv('Avaliação mínima',`${hiring.minRating}/100`);p.kv('Formação de iniciantes',hiring.allowTraining?'Aceita candidatos em formação':'Exige todos os requisitos');p.buttons([{label:'BASE +10%',click:()=>city.economy.configureEmployment(b.id,{baseWage:b.baseWage*1.1})},{label:'BASE -10%',click:()=>city.economy.configureEmployment(b.id,{baseWage:b.baseWage/1.1})}]);p.buttons([{label:'HABILIDADE +10',click:()=>city.economy.configureEmployment(b.id,{minSkill:hiring.minSkill+10})},{label:'EXPERIÊNCIA +8H',click:()=>city.economy.configureEmployment(b.id,{minExperienceMinutes:hiring.minExperienceMinutes+480})},{label:'AVALIAÇÃO +10',click:()=>city.economy.configureEmployment(b.id,{minRating:hiring.minRating+10})}]);p.buttons([{label:hiring.allowTraining?'EXIGIR REQUISITOS':'ACEITAR FORMAÇÃO',click:()=>city.economy.configureEmployment(b.id,{allowTraining:!hiring.allowTraining})},{label:'VAGA DE ENTRADA',click:()=>city.economy.configureEmployment(b.id,{minSkill:0,minExperienceMinutes:0,minRating:0,allowTraining:true})}]);p.note('Seleção compara habilidade, experiência comprovada, referências e vínculos. Candidaturas levam ao menos uma hora, exceto na fundação da cidade. Empresas com caixa e vagas persistentes elevam suas ofertas; funcionários podem aceitar salários melhores.');
      renderCompanyRecruitment(this,p,b);
      p.heading('ALIMENTAÇÃO DOS FUNCIONÁRIOS'); p.kv('Refeições fornecidas', b.mealsServed); p.kv('Compras para refeições', money(b.mealPurchaseCost)); p.kv('Vales pagos', `${b.vouchersIssued} / ${money(b.foodVoucherCost)}`); p.kv('Qualidade das refeições', b.mealQuality || 1);
      p.note('A empresa compra alimentos para a sede e os canteiros. Sem refeição no local, o vale é de pelo menos R$ 30 ou seis vezes o preço da refeição, por atendimento.');
      p.note('A seleção combina habilidade, experiência comprovada, avaliações anteriores, dedicação, reputação e vínculos. A habilidade também influencia o salário.');
      for (const id of b.workers) { const c = city.economy.citizen(id); if (!c) continue; p.button(name(c.entity), () => this.openCitizen(id)); p.meter(SKILLS[JOB_SKILL[b.type]] || 'Habilidade', c.skills[JOB_SKILL[b.type]] || 0, C.cyan); }
      if (!occupiedPositions(city,b)) p.note('Nenhum funcionário contratado.');
    } else if (this.detailTab === 'services' && ['builder','road_paving','road_maintenance'].includes(b.type)) {
      p.heading(b.type==='road_paving'?'CONTRATOS DE ASFALTAMENTO':b.type==='road_maintenance'?'CONTRATOS DE MANUTENÇÃO VIÁRIA':'SERVIÇOS DA CONSTRUTORA');
      for (const offer of city.development.serviceOffers(b.id)) { p.note(offer.label, C.cyan); p.kv('Mão de obra por célula', money(offer.feePerCell)); }
      p.note('Contratos de prédios sob medida definem largura, profundidade e andares dentro do terreno. Materiais, fretes e serviço são pagos pelo contratante; o serviço só é liberado após a conclusão.');
      this.contracts(p, city.development.projects.filter(o => o.builderId === b.id).slice(-20).reverse());
    } else {
      p.note('Espaços na fachada; miolo de circulação comum. Moradias populares municipais oferecem ocupação social gratuita; os demais imóveis mantêm seus contratos de compra ou aluguel.');
      let u = city.units.get(this.unitId); if (u?.buildingId !== b.id) u = b.units[0]; this.unitId = u?.id || null;
      this.unitMap(p,b,u);
      if (u) { p.heading(`ESPAÇO ${u.x+1}, ${u.y+1} / ${u.z+1}º ANDAR`); p.kv('Cômodo', { bedroom: 'Quarto', bathroom: 'Banheiro', dining: 'Refeitório', workspace: 'Área da empresa' }[u.roomType]); if (u.homeId) p.kv('Casa', this.homeLabel(u.homeId)); p.kv('Proprietário', city.accountName(u.ownerId)); this.accountLink(p, u.ownerId);
        p.kv('Ocupante', u.tenantId || u.occupantId ? city.accountName(u.tenantId || u.occupantId) : 'Livre'); this.accountLink(p, u.tenantId || u.occupantId);
        const social=city.housing.isSocial(city.housing.homes.get(u.homeId));p.kv('Venda',social?'Patrimônio público / sem venda':money(u.price)); p.kv('Aluguel/dia',social?'Gratuito':money(u.rent)); p.kv('Em atraso', money(u.arrears)); p.kv('Anúncio',social?(u.tenantId?'Ocupação social':'Vaga social'):u.forSale ? 'À venda' : u.forRent ? 'Para alugar' : 'Uso próprio / ocupado'); }

    }
  }
  unitMap(p,b,selected) {
    p.heading('PLANTA DOS ESPAÇOS');
    p.buttons(Array.from({length:b.floors},(_,z)=>({label:`${z+1}º ANDAR`,selected:(selected?.z||0)===z,click:()=>{this.unitId=b.units.find(u=>u.z===z)?.id||null;}})));
    const size=Math.min(38,Math.floor(p.w/b.width)),height=b.depth*size,at=p.y;
    if(p.visible(height))for(let y=0;y<b.depth;y++)for(let x=0;x<b.width;x++){
      const u=b.units.find(u=>u.x===x&&u.y===y&&u.z===(selected?.z||0)),px=p.x+x*size,py=at+y*size;
      if(u){
        const label={bedroom:'Q',bathroom:'B',dining:'R',workspace:'E'}[u.roomType]||'E';
        p.ui.button(px,py,size-3,size-3,label,()=>{this.unitId=u.id;},{selected:u.id===selected?.id});
        p.ui.ctx.fillStyle=u.tenantId||u.occupantId?C.green:u.forSale?C.gold:C.cyan;p.ui.ctx.fillRect(px+4,py+size-8,size-11,2);
      }else{p.ui.ctx.fillStyle=C.surface;p.ui.ctx.fillRect(px,py,size-3,size-3);p.ui.text('::',px+Math.max(1,(size-19)/2),py+Math.max(1,(size-11)/2),C.muted);}
    }
    p.space(height+12);p.note('Q quarto / B banheiro / E empresa / :: circulação',C.muted);p.note('Verde: ocupado / amarelo: à venda / azul: privado',C.muted);
  }
  journal(p,account) {
    this.journalFilters??={};this.journalPages??={};
    const kind=this.journalFilters[account]||'all';
    const options=[['all','TODOS'],['employment','EMPREGO'],['ownership','PROPRIETÁRIOS'],['housing','MORADIA'],['sale','VENDAS'],['service','SERVIÇOS'],['production','PRODUÇÃO'],['credit','CRÉDITO'],['finance','FINANÇAS'],['policy','POLÍTICAS'],['social','CONVÍVIO'],['relationship','VÍNCULOS'],['reputation','REPUTAÇÃO'],['government','GOVERNO'],['nature','VEGETAÇÃO'],['transport','FRETES'],['construction','OBRAS'],['family','FAMÍLIA']];
    p.heading('HISTÓRICO DETALHADO');
    const pending=[...this.city.history.pendingFinance.values()].filter(row=>row.from===account || row.to===account);
    if(pending.length)p.note(`Folha da hora atual: ${pending.reduce((n,row)=>n+row.transactions,0)} pagamentos em consolidação. Valores já movimentaram as contas.`,C.muted);
    this.selectControl(p,'Filtrar histórico',options,kind,value=>{this.journalFilters[account]=value;this.journalPages[account]=0;});
    const rows=this.cachedList(`journal:${account}:${kind}`,()=>this.city.history.rows(account,kind).filter(e=>this.matches(e.message)).reverse());
    const pages=Math.max(1,Math.ceil(rows.length/20)),page=Math.min(this.journalPages[account]||0,pages-1);
    p.note(`${rows.length} registros disponíveis / página ${page+1} de ${pages}`);
    p.kv('Ocorrências desde a fundação',this.city.history.journals.get(account)?.total||0);
    if(this.city.history.favoriteArchive.has(String(account).startsWith('citizen:')?Number(String(account).slice(8)):account))p.note(`Favorito: ${this.city.history.favoriteLimit?this.city.history.favoriteLimit.toLocaleString('pt-BR')+' registros por favorito':'histórico sem limite'}.`);
    p.button('ABRIR REGISTROS VINCULADOS',()=>{const target=this.go('log');target.logCitizenId=null;target.logBuildingId=null;target.logAccountId=account;target.logReference=null;target.selectedEventId=null;});
    p.rows(rows.slice(page*20,page*20+20),entry=>p.record(entry.message,`${stamp(entry.minute)} · ${options.find(([id])=>id===entry.kind)?.[1]||entry.kind}`,()=>this.openEvent(entry.id),false,{value:entry.amount!==undefined?money(entry.amount):'',color:C.cyan}));
    p.buttons([{label:'ANTERIOR',click:()=>{this.journalPages[account]=Math.max(0,page-1);}},{label:'PRÓXIMA',click:()=>{this.journalPages[account]=Math.min(pages-1,page+1);}}]);
    if(!rows.length)p.note('Nenhum registro nesta categoria.');
  }
  policyAction(message, action) {
    action();
    this.city.setPolicies({ taxRate: this.city.taxRate, currency: { ...this.city.currency.policy },
      bank: { ...this.city.bank.policy }, welfare: { ...this.city.welfare.policy } }, message);
  }
  accountLink(p, id) { if (String(id).startsWith('citizen:')) p.button('ABRIR FICHA DO MORADOR', () => this.openCitizen(Number(id.split(':')[1]))); }
  transactions(p, account) {
    const rows = this.city.ledger.filter(l => l.from === account || l.to === account).slice(-18).reverse();
    p.table([{label:'Quando',weight:.7},{label:'Movimentação',weight:2},{label:'Valor',weight:1}],rows.map(l=>({cells:[stamp(l.minute),l.reason,`${l.to===account?'+':'−'}${money(l.amount)}`],color:l.to===account?C.green:C.red})),{empty:'Nenhuma movimentação registrada.'});
  }
  demands(p) {
    const mode=this.demandTab||'opportunities';p.links([['opportunities','Oportunidades'],['prices','Preços'],['agreements','Acordos'],['chains','Cadeias produtivas']].map(([id,label])=>({label,selected:id===mode,click:()=>this.openPanel({demandTab:id})})));
    if(mode==='chains'){
      const execution=this.city.development.executionReport();p.metrics([['SEM OCUPAÇÃO',execution.unemployed],['OBRAS PRONTAS P/ TRABALHO',execution.ready],['AGUARDANDO PEDRA',execution.waiting]]);p.kv('Construtores no canteiro / em deslocamento',`${execution.working} / ${execution.travelling}`);p.kv('Obras com orçamento insuficiente',execution.unfunded);if(this.city.development.roadPlanning)p.note('Ruas: '+this.city.development.roadPlanning.reason);
      p.heading('ETAPAS DA PRODUÇÃO');p.note('A procura por produtos finais planeja também os fornecedores. Etapas ausentes ganham prioridade com o tempo de espera.');
      const rows=(this.city.economy.productionPlan||[]).filter(r=>this.matches(`${BUILDING_TYPES[r.type]?.label} ${CROPS[r.crop]?.label||''} ${r.reason}`)),selected=rows.find(r=>`${r.type}:${r.crop||''}`===this.selectedDemandKey);
      if(selected){p.heading(BUILDING_TYPES[selected.type].label);p.note(selected.reason);p.note(selected.response?.state||selected.state);p.kv('Instaladas / em construção',`${selected.current} / ${selected.planned}`);if(selected.response?.projectId)p.button('ABRIR OBRA',()=>this.openContract(selected.response.projectId));}
      p.table([{label:'Etapa',weight:2},{label:'Situação',weight:3},{label:'Prioridade'}],rows.map(r=>({cells:[`${BUILDING_TYPES[r.type]?.label}${r.crop?' · '+CROPS[r.crop].label:''}`,r.response?.state||r.state,Math.round(r.priority)],selected:r===selected,click:()=>{this.selectedDemandKey=`${r.type}:${r.crop||''}`;this.resetScroll();}})));return;
    }
    if(mode==='prices'){p.heading('PREÇOS E MERCADO');const rows=Object.entries(this.city.economy.market||{}).filter(([,r])=>r.demand>0||r.stock>0).filter(([g])=>this.matches(GOODS[g].label));p.table([{label:'Produto',weight:1.7},{label:'Preço'},{label:'Oferta'},{label:'Procura'}],rows.map(([g,r])=>({cells:[GOODS[g].label,money(this.city.economy.goods[g].price),Math.round(r.stock),Math.round(r.demand)]})));return;}
    if(mode==='agreements'){p.heading('ACORDOS ENTRE EMPRESAS');const city=this.city;p.table([{label:'Produto'},{label:'Fornecedor',weight:1.5},{label:'Comprador',weight:1.5},{label:'Preço'}],(city.economy.supplyAgreements||[]).map(a=>({cells:[GOODS[a.good].label,name(city.building(a.sellerId)?.entity),name(city.building(a.buyerId)?.entity),money(a.unitPrice)],click:()=>this.openBuilding(a.buyerId)})));return;}
    p.heading('DEMANDAS E OPORTUNIDADES');const rows=this.city.economy.demands.filter(d=>d.score>0&&this.matches(`${BUILDING_TYPES[d.type].label} ${CROPS[d.crop]?.label||''}`));

    const d=rows.find(row=>row.type+':'+(row.crop||'')===this.selectedDemandKey);if(d){p.heading('DETALHES DA OPORTUNIDADE');p.note(d.reason);if(d.response){p.kv('Resposta',d.response.state);if(d.response.projectId)p.kv('Projeto',d.response.projectId);}if(d.required!==undefined){p.kv('Necessidade',d.required);p.kv('Capacidade estimada',d.supply);p.kv('Estoque',d.stock);}}else p.note('Selecione uma oportunidade para ver capacidade, estoque e resposta.');
    p.rows(rows,d=>{const key=d.type+':'+(d.crop||''),selected=this.selectedDemandKey===key;p.record(`${BUILDING_TYPES[d.type].label}${d.crop?' / '+CROPS[d.crop].label:''}`,d.response?.state||d.reason,()=>{this.selectedDemandKey=key;this.resetScroll();},selected,{value:Math.round(d.score)+' pts',color:d.score>=100?C.red:C.cyan});});
  }
  analyticsFilters(p){
    const f=this.analyticsFilter??={segment:'all',gender:'all',orientation:'all',political:'all'};
    const groups=[['segment','PÚBLICO',[['all','Todos'],['workers','Empregados'],['unemployed','Desempregados'],['owners','Empresários'],['homeless','Sem moradia']]],['gender','GÊNERO',[['all','Todas'],['woman','Mulheres'],['man','Homens'],['nonbinary','Não binários']]],['orientation','ORIENTAÇÃO',[['all','Todas'],['hetero','Outro gênero'],['homo','Mesmo gênero'],['bi','Diferentes gêneros'],['aromantic','Sem interesse romântico']]],['political','POLÍTICA',[['all','Todas'],...POLITICAL_POSITIONS.map(x=>[x,x])]]];
    for(const [key,label,options]of groups){p.note(label,T.muted);p.buttons(options.map(([id,text])=>({label:text,selected:f[key]===id,click:()=>{f[key]=id;this.resetScroll();}})));}
    return f;
  }
  analytics(p){
    const city=this.city,f=this.analyticsFilters(p),filterKey=`${f.segment}:${f.gender}:${f.orientation}:${f.political}`,now=performance.now();let cached=this.analyticsViewCache;
    if(!cached||cached.key!==filterKey||cached.minute!==city.minute&&now-(cached.at||0)>500){
      const people=city.citizens.filter(c=>!c.entity.destroyed&&(!f.segment||f.segment==='all'||f.segment==='workers'&&!!c.jobId||f.segment==='unemployed'&&city.society.isAdult(c)&&!c.jobId&&!c.businessIds.length||f.segment==='owners'&&c.businessIds.length||f.segment==='homeless'&&!c.homeUnitId)&&(!f.gender||f.gender==='all'||c.socialProfile?.gender===f.gender)&&(!f.orientation||f.orientation==='all'||c.socialProfile?.orientation===f.orientation)&&(!f.political||f.political==='all'||describePoliticalOrientation(c).position===f.political));
      cached=this.analyticsViewCache={key:filterKey,minute:city.minute,at:now,people,means:Object.fromEntries(['food','water','energy','toilet','hygiene','health'].map(k=>[k,people.length?people.reduce((n,c)=>n+(c.needs[k]||0),0)/people.length:0])),hungry:people.filter(c=>c.task==='food'||c.needs.food<20).length,toilet:people.filter(c=>c.task==='toilet'||c.needs.toilet<20).length,tired:people.filter(c=>c.task==='energy'||c.needs.energy<20).length};
    }
    const people=cached.people;
    const needs=['food','water','energy','toilet','hygiene','health'];
    p.heading('POPULAÇÃO E NECESSIDADES');p.metrics([['PESSOAS NO FILTRO',people.length,C.cyan],['SEM BANHEIRO',cached.toilet,C.gold],['SEM COMIDA',cached.hungry,C.red],['SEM DESCANSO',cached.tired,C.gold]]);
    this.analyticsHistory??=new Map();const key=filterKey,hour=Math.floor(city.minute/60),series=this.analyticsHistory.get(key)||[];
    if(series.at(-1)?.hour!==hour){series.push({hour,minute:city.minute,needs:cached.means,hunger:cached.hungry,toilet:cached.toilet,energy:cached.tired});if(series.length>72)series.shift();this.analyticsHistory.set(key,series);}
    p.note(`Média das necessidades do grupo filtrado · ${people.length} pessoas. Amostra atual ${stamp(city.minute)}; o painel guarda até 72 coletas horárias observadas nesta sessão.`);
    for(const n of needs)p.chart(NEED_LABELS[n],series.map(s=>s.needs[n]),n==='food'?C.red:n==='toilet'?C.gold:C.cyan,{height:48,minimum:0,maximum:100});
    const waitingToilet=people.filter(c=>c.task==='toilet'||c.serviceQueue?.kind==='toilet').length,waitingFood=people.filter(c=>['food','workmeal'].includes(c.task)||c.serviceQueue?.kind==='food').length;
    const cleanliness=city.sanitation.cleanliness();p.heading('SERVIÇOS E FILAS');p.metrics([['ESPERANDO BANHEIRO',waitingToilet,C.gold],['ESPERANDO COMIDA',waitingFood,C.gold],['FEZES NA CIDADE',cleanliness.streetFeces+cleanliness.indoorFeces,C.red]]);
    p.buttons([{label:'VER FILAS E INSTALAÇÕES',click:()=>this.go('sanitation',{view:'queues'})},{label:'VER BANHEIROS',click:()=>this.go('sanitation',{view:'facilities'})}]);
  }
  marketAnalytics(p){const city=this.city;
    p.heading('DEMANDA DE MERCADO');const goods=Object.entries(city.economy.market||{}).map(([good,row])=>({good,label:GOODS[good]?.label||good,demand:row.demand||0,stock:row.stock||0,price:city.economy.goods[good]?.price||0})).filter(g=>g.demand||g.stock).sort((a,b)=>b.demand-a.demand).slice(0,12);
    p.chart('Procura atual pelos produtos mais demandados',goods.map(g=>g.demand),C.cyan,{height:72});
    p.table([{label:'Produto',weight:2},{label:'Procura'},{label:'Estoque'},{label:'Preço'}],goods.map(g=>({cells:[g.label,Math.round(g.demand),Math.round(g.stock),money(g.price)]})));
  }
  productionAnalytics(p){const city=this.city;
    p.heading('CADEIAS PRODUTIVAS');const plans=(city.economy.productionPlan||[]).filter(r=>r.score>0||r.current||r.planned).sort((a,b)=>b.priority-a.priority).slice(0,18);
    p.table([{label:'Etapa',weight:2},{label:'Instaladas'},{label:'Planejadas'},{label:'Prioridade'}],plans.map(r=>({cells:[`${BUILDING_TYPES[r.type]?.label||r.type}${r.crop?' · '+(CROPS[r.crop]?.label||r.crop):''}`,r.current||0,r.planned||0,Math.round(r.priority||0)],click:()=>this.openPanel({tab:'production',views:{production:'demand'},selectedDemandKey:`${r.type}:${r.crop||''}`})})));
  }
  companyAnalytics(p){const city=this.city;
    p.heading('NEGÓCIOS');const types=[...new Set(city.economy.businesses.filter(b=>b.active&&!b.entity.destroyed).map(b=>b.type))],filter=this.analyticsBusinessType||'all';p.note('Filtrar por ramo');this.nativeSelect(this.analyticsTypeInput,p,[['all','Todos os ramos'],...types.map(t=>[t,BUILDING_TYPES[t]?.label||t])],filter,p.x,p.y,Math.min(p.w,360));p.space(24);
    const businesses=city.economy.businesses.filter(b=>b.active&&!b.entity.destroyed&&(filter==='all'||b.type===filter)).sort((a,b)=>((b.totalRevenue||0)-(b.totalExpenses||0))-((a.totalRevenue||0)-(a.totalExpenses||0)));
    p.table([{label:'Empresa',weight:2},{label:'Equipe'},{label:'Vendas'},{label:'Resultado'}],businesses.slice(0,80).map(b=>({cells:[name(b.entity),`${occupiedPositions(city,b)}/${b.jobs}`,money(b.totalRevenue||0),money((b.totalRevenue||0)-(b.totalExpenses||0))],click:()=>this.openBuilding(b.id)})));
  }
  businessAnalysis(p,b){
    const city=this.city,rows=(city.marketHistory||[]).filter(s=>s.seller===b.accountId||s.buildingId===b.id),sales=rows.filter(s=>['retail','wholesale'].includes(s.kind)),customers=new Map(),goods=new Map(Object.entries(b.salesStats?.goods||{}).map(([key,r])=>[key,{quantity:r.units,revenue:r.revenue,sales:r.transactions}]));
    for(const [accountId]of Object.entries(b.salesStats?.customers||{})){const person=city.accounts.get(accountId)?.entity?.properties?.citizen;if(person){const c=city.society.citizen(person.id);if(c)customers.set(c.id,c);}}
    for(const s of sales){const person=city.accounts.get(s.buyer)?.entity?.properties?.citizen;if(person){const c=city.society.citizen(person.id);if(c)customers.set(c.id,c);}if(b.salesStats?.goods)continue;const key=s.good||'serviço';const row=goods.get(key)||{quantity:0,revenue:0,sales:0};row.quantity+=s.quantity||1;row.revenue+=s.amount||0;row.sales++;goods.set(key,row);}
    const audience=[...customers.values()].filter(c=>(this.analyticsFilter?.gender==='all'||!this.analyticsFilter?.gender||c.socialProfile?.gender===this.analyticsFilter.gender)&&(this.analyticsFilter?.orientation==='all'||!this.analyticsFilter?.orientation||c.socialProfile?.orientation===this.analyticsFilter.orientation)&&(this.analyticsFilter?.political==='all'||!this.analyticsFilter?.political||describePoliticalOrientation(c).position===this.analyticsFilter.political));
    const demographicFilter=['gender','orientation','political'].some(k=>this.analyticsFilter?.[k]&&this.analyticsFilter[k]!=='all'),accounts=new Set(audience.map(c=>c.accountId)),selectedCustomers=Object.entries(b.salesStats?.customers||{}).filter(([id])=>accounts.has(id)),selectedGoods=demographicFilter?new Map():goods;
    if(demographicFilter){for(const[,customer]of selectedCustomers)for(const[g,r]of Object.entries(customer.goods||{})){const item=selectedGoods.get(g)||{quantity:0,revenue:0,sales:0};item.quantity+=r.units||0;item.revenue+=r.revenue||0;item.sales+=r.transactions||0;selectedGoods.set(g,item);}if(!selectedGoods.size)for(const s of sales.filter(s=>accounts.has(s.buyer))){const g=s.good||'serviço',item=selectedGoods.get(g)||{quantity:0,revenue:0,sales:0};item.quantity+=s.quantity||1;item.revenue+=s.amount||0;item.sales++;selectedGoods.set(g,item);}}
    const filteredSales=demographicFilter?sales.filter(s=>accounts.has(s.buyer)):sales,filteredTransactions=demographicFilter?selectedCustomers.reduce((n,[,r])=>n+r.transactions,0):(b.salesStats?.transactions??sales.length),filteredUnits=demographicFilter?selectedCustomers.reduce((n,[,r])=>n+r.units,0):(b.salesStats?.units??[...goods.values()].reduce((n,r)=>n+r.quantity,0));
    p.heading('RESULTADOS DA OPERAÇÃO');p.note(`${name(b.entity)} · ${BUILDING_TYPES[b.type]?.label||b.type} · recorte de vendas retido no histórico comercial.`);
    p.metrics([['VENDAS REGISTRADAS',filteredTransactions,C.cyan],['UNIDADES VENDIDAS',filteredUnits,C.green],['RECEITA COMERCIAL',money(demographicFilter?selectedCustomers.reduce((n,[,r])=>n+r.revenue,0):b.salesStats?.revenue||b.totalRevenue||rows.reduce((n,s)=>n+s.amount,0)),C.gold],['CLIENTES IDENTIFICADOS',audience.length,C.cyan]]);
    const daily=Array.from({length:14},(_,i)=>{const day=city.day-13+i,dayRows=filteredSales.filter(s=>Math.floor(s.minute/1440)+1===day);return dayRows.reduce((n,s)=>n+(s.quantity||1),0);});p.chart(`Unidades vendidas por dia · ${demographicFilter?'público selecionado':'todos os compradores'} · últimos 14 dias`,daily,C.green,{height:86,minimum:0});
    p.heading('PRODUTOS E VENDAS');p.table([{label:'Produto',weight:2},{label:'Transações'},{label:'Unidades'},{label:'Receita'}],[...selectedGoods].map(([g,r])=>({cells:[GOODS[g]?.label||g,r.sales,r.quantity,money(r.revenue)]})));
    const flow=new Map();for(const row of city.economy.goodsLedger||[]){if(row.from!==b.id&&row.to!==b.id)continue;const direction=row.from===b.id?'Saídas':'Entradas',key=`${direction}:${row.good}`,entry=flow.get(key)||{direction,good:row.good,quantity:0,events:0,latest:row.minute};entry.quantity+=row.quantity||0;entry.events++;entry.latest=Math.max(entry.latest,row.minute||0);flow.set(key,entry);}
    if(b.substanceBlocked)p.note(b.substanceBlocked,C.red);
    const substanceStock=Object.entries(b.inventory||{}).filter(([g,q])=>q>0&&city.substances?.controlled(g));if(substanceStock.length){p.heading('QUALIDADE, MARCAS E INTENSIDADE DOS LOTES');p.table([{label:'Produto',weight:2},{label:'Estoque'},{label:'Qualidade'},{label:'Marca / intensidade',weight:2}],substanceStock.map(([g,q])=>{const lots=city.substances.lots(b,g),labels=[...new Set(lots.filter(l=>l.quantity>0).map(l=>`${l.brandName||GOODS[g]?.label||g}${l.intensity?` · ${l.intensity}% ${l.intensityUnit||''}`:''}`))];return {cells:[GOODS[g]?.label||g,q,`${city.substances.quality(b,g).toFixed(0)}/100`,labels.join(' / ')||'—']};}));}
    if(INDUSTRIES[b.type]){const industry=INDUSTRIES[b.type],plan=(city.economy.productionPlan||[]).find(r=>r.type===b.type&&(!r.crop||r.crop===b.crop));p.heading('CADEIA DE PRODUÇÃO');p.note(industry.impact);p.kv('Insumos por ciclo',Object.entries(industry.inputs).map(([g,n])=>`${n} ${GOODS[g]?.label||g}`).join(' · ')||'Trabalho e recursos locais');p.kv('Produtos por ciclo',Object.entries(industry.outputs).map(([g,n])=>`${n} ${GOODS[g]?.label||g}`).join(' · ')||'Serviço');if(plan){p.kv('Prioridade da cadeia',Math.round(plan.priority||0));p.note(plan.reason||plan.response?.state||plan.state);}p.table([{label:'Fluxo',weight:1.2},{label:'Produto',weight:2},{label:'Unidades'},{label:'Registros'},{label:'Mais recente'}],[...flow.values()].sort((a,z)=>z.latest-a.latest).map(r=>({cells:[r.direction,GOODS[r.good]?.label||r.good,r.quantity,r.events,stamp(r.latest)]})),{empty:'Ainda não há movimentações de produção registradas para esta empresa.'});}
    p.heading('CLIENTELA');p.note('Filtre a clientela registrada pelas características simuladas dos compradores; compras por contas institucionais ficam fora do recorte pessoal.');
    const demo=(key,label,labels)=>{p.note(label,T.muted);p.buttons(labels.map(([id,text])=>({label:text,selected:(this.analyticsFilter?.[key]||'all')===id,click:()=>{this.analyticsFilter??={gender:'all',orientation:'all',political:'all'};this.analyticsFilter[key]=id;this.resetScroll();}})));};
    demo('gender','GÊNERO', [['all','Todos'],['woman','Mulheres'],['man','Homens'],['nonbinary','Não binários']]);demo('orientation','ORIENTAÇÃO SEXUAL', [['all','Todas'],['hetero','Outro gênero'],['homo','Mesmo gênero'],['bi','Diferentes gêneros'],['aromantic','Sem interesse romântico']]);demo('political','ORIENTAÇÃO POLÍTICA', [['all','Todas'],...POLITICAL_POSITIONS.map(x=>[x,x])]);
    const audienceRows=[];for(const [label,get,keys]of [['Gênero',c=>c.socialProfile?.gender,[['woman','Mulheres'],['man','Homens'],['nonbinary','Não binários']]],['Orientação sexual',c=>c.socialProfile?.orientation,[['hetero','Outro gênero'],['homo','Mesmo gênero'],['bi','Diferentes gêneros'],['aromantic','Sem interesse romântico']]],['Orientação política',c=>describePoliticalOrientation(c).position,POLITICAL_POSITIONS.map(x=>[x,x])]])for(const [key,labelValue]of keys)audienceRows.push({cells:[`${label} · ${labelValue}`,audience.filter(c=>get(c)===key).length]});
    p.table([{label:'Perfil',weight:2},{label:'Compradores'}],audienceRows);
    p.heading('CONTRATOS E SERVIÇOS');const agreements=(city.economy.supplyAgreements||[]).filter(a=>a.buyerId===b.id||a.sellerId===b.id),cleaning=city.sanitation.jobs.filter(j=>j.payerId===b.accountId),work=city.development.projects.filter(j=>j.accountId===b.accountId&&!j.cancelled&&j.status!=='completed'),purchases=(city.marketHistory||[]).filter(s=>s.buyer===b.accountId&&s.seller!==b.accountId).slice(-24).reverse();
    p.metrics([['FUNCIONÁRIOS',b.workers.length,C.cyan],['VALES-ALIMENTAÇÃO',b.vouchersIssued||0,C.gold],['REFEIÇÕES NO LOCAL',b.mealsServed||0,C.green],['LIMPEZA CONTRATADA',cleaning.length,C.cyan]]);
    p.kv('Gasto com vales',money(b.foodVoucherCost||0));p.kv('Obras / serviços em andamento',work.length);p.kv('Acordos de fornecimento',agreements.length);
    for(const a of agreements)p.record(`${GOODS[a.good]?.label||a.good} · ${a.buyerId===b.id?'compra':'venda'}`,`${city.building(a.buyerId===b.id?a.sellerId:a.buyerId)?.entity.properties.name||'Fornecedor ausente'} · ${money(a.unitPrice)} por unidade`,()=>this.openBuilding(a.buyerId===b.id?a.sellerId:a.buyerId));
    for(const j of cleaning)p.record(`Faxina ${j.kind==='feces'?'de fezes':'do imóvel'} #${j.id}`,`${j.status} · ${money(j.fee)} · ${city.building(j.providerId)?.entity.properties.name||'Prestador ausente'}`,()=>this.openBuilding(j.providerId));
    for(const s of purchases)p.record(s.reason,`${stamp(s.minute)} · ${money(s.amount)} · ${s.good?`${GOODS[s.good]?.label||s.good} × ${s.quantity||1}`:'serviço'}`,()=>{const provider=[...city.buildings,...city.economy.businesses].find(x=>x.accountId===s.seller);if(provider)this.openBuilding(provider.id);});
    const deliveries=city.logistics.shipments.filter(s=>s.buyer?.id===b.id||s.payerAccountId===b.accountId),painting=city.paint.jobs.filter(j=>j.payer===b.accountId||j.clientId===b.id),office=city.building(b.officeTenantOf);
    p.kv('Fretes contratados / recebidos',deliveries.length);p.kv('Serviços de pintura',painting.length);if(office)p.kv('Aluguel empresarial',`${office.entity.properties.name} · ${b.officeFloor+1}º andar`);
    const diningFloors=Array.from({length:b.floors},(_,z)=>b.units.filter(u=>u.z===z));
    p.heading('ALIMENTAÇÃO DA EQUIPE');const completeDining=diningFloors.findIndex((units,z)=>city.workMeals.completeFloor(b,z)&&units.filter(u=>u.roomType!=='circulation').every(u=>u.roomType==='dining'));
    if(completeDining>=0){p.status('REFEITÓRIO PRÓPRIO',`Andar ${completeDining+1} inteiro · refeições servidas ${b.mealsServed||0}`,C.green);p.button('ENCERRAR REFEITÓRIO',()=>{const ok=city.setWorkplaceDiningFloor(b.id,completeDining,false);this.notice=ok?'Refeitório encerrado.':city.lastError;});}
    else {p.note('Sem um andar inteiro de refeitório, a empresa paga vale-alimentação quando o funcionário compra uma refeição.');for(let z=0;z<diningFloors.length;z++){const units=diningFloors[z];if(city.workMeals.completeFloor(b,z)&&units.filter(u=>u.roomType!=='circulation').every(u=>u.roomType==='workspace'))p.button(`CONVERTER ${z+1}º ANDAR EM REFEITÓRIO`,()=>{const ok=city.setWorkplaceDiningFloor(b.id,z,true);this.notice=ok?'Andar completo convertido em refeitório.':city.lastError;});}}
    p.heading('FINANÇAS E ESTOQUE');p.kv('Caixa',money(b.balance));p.kv('Despesas acumuladas',money(b.totalExpenses||0));p.kv('Salário-base',money(b.wage||0));p.kv('Estoque ocupado',`${inventoryUsed(b)}/${b.inventoryCapacity}`);p.kv('Produtos e insumos',Object.entries(b.inventory||{}).filter(([,n])=>n>0).map(([g,n])=>`${GOODS[g]?.label||g}: ${n}`).join(' · ')||'Sem estoque');
    p.buttons([{label:'ABRIR OPERAÇÃO',click:()=>{this.detailTab='profile';this.resetScroll();}},{label:'ABRIR ESTOQUE',click:()=>{this.detailTab='stock';this.resetScroll();}},{label:'ABRIR HISTÓRICO',click:()=>{this.detailTab='history';this.resetScroll();}}]);
  }
  favoriteDirectory(p){
    const favorites=this.favorites||this.host?.favorites;if(!favorites){p.note('Lista de favoritos indisponível.');return;}
    const people=Object.entries(favorites.people).map(([id,pref])=>({id:Number(id),pref,citizen:this.city.society.citizen(Number(id))})).filter(row=>row.citizen&&!row.citizen.entity.destroyed);
    if(this.view()==='settings'){
      p.heading('MARCADOR NO MAPA');p.note('O marcador acompanha a pessoa e fica visível acima da cabeça quando ela está na câmera.');
      p.heading('RETENÇÃO DE ATIVIDADE');p.note('Aumenta o histórico guardado para cada pessoa, empresa ou partido favorito. Registros antigos já removidos não podem ser recuperados.');
      const options=[[20000,'20.000 registros por favorito (padrão)'],[50000,'50.000 registros por favorito'],[100000,'100.000 registros por favorito'],[250000,'250.000 registros por favorito'],[0,'Sem limite']];
      this.selectControl(p,'favoriteHistoryLimit',options,favorites.limit,value=>{favorites.limit=Number(value);favorites.persist(true);});return;
    }
    if(['businesses','parties'].includes(this.view())){
      const isParty=this.view()==='parties',collection=isParty?favorites.parties:favorites.businesses,entities=isParty?this.city.politics.parties:this.city.economy.businesses,label=isParty?'PARTIDOS':'EMPRESAS',toggle=id=>isParty?favorites.toggleParty(id):favorites.toggleBusiness(id),display=entity=>isParty?entity.name:name(entity.entity);
      p.heading(`${label} ACOMPANHADOS / ${Object.keys(collection).length}`);p.note('Acompanhamento exclusivo de registros, sem símbolo ou cor no mapa. Use a busca para adicionar.');
      if(this.query.trim())for(const entity of entities.filter(e=>!collection[e.id]&&this.matches(display(e))).slice(0,12))p.record(display(entity),'Adicionar aos registros acompanhados',()=>toggle(entity.id),false,{value:'ACOMPANHAR'});
      const rows=Object.entries(collection),page=Math.min(this.favoriteTrackedPage||0,Math.max(0,Math.ceil(rows.length/12)-1));
      if(rows.length>12)p.buttons([{label:'ANTERIOR',click:()=>{this.favoriteTrackedPage=Math.max(0,page-1);}},{label:'PRÓXIMA',click:()=>{this.favoriteTrackedPage=page+1;}}]);
      for(const [id,pref]of rows.slice(page*12,page*12+12)){const entity=entities.find(e=>e.id===Number(id));p.record(entity?display(entity):`${isParty?'Partido':'Empresa'} #${id}`,'Registros preservados enquanto estiver nos favoritos',()=>isParty?this.openParty(Number(id)):this.openBuilding(Number(id)));p.checkbox('Incluir no histórico personalizado',pref.feed,value=>{pref.feed=value;favorites.persist();});p.buttons([{label:'HISTÓRICO',click:()=>this.openHistory(isParty?`partyId:${id}`:null,isParty?{}:{logBuildingId:Number(id)})},{label:'REMOVER',click:()=>toggle(Number(id))}]);}
      return;
    }
    p.heading(`PESSOAS FAVORITAS / ${people.length}`);
    const query=normalize(this.query.trim());
    const candidates=this.city.citizens.filter(c=>!c.entity.destroyed&&this.matches(`${name(c.entity)} ${c.action} ${c.profession}`)).filter(c=>!favorites.has(c.id)).slice(0,12);
    if(query){p.note('ADICIONAR PESSOA',C.muted);if(!candidates.length)p.note('Nenhuma pessoa disponível para essa busca.');for(const c of candidates)p.record(name(c.entity),`${c.profession||c.action||'Cidadão'} · ${this.city.society.age(c)} anos`,()=>favorites.togglePerson(c.id),false,{value:'＋',color:C.gold});}
    if(!people.length){p.note('Use a busca acima para adicionar uma pessoa. Também é possível marcar alguém pela ficha do cidadão.');return;}
    if(!people.some(person=>person.id===this.favoriteEditorId))this.favoriteEditorId=people[0].id;
    p.heading('ACOMPANHAMENTO');
    for(const {id,pref,citizen}of people){
      const personName=name(citizen.entity),selected=this.favoriteEditorId===id,rowY=p.y;
      p.record(personName,`${this.city.society.age(citizen)} anos · ${citizen.profession||citizen.action||'Rotina'}`,()=>{this.favoriteEditorId=id;this.resetScroll();},selected,{color:C.gold});
      drawFavoriteSymbol(p.ui.ctx,pref.icon,p.x+p.w-21,rowY+8,pref.color,2);
      p.buttons([{label:'SÍMBOLO E COR',selected,click:()=>{this.favoriteEditorId=id;this.resetScroll();}},{label:'HISTÓRICO',click:()=>this.openPanel({tab:'log',logCitizenId:id,logLimit:200})},{label:'REMOVER',click:()=>favorites.togglePerson(id)}]);
    }
    const active=people.find(person=>person.id===this.favoriteEditorId);if(!active)return;
    const personName=name(active.citizen.entity);p.heading(`MARCADOR · ${personName.toLocaleUpperCase('pt-BR')}`);p.checkbox('Incluir as atividades no histórico de canto',active.pref.feed,value=>{active.pref.feed=value;favorites.persist();});
    this.markerEditor(p,active.id,active.pref,()=>favorites.persist());
  }
  markerEditor(p,id,pref,persist){
    p.checkbox('Mostrar fundo do símbolo',pref.background!==false,value=>{pref.background=value;persist({background:value});});
    p.ui.text('COR DO MARCADOR',p.x,p.y+4,C.muted);const color=this.favoriteColorInput(id,pref,persist);this.inputAt(color,p.x+112,p.y,42);p.space(25);
    p.heading(`ESCOLHA ENTRE OS ${FAVORITE_GLYPH_COUNT} SÍMBOLOS DO JOGO`);p.note('Clique em um símbolo para usar acima da cabeça. O símbolo amarelo é o padrão.');
    const cell=22,gap=3,columns=Math.max(1,Math.min(16,Math.floor(p.w/(cell+gap)))),gridWidth=columns*(cell+gap)-gap,startX=p.x+Math.max(0,(p.w-gridWidth)/2),startY=p.y,ctx=p.ui.ctx;
    for(let glyph=0;glyph<FAVORITE_GLYPH_COUNT;glyph++){
      const col=glyph%columns,row=Math.floor(glyph/columns),x=startX+col*(cell+gap),y=startY+row*(cell+gap),selected=glyph===pref.icon;
      if(y+cell>=p.top&&y<=p.bottom){bevel(ctx,x,y,cell,cell,{inset:selected,fill:selected?T.selected:T.paper});drawFavoriteSymbol(ctx,glyph,x+3,y+3,selected?pref.color:T.ink,2);p.ui.regions.push({x,y,w:cell,h:cell,label:`Símbolo ${glyph}${selected?' · selecionado':''}`,onClick:()=>{pref.icon=glyph;persist({icon:glyph});}});}
    }
    p.y=startY+Math.ceil(FAVORITE_GLYPH_COUNT/columns)*(cell+gap)+3;
  }
  favoriteColorInput(id,pref,persist=()=>{(this.favorites||this.host?.favorites).persist();}){
    this.favoriteColorInputs??={};let input=this.favoriteColorInputs[id];if(!input){input=document.createElement('input');input.type='color';input.setAttribute('aria-label',id==='player'?'Cor do marcador do personagem':`Cor do marcador de ${name(this.city.society.citizen(id)?.entity)}`);input.addEventListener('pointerdown',()=>this.host?.manager.raise(this.windowId));this.element.append(input);this.favoriteColorInputs[id]=input;}input.oninput=()=>{pref.color=input.value;persist({color:input.value});};input.value=pref.color;return input;
  }
  customHistory(p){
    const favorites=this.favorites||this.host?.favorites;if(!favorites){p.note('Histórico personalizado indisponível.');return;}
    if(this.view()==='settings'){
      p.heading('LIMITE DE EVENTOS');
      const eventLimits=[[50,'50 eventos'],[100,'100 eventos'],[250,'250 eventos (padrão)'],[500,'500 eventos'],[1000,'1.000 eventos'],[5000,'5.000 eventos'],[10000,'10.000 eventos'],[0,'Sem limite']];
      if(!eventLimits.some(([value])=>value===favorites.eventLimit))eventLimits.push([favorites.eventLimit,`${favorites.eventLimit} eventos`]);
      this.selectControl(p,'custom-history:eventLimit',eventLimits,favorites.eventLimit,value=>favorites.setEventLimit(value));
      this.dynamicSelects??={};let limitInput=this.dynamicSelects['custom-history:eventLimitValue'];
      if(!limitInput){limitInput=document.createElement('input');limitInput.type='number';limitInput.min='0';limitInput.max='1000000';limitInput.step='1';limitInput.value=String(favorites.eventLimit);limitInput.setAttribute('aria-label','Limite personalizado de eventos; zero para sem limite');this.element.append(limitInput);this.dynamicSelects['custom-history:eventLimitValue']=limitInput;}
      if(document.activeElement!==limitInput)limitInput.value=String(favorites.eventLimit);
      limitInput.onchange=()=>{if(!favorites.setEventLimit(limitInput.value))limitInput.value=String(favorites.eventLimit);};
      p.note('Ou digite um limite inteiro (0 = sem limite):');const limitY=p.y;p.space(24);this.paneInput(p,limitInput,p.x,limitY,p.w);
      p.note('Limite total de acontecimentos no histórico personalizado, após os filtros. Sem limite mostra todos os registros ainda disponíveis nas fontes.');
      p.heading('REGISTROS GUARDADOS POR FAVORITO');
      this.selectControl(p,'custom-history:retention',[[20000,'20.000 por favorito (padrão)'],[50000,'50.000 por favorito'],[100000,'100.000 por favorito'],[250000,'250.000 por favorito'],[0,'Sem limite']],favorites.limit,value=>{favorites.limit=Number(value);favorites.persist(true);});
      p.note('Retenção de pessoas, empresas e partidos acompanhados. Aumentar o limite não recupera registros já descartados.');
      p.heading('FONTES DO HISTÓRICO');p.note('Escolha quais acontecimentos aparecem nesta janela.');
      p.checkbox('Acontecimentos importantes do governo',favorites.government,value=>{favorites.government=value;favorites.persist();});
      for(const [id,label]of Object.entries(GOVERNMENT_TOPICS)){
        p.checkbox(label,favorites.topics.includes(id),value=>{favorites.topics=value?[...new Set([...favorites.topics,id])]:favorites.topics.filter(topic=>topic!==id);favorites.persist();});
      }
      p.heading('RECORTE DOS REGISTROS');p.note('Os recortes abaixo se combinam. A pessoa filtra registros vinculados a ela, incluindo reações aos votos da sua bancada.');
      const scope=(key,label,rows)=>this.selectControl(p,`custom-history:${key}`,[[0,label],...rows],favorites.filters[key]||0,value=>{favorites.filters[key]=Number(value)||null;favorites.persist();});
      scope('politicianId','Todas as pessoas e políticos',this.city.citizens.map(c=>[c.id,name(c.entity)]));
      scope('partyId','Todos os partidos',this.city.politics.parties.map(party=>[party.id,party.name]));
      scope('billId','Todos os projetos e votações',this.city.politics.council.bills.map(bill=>[bill.id,`#${bill.id} · ${bill.title}`]));
      scope('interventionId','Todas as intervenções',(this.city.politics.interventions?.records||[]).map(row=>[row.id,`#${row.id} · ${row.title}`]));
      scope('days','Todo o período retido',[[1,'Último dia'],[3,'Últimos 3 dias'],[7,'Últimos 7 dias'],[30,'Últimos 30 dias']]);
      p.button('LIMPAR RECORTES',()=>{favorites.filters={politicianId:null,partyId:null,billId:null,interventionId:null,days:0};favorites.persist();});
      p.heading('TIPOS E SUBFILTROS');p.note('Estes filtros também valem para pessoas, empresas e partidos favoritos. Reações a votos ficam desligadas por padrão; votações e decisões continuam disponíveis.');
      for(const [key,group]of Object.entries(HISTORY_FILTER_GROUPS)){
        const types=Object.keys(group.types),enabled=types.filter(type=>favorites.types.includes(type)).length,open=!!this.helpOpen[`history-filter:${key}`];
        p.disclosure(`${group.label} · ${enabled}/${types.length}`,open,()=>{this.helpOpen[`history-filter:${key}`]=!open;});if(!open)continue;
        p.buttons([{label:'INCLUIR GRUPO',click:()=>{favorites.types=[...new Set([...favorites.types,...types])];favorites.persist();}},{label:'OCULTAR GRUPO',click:()=>{favorites.types=favorites.types.filter(type=>!types.includes(type));favorites.persist();}}]);
        for(const [type,label]of Object.entries(group.types))p.checkbox(label,favorites.types.includes(type),value=>favorites.setType(type,value));
      }
      for(const [key,label,entities,display]of [['businesses','EMPRESAS',this.city.economy.businesses,e=>name(e.entity)],['parties','PARTIDOS',this.city.politics.parties,e=>e.name]]){
        p.heading(label);if(!Object.keys(favorites[key]).length)p.note(`Adicione ${label.toLowerCase()} em Favoritos para acompanhar seus registros.`);
        for(const [id,pref]of Object.entries(favorites[key])){const entity=entities.find(e=>e.id===Number(id));p.checkbox(entity?display(entity):`#${id}`,pref.feed,value=>{pref.feed=value;favorites.persist();});}
      }
      p.heading('PESSOAS');const people=Object.entries(favorites.people);if(!people.length)p.note('Adicione pessoas na aba Pessoas de Favoritos para receber suas atividades.');
      for(const [id,pref]of people){const citizen=this.city.society.citizen(Number(id));p.checkbox(`${name(citizen?.entity)} · incluir atividades`,pref.feed,value=>{pref.feed=value;favorites.persist();});}
      return;
    }
    const events=favorites.events();p.heading(`ACONTECIMENTOS / ${events.length}`);
    if(!events.length){p.note('Nenhum acontecimento nos filtros escolhidos.');return;}
    const limit=events.length;
    p.rows(events.slice(0,limit),event=>p.record(event.message,`${stamp(event.minute)} · ${EVENT_CATEGORIES[event.category]||event.kind}`,()=>this.openEvent(event.id),false,{value:event.amount!==undefined?money(event.amount):'',color:C.cyan}));
  }
  content(p) {
    if(this.tab==='campaign-material'&&this.selected?.properties?.campaignDecoration)return this.detail(p);
    if(this.tab==='mayor')return renderMayorCampaign(this,p);
    if(this.tab==='family')return renderFamilyCampaign(this,p);
    if(this.tab==='world')return renderWorldManagement(this,p);
    if(this.tab==='newgame')return this.worldGeneration(p);
    if(this.tab==='favorites')return this.favoriteDirectory(p);
    if(this.tab==='custom-history')return this.customHistory(p);
    if(this.view()==='analysis'){if(this.tab==='market')return this.marketAnalytics(p);if(this.tab==='production')return this.productionAnalytics(p);if(this.tab==='economy')return this.companyAnalytics(p);}
    if(this.tab==='market')return renderMarket(this,p);
    if(this.tab==='economy')return renderEmployment(this,p);
    if(this.tab==='city'&&this.view()==='services')return renderCivicServices(this,p,{education:renderEducation});
    if(this.tab==='city'&&this.view()==='analysis')return this.analytics(p);
    if(this.tab==='city'&&this.view()==='arts')return this.urbanArt(p);
    if(this.tab==='urban-art'&&this.view()==='advertising')return renderAdvertising(this,p);
    if(this.tab==='urban-art'&&this.view()==='create')return this.urbanArt(p);
    if(this.tab==='urban-art')return renderUrbanArt(this,p);
    if(this.tab==='safety')return renderSafety(this,p);
    if(this.tab==='forensics')return renderForensics(this,p);
    if(this.tab==='justice-case'){const row=this.city.justice.cases.find(c=>c.id===this.justiceCaseId);if(row)return renderCaseDossier(this,p,row);p.note('Processo indisponível.');return;}
    if(this.tab==='justice')return renderJustice(this,p);
    if(this.tab==='custody')return renderCustody(this,p);
    if(this.tab==='party-organization'){renderPartyOrganizationWindow(this,p);return;}
    if(this.tab==='party'){renderPartyDossier(this,p);return;}if(this.tab==='contract'){renderContractDossier(this,p);return;}if(this.tab==='poll-response'){renderPollResponseDossier(this,p);return;}
    if(this.tab==='election'){renderElectionMonitor(this,p);return;}
    if (this.notice&&!this.floating) p.note(this.notice, C.red);
    const render = { city: 'overview', government: 'government', production: 'production', land: 'land', transport: 'transport', sanitation: 'sanitation', log: 'log',event:'eventInspector',publications:'publications',corruption:'corruptionDirectory','corruption-case':'corruptionInspector' }[this.tab];
    if (render) this[render](p);
  }
  overview(p) {
    const city=this.city,s=city.stats(), view=this.view();
    if(view==='nature'){this.naturePanel(p);return;}
    if(view==='fauna'){this.faunaPanel(p);return;}
    if(view==='analysis'){this.analytics(p);return;}
    if(view==='overview'){
      p.metrics([
        ['HABITANTES',s.population,C.cyan,`${s.children} crianças`,()=>this.go('people')],
        ['FELICIDADE',`${Math.round(s.happiness)}%`,s.happiness<40?C.red:C.green,'média da cidade',()=>this.setView('needs')],
        ['SEM MORADIA',s.homeless,s.homeless?C.red:C.green,'pessoas sem casa',()=>this.go('people',{filter:'homeless'})],
        ['TESOURO',money(s.treasury),C.gold,'caixa municipal',()=>this.go('government')],
      ]);
      p.columns(q=>{
        q.heading('ATENÇÃO DA CIDADE');
        const hungry=city.citizens.filter(c=>c.needs.food<30), critical=city.citizens.filter(c=>Math.min(c.needs.food,c.needs.water,c.needs.health)<20),dirty=[...city.sanitation.facilities.values()].filter(f=>f.cleanliness<25);
        q.card(`${hungry.length} PESSOAS COM FOME`,'Alimentação abaixo de 30%',()=>this.go('people',{filter:'food'}),false,hungry.length?C.red:C.green);
        q.card(`${critical.length} EM RISCO`,'Água, comida ou saúde em nível crítico',()=>this.go('people',{filter:'critical'}),false,critical.length?C.red:C.green);
        q.card(`${dirty.length} BANHEIROS SUJOS`,'Limpeza abaixo de 25%',()=>this.go('sanitation',{filter:'dirty'}),false,dirty.length?C.gold:C.green);
      },q=>{
        q.heading('A CIDADE EM MOVIMENTO');
        q.kv('Empregados / postos totais',`${s.employed} / ${s.jobs}`);q.kv('Vagas abertas',s.vacancies);q.kv('Empresas ativas',s.businesses);
        q.kv('Obras em andamento',city.development.projects.filter(o=>!o.cancelled&&o.status!=='completed').length);
        q.kv('Cargas em andamento',city.logistics.shipments.filter(o=>!['delivered','cancelled'].includes(o.status)).length);
        q.kv('Entregas concluídas',city.logistics.delivered);q.kv('Casais / amizades',`${s.couples} / ${s.friendships}`);q.kv('Nascimentos / mortes',`${s.births} / ${s.deaths}`);
        q.button('ACOMPANHAR AS OBRAS',()=>this.go('land',{view:'projects'}));q.button('VER ABASTECIMENTO',()=>this.go('production'));
      });
      p.heading('ÚLTIMOS ACONTECIMENTOS');this.events(p,this.recentCityEvents(2));p.button('ABRIR HISTÓRICO COMPLETO',()=>this.go('log'));
    } else if(view==='needs'){
      p.heading('CONDIÇÕES DE VIDA');
      p.meters(Object.entries(NEED_LABELS).map(([key,label])=>[label,city.citizens.reduce((n,c)=>n+c.needs[key],0)/Math.max(1,s.population)]));
      p.heading('PESSOAS QUE PRECISAM DE ATENÇÃO');
      const rows=city.citizens.filter(c=>Math.min(...Object.values(c.needs))<30).sort((a,b)=>Math.min(...Object.values(a.needs))-Math.min(...Object.values(b.needs)));
      for(const c of rows){const need=Object.entries(c.needs).sort((a,b)=>a[1]-b[1])[0];p.card(name(c.entity),`${NEED_LABELS[need[0]]}: ${Math.round(need[1])}% / ${c.action}`,()=>this.openCitizen(c.id),false,C.red);}
      if(!rows.length)p.note('Todos os habitantes estão com necessidades acima de 30%.',C.green);
    } else {p.heading('ATIVIDADE DA CIDADE');this.events(p,this.recentCityEvents(30));}
  }
  urbanArt(p){
    const city=this.city,justice=city.justice,art=justice.art.filter(a=>!a.entity.destroyed),authoredArt=art.filter(a=>justice.isAuthoredArtwork?justice.isAuthoredArtwork(a):!a.commercial&&!a.campaignDecorationId&&a.copyOfArtId==null),cases=justice.cases.filter(c=>!['closed','dismissed'].includes(c.status));
    p.metrics([['OBRAS ATIVAS',art.length,C.cyan],['ESCULTURAS',art.filter(a=>['statue','monument'].includes(a.kind)).length,C.gold],['ARTISTAS',new Set(authoredArt.map(a=>a.creatorId).filter(Number.isInteger)).size,C.green],['OCORRÊNCIAS',cases.length,cases.length?C.red:C.green]]);
    p.heading('ARTISTAS E ARTE URBANA');p.note('A arte também nasce sem patrocínio: moradores podem pendurar bandeiras, pintar mensagens e montar esculturas com materiais simples. Cada pessoa forma sua própria opinião ao ver uma obra pela primeira vez; visualizações, aprovação, circulação e permanência constroem o renome do artista, que ecoa como legado pela eternidade.');
    const workspace=this.artWorkspace||'create';p.links([['create','ENCOMENDAR'],['collection','ARTISTAS E ACERVO']].map(([id,label])=>({label,selected:workspace===id,click:()=>{this.artWorkspace=id;this.resetScroll();}})));
    if(workspace==='create'){p.heading('ENCOMENDAR UMA OBRA');p.note('O caixa do prédio patrocina a obra. Escolha fachada, cômodo, cobertura ou passarela conectada; o artista percorre o acesso físico, compra o material escolhido e recebe pelo trabalho concluído. Estátuas podem retratar uma pessoa ou uma versão fiel, distorcida ou inventada de um acontecimento.');
    const artSites=city.buildings.filter(b=>!b.entity.destroyed&&b.constructionKind!=='open-air'&&(b.active||b.units?.length)&&city.accounts.has(b.municipal?'treasury':b.accountId)).slice().sort((a,b)=>String(a.entity.properties.name).localeCompare(String(b.entity.properties.name)));
    const siteOptions=artSites.map(b=>[String(b.id),`${b.entity.properties.name} · ${money(city.accounts.get(b.municipal?'treasury':b.accountId)?.balance||0)}`]);
    const chosenSite=artSites.find(b=>b.id===Number(this.artworkBuildingInput.value))||artSites[0];
    if(siteOptions.length){this.nativeSelect(this.artworkBuildingInput,p,siteOptions,String(chosenSite.id),p.x,p.y,p.w);p.space(24);}
    const roofUnits=chosenSite?buildingLeisureSpaces(chosenSite).filter(space=>space.kind==='roof_terrace').map(space=>[`roof:${space.unitId}`,'Cobertura · terraço acessível']):[],bridgeOptions=chosenSite?(city.skybridgeLinksForRevision?.()||[]).filter(link=>link.aId===chosenSite.id||link.bId===chosenSite.id).map(link=>{const other=city.building(link.aId===chosenSite.id?link.bId:link.aId);return [`bridge:${link.id}`,`Passarela elevada · ${other?.entity.properties.name||'prédio conectado'}`];}):[],placements=chosenSite?[['outdoor','Fachada / área externa'],...(chosenSite.units||[]).flatMap(u=>[[`unit:${u.id}`,`Interior · andar ${u.z+1} · ${u.roomType}`],[`window:${u.id}`,`Janela · andar ${u.z+1}`]]),...roofUnits,...bridgeOptions]:[['outdoor','Fachada / área externa']],placementDefault=placements.some(([id])=>id===this.artworkPlacementInput.value)?this.artworkPlacementInput.value:'outdoor';this.nativeSelect(this.artworkPlacementInput,p,placements,placementDefault,p.x,p.y,p.w);p.space(24);
    this.nativeSelect(this.artworkKindInput,p,[['banner','Banner'],['painting','Pintura · direto na parede na área externa'],['graffiti','Pichação autorizada'],['statue','Estátua'],['monument','Monumento'],['vase','Vaso artístico']],this.artworkKindInput.value||'banner',p.x,p.y,p.w);p.space(24);
    const statueSelected=['statue','monument'].includes(this.artworkKindInput.value),materialOptions=statueSelected?[['pedra','Pedra'],['argila','Argila'],['ferro','Ferro'],['aco','Aço'],['ceramica','Cerâmica'],['fezes','Fezes · protesto negativo']]:[['tinta','Tinta'],['fezes','Fezes · protesto negativo']];this.nativeSelect(this.artworkMaterialInput,p,materialOptions,materialOptions.some(([id])=>id===this.artworkMaterialInput.value)?this.artworkMaterialInput.value:statueSelected?'pedra':'tinta',p.x,p.y,p.w);p.space(24);
    this.nativeSelect(this.artworkSubjectInput,p,[['','Sem pessoa retratada'],...city.citizens.filter(c=>!c.entity.destroyed).map(c=>[String(c.id),c.entity.properties.name])],this.artworkSubjectInput.value||'',p.x,p.y,p.w);p.space(24);
    this.nativeSelect(this.artworkPartyInput,p,[['','Sem partido associado'],...city.politics.parties.filter(party=>party.active).map(party=>[String(party.id),party.name])],this.artworkPartyInput.value||'',p.x,p.y,p.w);p.space(24);
    this.nativeSelect(this.artworkTruthInput,p,[['true','Mensagem apresentada como verdadeira'],['false','Mensagem apresentada como falsa'],['opinion','Opinião / propaganda']],this.artworkTruthInput.value||'true',p.x,p.y,p.w);p.space(24);
    this.nativeSelect(this.artworkPurposeInput,p,[['expression','Expressão / propaganda'],['defamation','Acusação difamatória']],this.artworkPurposeInput.value||'expression',p.x,p.y,p.w);p.space(24);
    if(this.artworkPurposeInput.value==='defamation')p.note('A acusação precisa apontar uma pessoa e ser apresentada como falsa ou como versão inventada/distorcida. O dono do imóvel patrocinador (ou o prefeito em obra municipal) fica registrado como responsável pela encomenda. A pessoa retratada deve ver a obra e registrar o BO; a acusação sozinha não comprova que a alegação seja falsa.');
    p.note('Acontecimento retratado');this.nativeSelect(this.artworkNarrativeInput,p,[['none','Sem acontecimento específico'],['faithful','Retratar um acontecimento real'],['distorted','Distorcer um acontecimento real'],['invented','Inventar um acontecimento']],this.artworkNarrativeInput.value||'none',p.x,p.y,p.w);p.space(24);
    const narrativeMode=this.artworkNarrativeInput.value||'none',events=(city.events||[]).slice(-80).reverse(),sourceEvent=['faithful','distorted'].includes(narrativeMode)?city.history?.get(Number(this.artworkEventInput.value)):null,subjectId=this.artworkSubjectInput.value?Number(this.artworkSubjectInput.value):null,storyParticipants=artworkParticipants(sourceEvent,subjectId);
    if(['faithful','distorted'].includes(narrativeMode)){this.nativeSelect(this.artworkEventInput,p,[['','Escolha um acontecimento'],...events.map(event=>[String(event.id),`Dia ${Math.floor(event.minute/1440)+1}: ${event.message.slice(0,100)}`])],this.artworkEventInput.value||'',p.x,p.y,p.w);p.space(24);}
    if(narrativeMode!=='none'){
      p.note('Local alegado');const placeY=p.y;p.space(24);this.paneInput(p,this.artworkClaimedPlaceInput,p.x,placeY,p.w);
      p.note('Data ou período alegado');const dateY=p.y;p.space(24);this.paneInput(p,this.artworkClaimedDateInput,p.x,dateY,p.w);
      p.note('Fonte alegada');const sourceY=p.y;p.space(24);this.paneInput(p,this.artworkSourceClaimInput,p.x,sourceY,p.w);
      p.note('Papel atribuído a cada figura');const roleOptions=[['','Sem papel especificado'],...storyParticipants.flatMap(id=>{const name=city.society.citizen(id)?.entity.properties.name||`Pessoa #${id}`;return [['protagonist','Protagonista'],['antagonist','Antagonista'],['victim','Vítima'],['witness','Testemunha'],['leader','Líder'],['rescuer','Socorrista'],['participant','Participante']].map(([role,label])=>[`${id}:${role}`,`${name} · ${label}`]);})];
      this.artworkRoleInputs.forEach((input,index)=>{p.note(`Figura ${index+1}`);const y=p.y;this.nativeSelect(input,p,roleOptions,input.value||'',p.x,y,p.w);p.space(24);});
      p.note('A obra guarda sua versão e os papéis que atribui. Eles orientam a cena visual e não alteram o histórico real nem provam a narrativa.');
    }
    p.note('Nome ou inscrição da obra');p.button('GERAR NOME DE OBRA',()=>{this.artworkDraft.value=gerarTituloTematico('arte');});if(this.artworkMaterialInput.value==='fezes')p.note('Obras com fezes recebem sentido de protesto negativo e o prefixo “PROTESTO”.');const artDraftY=p.y;p.space(24);this.paneInput(p,this.artworkDraft,p.x,artDraftY,p.w);
    const selectedMaterial=this.artworkMaterialInput.value==='tinta'?null:this.artworkMaterialInput.value;
    if(artSites.length)p.button('ENCOMENDAR · '+money(city.gigs.artworkQuote(chosenSite.id,this.artworkKindInput.value||'banner',chosenSite.municipal?'treasury':chosenSite.accountId,selectedMaterial)),()=>{
      const building=city.building(Number(this.artworkBuildingInput.value)||chosenSite.id),payer=building?.municipal?'treasury':building?.accountId,truth=this.artworkTruthInput.value==='opinion'?null:this.artworkTruthInput.value==='false'?false:true,purpose=this.artworkPurposeInput.value||'expression',partyId=this.artworkPartyInput.value?Number(this.artworkPartyInput.value):null,subjectId=this.artworkSubjectInput.value?Number(this.artworkSubjectInput.value):null,commercial=city.economy.businesses.some(company=>company.id===building?.id),placement=this.artworkPlacementInput.value||'outdoor',isRoof=placement.startsWith('roof:'),isBridge=placement.startsWith('bridge:'),isWindow=placement.startsWith('window:'),supportUnitId=placement.startsWith('unit:')||isRoof||isWindow?placement.slice(placement.indexOf(':')+1):null,supportLinkId=isBridge?placement.slice(placement.indexOf(':')+1):null,participants=artworkParticipants(city.history?.get(Number(this.artworkEventInput.value)),subjectId),participantRoles=this.artworkRoleInputs.map(input=>{const [id,role]=String(input.value||'').split(':');return {citizenId:Number(id),role};}).filter(row=>Number.isInteger(row.citizenId)&&row.role),narrative=narrativeMode!=='none'?{mode:narrativeMode,sourceEventId:Number(this.artworkEventInput.value)||null,title:this.artworkDraft.value,description:this.artworkDraft.value,claimedPlace:this.artworkClaimedPlaceInput.value,claimedDate:this.artworkClaimedDateInput.value,sourceClaim:this.artworkSourceClaimInput.value,participantIds:participants,participantRoles}:null;
      const job=building&&city.gigs.createArtworkOrder(payer,building.id,{kind:this.artworkKindInput.value||'banner',message:this.artworkDraft.value,subjectId,truth,purpose,commercial,partyId,materialUsed:selectedMaterial,supportUnitId,supportKind:isRoof?'roof-terrace':isBridge?'skybridge':isWindow?'window':'interior-wall',supportLinkId,narrative});
      this.notice=job?`Encomenda artística #${job.id} anunciada para ${isRoof?'a cobertura':isBridge?'a passarela':isWindow?'a janela':supportUnitId?'o interior':'a fachada'}; o pagamento ficará reservado até a conclusão.`:'Não foi possível encomendar: confira o texto, o saldo, o local e a disponibilidade de artista ou material.';
    });
    return;}
    p.note('Pessoa para comprar ou reproduzir uma obra');const buyerOptions=[['','Escolha uma pessoa'],...city.citizens.filter(c=>!c.entity.destroyed&&!c.dead).map(c=>[String(c.id),c.entity.properties.name])];this.nativeSelect(this.artworkBuyerInput,p,buyerOptions,this.artworkBuyerInput.value||'',p.x,p.y,p.w);p.space(24);
    const locateArtwork=(piece,job=null)=>{const support=piece?.support||job?.artworkSupport||job?.artworkFacadeSupport;if(support?.kind==='interior-wall'){const building=city.building(support.buildingId),unit=city.units.get(support.unitId);if(building&&unit){this.camera(building.entity.x+unit.x+.5,building.entity.y+unit.y+.5);}}else if(piece){const facade=piece.kind==='banner'&&piece.buildingId!=null?support?.position||buildingFacadeBannerSupport(city.building(piece.buildingId))?.position:null;this.camera(facade?.x??piece.entity.x,facade?.y??piece.entity.y);}else if(job){const facade=job.artworkFacadeSupport?.position;this.camera(facade?.x??job.point.x,facade?.y??job.point.y);}};
    const inspectArtwork=piece=>{this.selectedArtworkId=piece.id;this.select?.(piece.entity);};
    const artJobs=city.gigs.jobs.filter(j=>j.kind==='art-installation'&&['open','working'].includes(j.status));if(artJobs.length){p.heading('ENCOMENDAS EM ANDAMENTO');for(const job of artJobs.slice(-10).reverse()){const site=city.building(job.buildingId),support=job.artworkSupport,place=support?.kind==='skybridge'?'passarela elevada':support?.kind==='roof-terrace'?'cobertura':support?`interior · andar ${support.floor+1}`:'fachada';p.record(`#${job.id} · ${justice.labelArt(job.artwork.kind)} · ${job.artwork.message}`,`${place} · ${job.status==='working'?`${Math.floor(job.progress)}/${job.required} · ${city.society.citizen(job.workerId)?.entity.properties.name||'artista'}`:'Aguardando artista'}${job.waitingReason?` · ${job.waitingReason}`:''} · ${money(job.fee)}`,()=>site&&locateArtwork(null,job));}}
    const authorName=id=>justice.artistName?.(id)??(city.society.citizen(id)?.entity.properties.name||(Number.isInteger(id)?`Artista #${id}`:'Desconhecido'));
    const artSponsor=a=>a.sponsorId!=null?authorName(a.sponsorId):a.sponsorAccountId==='treasury'?'Tesouro municipal':city.accountName(a.sponsorAccountId)||'não identificado';
    const artistIds=[...new Set(justice.art.filter(a=>justice.isAuthoredArtwork?justice.isAuthoredArtwork(a):!a.commercial&&!a.campaignDecorationId&&a.copyOfArtId==null).map(a=>a.creatorId).filter(Number.isInteger))];
    const artistRows=artistIds.map(id=>justice.artistProfile(id)).sort((a,b)=>b.score-a.score||b.views-a.views||a.citizenId-b.citizenId),materialLabel={pedra:'pedra',argila:'argila',ferro:'ferro',aco:'aço',ceramica:'cerâmica',fezes:'fezes'};
    p.heading('RENOME E LEGADO');p.table([{label:'Artista',weight:2},{label:'Forma'},{label:'Renome / Legado'},{label:'Popularidade'},{label:'Obras'}],artistRows.slice(0,12).map(profile=>({cells:[authorName(profile.citizenId),profile.stageLabel,profile.score,`${profile.popularity}% · ${profile.views} vistas`,profile.works.length],click:()=>{this.selectedArtistId=profile.citizenId;},color:profile.deceased||profile.score>30?C.gold:C.cyan})),{empty:'O primeiro reconhecimento artístico ainda está por vir.'});
    p.heading('ARTISTAS MAIS POPULARES');p.table([{label:'Artista',weight:2},{label:'Aprovação'},{label:'Pessoas alcançadas'},{label:'Procura'}],artistRows.slice().sort((a,b)=>b.popularity-a.popularity||b.views-a.views).slice(0,10).map(profile=>({cells:[authorName(profile.citizenId),`${profile.popularity}%`,profile.views,profile.demand],click:()=>{this.selectedArtistId=profile.citizenId;},color:profile.popularity>=60?C.green:C.cyan})),{empty:'Ainda não há avaliações populares.'});
    const selectedArtist=artistRows.find(profile=>profile.citizenId===this.selectedArtistId);if(selectedArtist){p.heading(`OBRAS DE ${authorName(selectedArtist.citizenId)}`);p.kv(`${selectedArtist.stageLabel} / aprovação`,`${selectedArtist.score}${selectedArtist.deceased?' (em memória)':''} / ${selectedArtist.popularity}%`);p.table([{label:'Obra',weight:3},{label:'Proprietário atual',weight:2},{label:'Valor'},{label:'Pessoas interessadas'}],selectedArtist.works.map(piece=>({cells:[`#${piece.id} · ${piece.message}${piece.entity.destroyed?' (destruída)':''}`,city.accountName(piece.ownerAccountId)||'Sem proprietário registrado',money(justice.artworkValue(piece)),piece.demand||0],click:()=>{if(!piece.entity.destroyed)inspectArtwork(piece);}})),{empty:'Este artista ainda não criou obras.'});for(const piece of selectedArtist.works){p.note(`Obra #${piece.id} · histórico: ${(piece.ownershipHistory||[]).map(owner=>`${city.accountName(owner.accountId)||'sem dono'} (${owner.reason}${owner.price?`, ${money(owner.price)}`:''})`).join(' → ')||'sem transferências registradas'}`);}}
    p.table([{label:'Obra / mensagem',weight:3},{label:'Autor',weight:1.5},{label:'Patrocinador / alvo',weight:1.5},{label:'Popularidade'},{label:'Valor'},{label:'Material'},{label:'Data',weight:1.3}],art.filter(a=>this.matches(`${a.kind} ${a.message} ${materialLabel[a.materialUsed]||'tinta'} ${authorName(a.creatorId)} ${artSponsor(a)}`)).slice(-100).reverse().map(a=>({cells:[`${justice.labelArt(a.kind)} · ${a.layers.at(-1)?.message||a.message}`,authorName(a.creatorId),a.subjectId!=null?authorName(a.subjectId):artSponsor(a),`${a.positiveOpinions||0}/${a.viewCount||0} · procura ${a.demand||0}`,money(justice.artworkValue(a)),materialLabel[a.materialUsed]||'tinta',stamp(a.createdAt)],click:()=>inspectArtwork(a),color:a.materialUsed==='fezes'?C.red:a.layers.length?C.gold:C.cyan})),{empty:'Ainda não há instalações de arte urbana.'});
    const selectedArtwork=art.find(a=>a.id===this.selectedArtworkId);if(selectedArtwork){const artist=justice.artistProfile(selectedArtwork.creatorId);p.heading(`OBRA #${selectedArtwork.id} · ${justice.labelArt(selectedArtwork.kind).toUpperCase()}`);p.kv('Mensagem / autoria',`“${selectedArtwork.layers.at(-1)?.message||selectedArtwork.message}” · ${authorName(selectedArtwork.creatorId)}`);p.kv('Opiniões / interesse',`${selectedArtwork.viewCount||0} pessoas viram · ${selectedArtwork.positiveOpinions||0} aprovaram · ${selectedArtwork.demand||0} demonstraram interesse`);p.kv(`Valor atual / ${artist.stageLabel.toLowerCase()}`,`${money(justice.artworkValue(selectedArtwork))} · ${artist.score}${artist.deceased?' (em memória)':''}`);p.heading('HISTÓRICO DE PROPRIEDADE');for(const owner of selectedArtwork.ownershipHistory||[])p.record(city.accountName(owner.accountId)||'Proprietário anterior',`${owner.reason}${owner.price?` · ${money(owner.price)}`:''} · dia ${Math.floor(owner.minute/1440)+1}`);const buyerId=Number(this.artworkBuyerInput.value);p.button(`COMPRAR OBRA · ${money(justice.artworkValue(selectedArtwork))}`,()=>{this.notice=justice.transferArtworkOwnership(selectedArtwork.id,buyerId)?'Obra comprada; ela permanece exposta e o histórico de propriedade foi atualizado.':'Compra não concluída: escolha uma pessoa com saldo suficiente.';});p.button(`LICENCIAR ESTAMPA EM CAMISA · ${money(Math.max(1,Math.round(justice.artworkValue(selectedArtwork)*.35)))}`,()=>{const shirt=justice.printArtworkOnShirt(selectedArtwork.id,buyerId);this.notice=shirt?`A pessoa recebeu e vestiu uma camisa com a imagem licenciada da obra #${selectedArtwork.id}.`:'Não foi possível licenciar a estampa: escolha uma pessoa com saldo suficiente.';});p.button('PIRATEAR CÓPIA',()=>{const copy=justice.copyArtwork(selectedArtwork.id,buyerId);this.notice=copy?`Cópia pirata #${copy.id} criada e registrada como ocorrência penal.`:'Não foi possível reproduzir a obra.';});p.button('FALSIFICAR COMO ORIGINAL',()=>{const copy=justice.copyArtwork(selectedArtwork.id,buyerId,{forgery:true});this.notice=copy?`Falsificação #${copy.id} criada e registrada como ocorrência penal.`:'Não foi possível falsificar a obra.';});}
    const destroyed=justice.art.filter(a=>a.entity.destroyed&&a.destroyedAt!=null).slice(-20).reverse();
    if(destroyed.length){p.heading('OBRAS DESTRUÍDAS');for(const piece of destroyed)p.record(`${justice.labelArt(piece.kind)} · ${piece.message}`,`${stamp(piece.destroyedAt)} · ${piece.damageHistory?.length||0} intervenções registradas`,()=>this.camera(piece.entity.x,piece.entity.y));}
    for(const piece of art.filter(a=>a.layers.length).slice(-12).reverse()){
      const cleaning=city.gigs.jobs.find(j=>j.artId===piece.id&&['open','working'].includes(j.status));
      if(cleaning)p.note(`Limpeza da obra #${piece.id}: ${cleaning.status==='working'?'em execução':'aguardando trabalhador'} · custo ${money(cleaning.fee)}.`);
      else p.button(`LIMPAR ÚLTIMA PICHAÇÃO · OBRA #${piece.id} · ${money(city.currency.price(500))}`,()=>{const job=justice.requestArtworkCleaning(piece.id);this.notice=job?'Limpeza contratada com pagamento reservado pelo proprietário.':'Não foi possível contratar: confira saldo, proprietário e acesso à obra.';});
    }
  }
  monetaryPolicy(p) {
    const currency=this.city.currency,mint=this.city.buildings.find(b=>b.type==='mint'&&!b.entity.destroyed);
    const bank=this.city.bank,welfare=this.city.welfare;
    p.metrics([['TESOURO',money(this.city.treasury),C.gold],['INFLAÇÃO DIÁRIA',`${(currency.dailyInflation*100).toFixed(2)}%`,currency.dailyInflation>.001?C.red:C.green],['POUPANÇA',money([...bank.deposits.values()].reduce((n,d)=>n+d.balance,0)),C.cyan],['BENEFÍCIOS HOJE',money(welfare.spentToday),C.blue]]);
    p.note('Inflação diária indica quanto os preços sobem por dia; poupança é o total guardado pelos moradores no banco; benefícios hoje mostra o valor já pago em assistência social.');
    this.section(p,'financeCurrency','Moeda e inflação',()=>{
    p.heading('INDICADORES MONETÁRIOS');
    p.kv('Dinheiro emitido',money(currency.issued));p.kv('Emitido hoje',money(currency.issuedToday));
    p.kv('Inflação diária',`${(currency.dailyInflation*100).toFixed(2)}%`);p.kv('Inflação acumulada',`${((currency.priceIndex-1)*100).toFixed(2)}%`);
    p.kv('Emissão líquida',money(currency.netIssued()));p.kv('Moeda retirada',money(currency.burned));
    p.kv('Regime de emissão',currency.policy.mode==='paused'?'Pausado':'Cota diária fixa');
    p.buttons([['capped','MANTER COTA FIXA'],['paused','PAUSAR EMISSÃO']].map(([mode,label])=>({label,selected:currency.policy.mode===mode,click:()=>this.policyAction(`Política monetária: ${label}.`,()=>{currency.policy.mode=mode;})})));
    p.kv('Cota de emissão/dia',money(currency.policy.dailyLimit));
    p.buttons([{label:'REDUZIR COTA',click:()=>this.policyAction('Cota de emissão reduzida.',()=>{currency.policy.dailyLimit=Math.max(0,currency.policy.dailyLimit-10000);})},{label:'AUMENTAR COTA',click:()=>this.policyAction('Cota de emissão aumentada.',()=>{currency.policy.dailyLimit=Math.min(500000,currency.policy.dailyLimit+10000);})},{label:'RETIRAR R$ 1.000',click:()=>{if(!currency.retire(100000))this.notice='É preciso preservar a reserva do tesouro e a base monetária mínima.';}}]);
    p.note('A cota é emitida diariamente sem depender de funcionário na casa da moeda. A Câmara pode alterar o valor por projeto; o prefeito não muda a emissão automaticamente ao assumir.');
    },true);
    this.section(p,'financeBank','Crédito e poupança',()=>{
    p.kv('Poupança protegida',money([...bank.deposits.values()].reduce((n,d)=>n+d.balance,0)));p.kv('Juros de novos empréstimos/dia',`${(bank.policy.loanRate*100).toFixed(2)}%`);p.kv('Rendimento da poupança/dia',`${(bank.policy.savingsRate*100).toFixed(2)}%`);
    p.buttons([{label:bank.policy.creditEnabled?'SUSPENDER NOVO CRÉDITO':'LIBERAR CRÉDITO',click:()=>this.policyAction('Política de crédito alterada.',()=>{bank.policy.creditEnabled=!bank.policy.creditEnabled;})},{label:'JUROS +0,05%',click:()=>this.policyAction('Juros de novos empréstimos elevados.',()=>{bank.policy.loanRate=Math.min(.01,bank.policy.loanRate+.0005);})},{label:'JUROS -0,05%',click:()=>this.policyAction('Juros de novos empréstimos reduzidos.',()=>{bank.policy.loanRate=Math.max(0,bank.policy.loanRate-.0005);})}]);
    p.buttons([{label:'POUPANÇA +0,01%',click:()=>this.policyAction('Rendimento da poupança elevado.',()=>{bank.policy.savingsRate=Math.min(.005,bank.policy.savingsRate+.0001);})},{label:'POUPANÇA -0,01%',click:()=>this.policyAction('Rendimento da poupança reduzido.',()=>{bank.policy.savingsRate=Math.max(0,bank.policy.savingsRate-.0001);})}]);
    },false);
    this.section(p,'financeTax','Impostos e subsídios salariais',()=>{
    p.kv(this.city.taxRate<0?'Subsídio sobre salários':'Imposto sobre salários',`${Math.round(this.city.taxRate*100)}%`);p.note('Alíquota de -50% a +50%. Negativa: a empresa paga o salário bruto e a prefeitura acrescenta o percentual ao trabalhador.');p.kv('Subsídios salariais pagos hoje',money(this.city.wageSubsidies.paidToday));p.kv('Total de subsídios salariais',money(this.city.wageSubsidies.totalPaid));if(this.city.wageSubsidies.unpaidToday)p.kv('Não pago hoje por falta de caixa',money(this.city.wageSubsidies.unpaidToday));
    p.buttons([{label:'IMPOSTO +1%',click:()=>this.policyAction('Imposto salarial aumentado.',()=>{this.city.taxRate=Math.min(.5,Math.round((this.city.taxRate+.01)*100)/100);})},{label:'IMPOSTO -1%',click:()=>this.policyAction('Imposto salarial reduzido.',()=>{this.city.taxRate=Math.max(-.5,Math.round((this.city.taxRate-.01)*100)/100);})}]);
    },false);
    this.section(p,'financeBenefits','Benefícios municipais',()=>{
    p.kv('Orçamento diário',money(welfare.policy.dailyBudget));p.kv('Pago hoje',money(welfare.spentToday));p.kv('Pago desde a fundação',money(welfare.totalPaid));p.kv('Cestas básicas retiradas',this.city.supplies?.basketsDistributed||0);p.kv('Refeições distribuídas para levar',this.city.supplies?.mealsDistributed||0);p.kv('Piso por adulto',money(welfare.policy.householdFloor));
    p.buttons([{label:welfare.policy.enabled?'PAUSAR BENEFÍCIOS':'ATIVAR BENEFÍCIOS',click:()=>this.policyAction('Programa de benefícios alterado.',()=>{welfare.policy.enabled=!welfare.policy.enabled;})},{label:'ORÇAMENTO +R$ 100',click:()=>this.policyAction('Orçamento de benefícios ampliado.',()=>{welfare.policy.dailyBudget+=10000;})},{label:'ORÇAMENTO -R$ 100',click:()=>this.policyAction('Orçamento de benefícios reduzido.',()=>{welfare.policy.dailyBudget=Math.max(0,welfare.policy.dailyBudget-10000);})}]);
    p.note('Benefícios consideram saldo, poupança e dependentes; têm teto diário e preservam a reserva do tesouro. Cidadãos com renda podem buscar crédito antes de recorrer ao benefício.');
    p.note('A casa da moeda deposita a emissão no tesouro. A expansão monetária eleva gradualmente os preços. Dinheiro guardado e contratos já reservados mantêm seu valor nominal.');
    },false);
    this.section(p,'financeHistory','Histórico monetário',()=>{p.table([{label:'Dia'},{label:'Inflação'},{label:'Poupança'},{label:'Crédito'}],currency.history.slice(-10).reverse().map(h=>({cells:[h.day,`${(h.inflation*100).toFixed(2)}%`,money(h.savings||0),money(h.credit||0)]})));},false);
    if(mint)p.button('ABRIR CASA DA MOEDA',()=>this.openBuilding(mint.id));
  }
  government(p) {
    const city=this.city,view=this.view(),mayor=city.economy.citizen(city.economy.mayorId),hall=city.buildings.find(b=>b.type==='townhall');
    if(view==='elections'){this.electionsPanel(p);return;}
    if(view==='identity'){renderMunicipalIdentity(this,p);return;}
    if(view==='overview'||view==='identity'){
      renderGovernmentDashboard(this,p);

      if(!this.host)for(const [title,items] of [['GESTÃO',[['Avaliação do governo','approval'],['Promessa e plano de governo','promises'],['Governo e regras','overview']]],['INSTITUIÇÕES',[['Partidos','parties'],['Câmara e projetos','council'],['Institutos de pesquisa','institutes']]],['REGULAÇÃO',[['Substâncias e licenças','substances']]],['ELEIÇÕES',[['Campanha','campaign'],['Pesquisas eleitorais','polls'],['Resultados','results']]],['FISCALIZAÇÃO',[['Escândalos e investigações','scandals']]]]){p.heading(title);p.links(items.map(([label,politicsTab])=>({label,click:()=>this.openPanel({views:{government:'elections'},politicsTab})})));}
      if(!this.host){p.heading('ADMINISTRAÇÃO');p.links([['Contratos','contracts'],['Tesouro e política monetária','finance']].map(([label,view])=>({label,click:()=>this.showView(view)})));}
      if(hall)p.button('DOSSIÊ DA PREFEITURA',()=>this.openBuilding(hall.id));
    } else if(view==='contracts'){p.heading('CONTRATOS MUNICIPAIS');this.contracts(p,this.cachedList(`municipal-contracts:${this.contractPlotId||'all'}`,()=>city.development.projects.filter(o=>this.contractPlotId?o.plotId===this.contractPlotId:o.accountId==='treasury').slice().sort((a,b)=>Number(a.cancelled||a.status==='completed')-Number(b.cancelled||b.status==='completed')||Number(b.status==='blocked')-Number(a.status==='blocked')||b.startedAt-a.startedAt)));}
    else if(view==='finance'){renderFiscalReport(this,p);this.monetaryPolicy(p);p.heading('MOVIMENTAÇÕES DO TESOURO');const reserve=city.fiscal?.reserve?.()||0,free=city.treasury-reserve;p.metrics([['CAIXA TOTAL',money(city.treasury),C.gold],['RESERVA PROTEGIDA',money(reserve),C.cyan],['FOLGA LIVRE',free>=0?money(free):`-${money(-free)}`,free>=0?C.green:C.red]]);const grouped=this.cachedList('treasury-reason-summary',()=>{const map=new Map();for(const l of city.ledger||[]){if(l.from!=='treasury'&&l.to!=='treasury')continue;const key=l.reason||'Outras movimentações',row=map.get(key)||{reason:key,count:0,inflow:0,outflow:0};row.count++;if(l.to==='treasury')row.inflow+=l.amount||0;else row.outflow+=l.amount||0;map.set(key,row);}return [...map.values()].sort((a,b)=>(b.inflow+b.outflow)-(a.inflow+a.outflow)).slice(0,15);});p.note('Resumo agrupado dos lançamentos recentes por motivo, para visualizar de onde veio e para onde foi o dinheiro sem precisar ler registro por registro.');p.table([{label:'Motivo da movimentação',weight:3},{label:'Qtd.',weight:.6},{label:'Entrou'},{label:'Saiu'}],grouped.map(r=>({cells:[r.reason,String(r.count),money(r.inflow),money(r.outflow)]})),{empty:'Nenhuma movimentação recente registrada.'});this.section(p,'treasuryJournal','Histórico detalhado (log por log)',()=>this.journal(p,'treasury'),false);}
    else {
      renderGovernmentDashboard(this,p);
    }
  }
  worldGeneration(p) {
    const city=this.city;
    p.heading('GERAÇÃO DE TERRENO');p.note(`Mapa atual: ${WORLD_PRESETS[city.world.preset]?.label||'Arquipélago'}`);p.kv('Semente atual',city.world.seed??city.initialSeed);
    p.heading('PRÓXIMA CIDADE');p.note('Semente do próximo mapa');let iy=p.y;p.space(24);this.paneInput(p,this.seed,p.x,iy,p.w);
    p.note('Cidadãos iniciais (1 a 2.000)');iy=p.y;p.space(24);this.paneInput(p,this.populationInput,p.x,iy,p.w);
    p.note('Tamanho do mapa (128 a 1024 células por lado)');iy=p.y;p.space(24);this.paneInput(p,this.mapSizeInput,p.x,iy,p.w);
    p.button(`PAISAGEM: ${(WORLD_PRESETS[this.terrain]?.label||'Arquipélago').toUpperCase()} ▸`,()=>{const keys=Object.keys(WORLD_PRESETS);this.terrain=keys[(keys.indexOf(this.terrain)+1)%keys.length];});
    p.button(`CIDADE INICIAL: ${(SETTLEMENT_PRESETS[this.settlementPreset]?.label||SETTLEMENT_PRESETS[DEFAULT_SETTLEMENT_PRESET].label).toUpperCase()} ▸`,()=>{const keys=Object.keys(SETTLEMENT_PRESETS);this.settlementPreset=keys[(keys.indexOf(this.settlementPreset)+1)%keys.length];});
    p.button(`PROFILER NO PRÓXIMO MUNDO: ${this.profileNextWorld?'ATIVADO':'DESATIVADO'}`,()=>{this.profileNextWorld=!this.profileNextWorld;});
    p.note('Quando ativo, mostra métricas na tela e registra engasgos acima de 500 ms no console.');
    p.note('Gerar terreno reinicia a simulação e descarta a cidade atual.',C.red);
    p.button('GERAR COM ESTA SEMENTE',()=>{if(this.seed.reportValidity()&&this.populationInput.reportValidity()&&this.mapSizeInput.reportValidity())this.startWorld(Number(this.seed.value),this.terrain,Number(this.populationInput.value),Number(this.mapSizeInput.value),this.settlementPreset);});p.button('GERAR TERRENO ALEATÓRIO',()=>{if(this.populationInput.reportValidity()&&this.mapSizeInput.reportValidity()){this.terrain=randomWorldPreset();this.settlementPreset=randomSettlementPreset();this.startWorld(randomWorldSeed(),this.terrain,Number(this.populationInput.value),Number(this.mapSizeInput.value),this.settlementPreset);}});
  }
  production(p) {
    if(this.view()==='lighting'){
      const city=this.city,posts=[...city.lighting.sites.values()].filter(l=>l.status!=='cancelled');p.heading('ILUMINAÇÃO E ABASTECIMENTO');p.metrics([['CONSTRUÍDOS',posts.filter(l=>l.built).length],['ACESOS',posts.filter(l=>l.lit).length],['SEM ÓLEO',posts.filter(l=>l.built&&!l.fuel).length],['EM PLANEJAMENTO',posts.filter(l=>!l.built).length]]);
      const supply=city.economy.lightingSupplyReport;if(supply){p.kv('Óleo para a iluminação',`${supply.daily} unidades/dia · reserva atual ${supply.oilStock}`);p.kv('Girassol necessário / capacidade com equipe',`${Math.ceil(supply.sunflowerRequired)} / ${supply.farmDaily} por dia`);p.kv('Moagem com equipe / meta com reserva',`${supply.millDaily} / ${supply.oilRequired} por dia`);p.note(`Gargalo: ${supply.bottleneck}.`);}
      p.note('A prefeitura paga postes públicos; proprietários pagam os particulares. Pedras, construção, óleo e abastecimento têm trabalho e transporte reais.');
      p.table([{label:'Local'},{label:'Responsável',weight:1.4},{label:'Óleo (h)'},{label:'Situação',weight:2}],posts.filter(l=>this.matches(`${l.id} ${l.supplyStatus||''}`)).map(l=>({cells:[`${Math.floor(l.x)}, ${Math.floor(l.y)}`,l.public?'Prefeitura':city.accountName(l.payerId),l.fuel,l.built?l.supplyStatus||'Aguardando abastecimento':l.projectId?'Em construção':'Aguardando contratação'],click:()=>this.camera(l.x,l.y)})));return;
    }

    const city=this.city,view=this.view();
    if(view==='demand'){this.demands(p);return;}
    if(view==='stocks'){
      p.heading('ESTOQUES E CADEIAS PRODUTIVAS');
      const stocks=this.cachedList('stock-summary',()=>Object.entries(GOODS).map(([id,spec])=>({id,label:spec.label,stock:city.goodsStock(id),produced:city.economy.produced[id]||0,consumed:city.economy.consumed[id]||0,price:city.economy.goods[id]?.price??spec.price,initial:city.economy.initialStock[id]||0,freight:city.logistics.shipments.reduce((n,s)=>n+(s.inventory[id]||0),0),works:city.development.projects.reduce((n,s)=>n+(s.inventory[id]||0),0)})));
      p.metrics([['PRODUTOS',stocks.length],['SEM ESTOQUE',stocks.filter(g=>!g.stock).length,C.gold],['REFEIÇÕES SEM OFERTA',city.economy.failedMeals,C.red]]);
      const mode=this.stockView||'all';
      p.links([['all','TODOS'],['available','COM ESTOQUE'],['empty','SEM ESTOQUE']].map(([id,label])=>({label,selected:id===mode,click:()=>this.openPanel({stockView:id})})));
      const rows=stocks.filter(g=>this.matches(g.label)&&(mode==='all'||mode==='available'&&g.stock>0||mode==='empty'&&!g.stock));
      p.table([{label:'Produto',weight:2},{label:'Estoque'},{label:'Produzido'},{label:'Consumido'},{label:'Preço'}],rows.map(g=>({cells:[g.label,g.stock,g.produced,g.consumed,money(g.price)],color:g.stock?C.gray:C.red})));
      this.section(p,'stockOrigins','Origem, transporte e materiais nas obras',()=>{
        p.table([{label:'Produto',weight:2},{label:'Inicial'},{label:'Em frete'},{label:'Nas obras'}],rows.map(g=>({cells:[g.label,g.initial,g.freight,g.works]})));
        p.note('O estoque total inclui prédios, obras, cargas e resíduos. Mercadorias reservadas só ficam disponíveis no destino após a entrega.');
      });

    } else {
      p.heading('MOVIMENTAÇÕES DE MERCADORIAS');
      const kinds={dispatch:'Carga reservada',delivery:'Entrega',mining:'Extração',construction:'Construção',road:'Estrada',expansion:'Ampliação','workplace-meal':'Refeição da empresa',waste:'Lixo gerado','recycling-input':'Processamento','recycling-output':'Pedra reciclada',consumption:'Consumo',sowing:'Plantio',harvest:'Colheita','recipe-input':'Insumo',baking:'Panificação'};
      const rows=city.economy.goodsLedger.slice(-100).reverse().filter(l=>this.matches(`${GOODS[l.good]?.label} ${kinds[l.kind]||l.kind} ${name(city.building(l.from)?.entity)} ${name(city.building(l.to)?.entity)}`));
      p.metrics([['MOVIMENTAÇÕES',rows.length],['JANELA',`${Math.min(100,city.economy.goodsLedger.length)} mais recentes`]]);
      p.table([{label:'Quando'},{label:'Mercadoria',weight:1.6},{label:'Etapa',weight:1.3},{label:'Origem → destino',weight:2}],rows.map(l=>{const origin=city.building(l.from),target=city.building(l.to)||city.society.citizen(l.to);return{cells:[stamp(l.minute),`${GOODS[l.good]?.label||l.good} × ${l.quantity}`,kinds[l.kind]||l.kind,`${origin?name(origin.entity):'Produção'} → ${target?name(target.entity):'Consumo / transformação'}`],click:()=>{const building=city.building(l.to)||origin;if(building)this.openBuilding(building.id);}};}),{empty:'Nenhuma movimentação de mercadoria encontrada.'});
    }
  }
  land(p) {
    const city=this.city,dev=city.development,selected=dev.plots.find(l=>l.id===this.selectedPlotId);
    if(this.view()==='projects'){
      const active=dev.projects.filter(o=>o.status!=='completed'&&!o.cancelled),finished=dev.projects.filter(o=>o.status==='completed'||o.cancelled),mode=this.projectView||'active';
      p.metrics([['EM ANDAMENTO',active.length],['BLOQUEADAS',active.filter(o=>o.status==='blocked').length,C.red],['CONCLUÍDAS',finished.filter(o=>!o.cancelled).length,C.green]]);
      p.links([['active','EM ANDAMENTO'],['blocked','BLOQUEADAS'],['finished','ENCERRADAS']].map(([id,label])=>({label,selected:id===mode,click:()=>this.openPanel({projectView:id})})));
      this.contracts(p,mode==='finished'?finished.slice().reverse():mode==='blocked'?active.filter(o=>o.status==='blocked'):active);return;
    }
    p.note('Área mínima de terrenos e novas obras: 4 células no chão (2×2, 4×1 ou 1×4). Fachadas recebem orientações aleatórias com acesso por terra firme.');
    p.metrics([['TERRENOS',dev.plots.length,C.cyan],['À VENDA',dev.plots.filter(l=>l.forSale&&!l.buildingId).length,C.gold],['EM OBRAS',dev.projects.filter(o=>!o.cancelled&&o.status!=='completed').length,C.green]]);
    if(selected){
      const levelLabel=Number.isFinite(selected.level)?selected.level.toFixed(2):selected.level===null?'Relevo natural / nível variável':'Instalação inicial';
      p.heading(`TERRENO ${selected.id}`,C.cyan);p.columns(q=>{q.kv('Dimensões',`${selected.width}x${selected.depth}`);q.kv('Nível',levelLabel);q.kv('Proprietário',city.accountName(selected.ownerId));},q=>{q.kv('Venda',selected.forSale?money(selected.price):'Não anunciado');q.kv('Locação',selected.ownerId==='treasury'?'Prefeitura não aluga':selected.forRent?money(selected.rent)+'/dia':'Não anunciado');});
      p.buttons([{label:'LOCALIZAR',click:()=>{this.camera(selected.x+selected.width/2,selected.y+selected.depth/2);if(!this.host)this.visible=false;}},...(selected.buildingId?[{label:'ABRIR IMÓVEL',click:()=>this.openBuilding(selected.buildingId)}]:[]),{label:'CONTRATOS DO TERRENO',click:()=>this.openPanel({tab:'government',views:{government:'contracts'},contractPlotId:selected.id})}]);
    }
    if(this.recordWindow)return;
    this.filterButtons(p);const f=this.filter(),lots=dev.plots.filter(l=>this.matches(`${l.id} ${city.accountName(l.ownerId)} ${city.building(l.buildingId)?.entity.properties.name||''}`)).filter(l=>f==='all'||f==='sale'&&l.forSale&&!l.buildingId||f==='built'&&l.buildingId||f==='works'&&l.projectId);
    p.heading('CADASTRO DE TERRENOS');p.table([{label:'Terreno'},{label:'Proprietário',weight:2},{label:'Área'},{label:'Situação',weight:1.5}],lots.map(l=>({cells:[`Lote ${l.id}`,city.accountName(l.ownerId),`${l.width}x${l.depth}`,l.buildingId?'Edificado':l.projectId?'Em obras':l.forSale?money(l.price):'Disponível'],selected:l.id===this.selectedPlotId,click:()=>this.setPlotSelection(l.id)})));
  }
  contracts(p, projects) {
    p.table([{label:'Contrato',weight:2},{label:'Situação',weight:1.5},{label:'Valor'}],projects.filter(o=>this.matches(`${o.name} ${BUILDING_TYPES[o.type]?.label||o.type}`)).map(o=>({cells:[o.name,o.cancelled?'Cancelado':o.status==='completed'?'Concluído':o.status==='blocked'?'Bloqueado':o.status==='materials'?'Aguardando materiais':'Em andamento',money(o.fee)],color:o.status==='blocked'?C.red:C.gray,click:()=>this.openContract(o.id)})));
  }
  transport(p) {
    if(['vehicles','parking','rentals','models'].includes(this.view())){renderMobility(this,p);return;}
    const city=this.city,system=city.logistics,pending=system.shipments.filter(s=>!['delivered','cancelled'].includes(s.status));
    if(this.view()==='imports'){
      const depot=city.economy.importDepot||null,deliveries=pending.filter(s=>s.imported&&s.buyer?.id==='import-depot'),goods=Object.entries(GOODS).filter(([good])=>(depot?.inventory?.[good]||0)>0||(depot?.incoming?.[good]||0)>0||(depot?.claims&&Object.values(depot.claims).some(row=>(row[good]||0)>0)));
      p.heading('DEPÓSITO CENTRAL DE IMPORTAÇÃO');p.metrics([['NO DEPÓSITO',goods.reduce((n,[good])=>n+(depot?.inventory?.[good]||0),0)],['IMPORTAÇÕES A CAMINHO',deliveries.length,C.gold],['CAPACIDADE','ILIMITADA',C.cyan]]);p.note('Localizado junto à prefeitura. Só cargas de importação entram aqui; não há operação para guardar mercadorias manualmente. Cada carga fica reservada para o estabelecimento que a solicitou e depois segue por frete local.');const hall=city.buildings.find(b=>b.type==='townhall'&&!b.entity.destroyed);if(hall)p.button('LOCALIZAR DEPÓSITO · PREFEITURA',()=>this.camera(hall.entity.x,hall.entity.y));p.table([{label:'Mercadoria',weight:2},{label:'Estoque'},{label:'Reservado'},{label:'Em trânsito'}],goods.map(([good,spec])=>({cells:[spec.label,depot?.inventory?.[good]||0,Object.values(depot?.claims||{}).reduce((n,row)=>n+(row[good]||0),0),depot?.incoming?.[good]||0]})),{empty:'Nenhum produto importado armazenado ou a caminho.'});return;
    }
    if(this.view()==='informal'){
      const offers=pending.filter(s=>!s.carrierId&&s.fee>0&&!s.driverId).sort((a,b)=>a.createdAt-b.createdAt),active=pending.filter(s=>!s.carrierId&&s.fee>0&&s.driverId&&s.informalDriverId===s.driverId),recent=system.shipments.filter(s=>s.status==='delivered'&&!s.carrierId&&s.fee>0&&s.informalDriverId).slice(-30).reverse();
      p.metrics([['OFERTAS',offers.length,C.gold],['ACEITAS',active.length,C.cyan],['CONCLUÍDAS',recent.length,C.green]]);
      if(p.button)p.button('ABRIR PAINEL UNIFICADO DE BICOS',()=>openUnifiedGigs(this));
      p.heading('FRETES DISPONÍVEIS PARA AUTÔNOMOS');p.note('O pagador deposita o frete em garantia. Um adulto sem emprego ou negócio pode aceitar a carga; a remuneração é liberada quando a mercadoria chega.');
      p.table([{label:'Carga',weight:1.5},{label:'Origem / destino',weight:2},{label:'Pagamento'},{label:'Espera'}],offers.map(s=>({cells:[`${GOODS[s.good]?.label||s.good} × ${s.quantity}`,`${s.seller.entity?.properties.name||s.seller.name} → ${s.buyer.entity?.properties.name||s.buyer.name}`,money(s.fee),stamp(s.createdAt)],click:()=>this.openPanel({selectedShipmentId:s.id})})),{empty:'Nenhuma oferta informal aguardando transportador.'});
      p.heading('EM ENTREGA');for(const s of active){const c=city.society.citizen(s.driverId);p.record(`Frete #${s.id} · ${GOODS[s.good]?.label||s.good} × ${s.quantity}`,`${name(c?.entity)} · ${money(s.fee)} · ${c?.deliveryLeg==='delivery'?'a caminho do destino':'indo buscar a carga'}`,()=>this.openPanel({selectedShipmentId:s.id}));}
      p.heading('SERVIÇOS CONCLUÍDOS');for(const s of recent){const c=city.society.citizen(s.informalDriverId);p.record(`Frete #${s.id} · ${GOODS[s.good]?.label||s.good} × ${s.quantity}`,`${name(c?.entity)} · recebeu ${money(s.fee)} · ${stamp(s.completedAt)}`,()=>this.openPanel({selectedShipmentId:s.id}));}
      return;
    }
    p.metrics([['EM ANDAMENTO',pending.length,C.gold],['ENTREGUES',system.delivered,C.green],['ITENS EM FRETE',pending.reduce((n,s)=>n+s.quantity,0),C.cyan]]);
    this.section(p,'transportDemand','Demanda, capacidade e causas dos atrasos',()=>{
    const demand=system.demandMetrics();p.heading('DEMANDA POR TRANSPORTE');p.kv('Cargas aguardando / transporte próprio',`${demand.waiting} / ${demand.ownHauls}`);p.kv('Transportadores disponíveis',demand.drivers);p.kv('Cargas bloqueadas por armazém cheio',demand.waitingSpace);p.kv('Espera mais antiga',`${Math.round(demand.oldest)} min`);p.kv('Trabalho pendente / capacidade diária',`${demand.work} / ${demand.capacity} min`);p.kv('Lamparinas sem atendimento',demand.lampRequests);p.kv('Índice de demanda',Math.round(demand.score));
    });
    const states={waiting:'Aguardando coleta','in-transit':'Em trânsito','waiting-space':'Sem espaço',delivered:'Entregue',cancelled:'Cancelado'};
    const rows=(this.view()==='active'?pending:system.shipments.filter(s=>['delivered','cancelled'].includes(s.status)).slice(-40).reverse()).filter(s=>this.matches(`${s.id} ${GOODS[s.good].label} ${s.seller.entity?.properties.name} ${s.buyer.entity?.properties.name||s.buyer.name}`));
    p.heading(this.view()==='active'?'CARGAS EM ANDAMENTO':'ENTREGAS E CANCELAMENTOS');
    const selected=system.shipments.find(s=>s.id===this.selectedShipmentId);
    if(selected){
      p.button('VOLTAR À LISTA DE CARGAS',()=>this.openPanel({selectedShipmentId:null}));
      const s=selected;
      p.heading(`FRETE ${s.id} / ${GOODS[s.good].label} x${s.quantity}`,s.status==='delivered'?C.green:s.status==='cancelled'?C.red:C.gold);
      p.note(states[s.status],C.cyan);p.note(`${s.seller.entity?.properties.name||s.seller.name} > ${s.buyer.entity?.properties.name||s.buyer.name}`);
      if(s.imported){p.kv('Origem e marca',`Importação internacional · ${s.importBrand||s.seller.name}`);p.kv('Preço/unidade · importado / local',`${money(Math.ceil(s.cost/s.quantity))} / ${money(city.economy.goods[s.good].price)} · ágio de 125%`);}
      p.columns(q=>{q.kv('Mercadoria',money(s.cost));q.kv('Frete',money(s.fee));if(s.serviceFee)q.kv('Serviço de coleta',money(s.serviceFee));},q=>{q.kv('Operador',city.building(s.carrierId)?.entity.properties.name||(s.informalDriverId?`${name(city.society.citizen(s.informalDriverId)?.entity)} · autônomo`:'Transporte próprio'));q.kv('Trajeto',`${s.routeLength} tiles`);});
      const driver=city.society.citizen(s.driverId);p.buttons([...(city.building(s.seller.id)?[{label:'ORIGEM',click:()=>this.openBuilding(s.seller.id)}]:[]),...(s.buyer.importDepot?[{label:'VER DEPÓSITO DE IMPORTAÇÃO',click:()=>this.openPanel({tab:'transport',views:{transport:'imports'},selectedShipmentId:null})}]:[]),...(city.building(s.buyer.id)?[{label:'DESTINO',click:()=>this.openBuilding(s.buyer.id)}]:[]),...(driver?[{label:'TRANSPORTADOR',click:()=>this.openCitizen(driver.id)}]:[])]);
      p.note(`${stamp(s.createdAt)}${s.completedAt?' / conclusão '+stamp(s.completedAt):''}`,C.muted);
      return;
    }
    p.rows(rows,s=>p.record(`#${s.id} · ${GOODS[s.good].label} × ${s.quantity}`,`${s.seller.entity?.properties.name||s.seller.name} → ${s.buyer.entity?.properties.name||s.buyer.name}`,()=>this.openPanel({selectedShipmentId:s.id}),false,{value:states[s.status]||s.status,color:s.status==='waiting-space'?C.red:s.status==='delivered'?C.green:C.cyan}));
    if(!rows.length)p.note(this.view()==='active'?'Nenhuma carga em andamento.':'Ainda não há entregas ou cancelamentos.');
  }
  sanitation(p) {
    const city=this.city,system=city.sanitation,view=this.view(),facilities=[...system.facilities.values()],dirty=facilities.filter(f=>f.cleanliness<25),jobs=system.jobs.filter(j=>!['completed','cancelled'].includes(j.status));
    if(view==='gigs'){
      const gigs=city.gigs?.jobs||[],active=gigs.filter(j=>['open','working'].includes(j.status)),recent=gigs.filter(j=>['completed','cancelled'].includes(j.status)).slice(-50).reverse(),open=active.find(j=>j.status==='open'),available=open?.availableCandidates??0;
      p.metrics([['ABERTAS',active.filter(j=>j.status==='open').length,C.gold],['EM EXECUÇÃO',active.filter(j=>j.status==='working').length,C.cyan],['TRABALHADORES PRÓXIMOS',available,C.blue],['CONCLUÍDAS',city.gigs?.completed||0,C.green]]);
      if(p.button)p.button('ABRIR PAINEL UNIFICADO DE BICOS',()=>openUnifiedGigs(this));
      p.heading('QUADRO DE BICOS E SERVIÇOS AUTÔNOMOS');p.note('Construção, reparos, cuidados, aulas, colheitas e turnos temporários de produção atendem demandas da cidade. Entregas informais aparecem no transporte. O pagamento fica reservado até a conclusão.');
      for(const job of [...active,...recent]){const b=city.building(job.buildingId),worker=city.society.citizen(job.completedBy||job.workerId),payer=city.accountName(job.payerAccountId),state=job.status==='open'?'Aguardando trabalhador':job.status==='working'?'Em execução':job.status==='completed'?'Concluída':'Cancelada',service=city.gigs.serviceLabel?.(job)||(job.scope==='frontage'?'Faxina da frente':'Faxina interna'),detail=job.status==='cancelled'?` · ${job.cancelReason||'motivo não registrado'}`:job.status==='working'?` · ${job.progress}/${job.required}`:'';p.record(`#${job.id} · ${service} · ${b?name(b.entity):'Imóvel removido'}`,`${state} · ${money(job.fee)} · ${worker?name(worker.entity):payer}${detail}`,()=>b?this.openBuilding(b.id):{});}
      if(!gigs.length)p.note('Ainda não há bicos anunciados. Demandas de moradores, escolas e empresas geram serviços com pagamento reservado.');return;
    }
    if(view==='deaths'){
      const justice=city.justice,bodies=justice?.activeBodies()||[],bodyStage={waiting:'Aguardando coleta',transporting:'A caminho do IML',autopsy:'Em autópsia','cremation-wait':'Aguardando crematório','cremation-transporting':'A caminho do crematório',cremating:'Em cremação'};
      p.metrics([['MORTES',city.life.deathCount,C.red],['NASCIMENTOS',city.society.birthCount,C.green],['CORPOS PENDENTES',bodies.length,C.gold]]);p.heading('MORTES E SOBREVIVÊNCIA');
      p.table([{label:'Pessoa',weight:1.6},{label:'Causa / laudo',weight:1.8},{label:'Necessidades críticas',weight:2},{label:'Idade'},{label:'Momento',weight:1.5}],city.life.deaths.slice(-80).reverse().filter(d=>this.matches(`${d.name} ${d.cause} ${(d.lowNeedsAtDeath||[]).join(' ')}`)).map(d=>{const body=justice?.bodies.find(b=>b.citizenId===d.citizenId),labels={food:'comida',water:'água',energy:'energia',hygiene:'higiene'},critical=(d.lowNeedsAtDeath||[]).map(key=>labels[key]||key).join(', ')||'nenhuma registrada';return{cells:[d.name,body?.autopsy?.cause||d.cause||'Aguardando laudo',critical,`${d.age} anos`,stamp(d.minute)],color:C.red,click:()=>body&&this.camera(body.entity.x,body.entity.y)};}),{empty:'Nenhuma morte registrada.'});
      p.heading('IML E CREMATÓRIO');p.note('Os corpos permanecem no local da morte até uma equipe do IML recolhê-los. A autópsia registra a causa e o momento estimado do óbito; depois o corpo aguarda capacidade no crematório.');
      p.table([{label:'Pessoa',weight:2},{label:'Etapa',weight:1.5},{label:'Causa',weight:1.5},{label:'Deterioração'},{label:'Local atual',weight:2}],bodies.filter(b=>this.matches(`${b.name} ${b.cause} ${bodyStage[b.status]||b.status}`)).map(b=>({cells:[b.name,b.action||bodyStage[b.status]||b.status,b.autopsy?.cause||'Aguardando autópsia',`${Math.round(b.decomposition||0)}%`,`${Math.floor(b.entity.x)}, ${Math.floor(b.entity.y)}${b.currentInterior?` · ${b.currentInterior.floor+1}º andar`:''}`],click:()=>this.camera(b.entity.x,b.entity.y),color:b.status==='waiting'?C.red:C.gold})),{empty:'Não há corpos aguardando atendimento.'});
      const reports=justice?.bodies.filter(b=>b.autopsy).slice(-50).reverse()||[];
      if(reports.length){p.heading('LAUDOS DO IML');p.table([{label:'Pessoa',weight:1.5},{label:'Conclusão',weight:2},{label:'Óbito estimado',weight:2},{label:'Processo'}],reports.map(b=>({cells:[b.name,b.autopsy.cause,b.autopsy.deathWindow?`${stamp(b.autopsy.deathWindow.from)} a ${stamp(b.autopsy.deathWindow.to)}`:stamp(b.autopsy.estimatedDeathMinute),b.criminalCaseId?`Caso #${b.criminalCaseId}`:'Sem indício criminal'],color:b.autopsy.suspicious?C.red:C.gray,click:b.criminalCaseId?()=>this.openPanel({tab:'city',views:{city:'arts'},selected:null}):()=>{}})));}
      const deceasedIds=new Set(city.life.deaths.map(death=>death.citizenId)),deathCases=justice?.cases.filter(record=>deceasedIds.has(record.victimId)&&!['closed','dismissed','acquitted','decriminalized'].includes(record.status))||[];if(deathCases.length){p.heading('PROCESSOS RELACIONADOS ÀS MORTES');for(const record of deathCases)p.record(`#${record.id} · ${record.type}`,`${record.status} · severidade ${record.severity}`,()=>{});}
      return;
    }
    if(view==='queues'){
      const people=city.citizens.filter(c=>!c.entity.destroyed),occupiedToilets=new Set(facilities.map(f=>f.occupantId).filter(id=>id!=null)),diners=new Set(people.filter(c=>c.indoorLocation?.roomType==='dining').map(c=>c.id)),toiletWaiters=people.filter(c=>(c.task==='toilet'||c.serviceQueue?.kind==='toilet')&&!occupiedToilets.has(c.id)),foodWaiters=people.filter(c=>(['food','workmeal'].includes(c.task)||c.serviceQueue?.kind==='food')&&!c.workMeal&&!diners.has(c.id)),toiletQueues=new Map(),foodQueues=new Map(),inside=new Map();
      for(const c of people){if(c.task==='toilet'&&c.toiletTargetId&&!occupiedToilets.has(c.id))toiletQueues.set(c.toiletTargetId,(toiletQueues.get(c.toiletTargetId)||0)+1);if(['food','workmeal'].includes(c.task)&&!c.workMeal&&!diners.has(c.id)&&c.targetId!=null)foodQueues.set(c.targetId,(foodQueues.get(c.targetId)||0)+1);if(c.indoorLocation?.buildingId&&c.indoorLocation.roomType==='dining')inside.set(c.indoorLocation.buildingId,(inside.get(c.indoorLocation.buildingId)||0)+1);}
      const queueFor=(kind,id)=>kind==='toilet'?(toiletQueues.get(id)||0):(foodQueues.get(id)||0);
      p.metrics([['FILA DE BANHEIRO',toiletWaiters.length,C.gold],['FILA DE ALIMENTAÇÃO',foodWaiters.length,C.gold],['BANHEIROS DISPONÍVEIS',facilities.filter(f=>city.building(f.buildingId)&&f.cleanliness>0).length,C.cyan]]);
      p.heading('FILAS POR BANHEIRO');p.table([{label:'Banheiro',weight:2},{label:'Acesso'},{label:'Espera'},{label:'Limpeza'}],facilities.map(f=>({cells:[name(city.building(f.buildingId)?.entity),({public:'Público',paid:'Pago',home:'Moradia',employees:'Funcionários'})[f.access]||f.access,queueFor('toilet',f.id),`${Math.round(f.cleanliness)}%`],click:()=>{this.selectedFacilityId=f.id;this.showView('facilities');}})).sort((a,b)=>Number(b.cells[2])-Number(a.cells[2])));
      const foodTypes=new Set(['market','greengrocer','bakery','restaurant','popular_refectory','kitchen']);const shops=city.buildings.filter(b=>!b.entity.destroyed&&(foodTypes.has(b.type)||b.units?.some(u=>u.roomType==='dining')));
      p.heading('FILAS POR RESTAURANTE E REFEITÓRIO');p.note('Inclui cidadãos a caminho ou aguardando atendimento de alimentação; ocupação interna aparece no total de cada estabelecimento.');
      p.table([{label:'Local',weight:2},{label:'Tipo'},{label:'Fila'},{label:'Pessoas dentro'}],shops.map(b=>({cells:[name(b.entity),BUILDING_TYPES[b.type]?.label||'Refeitório',queueFor('food',b.id),inside.get(b.id)||0],click:()=>this.openBuilding(b.id)})).sort((a,b)=>Number(b.cells[2])-Number(a.cells[2])));
      p.heading('PESSOAS AGUARDANDO');for(const c of [...toiletWaiters,...foodWaiters].slice(0,100))p.record(name(c.entity),`${c.task==='toilet'?'Banheiro':'Alimentação'} · ${c.action}`,()=>this.openCitizen(c.id));
      return;
    }
    if(view==='cleaning'){
      p.metrics([['EM SERVIÇO',jobs.length,C.cyan],['BANHEIROS',system.cleaned,C.green],['FEZES',system.cleanedFeces,C.gold]]);
      p.note('A prefeitura contrata empresas de limpeza para as vias públicas. Dentro de um imóvel, a conta fica com o proprietário. O serviço exige caixa e equipe disponível.');
      p.heading('SERVIÇOS DE FAXINA');
      for(const job of [...jobs,...system.jobs.filter(j=>['completed','cancelled'].includes(j.status)).slice(-15).reverse()]){
        const f=system.facilities.get(job.facilityId),b=city.building(job.buildingId||f?.buildingId),provider=city.building(job.providerId),worker=city.society.citizen(job.workerId),location=job.kind==='feces'?job.scope==='street'?`Via pública (${job.cellKey})`:b?`${name(b.entity)} (${job.cellKey})`:'Prédio removido':b?name(b.entity):'Instalação removida';
        p.heading(`${job.kind==='feces'?'REMOÇÃO DE FEZES':'FAXINA'} ${job.id}`,job.status==='completed'?C.green:C.cyan);p.note(location);p.kv('Situação',{waiting:'Aguardando equipe',working:'Em execução',completed:'Concluída',cancelled:'Cancelada'}[job.status]);p.kv('Pagamento',money(job.fee));p.kv('Contratante',city.accountName(job.payerId));
        p.buttons([...(provider?[{label:name(provider.entity),click:()=>this.openBuilding(provider.id)}]:[]),...(worker?[{label:name(worker.entity),click:()=>this.openCitizen(worker.id)}]:[])]);
      }
      if(!system.jobs.length)p.note('Nenhum serviço solicitado ainda.');return;
    }
    if(view==='cleanliness'){
      const clean=system.cleanliness(),rows=[];
      for(const [cell,pile]of system.streetFeces)rows.push({cells:['Via pública',cell,pile.amount,'Prefeitura'],color:C.red});
      for(const b of city.buildings)for(const [cell,pile]of b.feces||[])rows.push({cells:[name(b.entity),cell,pile.amount,city.accountName(system.ownerForCell(b.id,b.units.find(u=>`${u.x},${u.y},${u.z}`===cell)?.id))],color:C.gold,click:()=>this.openBuilding(b.id)});
      p.metrics([['LIMPEZA DA CIDADE',`${clean.score.toFixed(1)}%`,clean.score<60?C.red:C.green],['FEZES NAS RUAS',clean.streetFeces,C.gold],['FEZES EM PRÉDIOS',clean.indoorFeces,C.gold]]);
      p.kv('Trechos públicos sujos',clean.dirtyStreetTiles);p.kv('Imóveis afetados',clean.dirtyBuildings);p.kv('Lixo espalhado',clean.spilled);p.note('A sujeira causa repulsa, reduz higiene e humor; a limpeza urbana é paga pelo caixa municipal. A limpeza interna é paga pelo proprietário do imóvel.');
      p.heading('CORPOS DE ÁGUA');p.note('Lagos maiores diluem melhor a poluição. Fezes e lixo próximos contaminam a água; beber sem tratamento pode prejudicar a saúde.');p.table([{label:'Lago'},{label:'Volume'},{label:'Poluição'}],(city.world.waterBodies||[]).filter(b=>b.pollution>0).map(b=>({cells:[`Lago ${b.id}`,`${Math.round(b.volume)} L`,`${b.pollution.toFixed(1)}%`],click:()=>this.camera(b.id%city.world.width,Math.floor(b.id/city.world.width))})),{empty:'Nenhum corpo de água contaminado registrado.'});
      p.table([{label:'Local',weight:2},{label:'Célula'},{label:'Acúmulo'},{label:'Responsável',weight:1.5}],rows.sort((a,b)=>b.cells[2]-a.cells[2]).slice(0,40));return;
    }
    if(view==='waste'){
      const waste=system.wasteMetrics();
      p.metrics([['LIXO NA CIDADE',waste.total,C.gold],['PROCESSADO',waste.processed,C.green],['COLETADO / ENTREGUE',system.collected,C.cyan]]);
      p.heading('ETAPAS DO CICLO');p.kv('Aguardando coleta',waste.awaiting);p.kv('Em transporte de coleta',waste.collecting);p.kv('Armazenado nas coletoras',waste.atCollectors);p.kv('A caminho das processadoras',waste.transferring);p.kv('No estoque das processadoras',waste.atProcessors);p.kv('Espalhado',city.buildings.reduce((n,b)=>n+(b.litter||0),0));
      p.note('A equipe da coletora busca o lixo e entrega às processadoras. Reciclagem: 2 lixos → 1 pedra. Adubo: a usina compra e transporta fezes coletadas; 4 fezes → 3 adubos, ou 4 lixos → 2 adubos. Ambas exigem trabalho e insumos entregues.');
      p.table([{label:'Instalação',weight:2},{label:'No estoque'},{label:'Espalhado'}],city.buildings.filter(b=>(b.inventory.lixo||b.litter)&&this.matches(name(b.entity))).sort((a,b)=>(b.inventory.lixo+b.litter)-(a.inventory.lixo+a.litter)).map(b=>({cells:[name(b.entity),b.inventory.lixo,b.litter||0],click:()=>{this.openBuilding(b.id);this.detailTab='stock';},color:b.litter?C.red:C.gray})));
      p.heading('COLETA E PROCESSAMENTO');
      for(const b of city.economy.businesses.filter(b=>['waste_collector','recycler','composting'].includes(b.type))) {
        const owner=city.economy.citizen(b.ownerId),crew=b.workers.length+(owner?1:0),minimum=b.type==='composting'?4:2;
        const status=!crew?'Sem equipe':!owner && b.balance<b.wage?'Sem caixa para salários':b.type==='waste_collector'?inventoryFree(b)<2?'Estoque lotado':b.inventory.lixo?'Aguardando entrega à processadora':'Aguardando coleta':b.inventory.lixo<minimum?(b.incoming.lixo?'Lixo em transporte':'Sem lixo suficiente'):'Insumo disponível para processamento';
        p.card(name(b.entity),`${BUILDING_TYPES[b.type].label} / ${crew} profissionais / ${status}`,()=>this.openBuilding(b.id),false,status==='Sem equipe'||status==='Sem caixa para salários'?C.red:C.green);
        p.kv('Lixo no estoque / a receber',`${b.inventory.lixo} / ${b.incoming.lixo||0}`);p.kv('Lixo processado',b.wasteProcessed||0);if(b.type==='composting'){p.kv('Fezes compradas em estoque',b.inventory.fezes||0);p.kv('Fezes a caminho',b.incoming.fezes||0);p.kv('Adubo pronto para venda',b.inventory.adubo||0);}
        if(b.type==='recycler')p.kv('Pedras produzidas',b.recycledStone||0);
        if(b.type==='composting')p.kv('Adubo produzido',b.compostProduced||0);
      }
      return;
    }
    const cleanliness=system.cleanliness(),environment=system.environmentalReport();p.metrics([['LIMPEZA DA CIDADE',`${cleanliness.score.toFixed(1)}%`,cleanliness.score<60?C.red:C.green],['PRESSÃO AMBIENTAL',`${environment.pressure.toFixed(1)} / 100`,environment.pressure>60?C.red:C.green],['BANHEIROS',facilities.length,C.cyan],['SUJOS',dirty.length,dirty.length?C.red:C.green]]);p.note(`Fontes industriais ${environment.emitters.toFixed(1)} · lixo aguardando coleta ${environment.waste} · absorção por vegetação ${environment.trees} plantas · controle regulatório ${environment.regulation}/100.`);this.filterButtons(p);
    const access={home:'Moradia privada',employees:'Funcionários',public:'Público gratuito',paid:'Público pago'},filter=this.filter();
    const rows=facilities.filter(f=>this.matches(`${city.building(f.buildingId)?.entity.properties.name} ${access[f.access]} ${f.homeId||''}`)).filter(f=>filter==='all'||filter==='public'&&f.access==='public'||filter==='paid'&&f.access==='paid'||filter==='private'&&['home','employees'].includes(f.access)||filter==='dirty'&&f.cleanliness<25).sort((a,b)=>a.cleanliness-b.cleanliness);
    const selected=system.facilities.get(this.selectedFacilityId);
    if(selected){
      const f=selected,b=city.building(f.buildingId),interval=f.access==='public'?SANITATION_RULES.freeCleaningInterval:f.access==='paid'?SANITATION_RULES.paidCleaningInterval:SANITATION_RULES.privateCleaningInterval;
      p.heading('BANHEIRO SELECIONADO',C.cyan);p.kv('Prédio',name(b?.entity));if(f.homeId)p.kv('Moradia',this.homeLabel(f.homeId));p.kv('Acesso',access[f.access]);p.meter('Limpeza',f.cleanliness);p.kv('Utilizações',f.uses);p.kv('Última limpeza',stamp(f.lastCleanedAt));p.kv('Próxima limpeza permitida',f.access==='public'?'Quando cair abaixo de 60% (vistoria horária)':stamp(f.lastCleanedAt+interval));p.kv('Serviço',f.cleaningJobId?`Faxina ${f.cleaningJobId}`:'Sem solicitação');
      if(b)p.button('ABRIR INSTALAÇÃO',()=>{this.select(b.entity);this.unitId=f.unitId;this.detailTab='units';});
    }
    p.heading('CONDIÇÃO DOS BANHEIROS');
    p.table([{label:'Instalação',weight:2},{label:'Acesso',weight:1.7},{label:'Limpeza'},{label:'Uso'}],rows.map(f=>({cells:[name(city.building(f.buildingId)?.entity),access[f.access],`${Math.round(f.cleanliness)}%`,f.price?money(f.price):'Grátis'],color:f.cleanliness<25?C.red:f.cleanliness<65?C.gold:C.green,selected:this.selectedFacilityId===f.id,click:()=>{this.selectedFacilityId=f.id;this.resetScroll();}})));
    p.note('Casas: moradores e amigos próximos. Empresas: funcionários e dono. Gratuitos são livres, mesmo imundos. Pagos exigem o valor da entrada.');
  }
  relationshipPanel(p,c) {
    const society=this.city.society,all=society.relationsFor(c.id),filter=this.socialFilter||'all';
    const categories=[['all','TODOS'],['friends','AMIZADES'],['conflicts','CONFLITOS'],['romance','ROMANCE'],['family','FAMÍLIA'],['work','TRABALHO'],['archived','AUSENTES']];
    p.heading('VÍNCULOS PESSOAIS');p.buttons(categories.map(([id,label])=>({label,selected:filter===id,click:()=>{this.socialFilter=id;this.socialPage=0;this.socialRelationId=null;this.resetScroll();}})));
    const rows=all.filter(r=>{const v=r.views[c.id],other=r.a===c.id?r.b:r.a;return this.matches(r.names[other]) && (filter==='all'||filter==='friends'&&['friend','close','confidant'].includes(v.status)||filter==='conflicts'&&['enemy','rival','estranged'].includes(v.status)||filter==='romance'&&v.romance!=='none'||filter==='family'&&v.kinship||filter==='work'&&(r.contexts.includes('coworkers')||r.mentorId)||filter==='archived'&&r.active===false);});
    const page=Math.min(this.socialPage||0,Math.max(0,Math.ceil(rows.length/10)-1));
    p.note(`${rows.length} vínculos / página ${page+1}. Sentimentos são individuais; amizade e romance são dimensões separadas.`);
    const contexts={family:'Família',coworkers:'Colegas de trabalho',household:'Mesmo domicílio',neighbors:'Vizinhança'};
    for(const r of rows.slice(page*10,page*10+10)) {
      const other=r.a===c.id?r.b:r.a,v=r.views[c.id],back=r.views[other];
      p.card(r.names[other],`Vê como: ${BOND_LABELS[v.status]} / É visto como: ${BOND_LABELS[back.status]}\n${r.active===false?'Ausente ou falecido / ':''}${r.contexts.map(id=>contexts[id]||id).join(' / ')}`,()=>{this.socialRelationId=r.id;this.resetScroll();},this.socialRelationId===r.id,['enemy','rival','estranged'].includes(v.status)?C.red:C.cyan);
    }
    p.buttons([{label:'ANTERIOR',click:()=>{this.socialPage=Math.max(0,page-1);}},{label:'PRÓXIMA',click:()=>{this.socialPage=page+1;}}]);
    const selected=rows.find(r=>r.id===this.socialRelationId)||rows[0];
    if(selected){
      const other=selected.a===c.id?selected.b:selected.a;
      p.heading(`RELAÇÃO COM ${selected.names[other]}`);p.kv('Primeiro contato',stamp(selected.since));p.kv('Último contato',stamp(selected.lastContact));p.kv('Conversas',selected.conversations);
      if(selected.mentorId)p.kv('Mentoria',`${selected.names[selected.mentorId]} oferece orientação`);
      const show=(observer,target)=>{const v=selected.views[observer];p.heading(`${selected.names[observer]} → ${selected.names[target]}`);p.kv('Vínculo',BOND_LABELS[v.status]);p.kv('Dimensão romântica',ROMANCE_LABELS[v.romance]);p.kv('Afeto',`${Math.round(v.affection)} / de -100 a +100`);p.meters([['Confiança',v.trust,C.cyan],['Respeito',v.respect,C.green],['Ressentimento',v.resentment,C.red],['Receio',v.fear,C.gold]]);if(v.romance!=='none')p.meter('Atração',v.attraction,C.pink);if(v.favorsOwed)p.kv('Ajuda recebida a retribuir',v.favorsOwed);};
      show(c.id,other);show(other,c.id);
      if(society.citizen(other))p.button('ABRIR FICHA DA OUTRA PESSOA',()=>this.openCitizen(other));
      p.button('MEMÓRIAS DESTE VÍNCULO',()=>{this.memoryPersonId=other;this.detailTab='memories';this.memoryPage=0;this.resetScroll();});
    }
    const remote=(c.worldLinks?.relationships||[]).filter(link=>link.globalId&&!society.citizens.some(person=>person.globalId===link.globalId));
    if(remote.length){p.heading('VÍNCULOS EM OUTRAS CIDADES');for(const relation of remote){const person=this.worldCoordinator?.resolveCitizen(relation.globalId),where=person&&this.worldCoordinator?.cities.get(person.cityId)?.metadata.name;if(person&&person.cityId!==this.worldCoordinator?.activeCityId)p.button(`${person.name} · ${where||person.cityId} · ${BOND_LABELS[relation.status]||'vínculo preservado'}`,()=>this.openWorldCitizen?.(relation.globalId));else p.note(`${relation.globalId} · ${BOND_LABELS[relation.status]||'vínculo preservado'}`);}}
    if(!rows.length)p.note('Nenhum vínculo corresponde ao filtro.');
  }
  socialMemories(p,c) {
    p.heading('MEMÓRIAS E CRENÇAS');
    p.note(`Até ${RELATIONSHIP_RULES.memories} recordações e ${RELATIONSHIP_RULES.beliefs} histórias ouvidas por pessoa. Crenças podem estar erradas; o conhecimento se espalha nos encontros.`);
    if(this.memoryPersonId)p.button(`FILTRANDO VÍNCULO: ${this.city.accountName(`citizen:${this.memoryPersonId}`)} / LIMPAR`,()=>{this.memoryPersonId=null;this.memoryPage=0;this.resetScroll();});
    p.links([['memories','RECORDAÇÕES'],['beliefs','HISTÓRIAS OUVIDAS'],['grief','LUTO']].map(([id,label])=>({label,selected:(this.memoryView||'memories')===id,click:()=>this.openPanel({memoryView:id})})));
    if(this.memoryView==='grief') {
      for(const g of c.social.grief){p.heading(g.name,C.pink);p.kv('Perda',stamp(g.startedAt));p.kv('Recuperação prevista',stamp(g.until));p.kv('Intensidade atual',Math.round(g.strength*Math.max(0,(g.until-this.city.minute)/(g.until-g.startedAt))));}
      if(!c.social.grief.length)p.note('Sem luto recente.');
      if(c.social.comfortUntil>this.city.minute)p.note('Apoio emocional recebido está amenizando o luto.',C.green);
      return;
    }
    const belief=this.memoryView==='beliefs',rows=[...(belief?c.social.beliefs:c.social.memories)].reverse().filter(m=>(!this.memoryPersonId||[m.actorId,m.targetId,m.aboutId,m.otherId,m.sourceId].includes(this.memoryPersonId))&&this.matches(m.description));
    const page=Math.min(this.memoryPage||0,Math.max(0,Math.ceil(rows.length/8)-1));
    for(const m of rows.slice(page*8,page*8+8)) {
      p.heading(`${stamp(m.heardAt??m.minute)} / ${m.kind==='public-art'?(m.accepted?'ACREDITOU NA OBRA':'LEU A OBRA'):m.kind==='publication'?'LEITURA':belief?m.corrected?'CORRIGIU A OPINIÃO':m.believes?'ACREDITA':'TEM DÚVIDAS':m.firsthand?m.truth?'PARTICIPOU OU PRESENCIOU':'CONHECE A INVENÇÃO':'OUVIU UMA CORREÇÃO'}`,belief&&m.corrected?C.green:C.cyan);
      p.note(m.description);
      if(belief){p.kv('Fonte',this.city.accountName(`citizen:${m.sourceId}`));p.kv(m.corrected?'Confiança na correção':'Confiança na narrativa',`${m.confidence}%`);p.kv('Repasses',m.hops);}
      if(m.eventId)p.button(`VER ORIGEM #${m.eventId}`,()=>this.openEvent(m.eventId));
    }
    const archivedRows=[...(belief?c.worldLinks?.socialHistory?.beliefs:c.worldLinks?.socialHistory?.memories)||[]].reverse();
    if(archivedRows.length){p.heading('HISTÓRICO SOCIAL DA CIDADE DE ORIGEM');p.note('Estas recordações foram preservadas como arquivo e não participam de novas conversas da cidade atual.');for(const m of archivedRows){p.heading(`${stamp(m.heardAt??m.minute)} / ${m.kind||'registro social'}`,C.cyan);p.note(m.description||'Registro preservado.');for(const globalId of Object.values(m.worldRefs||{})){if(!globalId)continue;const person=this.worldCoordinator?.resolveCitizen(globalId);if(person&&person.cityId!==this.worldCoordinator.activeCityId)p.button(`Abrir ${person.name} · ${this.worldCoordinator.cities.get(person.cityId)?.metadata.name||person.cityId}`,()=>this.openWorldCitizen?.(globalId));}}}
    p.note(`${rows.length} registros / página ${page+1}`);p.buttons([{label:'ANTERIOR',click:()=>{this.memoryPage=Math.max(0,page-1);}},{label:'PRÓXIMA',click:()=>{this.memoryPage=page+1;}}]);
    if(!rows.length)p.note('Nenhuma memória corresponde ao filtro.');
  }
  reputationPanel(p,subject) {
    p.heading('REPUTAÇÃO');p.meters(Object.entries(REPUTATION_LABELS).map(([id,label])=>[label,this.city.reputation.score(subject,id),C.cyan]));
    p.note('Entregas, faxinas e obras concluídas afetam a confiança no prestador. Parcelas pagas ou atrasadas afetam crédito. A reputação participa da escolha de fornecedores, contratação e limites bancários.');
  }
  naturePanel(p) {
    const nature=this.city.nature,plants=[...nature.plants.values()];
    p.heading('VEGETAÇÃO E REPLANTIO');
    p.metrics([['PLANTAS',plants.length,C.green],['SEMENTES',nature.seeds.length,C.gold],['GERMINAÇÕES',nature.germinated,C.cyan],['CORTES',nature.harvested,C.gold]]);
    p.note(`Sementes germinam após ${NATURE_RULES.germinationMinutes/60} horas. Árvores crescem em 3–4 dias; amoreiras em um dia. Limites: ${NATURE_RULES.maxPlants} plantas e ${NATURE_RULES.maxSeeds} sementes. Estradas, lotes e instalações impedem o crescimento.`);
    p.note(`Dispersão natural (regra geral): até duas tentativas por dia. Reprodução somente após ${NATURE_RULES.naturalSeedCooldown/1440} dias de idade, com intervalo de ${NATURE_RULES.naturalSeedCooldown/1440} dias após cada semente e distância mínima de ${NATURE_RULES.naturalSeedSpacing} células entre plantas e sementes.`);
    const royalPalmRules=NATURE_SPECIES_RULES.royal_palm;p.note(`Palmeira-real silvestre: no máximo ${royalPalmRules.maxWildPopulation} plantas, com ${royalPalmRules.naturalSeedSpacing} células entre mudas e ${royalPalmRules.naturalSeedCooldown/1440} dias de intervalo para novas sementes.`);
    for(const [id,spec] of Object.entries(PLANT_SPECIES))p.kv(spec.label,`${spec.scientific?`${spec.scientific} · `:''}${plants.filter(t=>t.species===id).length} plantas / ${spec.grow/1440} dias de crescimento`);
    const stage={seedling:'Muda',young:'Jovem',mature:'Madura'};
    const rows=plants.filter(t=>this.matches(`${PLANT_SPECIES[t.species]?.label||t.species} ${PLANT_SPECIES[t.species]?.scientific||t.scientific||''} ${stage[t.stage]||t.stage||''} ${t.x} ${t.y}`));
    const page=Math.min(this.naturePage||0,Math.max(0,Math.ceil(rows.length/30)-1));
    p.table([{label:'Espécie',weight:2},{label:'Estágio'},{label:'Posição'},{label:'Cultivo',weight:1.5}],rows.slice(page*30,page*30+30).map(t=>({cells:[PLANT_SPECIES[t.species]?.label||t.species,stage[t.stage]||t.stage,`${t.x}, ${t.y}`,t.buildingId?name(this.city.building(t.buildingId)?.entity):'Natural'],selected:t.id===this.selectedPlantId,click:()=>{this.camera(t.x,t.y);this.selectedPlantId=t.id;if(this.host){const state=this.host.create(`plant:${t.id}`,'city',{title:PLANT_SPECIES[t.species]?.label||'Planta',entity:t.entity,kind:'dossier'});state.detailTab='botany';state.resetScroll();}}})));
    p.buttons([{label:'ANTERIOR',click:()=>{this.naturePage=Math.max(0,page-1);}},{label:'PRÓXIMA',click:()=>{this.naturePage=page+1;}}]);
    const selected=nature.plants.get(this.selectedPlantId);
    if(selected&&!this.host)this.plantInspector(p,selected);
    else p.note('Selecione uma planta para abrir sua ficha em uma janela própria.');
    p.button('HISTÓRICO DA VEGETAÇÃO',()=>{this.go('log').logCategory='nature';});
  }
  nestInspector(p,nest) {
    const spec=ANIMAL_SPECIES[nest.species]||{};
    const surfaceLabel={tree:'Árvore',balcony:'Sacada',fence:'Cerca',roof:'Telhado'}[nest.surface]||nest.surface;
    p.heading(`NINHO · ${(spec.label||nest.species).toUpperCase()}`);
    p.kv('Superfície',surfaceLabel);
    p.kv('Ovos no ninho',`${nest.eggs||0}`);
    p.kv('Coordenadas',`${nest.x.toFixed(1)}, ${nest.y.toFixed(1)} · alt ${nest.z.toFixed(1)}m`);
    p.buttons([{label:'LOCALIZAR NO MAPA',click:()=>{this.camera(nest.x,nest.y);if(!this.host)this.visible=false;}}]);
  }
  faunaPanel(p) {
    const fauna=this.city.fauna;
    if(!fauna){p.note('Sistema de fauna não inicializado.');return;}
    const animals=[...fauna.animals.values()],nests=[...fauna.nests.values()];
    const wild=animals.filter(a=>!a.dead&&a.category==='wild').length,livestock=animals.filter(a=>!a.dead&&a.category==='livestock').length,tamed=animals.filter(a=>!a.dead&&a.tamed).length,dead=animals.filter(a=>a.dead).length;
    p.heading('FAUNA, PECUÁRIA E NINHOS');
    p.metrics([['SILVESTRES',wild,C.green],['PECUÁRIA',livestock,C.gold],['DOMESTICADOS',tamed,C.cyan],['NINHOS',nests.length,C.gold],['CADÁVERES',dead,C.red]]);
    const rows=animals.filter(a=>this.matches(`${ANIMAL_SPECIES[a.species]?.label||a.species} ${a.action||''} ${a.category} ${Math.floor(a.x)} ${Math.floor(a.y)}`));
    const page=Math.min(this.faunaPage||0,Math.max(0,Math.ceil(rows.length/30)-1));
    p.table([{label:'Espécie',weight:2},{label:'Categoria'},{label:'Ação',weight:2},{label:'Posição'}],rows.slice(page*30,page*30+30).map(a=>({cells:[ANIMAL_SPECIES[a.species]?.label||a.species,a.dead?'Cadáver':a.tamed?'Domesticado':a.category==='livestock'?'Pecuária':'Silvestre',a.action||a.state,`${Math.floor(a.x)}, ${Math.floor(a.y)}`],selected:this.selected?.id===a.id,click:()=>{this.camera(a.x,a.y);if(this.host){const state=this.host.create(`animal:${a.id}`,'city',{title:ANIMAL_SPECIES[a.species]?.label||'Criatura',entity:a.entity,kind:'dossier'});state.detailTab='fauna';state.resetScroll();}}})));
    p.buttons([{label:'ANTERIOR',click:()=>{this.faunaPage=Math.max(0,page-1);}},{label:'PRÓXIMA',click:()=>{this.faunaPage=page+1;}}]);
    if(nests.length){
      p.heading('NINHOS DE PÁSSAROS');
      p.table([{label:'Espécie',weight:2},{label:'Local'},{label:'Ovos'},{label:'Posição'}],nests.slice(0,20).map(n=>({cells:[ANIMAL_SPECIES[n.species]?.label||n.species,{tree:'Árvore',balcony:'Sacada',fence:'Cerca',roof:'Telhado'}[n.surface]||n.surface,`${n.eggs||0}`,`${Math.floor(n.x)}, ${Math.floor(n.y)}`],selected:this.selected?.id===n.entityId,click:()=>{this.camera(n.x,n.y);if(this.host){const state=this.host.create(`nest:${n.entityId}`,'city',{title:n.entity?.properties?.name||'Ninho',entity:n.entity,kind:'dossier'});state.detailTab='fauna';state.resetScroll();}}})));
    }
  }
  plantInspector(p,plant) {
    const spec=PLANT_SPECIES[plant.species]||{},stage={seedling:'Muda',young:'Jovem',mature:'Madura'},formLabels={tree:'Árvore',palm:'Palmeira',fan_palm:'Palmeira-leque',broad_leaf:'Folhagem tropical de folhas largas',foliage:'Planta ornamental de folhagem',flowering:'Planta ornamental florida'},age=Math.max(0,this.city.minute-(plant.plantedAt||0)),growth=Math.max(1,spec.grow||1),percent=Math.min(100,Math.round(age/growth*100));
    p.heading(`FICHA BOTÂNICA · ${spec.label||plant.species}`);p.kv('Nome científico',spec.scientific||plant.scientific||'Não registrado');p.kv('Forma',formLabels[plant.form||spec.form]||'Planta');p.kv('Estágio atual',stage[plant.stage]||plant.stage||'Não registrado');p.kv('Tempo desde o plantio',`${(age/1440).toFixed(1)} dias`);p.kv('Crescimento estimado',`${percent}% · ${spec.grow?`${(spec.grow/1440).toFixed(1)} dias até a maturidade`:'sem prazo registrado'}`);p.kv('Plantio / maturidade estimada',`${stamp(plant.plantedAt)} / ${stamp((plant.plantedAt||0)+growth)}`);p.kv('Coordenadas',`${plant.x}, ${plant.y}`);p.kv('Origem',plant.buildingId?`Cultivada por ${name(this.city.building(plant.buildingId)?.entity)}`:'Vegetação natural');p.kv('Madeira ao corte',spec.wood?`${spec.wood} unidades · corte gera replantio`:'Não é espécie madeireira');
    p.heading('PRODUTOS RENOVÁVEIS');
    for(const good of Object.keys(this.city.nature.products(plant))){p.kv(this.city.economy.goods[good]?.label||good,`${this.city.nature.stock(plant,good)} disponíveis · sem derrubar a planta`);if(!plant.buildingId){const c=this.city.citizens.filter(c=>!c.entity.destroyed&&!c.custody&&!c.sleep?.active&&this.city.society.isAdult(c)).sort((a,b)=>Math.hypot(a.entity.x-plant.x,a.entity.y-plant.y)-Math.hypot(b.entity.x-plant.x,b.entity.y-plant.y))[0];if(c)p.buttons([{label:`PEDIR COLETA A ${c.entity.properties.name.toUpperCase()}`,click:()=>this.city.nature.routeGather(c,plant,good)}]);}}
    p.note('Corte de árvore silvestre para madeira exige licença municipal. Limpeza autorizada para obras e pavimentação é isenta. Multa e prisão seguem o código penal.');
    const forest=this.city.buildings.find(b=>b.type==='forestry'&&b.active);if(forest){const permit=this.city.nature.fellingLicense(forest);p.kv('Licença florestal',permit?`${permit.remaining} cortes restantes`:'Sem licença vigente');p.buttons([{label:'SOLICITAR LICENÇA FLORESTAL',click:()=>this.city.nature.requestFellingLicense(forest)}]);}
    p.buttons([{label:'LOCALIZAR NO MAPA',click:()=>this.camera(plant.x,plant.y)},...(plant.buildingId?[{label:'ABRIR CULTIVADOR',click:()=>this.openBuilding(plant.buildingId)}]:[])]);
  }
  electionsPanel(p) { renderPolitics(this,p); }
  openEvent(id){const snapshot=this.city.history.get(id)||this.frozenEvents?.find(e=>e.id===id)||this.city.publications.eventSnapshot(id);if(this.host)return this.host.openEvent(id,snapshot);this.remember();this.tab='event';this.selectedEventId=id;this.eventSnapshot=snapshot;this.resetScroll();}
  openCorruption(id){if(this.host)return this.host.openCorruption(id);this.remember();this.tab='corruption-case';this.corruptionCaseId=id;this.corruptionSnapshot=corruptionCases(this.city.politics).find(r=>r.id===id);this.resetScroll();}
  publications(p){renderPublications(this,p);}
  corruptionDirectory(p){renderCorruptionDirectory(this,p);}
  corruptionInspector(p){renderCorruptionInspector(this,p);}
  eventInspector(p){renderEventInspector(this,p);}
  events(p, events) {
    p.rows(events,e=>{
      const color=e.category==='death'?C.red:e.category==='family'||e.category==='relationship'?C.pink:e.category==='production'||e.category==='transport'?C.cyan:C.gold;
      p.record(e.message,`${stamp(e.minute)} · ${EVENT_CATEGORIES[e.category]||e.category}${e.relatedEventIds?.length?' · Registros vinculados':''}`,()=>this.openEvent(e.id),this.selectedEventId===e.id,{value:e.amount!==undefined?money(e.amount):'',color});
    });
    if(!events.length)p.note('Nenhum acontecimento encontrado.');
  }

  recentCityEvents(limit=30) {
    const rows=[];
    for(let i=this.city.events.length-1;i>=0&&rows.length<limit;i--){const event=this.city.events[i];if(this.matches(event.message))rows.push(event);}
    return rows;
  }

  eventRows(limit=Infinity) {
    const signature=[this.logLive?this.city.history.nextId:this.frozenEvents?.[0]?.id,limit,this.logCategory,this.logCitizenId,this.logBuildingId,this.logAccountId,this.logReference,this.query,this.logLive].join('|');
    if(this.eventQueryKey===signature)return this.eventQueryRows;
    this.eventQueryKey=signature;
    const options={category:this.logCategory,citizenId:this.logCitizenId,buildingId:this.logBuildingId??null,accountId:this.logAccountId??null,reference:this.logReference,query:this.query,limit};
    this.eventQueryRows=this.logLive?this.city.history.query(options):(this.frozenEvents||[]).filter(e=>(this.logCategory==='all'||e.category===this.logCategory)&&(!this.logCitizenId||e.citizenIds.includes(this.logCitizenId))&&(!this.logBuildingId||e.buildingIds.includes(this.logBuildingId))&&(!this.logAccountId||e.accounts.includes(this.logAccountId))&&(!this.logReference||this.city.history.references(e).includes(this.logReference))&&this.matches(e.message)).slice(0,limit);
    return this.eventQueryRows;
  }
  log(p) {
    p.buttons([{label:this.logLive?'CONGELAR HISTÓRICO':'RETOMAR AO VIVO',selected:!this.logLive,click:()=>{this.logLive=!this.logLive;this.frozenEvents=this.logLive?null:this.city.history.query({limit:Infinity});}},{label:'EXPORTAR JSON',click:()=>this.exportLog()}]);
    this.selectControl(p,'Assunto do histórico',[['all','Todos os assuntos'],...Object.entries(EVENT_CATEGORIES)],this.logCategory,value=>{this.logCategory=value;});
    for(const [key,label] of [['logCitizenId','PESSOA'],['logBuildingId','PRÉDIO'],['logAccountId','CONTA'],['logReference','OPERAÇÃO']])if(this[key]!=null)p.button(`${label}: ${this[key]} / LIMPAR`,()=>{this[key]=null;this.resetScroll();});
    const rows=this.eventRows(this.logLimit+1);
    p.heading(`${Math.min(rows.length,this.logLimit)} REGISTROS / ${this.logLive?'AO VIVO':'CONGELADO'}`);
    p.note(`Eventos recentes primeiro; retenção global de ${HISTORY_LIMIT.toLocaleString('pt-BR')}, além de até 512 aguardando descarte. ${this.city.history.total.toLocaleString('pt-BR')} registrados desde a fundação; ${this.city.history.dropped.toLocaleString('pt-BR')} descartados.`,C.muted);
    this.events(p,rows.slice(0,this.logLimit));if(rows.length>this.logLimit)p.button('CARREGAR MAIS REGISTROS',()=>{this.logLimit+=80;});
  }
  exportLog() {
    const events=this.eventRows();
    const pendingFinance=this.logLive && ['all','finance'].includes(this.logCategory) && !this.logReference ? [...this.city.history.pendingFinance.values()].filter(row=>
      (!this.logCitizenId || [row.from,row.to].includes(`citizen:${this.logCitizenId}`)) &&
      (!this.logBuildingId || [row.from,row.to].includes(this.city.building(this.logBuildingId)?.accountId)) &&
      (!this.logAccountId || [row.from,row.to].includes(this.logAccountId)) &&
      this.matches(`${row.reason} ${this.city.accountName(row.from)} ${this.city.accountName(row.to)}`)) : [];
    const blob=new Blob([JSON.stringify({version:2,cityMinute:this.city.minute,total:this.city.history.total,dropped:this.city.history.dropped,retention:HISTORY_LIMIT,filters:{category:this.logCategory,citizenId:this.logCitizenId,buildingId:this.logBuildingId,accountId:this.logAccountId,reference:this.logReference,query:this.query},events,pendingFinance},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`suburban-historico-dia-${this.city.day}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  startWorld(seed, terrain, population = this.city.initialPopulation ?? 512, size = this.city.world.width ?? 512, settlementPreset = this.settlementPreset) {
    if (this.host?.controls?.startNewCity) {
      this.host.controls.startNewCity({ preset: terrain, settlementPreset, seed, size, population });
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.set('seed', seed);
    url.searchParams.set('terrain', terrain);
    if (settlementPreset) url.searchParams.set('settlement', settlementPreset);
    url.searchParams.set('population', population);
    url.searchParams.set('size',size);
    if(this.profileNextWorld)url.searchParams.set('profile','1');
    else url.searchParams.delete('profile');
    window.location.assign(url.href);
  }
}

