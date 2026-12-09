# Coordenadas internas repetidas e transferência de estado

Referência: `a697324`. A mudança fica em `city_interior_layout.js`.

O cache de caminhos guarda até 512 rotas por layout. Ao construir outra rota ou reconstruir uma rota expulsa, o código recriava os mesmos pontos de caminhada e degraus como objetos congelados. Cada identidade nova precisava de um registro novo no grafo enviado pelo worker, mesmo quando suas coordenadas já haviam sido transmitidas por outra rota. Trilhas de moradores também conservam esses pontos, prolongando sua presença nos pacotes.

Agora o nó de caminhada guarda seu ponto imutável quando ele realmente é retido pela compressão da rota. Os dez pontos de cada lance de escada também pertencem ao layout. O sentido descendente usa uma cópia invertida da lista. A quantidade de rotas continua limitada a 512; o novo conjunto de pontos é limitado pelos nós e andares do próprio layout. A invalidação existente do layout descarta ambos os conjuntos ao mudar a geometria. Cada viajante recebe sua própria fila mutável; o destino solicitado continua sendo copiado, incluindo propriedades adicionais.

## Medição com simulação e grafo reais

A mesma cidade desenvolvida de 512 moradores foi restaurada em quatro processos separados, na ordem antes/depois/depois/antes. Foram executados 720 updates de `.25`, do minuto 5520 ao 6240, com fastForward, RNG determinístico e relógio fixado dentro de cada update para preservar os prazos dos planejadores. A cada 50 updates, o grafo foi codificado, copiado com structuredClone e aplicado em outro CityStateGraph. A última atualização também envia um pacote, totalizando 15 deltas. A sincronização inicial fica fora da medição.

As cópias de código diferem somente em `city_interior_layout.js`; ambas usam o banco anterior a esta rodada. A cópia medida tem o mesmo algoritmo de produção, incluindo criação tardia dos pontos após a compressão. Hashes da captura e dos módulos estão em `route-transfer-results.json`.

| Medida nos 15 deltas | Antes | Depois | Redução |
|---|---:|---:|---:|
| Novos registros congelados `{x,y,z}` | 55.870 | 12.237 | 78,1% |
| Total de registros enviados | 224.319 | 180.669 | 19,5% |
| Bytes JSON dos pacotes | 50.257.861 | 46.529.548 | 7,4% |
| CPU de encode, média ABBA | 4.054,6 ms | 3.721,4 ms | 8,2% |
| CPU de structuredClone | 580,1 ms | 493,6 ms | 14,9% |
| CPU de apply | 1.045,4 ms | 747,4 ms | 28,5% |
| CPU das três etapas somadas | 5.680,1 ms | 4.962,4 ms | 12,6% |

O volume de registros/bytes foi idêntico entre as duas repetições de cada implementação. Cada tempo de transferência depois foi menor que os dois valores anteriores na respectiva etapa. A soma de simulação e transferência variou de 30,2–34,6 s antes e 29,6–32,1 s depois; média 32,4→30,9 s. Essa diferença total é pequena diante da variação, portanto não sustenta uma previsão de FPS nem um ganho total estável. Houve uma breve sobreposição de diagnóstico de economia durante a terceira execução; os tempos registrados são CPU da thread, mas as condições não são uma bancada isolada.

Os bytes são a representação JSON para comparação de volume, não o tamanho binário do structured clone. O harness não inclui navegador, GPU, envio de movimento, fila de mensagens ou agendamento real do worker. Ele executa os mesmos flags do grafo usados pelo worker, incluindo caminhos omitidos, necessidades/posições compactadas e patches de campos.

## Preservação e regressão

Após cada execução, um grafo novo exporta e decodifica o estado integral. Os quatro resultados foram serializados e comparados com `assert.deepStrictEqual`, preservando ciclos, coleções e todos os campos de estado. Os valores são iguais; a identidade compartilhada dos pontos imutáveis muda intencionalmente. Não houve remoção de moradores, trilhas, trajetos ou eventos.

Os três testes novos cobrem expulsão real de mais de 512 rotas, reutilização dos pontos após expulsão, filas independentes, ordem e identidade de degraus na subida/descida, metadados do destino, revisão do layout e mudança da posição do edifício. Dois falham na referência e os três passam com a correção. O gate de trajetos, interiores, movimento e sincronização passa com 38 testes. A revisão independente não identificou problemas.

## Reprodução

O comparador aceita duas cópias de código e uma captura JSON de CityStateGraph. A captura atual foi gerada pelo `profile-developed.mjs` de `docs/investigations/performance-next-2026-12-08/simulation`, argumentos `512 4320 720 /tmp/suburban-developed-512`. Ela fica em `/tmp`, pois tem cerca de 49 MB. Regenerar com outra revisão pode produzir outra cidade; o comparador registra o SHA-256 do input.

```sh
node docs/investigations/performance-more-2026-12-09/transport/compare-route-geometry.mjs \
  /path/to/before /path/to/after /path/to/developed-state.json 720 /tmp/route-results.json
```

Quando o ambiente impede criar subprocessos, a alternativa usada nesta execução é chamar sequencialmente o modo `run BEFORE FIXTURE 720 DIR/0.bin`, depois `run AFTER FIXTURE 720 DIR/1.bin`, `run AFTER FIXTURE 720 DIR/2.bin` e `run BEFORE FIXTURE 720 DIR/3.bin`. O modo `verify DIR OUTPUT FIXTURE BEFORE AFTER` compara os quatro estados e agrega os resultados. O diretório DIR deve existir. A coleta de métricas e a verificação final são iguais nas duas formas.
