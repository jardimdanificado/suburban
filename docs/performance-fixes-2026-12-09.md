# Correções de desempenho — 9 de dezembro de 2026

As sete causas descritas em `performance-root-causes-2026-12-09.md` receberam correções no código. Referência das comparações: `cdd1e33d81edb60630a8b7451a186f24a9792c59`, Node v24.21.0. Alterações locais, sem commit ou publicação.

| Caminho | Correção | Evidência antes → depois |
| --- | --- | --- |
| Sujeira ambiental | Remove consultas redundantes de terreno/altura e reutiliza fontes na passagem, mantendo todos os sujeitos e contatos | CPU do subsistema −20,2% na cidade desenvolvida e −22,6% na inicial; hashes da sujeira e do estado completo idênticos |
| Chuva e grafites | Adia rasterização fora da janela e distribui as obras visíveis em até quatro por chamada, com orçamento adicional de 4 ms após a primeira | Zero canvas fora da câmera; geometria e comandos finais de desenho equivalentes para 32/128/512 obras; converge pausado |
| Limpeza do terreno | Entrega lotes de até 256 efeitos com confirmação; libera apenas o prefixo aceito; lotes seguintes usam mensagem própria sem outro encode da cidade | 512 limpezas: 131.328 aplicações/130.816 repetições →512 aplicações/zero repetições; autoridade retém 512→0 efeitos entregues |
| Entregas online | Persiste confirmação somente após ambas as finalizações; revalida ledgers antigos uma vez; só publica novo progresso parcial | 7 cargas concluídas +1 pendente, 8 tentativas: 352→58 RPCs; em 256 cidades, broadcasts/syncs de navios 8→1 e CPU local −83,6%, com hash final igual |
| Comandos online terminais | Responde sem snapshot quando recibo/pagamento já está no estado terminal comprovadamente sem mutação | Worker pausado, 1.024 habitantes, 48 comandos: 40→0 encodes, 3.993→0,99 ms de CPU; estado integral idêntico |
| Welcome online | Adota cidades e transferências antes de construir rotas, preservando ordem dos Maps e fallback para colisões de IDs | 128 cidades: 715.264→16.256 rotas alocadas, 1.313–1.659→62–103 ms de CPU; 256 cenários adicionais de equivalência |
| Filas e anúncios | Instala watchers apenas em tickets que continuam esperando; valida superfície com candidatos locais sem indexar toda a cidade | Admissões imediatas: CPU −85,6%, 409.600→0 watchers, mesmo estado; validação de anúncio: CPU −53,3% na carga isolada |

Os percentuais são das cargas indicadas, não do jogo inteiro nem de FPS. A otimização gráfica distribui o trabalho visível; uma obra individual ainda pode exceder 4 ms porque Canvas2D é síncrono. O profiler agora separa `weatherMs`, `faunaMs`, `vehicleMs` e `environmentDirtMs` para medir essas fases corretamente.

## Entrega de efeitos de limpeza

O protocolo é negociado por `stateFeatures.terrainEraseBatches`, condicionado à capacidade do encoder. O grafo mantém o campo `pendingTerrainErases` como array ordinário vazio durante essa sincronização. O primeiro lote pode acompanhar um snapshot; os restantes seguem pelo canal `terrain-erases`, sempre com um lote em voo. Cada confirmação remove apenas o prefixo enviado. Novos efeitos produzidos durante o voo permanecem na autoridade.

O consumidor acrescenta os lotes à própria fila antes de confirmar, incluindo o caminho que ignora snapshots de cidades não observadas. O renderer processa até 64 por chamada, inclusive pausado e no modo móvel sem poeira. Um atlas ainda não criado está vazio e dispensa desenho. Efeitos ainda não aceitos permanecem exportáveis; interromper observação não os descarta. Portanto a retenção histórica foi removida, mas a fila de trabalho legitimamente pendente pode crescer enquanto não houver consumidor.

Sem negociação, o formato anterior continua disponível. Saves usam encoder completo e preservam os efeitos pendentes. Remover a feature restaura o transporte anterior sem converter saves ou destruir dados. Regressões usam worker real para ACK, exportação, checkpoint, retomada de observação, compatibilidade e ausência de novos encodes para drenar lotes.

## Verificação

`npm test` foi executado na correção e em um `git archive` limpo da referência, com a mesma concorrência e ambiente. O runner informa arquivos de teste como unidades:

| Execução | Arquivos aprovados | Arquivos com falha |
| --- | ---: | ---: |
| Referência | 295 | 96 |
| Correção | 298 | 96 |

Os mesmos 96 arquivos falham nas duas versões; nenhum arquivo aprovado na referência passou a falhar. Os três arquivos novos de regressão passaram. A comparação completa está em `investigations/performance-fixes-2026-12-09/full-suite-comparison.json`. Isso não torna a suíte inteira verde: as falhas anteriores permanecem visíveis.

Depois dos ajustes finais de transporte, passaram novamente os gates de worker, bridge, exportação, background, patches de estado, simulação, clima, rede, ocupação e watchers. As novas regressões gráficas passam; as cinco falhas vizinhas gráficas e onze de filas foram reproduzidas no baseline e documentadas nos relatórios específicos. `git diff --check` e a validação de sintaxe dos arquivos alterados passaram.

## Artefatos e limite gráfico

Scripts, JSON e detalhes estão em `investigations/performance-fixes-2026-12-09/{simulation,server,frontend,lifecycle}/`. `lifecycle/terrain-erase-comparison.mjs` reproduz a entrega dos produtores reais e mostra que 50.000 efeitos deixam de adicionar 50.000 visitas ao encode de um estado inalterado.

Não foi possível executar a comparação nova de pixels reais: Chromium/headless-shell termina por syscalls bloqueadas no sandbox; as tentativas de escalada expiraram na revisão automática antes da execução. O script `frontend/rain-art-comparison.mjs` está pronto para essa verificação. A evidência gráfica disponível compara geometria e comandos Canvas determinísticos com Three real; não mede pixels reais, GPU ou tempo de frame. Os métodos de desenho não foram alterados.
