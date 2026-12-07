// Xingamentos políticos, de conduta e palavrões para pichações e discussões.
//
// O repertório é curado e não inclui ataques a grupos protegidos: não entram
// slurs raciais, homofóbicos, transfóbicos, capacitistas, gordofóbicos ou de
// gênero. Discurso de ódio não é gerado por este módulo. O jogo o representa
// por categoria (prejudiceType) e o sistema de justiça aplica o crime
// correspondente a partir de PREJUDICE_CRIME_TYPES.
import {PREJUDICE_CRIME_TYPES} from './city_prejudice.js?v=discrimination-laws-1';
import {ofensasDaCategoria} from './xingamentos_preconceito.js';

const entrada = (id, m, f, tipos, generoFixo = null) => Object.freeze({
  id,
  m,
  f,
  tipos: Object.freeze(tipos),
  generoFixo,
});

// `generoFixo` existe para substantivos de gênero fixo: "o lixo", "a bosta".
// Quando é null, o artigo e o possessivo seguem o gênero do alvo.
export const XINGAMENTOS = Object.freeze([
  // Conduta, crime e violência.
  entrada('ladrao', 'ladrão', 'ladra', ['conduta', 'politica', 'eleitoral']),
  entrada('corrupto', 'corrupto', 'corrupta', ['conduta', 'politica']),
  entrada('bandido', 'bandido', 'bandida', ['conduta', 'violencia']),
  entrada('assassino', 'assassino', 'assassina', ['violencia']),
  entrada('criminoso', 'criminoso', 'criminosa', ['violencia']),
  entrada('delinquente', 'delinquente', 'delinquente', ['conduta', 'violencia']),
  entrada('meliante', 'meliante', 'meliante', ['conduta', 'violencia']),
  entrada('mentiroso', 'mentiroso', 'mentirosa', ['conduta', 'eleitoral']),
  entrada('safado', 'safado', 'safada', ['carater']),
  entrada('canalha', 'canalha', 'canalha', ['carater']),
  entrada('pilantra', 'pilantra', 'pilantra', ['carater']),
  entrada('sem-vergonha', 'sem-vergonha', 'sem-vergonha', ['carater']),
  entrada('vigarista', 'vigarista', 'vigarista', ['conduta']),
  entrada('estelionatario', 'estelionatário', 'estelionatária', ['conduta']),
  entrada('traidor', 'traidor', 'traidora', ['carater', 'eleitoral']),
  entrada('vendido', 'vendido', 'vendida', ['politica', 'eleitoral']),
  entrada('lacaio', 'lacaio', 'lacaia', ['politica']),
  entrada('marionete', 'marionete', 'marionete', ['politica'], 'f'),
  entrada('fantoche', 'fantoche', 'fantoche', ['politica'], 'm'),
  entrada('boneco', 'boneco', 'boneca', ['politica']),
  entrada('testa-de-ferro', 'testa de ferro', 'testa de ferro', ['politica', 'conduta']),
  entrada('aproveitador', 'aproveitador', 'aproveitadora', ['carater']),
  entrada('sanguessuga', 'sanguessuga', 'sanguessuga', ['carater']),
  entrada('parasita', 'parasita', 'parasita', ['carater']),
  entrada('chupim', 'chupim', 'chupim', ['carater'], 'm'),
  entrada('encostado', 'encostado', 'encostada', ['carater']),
  entrada('vagabundo', 'vagabundo', 'vagabunda', ['carater', 'conduta']),
  entrada('preguicoso', 'preguiçoso', 'preguiçosa', ['carater']),
  entrada('irresponsavel', 'irresponsável', 'irresponsável', ['conduta']),
  entrada('trapaceiro', 'trapaceiro', 'trapaceira', ['conduta']),
  entrada('trambiqueiro', 'trambiqueiro', 'trambiqueira', ['conduta']),
  entrada('embusteiro', 'embusteiro', 'embusteira', ['conduta']),
  entrada('charlatao', 'charlatão', 'charlatã', ['conduta']),
  entrada('enganador', 'enganador', 'enganadora', ['conduta']),
  entrada('desonesto', 'desonesto', 'desonesta', ['carater']),
  entrada('caluniador', 'caluniador', 'caluniadora', ['conduta']),
  entrada('difamador', 'difamador', 'difamadora', ['conduta']),
  entrada('manipulador', 'manipulador', 'manipuladora', ['carater']),
  entrada('chantagista', 'chantagista', 'chantagista', ['conduta']),
  entrada('contrabandista', 'contrabandista', 'contrabandista', ['conduta']),
  entrada('traficante', 'traficante', 'traficante', ['violencia']),
  entrada('miliciano', 'miliciano', 'miliciana', ['violencia']),
  entrada('pistoleiro', 'pistoleiro', 'pistoleira', ['violencia']),
  entrada('jagunco', 'jagunço', 'jagunça', ['violencia']),
  entrada('capanga', 'capanga', 'capanga', ['violencia']),

  // Política e eleição.
  entrada('incompetente', 'incompetente', 'incompetente', ['politica']),
  entrada('fracassado', 'fracassado', 'fracassada', ['politica']),
  entrada('oportunista', 'oportunista', 'oportunista', ['politica', 'eleitoral']),
  entrada('demagogo', 'demagogo', 'demagoga', ['politica', 'eleitoral']),
  entrada('ditador', 'ditador', 'ditadora', ['politica']),
  entrada('tirano', 'tirano', 'tirana', ['politica']),
  entrada('golpista', 'golpista', 'golpista', ['politica']),
  entrada('populista', 'populista', 'populista', ['politica']),
  entrada('entreguista', 'entreguista', 'entreguista', ['politica']),
  entrada('comunista', 'comunista', 'comunista', ['politica']),
  entrada('fascista', 'fascista', 'fascista', ['politica']),
  entrada('neoliberal', 'neoliberal', 'neoliberal', ['politica']),
  entrada('reacionario', 'reacionário', 'reacionária', ['politica']),
  entrada('elitista', 'elitista', 'elitista', ['politica']),
  entrada('oligarca', 'oligarca', 'oligarca', ['politica']),
  entrada('burocrata', 'burocrata', 'burocrata', ['politica']),
  entrada('tecnocrata', 'tecnocrata', 'tecnocrata', ['politica']),
  entrada('autoritario', 'autoritário', 'autoritária', ['politica']),
  entrada('opressor', 'opressor', 'opressora', ['politica']),
  entrada('explorador', 'explorador', 'exploradora', ['politica']),
  entrada('usurpador', 'usurpador', 'usurpadora', ['politica']),
  entrada('palhaco', 'palhaço', 'palhaça', ['politica', 'carater']),
  entrada('trapalhao', 'trapalhão', 'trapalhona', ['politica']),

  // Covardia e fraqueza.
  entrada('covarde', 'covarde', 'covarde', ['covardia']),
  entrada('frango', 'frango', 'franga', ['covardia']),
  entrada('frouxo', 'frouxo', 'frouxa', ['covardia']),
  entrada('medroso', 'medroso', 'medrosa', ['covardia']),
  entrada('bundao', 'bundão', 'bundona', ['covardia', 'profano']),
  entrada('mole', 'mole', 'mole', ['covardia']),
  entrada('molenga', 'molenga', 'molenga', ['covardia']),

  // Estupidez e falta de noção.
  entrada('otario', 'otário', 'otária', ['carater', 'profano']),
  entrada('babaca', 'babaca', 'babaca', ['carater', 'profano']),
  entrada('idiota', 'idiota', 'idiota', ['carater', 'profano']),
  entrada('imbecil', 'imbecil', 'imbecil', ['carater', 'profano']),
  entrada('burro', 'burro', 'burra', ['estupidez']),
  entrada('tapado', 'tapado', 'tapada', ['estupidez']),
  entrada('lerdo', 'lerdo', 'lerda', ['estupidez']),
  entrada('panaca', 'panaca', 'panaca', ['estupidez']),
  entrada('trouxa', 'trouxa', 'trouxa', ['estupidez']),
  entrada('tonto', 'tonto', 'tonta', ['estupidez']),
  entrada('abobalhado', 'abobalhado', 'abobalhada', ['estupidez']),
  entrada('pateta', 'pateta', 'pateta', ['estupidez']),
  entrada('besta', 'besta', 'besta', ['estupidez']),
  entrada('jumento', 'jumento', 'jumenta', ['estupidez']),
  entrada('ignorante', 'ignorante', 'ignorante', ['estupidez']),
  entrada('incapaz', 'incapaz', 'incapaz', ['estupidez']),
  entrada('inutil', 'inútil', 'inútil', ['estupidez']),
  entrada('imprestavel', 'imprestável', 'imprestável', ['estupidez']),
  entrada('desqualificado', 'desqualificado', 'desqualificada', ['estupidez']),
  entrada('amador', 'amador', 'amadora', ['estupidez']),
  entrada('mediocre', 'medíocre', 'medíocre', ['estupidez']),
  entrada('patetico', 'patético', 'patética', ['estupidez']),
  entrada('ridiculo', 'ridículo', 'ridícula', ['estupidez']),

  // Caráter e convivência.
  entrada('arrogante', 'arrogante', 'arrogante', ['carater']),
  entrada('prepotente', 'prepotente', 'prepotente', ['carater']),
  entrada('cinico', 'cínico', 'cínica', ['carater']),
  entrada('hipocrita', 'hipócrita', 'hipócrita', ['carater']),
  entrada('falso', 'falso', 'falsa', ['carater']),
  entrada('narcisista', 'narcisista', 'narcisista', ['carater']),
  entrada('egoista', 'egoísta', 'egoísta', ['carater']),
  entrada('esnobe', 'esnobe', 'esnobe', ['carater']),
  entrada('mesquinho', 'mesquinho', 'mesquinha', ['carater']),
  entrada('sovina', 'sovina', 'sovina', ['carater']),
  entrada('invejoso', 'invejoso', 'invejosa', ['carater']),
  entrada('fofoqueiro', 'fofoqueiro', 'fofoqueira', ['carater']),
  entrada('intrigante', 'intrigante', 'intrigante', ['carater']),
  entrada('folgado', 'folgado', 'folgada', ['carater']),
  entrada('abusado', 'abusado', 'abusada', ['carater']),
  entrada('metido', 'metido', 'metida', ['carater']),
  entrada('convencido', 'convencido', 'convencida', ['carater']),
  entrada('petulante', 'petulante', 'petulante', ['carater']),
  entrada('insolente', 'insolente', 'insolente', ['carater']),
  entrada('descarado', 'descarado', 'descarada', ['carater']),
  entrada('cara-de-pau', 'cara de pau', 'cara de pau', ['carater']),
  entrada('sem-carater', 'sem-caráter', 'sem-caráter', ['carater']),
  entrada('sem-nocao', 'sem noção', 'sem noção', ['carater']),
  entrada('chato', 'chato', 'chata', ['carater']),
  entrada('grosseiro', 'grosseiro', 'grosseira', ['carater']),
  entrada('mal-educado', 'mal-educado', 'mal-educada', ['carater']),
  entrada('desbocado', 'desbocado', 'desbocada', ['carater']),
  entrada('atrevido', 'atrevido', 'atrevida', ['carater']),
  entrada('desprezivel', 'desprezível', 'desprezível', ['desprezo']),
  entrada('miseravel', 'miserável', 'miserável', ['desprezo']),
  entrada('repugnante', 'repugnante', 'repugnante', ['desprezo']),

  // Aparência e higiene (sem atacar traços protegidos).
  entrada('porco', 'porco', 'porca', ['desprezo']),
  entrada('porcalhao', 'porcalhão', 'porcalhona', ['desprezo']),
  entrada('fedorento', 'fedorento', 'fedorenta', ['desprezo']),
  entrada('imundo', 'imundo', 'imunda', ['desprezo']),
  entrada('nojento', 'nojento', 'nojenta', ['desprezo']),
  entrada('asqueroso', 'asqueroso', 'asquerosa', ['desprezo']),

  // Palavrões e baixaria.
  entrada('arrombado', 'arrombado', 'arrombada', ['profano']),
  entrada('escroto', 'escroto', 'escrota', ['profano']),
  entrada('cuzao', 'cuzão', 'cuzona', ['profano']),
  entrada('corno', 'corno', 'corna', ['profano']),
  entrada('sacana', 'sacana', 'sacana', ['profano']),
  entrada('tarado', 'tarado', 'tarada', ['profano']),
  entrada('pervertido', 'pervertido', 'pervertida', ['profano']),
  entrada('depravado', 'depravado', 'depravada', ['profano']),
  entrada('devasso', 'devasso', 'devassa', ['profano']),
  entrada('punheteiro', 'punheteiro', 'punheteira', ['profano']),
  entrada('broxa', 'broxa', 'broxa', ['profano']),
  entrada('filho-da-puta', 'filho da puta', 'filha da puta', ['profano']),

  // Desprezo geral, com gênero fixo.
  entrada('lixo', 'lixo', 'lixo', ['desprezo'], 'm'),
  entrada('verme', 'verme', 'verme', ['desprezo'], 'm'),
  entrada('urubu', 'urubu', 'urubu', ['desprezo'], 'm'),
  entrada('abutre', 'abutre', 'abutre', ['desprezo'], 'm'),
  entrada('bosta', 'bosta', 'bosta', ['desprezo', 'profano'], 'f'),
  entrada('merda', 'merda', 'merda', ['desprezo', 'profano'], 'f'),
  entrada('escoria', 'escória', 'escória', ['desprezo'], 'f'),
  entrada('rale', 'ralé', 'ralé', ['desprezo'], 'f'),
  entrada('gentalha', 'gentalha', 'gentalha', ['desprezo'], 'f'),
  entrada('anta', 'anta', 'anta', ['estupidez'], 'f'),
  entrada('mula', 'mula', 'mula', ['estupidez'], 'f'),
  entrada('hiena', 'hiena', 'hiena', ['desprezo'], 'f'),
  entrada('barata', 'barata', 'barata', ['desprezo'], 'f'),
  entrada('peste', 'peste', 'peste', ['desprezo'], 'f'),
  entrada('praga', 'praga', 'praga', ['desprezo'], 'f'),
]);

