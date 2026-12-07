# Experimento rejeitado: descoberta incremental por Proxy

O item 4 da auditoria continua **parcialmente mitigado**. O contrato global `stateRevision` permite reutilizar a descoberta de um snapshot quando nenhuma transação autoritativa ocorreu. Cada update/comando ainda invalida esse atalho e o encode seguinte percorre o grafo mutável. O ganho do probe estático não demonstra ganho equivalente durante a execução contínua.

Foi implementado um candidato separado, inicialmente em `/tmp/suburban-proxy-experiment-XVNAXf`. Nenhuma mudança do candidato foi aplicada aos módulos do produto. O candidato envolve o estado depois de `graph.apply` e antes de `bindCityState`, preserva IDs iniciais raw/proxy e registra nós modificados por `set`, `deleteProperty`, `defineProperty` e operações de Map/Set/arrays/typed arrays. O encoder visita a raiz, os nós modificados e os nós novos; faz descoberta e coleta completas a cada 64 encodes. Journals diferidos voltam a ser visitados na cadência de `historyEvery`.

O candidato também precisou materializar dados sem proxies nas fronteiras de `structuredClone`/transporte: proxies não são clonáveis. Esse custo faz parte do tempo experimental de encode. A passagem de `.buffer` ou `.subarray()` de typed arrays é rejeitada, pois introduziria uma referência de escrita sem monitoramento.

## Prova determinística de inconsistência

[`CityGovernment.partyRelation`](../../../js/city_government.js#L109) cria uma relação como objeto comum, publica-a em `partyRelations` e conserva a mesma referência raw num Map privado do módulo (`partyRelationIndexes`). [`interactParties`](../../../js/city_government.js#L111) recupera essa referência e altera `score`, `interactionCount`, `history` e outros campos. Esses escritores escapam dos traps, mesmo que a cidade e a lista pública sejam proxies.

O [probe do observador](snapshot-proxy-alias.mjs) executa duas interações reais desse método, com um snapshot completo entre elas. A parte central é:

```js
state.city.politics.interactParties(1, 2, {delta: 2, description: 'first'});
const copy = mirror.apply(structuredClone(materialize(source.encode(state, {tracker}), tracker)));
state.city.politics.interactParties(1, 2, {delta: 3, description: 'second'});
const packet = source.encode(state, {tracker});
mirror.apply(structuredClone(materialize(packet, tracker)));
```

[Resultado](snapshot-proxy-alias-results.json): o segundo pacote contém dois nós, mas não contém o nó da relação. Tanto a relação quanto sua lista `history` estão ausentes do conjunto de modificações.

| Estado | Score | Interações | Histórico |
| --- | ---: | ---: | ---: |
| Autoritativo | 61 | 2 | 2 |
| Observador após delta | 58 | 1 | 1 |
| Observador após reconciliação completa | 61 | 2 | 2 |

Reconciliação periódica repara o observador posteriormente, mas deixa dados incorretos entre reconciliações. Envolver somente o valor retornado pelo método não cobre escritas que já ocorreram pelo alias interno. Corrigir essa classe de falha exige um contrato de publicação/identidade e revisão dos caches e criadores de objetos, ou marcação explícita dos escritores responsáveis. A evidência rejeita este candidato independentemente de sua velocidade.

## Cidade restaurada: 100 minutos

O [benchmark](snapshot-proxy-benchmark.mjs) restaura o mesmo pacote inicial, seed 1337, mapa 128 e população 32 em cada ramo. Mede update e encode em 100 minutos, com um snapshot por minuto. A materialização obrigatória do pacote Proxy faz parte do encode; apply, hash e clonagem comum de transporte ficam fora dos tempos. Os números são tempos locais de parede, não CPU da thread nem FPS.

| Medida acumulada | Descoberta completa | Candidato Proxy |
| --- | ---: | ---: |
| Update | 665,23 ms | 3.854,11 ms |
| Encode, incluindo materialização obrigatória do candidato | 1.673,77 ms | 1.688,57 ms |
| Soma update + encode | 2.339,00 ms | 5.542,68 ms |
| Visitas de nós | 1.042.140 | 86.595 |

O candidato fez 306.100 marcações e 15.474.279 leituras pelos traps. Reduzir visitas do encoder não reduziu o custo combinado observado.

Os [dados completos](snapshot-proxy-results.json) guardam hashes normalizados de autoritativo e observador em cada minuto. A comparação entre ramos coincidiu em 61/100 hashes autoritativos e 40/100 do observador. A normalização ignora caches locais, perfis de tempo, accessors calculados e caminhos omitidos pelo transporte. **Não se estabeleceu equivalência global.** As trajetórias deixam de ser equivalentes; portanto esses tempos não são uma estimativa válida de ganho/regressão do jogo. São diagnóstico de um candidato rejeitado. A inconsistência específica das relações partidárias é provada separadamente pelo pequeno probe acima.

Não houve rodada adicional de tuning ou ampliação de população: a quebra do contrato de sincronização já impede adoção. Resolver o escape de identidades raw, as fronteiras de clonagem e os invariantes dos accessors/objetos congelados precisa preceder qualquer decisão de performance.

## Reprodução isolada

Os arquivos são artefatos de investigação, não código carregado pelo jogo. Execute na raiz do repositório:

```sh
experiment_dir=$(mktemp -d /tmp/suburban-proxy-repro-XXXXXX)
cp -a js package.json "$experiment_dir/"
cp docs/investigations/performance-fixes-2026-12-07/snapshot-proxy-tracker.mjs "$experiment_dir/tracker.mjs"
cp docs/investigations/performance-fixes-2026-12-07/snapshot-proxy-benchmark.mjs "$experiment_dir/benchmark.mjs"
cp docs/investigations/performance-fixes-2026-12-07/snapshot-proxy-alias.mjs "$experiment_dir/alias-probe.mjs"
git -C "$experiment_dir" apply "$PWD/docs/investigations/performance-fixes-2026-12-07/snapshot-proxy-encoder.patch"
node "$experiment_dir/alias-probe.mjs"
node "$experiment_dir/benchmark.mjs" 32 100
```

O patch experimental e o tracker conservam limitações conhecidas de aliases, invariantes de objetos congelados e transporte. Não devem ser adotados como substitutos de um contrato de sincronização validado. O probe de inconsistência é uma regressão determinística; não depende de GPU, timers ou da ocorrência aleatória de negociações durante a cidade completa.
