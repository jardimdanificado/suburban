# Composição horizontal e enquadramento

Frases agora aproveitam a largura do suporte antes de ganhar novas linhas. O compositor compara distribuições de palavras inteiras e penaliza linhas adicionais; depois calcula uma escala uniforme para o conjunto. Isso evita escolher letras maiores à custa de quebrar nomes e palavras em torres de fragmentos.

Usando a mensagem da captura, estilo bomb, autor 42 e parede de uma tile (`.86 × 1.64`), a composição passou de `LIND / ONAL / DO / DOS / INFER / NOS?` para `LINDONALDO / DOS INFERNOS?`. Uma faixa `768 × 256` com `A RUA É NOSSA` passou de duas linhas, ocupando 53% da largura útil, para uma linha ocupando toda essa largura. A composição conserva acentos, espaços e quebras explícitas. Sequências excepcionais com pelo menos 25 caracteres sem espaço ainda podem recorrer a fragmentos se a diferença de leitura justificar isso.

Pixo curto em uma tile normal também permanece horizontal. Colunas automáticas ficam reservadas a suportes cuja altura seja pelo menos três vezes a largura; `orientation: 'vertical'` permite pedi-las explicitamente. As letras conservam sua construção e orientação próprias.

O segundo ajuste está na ficha da obra: ela enquadra a inscrição completa com uma pequena margem, usando os limites de tinta já calculados. A prévia amplia esse recorte com escala uniforme. O plano, as quebras e a textura continuam iguais aos usados na parede do mundo.

## Fachadas com várias tiles

A busca autônoma agora compara fachadas próximas em vez de ficar presa ao primeiro prédio da lista. Em cada fachada, paredes sólidas e contínuas são reunidas em retângulos; entre os retângulos, a maior corrida horizontal vem antes da área vertical. A busca limita quantos candidatos toma de cada prédio, depois compara três usos: parede larga, parede compacta e chão. Assim uma fachada ampla ganha oportunidades reais sem eliminar assinaturas menores nem pinturas no piso.

Também aumentei o peso de escolha de fachadas: numa torre fixa de 6×4 tiles e três andares, 2.000 seeds determinísticos passaram de 34,7% para 55,1% em paredes largas (duas ou mais tiles). Paredes compactas ficaram em 23,1%, chão em 21,9%, e pinturas acima do térreo passaram de 25,6% para 36,7%. É uma comparação controlada do seletor; a frequência numa partida depende das fachadas acessíveis, ocupação e rotas existentes. O teste repete os 2.000 seeds e exige ao menos 50% de paredes largas, 18% de compactas, 17% de chão e 32% acima do térreo.

Quando a parede escolhida tem duas ou mais tiles de largura, a pintura favorece uma marca que se espalha pelo vão. Em uma amostra determinística de 240 sementes, 229 pinturas numa fachada de seis tiles e 206 numa de duas tiles ocuparam pelo menos 1,52 m de largura. As médias foram 3,49 m de 5,16 m e 1,51 m de 1,72 m, respectivamente. A amostra mantém uma parcela de marcas compactas; são medidas dos seeds testados, não uma previsão da frequência de cada estilo numa partida.

A galeria preserva a prova de faixa fina e agora inclui uma fachada 4:1, com quatro tiles de largura e a frase “MORADIA PARA TODA A GENTE QUE VIVE NA CIDADE”. O botão **Faixa de fachada** troca a inscrição para esse exemplo. A prova de navegador verifica o texto inteiro, limites de tinta, até três linhas largas e cobertura horizontal em todas as dez execuções vetoriais; os testes de composição e encaixe continuam verificando as diferentes proporções em cada família.

![Comparação de composição e enquadramento](imagens/horizontal/horizontal-antes-depois.jpg)

A primeira faixa mostra o enquadramento da ficha; a segunda mostra a parede inteira, na proporção física original. O zoom da ficha não aumenta a parede: uma frase horizontal em suporte estreito ocupa uma faixa mais baixa e exige letras menores do que os fragmentos anteriores. Suportes com várias tiles oferecem largura física adicional e, portanto, permitem inscrições horizontais maiores. A terceira faixa compara um suporte largo.

## Verificação

Os testes focados de lettering, material, estilos, fachada, blackletter e integração passaram; a contagem completa está no [log reproduzível](validacao/horizontal/testes.log). A [prova no Chromium 159.0.8154.6](validacao/horizontal/navegador.json), com rede externa bloqueada, verificou:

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
