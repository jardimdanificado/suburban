# Alocação temporária no sincronizador de estado — 6 de dezembro de 2026

Referência: `5d4a7a3` (`otimização 10`). A investigação dos picos relatados de
4–6 GB encontrou alocação evitável no `CityStateGraph.encode()`, mesmo quando
nenhum nó muda. **O pico de 4–6 GB não foi reproduzido.**

## Mecanismo e mudança

O visitante recursivo captura as variáveis `object` e `data` em callbacks
usados somente em alguns ramos: registros sociais congelados e coleções novas.
No V8 usado pelo ensaio, isso cria um contexto de função em cada chamada do
visitante, inclusive quando uma referência já visitada retorna imediatamente.
O bytecode confirmou `CreateFunctionContext` antes desses retornos.

As capturas agora pertencem aos blocos que usam os callbacks. A ordem das
chamadas `Map.forEach`, `Set.forEach` e dos leitores de campos continua igual.
O percurso de `Object.keys(object)` também usa índice sobre o mesmo array de
chaves, evitando o iterador por objeto nesse visitante. O snapshot de chaves
continua preservando a semântica quando um getter modifica o objeto.

Não há mudança no formato dos pacotes, seleção de campos, cadência, detalhes
gráficos ou regras da cidade. O cache adicional de tokens testado durante a
investigação não foi mantido: acrescentava memória retida por benefício menor.

## Resultado no navegador

O ensaio em Chromium headless `158.0.8127.36`, V8 `15.8.62.31`, confirmou
redução de **27,31% na alocação acumulada do encoder**. A cidade real tem
1.024 habitantes e 115.610 nós, no minuto 576. Dois encoders independentes
percorrem a mesma cidade parada, com cinco aquecimentos por versão. A fonte
anterior à edição foi preservada e servida separadamente da versão corrigida.

O mesmo processo executa ABBA, com 32 encodes por rodada e HeapProfiler a cada
32.768 bytes, incluindo objetos já coletados. Todas as rodadas geraram zero
nós alterados.

| Alocação acumulada, MB decimais | Antes | Depois |
| --- | ---: | ---: |
| Rodadas individuais, 32 encodes cada | 382,26 / 364,76 | 279,12 / 263,87 |
| Média dos 32 encodes | 373,51 | 271,49 |
| Média por encode | 11,67 | 8,48 |

Foram aproximadamente **3,19 MB menos lixo temporário por encode** nesse
navegador. O heap após GC permaneceu em aproximadamente 132,67 MB nas duas
versões. Isso confirma menor atividade de alocação, sem demonstrar redução
de pico de RAM. Não há comparação de pico de RSS, memória de GPU ou FPS.

## Resultado no Node

Ambiente: Node `v24.21.0`, V8 `13.6.233.17-node.53`, Linux x64. Cidade real com
1.024 habitantes, mapa 256×256 e seed 1337. Após inicialização, o ensaio avança
96 minutos da cidade com 96 atualizações de 0,25 segundo, estabelece o estado
compacto e aquece quatro encodes. A região medida executa 32 encodes sem novas
atualizações da simulação. Cada processo percorre 115.610 nós alcançáveis.

O HeapProfiler usa intervalo de 32.768 bytes e inclui objetos já coletados por
GC minor ou major. Quatro processos independentes foram executados na ordem
antes/depois/depois/antes. Nenhum deles produziu nós alterados na região medida.
MB nesta seção significa 1.000.000 bytes.

| Medida | Antes | Depois |
| --- | ---: | ---: |
| Alocação acumulada nos 32 encodes, média | 1.600,53 MB | 653,32 MB |
| Alocação por encode, média | 50,02 MB | 20,42 MB |
| Alocação por encode, execuções individuais | 50,00 / 50,04 MB | 20,47 / 20,37 MB |
| Heap JS após GC, execuções individuais | 194,7 / 194,8 MB | 192,8 / 193,1 MB |

Resultado no Node: **59,18% menos bytes alocados nesse percurso**, cerca de
**29,60 MB de lixo temporário evitado por encode**. O perfil amostra alocações;
esses totais são estimativas, não contagem exata de todos os objetos.

A magnitude difere da medição em Chromium porque a versão do V8 e o ambiente
de execução são diferentes. O percentual do Node não deve ser transferido
para o navegador do usuário.

**1,60 GB alocados ao longo de 32 encodes não significa 1,60 GB simultaneamente
na RAM.** O GC recicla objetos durante o ensaio. A diferença de heap retido
após GC é pequena. Os tempos sob HeapProfiler constam nos dados brutos, mas não
fundamentam uma afirmação de ganho de CPU, FPS ou redução de pausas.

