const text=(value,limit)=>String(value??'').trim().slice(0,limit);

export function artworkParticipants(event,subjectId=null){const ids=[...new Set((event?.citizenIds||[]).filter(Number.isInteger))];if(Number.isInteger(subjectId)&&!ids.includes(subjectId)){if(ids.length>=12)ids[11]=subjectId;else ids.push(subjectId);}return ids.slice(0,12);}

/** Select visual motifs only from the story the artist chose to tell. */
export function narrativeSceneType(narrative){
  const source=narrative?.source||{},words=`${source.kind||''} ${source.message||''} ${narrative?.title||''} ${narrative?.description||''}`.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  if(/protest|manifest|demonstr|repress|passeata/.test(words))return 'protest';
  if(/eleic|vot|urna|campanh|candid/.test(words))return 'election';
  if(/tribunal|julgament|sentenc|prisao|cadeia|juiz|defesa|audiencia/.test(words))return 'justice';
  if(/funeral|enterro|velorio|luto|homenagem postuma|memorial/.test(words))return 'funeral';
  if(/enchent|inund|incend|desabament|deslizament|tempestade|catastrof/.test(words))return 'disaster';
  if(/trabalh|greve|operari|colheita|safra|oficina|construcao/.test(words))return 'work';
  if(/casament|nasciment|reencontro|reuniao|amizade|familia/.test(words))return 'reunion';
  if(/crime|assalt|agred|homicid|roub|ataque|conflit/.test(words))return 'conflict';
  if(/hospital|saude|resgat|socor|cura|atendiment/.test(words))return 'care';
  if(/inaugur|construc|abertur|ponte|edific/.test(words))return 'civic';
  if(/fest|celebr|comemor|encontro|conquista/.test(words))return 'celebration';
  return 'gathering';
}

const motivos = (masculinos, femininos, qualidades, enquadramentos) => ({
  imagens: [...masculinos.split('|').map(nome => ({nome,genero:'m'})), ...femininos.split('|').map(nome => ({nome,genero:'f'}))],
  qualidades: qualidades.map(([m,f=m]) => ({m,f})), enquadramentos: enquadramentos.split('|'),
});
// O texto descreve uma composição visual. Não acrescenta ações, datas, lugares
// ou participantes ao acontecimento que a pessoa escolheu representar.
const MOTIVOS_NARRATIVOS = {
  protest: motivos('cartaz|cortejo|gesto|estandarte', 'faixa|roda|palavra|presença',
    [['coletivo','coletiva'],['exposto','exposta'],['persistente'],['público','pública']],
    'entre vozes|no espaço da praça|em primeiro plano|entre corpos e palavras'),
  election: motivos('voto|debate|gesto|símbolo', 'urna|escolha|proposta|palavra',
    [['central'],['destacado','destacada'],['visível'],['exposto','exposta']],
    'diante de outras escolhas|no centro do debate|entre nomes e números|na cena eleitoral'),
  justice: motivos('testemunho|registro|silêncio|olhar', 'defesa|escuta|palavra|espera',
    [['atento','atenta'],['contido','contida'],['público','pública'],['demorado','demorada']],
    'entre versões|no espaço da audiência|diante da palavra escrita|entre escuta e silêncio'),
  funeral: motivos('retrato|lenço|silêncio|vestígio', 'flor|ausência|despedida|lembrança',
    [['guardado','guardada'],['íntimo','íntima'],['quieto','quieta'],['compartilhado','compartilhada']],
    'entre flores|junto ao retrato|ao redor do vazio|na imagem da despedida'),
  disaster: motivos('abrigo|vestígio|chão|fragmento', 'marca|ruína|pausa|soleira',
    [['exposto','exposta'],['interrompido','interrompida'],['frágil'],['desfeito','desfeita']],
    'entre marcas e vazios|no limite da paisagem|entre fragmentos|na cena interrompida'),
  work: motivos('ofício|gesto|instrumento|material', 'mão|bancada|matéria|jornada',
    [['cotidiano','cotidiana'],['partilhado','partilhada'],['inacabado','inacabada'],['paciente']],
    'entre ferramentas|nas marcas do trabalho|junto à bancada|no ritmo do ofício'),
  reunion: motivos('abraço|gesto|laço|olhar', 'roda|presença|companhia|visita',
    [['próximo','próxima'],['familiar'],['cotidiano','cotidiana'],['demorado','demorada']],
    'entre pessoas próximas|ao redor da mesa|no espaço da casa|na imagem do reencontro'),
  conflict: motivos('gesto|intervalo|limite|olhar', 'tensão|distância|ruptura|pausa',
    [['interrompido','interrompida'],['contido','contida'],['tenso','tensa'],['exposto','exposta']],
    'entre posições opostas|no espaço do confronto|no intervalo entre corpos|diante da distância'),
  care: motivos('amparo|gesto|repouso|cuidado', 'mão|escuta|espera|presença',
    [['atento','atenta'],['próximo','próxima'],['cotidiano','cotidiana'],['silencioso','silenciosa']],
    'junto ao leito|ao alcance das mãos|entre escuta e espera|no espaço do acolhimento'),
  civic: motivos('espaço|marco|traçado|acesso', 'praça|passagem|soleira|fachada',
    [['central'],['visível'],['público','pública'],['compartilhado','compartilhada']],
    'entre a rua e a paisagem|no espaço da cidade|diante da passagem|entre formas e caminhos'),
  celebration: motivos('ritmo|gesto|passo|cortejo', 'roda|cor|dança|festa',
    [['compartilhado','compartilhada'],['vivo','viva'],['improvisado','improvisada'],['coletivo','coletiva']],
    'entre cores|no movimento da roda|na imagem da celebração|entre passos e formas'),
  gathering: motivos('gesto|olhar|intervalo|contorno', 'presença|roda|pausa|figura',
    [['próximo','próxima'],['cotidiano','cotidiana'],['silencioso','silenciosa'],['compartilhado','compartilhada']],
    'entre figuras|no espaço comum|entre luz e sombra|no centro da composição'),
};
const escolherMotivo = (lista,random) => lista[Math.floor(Math.max(0,Math.min(.999999999,random()))*lista.length)];

