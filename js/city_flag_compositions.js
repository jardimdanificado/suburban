// Compositions pair a field family with a focal symbol and a reading order.
// Coordinates are flag-relative; lettering never shares a symbol's rectangle.
const title={x:.06,y:.04,w:.88,h:.18};
const motto={x:.06,y:.74,w:.88,h:.22,panel:'band'};
const slot=(x,y,w,h,mount,extra={})=>({x,y,w,h,...(mount?{mount}:{}),...extra});
const label=(x,y,w,h,align='center',panel)=>({x,y,w,h,align,...(panel?{panel}:{})});

export const FLAG_COMPOSITIONS=Object.freeze([
 {id:'selo-com-legenda',label:'Selo com legenda',families:['seal'],slots:[slot(.35,.28,.3,.42,undefined,{fieldIndex:2})],boxes:[title,motto]},
 {id:'brasao-e-divisa',label:'Brasão e divisa',families:['formal','horizontal'],slots:[slot(.34,.08,.32,.42,'shield')],boxes:[label(.06,.55,.88,.14),motto]},
 {id:'medalhao-e-listel',label:'Medalhão e listel',families:['formal','radial'],slots:[slot(.33,.25,.34,.44,'disc')],boxes:[title,motto]},
 {id:'losango-com-legenda',label:'Losango com legenda',families:['formal','diagonal'],slots:[slot(.32,.24,.36,.46,'lozenge')],boxes:[title,motto]},
 {id:'cantao-e-identidade',label:'Cantão e identidade',families:['hoist'],slots:[slot(.055,.25,.27,.48,'shield')],boxes:[label(.39,.12,.55,.3,'left','band'),label(.39,.54,.55,.36,'left','band')]},
 {id:'identidade-e-cantao',label:'Identidade e cantão',families:['fly'],slots:[slot(.675,.25,.27,.48,'shield')],boxes:[label(.06,.12,.55,.3,'right','band'),label(.06,.54,.55,.36,'right','band')]},
 {id:'chefe-e-selo',label:'Chefe e selo',families:['chief','horizontal'],slots:[slot(.34,.3,.32,.4,'hexagon')],boxes:[title,motto]},
 {id:'selo-sobre-base',label:'Selo sobre base',families:['base'],slots:[slot(.3,.08,.4,.54,'disc')],boxes:[label(.06,.74,.88,.22,'center','band')]},
 {id:'emblema-e-numero',label:'Emblema e número',families:['hoist','formal'],numbers:true,slots:[slot(.06,.18,.36,.64,'hexagon')],boxes:[label(.5,.08,.44,.26,'left','band'),label(.58,.46,.28,.46,'center','band')]},
 {id:'dupla-com-divisa',label:'Dupla com divisa',families:['formal','horizontal','diagonal'],slots:[slot(.1,.25,.28,.42,'disc'),slot(.62,.25,.28,.42,'disc')],boxes:[title,motto]},
 {id:'simbolo-e-contraponto',label:'Símbolo e contraponto',families:['hoist','fly','formal'],slots:[slot(.08,.12,.32,.48,'shield'),slot(.68,.25,.2,.3,'disc')],boxes:[label(.46,.06,.48,.17,'left','band'),label(.06,.7,.88,.26,'center','band')]},
 {id:'selo-com-guardas',label:'Selo com guardas',families:['formal','radial','seal'],slots:[slot(.36,.24,.28,.44,'shield'),slot(.1,.34,.17,.25,'disc',{repeatGroup:'guardas',detailGroup:'guardas'}),slot(.73,.34,.17,.25,'disc',{repeatGroup:'guardas',detailGroup:'guardas'})],boxes:[title,motto]},
 {id:'coroa-de-simbolos',label:'Coroa de símbolos',families:['formal','chief','radial'],slots:[slot(.16,.13,.18,.28,undefined,{repeatGroup:'coroa',detailGroup:'coroa'}),slot(.41,.06,.18,.39,undefined,{repeatGroup:'coroa',detailGroup:'coroa'}),slot(.66,.13,.18,.28,undefined,{repeatGroup:'coroa',detailGroup:'coroa'})],boxes:[label(.06,.49,.88,.17,'center','band'),motto]},
 {id:'quarteto-com-divisa',label:'Quarteto com divisa',families:['formal','horizontal'],slots:Array.from({length:4},(_,i)=>slot(.1+i*.21,.09,.17,.3,undefined,{repeatGroup:'quarteto',detailGroup:'quarteto'})),boxes:[label(.06,.48,.88,.18,'center','band'),motto]},
 {id:'paisagem-assinada',label:'Paisagem assinada',families:['landscape'],slots:[slot(.06,.055,.18,.27,'disc')],boxes:[label(.3,.055,.64,.24,'right','band'),label(.06,.77,.88,.19,'center','band')]},
 {id:'lema-central',label:'Lema central',families:['typographic'],slots:[],boxes:[label(.08,.14,.84,.3,'center','band'),label(.08,.57,.84,.25,'center','band')]}
].map(composition=>Object.freeze({...composition,families:Object.freeze(composition.families),slots:Object.freeze(composition.slots.map(Object.freeze)),boxes:Object.freeze(composition.boxes.map(Object.freeze))})));

const variants=[
 {id:'nome-lema',kinds:['name','phrase']},
 {id:'nome-numero',kinds:['name','number']},
 {id:'nome',kinds:['name']},
 {id:'lema',kinds:['phrase']},
 {id:'numero',kinds:['number']},
 {id:'sem-texto',kinds:[]}
];

export const FLAG_COMPOSITION_LAYOUTS=Object.freeze(FLAG_COMPOSITIONS.flatMap(composition=>variants.filter(variant=>{
 if(composition.numbers)return variant.id==='nome-numero';
 return variant.kinds.length<=composition.boxes.length&&(composition.slots.length||variant.kinds.length);
}).map(variant=>Object.freeze({
 id:`composicao-${composition.id}-${variant.id}`,compositionId:composition.id,compositionLabel:composition.label,
 families:composition.families,count:composition.slots.length,arrangement:composition.id,textLayout:`composicao-${composition.id}-${variant.id}`,
 slots:composition.slots,iconArea:Object.freeze({x:0,y:0,w:1,h:1}),
 textBoxes:Object.freeze(variant.kinds.map((kind,index)=>Object.freeze({...composition.boxes[index],kind})))
}))));

/** Prefer a quiet area that belongs to the field's geometry. */
export function flagCompositionFamilies(style){
 if(/shield-field|roundel-fimbriated|oval-cartouche|hexagon-medallion|octagon-medallion|arched-panel|stepped-frame|laurel-wreath/.test(style))return ['seal'];
 if(/river|hills|valley|bridge|mountain|waves-sun|rising-sun|sunrise/.test(style))return ['landscape'];
 if(/chief|triangle-top|pile-top|sawtooth-top|top-bar/.test(style))return ['chief'];
 if(/base|triangle-bottom|pile-bottom|sawtooth-bottom|bottom-bar/.test(style))return ['base'];
 if(/fly|right|pale-right/.test(style))return ['fly'];
 if(/hoist|canton|left|pale-left|chevron/.test(style))return ['hoist'];
 if(/circle|disc|star|sun|rose|radiating|gyronny/.test(style))return ['radial'];
 if(/diagonal|diamond|saltire/.test(style))return ['diagonal'];
 if(/horizontal|fess|triband|wave|quartered/.test(style))return ['horizontal'];
 return ['formal'];
}