export const INTENSIFICADORES = Object.freeze([
  'do caralho',
  'de merda',
  'da porra',
  'pra caralho',
  'de bosta',
  'do inferno',
  'do cacete',
  'de cu',
  'do cu',
  'no cu',
  'que pariu',
  'dos infernos',
  'do demônio',
  'da desgraça',
  'de quinta categoria',
  'de meia-tigela',
]);

export const PREDICADOS = Object.freeze([
  'roubou o povo',
  'enganou o povo',
  'vendeu a cidade',
  'mentiu na campanha',
  'traiu os eleitores',
  'fugiu do debate',
  'não fez nada',
  'só apareceu na eleição',
  'não entregou nada',
  'sumiu com a verba',
  'nomeou os amigos',
  'comprou o mandato',
  'perseguiu os críticos',
  'mandou prender inocente',
  'aumentou o próprio salário',
  'cortou a merenda',
  'sujou a cidade',
  'quebrou a cidade',
  'vendeu a saúde',
  'privatizou tudo',
  'não escuta ninguém',
  'foge da imprensa',
  'não devolveu nada',
  'só rouba',
]);

export const MODELOS = Object.freeze([
  'e',
  'possessivo',
  'seco',
  'fora',
  'abaixo',
  'ninguem',
  'naoPresta',
  'manchete',
  'duplo',
  'predicado',
  'triplo',
  'interrogacao',
  'sigla',
  'vocativo',
  'reacao',
]);

