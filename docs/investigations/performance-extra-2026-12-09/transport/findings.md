# Transporte — investigação adicional em 9 de dezembro

Referência: `4d4c2fe` (`otimização 8`), Node v24.21.0. O fixture real desenvolvido tem 512 moradores, mapa 128, seed 1337, minuto 5520 e 176.758 nós no checkpoint. O arquivo `/tmp/suburban-developed-512/developed-state.json` possui SHA-256 `1184f8104b54d1613374ecdafde44c31faf123c48e464987422f61eaf4729a47`.

Um perfil atual de 16 encodes de estado parado, com a revisão avançada em cada encode para exigir descoberta completa, custou 3.037,886 ms de CPU e 3.041,914 ms de parede. Cada encode visitou 148.281 objetos e enviou zero nós modificados. O perfil foi iniciado após restauração, bind e aquecimento; não mede FPS nem custo total do worker.

## Folhas históricas de opiniões — rejeitado

Os registros públicos dos partidos contêm 192 dicionários numéricos `reactions`/`individualOpinions`, com 89.088 campos (7,6% dos 1.169.648 campos dos registros Object no fixture). As buscas de leitores/escritores mostram que os dicionários são preenchidos na criação e posteriormente lidos. Isso sugeriu torná-los imutáveis para que o encoder pudesse dispensar a enumeração recorrente.

O probe mede o teto dessa proposta: congela apenas esses dicionários antes da criação de um sender novo, sem mudar identidades ou compartilhar novos aliases. Em todos os quatro blocos, o estado inicial decodificado completo coincidiu por `assert.deepEqual`; cada bloco fez três aquecimentos e 16 encodes medidos, com zero nós modificados.

| CPU dos 16 encodes, ms | Primeiro bloco | Segundo bloco | Média |
|---|---:|---:|---:|
| Antes | 3.075,952 | 3.289,825 | 3.182,889 |
| Depois | 3.054,706 | 3.203,972 | 3.129,339 |

A diferença média de 1,68% fica dentro da deriva observada. A economia de campos não demonstrou um ganho grande; não foi alterado código de produção. A adoção em um sender previamente restaurado também exigiria reclassificar os IDs existentes, aumentando o custo da mudança. Não há alegação de melhoria de CPU/FPS.

Reprodução: `node --expose-gc docs/investigations/performance-extra-2026-12-09/transport/probe-public-opinions.mjs [checkout] [fixture] [output]`. Os dados medidos estão em `public-opinions-probe.json`.

## Classificação de campos — correção secundária aplicada

O perfil atual também concentrou amostras na classificação dos campos: cada propriedade passa por `localFields.has` e, quando não é local, por `accessorFields.has`. A hipótese estreita substitui as duas consultas por um único `Map.get` com máscara de bits imutável. A seleção dos campos e o acesso aos descritores permanecem nas mesmas posições do percurso. O protótipo foi gerado em `/tmp` e medido antes de editar a produção. Após a repetição confirmar o resultado, a mesma mudança foi aplicada em `js/city_state.js`. Não há novo cache por objeto, metadado nos objetos ou mudança de formato/cadência dos pacotes.

No primeiro ABBA, com três aquecimentos e 16 encodes por bloco, a CPU foi 3.024,175/3.084,299 ms antes e 2.861,648/3.019,453 ms depois. A média passou de 3.054,237 para 2.940,551 ms (3,72%, aproximadamente 7,1 ms/encode). O pacote inicial completo e os três deltas de aquecimento coincidiram exatamente por `assert.deepEqual`; todos os blocos medidos enviaram zero nós modificados. Os tempos ainda variam e esse ensaio isolado não prova um ganho estável.

A repetição com ordem invertida BAAB, 32 encodes por bloco e oito aquecimentos, confirmou o ganho pequeno e consistente:

| CPU dos 32 encodes, ms | Primeiro bloco | Segundo bloco | Média |
|---|---:|---:|---:|
| Antes | 5.840,214 | 5.872,026 | 5.856,120 |
| Depois | 5.653,511 | 5.627,325 | 5.640,418 |

São **3,68% menos CPU nesse encode** ou **6,74 ms por envio**. A variação entre os dois blocos de cada versão ficou abaixo de 0,6%; os dois pares favorecem a mudança. O pacote inicial e os oito deltas de aquecimento coincidiram exatamente; os 128 encodes medidos produziram zero nós alterados. Trata-se de uma melhoria secundária no custo de descoberta, não de uma redução demonstrada do tempo total da simulação, latência de UI ou FPS. O fixture parado preserva o conjunto de campos e referências entre envios; não mede um replay de simulação evoluindo.

A precedência dos campos locais é preservada mesmo se um nome pertencer às duas listas. Apenas os seis nomes de accessors definidos consultam seus descritores; campos armazenados com esses nomes continuam a ser transmitidos, callbacks e caches continuam omitidos, e getters comuns seguem o caminho original. Nenhum objeto filho deixa de ser visitado.

`probe-field-policy.mjs` gera as duas fontes temporárias a partir do mesmo módulo e registra SHA-256. Ele normaliza a mudança aplicada para reconstruir a referência, e essa referência foi comparada ao hash exato da fonte medida. Argumentos estão documentados no script. Dados: `field-policy-probe.json` e `field-policy-repeat.json`.

## Validação

O gate de protocolo, arrays, escalares, mudanças de estrutura, revisão, movimento, exportação, comandos e sincronização de fundo passou. O caso adicional em `state_scalar_encoding.test.mjs` verifica caches e accessors que lançariam erro se lidos, getters comuns, valores armazenados com nomes de accessor e a transição entre propriedade calculada/armazenada. A lista e os resultados estão em `focused-tests.log` e `commands.log`. `node --check` e `git diff --check` também passaram. A suíte integral não foi executada.
