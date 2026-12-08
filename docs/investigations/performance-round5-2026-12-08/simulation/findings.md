# Classificação lexical disparava conjugação de todo o catálogo

Fontes: HEAD `ae39510`, Node v24.21.0, fixture natural `/tmp/suburban-developed-512/developed-state.json`, 512 moradores e minuto inicial 5520. Os leitores corrigem o `Uint8Array` do fixture antigo antes de restaurar. Não há renderer, transporte ou encoder nos perfis de simulação. O baseline de comparação lexical contém os mesmos JS/package desse HEAD, em `/tmp/suburban-round5-encoder-f99hqi68/before`.

## Causa e correção

O perfil de 720 updates reais de 0,25 s com `fastForward=true` e `fastForward2=false` (mesmos flags e passo do worker em 32×) encontrou um pico de **650,26 ms na fase cívica do minuto 5550**. A geração da primeira descrição artística em justiça construiu as cenas de vocabulário. O perfil V8 localizou `construirCenasAbertas → generoDoLema → classificarPalavraCompleta → identificarClasses → catalogoVerbal`. A última função percorre todo o catálogo e conjuga cada candidato para construir um Map; todos os seus consumidores usam somente `.has(lema)`. O custo não depende de a palavra consultada ser um verbo.

O worker real também chama `aquecerCatalogos()` por timer dois segundos depois da inicialização. Quando esse aquecimento chega antes da primeira descrição, ele paga o mesmo custo no timer. Portanto este é um gargalo de inicialização/primeira geração; não um custo pago a cada update. Não se atribui o pico de 650 ms inteiro à conjugação, nem se traduz a economia em FPS.

`verboNoCatalogo` agora responde somente pelo lema consultado, memoizando candidatos. Mantém os mesmos critérios de evidência: formas presentes/perfeitas/gerúndio/particípio encontradas no catálogo, verbos irregulares e compostos em `por`. As classes, confiança, gênero, temas e ordem dos resultados permanecem no classificador existente. Não foi adicionado cache persistente de estado da cidade, nem alterado RNG ou a geração das cenas.

## Medição causal em processos novos

`time-lexical-warm.mjs` importa o módulo antes de iniciar o relógio e mede uma primeira consulta ou o `aquecerCatalogos` real. O arquivo `lexical-timings-abba.json` registra **ABBA ABBA**, quatro processos por fonte e modo, executados sequencialmente pelo runner. A duração inclui a inicialização dos catálogos usada pelo caminho medido; não inclui parse/import do JS. Médias:

| Trabalho frio | CPU antes | CPU depois | Parede antes | Parede depois |
| --- | ---: | ---: | ---: | ---: |
| Primeira classificação de `casa` | 735,42 ms | 197,75 ms | 737,33 ms | 198,15 ms |
| `aquecerCatalogos()` completo | 1.172,27 ms | 884,57 ms | 1.180,26 ms | 891,94 ms |

A consulta perde **537,67 ms / 73,1%** de CPU; o aquecimento usado pelo worker perde **287,70 ms / 24,5%**. A redução do aquecimento completo é menor porque ainda classifica os substantivos frequentes necessários para construir as cenas. O catálogo normalizado de palavras continua sendo construído. Não houve alteração da frequência de publicação ou dos deadlines da simulação.

Os tempos de `lexical-before.json`/`lexical-after.json` são diagnósticos de um runner com hooks e enumeração integral. **Não** fundamentam o ganho de aquecimento: esse runner serve à comparação de resultados, e sua importação/instrumentação difere do runner causal. A enumeração integral consulta todos os candidatos e, portanto, acaba pagando o trabalho que o caminho preguiçoso adia; o ganho se aplica aos usos reais parciais e ao primeiro aquecimento.

## Preservação e gates

`compare-lexical-membership.mjs` expõe somente no loader de diagnóstico o membership privado antigo e novo. Comparou **322.636 entradas**, incluindo todo `vocabulario.palavras`, formas compostas, verbos curtos, flexões, desconhecidos, valores vazios e não strings. Encontrou 452 memberships positivos e o mesmo hash. O hash de **todos os campos públicos** de `classificarPalavraCompleta` também é idêntico. As **33.642 cenas**, sua ordem, 256 frases seeded, 3.378 chamadas de RNG e o seed final coincidiram.

O teste causal `vocabulario_lazy_verbs` falha na baseline porque uma consulta de substantivo conjuga milhares de candidatos; passa com o patch. A segunda regressão conserva verbos curtos/irregulares, compostos, desconhecidos e precedência de classes/confiança. Os dois testes passaram. O gate direto de 35 testes em `vocabulario_frases`, `vocabulario_qualidade`, `cenas_qualidades` e `justice_art_narratives` também passou; o último cobre persistência de narrativas e fontes em snapshots e deltas. Logs detalhados em `lexical-regression-{red,green}.tap` e `lexical-nearest-gate-direct.tap`. `node --check js/vocabulario.js` e `git diff --check` passaram. A suíte integral não foi executada.

## Outros alvos medidos sem patch

O perfil 1× de 360 updates somou 12,55 s de CPU, com p50 de 26,99 ms e p95 de 74,23 ms. O loop de cidadãos e interiores continuam dominando, mas as maiores subárvores já foram localizadas nas rodadas anteriores. O pico diário no minuto 5760 distribuiu ~126,8 ms nos wrappers entre sociedade e economia: `relationships.daily` 34,1 ms, banco 10,2 ms, atribuição de moradia/emprego 14,5 ms e outros trabalhos. Esses tempos são aninhados e não se somam. Alterar cadência ou cachear contextos/parentesco exigiria um contrato maior; nenhum desses atalhos foi aplicado. `daily-peak-512.json` e os perfis completos preservam a evidência para a próxima rodada.
