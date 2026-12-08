# Correções de performance — 8 de dezembro de 2026

As correções desta rodada partem de `36d5cc3` e dos mecanismos descritos em [performance-root-causes-2026-12-08.md](performance-root-causes-2026-12-08.md). Os números abaixo medem subsistemas; não representam FPS nem ganhos que possam ser somados. A cidade autônoma inicial da investigação não produziu lotes ou ordens em dois dias, portanto o benefício dos dois primeiros itens depende de produção acumulada.

## Proveniência de recursos

O catálogo preserva os lotes e sua ancestralidade, mas registra inclusões em um journal transitório. Lotes novos possuem uma cópia selada de seus dados; a cópia não congela nem compartilha os dados fornecidos pelo chamador. O worker adota a proveniência legada somente ao assumir autoridade. Um espelho que recodifica um save antigo continua aceitando deltas que alterem seus registros mutáveis e aliases.

O encoder revisionado reaproveita o arquivo selado, transmite inclusões e deixa seus IDs fora da descoberta recorrente de remoções. A reconciliação periódica confere o dicionário e reconhece substituições/inclusões externas. Troca do arquivo, encode sem revisão e recepção de pacote retornam à descoberta normal. O formato do protocolo permanece o mesmo; saves completos usam um encoder novo.

No ensaio final com 20.000 lotes produzidos/consumidos, estado restaurado e 32 transações diferentes, o encode médio passou de **83,52 para 2,35 ms**, incluindo uma auditoria a cada oito pacotes (mais frequente que o padrão de 64). Pacotes comuns ficaram próximos de 0,13 ms; auditorias consumiram 15,47–21,14 ms. As visitas recorrentes passaram de 70.031 para 31 nós. Os dois hashes coincidiram, e cada espelho, inclusão de ancestralidade e checkpoint completo foi conferido. O ensaio é sintético e não mede simulação, GPU ou memória total.

[Comparação reproduzível](investigations/performance-fixes-2026-12-08/resource-lot-archive-comparison.json) · [Script](../scripts/benchmark-resource-lot-archive.mjs).

## Ordens de extração

Um índice transitório por prestador substitui a filtragem de todo o histórico a cada chamada de trabalho. A primeira consulta de cada minuto audita as ordens; criação, conclusão, cancelamento, reabertura, mudança de prestador e aplicação de delta invalidam o índice. Ordem dos resultados e arrays independentes são preservados; os registros históricos continuam disponíveis.

Com 8.192 ordens terminais, três ativas de outros prestadores e 512 chamadas de trabalho por minuto, a CPU média do lote passou de **110,20 para 0,28 ms**, incluindo auditoria por minuto. Os oito cenários preservaram os hashes. [Método, testes e resultados](investigations/performance-2026-12-08/simulation/order-index-fix.md).

## Gráficos

As camadas de rastros agora são alocadas ao receber sua primeira marca. A camada temporária, a permanente e a de tinta são independentes; apagar uma camada ausente não a cria. Dimensões, formatos e qualidade permanecem iguais. No caminho WebGL2 com atlas 4096², o payload de cor vazio passa de **80 para 0 MiB**; somente rastros temporários usam 64 MiB; somente tinta, 64 MiB em vez de 144 MiB; todas as camadas ainda usam 144 MiB. Isso é orçamento derivado dos formatos, não leitura de VRAM. O preset mobile padrão pode pular a atualização de rastros.

O profiler reseta `renderer.info` uma vez por frame lógico e acumula todos os passes. Um fixture real de dois passes agora reporta duas chamadas/quatro triângulos, em vez de uma chamada/dois triângulos. Chromium 159 com Three 0.160 e renderização por software produziu pixels byte a byte iguais em sete cenários, sem erros de shader. [Pixels e contadores](investigations/performance-fixes-2026-12-08/graphics/pixels-results.json).

## Consultas menores

O online sincroniza navios pelo conjunto ativo, preservando os payloads encerrados em seu histórico. Em 100 eventos após 30.000 encerramentos sintéticos, o custo agregado passou de 111–120 para 0,48–0,51 ms, com hashes e reconexão preservados. Crimes sem `corruptionCaseId` retornam antes de buscar o catálogo de corrupção: 8.192 casos comuns deixam de fazer 1.048.576 comparações por lote. [Resultados e limites](investigations/performance-fixes-2026-12-08/lifecycle/minor-lookups-results.json).

## Verificação e pendências

O gate final de protocolo e recursos passou nos 32 testes, incluindo alias legado mutável, substituição do arquivo, coleta, reconciliação, patches, revisões, estoques pessoais e fluxo real `init → snapshot → checkpoint → export → restauração` com lote legado, estoque e ancestralidade. [Log](investigations/performance-fixes-2026-12-08/resource-lot-archive-final.tap). A [baseline dos testes de arquivo](investigations/performance-fixes-2026-12-08/resource-lot-archive-baseline-red.tap) reproduz a descoberta recorrente de 2.076 nós e o compartilhamento indevido da origem fornecida ao lote; também não possui o novo método de adoção. Gates próximos adicionais de recursos, indústria e consumo também passaram. Os gates gráficos e de Justiça/online estão nas respectivas pastas de investigação. A suíte integral não foi executada nesta rodada; os logs que contêm falhas preexistentes ou tentativas intermediárias não representam um gate integral verde.

O rebind global provocado por vegetação continua sem mudança. A evidência disponível aponta apenas 1–2 ms excedentes no cenário inicial, e a supressão genérica arriscaria índices e normalizações obsoletos. A descoberta do restante mutável do grafo continua custosa depois de cada transação. A [continuação com cidade evoluída e preparação completa da cena](performance-next-targets-2026-12-08.md) encontrou e corrigiu outros dois mecanismos: preenchimento populacional de estoques biológicos e detalhamento caro do profiler.
