# Simulação: perfil atual e hipóteses rejeitadas

Referência `4d4c2fe` (inclui as correções bancárias, de rotas e do porto da rodada anterior). Nenhuma alteração de produção foi aplicada por estes experimentos.

## Perfil atualizado

`current-profile.json` amostra 360 updates reais de `.25`, em fast-forward, a partir da cidade desenvolvida de 512 moradores. RNG ambiente fixo, relógio lógico avançando 16 ms por update, sem prazo variável do planejador. Consumiu 12.516 ms de CPU; 11.695 amostras. Os tempos inclusivos se sobrepõem. O perfil foi feito antes de aquecer os catálogos narrativos: aproximadamente 3% das amostras incluem sua inicialização; esse custo é aquecido fora dos replays seguintes. Não mede renderer, GPU, worker ou FPS.

Os dois caminhos de `syncCitizenInterior` somam aproximadamente 15,3% das amostras inclusivas; `economy.invest`, 7,1%; escolha de banheiro/higiene, 6,1%; fila de serviço, 5,1%; gigs, 2,7%. A correção anterior dos anúncios já retirou boa parte do antigo peso de gigs, portanto o perfil histórico não deve justificar uma nova intervenção nesse caminho.

## Distâncias internas por destino: rejeitado

A contagem real de 360 updates encontrou 47.126 chamadas internas de rotas, 41.178 buscas BFS e 17.245.967 nós descobertos. Houve 991 buscas com destino inalcançável e fallback; somente 687 pares distintos prédio/origem. `route-counts.json` é instrumentação de trabalho, sem afirmação de ganho.

O lookup atual usa origem/destino solicitado, mas um fallback bem-sucedido registra a rota sob o destino efetivamente atingido. Assim, repetir exatamente um alvo inalcançável pode repetir BFS. O caso é real, porém 991 buscas representam apenas 2,4% das buscas desta janela e não justificam ampliar esse patch como grande gargalo.

O protótipo em `rejected-route-fields.patch` mantém campos de distância incrementais por destino e reconstrói o primeiro caminho mínimo pela mesma ordem direita/esquerda/sul/norte/baixo/cima. Isso depende da simetria das ligações atuais. Destinos desconectados mantêm a busca original e seu fallback. O limite é oito campos e 32.768 slots de nó por layout, no máximo 256 KiB de buffers tipados adicionais por layout; layouts maiores que esse teto usam a busca original. Nenhum cache do produto foi ampliado.

Comparação de processos separados, mesmos 360 updates e catálogo aquecido:

| Medida | Referência | Protótipo |
| --- | ---: | ---: |
| CPU dos updates | 12.767,493 ms | 14.342,049 ms |
| Variação do heap após um GC | 31.740.816 bytes | 30.869.128 bytes |
| Variação de ArrayBuffers após um GC | 2.097.436 bytes | 36.460.828 bytes |

O protótipo piorou CPU em 12,3%, por isso foi interrompido sem ABBA. O número de ArrayBuffers inclui descarte ainda pendente, não é medida de retenção estável nem do teto dos caches vivos; ele evidencia churn da alocação na expulsão dos campos. A medição não autoriza afirmar um ganho global ou de memória.

58.586 pares de trajetos em 24 layouts mobiliados coincidiram, cobrindo andares, footprints estreitos e diferentes tipos de prédio. Os dois estados finais completos, decodificados e serializados com V8, passaram em `assert.deepStrictEqual`. Os hashes binários diferem apesar da igualdade de todos os campos decodificados; os hashes não foram usados como comparação semântica. A igualdade não transforma a piora de CPU em otimização.

A simulação de localidade no trace histórico de 212.923 chamadas (`route-locality.json`) estimou 181.274 misses no cache FIFO de 512 pares. Um LRU com oito origens acertaria somente 8,1% desses misses; oito destinos, 14,4%. Com 64 entradas seriam 55,4% e 71,2%, respectivamente, exigindo mais RAM. Esta contagem aproxima a escolha do nó e os pares pedidos, sem reproduzir todos os fallbacks; serve para rejeitar uma alternativa pequena por origem, não como benchmark de produto.

Reprodução do protótipo: copiar `js/` da referência para dois diretórios com `package.json` ESM, aplicar o patch somente ao segundo e executar `compare-route-fields.mjs ROOT OUTPUT [360] [FIXTURE]` em processos separados. O runner grava `OUTPUT.bin` e `OUTPUT.json`; comparar os `.bin` decodificados com `node:v8.deserialize` e `assert.deepStrictEqual`. `route-fields-parity.mjs BEFORE_ROOT AFTER_ROOT` faz a comparação dos layouts mobiliados. `route-locality.mjs CAPTURE` lê o trace binário da investigação anterior. O fixture usado é `/tmp/suburban-developed-512/developed-state.json`, SHA-256 `1184f8104b54d1613374ecdafde44c31faf123c48e464987422f61eaf4729a47`.

## Histórico de crédito no planejamento: confirmado, sem patch

O fixture inicia com 740 empréstimos, dos quais 700 já pagos; somente 24 empréstimos empresariais continuam ativos ou em atraso, para 14 clientes. A janela de 360 updates fez 2.611 chamadas reais a `lendForBusiness`. Sua filtragem por cliente visitou **3.611.318 registros**. Sete fundadores concentram 2.589 chamadas. São outras consultas além da disponibilidade de bancos e das finanças domésticas corrigidas anteriormente.

Foram aprovados 1.302 empréstimos novos, depois cancelados quando a abertura do empreendimento falhou. Ao final, o histórico contém 2.042 empréstimos, 2.002 pagos. A inspeção dos 1.302 novos registros no estado final da execução de referência confirmou `cancelled === true` e `status === 'paid'` em todos. Portanto, tentativas sem abertura ainda ampliam o histórico que as consultas seguintes precisam percorrer. Os créditos, estornos e seus registros de auditoria fazem parte do comportamento atual; não foram suprimidos para melhorar o tempo.

No perfil atual, o callback dessa filtragem tem 82 de 11.695 amostras, aproximadamente **0,7%**; o método de crédito empresarial inteiro, 296 amostras, aproximadamente **2,5%**. Esses números delimitam o interesse na janela medida e não provam crescimento ilimitado nem custo em toda sessão. Um índice por cliente, limitado à busca síncrona de investimentos, exigiria preservar ordem, observar mutações de status, incorporar os 1.302 appends e conservar os efeitos de callbacks/métodos customizados. O ganho global provável nesta carga é pequeno diante dessa complexidade, por isso não foi promovido nesta rodada.

`business-loan-counts.json` guarda as contagens por cliente e motivo. `business-loan-counts.mjs FIXTURE` reproduz a contagem com wrappers locais no array de empréstimos e no método de crédito. A instrumentação não é usada para timing e não modifica arquivos de produção. O próximo ensaio útil para esse alvo seria um perfil de sessão longa mostrando sua contribuição recorrente crescer antes de justificar um índice novo.
