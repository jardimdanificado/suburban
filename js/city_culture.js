import {initializeColors} from './city_colors.js';
const CARIBBEAN_FORMS=[
  {id:'gingerbread',label:'Renda gingerbread',motif:'gingerbread',roofKind:'gable'},
  {id:'chattel',label:'Casa chattel',motif:'chattel',roofKind:'gable'},
  {id:'shotgun',label:'Casa shotgun',motif:'shotgun',roofKind:'gable'},
  {id:'stilt',label:'Casa elevada',motif:'stilt',roofKind:'hip'},
  {id:'coral',label:'Alvenaria coralina',motif:'coral',roofKind:'hip'},
  {id:'breeze',label:'Blocos de brisa',motif:'breeze',roofKind:'flat',roofMaterial:null},
  {id:'colonial',label:'Casa colonial com varanda',motif:'colonial',roofKind:'hip'},
  {id:'art_deco',label:'Art déco insular',motif:'art_deco',roofKind:'flat',roofMaterial:null},
  {id:'courtyard',label:'Casa com pátio',motif:'courtyard',roofKind:'flat',roofMaterial:null},
  {id:'tin',label:'Cobertura metálica insular',motif:'tin',roofKind:'gable',roofMaterial:'metal-seam'},
];
const CARIBBEAN_PALETTES=[
  {id:'laguna',label:'Azul-laguna',wall:0x76b9b3,roof:0x386f73,accent:0xf1d8a6,trim:0xffedc9},
  {id:'goiaba',label:'Rosa-goiaba',wall:0xe7a39b,roof:0x8d4e56,accent:0xf0ca83,trim:0xffe3cf},
  {id:'manga',label:'Manga madura',wall:0xe7bd67,roof:0x557d78,accent:0xc86f55,trim:0xffedbd},
  {id:'hibisco',label:'Hibisco coral',wall:0xd77969,roof:0x496e72,accent:0xf0c985,trim:0xffe2bd},
  {id:'menta',label:'Menta costeira',wall:0xb4d3ad,roof:0x586f66,accent:0xd98870,trim:0xf4e5bd},
];
const CARIBBEAN_ARCHITECTURE=Object.fromEntries(CARIBBEAN_FORMS.flatMap(form=>CARIBBEAN_PALETTES.map(palette=>[
  `caribe_${form.id}_${palette.id}`,
  {label:`${form.label} · ${palette.label}`,wall:palette.wall,roof:palette.roof,accent:palette.accent,trim:palette.trim,roofKind:form.roofKind,roofMaterial:form.roofMaterial,motif:form.motif},
])));
const PORTUGUESE_COLONIAL_PALETTES=[
  {id:'cal',label:'Cal e azul de azulejo',wall:0xe8dfc9,roof:0x874a38,accent:0x315b78,trim:0xf7edda},
  {id:'ocre',label:'Ocre queimado',wall:0xc48b52,roof:0x754336,accent:0x344e67,trim:0xe4c995},
  {id:'verde',label:'Verde colonial',wall:0x87956d,roof:0x68483b,accent:0x384d43,trim:0xd6c79f},
  {id:'rosa',label:'Rosa antigo',wall:0xc77f78,roof:0x71483f,accent:0x3c526a,trim:0xe5c9ac},
  {id:'amarelo',label:'Amarelo açafrão',wall:0xd8b34e,roof:0x80503b,accent:0x315e79,trim:0xf0d995},
  {id:'azul',label:'Azul caiado',wall:0x7798a5,roof:0x514e4b,accent:0x344d67,trim:0xd7d1bc},
  {id:'terracota',label:'Terracota',wall:0xb8644d,roof:0x493c37,accent:0xd6b66d,trim:0xe1bf9c},
  {id:'violeta',label:'Violeta mineral',wall:0x8b718a,roof:0x51434a,accent:0xd0a35f,trim:0xd8c6ad},
  {id:'cal_cobalto',label:'Cal branca e azul-cobalto',wall:0xf5f1e6,roof:0x874a38,accent:0x245887,trim:0x4b83ae},
  {id:'cal_terracota',label:'Cal branca e terracota',wall:0xf4efe3,roof:0x754336,accent:0xb64f3b,trim:0x934536},
];
const PORTUGUESE_COLONIAL_FORMS=[
  {id:'sobrado',label:'Sobrado',roofKind:'hip',roofMaterial:'clay-tile'},
  {id:'pombalino',label:'Casa pombalina',roofKind:'gable',roofMaterial:'clay-tile'},
  {id:'barroco',label:'Casa com portada barroca',roofKind:'gable',roofMaterial:'clay-tile'},
  {id:'rural',label:'Casa-grande rural',roofKind:'hip',roofMaterial:'clay-tile'},
  {id:'quinta',label:'Quinta senhorial',roofKind:'hip',roofMaterial:'clay-tile'},
  {id:'terrea',label:'Casa térrea urbana',roofKind:'hip',roofMaterial:'clay-tile'},
  {id:'meia_morada',label:'Meia-morada · casa urbana de um vão',roofKind:'gable',roofMaterial:'clay-tile'},
  {id:'azulejo',label:'Casa com revestimento azulejado',roofKind:'gable',roofMaterial:'clay-tile',finish:'azulejo'},
  {id:'acores',label:'Casa açoriana',roofKind:'gable',roofMaterial:'clay-tile'},
  {id:'mercantil',label:'Sobrado mercantil',roofKind:'gable',roofMaterial:'clay-tile'},
];
const PORTUGUESE_COLONIAL_STYLES=Object.fromEntries(PORTUGUESE_COLONIAL_FORMS.flatMap(form=>PORTUGUESE_COLONIAL_PALETTES.map(palette=>[
  `portuguese_colonial_${form.id}_${palette.id}`,
  {label:`${form.label} · ${palette.label}`,wall:palette.wall,roof:palette.roof,accent:palette.accent,trim:palette.trim,roofKind:form.roofKind,roofMaterial:form.roofMaterial,finish:form.finish,motif:'portuguese_colonial',colonialForm:form.id},
])));
const PORTUGUESE_COLONIAL_PALETTE_IDS=PORTUGUESE_COLONIAL_PALETTES.map(palette=>palette.id);
const DUTCH_COLONIAL_PALETTES=[
  {id:'delft',label:'Azul',wall:0x527997,roof:0x493e39,accent:0xd2b36c,trim:0xe6d9bd},
  {id:'garnet',label:'Vermelho',wall:0x9d5147,roof:0x483d38,accent:0xe2bf72,trim:0xe2cbb0},
  {id:'mustard',label:'Ocre',wall:0xc39b45,roof:0x55463d,accent:0x426b69,trim:0xe4d2ad},
  {id:'malachite',label:'Verde',wall:0x55796a,roof:0x443f39,accent:0xc69a5d,trim:0xd7c8aa},
  {id:'coral',label:'Coral',wall:0xc8705c,roof:0x56433d,accent:0x3e6479,trim:0xe7d3b7},
  {id:'indigo',label:'Índigo e areia',wall:0x445d78,roof:0x453c3b,accent:0xc9a35e,trim:0xdac8a8},
];
const DUTCH_COLONIAL_FORMS=[
  {id:'stepped',label:'Frontão escalonado',roofKind:'gable',reference:{place:'Recife',period:'século XVII'}},
  {id:'neck',label:'Frontão de pescoço',roofKind:'gable'},
  {id:'curved',label:'Empena curva · Nova Amsterdam',roofKind:'gable',reference:{place:'Nova Amsterdam',period:'século XVII'}},
  {id:'straight',label:'Frontão reto oitocentista',roofKind:'gable'},
  {id:'gallery',label:'Casa-galeria insular',roofKind:'hip'},
  {id:'shed_gallery',label:'Galeria de uma água',roofKind:'shed'},
  {id:'dormer',label:'Frontão com águas-furtadas',roofKind:'gable'},
];
const DUTCH_COLONIAL_STYLES=Object.fromEntries(DUTCH_COLONIAL_FORMS.flatMap(form=>DUTCH_COLONIAL_PALETTES.map(palette=>[
  `dutch_colonial_${form.id}_${palette.id}`,
  {label:`Arquitetura neerlandesa · ${form.label} · ${palette.label}`,wall:palette.wall,roof:palette.roof,accent:palette.accent,trim:palette.trim,roofKind:form.roofKind,motif:'dutch_colonial',dutchForm:form.id,reference:form.reference},
])));
const SERTANEJO_PALETTES=[
  {id:'cal',label:'Cal e barro',wall:0xe4d7bf,roof:0x81503a,accent:0xa65e43,trim:0xf1e5ce},
  {id:'umbu',label:'Verde umbuzeiro',wall:0xb4ad79,roof:0x664b3c,accent:0x556e50,trim:0xe1d0ac},
  {id:'barro',label:'Barro vermelho',wall:0xc58c59,roof:0x754536,accent:0x52717a,trim:0xe5c99b},
  {id:'anil',label:'Azul anil',wall:0x839da0,roof:0x55463d,accent:0x355a76,trim:0xe4d8c1},
  {id:'mandacaru',label:'Amarelo mandacaru',wall:0xd4b45e,roof:0x76503d,accent:0x6a7952,trim:0xefe0bd},
];
const SERTANEJO_FORMS=[
  {id:'taipa',label:'Casa de taipa caiada',roofKind:'gable'},
  {id:'alpendre',label:'Casa sertaneja com alpendre',roofKind:'hip'},
  {id:'fazenda',label:'Casa de fazenda do sertão',roofKind:'gable'},
  {id:'platibanda',label:'Casa com platibanda e telhado oculto',roofKind:'gable',crown:'parapet'},
  {id:'pedra',label:'Casa de pedra do semiárido',roofKind:'hip'},
];
const SERTANEJO_STYLES=Object.fromEntries(SERTANEJO_FORMS.flatMap(form=>SERTANEJO_PALETTES.map(palette=>[
  `sertanejo_${form.id}_${palette.id}`,
  {label:`${form.label} · ${palette.label}`,wall:palette.wall,roof:palette.roof,accent:palette.accent,trim:palette.trim,roofKind:form.roofKind,roofMaterial:form.roofMaterial,crown:form.crown,motif:'sertanejo',sertanejoForm:form.id},
])));

