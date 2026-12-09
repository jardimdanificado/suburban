# Capacidade do cache de rotas internas: não promovida

Baseline `8d18e67`, Node v24.21.0. O perfil longo anterior atribuiu 7,4% das amostras inclusivas a `interiorRoute`; isso não equivale a tempo economizável só aumentando o cache. A hipótese era que o limite FIFO de 512 entradas expulsava trajetos úteis.

O [runner](compare-interior-cache.mjs) gravou 213.998 consultas externas reais durante 1.440 atualizações da cidade desenvolvida de 512 moradores, a 32×. O replay preserva ordem, mudanças de layout, argumentos e resultados. A captura não é cronometrada. Nos quatro blocos ABBA, 2.000 chamadas em cópias independentes aquecem o código fora do relógio; as consultas medidas começam com caches dos prédios vazios. O relógio inclui somente o replay de rotas, sem evolução da cidade nem renderização.

| Limite por cache | CPU/lote, média | Parede/lote, média | Heap retido após GC | Acertos de busca | Falhas de busca |
| --- | ---: | ---: | ---: | ---: | ---: |
| 512 | 1.928,779 ms | 1.928,326 ms | 7.249.308 bytes | 27.943 | 186.055 |
| 4.096 | 1.291,166 ms | 1.293,118 ms | 23.552.016 bytes | 125.823 | 88.175 |

Aumentar para 4.096 reduz a CPU desse replay em **33,1%**, mas retém **16,3 MB adicionais**, cerca de 3,25× o heap do controle. Os dois blocos com 4.096 ficaram abaixo dos dois blocos com 512. A capacidade afeta os três caches existentes: índices de busca, trajetos comprimidos e ponto caminhável mais próximo; este último teve só 159 falhas em ambos os casos. [Dados completos](interior-cache-results.json).

A economia é de 638 ms nas 1.440 atualizações, aproximadamente 0,44 ms por atualização. Comparada apenas como ordem de grandeza aos 52,68 s de CPU do perfil completo anterior, corresponderia a cerca de **1,2%**. Essa proporção é uma projeção entre cargas relacionadas, não uma medição de ganho global; não há inferência de FPS. O custo de memória cresceria também nas cidades em segundo plano. O ganho não justifica promover esse aumento como alvo grande nesta rodada. `js/city_interior_layout.js` continua com o limite de 512.

Cada coordenada de cada trajeto foi comparada ao resultado capturado, em um passe independente fora da medição. Os quatro hashes de valores são iguais. Isso prova valores e ordem dos pontos; não afirma igualdade dos aliases entre waypoints de chamadas distantes, cuja retenção pode mudar quando a capacidade muda. Os arrays retornados não ficam retidos durante o passe medido: o primeiro harness os acumulava, inflando o heap para aproximadamente 338 MB, e foi corrigido antes dos resultados acima.

O modo `compare` automatiza os subprocessos quando o ambiente permite. Neste sandbox, `spawnSync` informa `EPERM`, inclusive em uma chamada mínima; os blocos finais foram executados diretamente com `exec_command`, usando `replay DIRETORIO CAPACIDADE`, e seus JSONs foram agregados sem alterar os valores. O runner verifica agora `error` explicitamente, além do status de saída. Sintaxe e `git diff --check` passaram; nenhuma produção foi alterada por esta hipótese.
