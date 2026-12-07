import test from 'node:test';
import assert from 'node:assert/strict';
import {palavraNormalizadaNoCatalogo} from '../js/vocabulario.js';
import {gerarInformativoJornal, gerarMancheteJornal} from '../js/gerador_textos_jornal.js';
import {gerarDescricaoBoato, gerarRelatoCompartilhado} from '../js/gerador_textos_boatos.js';
import {gerarAssuntoSocial} from '../js/gerador_assuntos_sociais.js';
import {gerarNomeModeloVeiculo} from '../js/gerador_nomes_modelos.js';
import {makePartyName} from '../js/city_party_names.js';
import {CATEGORIAS_COMERCIAIS, gerarAnuncioComercial, gerarChamadaComercial, gerarSloganComercial} from '../js/gerador_comercial.js';
import {gerarTituloArte} from '../js/gerador_titulos_arte.js';
import {gerarDescricaoNarrativaArte} from '../js/city_art_narratives.js';

const seeded = seed => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

test('expanded generators share catalogued words, including feminine political qualifiers and visual descriptions', () => {
  const missing = new Set();
  const check = text => {
    for (const word of text.toLocaleLowerCase('pt-BR').normalize('NFC').match(/\p{L}+(?:[-']\p{L}+)*/gu) || []) {
      if (!palavraNormalizadaNoCatalogo(word)) missing.add(word);
    }
  };
  const random = seeded(571283);
  for (const genero of ['política', 'cotidiano', 'fofocas', 'alimentação', 'moda', 'economia', 'cultura', 'esportes']) {
    for (let i = 0; i < 1200; i++) {
      const note = gerarInformativoJornal({genero, random});
      check(`${note.headline} ${note.text}`);
      check(gerarMancheteJornal({genero, texto: 'Um encontro na praça.', random}));
    }
  }
  for (const tipo of ['insult', 'betrayal']) {
    for (let i = 0; i < 1200; i++) {
      const descricao = gerarDescricaoBoato({alvo: 'Pessoa', tipo, random});
      check(descricao);
      check(gerarRelatoCompartilhado({falante: 'Autor', ouvinte: 'Leitor', alvo: 'Pessoa', descricao, acreditou: i % 2 === 0, random}));
    }
  }
  for (let interesse = 0; interesse < 8; interesse++) {
    for (let i = 0; i < 600; i++) check(gerarAssuntoSocial({interesse, random}));
  }
  for (const tipo of ['bicicleta', 'bicicleta_carga', 'carrinho', 'patinete', 'patins', 'skate', 'canoe', 'launch', 'ferry', 'cargo']) {
    for (let codigo = 1; codigo <= 256; codigo++) check(gerarNomeModeloVeiculo({tipo, rotulo: 'Veículo', codigo}));
  }
  for (const economy of [-.95, 0, .95]) for (const liberty of [-.9, .9]) {
    for (let i = 0; i < 900; i++) {
      const options = {parentParty: i % 2 ? {name: 'Frente Municipal', nameCore: 'Frente Municipal'} : null};
      check(makePartyName({random}, {economy, liberty, green: .9}, [], i + 1, options).name);
    }
  }
  for (const categoria of CATEGORIAS_COMERCIAIS) {
    for (let i = 0; i < 200; i++) {
      check(gerarAnuncioComercial({produto: 'Produto', categoria, preco: 850, random}));
      check(gerarChamadaComercial({produto: 'Produto', categoria, random}));
      check(gerarSloganComercial({produto: 'Produto', categoria, random}));
    }
  }
  for (const id of ['arroz', 'maca', 'marmita', 'file_peixe', 'bebida', 'roupas', 'calcados', 'joias_artesanais',
    'sabao', 'moveis', 'bicicleta', 'bicicleta_carga', 'patins', 'canoe', 'casco_naval', 'quadro', 'remedio',
    'ervas', 'minerio', 'carvao', 'grao_cafe', 'livros', 'jornais', 'panfletos', 'papel', 'fezes']) {
    for (let i = 0; i < 400; i++) {
      const produto = {id, nome: 'Produto'};
      check(gerarAnuncioComercial({produto, preco: 850, random}));
      check(gerarChamadaComercial({produto, random}));
      check(gerarSloganComercial({produto, random}));
    }
  }
  for (let i = 0; i < 10000; i++) check(gerarTituloArte({random}));
  for (const title of ['Protesto', 'Eleição', 'Tribunal', 'Funeral', 'Enchente', 'Oficina',
    'Reencontro', 'Conflito', 'Hospital', 'Inauguração', 'Festa', 'Encontro']) {
    for (let i = 0; i < 600; i++) check(gerarDescricaoNarrativaArte({title}, {random}));
  }
  assert.deepEqual([...missing].sort(), []);
});
