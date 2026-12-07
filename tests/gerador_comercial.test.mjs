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
    {id: 'marmita', nome: 'Marmita completa', esperado: /refeiç|mesa|comer|almoço|pausa/iu, proibido: /obra|vestir|leitura|despensa/iu},
    {id: 'tijolos', nome: 'Tijolos', esperado: /obra|reforma|materiais|projeto|construç/iu, proibido: /sabor|refeiç|vestir|leitura/iu},
    {id: 'roupas', nome: 'Roupas', esperado: /estilo|visual|vestir|guarda-roupa|combina/iu, proibido: /obra|refeiç|leitura/iu},
    {id: 'livros', nome: 'Livros', esperado: /leitura|ler|ideias|histórias|página|curiosidade|assuntos|descobertas/iu, proibido: /obra|refeiç|vestir/iu},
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
  assert.match(gerarSloganComercial({produto, random: () => 0}), /estilo|combinaç/iu);
  assert.match(gerarSloganComercial({produto: 'Protótipo X', random: () => 0}), /escolha|possibilidades/iu);
  assert.match(gerarSloganComercial({produto: 'Café', random: () => 0}), /conversa|encontros/iu);
  for (const categoria of CATEGORIAS_COMERCIAIS) {
    assert(gerarChamadaComercial({produto: 'Produto de teste', categoria, random: semente(42)}));
  }
});

test('geradores são determinísticos, variados e acessíveis pela API pública', () => {
  for (const gerar of [gerarAnuncioComercial, gerarChamadaComercial, gerarSloganComercial]) {
    const opcoes = {produto: {id: 'bicicleta', nome: 'Bicicleta Horizonte'}, preco: 14000};
    assert.equal(gerar({...opcoes, random: semente(1234)}), gerar({...opcoes, random: semente(1234)}));
    const textos = new Set(Array.from({length: 400}, (_, seed) => gerar({...opcoes, random: semente(seed * 977)})));
    assert(textos.size >= (gerar === gerarAnuncioComercial ? 70 : 10), `${gerar.name}: ${textos.size}`);
    assert.equal(fachada[gerar.name], gerar);
    assert.equal(vocabulario[gerar.name], gerar);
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
    ['canoe', /água|navega|travessia|embarcação/u, /pedal|ruas|salada|cozinhar|insumos/u],
    ['bicicleta_carga', /carga|compras|materiais|transporte/u, /navega|embarcação|receita|forno/u],
    ['file_peixe', /peixe|pescado|cozinha|refeição|mesa/u, /fruteira|navega|estaleiro|montagem/u],
    ['grao_cafe', /processamento|insumos|matéria-prima|lote|beneficiamento/u, /tomar café|hora do café|café da mesa/u],
    ['cafe', /café|conversa|encontro|mesa/u, /beneficiamento|matéria-prima|estaleiro/u],
    ['casco_naval', /naval|navais|embarcaç|estaleiro|barco/u, /pedal|receita|cozinhar|sapateira/u],
    ['rolamentos', /mobilidade|peças|componentes|montagem|projeto/u, /embarcação|receita|refeição/u],
    ['fezes', /compostagem|adubo|resíduos|reaproveitamento/u, /horta|receita|mesa|almoço|cozinhar/u],
    ['papel', /papel|escrita|publicação|textos|página|gráfica|encadernação|materiais/u, /refeição|vestir|sapateira/u],
    ['jornais', /jornal|notícias|cidade|curiosidade|página|leitura|assuntos|ideias/u, /refeição|beneficiamento|produção/u],
    ['calcados', /calç|visual|sapateira|estilo/u, /refeição|leitura|matéria-prima/u],
    ['carvao', /forno|fornada|combustível|aquecimento/u, /elétric|eletric|café|cozinhar receitas/u],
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
      assert(results.size>=80,`${id}/${generate.name}: ${results.size}`);
    }
  }
  const explicit=gerarChamadaComercial({produto:{id:'canoe',nome:'Marca Íris'},categoria:'moda',random:()=>0});
  assert.match(explicit,/visual|vestir|combinaç/u);
  assert.doesNotMatch(explicit,/água|navega|travessia/u);
});
