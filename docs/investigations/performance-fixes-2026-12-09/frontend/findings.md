# Correção da reconstrução de grafites na chuva

`syncUrbanArt` passa a verificar a janela renderizada antes de rasterizar grafites de rua e cartazes. Obras fora dela conservam a representação anterior oculta. Uma mudança de câmera invalida a chave de sincronização e solicita a versão visual atual. A física da chuva, o desgaste, o desenho, as fontes e a composição de pixels não foram alterados.

No máximo quatro representações de rua são reconstruídas por chamada; depois da primeira, a rotina também deixa de iniciar outra obra quando o lote já consumiu 4 ms. Uma obra individual ainda pode exceder esse orçamento: Canvas2D é síncrono. Representações que já existem permanecem até a substituição; obras novas aparecem à medida que são preparadas. A fila visível mantém `syncUrbanArt` ativo com a simulação pausada e se esvazia quando a versão solicitada foi construída. Obras fora da câmera não mantêm uma fila que faça varreduras a cada frame.

## Provas executadas

- As duas regressões novas passam: chuva real fora da câmera cria zero canvas, preserva os meshes anteriores ocultos, reconstrução visível tem no máximo quatro substituições por chamada, converge sem avançar minuto e reutiliza canvas após convergir; a remoção de uma obra pendente libera a fila.
- `node --check js/city_renderer_3d.js` e `git diff --check` passam.
- Gate de arte + estilos + clima: 22 passam, cinco falhas já existem em `cdd1e33`. A versão original foi carregada como módulo separado e reproduziu exatamente os cinco casos. Logs `baseline-urban-art-tests.log`, `baseline-graffiti-tests.log` e `focused-tests.log`. São fixture interior sem dados de unidades, duas mutações sem revisão de arte/estrutura, chave de limpeza inválida sem id do job e expectativa de rastros no teste anterior. Essas falhas não foram escondidas ou alteradas por este patch.
- Os testes de estilos que antes esperavam todas as obras na primeira chamada agora drenam a fila visível antes de verificar todas as fontes.
- `rain-art-command-parity.mjs` compara a versão original e a corrigida em Node com Three real e rastros determinísticos de comandos Canvas. As 32/128/512 obras produziram a mesma geometria, chave e sequência de comandos finais após chuva real e em quatro etapas posteriores de desgaste. Na chuva fora da câmera, as alocações de canvas caíram de 288/1.152/4.608 para zero. Entradas de `getImageData` são sintéticas: essa prova verifica chamadas e transformações determinísticas, e não substitui pixels reais do browser. Dados em `rain-art-command-parity-results.json`.

## Limite da validação gráfica neste ambiente

O runner `rain-art-comparison.mjs` está pronto para comparar byte a byte as texturas Canvas2D finais da versão anterior e da correção, usando o gatilho real de chuva e 32/128/512 obras. Ele intercepta módulos locais pelo Playwright e não abre servidor nem acessa rede. A execução não chegou à página: o Chromium do sandbox termina com `SIGTRAP` e `setsockopt: Operation not permitted (1)`; o executável headless-shell termina com `shutdown: Operation not permitted (1)`. As tentativas com escalada retornaram `The automatic permission approval review did not finish before its deadline` sem executar o processo. Não há dados novos de pixels reais, tempo de frame ou GPU neste diretório.

Para executar quando Chromium puder iniciar:

```sh
git show cdd1e33:js/city_renderer_3d.js > /tmp/suburban-urban-art-baseline.mjs
node docs/investigations/performance-fixes-2026-12-09/frontend/rain-art-comparison.mjs
```

As dependências Three/Playwright/Chromium são as mesmas do benchmark original. O custo de cada obra não foi removido; foi adiado fora da câmera e distribuído nas chamadas visíveis. Não extrapolar as medições antigas como ganho global de FPS.
