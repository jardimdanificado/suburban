# Gargalos estruturais de stutter

Referência: `3dac4fe` (`stable`), Node 24.21.0. Esta rodada procura trabalho que
cresce com população/histórico e callbacks fora do tempo de `requestAnimationFrame`.
Não altera resolução, detalhes gráficos, cadências de simulação ou decisões dos moradores.

## Correções

### 1. Movimento compacto não deve manter cidadãos parados no trabalho de cada frame

O fluxo de movimento chegava a cada ~100 ms e acrescentava amostras mesmo quando
não havia deslocamento. Como o buffer visual é de 180 ms, a próxima mensagem
renovava a espera antes de ela terminar. Uma população parada continuava inteira
no mapa de interpolação, consultando colisões em cada quadro.

A ponte agora reconhece uma fila inteiramente estacionária uma vez por pacote,
retira a pessoa do trabalho por frame e conserva duas âncoras recentes para a
próxima partida. Não elimina uma viagem pendente que volta ao mesmo ponto, nem
antecipa a chegada de quem ainda está em movimento. A verificação fica no
recebimento, não no caminho quente de cada amostra visual.

Também foram removidas as segundas aplicações idênticas de poses de barco,
reboque, pesca e banco no mesmo pacote. Os auxiliares continuam sendo aplicados
antes de amostrar o movimento, preservando embarque, desembarque e assentos.
Posições internas já eram exibidas imediatamente; sua fila temporal, nunca
consumida, deixou de ser acumulada. A fila externa é reiniciada enquanto a pessoa
está dentro. Snapshots saudáveis já limitavam o acúmulo antigo; não se afirma um
vazamento ilimitado durante operação normal.

`?profile` agora publica `worker.motionApplyMs`, `worker.maxMotionApplyMs` e
`worker.motionPackets`. Apesar do agrupamento histórico chamado `worker`, esses
três campos medem a aplicação do movimento na **thread principal**. Não incluem
clonagem/desserialização pelo navegador, espera na fila ou execução de GPU.

### 2. Reconciliação habitacional: uma passagem nas moradias, não uma por prédio

`CityHousing.reconcile()` materializava/filtrava todas as moradias para cada prédio
superpopular. A correção agrupa as moradias por prédio durante a passagem que já
remove referências órfãs. O índice é local à rodada, sem invalidação persistente.

Preserva ordem dos vínculos sanitários, seleção do banheiro compartilhado,
conversão dos banheiros excedentes, referências dos objetos, aluguéis e migrações.
O trabalho de visitar moradias cai de **O(B × H)** para **O(H)**; ainda há o trabalho
necessário de percorrer prédios, cômodos e vínculos.

### 3. Apuração tributária: agregar os históricos uma vez

`collectEconomicTaxes()` filtrava o histórico inteiro de empréstimos para cada
empresa e adulto, inclusive registros já encerrados. A consulta normal de poupança
também percorria todos os depósitos por contribuinte.

A rodada agora calcula dívida ativa e poupança por cliente em passagens únicas.
Os mapas só vivem durante essa apuração: não há cache persistente sujeito a ficar
obsoleto. Juros, status excluídos, ordem de soma, frações tributárias e saldos são
preservados. Bancos com implementação personalizada de `savings` mantêm a chamada
original por contribuinte, em vez de receber uma agregação incompatível.

## Medições reproduzíveis

São workloads específicos, **não ganho de FPS do jogo completo**. Os dados brutos
estão em [performance-motion-receive-results.json](performance-motion-receive-results.json)
e [performance-structural-stutter-results.json](performance-structural-stutter-results.json).

### Ponte: 1.024 cidadãos, 600 pacotes medidos

Fixture sintética com ponte/auxiliares reais, clock determinístico, 100 pacotes de
aquecimento e seis amostras de render por pacote de 100 ms. Quatro processos em
ordem antes/depois/depois/antes. A tabela mostra a média do **tempo acumulado de
recebimento + seis interpolações**, não o tempo de um frame.

| Cenário | Antes | Depois | Observação |
|---|---:|---:|---|
| Todos parados | 2.313,4 ms | 342,9 ms | −85,2%; zero consultas de colisão |
| 25% se movendo | 2.502,5 ms | 911,8 ms | −63,6%; só os 256 móveis continuam ativos |
| Todos se movendo | 2.699,8 ms | 2.622,7 ms | Variação pequena; sem alegação de ganho expressivo |
| Todos em interiores | 1.588,5 ms | 1.275,2 ms | Sem filas temporais não consumidas |

