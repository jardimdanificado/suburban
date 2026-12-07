import test from 'node:test';
import assert from 'node:assert/strict';
import {CityGovernment} from '../js/city_government.js';

function government(texts){
  const flag={layoutId:'test-layout',backgroundStyle:'cross',paletteVersion:3,detailVersion:1,background:'#17244b',foreground:'#f5e9bf',colors:['#17244b','#f5e9bf','#ffffff','#ffffff'],emblems:[{skin:'favorite-glyph:42',x:.3,y:.2,w:.4,h:.6}],texts:texts.map((text,index)=>({x:.04,y:index?.895:.015,w:.92,h:.09,...text}))};
  const city={minute:0,life:{cityName(){throw Error('Existing municipal name must survive.');}},random(){throw Error('Existing composition must survive.');},municipalIdentity:{name:'Nova Aurora',slogan:'Por uma cidade com saúde e educação para todos',flag,history:[{type:'cityFlag'}]}};
  const gov=Object.create(CityGovernment.prototype);gov.city=city;return gov;
}

test('municipal linked text keeps the complete slogan and follows official identity changes',()=>{
  const gov=government([{kind:'name',source:'name',value:'Nome antigo'},{kind:'phrase',source:'slogan',value:'Slogan antigo'}]);
  let identity=gov.ensureMunicipalIdentity();
  assert.deepEqual(identity.flag.texts.map(text=>text.value),['Nova Aurora','Por uma cidade com saúde e educação para todos']);
  identity.name='Vila do Mar';identity.slogan='  Um futuro com trabalho e dignidade para todos  ';
  identity=gov.ensureMunicipalIdentity();
  assert.deepEqual(identity.flag.texts.map(text=>text.value),['Vila do Mar','Um futuro com trabalho e dignidade para todos']);
  assert.deepEqual(gov.ensureMunicipalIdentity().flag.texts,identity.flag.texts);
});

test('authored municipal lettering survives repeated normalization, renames, and slogan changes',()=>{
  const authored=[{kind:'custom',value:'Nossa história continua'},{kind:'phrase',source:null,value:'Texto escolhido pela Câmara'},{kind:'name',source:null,value:'Fundada em 1920'}];
  const gov=government(authored),identity=gov.ensureMunicipalIdentity();
  identity.name='Vila Antiga';identity.slogan='Outro slogan oficial';
  gov.ensureMunicipalIdentity();gov.ensureMunicipalIdentity();
  assert.deepEqual(identity.flag.texts.map(({kind,source,value})=>({kind,...(source!==undefined?{source}:{}),value})),authored);
  assert(Object.isFrozen(identity.flag.texts));assert(identity.flag.texts.every(Object.isFrozen));
});

test('legacy municipal links preserve metadata when generated values become empty or equal',()=>{
  const gov=government([{kind:'name',value:'Nome antigo'},{kind:'number',value:'17'},{kind:'name-number',value:'Sigla 17'},{kind:'phrase',value:'Slogan antigo'},{kind:'custom',value:'Nova Aurora'}]);
  const identity=gov.ensureMunicipalIdentity();
  assert.deepEqual(identity.flag.texts.map(text=>text.value),['Nova Aurora','Nova Aurora','Nova Aurora','Por uma cidade com saúde e educação para todos','Nova Aurora']);
  identity.slogan='';gov.ensureMunicipalIdentity();
  assert.deepEqual(identity.flag.texts.map(text=>text.value),['Nova Aurora','Nova Aurora','Nova Aurora','','Nova Aurora']);
  assert.deepEqual(identity.flag.texts.map(text=>text.kind),['name','number','name-number','phrase','custom']);
});

test('equal municipal name and slogan retain independent links when either changes later',()=>{
  const gov=government([{kind:'name',source:'name',value:'Nome antigo'},{kind:'phrase',source:'slogan',value:'Slogan antigo'}]),identity=gov.city.municipalIdentity;
  identity.name='Nova Aurora';identity.slogan='Nova Aurora';gov.ensureMunicipalIdentity();
  assert.deepEqual(identity.flag.texts.map(({source,value})=>({source,value})),[{source:'name',value:'Nova Aurora'},{source:'slogan',value:'Nova Aurora'}]);
  identity.name='Vila do Mar';identity.slogan='Nossa história continua';gov.ensureMunicipalIdentity();
  assert.deepEqual(identity.flag.texts.map(({source,value})=>({source,value})),[{source:'name',value:'Vila do Mar'},{source:'slogan',value:'Nossa história continua'}]);
  identity.slogan='';gov.ensureMunicipalIdentity();identity.slogan='Um novo capítulo para todos';gov.ensureMunicipalIdentity();
  assert.equal(identity.flag.texts[1].value,'Um novo capítulo para todos');assert.equal(identity.flag.texts[1].source,'slogan');
});

