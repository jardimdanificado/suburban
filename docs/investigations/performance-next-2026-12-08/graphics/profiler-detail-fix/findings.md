# Redução do custo do profiler gráfico

O profiler padrão media quatro fronteiras por cidadão em cada frame. A cidade real inicial de 1.024 moradores fazia 4.201 chamadas de `performance.now()` por frame, contra 99 sem profiler. O custo da instrumentação participava das próprias fases que pretendia medir.

O renderer agora mantém os tempos agregados de terreno, cidade, entidades, loop, preparação restante e WebGL quando o profiler está habilitado. O detalhe por cidadão exige a opção explícita **`?profile&profileCitizenDetails=1`**. Sem ela, `frameProfile.citizenDetails` é `false` e os três tempos de cidadão são `null`; a captura do app indica `off (profileCitizenDetails=1)` e o painel mostra `n/d`. Um zero numérico continua significando uma medição realizada com resultado zero. Não há amostragem nem estimativa silenciosa.

O flag do renderer é `profileCitizenDetails === true`, subordinado a `profileFrame`. A query sozinha, sem `profile`, não habilita a instrumentação. O flag altera somente os relógios e o relatório; não muda animações, modelos, visibilidade, quantidade de cidadãos ou qualidade gráfica.

## Medição antes/depois

Chromium 159.0.8154.6, Three 0.160.0, Linux. A cena determinística gerada tem 1.024 moradores, oito prédios, 438 plantas e 64 chunks aquecidos; cidade e câmera estão paradas. O ensaio mantém o profiler agregado habilitado nas duas versões. Cada bloco contém 300 frames, após aquecimento. A fonte anterior exata foi capturada antes da alteração e seu SHA está no JSON.

| Bloco | Versão | Média por frame | Chamadas de relógio/frame |
| --- | --- | ---: | ---: |
| A1 | Antes | 16,301 ms | 4.201 |
| B1 | Depois, padrão | 10,155 ms | 105 |
| B2 | Depois, padrão | 10,405 ms | 105 |
| A2 | Antes | 16,706 ms | 4.201 |

A média caiu de **16,504 para 10,280 ms/frame (37,7%)**, neste trecho CPU com profiler habilitado. O controle que habilita novamente o detalhe na versão atual retornou a 4.201 chamadas/frame e 16,802–17,285 ms/frame. Os agregados continuam medidos pelo relógio nativo; o detalhamento continua disponível com seu custo explícito.

O ensaio desativa apenas as chamadas de desenho WebGL para isolar a preparação CPU. Não mede FPS nem a GPU do usuário. Não demonstra ganho no jogo com o profiler desligado. A [investigação anterior](../unprofiled-1024/findings.md) mede separadamente o caminho sem profiler, próximo de 9,4 ms/frame nessa cena.

## Preservação e testes

Nas quatro rodadas, o mesmo hash `b34ae575a86d3b143a07ec245e2bcc7509cc33fa2d8335c7dca956cf11b41806` cobre 80 batches ativos de corpos, cabelo e acessórios: chaves, contagens, matrizes de instância, cores e atributos de geometria cujo nome começa com `instance`. As 1.024 instâncias de corpo, 37 batches de corpo, 19 batches de acessórios e 64 chunks coincidem. O hash não cobre pixels finais ou todo o estado da simulação. Não houve erros de página ou shader observados.

Os 15 testes de configuração/formatação, contadores de frame, camadas de rastros e estradas passaram em [profiler-detail-tests.tap](../profiler-detail-tests.tap). Os testes distinguem opção ausente, valores inválidos, detalhe habilitado sem profiler, `n/d` e zero medido. Sintaxe de `app.js`/`renderer_3d.js` e `git diff --check` passaram. Não foi executada a suíte integral.

## Reprodução

[Runner](../benchmark-profiler-detail.mjs) e [dados brutos](results.json). O runner usa Playwright/Chromium e Three locais nos caminhos indicados no código, servidor restrito a `127.0.0.1` e nenhum desenho WebGL. A fonte anterior pode ser reconstruída a partir do renderer desta alteração usando [renderer-detail-baseline.patch](../renderer-detail-baseline.patch):

```sh
patch -o /tmp/suburban-profiler-detail-before.js js/renderer_3d.js docs/investigations/performance-next-2026-12-08/graphics/renderer-detail-baseline.patch
BEFORE_RENDERER=/tmp/suburban-profiler-detail-before.js node docs/investigations/performance-next-2026-12-08/graphics/benchmark-profiler-detail.mjs /tmp/suburban-profiler-detail 1024
```

`patch -o` escreve a cópia de controle em `/tmp`, preservando o checkout. Alterações futuras do renderer podem exigir um checkout desta versão para aplicar a reconstrução. O JSON conserva os hashes das duas fontes medidas.
