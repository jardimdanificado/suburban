import test from 'node:test';
import assert from 'node:assert/strict';
import {gerarFalaCampanha} from '../js/gerador_falas_campanha.js';
import {CityCampaigns} from '../js/city_campaigns.js';
import {describePromise} from '../js/city_mandates.js';
import {substanceStance} from '../js/city_substances.js';
import {assuntosDoVocabulario} from '../js/assuntos_do_vocabulario.js';

const seeded = seed => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const PROPOSTA = 'Ampliar o atendimento das clínicas de bairro com equipes capacitadas para acolher os moradores e acompanhar as necessidades de saúde das famílias';
const promessa = (metric, title = PROPOSTA) => ({metric, title, campaignBaseline: 42.5, target: 87.5});
function fixture({promises = [promessa('employed')], liberty = 0, player = false} = {}) {
  const person = {id: 7, traits: {riskTolerance: .5, empathy: .5}, political: {ideology: {liberty, economy: 0}}};
  const city = {
    random: seeded(33), society: {citizen: () => person}, economy: {mayorId: 7},
    politics: {party: () => ({ideology: {liberty}}), partyOfId: () => ({id: 2}), approval: 64.4},
    ...(player ? {mayorCampaign: {partyId: 2}} : {}),
  };
  return {city, person, campaigns: new CityCampaigns(city), nomination: {citizenId: 7, partyId: 2, promises}};
}

test('campaign dialogue is deterministic and keeps the complete source proposal', () => {
  for (let seed = 0; seed < 100; seed++) {
    const options = {tema: 'saúde e alimentação', proposta: PROPOSTA};
    const dialogue = gerarFalaCampanha({...options, random: seeded(seed)});
    assert.deepEqual(dialogue, gerarFalaCampanha({...options, random: seeded(seed)}));
    assert(dialogue.question.includes(options.tema));
    assert(dialogue.answer.includes(PROPOSTA));
    assert.match(dialogue.question, /^[\p{Lu}].+\?$/u);
    assert.match(dialogue.answer, /^[\p{Lu}].+\.$/u);
    assert.doesNotMatch(`${dialogue.question} ${dialogue.answer}`, /undefined|null|NaN|…|\s{2}/u);
    const framing = dialogue.answer.replace(PROPOSTA, '');
    assert.doesNotMatch(framing, /\d|R\$|já realiz|entregamos|inauguramos|concluímos|eletric|elétric/iu);
  }
  for (const value of [0, 1, -1, NaN, Infinity]) {
    const dialogue = gerarFalaCampanha({tema: 'moradia', proposta: PROPOSTA, random: () => value});
    assert(dialogue.answer.includes(PROPOSTA));
    assert.doesNotMatch(dialogue.question, /undefined/u);
  }
  assert.throws(() => gerarFalaCampanha({tema: 'moradia', proposta: PROPOSTA, random: false}), TypeError);
  assert.throws(() => gerarFalaCampanha({tema: '', proposta: PROPOSTA}), TypeError);
  assert.throws(() => gerarFalaCampanha({tema: 'moradia', proposta: ''}), TypeError);
});

test('priority, execution, measurement and funding each offer varied, compatible dialogue', () => {
  const fronts = [
    {question: /prioridade|necessidade|problema/u, answer: /prioridades|primeiras medidas|organização da agenda/u},
    {question: /executar|etapas|transformar|coordenar/u, answer: /A execução|andamento do plano|organização das etapas/u},
    {question: /medir|indicadores|comparar|acompanhar/u, answer: /A avaliação|acompanhamento das ações|prestação de contas/u},
    {question: /custos|fontes de recursos|despesas|viabilidade financeira/u, answer: /planejamento financeiro|apresentação do plano|detalhamento da proposta/u},
  ];
  fronts.forEach((front, index) => {
    const questions = new Set(), answers = new Set();
    for (let seed = 0; seed < 800; seed++) {
      const next = seeded(seed * 977), random = (() => {let first = true; return () => first ? (first = false, (index + .5) / fronts.length) : next();})();
      const dialogue = gerarFalaCampanha({tema: 'moradia e aluguel', proposta: PROPOSTA, random});
      assert.match(dialogue.question, front.question);
      assert.match(dialogue.answer, front.answer);
      questions.add(dialogue.question); answers.add(dialogue.answer);
    }
    assert(questions.size >= 50, `${index}: ${questions.size} questions`);
    assert(answers.size >= 160, `${index}: ${answers.size} answers`);
  });
});