test('legacy municipal word tokens become recognizable names and follow later renames',()=>{
  const gov=government([{kind:'word',value:'para'}]),identity=gov.ensureMunicipalIdentity();
  assert.equal(identity.flag.texts[0].value,'Nova Aurora');
  identity.name='Vila do Mar';gov.ensureMunicipalIdentity();assert.equal(identity.flag.texts[0].value,'Vila do Mar');
});

test('party number updates preserve authored values even when legacy kinds look linked',()=>{
  const gov=government([]),party={id:1,active:true,number:3,name:'União Popular',short:'UP',flag:{texts:[{kind:'number',source:null,value:'1920'},{kind:'custom',value:'17'},{kind:'number',source:'number',value:'3'}]}};
  gov.parties=[party];gov.randomAvailablePartyNumber=()=>28;gov.assignPartyNumbers();
  assert.equal(party.number,28);
  assert.deepEqual(party.flag.texts.map(text=>text.value),['1920','17','28']);
});

test('party organization preserves authored lettering while refreshing linked identity',()=>{
  const gov=government([]),party=(id,texts)=>({id,active:false,nameVersion:3,name:'União Popular',short:'UP',number:28,slogan:'Slogan partidário antigo',flag:{...government(texts).city.municipalIdentity.flag}});
  gov.parties=[
    party(1,[{kind:'phrase',source:null,value:'Nossa história continua'},{kind:'custom',value:'Fundado em 1920'}]),
    party(2,[{kind:'phrase',source:'slogan',value:'Slogan partidário antigo'},{kind:'name',source:'name',value:'Nome antigo'}]),
    party(3,[{kind:'number',source:'number',value:'17'},{kind:'word',value:''}]),
    party(4,[{kind:'custom',source:null,value:'UP'},{kind:'custom',source:null,value:'UP'}])
  ];gov.city.citizens=[];gov.membershipModelVersion=1;gov.membershipSeeded=true;
  gov.ensureSecretariatState=()=>{};gov.migrateInitialPartySpectrum=()=>{};gov.assignPartyNumbers=()=>{};gov.fillParties=()=>{};gov.liquidateEmptyParties=()=>{};gov.standing={refresh(){}};
  gov.organize();
  assert(gov.parties.every(party=>party.slogan===undefined),'organization keeps the existing removal of party-owned slogans');
  assert.deepEqual(gov.parties.map(party=>party.flag.texts.map(text=>text.value)),[['Nossa história continua','Fundado em 1920'],['UP'],['28','UP'],['UP','UP']]);
});

test('long official slogans resize saved text boxes without losing words or overlapping emblems',()=>{
  const slogan='Uma cidade com saúde, educação, trabalho e dignidade para todas as nossas famílias.';
  const gov=government([{kind:'phrase',source:'slogan',value:'Frase antiga',x:.04,y:.015,w:.92,h:.09}]);
  const identity=gov.city.municipalIdentity,colors=identity.flag.colors,skins=identity.flag.emblems.map(emblem=>emblem.skin);identity.slogan=slogan;
  gov.ensureMunicipalIdentity();const flag=identity.flag,text=flag.texts[0];
  assert.equal(text.value,slogan);assert(text.h>.09,'a full sentence needs more than the legacy single line');
  assert(text.x>=0&&text.y>=0&&text.x+text.w<=1&&text.y+text.h<=1);
  for(const emblem of flag.emblems)assert(text.x+text.w<=emblem.x||emblem.x+emblem.w<=text.x||text.y+text.h<=emblem.y||emblem.y+emblem.h<=text.y,'lettering must have space apart from emblems');
  assert.equal(flag.colors,colors);assert.deepEqual(flag.emblems.map(emblem=>emblem.skin),skins);
  assert.deepEqual(gov.ensureMunicipalIdentity().flag,flag,'repeated normalization must keep the same fitted composition');
});
