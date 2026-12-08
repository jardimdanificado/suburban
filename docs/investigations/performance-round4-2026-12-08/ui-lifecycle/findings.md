# UI e ciclo de rede — 8 de dezembro de 2026

## Correção promovida: resumos online reconstruíam todas as rotas

`app.js` cria um único `CitySimulationBridge` para a cidade local. O fluxo online atual representa cidades remotas por diretório, resumo, mercadorias e porto; não recebe seus grafos completos nem inicia um worker local por cidade remota. Assim, a multiplicação de deserializações completas de cidades de fundo não é um gargalo presente desse fluxo.

Há outro multiplicador real. O worker local emite `summary` a cada cinco segundos (`city_sim_worker.js:135`). O app o publica por `WorldNetClient.publishSummary`; `WorldServer.handleSummary` atualiza o diretório e retransmite um `city-summary` a todos os outros clientes conectados. O código do servidor aceita novos IDs sem um limite de quantidade de cidades; rejeita somente o uso concorrente do mesmo ID. As cardinalidades de 32, 64 e 128 usadas abaixo são ensaios de escala do protocolo permitido, não uma medição de um servidor de produção com esse público.

Cada resumo recebido chamava `WorldNetCoordinator.recompute`. Essa rotina recria as **N × (N−1)** rotas dirigidas entre cidades online, recria o mapa de portos e chama `syncVessels`, que recria um navio por rota. Mesmo um resumo que só altera população, preços ou minuto reconstruía todo esse estado derivado no thread da interface. Com 128 cidades, cada mensagem criava 16.256 objetos de rota e outros 16.256 de navio.

A correção em `js/world_net.js` conserva o rebuild completo quando um resumo registra uma cidade nova ou reconecta uma cidade offline. Para cidades já online, atualiza todos os mesmos campos do diretório e reconstrói apenas a entrada de seu porto. Nome, `summary`, `goods`, minuto, coordenadas e o objeto atual de `berth` continuam seguindo a mensagem. O fallback anterior para campos ausentes/nulos e minuto não finito permanece.

A auditoria de dependências delimitou o contrato: `recompute` usa IDs e presença online para criar rotas de viagem, capacidade e frete constantes; `syncVessels` usa essas rotas e o conjunto de transferências ativas. Nome, coordenadas do porto e mercadorias não determinam classe/capacidade de navio. No protocolo atual, a classe do navio intermunicipal é sempre `cargo`; `boatClass` pertence aos veículos locais e não é lido de um resumo. Alterações de transferência continuam chamando `syncVessels`, e conexão, desconexão, welcome e eventos online/offline mantêm seus caminhos existentes. Os consumidores visuais leem os mapas e guardam referências de seleção; conservá-las entre resumos comuns evita invalidá-las.

## Comparação causal

O [runner](compare-network-topology.mjs) compara as fontes de `8eb640a` e do checkout atual, em ordem antes/depois/depois/antes no mesmo Node v24.21.0. Cada bloco aquece quatro mensagens e mede 24 resumos de cidades com membership e portos estáveis. O estado inclui uma carga em trânsito. Hashes são calculados após parar os relógios; rede, DOM e renderização não entram no tempo. Os dados integrais de cidades, rotas, portos e navios coincidem nos quatro blocos de cada tamanho.

| Cidades online | Rotas | CPU média antes por resumo | Tempo médio antes | Tempo médio depois |
| --- | ---: | ---: | ---: | ---: |
| 8 | 56 | 0,131 ms | 0,117 ms | 0,0059 ms |
| 32 | 992 | 0,907 ms | 0,929 ms | 0,0051 ms |
| 64 | 4.032 | 3,630 ms | 3,641 ms | 0,0040 ms |
| 128 | 16.256 | 17,147 ms | 17,207 ms | 0,0045 ms |

A medida de CPU do caminho novo fica abaixo da resolução útil do relógio em vários blocos; por isso não se atribui uma porcentagem exata ao custo residual. No caso de 128 cidades, os picos anteriores foram 23,24 e 32,85 ms por resumo; o maior pico novo foi 0,016 ms. Os 24 resumos de cada bloco anterior criavam 390.144 rotas e 390.144 navios; o caminho corrigido cria zero desses objetos para membership estável.

Com cada cidade enviando um resumo a cada cinco segundos, um cliente num servidor com 128 cidades pode receber aproximadamente 25 resumos remotos por segundo. O problema combina custo quadrático por resumo com essa frequência crescente. **O ganho é condicionado ao modo online com muitas cidades. Não há promessa de ganho perceptível em uma partida solo.** O ensaio não mede FPS, latência de rede nem custo do servidor.

[Resultados ABBA](network-topology-results.json). A primeira prova usou um controle que suprimia apenas `recompute`; o resultado final acima já usa o código de produção corrigido.

## Preservação e gates

O teste novo de identidade em `tests/world_net.test.mjs` falha na baseline porque um resumo comum troca o mapa de rotas e os objetos de navio. Os dois testes acrescentados verificam os ponteiros mantidos, todos os campos do diretório, mudança de nome/coordenadas/berth, carga ativa, conclusão de transferência, cidade nova, reconexão e introdução posterior de um porto. Cada transição compara os mapas incrementais com um rebuild completo.

O gate de rede passou nos **30 testes** de `world_net`, `world_server`, `world_tick_serialization` e `websocket_server`. Os quatro testes de websocket precisaram de execução com acesso a loopback: o sandbox bloqueou `listen(127.0.0.1)` com `EPERM`; a repetição autorizada passou. `node --check js/world_net.js` e `git diff --check` passaram. A suíte integral não foi executada.

[Gate final](network-nearest-gate.tap) · [Prova anterior](network-topology-red.tap) · [Prova focada corrigida](network-topology-green.tap).

## Painéis investigados sem patch

O [probe da UI](profile-ui.mjs) restaura a cidade real de 512 moradores no minuto 5.520 e exercita `CityDesktop`, `CityUI` e `ManagementCanvasUI`. Canvas e DOM são stubs; o objetivo é medir consultas, transformações e preparação de conteúdo, com o estado parado, não o desenho do navegador. Dos 35 caminhos tentados, 34 completaram. O panorama do governo não é comparável: o stub não implementa a leitura de pixels exigida pelo texto da bandeira; seu erro é conservado nos dados e excluído das medidas.

Painéis usuais custaram aproximadamente 0,4–2,1 ms por draw; necessidades chegou a 4,4 ms e a bolsa a 3,9 ms nessa execução. O app já limita o redesenho ocioso da interface a cerca de oito vezes por segundo e redesenha durante interação. Logs, listas e relatório de riqueza já têm caches; não foi demonstrado um alvo grande novo no caso padrão. Essas medidas curtas são de triagem, com aquecimento e variação do host, e não fundamentam uma correção nos painéis.

[Triagem dos painéis](ui-profile-512.json).
