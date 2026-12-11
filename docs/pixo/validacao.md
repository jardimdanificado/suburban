# Validação da segunda aplicação

Executada em 11/12/2026, após o redesenho das famílias, a composição em colunas e a correção do material em canvas transformado. A [revisão visual](revisao-visual.md) registra o que foi observado nas imagens; as provas abaixo verificam comportamento, rasterização e integração.

## Resultado atual

| Prova | Resultado | Evidência |
| --- | --- | --- |
| Gerador, integração e material | 33 testes passaram; nenhuma falha | [Log](validacao/testes-vetoriais.log) |
| Rasterização real em Chromium | 576 combinações; nenhuma violação | [JSON](validacao/navegador.json) |
| Renderer e limpeza em Canvas real | 16 combinações; nenhuma violação | Mesmo JSON |
| Contraformas em escala pequena | 120 olhos em 48/128 pixels; todos mantêm pixels transparentes | Mesmo JSON e [prancha de 48 pixels](imagens/contraformas.jpg) |
| Determinismo raster | 16 comparações exatas de bitmap após chamadas intercaladas | Mesmo JSON |
| Translação, escala e rotação do canvas | 32 pares de coordenadas equivalentes; tinta presente, limites e estado preservados; parede anterior opaca após cobertura seca | Mesmo JSON; [prova detalhada](validacao/transformacoes.json) |
| `syncUrbanArt`, Three.js r160 e WebGL | Quatro peças visíveis; dimensões corretas; cache estável; troca de autor invalida textura; erro GL zero | Mesmo JSON e [captura 3D](imagens/cena3d.jpg) |
| Galeria interativa | 34 verificações passaram; nenhum erro de console, página ou requisição | [JSON](validacao/galeria.json) |
| Sintaxe e diff | `node --check` nos módulos/validador e `git diff --check` | Verificações locais |

Os 33 testes cobrem preservação do texto, português, fallback integral, determinismo, identidade entre execuções, topologia das 11 famílias, limites de tinta, estado do contexto, pressão, instrumentos, contraformas, máscaras, limpeza, pegadas, integração e prévia. A composição de pixo verifica letras em pé, ordem das colunas, limites com padding zero e uma construção normalizada compatível com a assinatura horizontal. Ataques, saídas e ligações de tag são examinados separadamente, incluindo a ausência de remates repetidos em texto de várias linhas.

A matriz principal é: quatro repertórios × dois instrumentos × seis dimensões × seis textos × dois autores. Cada caso lê os pixels reais com alfa, verifica presença de tinta, distância da borda, envelope pintado em relação aos limites informados, conteúdo e restauração de estado. Foram examinados **10.587.853 pixels pintados** nessa matriz. Os 16 casos de integração usam `drawStyledStreetGraffiti` e verificam redução de alfa na limpeza.

A prova de contraformas usa A/B/D/O/P/Q/R/0/6/8/9/& nas duas famílias de bomb e nas duas de bubble, em 48 e 128 pixels. Conta cada olho separadamente. A leitura dos pixels ocorre depois de face, contorno, sombra, pigmento e detalhes; uma máscara independente do caminho verifica se resta transparência dentro do olho. Isso não é prova de legibilidade de qualquer frase reduzida a 48 pixels.

Os 32 pares transformados comparam coordenadas locais próximas com coordenadas deslocadas em 1000/500 unidades e compensadas pela matriz do canvas. Incluem translação, escala e rotação/cisalhamento. A tolerância de envelope é um pixel; a contagem de tinta admite diferenças locais de amostragem. Essa prova detectou e ajudou a corrigir a regressão em que a camada temporária recortava o desenho antes de aplicar a transformação.

## Custo observado

No Chromium 159.0.8154.6, a matriz principal registrou **mediana de 5,2 ms, percentil 95 de 11,5 ms e máximo de 52,4 ms** por desenho. A primeira aplicação registrava cerca de 0,7/1,6 ms de mediana/p95 na sua execução. São medições locais, com variação de máquina, carga e cache; não um benchmark universal ou medição de FPS.

O material mais detalhado aumentou o custo de criação da textura. `syncUrbanArt` reutiliza a textura entre frames e reconstrói quando o conteúdo/autor muda. A fixture precisou de quatro chamadas para esvaziar a fila das quatro peças. O relatório não mede uma partida inteira nem garante ausência de pico quando muitas texturas são invalidadas.

## Evidências visuais e controles

