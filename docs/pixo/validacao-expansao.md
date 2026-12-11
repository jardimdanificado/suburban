# Validação da expansão de repertórios

Continuação executada em 11/12/2026 sobre os desenhos iniciados anteriormente. A aplicação reúne 18 famílias de letras em sete repertórios vetoriais. O atlas tem 20 combinações porque `3d` usa as mesmas duas frentes de `block`, com planos de profundidade.

## Resultado

| Prova | Resultado | Evidência |
| --- | --- | --- |
| Composição, material, estêncil, bloco e integração | 47 testes; zero falhas | [Log](validacao/expansao/testes.log) |
| Rasterização em Chromium | 1.008 desenhos; zero violações | [Relatório](validacao/expansao/navegador.json) |
| Renderer de rua e limpeza | 28 combinações; zero violações | Mesmo relatório |
| Contraformas após pintura | 624 olhos verificados em 48/128 pixels, spray/rolo; todos conservam transparência | Mesmo relatório e [prancha](imagens/expansao-repertorios/contraformas.jpg) |
| Sustentação das matrizes de estêncil | 888 desenhos após material; zero negativos isolados | Mesmo relatório e [revisão específica](expansao-stencil.md) |
| Determinismo | 28 comparações exatas de bitmap após chamadas intercaladas | Mesmo relatório |
| Transformações do canvas | 56 pares; limites e parede preservados | Mesmo relatório |
| Three.js r160/WebGL | Sete peças visíveis; cache e troca de autor corretos; erro GL zero | Mesmo relatório e [cena](imagens/expansao-repertorios/cena3d.jpg) |
| Galeria | 45 verificações; zero erros de página, console ou requisição | [Relatório](validacao/expansao/galeria.json) |
| Escolha autônoma, execução e salvamento | Estêncil, bloco e 3D alcançados sem estilo injetado; obras em muro com vários tiles preservadas após serialização | [Teste](../../tests/city_graffiti_styles.test.mjs) e [auditoria exploratória](validacao/expansao/simulacao.json) |

A matriz raster usa sete estilos × dois instrumentos × seis dimensões × seis textos × dois autores. Foram encontrados 20.506.395 pixels pintados. Cada caso verifica texto integral, tinta presente, limites pintados e estado do contexto. Não se usa recorte do canvas para esconder um ajuste incorreto.

A integração usa paredes nas proporções físicas de 0,86 × 1,64; 1,72 × 0,42; 0,86 × 0,86; e 6,02 × 14,76. A resolução acompanha a proporção; a limpeza reduz o alfa da inscrição. Essas provas incluem uma fachada extensa em largura e altura, mas não mudam a prioridade da escolha autônoma de superfícies em andares superiores.

Na auditoria exploratória, os onze estilos da simulação apareceram em 23 sementes. As obras foram concluídas num suporte de cinco tiles, e os sete repertórios vetoriais chegaram ao renderer sem `fillText`. O teste persistente concentra a regressão nos três repertórios ampliados: estêncil, bloco e 3D. Ele também transporta a obra pelo `CityStateGraph`, confirmando estilo e autoria após o salvamento.

## Defeitos encontrados e corrigidos

O primeiro 3D fechava olhos pequenos com a projeção de profundidade. O desenho agora mede a folga interna das contraformas e escolhe um vetor limitado para a inscrição inteira, antes do fitting. Letras com olhos finos pedem lados mais rasos, mantendo a mesma direção nos vizinhos. A prova percorre os dois sentidos horizontais de projeção em cada família, inclui o olho de 4 e verifica os pixels depois de fundo, laterais, contorno e face.

O estêncil apresentava uma costura residual de antialias em B/8 e cortes atravessando letras abertas. A fusão dos contornos coincidentes resolveu a costura. As pontes agora têm alcance local entre olho e exterior, preservando a haste oposta; letras já abertas conservam o contorno. O critério raster percorre o negativo a partir da borda, em vez de aceitar um olho visualmente aberto mas preso como ilha na matriz.

O alfa menor que 24 é tratado como passagem na prova do estêncil. A prova de contraformas exige pelo menos um pixel transparente dentro de cada olho, medido por máscara independente. Isso detecta fechamento, mas não comprova a leitura de qualquer frase longa numa textura pequena. As imagens complementam as contagens.