export const MODELOS_PRECONCEITO = Object.freeze(MODELOS.filter(modelo => !['predicado', 'vocativo', 'reacao'].includes(modelo)));

// Na conversa, formas declarativas e vocativos soam mais naturais do que
// abreviações de muro. Os modelos antigos continuam disponíveis por opção.
const MODELOS_CONVERSA = Object.freeze([
  'e', 'possessivo', 'naoPresta', 'manchete', 'duplo', 'predicado', 'vocativo', 'reacao',
]);

const contexto = (ids, predicados) => Object.freeze({
  ids: Object.freeze(ids.split(' ')),
  predicados: Object.freeze(predicados),
});

// Cada encadeamento parte da mesma conduta. Isso impede misturar posições
// políticas incompatíveis ou explicar uma ofensa com uma acusação sem relação.
const CONTEXTOS = Object.freeze([
  contexto('ladrao corrupto bandido vigarista estelionatario trapaceiro trambiqueiro embusteiro charlatao enganador desonesto chantagista contrabandista', [
    'passa os outros para trás', 'engana quem confia', 'vive de trambique', 'não assume o que faz',
  ]),
  contexto('assassino criminoso delinquente meliante traficante miliciano pistoleiro jagunco capanga', [
    'tenta resolver tudo na força', 'ameaça quem discorda', 'espalha medo por onde passa', 'só sabe intimidar',
  ]),
  contexto('mentiroso falso hipocrita cinico caluniador difamador manipulador', [
    'muda a história toda hora', 'fala uma coisa e faz outra', 'inventa desculpa para tudo', 'mente até quando não precisa',
  ]),
  contexto('safado canalha pilantra sem-vergonha sem-carater descarado cara-de-pau', [
    'não respeita ninguém', 'faz coisa errada e ainda acha bonito', 'não tem vergonha do que faz', 'só pensa em levar vantagem',
  ]),
  contexto('vendido lacaio marionete fantoche boneco testa-de-ferro entreguista', [
    'faz tudo que mandam', 'troca de lado por conveniência', 'só defende quem paga', 'não decide nada por conta própria',
  ]),
  contexto('aproveitador sanguessuga oportunista explorador traidor', [
    'só aparece quando precisa', 'só pensa em levar vantagem', 'abandona os outros na primeira dificuldade', 'sempre quer ganhar em cima de alguém',
  ]),
  contexto('parasita chupim encostado vagabundo preguicoso', [
    'deixa o trabalho para os outros', 'some na hora de ajudar', 'não move um dedo por ninguém', 'só aparece quando está tudo pronto',
  ]),
  contexto('irresponsavel incompetente fracassado trapalhao', [
    'promete e não entrega', 'deixa tudo pela metade', 'faz besteira e joga a culpa nos outros', 'nunca assume a responsabilidade',
  ]),
  contexto('ditador tirano golpista autoritario opressor usurpador oligarca elitista', [
    'não aceita ser contrariado', 'acha que manda em todo mundo', 'não escuta ninguém', 'tenta calar quem discorda',
  ]),
  contexto('demagogo populista', [
    'promete o que não vai cumprir', 'só aparece na eleição', 'fala bonito e não resolve nada', 'faz discurso e foge da cobrança',
  ]),
  contexto('covarde frango frouxo medroso bundao mole molenga', [
    'se esconde quando a coisa aperta', 'some na hora de assumir', 'joga a culpa nos outros', 'foge de qualquer confronto',
  ]),
  contexto('palhaco otario babaca idiota imbecil burro tapado lerdo panaca trouxa tonto abobalhado pateta besta jumento ignorante incapaz inutil imprestavel desqualificado amador mediocre patetico ridiculo anta mula', [
    'fala sem pensar', 'não entende nem o que diz', 'faz confusão com tudo', 'se atrapalha até para explicar',
  ]),
  contexto('arrogante prepotente narcisista esnobe metido convencido petulante insolente atrevido', [
    'se acha melhor que todo mundo', 'não deixa ninguém falar', 'só sabe dar lição nos outros', 'acha que tem sempre razão',
  ]),
  contexto('egoista mesquinho sovina invejoso', [
    'só pensa em si', 'nunca divide nada com ninguém', 'não suporta ver os outros bem', 'quer tudo só para si',
  ]),
  contexto('fofoqueiro intrigante folgado abusado sem-nocao chato grosseiro mal-educado desbocado', [
    'não respeita o espaço dos outros', 'arruma confusão por nada', 'não sabe a hora de parar', 'só abre a boca para provocar',
  ]),
  contexto('porco porcalhao fedorento imundo nojento asqueroso', [
    'deixa sujeira por onde passa', 'não limpa nem o que suja', 'acha normal viver nessa sujeira', 'não cuida nem do próprio canto',
  ]),
  contexto('desprezivel miseravel repugnante lixo verme urubu abutre bosta merda escoria rale gentalha hiena barata peste praga', [
    'não respeita ninguém', 'só trata os outros com desprezo', 'se aproveita de quem precisa', 'não tem consideração por ninguém',
  ]),
  contexto('tarado pervertido depravado devasso', [
    'não respeita os limites dos outros', 'insiste mesmo depois de ouvir não', 'vive fazendo comentário inconveniente', 'não sabe a hora de parar',
  ]),
  contexto('arrombado escroto cuzao sacana filho-da-puta', [
    'não respeita ninguém', 'só abre a boca para provocar', 'arruma confusão por nada', 'não sabe a hora de parar',
  ]),
]);