// Amsterdam, Recife and New Amsterdam have distinct architectural presets.
const DUTCH_CONTEXT_STYLES={
  dutch_colonial_amsterdam_gabled:{
    label:'Casa urbana de Amsterdam · empena e duas águas',wall:0x806b59,roof:0x51443c,accent:0x9b775a,trim:0xe1d4bd,
    roofKind:'gable',roofAxis:'z',roofPitch:.58,motif:'dutch_colonial',dutchForm:'context_gable',architectureContext:'amsterdam',
    contextTraits:{preferredFloors:[2,4],lotPattern:'narrow_attached'},
    reference:{place:'Amsterdam',period:'século XVII'},
  },
  dutch_colonial_recife_stepped:{
    label:'Recife luso-batavo · empena escalonada',wall:0x9a7259,roof:0x51433b,accent:0x78553f,trim:0xe1cfb3,
    roofKind:'gable',roofAxis:'z',roofPitch:.58,motif:'dutch_colonial',dutchForm:'stepped',architectureContext:'recife',
    contextTraits:{hybridContext:true,possibleTimberScreens:true,lowRisePossible:true},
    reference:{place:'Recife / Maurícia',period:'século XVII'},
  },
  dutch_colonial_recife_muxarabi:{
    label:'Recife / Maurícia · empena batava e filtro de madeira',wall:0xb59a79,roof:0x55443b,accent:0x76573e,trim:0xe2d2b8,
    roofKind:'gable',roofAxis:'z',roofPitch:.52,motif:'dutch_colonial',dutchForm:'stepped',architectureContext:'recife',facadeScreen:'timber_lattice',
    contextTraits:{hybridContext:true,woodenScreensPossible:true,lowRisePossible:true},
    reference:{place:'Recife / Maurícia',period:'século XVII'},
  },
  portuguese_colonial_recife_four_slope:{
    label:'Recife luso-batavo · casa de quatro águas',wall:0x9c8268,roof:0x655046,accent:0x7a5845,trim:0xe0d0b7,
    roofKind:'hip',roofAxis:'x',roofPitch:.58,motif:'portuguese_colonial',colonialForm:'sobrado',architectureContext:'recife',
    contextTraits:{hybridContext:true,timberScreensPossible:true,lowRisePossible:true},
    reference:{place:'Recife / Maurícia',period:'século XVII'},
  },
  dutch_colonial_new_amsterdam_wood:{
    label:'Nova Amsterdam · casa baixa de madeira',wall:0x987b5e,roof:0x554a41,accent:0x73573e,trim:0xdfcdae,
    roofKind:'gable',roofAxis:'z',roofPitch:.58,motif:'dutch_colonial',dutchForm:'context_gable',architectureContext:'new_amsterdam',facadeMaterial:'wood_siding',
    contextTraits:{preferredFloors:[1,2],detachedLots:true,backYard:true},
    reference:{place:'Nova Amsterdam',period:'século XVII'},
  },
  dutch_colonial_new_amsterdam_brick:{
    label:'Nova Amsterdam · casa baixa de tijolo',wall:0x995d4c,roof:0x51453f,accent:0x77513f,trim:0xe0c9ac,
    roofKind:'gable',roofAxis:'z',roofPitch:.58,motif:'dutch_colonial',dutchForm:'context_gable',architectureContext:'new_amsterdam',facadeMaterial:'brick',
    contextTraits:{preferredFloors:[1,2],detachedLots:true,backYard:true},
    reference:{place:'Nova Amsterdam',period:'século XVII'},
  },
};