/** Compõe uma leitura visual do tema, sem apresentar detalhes novos como fatos. */
export function gerarDescricaoNarrativaArte(narrative,{random=Math.random}={}){
  if(typeof random!=='function')throw new TypeError('random precisa ser uma função');
  const familia=MOTIVOS_NARRATIVOS[narrativeSceneType(narrative)],imagem=escolherMotivo(familia.imagens,random),
    atributo=escolherMotivo(familia.qualidades,random)[imagem.genero],
    enquadramentos=familia.enquadramentos.filter(item=>!item.includes(imagem.nome)),quadro=escolherMotivo(enquadramentos,random),
    nucleo=`${imagem.genero==='f'?'a':'o'} ${imagem.nome} ${atributo}`;
  const frase=escolherMotivo([
    ()=>`A composição destaca ${nucleo} ${quadro}.`,
    ()=>`A cena dá espaço para ${nucleo} ${quadro}.`,
    ()=>`O desenho aproxima o olhar de quem observa ${nucleo} ${quadro}.`,
    ()=>`Entre formas e contrastes, a obra apresenta ${nucleo} ${quadro}.`,
    ()=>`O enquadramento acompanha ${nucleo} ${quadro}.`,
    ()=>`A imagem organiza seus contrastes em torno de ${nucleo.replace(/^a /u,'uma ').replace(/^o /u,'um ')} ${quadro}.`,
  ],random)();
  const leitura=escolherMotivo([
    'Os detalhes deixam espaço para outras leituras.',
    'O traço alterna áreas de pausa e movimento.',
    'As formas aproximam a cena de quem observa.',
    'A relação entre as figuras conduz o olhar pela composição.',
    'O fundo e o primeiro plano dividem a atenção.',
    'A disposição das formas preserva o espaço entre as figuras.',
  ],random);
  return `${frase} ${leitura}`;
}

function descricaoAutomatica(narrative){
  let seed=2166136261;
  for(const char of `${narrative.sourceEventId??''}:${narrative.title}`)seed=Math.imul(seed^char.charCodeAt(0),16777619)>>>0;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  return gerarDescricaoNarrativaArte(narrative,{random});
}

export function artworkNarrative(city,input){
  if(!input)return null;
  const mode=['faithful','distorted','invented'].includes(input.mode)?input.mode:'invented';
  const event=mode==='invented'?null:city.history?.get(input.sourceEventId);
  const source=event?{id:event.id,message:text(event.message,500),minute:event.minute,citizenIds:[...(event.citizenIds||[])],kind:event.kind}:input.source;
  if(mode!=='invented'&&(!source||source.id!==Number(input.sourceEventId)))return null;
  const participantIds=[...new Set((input.participantIds||source?.citizenIds||[]).filter(Number.isInteger))].slice(0,12),roles=new Set(['protagonist','antagonist','victim','witness','leader','rescuer','participant']);
  const participantRoles=(input.participantRoles||[]).filter(row=>row&&participantIds.includes(row.citizenId)&&roles.has(row.role)).slice(0,12).map(row=>({citizenId:row.citizenId,role:row.role}));
  const narrative={mode,sourceEventId:mode==='invented'?null:source.id,source:mode==='invented'?null:structuredClone(source),title:text(input.title||source?.message,180),description:text(input.description,500),claimedMinute:Number.isFinite(input.claimedMinute)?input.claimedMinute:source?.minute??null,claimedDate:text(input.claimedDate,80),claimedPlace:text(input.claimedPlace,120),participantIds,participantRoles,sourceClaim:text(input.sourceClaim,180),responseToArtId:Number.isSafeInteger(input.responseToArtId)?input.responseToArtId:null};
  if(!Object.hasOwn(input,'description'))narrative.description=descricaoAutomatica(narrative);
  return narrative;
}