const CONTEXTO_PADRAO = Object.freeze({predicados: Object.freeze([
  'não escuta ninguém', 'acha que tem sempre razão', 'fala muito e não resolve nada', 'não aceita ser contrariado',
])});
const CONTEXTO_POR_ID = new Map(CONTEXTOS.flatMap(item => item.ids.map(id => [id, item])));
const contextoDaEntrada = item => CONTEXTO_POR_ID.get(item.id) || CONTEXTO_PADRAO;

// No muro, a continuação precisa explicar a conduta escolhida. Estes grupos
// refinam os encadeamentos curtos, sem limitar o catálogo disponível no pixo.
const CONTEXTOS_PIXO = Object.freeze([
  contexto('ladrao corrupto desonesto trambiqueiro', [
    'passa os outros para trás', 'engana quem confia', 'só pensa em levar vantagem',
  ]),
  contexto('bandido criminoso miliciano pistoleiro', [
    'espalha medo por onde passa', 'ameaça quem discorda', 'só sabe intimidar',
  ]),
  contexto('mentiroso falso hipocrita cinico cara-de-pau', [
    'mente até quando não precisa', 'fala uma coisa e faz outra', 'nega até o que acabou de dizer',
  ]),
  contexto('safado canalha pilantra sem-vergonha sem-carater', [
    'não respeita ninguém', 'passa por cima dos outros', 'não tem vergonha do que faz',
  ]),
  contexto('vigarista trapaceiro embusteiro enganador charlatao', [
    'engana quem confia', 'vive de trambique', 'passa os outros para trás',
  ]),
  contexto('vendido lacaio fantoche marionete', [
    'só defende quem paga', 'faz tudo que mandam', 'troca de lado por conveniência',
  ]),
  contexto('traidor oportunista', [
    'abandona os outros quando mais precisam', 'troca os aliados pela própria vantagem', 'só aparece quando precisa',
  ]),
  contexto('parasita sanguessuga explorador', [
    'vive às custas dos outros', 'tira de quem já tem pouco', 'só pensa em ganhar em cima dos outros',
  ]),
  contexto('encostado preguicoso', [
    'deixa o trabalho para os outros', 'some na hora de ajudar', 'só aparece quando está tudo pronto',
  ]),
  contexto('incompetente irresponsavel trapalhao', [
    'promete e não entrega', 'deixa tudo pela metade', 'faz besteira e joga a culpa nos outros',
  ]),
  contexto('ditador tirano autoritario opressor', [
    'tenta calar quem discorda', 'não aceita ser contrariado', 'acha que manda em todo mundo',
  ]),
  contexto('demagogo', [
    'só aparece na eleição', 'fala bonito e foge da cobrança', 'promete o que não vai cumprir',
  ]),
  contexto('covarde frouxo bundao', [
    'se esconde na hora de assumir', 'foge quando a coisa aperta', 'joga a culpa nos outros',
  ]),
  contexto('idiota babaca imbecil palhaco', [
    'fala sem pensar', 'faz confusão com tudo', 'não entende nem o que diz',
  ]),
  contexto('burro tapado ignorante', [
    'fala do que não entende', 'não sabe nem do que está falando', 'faz confusão com tudo',
  ]),
  contexto('arrogante prepotente', [
    'se acha dono da razão', 'não deixa ninguém falar', 'se acha melhor que todo mundo',
  ]),
  contexto('folgado abusado sem-nocao grosseiro', [
    'não respeita o espaço dos outros', 'arruma confusão por nada', 'não sabe a hora de parar',
  ]),
  contexto('porco porcalhao imundo nojento', [
    'deixa sujeira por onde passa', 'não limpa nem o que suja', 'não cuida nem do próprio canto',
  ]),
  contexto('lixo verme escoria', [
    'trata os outros como se não fossem nada', 'não tem consideração por ninguém', 'só trata os outros com desprezo',
  ]),
  contexto('escroto cuzao sacana filho-da-puta', [
    'não respeita ninguém', 'só abre a boca para provocar', 'passa por cima dos outros',
  ]),
]);
const CONTEXTO_PIXO_POR_ID = new Map(CONTEXTOS_PIXO.flatMap(item => item.ids.map(id => [id, item])));
const CONTEXTO_SEM_CONTINUACAO = Object.freeze({predicados: Object.freeze([])});
const contextoDePixo = item => CONTEXTO_PIXO_POR_ID.get(item.id)
  || CONTEXTO_POR_ID.get(item.id) || CONTEXTO_SEM_CONTINUACAO;
