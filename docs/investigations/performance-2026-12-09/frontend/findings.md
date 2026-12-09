# Chuva recria grafites fora da câmera na thread principal

Baseline: `cdd1e33` (clima). Nenhum código do produto foi alterado. A revisão dos relatórios anteriores não encontrou medição deste acoplamento, introduzido pela chuva; os relatórios anteriores de arte/campanhas tratavam retratos, superfícies e caches distintos.

## Causa confirmada

`updateCityWeather` aplica desgaste a todos os grafites elegíveis e expostos a cada cinco minutos de chuva (`js/city_weather.js:127–162`). A primeira quantidade positiva de `rainWear`, por menor que seja, muda `Math.ceil(visibleWear*8)` de zero para um (`js/city_renderer_3d.js:892–893`).

Essa etapa entra na chave da representação. `syncUrbanArt` descarta geometria/material/textura e chama `addStreetGraffiti` para reconstruir o objeto (`js/city_renderer_3d.js:898–901`). A verificação de visibilidade acontece somente depois (`js/city_renderer_3d.js:924–926`). Obras inteiramente fora da câmera também são rasterizadas novamente no mesmo callback síncrono. A função de desenho inclui `drawPixelText`, que cria canvas auxiliares, lê e transforma pixels (`js/pixel_text.js:3–27`).

O gargalo novo é a invalidação simultânea provocada pelo clima, sem separar a reconstrução visual da chuva física e sem limite de trabalho por frame. Também aparece ao cruzar as etapas seguintes de desgaste; não acontece em cada minuto de chuva. `artRevision` por si só provoca reavaliação, mas não recriação quando a etapa visual permanece igual.

## Reprodução e evidência

O runner usa Chromium 159.0.8154.6, Canvas2D real e Three r160 real. Cria 32, 128 ou 512 grafites de uma célula em pavimento, com altura calculada por `surfaceElevation`. O viewport fica em `[0,10]²`; todas as obras ficam a partir de `(30,30)`. A primeira construção ocorre antes das medições. Nenhum WebGLRenderer é criado: são tempos de parede da preparação e rasterização Canvas2D na thread principal, incluindo possíveis pausas de GC/agendamento, não tempo de GPU nem FPS.

São seis lotes na ordem 32/128/512/512/128/32. O controle altera `rainWear` explicitamente, primeiro cruzando uma etapa e depois permanecendo nela. Em seguida o runner zera o desgaste, reconstrói fora da medição e chama **a rotina real `updateCityWeather`** com seed 1337 no minuto 595, quando `weatherAtMinute` produz garoa de intensidade 0,2702495. A alteração de desgaste real é cerca de 0,0008783; ela basta para atravessar a primeira etapa. O tempo da simulação da chuva fica fora do tempo de `syncUrbanArt` abaixo.

| Obras sintéticas, todas fora da câmera | Recriadas após chuva real | Tempo da preparação, duas execuções |
| ---: | ---: | ---: |
| 32 | 32 | 108,9 / 113,4 ms |
| 128 | 128 | 378,5 / 414,2 ms |
| 512 | 512 | 1.983,0 / 3.004,3 ms |

Todas as verificações automáticas passaram: revisão de arte aumenta em um; todas as obras recebem desgaste; todas são recriadas; zero obras ficam visíveis; zero erros de página. As mudanças explícitas dentro da mesma etapa custam 0–1,4 ms e recriam zero objetos. O controle inicial de 128 obras teve uma amostra de 54,1 ms sem recriação, registrada integralmente: há ruído de GC/agendamento e não se trata cada tempo isolado como atribuição precisa de CPU.

No controle de mudança de etapa são substituídos 2.097.152 / 8.388.608 / 33.554.432 pixels de textura, respectivamente. Em RGBA8 isso corresponderia a 8/32/128 MiB de payload por rodada. Não é leitura de RAM ou VRAM: não houve upload WebGL e canvases temporários acrescentam outras alocações.

As cardinalidades são **cargas sintéticas de estresse**; o ensaio não comprova que uma cidade típica tenha 512 grafites expostos. Uma inspeção separada do fixture desenvolvido de 512 cidadãos/minuto 5520 encontrou somente quatro obras elegíveis e expostas. Não se extrapola o congelamento de segundos para essa cidade. O mecanismo é relevante já com dezenas de obras e ocorre com câmera parada, sem obras visíveis.

Um primeiro ensaio de acionamento climático colocava `support.position.z=0` em pavimento com altura superior. A chuva corretamente o considerou coberto e não houve desgaste. Esse resultado foi descartado como prova do gatilho. O runner final usa altura real e asserts que falham se o gatilho não ocorrer. Os resultados finais abaixo substituem os ensaios preliminares.

**Direção de correção:** registrar invalidação de obras fora da câmera sem rasterizá-las imediatamente; conservar a última representação até reconstruir a versão necessária. Ao voltar a câmera, aplicar orçamento de reconstrução para evitar transferir o mesmo pico para o primeiro frame visível. Avaliar textura base preservada e desgaste em shader/máscara para eliminar rasterização completa. Preservar fontes, qualidade, camadas, limpeza e descarte; nenhuma dessas alternativas foi implementada ou validada aqui.

**Aceitação sugerida:** chuva em obras fora da câmera não cria canvases/texturas; obras visíveis mostram o mesmo desgaste; mudanças de câmera não geram uma fila síncrona sem limite. Medir quantidade de obras reconstruídas, pixels rasterizados e tempo máximo por frame, pois draw calls baixos não revelam esse trabalho anterior ao desenho.

[Runner](rain-art-browser.mjs) · [Dados finais](rain-art-browser-results.json).

```sh
node docs/investigations/performance-2026-12-09/frontend/rain-art-browser.mjs
```

Dependências locais utilizadas: Three `/tmp/suburban-three-0.160.0.mjs`; Playwright `/usr/lib/chatgpt/resources/cua_node/lib/node_modules/playwright-core/index.mjs`; Chromium `/home/jardel/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`. O servidor atende somente `127.0.0.1`; o sandbox exigiu permissão para esse bind. O runner não depende do save em `/tmp`.

## Triagens que não justificam prioridade semelhante

- **Partículas de chuva:** 720 gotas em cidade restaurada real de 25 prédios custaram aproximadamente 0,020 ms por atualização estável de CPU em Node. Rebuild forçado por revisão estrutural custou 2,24 ms. Cobertura é consultada apenas no rebuild, embora cada gota faça duas consultas completas de telhados. O upload de posição é marcado mesmo pausado; não foi demonstrado gargalo importante. Sem GPU medida.
- **Geometrias de animais com sujeira:** o helper novo usa `source.clone()` e duplica atributos estáticos. Clonar uma vez as 832 poses reais do catálogo, capacidade 16, acrescenta 37.630.976 bytes de atributos: 27.058.176 bytes são cópias das fontes. Fontes mais clones somam 64.689.152 bytes. É um teto do catálogo, não retenção observada de uma cidade; não sustenta alegação de grande lentidão real. Os modelos de cidadãos já compartilham seus atributos estáticos por outro caminho.
- **Shader de umidade:** há cálculo procedural por fragmento mesmo com umidade zero, mas nenhuma medição de GPU foi feita. Permanece hipótese de investigação, sem promoção como causa comprovada.

O [probe auxiliar](geometry-and-rain.mjs) e seus [dados](geometry-and-rain-results.json) registram essas triagens. Ele também depende do fixture `/tmp/suburban-developed-512/developed-state.json`. Nenhum tempo da triagem deve ser somado aos tempos do benchmark de arte.