export const ARCHITECTURE_CONTEXTS=Object.freeze({
  sao_luis:Object.freeze({label:'São Luís, Maranhão',preferredFloors:Object.freeze([1,3]),forms:Object.freeze(['sobrado','terrea','meia_morada','azulejo','mercantil','pombalino','quinta','barroco','rural','acores'])}),
  amsterdam:Object.freeze({label:'Amsterdam urbana',preferredFloors:Object.freeze([2,4]),styles:Object.freeze(['dutch_colonial_amsterdam_gabled'])}),
  recife:Object.freeze({label:'Recife / Maurícia',preferredFloors:Object.freeze([1,3]),styles:Object.freeze(['dutch_colonial_recife_stepped','dutch_colonial_recife_muxarabi','portuguese_colonial_recife_four_slope'])}),
  new_amsterdam:Object.freeze({label:'Nova Amsterdam',preferredFloors:Object.freeze([1,2]),styles:Object.freeze(['dutch_colonial_new_amsterdam_wood','dutch_colonial_new_amsterdam_brick'])}),
  comparative:Object.freeze({label:'Tipologias comparativas · Caribe',styles:Object.freeze(CARIBBEAN_FORMS.flatMap(form=>CARIBBEAN_PALETTES.map(palette=>`caribe_${form.id}_${palette.id}`)))}),
});

