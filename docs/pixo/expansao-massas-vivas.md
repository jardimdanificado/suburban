# Massas vivas: quatro anatomias novas

O repertório de bomb e bubble passa de duas para quatro famílias em cada estilo. A ampliação está em [city_graffiti_mass_letters.js](../../js/city_graffiti_mass_letters.js): quatro alfabetos novos, cada um com A–Z, dez dígitos e ampersand. São 148 desenhos novos com silhueta exterior e olhos explícitos. Não há glifo importado, expansão de fonte instalada ou efeito de cor contado como alfabeto.

## Decisões de desenho

O desenho explora o parentesco dos bojos de B/P/R/D, a relação entre vazio e massa e a estrutura dos terminais. Os nomes novos abaixo descrevem escolhas originais do Suburban. A família angular continua sob o rótulo operacional `bomb` já usado no jogo; isso não afirma que qualquer inscrição angular seja historicamente um bomb.

| Estilo/família | Autor de prova | Construção |
| --- | --- | --- |
| Bomb/lobo | 0 | Massa anterior, ombros inchados e junções pinçadas. |
| Bomb/cunha | 1 | Massa anterior, coroas cortadas e impulso diagonal. |
| Bomb/gancho | 3 | Terminais dobram de volta para dentro e para fora da silhueta; E/F/L/T compartilham esse gesto. B/P/R/D têm bojos angulares e hastes preservadas. O/Q/0 usam olhos facetados. |
| Bomb/quilha | 5 | Coroas largas transferem peso para apoios inferiores em ponta. O/Q/0 têm exterior em escudo, M/N/H compartilham apoios afilados e os olhos ficam mais altos. |
| Bubble/ar | 0 | Massa anterior, bojos desiguais e olhos estreitos. |
| Bubble/almofada | 1 | Massa anterior, coroas fendidas e ventres pendentes. |
| Bubble/gomos | 6 | Lóbulos convexos encontram pequenas entradas na lateral, coroa e base. O/0 têm segmentos laterais visíveis, B/P/R acompanham esse ritmo e M/N usam ombros em gomos. |
| Bubble/anel | 4 | Corpo tubular contínuo, sem coroas fendidas, com olhos arredondados e mais largos. B/D/O/P/R/0/6/8/9 deixam a parede participar da leitura. E/F/H/I mantêm terminais arredondados regulares. |

As famílias novas também possuem dígitos e ampersands próprios. Zero compartilha o vocabulário de O com proporções do olho ajustadas; isso é parentesco deliberado dentro do mesmo alfabeto. B/8/& preservam dois olhos. Os acentos e a cedilha continuam sendo compostos pela camada existente, com a frase integral conservada tanto em Unicode composto quanto decomposto.

## Autoria, pares e compatibilidade

A semente do autor escolhe a família e os pequenos ajustes de inclinação, peso, olho e linha de base. As sementes históricas 0 e 1 preservam exatamente os 37 glifos de cada estilo anterior; quatro fingerprints SHA-256 nos testes protegem esse compromisso. Outros autores passam a usar o seletor estável de quatro famílias e podem receber um desenho diferente após a atualização. Não se promete preservar todas as antigas associações entre autor e família.

O cache permanece limitado e a geometria não consome `Math.random` da simulação. Os pares de gancho/gomos recebem mais espaço em encontros de hastes; a quilha alivia encontros entre apoios diagonais; anel admite aproximação um pouco maior sob terminais. São correções pequenas, subordinadas às medidas reais de silhueta do compositor. Nenhuma letra é simplesmente deslocada ou ampliada para ser contada como família nova.

As quatro famílias novas não recebem as antigas pregas internas: essas pregas pertencem às anatomias anteriores. Cor, preenchimento, contorno, brilho, spray e rolo são decisões do [acabamento](cor-e-acabamento.md), aplicadas sobre as faces, e não são desenhadas neste módulo.

## Provas e revisão visual

Seis testes focados verificam cobertura completa, faces fechadas e finitas, quantidade de olhos, contenção dos olhos na face, área mínima dos olhos novos, diferenças entre construções, estabilidade de cache e pares, fingerprints dos autores históricos e composição portuguesa nas quatro famílias novas:

```bash
node --test --test-isolation=none tests/city_graffiti_mass_letters.test.mjs
```

A prova de 512 contraformas no Chromium inclui as oito famílias, A/B/D/O/P/Q/R/0/4/6/8/9/&, texturas de 48 × 48 e 128 × 128 pixels, spray e rolo. A primeira execução revelou que o acabamento fechava olhos estreitos, incluindo o 4 das famílias anteriores, que não participava da prova antiga. A correção foi feita na camada de material, preservando as geometrias e os fingerprints: a nova execução passou nos 512 olhos, com pixels transparentes reais sob limiar de alfa 24 e sem erros de navegador. Isso prova sobrevivência nessas escalas e sementes, não legibilidade universal em qualquer tamanho.

Duas pranchas monocromáticas foram inspecionadas: cada uma mostra três nomes por família, A–Z, dígitos e ampersand. Bomb mede 224.855 bytes e bubble 224.343 bytes, abaixo do limite de 1 MB por imagem. A avaliação sem cor distingue os ganchos da base afilada e os gomos do tubo liso; a regularidade de anel é intencional e não equivale à espontaneidade de uma assinatura manual. O [relatório das 512 contraformas](validacao/pintura/massas-contraformas.json) foi preservado junto das pranchas de [bomb](imagens/pintura/bomb-familias.jpg) e [bubble](imagens/pintura/bubble-familias.jpg). A [validação conjunta](validacao-pintura.md) cobre os seis acabamentos no renderer instalado.

## Limites

Estes desenhos não implementam wildstyle com entrelaçamento contextual, personagens, mural narrativo ou alternâncias ilimitadas por letra. Gancho/quilha são faces angulares distintas; gomos/anel são sistemas de massa arredondada. A irregularidade de um gesto pintado à mão não se reduz a escolher um desses alfabetos.