// Apropriação de recursos públicos só entra quando o chamador identifica
// corrupção; a mesma ofensa pode mirar uma pessoa sem vínculo com a prefeitura.
const PREDICADOS_CORRUPCAO_PIXO = Object.freeze([
  'mete a mão no dinheiro do povo', 'enche o bolso e abandona o bairro', 'trata o dinheiro público como se fosse seu',
]);
// Memórias políticas delimitam o que o autor conhece. Fora desses motivos,
// todo o catálogo é elegível. Antipatia não comprova crimes, posição política
// ou conduta sexual; corrupção admite as famílias de desonestidade e vantagem.
const ACUSACOES_ESPECIFICAS = new Set([
  'traidor', 'estelionatario', 'chantagista', 'contrabandista',
  'corno', 'tarado', 'pervertido', 'depravado', 'devasso', 'punheteiro', 'broxa',
]);
const IDS_HOSTILIDADE = new Set(XINGAMENTOS.filter(item =>
  item.tipos.some(tipo => ['carater', 'covardia', 'estupidez', 'desprezo', 'profano'].includes(tipo))
  && !ACUSACOES_ESPECIFICAS.has(item.id)).map(item => item.id));
const IDS_CORRUPCAO = new Set(['ladrao', 'safado', 'vendido', 'aproveitador'].flatMap(id =>
  CONTEXTO_POR_ID.get(id).ids).filter(id => !ACUSACOES_ESPECIFICAS.has(id)));