/** Coarse visual neighborhood grouping, measured in world-grid cells. */
export const ARCHITECTURE_DISTRICT_CELL_SIZE=8;
function normalizeArchitectureRegion(value){
 if(typeof value!=='string')return '';
 const normalized=value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');
 return ({sao_luis_maranhao:'sao_luis',sao_luis_ma:'sao_luis',maranhao:'sao_luis',nova_amsterdam:'new_amsterdam'})[normalized]??normalized;
}

/**
 * Assign a regional style to a whole coarse neighborhood. The
 * grouping is a game-layout device, not a claim about historical block sizes.
 * With no explicit region, callers retain their legacy selector.
 */
export function architectureContextFor(type,id,citySeed,x,y,baseContext=null){
 if(baseContext==null)return null;
 const context=typeof baseContext==='string'?{region:baseContext}:{...baseContext};
 if(context.architecture)return context;
 const region=normalizeArchitectureRegion(context.region??context.place??context.architectureContext);
 const profile=ARCHITECTURE_CONTEXTS[region];
 if(!profile)return context;
 const cellX=Math.floor((Number(x)||0)/ARCHITECTURE_DISTRICT_CELL_SIZE),cellY=Math.floor((Number(y)||0)/ARCHITECTURE_DISTRICT_CELL_SIZE),seedValue=Number(citySeed)>>>0;
 const districtSeed=(Math.imul(cellX+101,2246822519)^Math.imul(cellY+211,3266489917)^Math.imul(seedValue+1,2654435761))>>>0;
 const district={region,key:`${region}:${cellX}:${cellY}`,cellX,cellY,seed:districtSeed};
 if(region==='sao_luis')district.formIndex=districtSeed%profile.forms.length;
 else district.style=profile.styles[districtSeed%profile.styles.length];
 return {...context,region,citySeed:seedValue,district};
}
// Adapted from Brutopolis' inherited surnames, individual traits and house-style catalogue.
// Pure data/helpers keep these features usable both in the worker and the UI.
export const TRAIT_LABELS = { diligence: 'Dedicação', empathy: 'Empatia', honesty: 'Honestidade', skepticism: 'Ceticismo', riskTolerance: 'Tolerância a risco', frugality: 'Frugalidade', ambition: 'Ambição', cleanliness: 'Limpeza', patience: 'Paciência', vitality: 'Disposição', openness: 'Abertura' };
export const HOUSE_STYLES = {
  adobe: { label: 'Alvenaria de adobe', wall: 0xd2965a, roof: 0x945c42, roofKind: 'gable' },
  cottage: { label: 'Casa de campo (rótulo genérico)', wall: 0xc8c8c8, roof: 0x626d70, roofKind: 'hip' },
  timber: { label: 'Casa com madeira aparente', wall: 0xa8794d, roof: 0x594736, roofKind: 'gable' },
  hacienda: { label: 'Hacienda', wall: 0xf0e6d2, roof: 0xa7684e, roofKind: 'hip' },
  gingerbread: { label: 'Casa gingerbread', wall: 0xe5b597, roof: 0x3d7776, roofKind: 'gable' },
  island_cottage: { label: 'Casa insular', wall: 0xf1d8ae, roof: 0x986247, roofKind: 'hip' },
  shotgun: { label: 'Casa shotgun', wall: 0xd7a9ae, roof: 0x426c73, roofKind: 'gable' },
  coastal_concrete: { label: 'Casa costeira de concreto', wall: 0xb9d1bf, roof: 0x777d77, roofKind: 'flat', roofMaterial:null },
  chattel_house: { label: 'Casa chattel', wall: 0xe9bd69, roof: 0x527b79, roofKind: 'gable' },
  colonial_veranda: { label: 'Casa com varanda', wall: 0xf0dfbd, roof: 0x9a5b43, roofKind: 'hip' },
  coral_stone: { label: 'Casa coralina', wall: 0xd8c5a2, roof: 0x6c7771, roofKind: 'hip' },
  pastel_cottage: { label: 'Casa insular em tons pastel', wall: 0x9fc8c1, roof: 0x526c79, roofKind: 'gable' },
  veranda_duplex: { label: 'Casa de dois pavimentos com varanda', wall: 0xd9a78d, roof: 0x526b67, roofKind: 'hip' },
  courtyard_house: { label: 'Casa com pátio', wall: 0xe8d7b7, roof: 0x9b684e, roofKind: 'flat', roofMaterial:null },
  stilt_house: { label: 'Casa elevada', wall: 0xd8bb83, roof: 0x496f70, roofKind: 'gable' },
  breezeway_house: { label: 'Casa com passagem ventilada', wall: 0xd2d0ac, roof: 0x65867c, roofKind: 'hip' },
  coral_gable: { label: 'Casa coralina com frontão', wall: 0xe8b5a0, roof: 0x6a7776, roofKind: 'gable' },
  tin_roof_cottage: { label: 'Casa de telhado metálico', wall: 0xe3cfaa, roof: 0x677d80, roofKind: 'gable', roofMaterial:'metal-seam' },
  island_rowhouse: { label: 'Casa insular geminada', wall: 0xc7d1a2, roof: 0x8a5c48, roofKind: 'hip' },
  wraparound_veranda: { label: 'Casa com varanda envolvente', wall: 0xf0d9b2, roof: 0x537b73, roofKind: 'hip' },
  art_deco_island: { label: 'Casa art déco insular', wall: 0xe1c9a7, roof: 0x4f7977, roofKind: 'flat', roofMaterial:null },
  hillside_villa: { label: 'Vila em encosta', wall: 0xe6d4b2, roof: 0x9a674b, roofKind: 'hip' },
  st_lucia_villa: { label: 'Vila de Santa Lúcia', wall: 0xb4d2bd, roof: 0x9a604b, roofKind: 'gable' },
  ...CARIBBEAN_ARCHITECTURE,
  ...PORTUGUESE_COLONIAL_STYLES,
  ...DUTCH_COLONIAL_STYLES,
  ...SERTANEJO_STYLES,
  ...DUTCH_CONTEXT_STYLES,
  courthouse_neoclassical:{label:'Tribunal neoclássico',wall:0xd2c7b2,roof:0x514b43,accent:0x596a70,trim:0xf0e8d9,roofKind:'flat',roofMaterial:null},
  modern: { label: 'Fachada contemporânea', wall: 0xd7dfdb, roof: 0x506054, roofKind: 'flat', roofMaterial:null },
};
export function initializeCharacter(city, citizen) {
  let colorSeed = (Math.imul(citizen.id + 37, 2654435761) ^ city.initialSeed) >>> 0 || 1;
  initializeColors(citizen, () => {
    colorSeed = (Math.imul(colorSeed, 1664525) + 1013904223) >>> 0;
    return colorSeed / 4294967296;
  });
  citizen.traits = Object.freeze(Object.fromEntries(Object.keys(TRAIT_LABELS).map(id => [id, .1 + city.random() * .8])));
  citizen.savingsRate = Math.round((.05 + citizen.traits.frugality * .4) * 100) / 100;
}
export function architectureFor(type, id, citySeed = 0, context = null) {
  if(citySeed&&typeof citySeed==='object'){
    context=citySeed;
    citySeed=context.citySeed??context.seed??0;
  }
  if(typeof context==='string')context={region:context};
  if(context?.architecture&&Object.prototype.hasOwnProperty.call(HOUSE_STYLES,context.architecture))return context.architecture;
  if(type==='courthouse')return 'courthouse_neoclassical';
  const numericId=Number(id)||0,seedValue=Number(citySeed)>>>0;
  const seed=(Math.imul(numericId+29,2246822519)^(seedValue?Math.imul(seedValue+1,3266489917):0))>>>0;
  const paletteSeed=(Math.imul(numericId+19,2654435761)^(seedValue?Math.imul(seedValue+37,1597334677):0))>>>0;
  const rawRegion=context?.region??context?.place??context?.architectureContext;
  const region=normalizeArchitectureRegion(rawRegion);
  if(region==='sao_luis'){
    const forms=ARCHITECTURE_CONTEXTS.sao_luis.forms;
    const district=context?.district?.region===region?context.district:null;
    const form=forms[(district?.formIndex??seed)%forms.length],palette=PORTUGUESE_COLONIAL_PALETTE_IDS[paletteSeed%PORTUGUESE_COLONIAL_PALETTE_IDS.length];
    return `portuguese_colonial_${form}_${palette}`;
  }
  const contextProfile=ARCHITECTURE_CONTEXTS[region];
  if(contextProfile?.styles?.length){
    const districtStyle=context?.district?.region===region?context.district.style:null;
    return contextProfile.styles.includes(districtStyle)?districtStyle:contextProfile.styles[seed%contextProfile.styles.length];
  }
  const familyRoll=seed%20;
  if(familyRoll<11){const form=DUTCH_COLONIAL_FORMS[seed%DUTCH_COLONIAL_FORMS.length],palette=DUTCH_COLONIAL_PALETTES[paletteSeed%DUTCH_COLONIAL_PALETTES.length];return `dutch_colonial_${form.id}_${palette.id}`;}
  if(familyRoll>=18){const form=SERTANEJO_FORMS[(seed>>>4)%SERTANEJO_FORMS.length],palette=SERTANEJO_PALETTES[paletteSeed%SERTANEJO_PALETTES.length];return `sertanejo_${form.id}_${palette.id}`;}
    const forms=type==='luxury_housing'||type==='popular_luxury_housing'?['quinta','barroco','sobrado','azulejo','rural','terrea','acores','mercantil']:
    ['townhall','council_chamber','courthouse','bank'].includes(type)?['pombalino','barroco','sobrado','mercantil']:
    ['residential'].includes(type)?['sobrado','terrea','meia_morada','azulejo','acores','pombalino','quinta','rural','mercantil']:
    ['popular_housing','super_popular_housing'].includes(type)?['sobrado','terrea','azulejo','acores','pombalino','quinta']:
    ['sobrado','mercantil','azulejo','acores','pombalino','rural'];
  const form=forms[seed%forms.length],palette=PORTUGUESE_COLONIAL_PALETTE_IDS[paletteSeed%PORTUGUESE_COLONIAL_PALETTE_IDS.length];
  return `portuguese_colonial_${form}_${palette}`;
}
