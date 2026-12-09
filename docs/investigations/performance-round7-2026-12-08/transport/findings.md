# Transporte: preservação do contrato de Map

Baseline `8d18e67`, Node v24.21.0. Nenhuma alteração de produção em `city_state.js`, bridge ou worker foi promovida nesta rodada.

O protótipo [da rodada anterior](../../performance-round6-2026-12-08/transport/compare-map-append.mjs) reduzia o custo de aplicação e cópia enviando somente o sufixo de Maps crescentes. A revisão encontrou uma diferença de comportamento: a aplicação atual de um Map completo limpa e restaura suas entradas. Um append com apenas `set(suffix)` conserva substituições, remoções e reordenações locais feitas pelo espelho. `bindCityState` também pode escrever em Maps após adoção. Comparar somente com `previous` não resolve todos os casos: um `encode()` intermediário no mesmo grafo pode substituir esse baseline local.

[Prova executável](prove-append-contract.mjs): a origem conserva `a=1` e acrescenta `e=5`, enquanto o espelho altera `a` localmente. O pacote completo restaura `a=1`; o protótipo conserva `a='local'`, tanto com quanto sem um encode intermediário. O script confirma essa divergência e termina com sucesso. Métodos customizados `clear/set` e iteradores suspensos também exigiriam revisar o contrato antes de promover essa extensão. Não foi acrescentado um protocolo negociado sem essa preservação.

Foi medida uma alternativa sem mudar o pacote: verificar o conteúdo real do Map contra o prefixo **completo recebido**, preservar o prefixo somente se todos os pares coincidirem e usar o caminho completo nas divergências. Esse controle é um teto de benefício de evitar reinserções; ainda não trata todos os efeitos de iteradores/getters customizados e não foi promovido.

O [replay ABBA ABBA](compare-map-prefix.mjs) usa a gravação real `/tmp/suburban-round5-state-replay.bin` (512 moradores, 1×), cinco deltas de aquecimento e 28 medidos. Todos os pacotes são pré-clonados; o relógio exclui carga, clone e hash. CPU média por lote: **678,896 → 683,476 ms**, piora de 0,7%, com blocos sobrepostos. Os oito checkpoints completos preservaram o mesmo hash. Sem benefício consistente, não há justificativa para acrescentar esse caminho à aplicação.

[Dados brutos](map-prefix-prototype.json). Essa comparação mede aplicação do grafo; não representa `postMessage` real, evolução da cidade ou FPS.

```sh
node docs/investigations/performance-round7-2026-12-08/transport/prove-append-contract.mjs
node --expose-gc docs/investigations/performance-round7-2026-12-08/transport/compare-map-prefix.mjs
```
