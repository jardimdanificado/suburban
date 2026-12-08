# Preparação gráfica com e sem detalhamento do profiler

Cidade real inicial de 1.024 moradores, oito prédios e 438 plantas; modelos reais; terreno e modelos aquecidos; câmera parada; cidade pausada. Chromium 159.0.8154.6, Three 0.160.0, Linux. O probe desativa os desenhos WebGL para isolar a preparação JavaScript, sem substituir o relógio nativo.

O perfil anterior usava `profileFrame=true`. A repetição alternada demonstrou que a instrumentação por cidadão acrescenta trabalho importante e distorce sua própria medição:

| Bloco | `profileFrame` | Média por frame | p95 |
| --- | --- | ---: | ---: |
| A1 | false | 9,478 ms | 11,7 ms |
| B1 | true | 16,372 ms | 17,6 ms |
| B2 | true | 16,126 ms | 17,8 ms |
| A2 | false | 9,277 ms | 10,9 ms |

Cada bloco contém 300 frames, após 30 frames de aquecimento. O detalhamento adicionou aproximadamente 6,87 ms por frame neste cenário. Uma rodada separada, sem usar seu tempo como benchmark, contou **99 chamadas de relógio sem profiler e 4.201 com profiler por frame**. As quatro chamadas adicionais por cidadão explicam a escala observada. Os mesmos 1.024 corpos, 37 batches de corpo, 19 batches de acessórios e 64 chunks foram preparados nas quatro rodadas; não houve erros de página/shader.

O perfil V8 seguinte, com `profileFrame=false`, mediu 400 frames a 9,436 ms/frame. `CityCitizenModels.add` e o loop de entidades lideram as amostras. `appearanceFor` aparece com 207 amostras, `CityCitizenHair.add` com 187 e `hairWorldMatrix` com 105. O tempo próprio atribuído a esta última função corresponde a cerca de 0,29 ms/frame; um cache só desta matriz tem teto pequeno para justificar uma alteração chamada de grande ganho. O transporte mutável de roupas também impede dispensar a verificação de aparência por uma identidade de objeto apenas.

Os resultados são de preparação CPU estática. Não medem FPS, GPU física, cidade em movimento ou todos os estados de personagem. O desenho em SwiftShader do ensaio anterior permanece como dado separado de software; não se transfere seu resultado à GPU do usuário. O perfil V8 usa amostragem e sofre interferência do host; os blocos alternados e as contagens exatas de relógio sustentam o diagnóstico da instrumentação.

Reprodução na raiz do checkout:

```sh
node docs/investigations/performance-next-2026-12-08/graphics/profile-renderer-unprofiled.mjs /tmp/suburban-render-unprofiled 1024
```

O runner requer os caminhos locais de Playwright, Chromium e Three documentados em seu código. Ele serve somente em `127.0.0.1`, substitui a URL de Three pelo módulo local e não executa o desenho WebGL. O sandbox deste host bloqueou `listen` com EPERM; a execução fora desse bloqueio foi autorizada pela revisão automática. Dados brutos em `results.json` e perfil em `renderer.cpuprofile`.
