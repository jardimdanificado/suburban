# Correção dos retratos eleitorais

Os itens 1 e 6 da auditoria foram corrigidos. O retrato busca somente o OBJ da pose escolhida e prepara corpo, camisa estampada e referencial da cabeça. Reutiliza as fontes completas caso a animação já esteja carregada. As fontes próprias são imutáveis, não entram nos mapas de animação/roupas e têm retenção LRU de 16 poses. A fila admite oito solicitações e prepara uma por vez, com pausas entre parsing, preparação corporal e as duas geometrias. Uma falha entra em cooldown de cinco segundos por pose, sem timer, para permitir o progresso das demais fotografias.

A fotografia permanece no cache enquanto alguma decoração viva usa sua identidade, inclusive fora da câmera. Cada sincronização gera no máximo uma foto nova ou suja. A textura do cartaz segue chave e revisão da foto. O carregamento assíncrono do emblema invalida a foto e mantém a imagem anterior enquanto aguarda a nova.

## Prova com fontes reais

O probe `campaign-load.mjs` usa Three.js 0.160.0 e as mesmas nove decorações da auditoria. O checkout de controle foi `/tmp/suburban-perf-update-9f39340`; os SHA-256 dos três módulos alterados coincidem com os arquivos do commit `9f39340` antes da correção.

| Medida | Controle | Corrigido |
| --- | ---: | ---: |
| OBJ adicionais buscados | 70 | 9 |
| Preparações completas de animação | 70 | 0 |
| Poses de animação retidas após carga | 82 | 12 |
| Conjuntos de roupas de animação após carga | 2.132 | 312 |
| Fontes próprias de retrato | 0 | 9 |
| Geometrias adicionais | 3.220 | 18 |
| Bytes adicionais em ArrayBuffers únicos dos atributos | 124.230.960 | 263.736 |
| CPU da thread durante carga | 5.267,88 ms | 89,46 ms |
| Maior callback síncrono observado | 114,90 ms | 6,34 ms |

Os tempos foram obtidos em processos separados com instrumentação de callbacks por `async_hooks`, enquanto outros testes também rodavam na máquina. Variam com carga, JIT e GC; não são medições de FPS nem GPU. A contagem de bytes inclui os atributos geométricos, não a RAM total do processo. O probe não inclui fotografia/readback no tempo da carga.

`campaign-source-equivalence.mjs` confirmou igualdade byte a byte de posições, normais, morphs, UVs da camisa e referenciais da cabeça nas 52 poses publicadas. Ao final da preparação dessas poses, o cache próprio manteve somente 16 fontes.

O probe original `../performance-2026-12-07/campaign-cache.mjs`, com geometria real e GPU simulada, passou de três readbacks para um após duas saídas e retornos da câmera. Nenhuma latência de GPU foi medida.

## Validação

- Retratos e cartazes: 20 testes passaram, incluindo retenção por referência, remoção da última decoração, orçamento de fotografia, atualização de identidade e emblema assíncrono fora da vista.
- Fontes: os três testes finais passaram, cobrindo frame único, equivalência com fontes completas, retenção/evicção, limite de fila, falhas 503 e recuperação.
- A execução integral local de `citizen_models.test.mjs` passou nos 37 testes carregados no início da execução. O teste adicional de cooldown foi incluído e validado na execução focada posterior.
- `git diff --check` passou.

Os resultados JSON e os logs estão nesta pasta. Reprodução a partir da raiz:

```sh
SUBURBAN_BENCH_THREE=/caminho/three.mjs node docs/investigations/performance-fixes-2026-12-07/campaign-load.mjs /caminho/checkout
SUBURBAN_BENCH_THREE=/caminho/three.mjs node docs/investigations/performance-fixes-2026-12-07/campaign-source-equivalence.mjs
SUBURBAN_BENCH_THREE=/caminho/three.mjs node docs/investigations/performance-2026-12-07/campaign-cache.mjs
node --test --test-isolation=none tests/campaign_portraits.test.mjs tests/wall_posters.test.mjs
node --test --test-isolation=none --test-name-pattern='portrait preparation|photographic source|failed photographic' tests/citizen_models.test.mjs
```
