# Composição horizontal e enquadramento

Frases agora aproveitam a largura do suporte antes de ganhar novas linhas. O compositor compara distribuições de palavras inteiras e penaliza linhas adicionais; depois calcula uma escala uniforme para o conjunto. Isso evita escolher letras maiores à custa de quebrar nomes e palavras em torres de fragmentos.

Usando a mensagem da captura, estilo bomb, autor 42 e parede de uma tile (`.86 × 1.64`), a composição passou de `LIND / ONAL / DO / DOS / INFER / NOS?` para `LINDONALDO / DOS INFERNOS?`. Uma faixa `768 × 256` com `A RUA É NOSSA` passou de duas linhas, ocupando 53% da largura útil, para uma linha ocupando toda essa largura. A composição conserva acentos, espaços e quebras explícitas. Sequências excepcionais com pelo menos 25 caracteres sem espaço ainda podem recorrer a fragmentos se a diferença de leitura justificar isso.

Pixo curto em uma tile normal também permanece horizontal. Colunas automáticas ficam reservadas a suportes cuja altura seja pelo menos três vezes a largura; `orientation: 'vertical'` permite pedi-las explicitamente. As letras conservam sua construção e orientação próprias.

O segundo ajuste está na ficha da obra: ela enquadra a inscrição completa com uma pequena margem, usando os limites de tinta já calculados. A prévia amplia esse recorte com escala uniforme. O plano, as quebras e a textura continuam iguais aos usados na parede do mundo.

![Comparação de composição e enquadramento](imagens/horizontal/horizontal-antes-depois.jpg)

A primeira faixa mostra o enquadramento da ficha; a segunda mostra a parede inteira, na proporção física original. O zoom da ficha não aumenta a parede: uma frase horizontal em suporte estreito ocupa uma faixa mais baixa e exige letras menores do que os fragmentos anteriores. Suportes com várias tiles oferecem largura física adicional e, portanto, permitem inscrições horizontais maiores. A terceira faixa compara um suporte largo.

## Verificação

Os [120 testes focados passaram](validacao/horizontal/testes.log). A [prova no Chromium 159.0.8154.6](validacao/horizontal/navegador.json), com rede externa bloqueada, verificou:

- 360 rasterizações: nove estilos, spray/rolo, quatro proporções e cinco mensagens, preservando cada caractere e os limites da tinta.
- 27 equivalências entre composição instalada no mundo e composição da ficha.
- Recorte completo da inscrição, escala uniforme e aproveitamento horizontal do painel.
- Palavras completas no caso da captura, frase curta em uma linha na faixa larga e orientação de pixo em tiles/pilares.

Não houve violações, erros de página, console ou requisição. O JPEG tem 144.308 bytes, abaixo do limite de 1.000.000 bytes por imagem. São provas controladas do compositor e do renderer; não constituem observação de uma partida longa.

Para repetir a prova atual:

```bash
SUBURBAN_BENCH_PLAYWRIGHT=/caminho/playwright/index.mjs \
SUBURBAN_BENCH_CHROMIUM=/caminho/chrome \
node scripts/validate-graffiti-horizontal.mjs /tmp/suburban-graffiti-horizontal
```

Para incluir o antes/depois, `SUBURBAN_HORIZONTAL_BASELINE` pode apontar para uma pasta com cópias anteriores de `city_graffiti_lettering.js` e `city_renderer_3d.js`. A comparação preservada acima usou essas versões anteriores; a matriz de aceitação verifica os módulos atuais.