## Revisão visual e limites

As pranchas conferidas incluem [novas famílias](imagens/expansao-repertorios/expansao.jpg), [atlas](imagens/expansao-repertorios/autorias.jpg), [escala nativa](imagens/expansao-repertorios/escala.jpg), [palavras](imagens/expansao-repertorios/palavras.jpg), [alfabetos](imagens/expansao-repertorios/repertorio.jpg) e parentesco entre cinco nomes em tinta única: [pixo](imagens/expansao-repertorios/autores-pixo.jpg), [tag](imagens/expansao-repertorios/autores-tag.jpg), [estêncil](imagens/expansao-repertorios/autores-stencil.jpg), [bloco](imagens/expansao-repertorios/autores-block.jpg) e [volume](imagens/expansao-repertorios/autores-3d.jpg).

Grade, meandro e espiral têm diferenças no trajeto e nas junções das letras. Em 128 × 64 pixels, alguns laços de espiral ficam pequenos. A [análise dos traços](expansao-tracos.md) detalha os limites de cada família.

O chanfro redesenha nove capitais; as demais compartilham a regra de largura e bisel. O volume usa frentes, fundos e planos laterais, incluindo olhos. A folga é aproximada por amostragem e a ordem dos planos serve a esses alfabetos; não existe solução geral de oclusão para geometrias arbitrárias. A [análise de bloco/volume](expansao-bloco-volume.md) detalha o recorte.

A captura WebGL é uma fixture controlada do renderer de produção, com sete peças. A prova de missão é uma simulação determinística. Nenhuma dessas evidências representa observação de uma partida longa ou garante distribuição dos estilos numa cidade específica.

A galeria foi exercitada em viewports de 1440, 850, 375 e 320 pixels, sem overflow. Os vinte botões de autor, ferramenta, superfície, texto, tinta única, limites e parâmetros de URL funcionaram. As quatorze amostras de 128 × 64/256 × 128 mantiveram tamanho CSS nativo, e a API anterior foi preservada. Cada JPEG entregue tem menos de 1.000.000 bytes.

## Custo e compatibilidade

No Chromium 159.0.8154.6, a execução final mediu mediana de **5,9 ms**, percentil 95 de **15,8 ms** e máximo de **53,1 ms** por desenho na matriz. As medições são locais, por criação de textura; não medem FPS e variam com a máquina e a carga. O material e a construção de planos custam mais que a primeira aplicação. O cache de `syncUrbanArt` continua reutilizando texturas entre frames e invalidando por mudança de conteúdo/autor. A fixture precisou de sete chamadas para esvaziar as sete peças pendentes.

A auditoria de testes relacionados também encontrou duas falhas em `graffiti_styles_colors.test.mjs`: as mesmas falhas se reproduzem no HEAD anterior, em cópia isolada. Os testes focados novos e ampliados passam; não há declaração de que a suíte completa do repositório esteja verde.

## Reprodução

Na raiz do repositório:

```bash
node --test --test-isolation=none \
  tests/city_graffiti_lettering.test.mjs \
  tests/city_graffiti_lettering_integration.test.mjs \
  tests/city_graffiti_material.test.mjs \
  tests/city_graffiti_stencil_letters.test.mjs \
  tests/city_graffiti_block_letters.test.mjs \
  tests/city_graffiti_styles.test.mjs
```

Para repetir as provas de pixels e galeria, use uma instalação existente de Playwright e Chromium. O módulo opcional de Three.js deve ser ES, revisão 160, como no jogo.

```bash
export SUBURBAN_BENCH_PLAYWRIGHT=/caminho/absoluto/playwright/index.mjs
export SUBURBAN_BENCH_CHROMIUM=/caminho/absoluto/chromium/chrome
export SUBURBAN_BENCH_THREE=/caminho/absoluto/three.module.js
node scripts/validate-pixo.mjs /tmp/suburban-pixo-validation
node scripts/validate-pixo-gallery.mjs /tmp/suburban-pixo-gallery.json
```

As requisições são atendidas pela interceptação local de arquivos; a prova bloqueia rede externa. Sem a variável de Three.js, o validador executa Canvas e integração, omitindo a cena WebGL. Os relatórios persistidos identificam o Chromium usado e os tempos da execução.
