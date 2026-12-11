# Validação da aplicação

Executada em 11/12/2026. A revisão do código foi independente da implementação dos caminhos. A [revisão formal](revisao-visual.md) examina as pranchas e os critérios de desenho; os testes abaixo verificam comportamento e limites do renderer.

## Resultado

| Prova | Resultado | Evidência |
| --- | --- | --- |
| Gerador e integração | 19 testes passaram; nenhuma falha | [Log](validacao/testes-vetoriais.log) |
| Rasterização real em Chromium | 576 combinações; nenhuma violação | [JSON](validacao/navegador.json) |
| Renderer e limpeza em Canvas real | 16 combinações; nenhuma violação | Mesmo JSON |
| `syncUrbanArt`, Three.js r160 e WebGL | Quatro peças visíveis; texturas nas dimensões previstas; cache estável; troca de autor invalida textura; erro GL zero | Mesmo JSON e [captura 3D](imagens/cena3d.jpg) |
| Suítes relacionadas existentes | 23 passaram, seis falharam; as mesmas seis já falhavam antes | [Depois](validacao/depois-relacionados.log), [antes: urban art](validacao/antes-urban-art.log), [antes: estilos](validacao/antes-estilos.log) |
| Sintaxe e diff | `node --check` nos módulos alterados e validador; `git diff --check` | Verificações locais |

Os 19 testes verificam texto, acentos, pontuação, determinismo sem consumir aleatoriedade global, identidade do autor entre peças, materiais, famílias distintas, limites da tinta, estado do contexto, suporte a mensagens desconhecidas, limpeza, pegadas, integração e prévia. O teste da prévia compara o plano inteiro ao da textura instalada e verifica que a imagem cabe sem distorção.

A matriz de 576 casos é: quatro famílias × dois instrumentos × seis dimensões × seis textos × dois autores. Cada caso lê os pixels reais com alfa, verifica presença de tinta, distância da borda, envelope pintado em relação aos limites informados, conteúdo e restauração de estado. Os 16 casos adicionais usam `drawStyledStreetGraffiti` e verificam redução de alfa na limpeza. Foram examinados 9.905.223 pixels pintados nessa matriz.

O Chromium 159.0.8154.6 registrou mediana de cerca de 0,7 ms e percentil 95 de 1,6 ms por desenho nessa execução. É tempo de rasterização local dos casos exercitados, não medição de FPS do jogo nem garantia para qualquer mensagem. O máximo e os valores sem arredondamento estão no JSON.

## Cena e evidências visuais

A captura abaixo é uma **cena de verificação controlada**, com alvenaria simples e as quatro peças criadas pelo `syncUrbanArt` de produção. Usa geometria, materiais, UVs e CanvasTexture reais, renderizados em WebGL. As fachadas respeitam a rotação norte do sistema de superfícies. A prova não representa uma partida completa nem mede a simulação inteira.

![Peças aplicadas por syncUrbanArt em cena controlada](imagens/cena3d.jpg)

O teste também confirmou reutilização dos meshes num frame sem alterações e reconstrução da textura quando `creatorId` muda com incremento de `artRevision`. A [captura do inspetor](imagens/inspetor.jpg) mostra o pixo estreito com a mesma distribuição da parede, contido em um canvas de 512 × 256.

As [amostras](imagens/amostras.jpg) comparam o mesmo texto, autor, execução e área sob spray e rolo. A [prancha de superfícies](imagens/superficies.jpg) é uma composição esquemática em Canvas, distinta da prova WebGL. As pranchas de [palavras](imagens/palavras.jpg) e [repertório](imagens/repertorio.jpg) permitem rever silhuetas, alfabetos e diacríticos. Cada JPEG entregue tem menos de 1.000.000 bytes.

## Reprodução

Na raiz do repositório:

```bash
node --test --test-isolation=none \
  tests/city_graffiti_lettering.test.mjs \
  tests/city_graffiti_lettering_integration.test.mjs
```

O modo sem isolamento foi necessário para obter diagnósticos individuais neste ambiente. Os testes não precisam de navegador, rede, fontes ou pacote adicional.

Para repetir a prova raster e opcionalmente a cena WebGL, aponte as variáveis para uma instalação existente de Playwright, um executável Chromium e o módulo ES de Three.js **r160**, versão usada pelo jogo:

```bash
export SUBURBAN_BENCH_PLAYWRIGHT=/caminho/absoluto/playwright/index.mjs
export SUBURBAN_BENCH_CHROMIUM=/caminho/absoluto/chromium/chrome
export SUBURBAN_BENCH_THREE=/caminho/absoluto/three.module.js
node scripts/validate-pixo.mjs /tmp/suburban-pixo-validation
```

Sem `SUBURBAN_BENCH_THREE`, o validador realiza apenas a matriz de Canvas e a integração de limpeza. As imagens saem em JPEG, com verificação explícita do teto de um megabyte. O browser recebe os arquivos por interceptação local; não há servidor de aplicação nem dependência de rede externa. O ambiente pode exigir autorização de execução do Chromium por causa de seus sockets locais.

Para abrir a galeria interativa, sirva a raiz do repositório, por exemplo com `python3 -m http.server 8000 --bind 127.0.0.1`, e visite `http://127.0.0.1:8000/tests/graffiti_lettering_preview.html`.

## Falhas anteriores e limites

As seis falhas reproduzidas antes e depois são: fixture de arte interior/skybridge sem unidades do prédio; expectativa de existência da superfície de rua; invalidação de pintura sobreposta; expectativa textual da prévia comercial; fixture de limpeza; e expectativa de pegadas coloridas. Os logs guardam nomes, asserções e rastros completos. A integração nova da limpeza foi exercitada separadamente com pixels reais, sem depender da fixture antiga.

Nenhuma implementação de wildstyle, stencil, personagens, mural ou graffiti 3D é reivindicada pelo módulo. A cena tridimensional deste relatório verifica a aplicação de texturas de lettering em paredes. As quatro famílias são interpretações originais limitadas, e a cobertura automática não prova qualidade estética ou autenticidade social.
