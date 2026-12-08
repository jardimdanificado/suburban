# Transporte: novas hipóteses medidas

Baseline `8e7f872`, Node v24.21.0. A carga é a gravação do worker real de 512 moradores, a 1×, da rodada anterior: `/tmp/suburban-round5-state-replay.bin`. Mantém todos os IDs e aliases. As medições abaixo não incluem renderização nem evolução da cidade.

## Coordenadas compactas: contrato novo não justificado

Um protótipo transforma somente `FrozenObject` com exatamente os campos numéricos ordenados `x/y/z` em um tipo de wire `FrozenPoint`, com três slots em vez de seis. O receiver atribui as três componentes diretamente e congela o objeto, evitando a limpeza genérica de campos. Isso testa um teto maior que o protótipo da rodada anterior: dispensa também o Set de IDs novos. O protótipo fica em `/tmp`; nenhum contrato de produção foi adicionado.

O [controle ABBA ABBA](compare-point-wire.mjs) pré-clona toda a gravação antes de medir `apply`, aquece o estado inicial e cinco pacotes, e aplica os 28 deltas restantes. CPU média: 758,11 → 742,08 ms por lote, apenas 2,1%, com variação entre blocos maior que essa diferença. Os oito checkpoints completos têm o mesmo hash, incluindo IDs e referências.

O [controle de clone independente](point-wire-clone-results.json) registra 62.336 coordenadas nos 28 deltas. O JSON de referência passou de 44.923.437 para 44.113.069 bytes, somente 1,8%; isso não mede os bytes binários de `postMessage`. A CPU média de `structuredClone` passou de 5.257,16 para 5.207,39 ms por lote, menos de 1%. Não há ganho material consistente para justificar um novo tipo negociado de protocolo.

[Dados de aplicação](point-wire-results.json). Nenhuma alteração em `js/city_state.js` foi promovida por essa hipótese.