Na população parada, o contador de consultas à grade passa de **4.915.200 para
zero** nessa janela. Limpezas populacionais de poses caem de seis para três por
pacote. Os hashes de trajetória amostrada e estado visual final coincidiram em
todos os processos e cenários. A cauda de interiores não melhorou de forma
uniforme (p95 médio 3,11 → 3,38 ms); os máximos são sensíveis a GC/agendamento e
não comprovam sozinhos redução de stutter em gameplay.

### Habitação: 128 prédios, 8.192 moradias

Fixture sintética exercitando o reconciliador real, três rodadas alternadas e um
aquecimento por versão. Mediana **139,65 → 10,51 ms**. Visitas às moradias:
**1.056.768 → 8.192**. O total antigo inclui a passagem de remoção de órfãos além
das 128 filtragens. Hashes de prédios, cômodos, moradias e instalações coincidiram.

### Tributos: 1.024 moradores, 8.192 empréstimos, 1.024 depósitos

Cidade inicial real com registros financeiros explicitamente sintéticos;
924 adultos contribuintes e seis empresas. Três pares alternados, setup/clone e
hash fora da medição. Média **298,94 → 20,94 ms**. Hashes de saldos, dívidas,
frações, arrecadação e renda dos moradores coincidiram em todos os pares.
Isso exercita a apuração diária diretamente, não uma cidade amadurecida por anos.

```sh
node scripts/benchmark-motion-receive.mjs /caminho/checkout-anterior
node scripts/benchmark-motion-receive.mjs
node scripts/benchmark-housing-reconcile.mjs /caminho/checkout-anterior
node scripts/benchmark-economic-metrics.mjs /caminho/checkout-anterior
node --test tests/motion_idle_work.test.mjs tests/housing_reconcile_index.test.mjs tests/economic_metrics_index.test.mjs
```

## Validação

- Os 11 testes novos passaram; os testes de custo foram executados em RED antes
  das correções. Cobrem limites de travessia, trajetória, parada/repartida,
  colisões pendentes, poses, interiores, teleporte, pausa, personagem controlado
  e métricas do recebimento.
- Smoke no navegador real, 2D, seed 1337, mapa 128, 64 moradores: sem erros JS;
  123 pacotes de movimento registrados. Os três módulos alterados foram carregados
  nas versões novas, sem URLs duplicadas para eles no grafo principal.
- A suíte de referência sem alterações tinha 1.924 testes: 1.725 passaram,
  197 falharam e dois foram pulados. Comparação final da suíte e replay longo
  registrados após sua conclusão.
- Não foi feita comparação de pixels, timer de GPU ou comparação antes/depois de
  FPS de uma cidade completa em 3D. O smoke 2D só verifica integração e diagnóstico.

## Gargalos ainda abertos

1. **Snapshots forçados por comando/no-op.** Probes de auditoria produziram encodes
   de 70–102 ms com delta vazio numa cidade pausada de 512 moradores. Consultas
   negativas de reserva também forçaram snapshots. Suprimir genericamente pelo
   valor de retorno seria inseguro: é preciso separar consulta, mutação e recibo
   sem quebrar a ordem comando → estado.
2. **Entidades históricas continuam raízes do grafo.** Cidadãos removidos e entidades
   destruídas podem permanecer em `entities`; isso sustenta retenção e varreduras
   que crescem com a duração da sessão. Compactar sem uma política de referências
   pode quebrar históricos, migração e identidade do transporte; não foi aplicado
   um filtro destrutivo nesta rodada.
3. **Boot/assemblagem gráfica e GPU.** O navegador registrou uma tarefa de partida
   de 8,5 s no cenário inicial 3D de 256 moradores, mas sem stack de CPU que permita
   atribuí-la com segurança. O frame mostrou 919 chamadas de desenho. Isso é pista,
   não prova de qual componente causou a tarefa longa. Sombreamento, iluminação
   noturna, construção de modelos e atualizações periódicas exigem captura
   específica; `webglMs` não é tempo real de GPU.
4. **O próprio profiler tem custo fora de sua amostra.** A captura detalhada de
   malhas/projeções acontece depois de fechar a janela de CPU do frame. Ainda não
   mede todo o tempo ocupado entre frames, desserialização ou GC.
5. **Revisões de rota misturam geometria e população.** Adicionar cidadão pode
   invalidar rotas e o medidor decidir que era cache hit antes dessa invalidação.
   Separar revisões requer revisar todos os escritores de obstáculos/topologia.

Esses limites impedem concluir que todo stutter foi eliminado. A entrega remove
trabalho estrutural demonstrado e deixa benchmarks para detectar sua volta, sem
reduzir fidelidade ou esconder lentidão baixando a frequência da simulação.
