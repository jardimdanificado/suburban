import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CATEGORIAS_COMERCIAIS,
  gerarAnuncioComercial,
  gerarChamadaComercial,
  gerarSloganComercial,
} from '../js/gerador_comercial.js';
import * as fachada from '../js/gerador_frases.js';
import {vocabulario} from '../js/vocabulario.js';

function semente(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

test('anúncios preservam nome, estabelecimento e valor em centavos', () => {
  for (let seed = 1; seed <= 250; seed++) {
    const texto = gerarAnuncioComercial({
      produto: {id: 'marmita', nome: 'Marmita da Dona Ana'},
      preco: 1290,
      estabelecimento: 'Cozinha São José',
      random: semente(seed),
    });
    assert(texto.includes('Marmita da Dona Ana'), texto);
    assert(texto.includes('Cozinha São José'), texto);
    assert(texto.includes('R$ 12,90'), texto);
    assert(!/undefined|null|NaN|\[object Object\]/u.test(texto), texto);
    assert(!/promoção|desconto|entrega|frete|garantid|melhor preço|só hoje|fresquinh/iu.test(texto), texto);
  }
  assert.match(gerarAnuncioComercial({produto: 'Amostra', preco: 0, random: () => 0}), /R\$ 0,00/u);
  assert.match(gerarAnuncioComercial({produto: 'Máquina', preco: 1234567, random: () => 0}), /R\$ 12\.345,67/u);
});

test('contextos comerciais separam refeição, obra, vestuário e leitura', () => {
  const produtos = [
    {id: 'marmita', nome: 'Marmita completa', esperado: /refeiç|mesa|comer|almoç|pausa|fome|barriga|comida/iu, proibido: /obra|vestir|leitura|despensa/iu},
    {id: 'tijolos', nome: 'Tijolos', esperado: /obra|reforma|materiais|projeto|construç|medid|medir|parede/iu, proibido: /sabor|refeiç|vestir|leitura/iu},
    {id: 'roupas', nome: 'Roupas', esperado: /estilo|visual|vestir|guarda-roupa|combina|espelho/iu, proibido: /obra|refeiç|leitura/iu},
    {id: 'livros', nome: 'Livros', esperado: /leitura|ler|ideias|história|página|curiosidade|assuntos|descobertas/iu, proibido: /obra|refeiç|vestir/iu},
  ];
  for (const produto of produtos) {
    for (let seed = 1; seed <= 150; seed++) {
      for (const gerar of [gerarAnuncioComercial, gerarChamadaComercial, gerarSloganComercial]) {
        const texto = gerar({produto, preco: 850, random: semente(seed * 491)});
        assert(texto.includes(produto.nome), texto);
        assert.match(texto, produto.esperado);
        assert.doesNotMatch(texto, produto.proibido);
        assert.doesNotMatch(texto, /(?:Tijolos|Roupas|Livros) (?:é|está|combina|serve)\b/u);
      }
    }
  }
});

test('categoria explícita atende produtos novos; desconhecidos usam contexto genérico', () => {
  const produto = {nome: 'Coleção Aurora', categoria: 'moda'};
  assert.match(gerarSloganComercial({produto, random: () => 0}), /roupa|estilo|combinaç/iu);
  assert.match(gerarSloganComercial({produto: 'Protótipo X', random: () => 0}), /escolha|possibilidades/iu);
  assert.match(gerarSloganComercial({produto: 'Café', random: () => 0}), /café|conversa|encontros/iu);
  for (const categoria of CATEGORIAS_COMERCIAIS) {
    assert(gerarChamadaComercial({produto: 'Produto de teste', categoria, random: semente(42)}));
  }
});

test('geradores são determinísticos, variados e acessíveis pela API pública', () => {
  for (const gerar of [gerarAnuncioComercial, gerarChamadaComercial, gerarSloganComercial]) {
    const opcoes = {produto: {id: 'bicicleta', nome: 'Bicicleta Horizonte'}, preco: 14000};
    assert.equal(gerar({...opcoes, random: semente(1234)}), gerar({...opcoes, random: semente(1234)}));
    const textos = new Set(Array.from({length: 400}, (_, seed) => gerar({...opcoes, random: semente(seed * 977)})));
    assert(textos.size >= (gerar === gerarAnuncioComercial ? 8 : 4), `${gerar.name}: ${textos.size}`);
    assert.equal(fachada[gerar.name], gerar);
    assert.equal(vocabulario[gerar.name], gerar);
  }
});

test('a oferta começa pelo produto e usa uma frase inteira em vez de fragmentos abstratos', () => {
  const produtos = [
    {id:'pao',nome:'Pão (porção de 3 unidades)'},
    {id:'cafe',nome:'As Três Marias'},
    {id:'tijolos',nome:'Tijolos da Praça'},
    {id:'roupas',nome:'Roupas da Ana'},
  ];
  for(const produto of produtos)for(let i=0;i<8;i++){
    const opcoes={produto,preco:1290,random:()=>i/8},anuncio=gerarAnuncioComercial(opcoes);
    assert(anuncio.startsWith(`${produto.nome} por R$ 12,90. `),anuncio);
    for(const gerar of [gerarAnuncioComercial,gerarChamadaComercial,gerarSloganComercial]){
      const value=gerar(opcoes);
      assert.doesNotMatch(value,/novas possibilidades|em primeiro plano|uma opção para|planeje suas escolhas|um convite para|explore suas/iu);
      assert.doesNotMatch(value,/undefined|null|\s{2}|[.!?][.!?]/u);
      assert.match(value,/[.!?]$/u);
    }
  }
});

test('entrada incompleta e preços inválidos falham sem inventar oferta', () => {
  for (const gerar of [gerarAnuncioComercial, gerarChamadaComercial, gerarSloganComercial]) {
    assert.throws(() => gerar({preco: 100}), /nome do produto/u);
    assert.throws(() => gerar({produto: {nome: '   '}, preco: 100}), TypeError);
    assert.throws(() => gerar({produto: 'Nome', preco: 100, categoria: 'inexistente'}), RangeError);
    assert.throws(() => gerar({produto: 'Nome', preco: 100, random: 1}), TypeError);
  }
  for (const preco of [undefined, null, '12,90', -1, 12.9, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => gerarAnuncioComercial({produto: 'Nome', preco}), /centavos/u);
  }
});

test('product-specific selections distinguish boats, cargo, parts and ingredients from finished uses', () => {
  const profiles = [
    ['canoe', /água|navega|travessia|embarcação/iu, /pedal|ruas|salada|cozinhar|insumos/iu],
    ['bicicleta_carga', /carga|compra|materiais|transporte|mochila/iu, /navega|embarcação|receita|forno/iu],
    ['file_peixe', /peixe|pescado|cozinha|refeição|mesa/iu, /fruteira|navega|estaleiro|montagem/iu],
    ['grao_cafe', /processamento|insumo|matéria-prima|lote|beneficiamento/iu, /tomar café|hora do café|café da mesa/iu],
    ['cafe', /café|conversa|encontro|mesa/iu, /beneficiamento|matéria-prima|estaleiro/iu],
    ['pao', /pão|café/iu, /almoço|refeição|beneficiamento|matéria-prima/iu],
    ['casco_naval', /naval|navais|embarcaç|estaleiro|barco/iu, /pedal|receita|cozinhar|sapateira/iu],
    ['rolamentos', /mobilidade|peça|componentes|montagem|projeto/iu, /embarcação|receita|refeição/iu],
    ['fezes', /compostagem|adubo|resíduo|reaproveitamento/iu, /horta|receita|mesa|almoço|cozinhar/iu],
    ['papel', /papel|escrita|publicação|texto|página|gráfica|encadernação|materia|rascunho/iu, /refeição|vestir|sapateira/iu],
    ['jornais', /jornal|notícia|cidade|curiosidade|página|leitura|assunto|ideias|ler/iu, /refeição|beneficiamento|produção/iu],
    ['calcados', /calç|visual|sapateira|estilo|pés/iu, /refeição|leitura|matéria-prima/iu],
    ['carvao', /forno|fornada|combustível|aquecimento/iu, /elétric|eletric|café|cozinhar receitas/iu],
  ];
  for (const [id, expected, forbidden] of profiles) {
    for (const generate of [gerarAnuncioComercial, gerarChamadaComercial, gerarSloganComercial]) {
      const random = semente(191), results = new Set();
      for (let i=0;i<500;i++) {
        const value = generate({produto:{id,nome:'Marca Íris'},preco:1400,random});
        assert.match(value,expected,`${id}: ${value}`);
        assert.doesNotMatch(value,forbidden,`${id}: ${value}`);
        assert.doesNotMatch(value,/(?<![\p{L}])(?:de|em|a) (?:o|a|os|as)(?=\s)|undefined|\s{2}/u,value);
        results.add(value);
      }
      assert(results.size>=(generate===gerarAnuncioComercial?8:4),`${id}/${generate.name}: ${results.size}`);
    }
  }
  const explicit=gerarChamadaComercial({produto:{id:'canoe',nome:'Marca Íris'},categoria:'moda',random:()=>0});
  assert.match(explicit,/visual|vestir|combinaç/u);
  assert.doesNotMatch(explicit,/água|navega|travessia/u);
});
