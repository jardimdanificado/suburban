import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';

test('lexical lookup conjugates only the requested catalogued verb candidates',async()=>{
  const hook=registerHooks({load(url,context,next){
    const result=next(url,context);
    if(!url.endsWith('/js/vocabulario.js'))return result;
    const source='const __testVerbCandidates=new Set();\n'+String(result.source).replace('function formasVerbo(lemma,tempo){','function formasVerbo(lemma,tempo){__testVerbCandidates.add(lemma);')+'\nexport {__testVerbCandidates};';
    return {...result,source};
  }});
  let words;try{words=await import('../js/vocabulario.js');}finally{hook.deregister();}
  const {classificarPalavraCompleta:c,__testVerbCandidates:candidates}=words;
  const house=c('casa'),before=[...candidates];
  const regular=c('falar'),after=[...candidates];
  const compound=c('repor'),unknown=c('inventazir');
  const result={house,before,regular,after,compound,unknown,candidates:[...candidates]};
  assert.equal(result.before.length,0,'a noun must not conjugate the entire vocabulary');
  assert.deepEqual(result.after,['falar']);
  assert(result.candidates.every(word=>word==='falar'||word==='pôr'));
  assert.deepEqual(result.house.classes,['substantivo']);
  assert.equal(result.house.genero,'feminino');
  assert.deepEqual(result.regular.classes,['verbo']);
  assert.equal(result.regular.confianca,.95);
  assert.deepEqual(result.compound.classes,['verbo','substantivo']);
  assert.deepEqual(result.unknown.classes,['verbo']);
  assert.equal(result.unknown.confianca,.62);
});

test('short irregulars and classifier precedence retain the existing results',async()=>{
  const {classificarPalavraCompleta:c}=await import('../js/vocabulario.js');
  for(const word of ['ser','ir','pôr']){const info=c(word);assert.deepEqual(info.classes,['verbo']);assert.equal(info.confianca,.95);}
  assert.deepEqual(c('por').classes,['preposição','substantivo']);
  assert.deepEqual(c('compor').classes,['substantivo']);
  assert.deepEqual(c('conter').classes,['verbo']);
  assert.equal(c('conter').confianca,.62);
  assert.deepEqual(c('pálido').classes,['particípio','adjetivo','substantivo']);
  assert.equal(c('pálido').confianca,.58);
  assert.deepEqual(c('falar-xyz').classes,['verbo','palavra composta']);
  assert(Object.isFrozen(c('repor')));
  assert(Object.isFrozen(c('repor').classes));
});
