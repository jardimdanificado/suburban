# Efeitos locais de acontecimentos

Os efeitos acompanham acontecimentos reais. Não alteram necessidades, rotinas, estoques ou decisões dos moradores. Objetos, poeira, vapor e espuma recebem a iluminação e as sombras da cena; números e brilhos mantêm materiais próprios. Movimento amostrado a 12 poses por segundo, sem sobreposição na interface.

## Integração com a cena

Fornada, lavanderia, reciclagem e pesquisa partem do móvel da atividade, na altura da bancada ou máquina. Interiores ocultos não projetam seus efeitos na fachada. Conserto, limpeza e colheita respeitam a posição e o piso do serviço ou canteiro. As moedas continuam junto à venda na loja ou banca.

Poeira usa pequenos volumes irregulares; vapor tem silhueta estreita e material translúcido; espuma tem contorno oco. Limpeza reúne fragmentos junto ao chão. Colheitas distinguem frutos, raízes, espigas, folhas e grãos, com cores dos cultivos. O símbolo de amizade mostra duas pessoas e acompanha a orientação da câmera.

A abertura da feira produz um pequeno leque de retalhos sobre uma banca real, inclusive para mercadorias não alimentícias. Obra concluída usa a reação física do canteiro; confete continua disponível na prévia, sem disparo duplicado na entrega da obra.

## Fontes já conectadas

| Efeito | Gatilho atual | Movimento |
| --- | --- | --- |
| Avaria | Condição do equipamento cruza o limite de 15 | Porca solta e poeira no eixo. A frota humana não produz fumaça de motor. |
| Freada | Viagem interrompida por uma rota realmente bloqueada | Leque de poeira rasteira e pedrinhas que continuam rolando. Chegada normal não dispara. |
| Piso irregular | Equipamento entra em outra célula de rua com condição até 20 | Duas ondas laterais de sujeira. A variante molhada exige um evento explicitamente molhado. |
| Construção | `project-completed` ou construção direta | Poeira em sequência no perímetro; fragmentos atrasados caem da borda do telhado. |
| Demolição | Serviço de demolição concluído ou remoção registrada | Fragmentos convergem para dentro da planta; poeira se espalha no chão antes de subir. |
| Panela de pressão | Produção positiva de marmitas em uma cozinha | Panela, válvula e tampa aos solavancos, com vapor lateral. Exige um fogão físico exposto. |
| Susto | Fuga ou rendição durante uma agressão | Traços saltam e caem; um sai atrasado. |
| Escorregão | Queda real durante escalada para pichação | Marcas curvas no chão e impacto achatado. |
| Tontura | A mesma queda, quando o morador sobrevive | Órbitas desaceleram; estrelas caem uma por vez. |
| Saída da água | Transição observada de nado para terra | Gotas deixam um rastro, seguido de uma sacudida em semicírculo. Exclui barcos, passarelas e teletransporte. |
| Quebra | Dano ou destruição de uma obra de arte | Lascas direcionais ricocheteiam; uma insiste em quicar. Respeita interiores e terraços expostos. |
| Discussão | Insulto ou humilhação entre pessoas próximas no mesmo nível | Vapor angular sai aos arrancos na altura das cabeças. |

## Efeitos prontos, sem produtor na simulação atual

Os seis efeitos abaixo estão implementados e disponíveis na prévia. Seus acontecimentos ainda não são simulados; portanto não surgem aleatoriamente durante o jogo.

| Contrato de evento | Movimento |
| --- | --- |
| `pipe-burst` | Cuspida inicial, jato arqueado aos solavancos e gotas que batem no chão. |
| `electrical-fault` | Faísca percorre um trecho do fio, salta e cai na conexão. |
| `machine-jammed` | Trancos interrompidos por uma pausa; porca gira e tomba. |
| `food-burnt` | Fumaça estreita dobra em rolos angulosos; a última baforada sai maior. |
| `citizen-sneezed` | Rajada em cone, com gotas de pesos diferentes. |
| `sports-goal` | Poeira em meia-lua, riscos curtos do chute e duas reações da rede. |

Os contratos passam por `dynamicEventCues` em `js/city_event_effect_triggers.js`. Exigem posição finita ou uma fonte real resolvível. `scene` identifica interiores; `position.height` é a altura do piso relativa ao terreno. `direction: {x,y}` segue os eixos do mapa. `sourceHeight` é a altura adicional da fonte sobre esse piso, limitada a 8; gotas e peças ainda caem até o piso. `width`, `depth` e `roofHeight` descrevem a planta e a altura da obra. `showProp:false` permite usar uma panela ou rede já existente sem desenhar outra representação temporária.

## Limites e verificação

O campo compartilha o limite de 24 efeitos e 512 partículas; combate mantém prioridade. Até oito reações novas por quadro, incluindo observações. O observador examina no máximo 128 entidades por quadro. Carregar, retroceder o tempo, pausar ou retornar a câmera não reproduz acontecimentos antigos.

A prévia está em `tests/city_event_effects_preview.html`; os quatro grupos novos são Rua e acidentes, Obras e máquinas, Cozinha e Reações e esporte. Ela mostra também os contratos futuros para avaliar suas trajetórias.

Testes principais: `tests/city_event_effects.test.mjs`, `tests/city_event_effect_field.test.mjs` e `tests/city_event_effect_triggers.test.mjs`. Incluem produtores reais de marmitas, discussão, dano de arte, freada por bloqueio e demolição; duração, direção, repouso após quicadas, pausas, iluminação, limites e descarte dos recursos.
