# Validação da pintura procedural

Continuação da [expansão vetorial](validacao-expansao.md), agora também com duas famílias originais de blackletter e composição ampliada para fachadas horizontais. O estado atual soma **26 famílias** e **32 combinações de estilo/família**. As quatro frentes bomb são reutilizadas em throw-up; as duas frentes de bloco são reutilizadas em 3D. Paletas e acabamentos não são contados como alfabetos.

![Amostras de construção e pintura](imagens/pintura/cor-viva.jpg)

## O que mudou

- Quatro alfabetos novos de massa: bomb gancho/quilha e bubble gomos/anel, com A-Z, dígitos e ampersand próprios. Os 148 glifos dos autores históricos 0/1 dos dois estilos anteriores permanecem idênticos por fingerprints.
- Duas famílias de ponta larga: fita/angular. A projeção de um contato retangular orientado produz contraste entre traços e filetes. O filete escuro das execuções coloridas conserva contraste no muro claro.
- Throw-up vazado: contornos das anatomias bomb, conservando parede e tinta anterior dentro das letras.
- Doze paletas por autor, com contribuição do pigmento da simulação, e seis acabamentos: degradê, divisão, cromado, faixas, manchas e raios. O campo de cor pertence à composição inteira. Padrões usam a face ou o pigmento novo como máscara; trajetórias e contornos vazados também recebem os padrões quando coloridos.
- Linha externa colorida, contorno escuro, reservas de luz, reflexos nos planos e marcas pequenas de spray/escorrido. Efeitos ficam no envelope medido pelo compositor.
- Contraformas triangulares passaram a limitar o contorno pela folga interna aproximada. A sombra conserva o negativo original, e a linha externa mais larga não aumenta o anel interno. Isso corrige fechamentos, inclusive no dígito 4 dos desenhos anteriores.

As escolhas visuais e fontes estão em [cor e acabamento](cor-e-acabamento.md), [massas](expansao-massas-vivas.md) e [ponta larga](expansao-ponta-larga.md).

## Provas técnicas

A execução focada de **138 testes passou**, incluindo composição, material, anatomias, matriz de estêncil, volume, ponta larga, seleção autônoma, serialização, blackletter, grafite urbano, acesso a fachadas e amostragem da escolha entre paredes largas, compactas e chão. [Log preservado](validacao/horizontal/testes.log).

```bash
node --test --test-isolation=none \
 tests/city_graffiti_lettering.test.mjs \
 tests/city_graffiti_lettering_integration.test.mjs \
 tests/city_graffiti_material.test.mjs \
 tests/city_graffiti_mass_letters.test.mjs \
 tests/city_graffiti_block_letters.test.mjs \
 tests/city_graffiti_stencil_letters.test.mjs \
 tests/city_graffiti_styles.test.mjs \
 tests/city_graffiti_paint.test.mjs \
 tests/city_graffiti_calligraphy.test.mjs \
 tests/city_graffiti_nib.test.mjs \
 tests/city_graffiti_blackletter.test.mjs \
 tests/city_graffiti_wall_usage.test.mjs \
 tests/justice_graffiti.test.mjs \
 tests/graffiti_upper_floors.test.mjs
```

A prova no Chromium 159.0.8154.6 usou os módulos reais e bloqueou rede externa. [Relatório raster/WebGL](validacao/pintura/navegador.json).

| Prova | Casos | Resultado |
| --- | ---: | --- |
| Limites da tinta e restauração de estado | 648 | Sem violações |
| Contraformas, incluindo 4/A/&; famílias, seis acabamentos, spray/rolo, 48/128 px | 5.616 | Aberturas preservadas |
| Seis acabamentos realmente distintos em pixo/tag/ponta larga/throw-up coloridos | 24 | Bitmaps distintos |
| Determinismo de bitmap com chamadas intercaladas | 108 | Igualdade exata |
| Paleta/autoria entre palavras e diversidade das paletas | 21 | Estável e distinguível |
| Translação, escala, rotação e cisalhamento | 216 | Pintura e estado preservados |
| Parede anterior, incluindo translação local distante | 18 | Sem apagar suporte |
| Renderer instalado e material fezes em tinta única | 18 | Execução preservada |
| Cena Three.js/WebGL | 9 peças | Texturas visíveis, cache estável, erro GL zero |

A [galeria de pintura](../../tests/graffiti_paint_preview.html) permite mudar inscrição, autor, execução, ferramenta, acabamento e paleta. Os controles, retorno a tinta única e larguras 320/375/850/1440 px foram verificados, incluindo pixels em escala CSS 1:1. O atlas atualizado passou em 58 verificações para 26 famílias/32 combinações; a [prova 4:1 de fachada](composicao-horizontal.md) confere frase longa em todas as dez execuções vetoriais. [Relatórios das galerias](validacao/pintura/galeria-pintura.json) e [atlas](validacao/pintura/galeria-atlas.json); validação horizontal em [JSON](validacao/horizontal/fachada-quatro-tiles.json).

## Custo e reprodução

O material mantém duas superfícies temporárias reutilizadas e limitadas pela textura. Padrões conservam coordenadas globais, mas calculam apenas candidatos que podem atingir a região da letra. A otimização foi confrontada com **864 bitmaps exatamente iguais** à versão anterior: seis tratamentos, diferentes comprimentos, recortes deslocados e máscaras reais. Na contagem isolada de manchas, 128 letras passaram de 361.984 para 7.127 operações; 512 letras, de 2.589.184 para 13.925. Esses números medem operações do padrão, não FPS. [Prova de equivalência e custo](validacao/pintura/padroes-regiao.json).

O renderer conserva o cache de texturas e invalida as peças quando autor ou estilo muda. `index.html` aponta os módulos atualizados pelo importmap. A simulação escolhe os novos estilos e conserva estilo, autor, semente da obra e pigmento no estado existente; a pintura é derivada desses dados, sem novo formato de salvamento.

Para repetir a prova de navegador, use o runtime local do Playwright, o Chromium e um módulo local de Three.js r160:

```bash
SUBURBAN_BENCH_PLAYWRIGHT=/caminho/playwright/index.mjs \
SUBURBAN_BENCH_CHROMIUM=/caminho/chrome \
SUBURBAN_BENCH_THREE=/caminho/three.module.mjs \
node scripts/validate-graffiti-paint.mjs /tmp/suburban-graffiti-paint
```

## Pranchas e limites

As [paletas](imagens/pintura/paletas.jpg), [acabamentos](imagens/pintura/acabamentos.jpg), [famílias](imagens/pintura/familias.jpg), [escala nativa](imagens/pintura/escala.jpg), [contraformas](imagens/pintura/contraformas.jpg) e [cena 3D](imagens/pintura/cena3d.jpg) foram inspecionadas. Cada JPEG tem menos de 1.000.000 bytes; os tamanhos e SHA-256 estão no [manifesto](validacao/pintura/imagens.json).

São composições e cenas controladas, além de testes determinísticos da simulação; não constituem uma partida longa observada. Tempos de criação de textura não são FPS nem custo típico universal de uma peça. O 3D continua pintado na textura, e a ponta não gira durante o gesto. A folga dos olhos é aproximada e novos desenhos exigem revisão raster. Wildstyle com encaixes contextuais, personagens e realismo continuam fora desta aplicação. Os perfis procedurais de autor mantêm a altura das letras e os terminais bastante regulares.
