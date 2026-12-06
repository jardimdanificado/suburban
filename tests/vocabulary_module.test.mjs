import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

test('simulation and public language APIs share one vocabulary module',()=>{
  // Keep the debugger outside the test runner and inspect evaluated modules,
  // including imports reached through the circular language dependency graph.
  const probe=`
    import {Session} from 'node:inspector';
    const session=new Session(),urls=new Set();session.connect();
    session.on('Debugger.scriptParsed',({params:{url}})=>{
      if(/\\/js\\/vocabulario\\.js(?:\\?|$)/u.test(url))urls.add(url);
    });
    await new Promise((resolve,reject)=>session.post('Debugger.enable',error=>error?reject(error):resolve()));
    await import(${JSON.stringify(new URL('../js/city_simulation.js',import.meta.url).href)});
    const grammar=await import(${JSON.stringify(new URL('../js/gerador_frases.js',import.meta.url).href)});
    const vocabulary=await import(${JSON.stringify(new URL('../js/vocabulario.js',import.meta.url).href)});
    session.disconnect();
    const names=['gerarFrase','gerarFraseTematica','gerarTituloTematico','gerarSloganPartidario','gerarDialogoTematico'];
    console.log(JSON.stringify({urls:[...urls],shared:names.every(name=>grammar[name]===vocabulary[name])}));
  `;
  const result=JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',probe],{encoding:'utf8'}));
  assert.deepEqual(result.urls,[new URL('../js/vocabulario.js',import.meta.url).href]);
  assert.equal(result.shared,true);
});

test('scene membership shares the normalized catalogue without changing exact matches',async()=>{
  const {vocabulario,palavraNormalizadaNoCatalogo}=await import('../js/vocabulario.js');
  const previous=new Set(vocabulario.palavras.map(word=>String(word).toLocaleLowerCase('pt-BR')));
  for(const word of previous){
    assert.equal(word,word.normalize('NFC').trim());
    assert.equal(palavraNormalizadaNoCatalogo(word),true,word);
  }
  for(const word of ['cidadão','cidadãos','cidadães','órgãos','ÓRGÃOS','órgãos ','órgãos','',null,'palavra-inexistente-918273']){
    assert.equal(palavraNormalizadaNoCatalogo(word),previous.has(word),String(word));
  }
});