const MOTIVOS_PIXO = Object.freeze({
  corrupcao: Object.freeze({ids: IDS_CORRUPCAO, preferidos: new Set(CONTEXTOS_PIXO[0].ids)}),
  hostilidade: Object.freeze({ids: IDS_HOSTILIDADE, preferidos: new Set('safado canalha pilantra sem-vergonha sem-carater cinico cara-de-pau idiota babaca imbecil palhaco arrogante prepotente folgado abusado sem-nocao grosseiro escroto cuzao sacana filho-da-puta lixo verme'.split(' '))}),
});
// A repetição dá mais peso às inscrições curtas; todos os modelos continuam
// no sorteio, incluindo encadeamentos e reações de conversa.
const MODELOS_PIXO = Object.freeze([
  'manchete', 'manchete', 'fora', 'fora', 'possessivo', 'seco', 'predicado', 'duplo',
  ...MODELOS.filter(modelo => !['manchete', 'fora', 'possessivo', 'seco', 'predicado', 'duplo'].includes(modelo)),
]);
const SEM_SUFIXO_PIXO = new Set(['lixo', 'verme', 'escoria', 'filho-da-puta']);

// Fragmentos como “no cu” e “que pariu” precisam de outra construção verbal.
// O catálogo público fica disponível, mas não entra como sufixo automático.
const SUFIXOS_NOMINAIS = Object.freeze(INTENSIFICADORES.filter(item =>
  !['pra caralho', 'de cu', 'do cu', 'no cu', 'que pariu'].includes(item)));
const modificadoresDaEntrada = item => SUFIXOS_NOMINAIS.filter(modificador => {
  if (['bosta', 'merda'].includes(item.id) && ['de bosta', 'de merda'].includes(modificador)) return false;
  return !['de quinta categoria', 'de meia-tigela'].includes(modificador)
    || ['conduta', 'politica', 'eleitoral', 'estupidez'].some(tipo => item.tipos.includes(tipo));
});

export const CATEGORIAS_DE_ODIO = Object.freeze(Object.keys(PREJUDICE_CRIME_TYPES));

const escolhe = (lista, random) => lista[Math.min(lista.length - 1, Math.floor(random() * lista.length))];
const escolheEntrada = (entradas, random, preferidos) => {
  if (!preferidos) return escolhe(entradas, random);
  const peso = item => preferidos.has(item.id) ? 3 : 1;
  let restante = random() * entradas.reduce((total, item) => total + peso(item), 0);
  for (const item of entradas) {
    restante -= peso(item);
    if (restante < 0) return item;
  }
  return entradas.at(-1);
};
const normalizarRandom = random => typeof random === 'function' ? random : Math.random;
const normalizarGenero = genero => genero === 'f' || genero === 'feminino' || genero === 'mulher';

function limitarTexto(texto, limite) {
  const limpo = String(texto ?? '').replace(/\s+/gu, ' ').trim();
  if (limpo.length <= limite) return limpo;
  return limpo.slice(0, limite).replace(/\s+\S*$/u, '').trim();
}

export function limitarXingamento(texto, limite = 180) {
  return limitarTexto(texto, limite);
}

