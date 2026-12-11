# Ponta larga direcional e throw-up vazado

A continuação acrescenta `calligraffiti` com duas famílias de trajetórias originais e contato de ponta larga, além de `throwup`, execução em contorno das massas bomb. São processos de desenho distintos: no primeiro, o ângulo da ferramenta produz o contraste dentro do traço; no segundo, a parede participa do interior das letras. Cor e acabamento usam o mesmo sistema de pintura integrado ao renderer do mundo.

## Duas mãos de ponta larga

[city_graffiti_calligraphy_letters.js](../../js/city_graffiti_calligraphy_letters.js) fornece A-Z, dígitos e `&` para as duas famílias. Português e pontuação usam a composição compartilhada. Texto externo ao repertório retorna `null` antes de pintar, conservando o fallback integral existente.

| Família | Construção | Perfil do instrumento |
| --- | --- | --- |
| Fita | Ombros curvos, bojos largos, mudanças contínuas de direção em C/O/S e retornos próprios de B/P/R. O curso é pouco inclinado e os terminais conservam o corte da ferramenta. | Ponta por volta de 29°, com pequena variação estável por autor. A pressão admite entradas/saídas mais leves. Autor 0 é a amostra inicial. |
| Angular | Coroas quebradas, bojos poligonais e encontros em cunha. A/B/D/M/N/O/R/S têm trajetórias próprias; não resultam de tornar reta a mesma curva da outra mão. | Ponta por volta de 43°, pressão mais constante e contato mais fino na direção paralela. Autor 1 é a amostra inicial. |

O ângulo, a proporção, o espaçamento e o perfil de pressão pertencem ao autor. As execuções mudam a tinta e o contato sem trocar o esqueleto. O desenho é um repertório de capitais: não inclui alternância de caixa, escrita árabe, blackletter completo ou ligaduras ilimitadas.

## Geometria da ferramenta

[city_graffiti_nib.js](../../js/city_graffiti_nib.js) recebe as mesmas amostras de trajetória por distância usadas pelo material. Em cada amostra, coloca um retângulo fino orientado por `writer.nibAngle`, com proporção controlada por `writer.nibAspect`. O retângulo representa uma ponta larga com pequena espessura física. A largura fornecida pelo material é a diagonal máxima desse contato.

Entre duas amostras, a região pintada é o fecho convexo dos dois contatos. Esses polígonos são preenchidos em uma única operação por gesto, com orientação consistente, para que a quantidade de amostras não crie costuras de tinta mais escuras. Não se usa um `stroke` redondo com largura calculada pelo sentido de deslocamento.

O contraste decorre da projeção da ponta: deslocar-se paralelo à sua aresta larga gera um filete; atravessá-la gera um traço cheio. A pressão permanece disponível para variações de contato, mas não substitui essa relação angular. Uma prova mantém a mesma largura e pressão em dois percursos perpendiculares: uma ponta horizontal de 20 pixels produz menos de 1,5 pixel de espessura ao longo da aresta e mais de 19 pixels ao atravessá-la.

Os quatro cantos de cada contato ficam a no máximo metade da largura declarada do ponto central. Por isso a medição reserva `strokeWidth / 2` como envelope conservador, sem halo adicional. Na pintura colorida, uma primeira passagem escura usa o contato completo; a cor ocupa um contato menor dentro dele. O filete melhora o contraste dos tons claros sobre muro claro e mantém o mesmo envelope. A tinta única preserva a projeção original.

![Ponta larga em cor e tinta única sobre parede clara, com provas nativas de 128 × 64](imagens/expansao-repertorios/ponta-larga-claro.jpg)

![As mesmas construções e pinturas sobre parede escura](imagens/expansao-repertorios/ponta-larga-escuro.jpg)

Na inspeção, fita conserva curvas e angular conserva quebras mesmo sem cor. As amostras nativas de 128 × 64 mantêm essa diferença; os filetes mais finos perdem parte da definição pela rasterização. As duas mãos mantêm traços regulares e cobrem apenas parte das possibilidades de escrita com ponta larga.

## Execução em contorno

`throwup` usa o perfil e a geometria bomb do mesmo autor, incluindo os olhos e o encaixe óptico. As famílias lobo, cunha, gancho e quilha ficam disponíveis também nessa execução. O material pinta os contornos e conserva o interior da peça para que apareçam a parede e inscrições anteriores. Não há um novo alfabeto chamado throw-up neste módulo.

O renderer mantém o estilo explícito na peça, no cache e no estado serializado. A execução vazada continua sendo uma composição medida: contorno, olhos e limites físicos participam do ajuste antes de pintar. A [galeria de pintura](../../tests/graffiti_paint_preview.html) permite comparar os resultados; a [galeria de construções](../../tests/graffiti_lettering_preview.html) mantém o exame em tinta única.

## Provas

Os testes dedicados de ponta larga e composição passam junto com a suíte de lettering: **27 testes aprovados** no conjunto desses três arquivos. Eles verificam repertório, diferenças entre mãos, texto português, fallback integral, estado do Canvas, ausência de mutação dos percursos, projeção da ponta e envelope de tinta. O teste de `throwup` exige reaproveitamento explícito da anatomia bomb em vez de exigir diferença artificial de geometria.

```bash
node --test --test-isolation=none \
  tests/city_graffiti_nib.test.mjs \
  tests/city_graffiti_calligraphy.test.mjs \
  tests/city_graffiti_lettering.test.mjs
```

A prova dedicada no Chromium percorreu **80 combinações** de família, ferramenta, suporte e mensagem com pigmento escuro; repetiu as mesmas combinações com pigmento claro. Os dois relatórios, [claro](validacao/ponta-larga-claro.json) e [escuro](validacao/ponta-larga-escuro.json), registram zero erros e zero violações de texto, estado ou limites. As pranchas também confrontam cor e tinta única em cinco nomes. Seus arquivos têm 191.502 e 186.680 bytes, respectivamente, abaixo do limite de 1.000.000 bytes por imagem. A [validação geral](validacao-pintura.md) cobre a aplicação combinada no jogo.

Essa prova cobre os alfabetos e amostras atuais, não qualquer trajetória futura. Curvas são aproximadas antes da varredura; a orientação da ponta é fixa durante o gesto e não simula rotação contínua de pincel, abertura de cerdas ou dinâmica completa de aerosol. Esses limites não impedem o contraste direcional presente, mas delimitam o que o instrumento representa.