export function narrativeRoleForParticipant(narrative,citizenId){return narrative?.participantRoles?.find(row=>row.citizenId===citizenId)?.role||'participant';}

/** The observer evaluates the account using their memories, never its hidden accuracy. */
export function narrativeReception(c,narrative){
  const memories=(c.social?.memories||[]).filter(m=>m.kind!=='public-art'&&narrative.sourceEventId!=null&&m.eventId===narrative.sourceEventId);
  const familiarity=memories.length>0,critical=c.political?.criticalSense??.5;
  const knownPeople=memories.flatMap(m=>[m.actorId,m.targetId]).filter(Number.isInteger),omittedPerson=knownPeople.some(id=>!narrative.participantIds.includes(id)),roleContradiction=(narrative.participantRoles||[]).some(({citizenId,role})=>memories.some(m=>role==='victim'&&m.actorId===citizenId||role==='antagonist'&&m.targetId===citizenId||role==='witness'&&[m.actorId,m.targetId].includes(citizenId)));
  const contradiction=omittedPerson||roleContradiction;
  const support=(c.social?.beliefs||[]).some(b=>b.narrativeSourceEventId===narrative.sourceEventId&&narrative.sourceEventId!=null&&b.believes&&!b.corrected);
  const wording=[narrative.title,narrative.description,narrative.sourceClaim,narrative.source?.message].filter(Boolean).join(' '),tone=artworkReception(c,{}, {message:wording});
  return {familiarity,contradiction,acceptance:Math.max(.05,Math.min(.95,.45+(c.traits?.openness??.5)*.12-critical*.22+(contradiction?-.35:familiarity?.16:0)+(support?.12:0))),effect:tone.effect,tone:tone.tone};
}

/** Evaluate ordinary artwork from its public wording and the observer's own knowledge. */
export function artworkReception(c,piece,layer,{knowsWrongdoing=false}={}){
  const subjectId=piece?.subjectId,message=`${layer?.message||piece?.message||''}`.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const memories=c.social?.memories||[],beliefs=c.social?.beliefs||[],related=Number.isInteger(subjectId)?memories.filter(m=>m.actorId===subjectId||m.targetId===subjectId||m.aboutId===subjectId):[];
  const familiarity=related.length>0,critical=c.political?.criticalSense??.5,openness=c.traits?.openness??.5,empathy=c.traits?.empathy??.5;
  const praise=/\b(homenagem|heroi|heroina|honra|grande|justo|justa|salvou|defendeu|merece|confianca|vitoria|conquista)\b/.test(message);
  const accusation=['corruption','corruption-rumor'].includes(piece?.politicalKind)||/\b(culpad[oa]s?|assassin[oa]s?|criminos[oa]s?|ladrao|ladroes|ladras?|roubou|corrupt[oa]s?|mentiros[oa]s?|traidor(?:a|es|as)?|violent[oa]s?|abuso|injustica)\b/.test(message);
  const insult=piece?.politicalKind==='political-insult'||/\b(safad[oa]s?|canalhas?|sem[- ]vergonhas?|idiotas?|imbecil|imbecis)\b/.test(message);
  const protest=/\b(abaixo|fora|protest|resist|justica|direitos|greve|luta|memoria|esquec|incompleta)\b/.test(message);
  const commercial=piece?.commercial===true||/\b(compre|promocao|oferta|melhor|loja|empresa|produto)\b/.test(message);
  const supporter=Number.isInteger(piece?.partyId)&&c.political?.partyId===piece.partyId;
  const knowsAgainst=knowsWrongdoing&&praise,knowsFor=knowsWrongdoing&&accusation;
  const contradiction=knowsAgainst||knowsFor;
  const acceptance=Math.max(.05,Math.min(.95,.43+openness*.18-critical*.2+(familiarity?.09:0)+(supporter?(accusation||insult?-.1:.1):0)+(knowsFor?.2:0)-(knowsAgainst?.35:0)-(commercial&&critical>.6?.08:0)));
  let effect=0;
  if(praise)effect=empathy*.8+(familiarity?.35:0);
  if(accusation||insult)effect=-.5-empathy*.8-(knowsWrongdoing&&accusation?.8:0);
  if(protest)effect-=.35+critical*.25;
  if(commercial)effect+=.25;
  if(supporter)effect+=.25;
  return {familiarity,contradiction,acceptance,effect:Math.max(-2,Math.min(2,effect)),tone:{praise,accusation,insult,protest,commercial,supporter}};
}
