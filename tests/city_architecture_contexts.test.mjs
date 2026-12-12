import test from 'node:test';
import assert from 'node:assert/strict';
import {ARCHITECTURE_CONTEXTS,ARCHITECTURE_DISTRICT_CELL_SIZE,architectureContextFor,architectureFor,HOUSE_STYLES} from '../js/city_culture.js';

test('legacy architecture selection stays deterministic without a place context',()=>{
 assert.equal(architectureFor('residential',1,0),'dutch_colonial_gallery_mustard');
 assert.equal(architectureFor('popular_housing',23,42),'sertanejo_alpendre_barro');
 assert.equal(architectureFor('courthouse',98,777),'courthouse_neoclassical');
 assert.equal(architectureFor('luxury_housing',7,9),'sertanejo_pedra_umbu');
 assert.equal(architectureFor('farm',108,2025),'portuguese_colonial_acores_violeta');
});

test('São Luís context selects only local forms and remains seeded',()=>{
 const allowed=new Set(ARCHITECTURE_CONTEXTS.sao_luis.forms.map(form=>`portuguese_colonial_${form}_`));
 const selected=new Set();
 for(let id=1;id<=70;id++){
  const style=architectureFor('residential',id,324,{region:'São Luís, Maranhão'});
  selected.add(style.split('_')[2]);
  assert([...allowed].some(prefix=>style.startsWith(prefix)),style);
  assert.equal(style,HOUSE_STYLES[style]?architectureFor('residential',id,324,{region:'sao_luis'}):null);
 }
 assert(selected.has('rural'),'rural homes must be reachable in the regional selector');
 assert(selected.has('mercantil'),'mercantile mixed-use homes must be reachable in the regional selector');
 assert.equal(architectureFor('residential',23,{region:'sao_luis',citySeed:324}),architectureFor('residential',23,324,{region:'sao_luis'}));
});

test('Dutch-WIC contexts resolve to distinct regional styles',()=>{
 const amsterdam=architectureFor('residential',1,0,{region:'amsterdam'});
 assert.equal(amsterdam,'dutch_colonial_amsterdam_gabled');
 assert.equal(HOUSE_STYLES[amsterdam].architectureContext,'amsterdam');
 const recifeStyles=new Set(Array.from({length:20},(_,id)=>architectureFor('residential',id,77,{region:'Recife'})));
 assert.deepEqual(recifeStyles,new Set(ARCHITECTURE_CONTEXTS.recife.styles));
 const newAmsterdamStyles=new Set(Array.from({length:20},(_,id)=>architectureFor('residential',id,77,{region:'Nova Amsterdam'})));
 assert.deepEqual(newAmsterdamStyles,new Set(ARCHITECTURE_CONTEXTS.new_amsterdam.styles));
 for(const style of recifeStyles)assert.equal(HOUSE_STYLES[style].architectureContext,'recife');
 for(const style of newAmsterdamStyles)assert.equal(HOUSE_STYLES[style].architectureContext,'new_amsterdam');
 assert.equal(HOUSE_STYLES.dutch_colonial_new_amsterdam_wood.facadeMaterial,'wood_siding');
 assert.equal(HOUSE_STYLES.dutch_colonial_new_amsterdam_brick.facadeMaterial,'brick');
});

test('the comparative Caribbean selector exposes named forms',()=>{
 assert(ARCHITECTURE_CONTEXTS.comparative.styles.length>0);
 const chosen=new Set(Array.from({length:60},(_,id)=>architectureFor('residential',id,41,{region:'comparative'})));
 assert(chosen.has('caribe_courtyard_laguna'));
 assert([...chosen].every(style=>style.startsWith('caribe_')&&ARCHITECTURE_CONTEXTS.comparative.styles.includes(style)&&HOUSE_STYLES[style]));
});

test('an explicit existing style identity takes precedence and unknown styles fall back normally',()=>{
 assert.equal(architectureFor('courthouse',8,0,{architecture:'modern'}),'modern');
 assert.equal(architectureFor('residential',8,0,{architecture:'missing'}),architectureFor('residential',8,0));
});

test('district contexts keep one regional form across the same coarse neighborhood',()=>{
 assert.equal(ARCHITECTURE_DISTRICT_CELL_SIZE,8);
 assert.equal(architectureContextFor('residential',1,27,3,4),null);
 const base={region:'sao_luis'},a=architectureContextFor('residential',1,27,3,4,base),b=architectureContextFor('popular_housing',19,27,7,6,base);
 assert.equal(a.district.key,b.district.key);
 assert.equal(a.district.formIndex,b.district.formIndex);
 const first=architectureFor('residential',1,27,a),second=architectureFor('popular_housing',19,27,b);
 assert.equal(first,architectureFor('residential',1,a));
 assert.equal(first.split('_')[2],second.split('_')[2]);
 const otherCell=architectureContextFor('residential',1,27,ARCHITECTURE_DISTRICT_CELL_SIZE,4,base);
 assert.notEqual(a.district.key,otherCell.district.key);
 const amsterdam=architectureContextFor('residential',1,27,3,4,'Amsterdam');
 assert.equal(architectureFor('residential',1,27,amsterdam),'dutch_colonial_amsterdam_gabled');
 const recife=architectureContextFor('residential',1,27,3,4,'Recife');
 assert.equal(architectureFor('residential',1,27,recife),recife.district.style);
});

test('roof material metadata uses supported values and never adds tile texture to flat roofs',()=>{
 const allowed=new Set(['clay-tile','metal-seam','slate','wood-shingle','thatch']);
 for(const [id,style] of Object.entries(HOUSE_STYLES)){
  if(style.roofMaterial!==undefined&&style.roofMaterial!==null)assert(allowed.has(style.roofMaterial),`${id}: ${style.roofMaterial}`);
  if(style.roofKind==='flat')assert.notEqual(style.roofMaterial,'clay-tile',id);
 }
 for(const palette of ['laguna','goiaba','manga','hibisco','menta'])assert.equal(HOUSE_STYLES[`caribe_tin_${palette}`].roofMaterial,'metal-seam');
 for(const palette of ['cal','ocre','verde','rosa','amarelo','azul','terracota','violeta','cal_cobalto','cal_terracota'])assert.equal(HOUSE_STYLES[`portuguese_colonial_pombalino_${palette}`].roofMaterial,'clay-tile');
 assert.equal(HOUSE_STYLES['sertanejo_platibanda_cal'].roofKind,'gable');
 assert.equal(HOUSE_STYLES['sertanejo_platibanda_cal'].crown,'parapet');
});

test('island forms have named styles and roof types',()=>{
 for(const style of Object.values(HOUSE_STYLES).filter(value=>value.motif&&['gingerbread','chattel','shotgun','stilt','coral','breeze','colonial','art_deco','courtyard','tin'].includes(value.motif)))
  assert(style.label&&style.roofKind);
 assert.equal(HOUSE_STYLES['caribe_tin_laguna'].roofMaterial,'metal-seam');
});
