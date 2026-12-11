import test from 'node:test';
import assert from 'node:assert/strict';
import {makePartyName,makeMergedPartyName,partyNameAgenda,PARTY_ORGANIZATIONS,POLITICAL_WORDS} from '../js/city_party_names.js';
import {vocabulario,palavrasPorVertentePolitica} from '../js/vocabulario.js';
const seeded=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const vectors=[{economy:-.8,liberty:.9,green:.8},{economy:.8,liberty:-.8,green:.2},{economy:0,liberty:0,green:.5}];
const scripted=values=>{let index=0;return ()=>{assert(index<values.length,'Unexpected extra random draw');return values[index++];};};
const dictionaryDraw=word=>{
  const index=vocabulario.palavras.indexOf(word);assert(index>=0,`${word} must exist in the full catalogue`);
  return (index+.5)/vocabulario.palavras.length;
};

test('generic party flavors reach distant dictionary ranges without a curated whitelist',()=>{
  const organization=(PARTY_ORGANIZATIONS.findIndex(([name])=>name==='Frente')+.5)/PARTY_ORGANIZATIONS.length;
  for(const word of ['abacate','camafeu','girino','murmúrio','quartzo','zircão']){
    const random=scripted([organization,.1,0,.95,dictionaryDraw(word)]);
    const result=makePartyName({random},vectors[2],[],1);
    const expected=word[0].toLocaleUpperCase('pt-BR')+word.slice(1);
    assert.equal(result.nameFlavor,expected);
    assert(result.name.startsWith('Frente '));assert(result.name.endsWith(` ${expected}`),result.name);
  }
});

test('dictionary nouns keep their identity while known political qualifiers agree with feminine organizations',()=>{
  const organization=(PARTY_ORGANIZATIONS.findIndex(([name])=>name==='Frente')+.5)/PARTY_ORGANIZATIONS.length;
  const qualifier=makePartyName({random:scripted([organization,.1,0,.95,dictionaryDraw('renovador')])},vectors[2],[],1);
  assert.equal(qualifier.nameFlavor,'Renovadora');
  const position='Esquerda radical',words=palavrasPorVertentePolitica(position).filter(word=>/^[\p{L}]{4,20}$/u.test(word));
  for(const [word,expected]of [['trotskismo','Trotskismo'],['revolucionário','Revolucionária']]){
    const index=words.indexOf(word);assert(index>=0);
    const result=makePartyName({random:scripted([organization,.1,0,0,(index+.5)/words.length])},vectors[0],[],1);
    assert.equal(result.nameFlavor,expected);assert(result.name.endsWith(` ${expected}`),result.name);
  }
});

test('doctrine names enter as noun complements without changing the sampled word',()=>{
  const position='Esquerda radical',words=palavrasPorVertentePolitica(position).filter(word=>/^[\p{L}]{4,20}$/u.test(word));
  for(const organizationName of ['Partido','Frente']){
    const organization=(PARTY_ORGANIZATIONS.findIndex(([name])=>name===organizationName)+.5)/PARTY_ORGANIZATIONS.length;
    const index=words.indexOf('trotskismo');assert(index>=0);
    const result=makePartyName({random:scripted([organization,.1,0,0,(index+.5)/words.length])},vectors[0],[],1);
    assert.equal(result.nameFlavor,'Trotskismo');
    assert.match(result.name,/ do Trotskismo$/u);
    assert(result.name.startsWith(organizationName+' '));
    assert(!result.short.includes('D'),'articles do not become acronym letters');
  }
});

test('full dictionary sampling excludes explicit electrical terms without reducing other vocabulary',()=>{
  for(const word of ['eletricidade','eletromotor','dínamo','voltímetro','amperímetro','transístor','capacitor','galvanômetro','eletrão']){
    const result=makePartyName({random:scripted([0,.1,0,.95,dictionaryDraw(word),dictionaryDraw('quartzo')])},vectors[2],[],1);
    assert.equal(result.nameFlavor,'Quartzo');
  }
});