## Diagnósticos que delimitam a conclusão

Os ensaios abaixo usam a versão anterior à correção e não medem seu benefício:

- Transporte com cidade e espelho reais: heap após GC passou de 101 MB para
  237 MB ao manter cidade, encoder, receptor e espelho. Após 24 ciclos chegou
  a 327 MB. Um ponto observou 456 MB antes do GC e 329 MB depois. O pacote
  inicial tinha 15,74 MB serializados; deltas amostrados ficaram entre
  0,51 e 1,78 MB. Isso não reproduziu os gigabytes relatados.
- Simulação isolada: cidade restaurada com 1.024 habitantes, sem desenho ou
  transporte periódico, avançou de minuto 480 para 1.200. Maior heap amostrado:
  531,88 MB; RSS amostrado: 897,68 MB. Heap final após GC: 174,69 MB. RSS inclui
  memória reservada pelo runtime, código e buffers; não equivale ao heap vivo.
- Montagem de 720 quadros de cidadãos: aproximadamente 706,85 MB de alocação
  acumulada, com maior participação de `CityCitizenModels.add()`. Esse ensaio
  usa Three.js 0.160.0 e assets reais, mas não executa desenho WebGL.
- Carregamento explícito de todas as 291 poses: aproximadamente 430,15 MB de
  ArrayBuffers após GC. O preload normal carrega apenas uma parte; essa carga
  forçada não representa a inicialização normal do jogo.
- Navegador headless, 1.024 habitantes, 30 segundos a 1× e 30 segundos a 16×:
  maior heap JS amostrado da página: 412,39 MB; do worker da simulação:
  306,28 MB. O heap da página após GC explícito ficou em 198,08 MB. Os backing
  stores são reportados separadamente nos dados brutos; essas medidas não
  contabilizam toda a RAM dos processos do navegador ou da GPU. A consulta
  separada dos metadados da interface falhou; não se infere o progresso da
  cidade a partir dela.

O navegador também mostrou bilhões de bytes **acumulados** em alocações durante
o minuto observado, enquanto o heap vivo permaneceu muito menor. Isso confirma
atividade de alocação e coleta, mas não identifica sozinho a causa dos picos
do usuário. Não foi feita comparação antes/depois de pico de RSS, VRAM ou FPS.

## Preservação do comportamento

- Pacote inicial completo de 80.027 nós e 32 pacotes de uma cidade evoluindo
  coincidiram por `assert.deepEqual`. Cada delta continha de 3.323 a 12.043 nós
  alterados; o ensaio terminou no minuto 607.
- Cinco casos adicionais produziram 30 pacotes iguais: getters com mutações,
  accessor omitido, Map e Set com `forEach` customizado, registro social
  congelado com getters ordenados e Proxy que altera propriedades.
- Sintaxe dos dois módulos alterados/adicionados e `git diff --check` passaram.
- 19 testes focados do protocolo de estado passaram. A suíte completa do
  repositório não foi executada.
- Uma comparação de CPU com duas cidades restauradas divergiu e foi descartada.
  O controle com o mesmo encoder também divergiu: investimentos, comércio e
  planejamento têm limites de tempo reais de 10–40 ms, que alteram o trabalho
  realizado. Com relógio fixo, a comparação anterior/corrigido de 512 habitantes
  e 32 rodadas preservou o mesmo hash da cidade. Esse controle verifica paridade,
  sem fundamentar ganho de CPU.

Os dados dos ensaios e diagnósticos estão em
[performance-state-allocation-churn-results.json](performance-state-allocation-churn-results.json).

## Reprodução

O benchmark aceita um checkout como argumento opcional. Para comparar versões,
use o mesmo script atual em processos independentes, alternando a ordem:

```sh
node --expose-gc scripts/benchmark-state-allocations.mjs /checkout/anterior
node --expose-gc scripts/benchmark-state-allocations.mjs
node --expose-gc scripts/benchmark-state-allocations.mjs
node --expose-gc scripts/benchmark-state-allocations.mjs /checkout/anterior
```

Parâmetros opcionais: `SUBURBAN_BENCH_POPULATION`,
`SUBURBAN_BENCH_WARMUP_MINUTES`, `SUBURBAN_BENCH_ROUNDS`,
`SUBURBAN_BENCH_MAP_SIZE` e `SUBURBAN_BENCH_SAMPLING_INTERVAL`.
`SUBURBAN_BENCH_PROFILE=/caminho/perfil.json` grava o perfil bruto. O script
reporta nós alterados, memória antes/depois/GC e fontes de alocação. Não usa
GC forçado durante os 32 encodes medidos.
