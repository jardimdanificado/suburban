// Claims stay conditional. These words describe a version being circulated,
// never a finding, a witness or new evidence in the simulation.
const VERSOES = {
  insult: [
    {acoes: ['ofendido', 'desrespeitado', 'insultado', 'menosprezado'],
      alvos: ['alguém', 'outra pessoa', 'uma pessoa conhecida'],
      contextos: ['durante uma conversa', 'numa discussão', 'diante de outras pessoas']},
    {acoes: ['zombado', 'debochado', 'caçoado'],
      alvos: ['de outra pessoa', 'de alguém do convívio', 'de uma pessoa conhecida'],
      contextos: ['durante uma conversa', 'num encontro', 'diante de outras pessoas']},
    {acoes: ['dirigido', 'lançado'],
      alvos: ['palavras ofensivas a alguém', 'uma provocação a outra pessoa', 'um comentário cruel a alguém do convívio'],
      contextos: ['durante uma discussão', 'numa troca de palavras', 'diante de outras pessoas']},
  ],
  betrayal: [
    {acoes: ['descumprido', 'desrespeitado', 'quebrado'],
      alvos: ['um compromisso amoroso', 'um pacto de fidelidade', 'um acordo de exclusividade'],
      contextos: ['ao se aproximar de outra pessoa', 'ao se envolver fora da relação', 'ao manter outra aproximação amorosa']},
    {acoes: ['mantido', 'iniciado'],
      alvos: ['um envolvimento fora do compromisso', 'uma aproximação amorosa fora da relação', 'uma relação escondida de quem era seu par'],
      contextos: ['sem contar a quem estava ao seu lado', 'sem respeitar o compromisso assumido', 'sem conversar com quem estava na relação']},
  ],
};
const escolher = (lista, random) => lista[Math.floor(Math.max(0, Math.min(.999999999, random())) * lista.length)];
const nome = (valor, campo) => {
  const resultado = String(valor ?? '').trim();
  if (!resultado) throw new TypeError(`Informe ${campo}`);
  return resultado;
};
function validarRandom(random) {
  if (typeof random !== 'function') throw new TypeError('random precisa ser uma função');
}

/** Wording for the two kinds of false gossip already created by relationships. */
export function gerarDescricaoBoato({alvo, tipo = 'insult', random = Math.random} = {}) {
  validarRandom(random);
  const pessoa = nome(alvo, 'o alvo do boato');
  if (!Object.hasOwn(VERSOES, tipo)) throw new RangeError(`Tipo de boato desconhecido: ${tipo}`);
  const quadro = escolher(VERSOES[tipo], random);
  const predicado = `${escolher(quadro.acoes, random)} ${escolher(quadro.alvos, random)} ${escolher(quadro.contextos, random)}`;
  return escolher([
    () => `Boato sobre ${pessoa}: teria ${predicado}.`,
    () => `Segundo um boato, ${pessoa} teria ${predicado}.`,
    () => `Uma versão não confirmada diz que ${pessoa} teria ${predicado}.`,
    () => `O comentário sobre ${pessoa} é de que teria ${predicado}.`,
    () => `Na história que circula, ${pessoa} teria ${predicado}.`,
  ], random)();
}

/** Quote the remembered account unchanged and describe only its reception. */
export function gerarRelatoCompartilhado({falante, ouvinte, alvo, descricao, acreditou = false, random = Math.random} = {}) {
  validarRandom(random);
  const origem = nome(falante, 'quem contou'), destino = nome(ouvinte, 'quem ouviu');
  const pessoa = nome(alvo, 'a pessoa mencionada'), relato = nome(descricao, 'o relato');
  const reacao = escolher(acreditou
    ? ['acreditou no relato', 'deu crédito à história', 'aceitou a versão que ouviu']
    : ['ficou em dúvida sobre o relato', 'recebeu a história com reserva', 'não se convenceu da versão'], random);
  const introducao = escolher([
    () => `${origem} contou a ${destino} uma história sobre ${pessoa}`,
    () => `${origem} compartilhou com ${destino} um relato sobre ${pessoa}`,
    () => `${origem} conversou com ${destino} sobre ${pessoa} e repassou este relato`,
    () => `${origem} levou a ${destino} uma versão sobre ${pessoa}`,
  ], random)();
  const separador = /[.!?][”"'’»]*$/u.test(relato) ? ' ' : '. ';
  return `${introducao}: “${relato}”${separador}${destino} ${reacao}.`;
}
