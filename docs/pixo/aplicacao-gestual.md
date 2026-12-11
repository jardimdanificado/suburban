# Construção do desenho aplicado

A segunda aplicação responde à [crítica da primeira versão](segunda-leitura-visual.md): reconhecer quatro rótulos e passar provas de encaixe não bastava. O trabalho passou a tratar a construção do autor, o curso do nome, os espaços negativos e a relação com a parede como decisões gráficas. Este documento registra o que foi concretamente incorporado ao Suburban; o [README](README.md) reúne os links de documentação.

## Construção e parentesco

A aplicação usa conjuntos próprios de caminhos com escolhas compartilhadas, sem copiar assinaturas fotografadas.

| Repertório | Famílias originais | Decisões de construção |
| --- | --- | --- |
| Pixo | Travessa, arco, forquilha, dobra | Travessas, ombros curvos, bifurcações e retornos angulares organizam grupos aparentados. N não termina em fragmento solto. |
| Tag | Retorno, laço, corte | Retornos baixos, laços comprimidos ou mudanças de direção; curvas permanecem presentes na família corte. Ataques e saídas variam conforme a posição no nome. |
| Bomb | Lobo, cunha | Lóbulos inchados e junções pinçadas contrastam com coroas cortadas, facetas e olhos em cunha. |
| Bubble | Ar, almofada | Bojos contínuos contrastam com coroas fendidas, lóbulos altos e terminais pendentes. A diferença está no contorno exterior e nos olhos. |

O perfil do autor permanece estável quando muda o identificador da peça. A execução altera contato e pigmento; não sorteia um desenho diferente para cada letra. Os nomes das famílias são descrições internas deste repertório limitado.

![Onze construções sob o mesmo texto](imagens/autorias.jpg)

As provas em tinta única usam “SERENO”, “SUBURBAN”, “ALVORADA”, “MEMÓRIA” e “AÇÃO & UNIÃO” em todas as famílias: [pixo](imagens/autores-pixo.jpg), [tag](imagens/autores-tag.jpg), [bomb](imagens/autores-bomb.jpg) e [bubble](imagens/autores-bubble.jpg). Elas ajudam a distinguir parentesco estrutural de diferença de cor, instrumento ou inclinação.

## Compor antes de reduzir

O renderer amostra as bordas em 18 faixas de altura para ajustar pares pelas silhuetas, somando ajustes pequenos por classe geométrica nas massas. A palavra segue um curso suave e correlacionado; não há sorteio independente de posição ou rotação por caractere.

Tags preservam a posição do primeiro e do último gesto do corpo da letra. A saída não é calculada a partir do acento ou da cedilha. Quando as direções permitem, o conector cúbico segue as tangentes de saída e entrada; quando não permitem, há levantamento de mão. Um retorno terminal pode nascer de uma saída compatível em assinatura curta. Frases e texto em várias linhas não recebem o mesmo sublinhado repetido. Todos esses caminhos são medidos antes do ajuste à área.

Um nome de pixo entre 3 e 12 grafemas, em suporte com altura/largura de pelo menos 1,8, compara uma e duas colunas balanceadas. As letras permanecem em pé, com eixo comum e variação lateral pequena. A composição considera os vazios externos, acentos e tinta de cada letra. Uma segunda coluna precisa aumentar o corpo útil em mais de aproximadamente 11%; não se corta o nome em grupos silábicos. A leitura desce pela primeira coluna e continua pela segunda. Em suportes muito estreitos, a coluna pode ocupar menos largura que o pano disponível. A decisão evita girar a assinatura e evita achatar letras para preencher um retângulo.

Frases preservam seus espaços e quebras explícitas; o fitting continua escolhendo linhas de palavras. O ampersand de bomb/bubble tem massa e duas contraformas próprias, com altura menor que as capitais. A composição de frases ainda usa alinhamento e quebras calculadas: não desenha uma peça manual exclusiva para cada enunciado.

![Faixa, pano e pilar nas proporções físicas](imagens/superficies.jpg)

## Instrumento e escala

A leitura do Esenho contribuiu com a separação entre trajetória, ferramenta e execução, amostragem por distância e estado determinístico. Nenhum código ou fonte do projeto foi copiado. O gesto é amostrado por comprimento; fitas de tinta têm largura contínua, pressão e terminais. Spray deposita núcleo, halo local e pigmento de bordo. Rolo tem contato mais largo e quadrado, lacunas orientadas e bandas suaves de carga.

Uma camada temporária contém somente o pigmento novo. A cobertura seca é retirada dessa camada antes da composição; nunca usa `destination-out` diretamente na parede. O material conserva a matriz do canvas durante a rasterização e compõe a camada uma vez, preservando alfa, recorte e estado do chamador. Detalhes internos das massas recebem máscara da face real com os seus olhos.

Os olhos pequenos exigiram revisão específica: o contorno interno responde à dimensão real de cada vazio, e a sombra não atravessa olhos de poucos pixels. Há prova de transparência dentro de 120 contraformas em 48 e 128 pixels. A mancha também é examinada em texturas de 128 × 64, 256 × 128 e 384 × 192, sem ampliar os pixels na prancha.

![Amostras em escala de textura 1:1](imagens/escala.jpg)

O custo de rasterização aumentou em relação à primeira versão. Ele ocorre ao criar ou invalidar a textura, com reutilização do cache entre frames. A [validação](validacao.md) registra o tempo local e seus limites; não se usa esse dado como medição de FPS.

## Integração e alcance

O jogo mantém `drawStyledStreetGraffiti`, `syncUrbanArt`, camadas de limpeza, pegadas e prévia. A proporção do bitmap acompanha a superfície física e o cache considera o autor. Português, dígitos, acentos decompostos e pontuação comum têm caminhos próprios. Se um grafema estiver fora do repertório, o módulo devolve `null` antes de pintar e o renderer preserva a mensagem integral pelo fallback existente. A condensação anterior das mensagens da simulação continua sendo uma etapa separada.

O resultado é um sistema procedural de pixo, tag e letras de massa para o jogo. A TTF não acrescentaria o controle de curso, contexto, suporte e instrumento utilizado aqui. Wildstyle, personagens, mural, stencil e graffiti 3D continuam fora do que este módulo implementa. A cena WebGL verifica lettering em paredes tridimensionais; não transforma essas texturas em graffiti 3D.