test('exhausted acronym collisions can distinguish parties with a full dictionary word',()=>{
  const core=`${PARTY_ORGANIZATIONS[0][0]} ${POLITICAL_WORDS.common[0]}`;
  const repeatedAttempt=[0,0,.99,.99,.99];
  const random=scripted([...Array.from({length:64},()=>repeatedAttempt).flat(),dictionaryDraw('quartzo')]);
  const result=makePartyName({random},vectors[2],[{name:core,short:'PP'}],2);
  assert.equal(result.name,`${core} Quartzo`);assert.equal(result.nameFlavor,'Quartzo');
  assert.equal(result.short,'PPQ');
});

test('party names compose political language deterministically across the spectrum',()=>{
  for(const ideology of vectors){
    const names=new Set();
    for(let seed=0;seed<3000;seed++){
      const name=makePartyName({random:seeded(seed*977)},ideology,[],1);
      assert.deepEqual(name,makePartyName({random:seeded(seed*977)},ideology,[],1));
      assert.match(name.short,/^[\p{Lu}\d]+$/u);assert.equal(name.nameVersion,3);
      assert.deepEqual(name.nameAgenda,partyNameAgenda(name.name));assert.equal(Object.hasOwn(name,'number'),false);
      assert.doesNotMatch(name.name,/\b(?:undefined|null|NaN)\b|eletric|elétric|Energia Limpa|do Raio|\s{2}/iu);
      if(ideology.liberty>.3)assert.doesNotMatch(name.name,/(?<![\p{L}])(?:Fascista|Stalinista|Maoista|Opressor)(?![\p{L}])/iu);
      if(ideology.economy<0)assert.doesNotMatch(name.name,/Anarcocapitalista/u);
      names.add(name.name);
    }
    assert(names.size>1800,`${JSON.stringify(ideology)}: ${names.size}`);
  }
});

test('feminine organizations and inherited cores retain agreement across every adjective word',()=>{
  const parent={name:'Frente Popular Democrática',nameCore:'Frente Popular Democrática'};
  for(let seed=0;seed<1200;seed++){
    const name=makePartyName({random:seeded(seed*977)},vectors[0],[],1,{parentParty:parent});
    assert.equal(name.nameCore,parent.nameCore);assert(name.name.startsWith(parent.nameCore+' '));
    assert.doesNotMatch(name.name,/(?<![\p{L}])(?:comunitário|municipalista popular democrático|participativo|solidário|operário|cívico|agrário|autogestionário|renovador|guardião|camponês)(?![\p{L}])/iu);
    assert.doesNotMatch(name.name,/\bPopular .+ Popular\b/iu);
  }
});

test('constant randomness and acronym collisions never duplicate registered identities',()=>{
  const parties=[];
  for(let id=1;id<=160;id++){
    const name=makePartyName({random:()=>0},vectors[2],parties,id);
    assert(!parties.some(p=>p.name===name.name||p.short===name.short),name.name);parties.push(name);
  }
  const first={name:'Partido Popular'},second={name:'Frente Cívica'},merged=[];
  for(let id=0;id<25;id++){
    const name=makeMergedPartyName({random:()=>0},first,second,merged);
    assert(name.name.includes(first.name)&&name.name.includes(second.name));
    assert.match(name.name,/da Frente Cívica e do Partido Popular/u);
    assert(!merged.some(p=>p.name===name.name||p.short===name.short));merged.push(name);
  }
});

test('ideological compatibility includes feminine and multiword qualifiers on inherited names',()=>{
  const parent={name:'Frente Municipal',nameCore:'Frente Municipal'};
  for(const liberty of [-.9,.9])for(const economy of [-.95,.95])for(let seed=0;seed<1600;seed++){
    const name=makePartyName({random:seeded(seed*977)},{economy,liberty,green:.5},[],1,{parentParty:parent}).name;
    if(liberty>.3)assert.doesNotMatch(name,/(?<![\p{L}])(?:Fascista|Stalinista|Maoista|Opressor(?:a)?)(?![\p{L}])/iu);
    else assert.doesNotMatch(name,/(?<![\p{L}])(?:Anarquista|Libertári[oa]|Autonomista|Autogestionári[oa]|Anarcocapitalista)(?![\p{L}])/iu);
  }
});