// Monta o texto a partir de uma lista já filtrada. Ofensas de categoria
// preconceituosa preservam os modelos e a ordem de sorteio do cadastro manual.
function montarXingamento({nome, feminino, entradas, escolhido, chance, sorteio, limite, pixacao, detalhe = 0, categoriaTipo = null, registroPixo = false, contextoPixo = null}) {
  const entradaEscolhida = escolheEntrada(entradas, sorteio, contextoPixo && MOTIVOS_PIXO[contextoPixo].preferidos);
  const insulto = feminino ? entradaEscolhida.f : entradaEscolhida.m;
  const generoArtigo = entradaEscolhida.generoFixo || (feminino ? 'f' : 'm');
  const artigo = generoArtigo === 'f' ? 'uma' : 'um';
  const possessivo = generoArtigo === 'f' ? 'sua' : 'seu';

  const contextoEscolhido = registroPixo ? contextoDePixo(entradaEscolhida) : contextoDaEntrada(entradaEscolhida);
  const predicados = categoriaTipo ? PREDICADOS
    : contextoPixo === 'corrupcao' ? PREDICADOS_CORRUPCAO_PIXO : contextoEscolhido.predicados;
  // Uma ofensa sem explicação específica continua disponível como inscrição;
  // não recebe uma acusação arbitrária só para preencher um modelo verbal.
  if (escolhido === 'predicado' && !predicados.length) escolhido = 'manchete';
  const podeIntensificar = escolhido !== 'predicado' && sorteio() < chance;
  const intensificadorPreconceito = categoriaTipo && podeIntensificar ? escolhe(INTENSIFICADORES, sorteio) : '';
  let entradaIntensificada = entradaEscolhida;

  let adicionais = [];
  if (escolhido === 'duplo' || escolhido === 'triplo') {
    const outras = entradas.filter(item => item.id !== entradaEscolhida.id
      && (!registroPixo || !SEM_SUFIXO_PIXO.has(entradaEscolhida.id))
      && (categoriaTipo || (contextoEscolhido !== CONTEXTO_PADRAO
        && contextoEscolhido !== CONTEXTO_SEM_CONTINUACAO
        && (registroPixo ? contextoDePixo(item) : contextoDaEntrada(item)) === contextoEscolhido)));
    const quantos = escolhido === 'triplo' ? 2 : 1;
    while (adicionais.length < quantos && outras.length) {
      const [escolhida] = outras.splice(Math.min(outras.length - 1, Math.floor(sorteio() * outras.length)), 1);
      adicionais.push(feminino ? escolhida.f : escolhida.m);
      entradaIntensificada = escolhida;
    }
    if (adicionais.length < (escolhido === 'triplo' ? 2 : 1)) {
      escolhido = adicionais.length ? 'duplo' : 'e';
    }
  }

  const modificadores = registroPixo
    ? (SEM_SUFIXO_PIXO.has(entradaIntensificada.id) ? [] : modificadoresDaEntrada(entradaIntensificada))
    : modificadoresDaEntrada(entradaIntensificada);
  const intensificador = categoriaTipo ? intensificadorPreconceito
    : podeIntensificar && modificadores.length ? escolhe(modificadores, sorteio) : '';
  const sufixo = intensificador ? ` ${intensificador}` : '';

  let texto;
  switch (escolhido) {
    case 'e':
      texto = `${nome} é ${artigo} ${insulto}${sufixo}`;
      break;
    case 'possessivo':
      texto = `${nome}, ${possessivo} ${insulto}${sufixo}${registroPixo ? '!' : ''}`;
      break;
    case 'seco':
      texto = registroPixo ? `${nome}, ${insulto}${sufixo}!` : `${nome} ${insulto}${sufixo}`;
      break;
    case 'fora':
      texto = registroPixo ? `FORA, ${nome}, ${insulto}${sufixo}!` : `FORA, ${nome} ${insulto}${sufixo}`;
      break;
    case 'abaixo':
      texto = `ABAIXO ${nome}, ${insulto}${sufixo}`;
      break;
    case 'ninguem':
      texto = `NINGUÉM AGUENTA ${nome}, ${insulto}${sufixo}`;
      break;
    case 'naoPresta':
      texto = `${nome} não presta: ${insulto}${sufixo}`;
      break;
    case 'manchete':
      texto = `${nome}: ${insulto}${sufixo}`;
      break;
    case 'duplo':
      texto = `${nome}, ${insulto} e ${adicionais[0]}${sufixo}`;
      break;
    case 'triplo':
      texto = `${nome}, ${insulto}, ${adicionais[0]} e ${adicionais[1]}${sufixo}`;
      break;
    case 'interrogacao':
      texto = `${nome}, ${insulto}${sufixo}?`;
      break;
    case 'sigla':
      texto = `${nome} = ${insulto}${sufixo}`;
      break;
    case 'vocativo':
      texto = `${nome}, ${possessivo} ${insulto}${sufixo}, vê se toma jeito!`;
      break;
    case 'reacao':
      texto = `${nome}, que ${insulto}${sufixo}!`;
      break;
    case 'predicado':
      texto = `${nome} ${escolhe(predicados, sorteio)}`;
      break;
    default:
      texto = `${nome} é ${artigo} ${insulto}${sufixo}`;
  }

  // Em muros grandes cabe mais do que um xingamento curto. Os predicados são
  // orações coordenadas com o mesmo sujeito, então a concordância continua
  // correta sem inventar palavras fora do repertório curado.
  const quantidade = Math.max(0, Math.min(3, Math.floor(Number(detalhe) || 0)));
  if (quantidade && !texto.endsWith('?')) {
    const restantes = predicados.filter(predicado => !texto.includes(predicado));
    const extras = [];
    while (extras.length < quantidade && restantes.length) {
      const [predicado] = restantes.splice(Math.min(restantes.length - 1, Math.floor(sorteio() * restantes.length)), 1);
      extras.push(predicado);
    }
    while (extras.length) {
      const complemento = categoriaTipo ? extras.join('; ')
        : extras.length === 1 ? extras[0] : `${extras.slice(0, -1).join(', ')} e ${extras.at(-1)}`;
      const candidato = ['vocativo', 'reacao'].includes(escolhido)
        ? `${texto} ${nome} ${complemento}.`
        : `${texto.replace(/[.!]+$/u, '')}; ${complemento}.`;
      // Retira uma oração inteira quando falta espaço; o limite público ainda
      // protege alvos ou modelos que já sejam maiores do que o suporte.
      if (categoriaTipo || candidato.length <= limite) {
        texto = candidato;
        break;
      }
      extras.pop();
    }
  }

  const textoFinal = pixacao ? texto.toLocaleUpperCase('pt-BR') : texto;
  return {
    texto: limitarTexto(textoFinal, limite),
    alvo: nome,
    genero: feminino ? 'f' : 'm',
    modelo: escolhido,
    tipo: entradaEscolhida.tipos?.[0] ?? categoriaTipo,
    categoria: categoriaTipo,
    insulto,
    intensificador: intensificador || null,
  };
}

