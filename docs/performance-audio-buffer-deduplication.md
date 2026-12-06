# Cargas simultâneas de áudio — 6 de dezembro de 2026

A investigação do relato de aproximadamente 5 GB na aba encontrou uma fonte
reproduzível de alocação desnecessária em `SpatialAudio.loadBuffer()`. Duas
chamadas para um arquivo ainda ausente do cache iniciavam cargas e
decodificações separados. Ao concluir, cada chamada substituía a mesma entrada,
mas acrescentava seu tamanho ao contador. Esse contador incorreto também podia
provocar descarte prematuro de outros sons e novas decodificações.

O carregador agora compartilha uma operação pendente por arquivo. Sons
diferentes continuam carregando em paralelo. Falhas removem a operação pendente
e permitem nova tentativa. O descarte do áudio limpa as referências do cache e
impede que uma carga em andamento volte a preenchê-lo. O limite e a política
LRU do cache permanecem iguais.

## Ensaio com áudio real

Chromium headless 159.0.8154.6, V8 15.9.128.1, `AudioContext` a 48 kHz.
O ensaio usa o arquivo local `data/audio/world/saw.ogg`, mono, com 2.089.751
amostras e duração de 43,536479 segundos. Cada rodada executa 32 chamadas
simultâneas para o mesmo som com cache vazio. O jogo permite até 32 vozes de
pessoas simultâneas; isso não significa que todas sempre solicitem esse som.

A fonte anterior veio de `6b0e116:js/spatial_audio.js`. As versões anterior e
corrigida rodaram no mesmo navegador, na ordem antes/depois/depois/antes,
com um contexto de áudio novo por rodada. As duas repetições de cada versão
produziram os mesmos totais:

| Medida por rodada | Antes | Depois |
| --- | ---: | ---: |
| Chamadas a `fetch` / decodificações | 32 / 32 | 1 / 1 |
| Buffers distintos entregues | 32 | 1 |
| Dados decodificados distintos | 267.488.128 bytes | 8.359.004 bytes |
| Dados efetivamente no cache | 8.359.004 bytes | 8.359.004 bytes |
| Contador do cache | 267.488.128 bytes | 8.359.004 bytes |

Nesse cenário, a correção evita **259.129.124 bytes, ou 96,875%**, de dados
decodificados duplicados. Os resultados medem os dados dos `AudioBuffer`s
entregues às chamadas, e não o pico de RAM do navegador. Não incluem memória
temporária do decodificador, RSS, GPU ou FPS. O ensaio não reproduziu nem
explica sozinho o pico relatado de 5 GB.

O ensaio do jogo completo com 512 habitantes foi interrompido ao atingir o
limite conservador de RSS somado dos processos do navegador de teste, antes de
confirmar o estado regular de renderização. Esse total inclui processos
compartilhados e usa renderização por software. Ele não serve para comparar
com a memória da aba na captura nem para afirmar redução de RAM do jogo.

## Verificação

As seis regressões novas cobrem compartilhamento de 32 chamadas, cargas de
arquivos diferentes, ordem e tamanho do LRU, nova tentativa após falhas de
download ou decodificação e descarte durante essas duas etapas. Antes da
correção, cinco falharam; depois, todos os 33 testes de áudio passaram:

```sh
node --test --test-isolation=none tests/spatial_audio.test.mjs
node --check js/spatial_audio.js
node --check tests/spatial_audio.test.mjs
git diff --check -- js/spatial_audio.js tests/spatial_audio.test.mjs
```

A suíte completa do projeto não foi executada. As alterações locais anteriores
no descarte das geometrias dos cidadãos e nas fachadas foram preservadas.

[Dados do ensaio no navegador](performance-audio-buffer-deduplication-results.json).