A [captura WebGL](imagens/cena3d.jpg) é uma cena controlada, com geometria, materiais, UVs e CanvasTexture de produção. A [prévia do inspetor](imagens/inspetor.jpg) usa a mesma composição/proporção da parede. A prancha de [superfícies](imagens/superficies.jpg) é uma representação esquemática em Canvas, distinta dessa prova tridimensional.

A galeria foi exercitada nos viewports de 1440, 850, 375 e 320 pixels. As 11 famílias e seus botões “Usar autor”, texto, rolo, muro, tinta única, limites e troca de execução funcionaram. Oito canvases mantiveram tamanho CSS nativo de 128 × 64 e 256 × 128, sem overflow do documento. A API `window.letteringPreview` e as identidades de suas listas foram preservadas.

As pranchas atuais incluem [comparação com a primeira versão](imagens/evolucao.jpg), [atlas](imagens/autorias.jpg), [escala 1:1](imagens/escala.jpg), [palavras](imagens/palavras.jpg), [repertório](imagens/repertorio.jpg) e parentesco em tinta única: [pixo](imagens/autores-pixo.jpg), [tag](imagens/autores-tag.jpg), [bomb](imagens/autores-bomb.jpg), [bubble](imagens/autores-bubble.jpg). Todos os JPEGs entregues têm menos de 1.000.000 bytes.

## Reprodução

Na raiz do repositório:

```bash
node --test --test-isolation=none \
  tests/city_graffiti_lettering.test.mjs \
  tests/city_graffiti_lettering_integration.test.mjs \
  tests/city_graffiti_material.test.mjs
```

Os testes não precisam de navegador, rede, fontes ou pacote adicional. O modo sem isolamento foi usado para obter diagnósticos individuais neste ambiente.

Para repetir a prova raster e opcionalmente WebGL, aponte as variáveis para uma instalação existente de Playwright, Chromium e o módulo ES de Three.js **r160**, versão usada pelo jogo:

```bash
export SUBURBAN_BENCH_PLAYWRIGHT=/caminho/absoluto/playwright/index.mjs
export SUBURBAN_BENCH_CHROMIUM=/caminho/absoluto/chromium/chrome
export SUBURBAN_BENCH_THREE=/caminho/absoluto/three.module.js
node scripts/validate-pixo.mjs /tmp/suburban-pixo-validation
```

Sem `SUBURBAN_BENCH_THREE`, o validador realiza as provas de Canvas e limpeza. Para também gerar a comparação com a primeira aplicação:

```bash
git show 3a707f4:js/city_graffiti_lettering.js > /tmp/suburban-pixo-primeira-aplicacao.js
export SUBURBAN_BENCH_LETTERING_BASELINE=/tmp/suburban-pixo-primeira-aplicacao.js
node scripts/validate-pixo.mjs /tmp/suburban-pixo-validation
```

A cópia de referência tem SHA-256 `18f68bce990144919b783c47f2ecd71cfd7f3c8b0c73a443a51261d611efdd03`. O script gera as pranchas atuais, o JSON e os casos de transformações/contraformas/determinismo. Verifica explicitamente o teto de um megabyte por JPEG. O browser recebe os arquivos por interceptação local, com rede externa bloqueada. O ambiente pode exigir autorização para executar os sockets locais do Chromium.

Para a galeria, sirva a raiz, por exemplo com `python3 -m http.server 8000 --bind 127.0.0.1`, e abra `http://127.0.0.1:8000/tests/graffiti_lettering_preview.html`.

## Histórico e limites

A [primeira revisão](revisao-primeira-aplicacao.md), suas [imagens](imagens/primeira-aplicacao/amostras.jpg), [JSON](validacao/navegador-primeira-aplicacao.json) e [19 testes](validacao/testes-primeira-aplicacao.log) foram preservados. A [segunda leitura](segunda-leitura-visual.md) explica por que aquele patamar técnico foi considerado visualmente insuficiente.

Na primeira aplicação, suítes relacionadas existentes tiveram 23 testes aprovados e seis falhas reproduzidas antes e depois da mudança: [depois](validacao/depois-relacionados.log), [antes: urban art](validacao/antes-urban-art.log), [antes: estilos](validacao/antes-estilos.log). São registros históricos; essas suítes amplas não foram repetidas nesta segunda aplicação. As seis falhas envolviam fixtures de interior/skybridge e superfície, invalidação de sobreposição, prévia comercial, limpeza e pegadas. O teste de integração atual e a limpeza em pixels reais passam.

O módulo implementa pixo, tag gestual, bomb e bubble procedurais originais. Wildstyle, stencil, personagens, mural e graffiti 3D não foram implementados. As provas automáticas não medem autenticidade social nem substituem a avaliação visual das peças.