test('campaign framing reaches shared topical vocabulary and preserves its random budget', () => {
  for (const [tema, chaves] of [['emprego e renda', ['trabalho']], ['moradia e aluguel', ['moradia']],
    ['saúde e alimentação', ['saude', 'alimentacao']], ['segurança e liberdade', ['seguranca_justica']]]) {
    const lexical = assuntosDoVocabulario(chaves), reached = new Set();
    assert(lexical.length > 40, tema);
    for (let seed = 0; seed < 1200; seed++) {
      const next = seeded(seed * 977), initial = next();
      let draws = 0;
      const dialogue = gerarFalaCampanha({tema, proposta: PROPOSTA, random: () => {draws++; return draws === 1 ? initial : next();}});
      assert.equal(draws, 9, 'lexical variety must not consume extra simulation draws');
      assert(dialogue.answer.includes(PROPOSTA));
      for (const item of lexical) if (dialogue.question.includes(item.assunto)) reached.add(item.assunto);
    }
    assert(reached.size > 40, `${tema}: ${reached.size} subjects`);
  }
});

test('NPC media speech retains the topical promise, figures, units and existing tone', () => {
  const unrelated = promessa('housed', 'Oferecer moradia acessível');
  const source = promessa('employed');
  const {campaigns, nomination} = fixture({promises: [unrelated, source]});
  const dialogue = campaigns.mediaDialog({topic: 'emprego e renda'}, nomination);
  assert(dialogue.answer.includes(describePromise(source)));
  assert(!dialogue.answer.includes(describePromise(unrelated)));
  assert.equal(dialogue.tone, 'analítico');
  assert(!Object.hasOwn(dialogue, 'approach'));
  assert.match(dialogue.answer, /42\.5%/u);
  assert.match(dialogue.answer, /87\.5%/u);
});

test('media speech preserves the existing security and substance positions', () => {
  const security = [
    [-1, 'reforçar a autoridade pública com fiscalização e responsabilização'],
    [0, 'combinar segurança pública com garantias civis'],
    [1, 'proteger liberdades civis e fiscalizar a atuação policial'],
  ];
  for (const [liberty, position] of security) {
    const {campaigns, nomination, person} = fixture({promises: [], liberty});
    assert(campaigns.mediaDialog({topic: 'segurança e liberdade'}, nomination).answer.includes(position));
    const stance = substanceStance(person, 'cannabis');
    const expected = stance > .5 ? 'regulamentar com baixa restrição' : stance < -.35 ? 'proibir' : 'manter sob regulação';
    assert(campaigns.mediaDialog({topic: 'Cannabis e aproveitamento do cânhamo'}, nomination).answer.includes(`Cannabis: ${expected}`));
  }
});

test('player speech uses the selected complete promise and consumes the reply once', () => {
  const selected = promessa('housed'), other = promessa('employed', 'Apoiar a ocupação dos moradores');
  const {campaigns, nomination} = fixture({promises: [other, selected], player: true});
  const media = {topic: 'emprego e renda', playerReply: {reply: 'proposal', tone: 'confrontational', promiseMetric: 'housed'}};
  const dialogue = campaigns.mediaDialog(media, nomination);
  assert(dialogue.answer.includes(describePromise(selected)));
  assert(!dialogue.answer.includes(describePromise(other)));
  assert.equal(dialogue.approach, 'proposal');
  assert.equal(dialogue.chosenMetric, 'housed');
  assert.equal(dialogue.tone, 'confrontational');
  assert.equal(media.playerReply, undefined);
  const following = campaigns.mediaDialog(media, nomination);
  assert.equal(following.approach, undefined);
  assert(following.answer.includes(describePromise(other)));
});

test('accountability, attack and another party keep their existing media contracts', () => {
  const {campaigns, nomination, city} = fixture({player: true});
  const reply = approach => ({topic: 'emprego e renda', playerReply: {reply: approach, tone: 'cordial', promiseMetric: 'employed'}});
  const incumbent = campaigns.mediaDialog(reply('accountability'), nomination);
  assert.match(incumbent.answer, /avaliação atual do governo é 64%/u);
  assert.equal(incumbent.approach, 'accountability');
  city.politics.partyOfId = () => ({id: 3});
  assert.match(campaigns.mediaDialog(reply('accountability'), nomination).answer, /atuamos na oposição/u);
  const attack = campaigns.mediaDialog(reply('attack'), nomination);
  assert.match(attack.answer, /Cobramos dos adversários resultados verificáveis sobre emprego e renda/u);
  assert(attack.answer.includes(describePromise(nomination.promises[0])));
  assert.equal(attack.approach, 'attack');
  assert.equal(attack.chosenMetric, 'employed');
  const untouched = reply('proposal'), original = untouched.playerReply;
  const other = campaigns.mediaDialog(untouched, {...nomination, partyId: 3});
  assert.equal(untouched.playerReply, original);
  assert.equal(other.tone, 'analítico');
  assert.equal(other.approach, undefined);
});