// Versão detalhada: devolve o texto e as escolhas feitas. O gerador é
// determinístico quando recebe `random`; não lê relógio, rede ou estado global.
export function gerarXingamentoDetalhado({
  alvo = 'fulano',
  genero = 'm',
  tipo = null,
  intensidade = 0.35,
  random = Math.random,
  pixacao = false,
  registro = null,
  contexto = null,
  modelo = null,
  limite = 180,
  detalhe = 0,
} = {}) {
  let entradas = tipo
    ? XINGAMENTOS.filter(item => item.tipos.includes(tipo))
    : XINGAMENTOS;
  if (!entradas.length) throw new RangeError(`tipo de xingamento desconhecido: ${tipo}`);
  if (registro != null && !['conversa', 'pixo'].includes(registro)) {
    throw new RangeError(`registro de xingamento desconhecido: ${registro}`);
  }
  if (contexto != null && !Object.hasOwn(MOTIVOS_PIXO, contexto)) {
    throw new RangeError(`contexto de xingamento desconhecido: ${contexto}`);
  }
  const registroPixo = registro === 'pixo' || (registro == null && pixacao) || contexto != null;
  if (registroPixo && contexto != null) {
    entradas = entradas.filter(item => MOTIVOS_PIXO[contexto].ids.has(item.id));
    if (!entradas.length) throw new RangeError(`tipo de xingamento sem entradas no contexto: ${tipo} / ${contexto ?? 'pixo'}`);
  }

  const modeloPedido = modelo == null ? null : String(modelo);
  if (modeloPedido && !MODELOS.includes(modeloPedido)) {
    throw new RangeError(`modelo de xingamento desconhecido: ${modelo}`);
  }

  const sorteio = normalizarRandom(random);
  const feminino = normalizarGenero(genero);
  const nome = String(alvo ?? '').trim().replace(/\s+/gu, ' ').slice(0, 56) || 'fulano';
  const chance = Number.isFinite(intensidade) ? Math.max(0, Math.min(1, intensidade)) : 0.35;
  return montarXingamento({
    nome,
    feminino,
    entradas,
    escolhido: modeloPedido || escolhe(registroPixo ? MODELOS_PIXO : MODELOS_CONVERSA, sorteio),
    chance,
    sorteio,
    limite,
    pixacao,
    detalhe,
    registroPixo,
    contextoPixo: contexto,
  });
}

export function gerarXingamento(opcoes = {}) {
  return gerarXingamentoDetalhado(opcoes).texto;
}

// Ofensas preconceituosas vêm do cadastro manual em xingamentos_preconceito.js.
// Sem entrada cadastrada, a categoria falha em vez de inventar conteúdo.
export function gerarOfensaPreconceitoDetalhado({
  tipo = null,
  alvo = 'fulano',
  genero = 'm',
  intensidade = 0.35,
  random = Math.random,
  pixacao = false,
  modelo = null,
  limite = 180,
  detalhe = 0,
} = {}) {
  if (!Object.prototype.hasOwnProperty.call(PREJUDICE_CRIME_TYPES, tipo)) {
    throw new RangeError(`categoria de preconceito desconhecida: ${tipo}`);
  }
  const entradas = ofensasDaCategoria(tipo).map(item => ({
    id: item.id,
    m: item.m,
    f: item.f,
    tipos: Object.freeze([]),
    generoFixo: null,
  }));
  if (!entradas.length) throw new Error(`sem ofensas cadastradas para ${tipo}`);

  const modeloPedido = modelo == null ? null : String(modelo);
  if (modeloPedido && !MODELOS_PRECONCEITO.includes(modeloPedido)) {
    throw new RangeError(`modelo de xingamento desconhecido: ${modelo}`);
  }

  const sorteio = normalizarRandom(random);
  const feminino = normalizarGenero(genero);
  const nome = String(alvo ?? '').trim().replace(/\s+/gu, ' ').slice(0, 56) || 'fulano';
  const chance = Number.isFinite(intensidade) ? Math.max(0, Math.min(1, intensidade)) : 0.35;
  return montarXingamento({
    nome,
    feminino,
    entradas,
    escolhido: modeloPedido || escolhe(MODELOS_PRECONCEITO, sorteio),
    chance,
    sorteio,
    limite,
    pixacao,
    detalhe,
    categoriaTipo: tipo,
  });
}

export function gerarOfensaPreconceito(opcoes = {}) {
  return gerarOfensaPreconceitoDetalhado(opcoes).texto;
}

// Valida a categoria e devolve o rótulo do crime correspondente. O conteúdo
// ofensivo vem do cadastro manual em xingamentos_preconceito.js.
export function crimeDeOdio(categoria) {
  return Object.prototype.hasOwnProperty.call(PREJUDICE_CRIME_TYPES, categoria)
    ? PREJUDICE_CRIME_TYPES[categoria]
    : null;
}
