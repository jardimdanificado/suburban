import test from 'node:test';
import assert from 'node:assert/strict';
import {makePartyName,makeMergedPartyName,partyNameAgenda} from '../js/city_party_names.js';
const seeded=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const vectors=[{economy:-.8,liberty:.9,green:.8},{economy:.8,liberty:-.8,green:.2},{economy:0,liberty:0,green:.5}];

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
