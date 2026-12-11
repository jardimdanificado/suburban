# Auditoria da arquitetura implementada no jogo

Data: 11 de dezembro de 2026. Escopo: leitura do código e das fixtures existentes, sem alteração da implementação. Esta auditoria descreve o funcionamento do gerador. Não houve inspeção visual de screenshots nem execução de testes nesta etapa.

## Catálogo e seleção efetiva

`HOUSE_STYLES` contém **232 IDs**: 90 portugueses, 42 holandeses, 25 sertanejos, 50 caribenhos e 25 entradas individuais. Os 232 IDs não equivalem a 232 soluções arquitetônicas: as famílias são produtos de forma × paleta. Contagem conferida por importação de `js/city_culture.js` em Node, sem modificar estado do jogo.

O seletor `architectureFor(type,id,citySeed)` recebe apenas uso, ID e semente. Não recebe cidade histórica, região, data, vizinhança, lote, largura, profundidade, número de pavimentos ou sistema construtivo. O tribunal sempre recebe `courthouse_neoclassical`; os demais usos passam por um sorteio determinístico de 20 posições: 11 holandesas, 7 portuguesas e 2 sertanejas. Isso corresponde aos pesos nominais de 55%, 35% e 10%, sem garantir independência entre forma/paleta/uso. Fonte: `js/city_culture.js:135`.

As 50 entradas `caribe_*` e 24 entradas individuais, excetuado o tribunal, não são retornadas pelo seletor corrente. A criação grava a arquitetura em `js/city_simulation.js:824`; a sincronização visual a recalcula e **sobrescreve** para edifícios e mercados em `js/city_renderer_3d.js:1186`. Portanto, mudar `b.architecture` manualmente antes de chamar `syncCityBuildings` não basta para obter uma galeria controlada de todos os estilos.

### Família portuguesa: 9 formas × 10 paletas = 90 IDs

Padrão de ID: `portuguese_colonial_{forma}_{paleta}`. Todos recebem `motif:'portuguese_colonial'` e `colonialForm`. Formas em `js/city_culture.js:37`, paletas em `js/city_culture.js:25`.

| Forma | Rótulo cadastrado | `roofKind` | Diferença específica além do kit comum |
| --- | --- | --- | --- |
| `sobrado` | Sobrado de sacadas | `hip` | Kit comum; sacadas vêm do sistema independente de lazer |
| `pombalino` | Fachada pombalina | `flat` | Filete sobre janelas frontais e perfil próprio de cornija |
| `barroco` | Portal barroco | `mansard` | Pequenas peças inclinadas sobre janelas, perfil de cornija, frontão triangular no coroamento |
| `rural` | Casa-grande rural | `gable` | Marquise da entrada mais profunda com dois apoios, detalhes de madeira nas sacadas |
| `quinta` | Quinta senhorial | `hip` | Disco acima de janelas, cornija própria, peça adicional sobre entrada |
| `terrea` | Casa térrea urbana | `hip` | Faixa frontal a 1,72 unidades do piso; não limita pavimentos |
| `azulejo` | Casa de fachada azulejada | `gable` | Faixa baixa frontal com pequenos blocos alternados; não reveste a fachada toda |
| `acores` | Casa açoriana | `gable` | Blocos alternados nos dois cunhais frontais |
| `mercantil` | Sobrado mercantil | `gable` | Faixa e pilastras baixas na frente |

As diferenças específicas estão em `js/city_architecture_variations.js:464`, `:535`, `:549`, `:598`, `:615`. Paletas: `cal`, `ocre`, `verde`, `rosa`, `amarelo`, `azul`, `terracota`, `violeta`, `cal_cobalto`, `cal_terracota`; cada paleta define `wall`, `roof`, `accent`, `trim`.

O subconjunto português depende do uso, mas só depois do sorteio de família:

| Uso | Formas candidatas |
| --- | --- |
| `luxury_housing`, `popular_luxury_housing` | `quinta`, `barroco`, `sobrado`, `azulejo` |
| `townhall`, `council_chamber`, `bank` | `pombalino`, `barroco`, `sobrado`, `mercantil` |
| `residential`, `popular_housing`, `super_popular_housing` | `sobrado`, `terrea`, `azulejo`, `acores`, `pombalino`, `quinta` |
| Demais usos | `sobrado`, `mercantil`, `azulejo`, `acores`, `pombalino`, `rural` |

`courthouse` aparece numa lista interna mas retorna antes, no início da função. `rural` não é candidato a habitações; `barroco` não é candidato às três habitações comuns. Não há garantia de que todas as combinações candidatas sejam alcançadas por um intervalo específico de IDs: o mesmo hash determina a família e o índice da forma. Fonte: `js/city_culture.js:143`.

### Família holandesa: 7 formas × 6 paletas = 42 IDs

Padrão: `dutch_colonial_{forma}_{paleta}`; `motif:'dutch_colonial'`, `dutchForm`. Cadastro: `js/city_culture.js:53`. Todos os usos, exceto tribunal, admitem todas as sete formas antes de considerar as correlações do hash.

| Forma | Rótulo | `roofKind` | Geometria distintiva |
| --- | --- | --- | --- |
| `stepped` | Frontão escalonado | `gable` | Quatro pares de blocos laterais e um bloco central sobre o telhado |
| `neck` | Frontão de pescoço | `gable` | Quatro blocos horizontais cada vez mais estreitos |
| `curved` | Frontão curvo caribenho | `gable` | Quatro faixas retas escalonadas e dois pequenos cilindros; não há contorno curvo contínuo |
| `straight` | Frontão reto oitocentista | `mansard` | Faixa horizontal com dois ressaltos |
| `gallery` | Casa-galeria de Willemstad | `hip` | Alpendre baixo frontal com dois apoios; sacadas recebem cobertura adicional |
| `shed_gallery` | Galeria com telhado de uma água | `shed` | Alpendre frontal inclinado com dois apoios |
| `dormer` | Frontão com águas-furtadas | `gable` | Pequenos quadros frontais acima do coroamento, repetidos pela largura |

Paletas: `delft`, `garnet`, `mustard`, `malachite`, `coral`, `indigo`. Geometria específica: `js/city_architecture_variations.js:493`. As formas compartilham as mesmas janelas, venezianas, marquises de entrada e cornijas do kit colonial, com perfil de cornija holandês comum.

### Família sertaneja: 5 formas × 5 paletas = 25 IDs

Padrão: `sertanejo_{forma}_{paleta}`; `motif:'sertanejo'`, `sertanejoForm`. Cadastro: `js/city_culture.js:74`. Paletas: `cal`, `umbu`, `barro`, `anil`, `mandacaru`.

| Forma | Rótulo | `roofKind` | Geometria específica residencial |
| --- | --- | --- | --- |
| `taipa` | Casa de taipa caiada | `gable` | Cunhais baixos e embasamento; casca genérica rebocada |
| `alpendre` | Casa sertaneja com alpendre | `hip` | Cobertura baixa frontal e série de apoios |
| `fazenda` | Casa de fazenda do sertão | `gable` | Alpendre, apoios de madeira e guarda-corpo com interrupção na entrada |
| `platibanda` | Casa urbana com platibanda | `flat` | Faixa sobre a frente e dois ressaltos; também herda cobertura de lazer |
| `pedra` | Casa de pedra do semiárido | `hip` | Mesma estrutura de cunhais e embasamento, com cor diferente na base |

Em usos não residenciais o ramo sertanejo acrescenta essencialmente cunhais e faixas. Persianas simplificadas só são tratadas nos lados frontal e posterior. Fonte: `js/city_architecture_variations.js:141`, `:147`.

### Família caribenha: 10 formas × 5 paletas = 50 IDs cadastrados

Padrão: `caribe_{forma}_{paleta}`. Paletas: `laguna`, `goiaba`, `manga`, `hibisco`, `menta`. Formas e paletas em `js/city_culture.js:2`; diferenças visuais em `js/city_architecture_variations.js:160`. Nenhuma dessas entradas é escolhida por `architectureFor` hoje.

| Forma | `motif` | `roofKind` | Tratamento residencial |
| --- | --- | --- | --- |
| `gingerbread` | `gingerbread` | `gable` | Alpendre e pequenos blocos de ornamento, séries nas janelas |
| `chattel` | `chattel` | `gable` | Alpendre frontal e ornamentos; a casca não é elevada por essa forma |
| `shotgun` | `shotgun` | `gable` | Alpendre com série de postes e guarda-corpo; planta continua genérica |
| `stilt` | `stilt` | `hip` | Quatro postes dentro do volume comum, alpendre e grade; a casa não ganha piso elevado real |
| `coral` | `coral` | `hip` | Blocos nos cunhais e faixas frontais |
| `breeze` | `breeze` | `flat` | Blocos decorativos sobre a parede e marquise frontal |
| `colonial` | `colonial` | `hip` | Alpendre de colunas e guarda-corpo |
| `art_deco` | `art_deco` | `flat` | Pilastras, ressaltos e coroamento em degraus |
| `courtyard` | `courtyard` | `flat` | Pérgola no teto e jardineiras frontais; não abre pátio na planta |
| `tin` | `tin` | `gable` | Pequenas nervuras horizontais no nível do teto e marquise; cobertura principal usa material comum |

### Entradas individuais: 25 IDs

Essas entradas não possuem `motif`. O rótulo não ativa automaticamente o ramo caribenho de mesmo nome. Fontes: `js/city_culture.js:95`, `js/city_architecture_variations.js:227`.

| ID | `roofKind` | Tratamento específico ou situação |
| --- | --- | --- |
| `adobe` | `gable` | Kit legado genérico |
| `cottage` | `hip` | Kit legado genérico |
| `timber` | `gable` | Vigas horizontais por pavimento em `city_renderer_3d.js:1285` |
| `hacienda` | `hip` | Duas colunas e pequena cobertura frontal em `city_renderer_3d.js:1289` |
| `gingerbread` | `gable` | Alpendre legado, persianas e pequenos ornamentos |
| `island_cottage` | `hip` | Alpendre legado |
| `shotgun` | `gable` | Alpendre legado um pouco mais profundo |
| `coastal_concrete` | `flat` | Reservatório, duas bordas laterais e painéis frontais |
| `chattel_house` | `gable` | Alpendre legado |
| `colonial_veranda` | `hip` | Alpendre legado |
| `coral_stone` | `hip` | Kit legado genérico |
| `pastel_cottage` | `gable` | Alpendre legado |
| `veranda_duplex` | `hip` | Alpendre legado |
| `courtyard_house` | `flat` | Kit legado; nome não abre pátio |
| `stilt_house` | `gable` | Alpendre legado; nome não eleva casca |
| `breezeway_house` | `hip` | Alpendre legado |
| `coral_gable` | `gable` | Alpendre legado |
| `tin_roof_cottage` | `gable` | Kit legado; material principal comum |
| `island_rowhouse` | `hip` | Kit legado; nome não associa vizinhos ou meeiras |
| `wraparound_veranda` | `hip` | Alpendre frontal legado; não envolve o perímetro |
| `art_deco_island` | `flat` | Kit legado; não ativa `motif:'art_deco'` |
| `hillside_villa` | `hip` | Kit legado; casca não é escalonada pela forma |
| `st_lucia_villa` | `gable` | Alpendre legado |
| `courthouse_neoclassical` | `flat` | Única entrada individual selecionada; colunata, frontão e cúpula pelo uso `courthouse` |
| `modern` | `flat` | Estilo de fallback para ID desconhecido |

## Rotas geradoras e restrições geométricas

1. **Uso e lote:** `CitySimulation.addBuilding` valida área mínima de quatro células, lados de 1 a 32 células e de 1 a 12 pavimentos. Ao ar livre força um pavimento. Não aplica limite por estilo. `js/city_simulation.js:793`, `:803`.
2. **Planta:** `CityHousing.addFloor` cria unidades de 1 × 1 célula. Em retângulos de pelo menos 3 × 3, reserva uma faixa central de circulação, sem consultar arquitetura. Quartos, banheiros, salas e locais de trabalho vêm do uso econômico. `js/city_housing.js:20`, `:37`.
3. **Módulo vertical:** `CITY_FLOOR_HEIGHT=1.8`; pavimentos e seleção física usam esse passo. Não converter para metros sem definir escala do jogo. `js/city_building_geometry.js:10`.
4. **Rotação:** apenas quatro quartos de volta. `modelSize` troca largura e profundidade nos quartos ímpares; células permanecem alinhadas ao mundo e detalhes são convertidos para fachada local. `js/city_building_geometry.js:23`, `js/city_renderer_3d.js:1228`, `:1340`.
5. **Aberturas reais:** a malha de célula corta portas retangulares de largura 0,44 e altura 1,45; janelas retangulares de largura 0,34 e altura 0,80, de 0,56 a 1,36 do pavimento. Parede tem recuo interior de 0,03. Arcos decorativos não alteram esses recortes. `js/city_renderer_3d.js:90`.
6. **Elegibilidade de janela:** `configureRoomWindow` usa tipo de cômodo e hash sem diferenciar pavimentos; banheiro comum não recebe janela. Abertura final considera face exposta, entrada, portas de sacada/passarela, relevo e densidade de fachada. `js/city_housing.js:16`, `js/city_renderer_3d.js:1216`.
7. **Composição de fachada:** quatro famílias por ID, ciclos de dois a quatro pavimentos, densidades nominais de 0,6/0,75/0,5/0,67. Alguns edifícios deixam uma fachada secundária cega no segundo tipo do ciclo. Esse algoritmo não consulta a arquitetura. `js/city_facade_patterns.js:2`, `:13`, `:24`.
8. **Fechamento óptico:** os vãos exteriores têm fundos opacos escuros e requadros, evitando enxergar cômodos em vistas oblíquas. Isso é solução visual, não simulação de espessura histórica. `js/city_building_openings.js:5`; acoplamento em `js/city_renderer_3d.js:1244`.
9. **Sacadas utilizáveis:** um algoritmo próprio fixa colunas de sacada alinhadas, só sobre cômodos elegíveis em todos os pavimentos. Profundidades residenciais de 0,68 ou 0,85; outras de 0,62. Material de guarda-corpo escolhido por ID entre ferro, pedra, madeira e treliça. Não é escolhido por época ou região; cobre até duas faces e omite um tipo do ciclo vertical. Capacidade de uma pessoa por sacada. `js/city_balconies.js:31`, `:50`, `:63`.
10. **Cobertura utilizável:** residências de `roofKind:'flat'` recebem terraço com capacidade quatro. Empresariais recebem espaço de terraço independentemente de `roofKind`. Alterar telhados demanda verificar usuários e acessos de lazer. `js/city_balconies.js:74`.
11. **Casca visual:** as unidades são reunidas em uma malha, com laje plana superior comum; o telhado inclinado é acrescentado ao grupo de fachada. Colunas internas de apoio repetem a cada pavimento, por malha de vãos com base em quatro células. `js/city_renderer_3d.js:1210`, `:1246`, `:1277`; `js/city_building_geometry.js:106`.
12. **Kit de arquitetura:** `addArchitectureVariations` acrescenta peças, não altera unidades e não reserva piso de rua. Os próprios comentários declaram essa condição. Alpendres e sacadas projetam além do retângulo da casca; formas de pátio/pilotis não remodelam a planta. `js/city_architecture_variations.js:52`, `:54`.
13. **Kit funcional:** comércio, indústria e edifícios cívicos acrescentam objetos, colunas, cúpulas, chaminés e sinalização pelo uso, sobre o estilo sorteado. Uma biblioteca colonial pode receber rotunda; IML pode receber aletas e claraboia; indústrias recebem equipamentos. `js/city_architecture_variations.js:275`, `:282`; `js/city_building_details.js:18`.
14. **Terreno:** base é recalculada; apoios e escadaria de quatro degraus compensam diferença com a rua, exceto lote nivelado. Fonte: `js/city_renderer_3d.js:1378`.
15. **Expansão vertical:** limite global continua 12 e a expansão também restringe altura a duas vezes o menor lado, com mínimo de dois pavimentos. A arquitetura não participa da validação. `js/city_development.js:112`.

### Coberturas: significado exato dos cinco valores

Fonte integral: `js/city_building_roof.js:1`. A laje superior comum é independente dessa função.

| `roofKind` | Construção atual | Consequência |
| --- | --- | --- |
| `gable` | Prisma triangular extrudado pela profundidade; altura fixa 0,75; beiral 0,10 | Cumeeira paralela à profundidade local; inclinação muda quando largura muda |
| `hip` | Cone de quatro faces escalado como pirâmide retangular; altura fixa 0,75 | Sempre um único ápice, mesmo em planta muito comprida; não forma cumeeira longitudinal |
| `mansard` | Tronco de pirâmide de 0,42 + pirâmide de 0,42 | Dois patamares de inclinação, ápice central; não descreve estrutura de sótão utilizável |
| `shed` | Caixa de espessura 0,16 girada 0,18 radianos | Plano único inclinado; projeção e cota do beiral variam com a profundidade |
| `flat` | Função não gera volume adicional e descarta material | Permanece a laje superior e eventuais parapeitos/equipamentos |

As coberturas não recebem escolha de direção de cumeeira, inclinação proporcional ao vão, rincões, espigões explícitos, frechal, caibros, cachorros ou sistema regional de beira. Pode haver um pequeno telhado de entrada separado do principal.

### Materiais, detalhes e desempenho

`createCityBuildingMaterial` converte todo `kind:'roof'` em `portugueseClayTileTexture`; o material de parede é reboco e o de madeira é tábuas. `js/renderer_3d.js:5928`. A textura de telha tem 256 × 256, variação por cor, mipmaps e anisotropia; reboco/madeira têm 32 × 32, normal map e filtro de pixel. `js/caribbean_pixel_materials.js:24`, `:101`. Assim, um rótulo de telhado metálico não basta para trocar o material da cobertura principal.

O kit de detalhes mantém outra fábrica de texturas de 32 × 32 para reboco, madeira, pedra, telha, metal e folhagem; diversos materiais são inferidos comparando valores exatos de cor. `js/city_architecture_variations.js:9`, `:57`. Cor e material construtivo não são metadados independentes em todo o caminho.

Janelas coloniais portuguesas e holandesas usam duas folhas por abertura e o mesmo kit de quatro variantes de cabeceira. Vidro e parte opaca são instanciados por orientação; cada folha tem quatro pequenas travessas e abre cerca de 79,2 graus. Fechamento responde a pavimentos com pessoas dormindo. `js/city_architecture_variations.js:385`, `:407`, `:449`; `js/city_renderer_3d.js:1418`.

Na rota urbana inspecionada não há um seletor explícito de malhas simplificadas de arquitetura por distância. Há ocultação por retângulo visível, fusão estática de detalhes, instâncias de venezianas, lotes de apoios e escadas e mipmaps do telhado. Fontes: `js/city_renderer_3d.js:1101`, `:1354`, `:1448`. Portanto, aumentar ornamento por janela multiplica geometria pelo número de vãos e pavimentos visíveis; deve-se preservar a possibilidade de agrupar peças e medir a cena real.

O modo interior esconde cobertura e grupo de fachada para expor o pavimento ocupado. Fonte: `js/city_interior_view.js:2`. Toda solução que mova detalhes para fora desses grupos exige conferir a visibilidade no corte.

Fazendas verticais usam gerador próprio com galerias abertas, andares separados e a mesma seleção de estilo/telhado; não passam pelo kit completo de fachada. `js/city_vertical_farm_renderer.js:11`. Parques e premissas ao ar livre têm outra rota, `syncOpenAir`, em `js/city_renderer_3d.js:1458`. Mercado escolhe novamente uma paleta sem semente de cidade em `js/city_market_model.js:6`; isso merece atenção ao manter coerência cromática entre casca e bancas.

## Hipóteses prioritárias para revisar os modelos

A tabela separa o comportamento verificado no código das hipóteses sobre fidelidade histórica.

| Prioridade | Hipótese / pergunta histórica | Evidência da implementação | Direção de avaliação futura |
| --- | --- | --- | --- |
| Alta | A taxonomia mistura período, uso, tipologia, lugar, técnica e revestimento | `barroco`, `terrea`, `rural`, `azulejo`, `acores` são opções mutuamente exclusivas, `city_culture.js:37` | Separar quais características podem coexistir e quais exigem região/data próprias |
| Alta | `barroco → mansard` e `pombalino → flat` podem impor coberturas inadequadas como regra geral | `city_culture.js:39` | Identificar precedentes precisos e soluções comuns; distinguir exceção de regra |
| Alta | Térrea de vários andares e sobrado de um piso enfraquecem o significado tipológico | Seletor não lê pavimentos; altura permitida 1..12, `city_simulation.js:803` | Definir invariantes tipológicos compatíveis com expansão e saves |
| Alta | Volume, lote e cobertura dominam a leitura mais que ornamentos aplicados | Casca comum e telhado fixo, `city_renderer_3d.js:1277` | Estudar largura/profundidade, cumeeira, alinhamento à rua, vãos e meeiras antes dos acessórios |
| Alta | As coberturas piramidais constantes deformam casas de plantas alongadas | `city_building_roof.js:6` | Confrontar quatro águas com cumeeira e telhados de duas águas por tipo de lote |
| Alta | Pátio, pilotis, chattel e shotgun estão representados principalmente pelo nome e adereços | `city_architecture_variations.js:165`, `:175`, `:203` | Exigir prova de planta/volume/elevação para cada tipologia |
| Alta | Frontões holandeses são adereços acima de um prisma triangular comum | `city_architecture_variations.js:493` | Conferir contorno construído, espessura e relação do pano de fachada com as águas do telhado |
| Média | Azulejaria e cantaria precisam de função e distribuição mais claras | Faixa baixa `azulejo`, cunhais `acores`, `city_architecture_variations.js:535` | Distinguir revestimento integral, silhar, cercaduras, cunhais, pedra aparente e pintura |
| Média | Pequenos toldos em todas as janelas coloniais, chaminés residenciais e águas-furtadas por sorteio podem criar repertório genérico | `city_architecture_variations.js:251`, `:459` | Separar elementos documentados por região/clima/época dos acessórios incidentais |
| Média | Ciclos de fachada de 2..4 andares e sacadas escolhidas por ID podem contrariar ordens compositivas específicas | `city_facade_patterns.js:2`, `city_balconies.js:35` | Conferir alinhamento de vãos, distinção térreo/nobre, sacada corrida versus individual e material |
| Média | Material principal não diferencia taipa, adobe, pedra coralina, metal e concreto pelos seus rótulos | `renderer_3d.js:5928` | Determinar quais diferenças devem aparecer no volume, relevo, superfície e envelhecimento |
| Média | Sorteio regional misturado edifício a edifício pode apagar a lógica urbana de cada conjunto | `architectureFor` não lê vizinhança ou região | Estudar conjuntos de rua, lotes, alinhamentos, gabarito e transformação histórica |
| Média | Colunas, cúpulas e equipamentos por uso podem colidir com a solução do estilo | `city_architecture_variations.js:282` | Estabelecer compatibilidades funcionais sem tratar toda adaptação contemporânea como erro |

## Fixtures e evidência já disponível

| Arquivo | O que cobre hoje | Limite para um estudo de fidelidade |
| --- | --- | --- |
| `tests/building_facade_preview.html:1` | Quatro composições, prédios holandeses, rotação e horário por parâmetros | Não é catálogo de todos os estilos; usa seletor que sobrescreve arquitetura |
| `tests/shutter_geometry_benchmark.html:1` | Comparação gráfica de geometria anterior/nova, folhas abertas/fechadas, quatro faces, dia/noite, projeções | Mede equivalência técnica, não repertório histórico |
| `tests/building_facade_consistency.test.mjs:1` | Ciclos de andares, alinhamento, máscaras de fachadas cegas, dimensões e elegibilidade de sacadas | Exercita principalmente `architecture:'modern'` e regras comuns |
| `tests/balcony_living.test.mjs:7` | Acesso físico, ocupação e recuperação de lazer em sacada/terraço | Mudanças morfológicas precisam preservar essas ações |
| `tests/building_opening_faces.test.mjs:1` | Fundos de vãos, quatro faces, bloqueio de visadas oblíquas e corte interior | Não testa arco/cantaria históricos |
| `tests/city_building_geometry.test.mjs:1` | Volume de seleção física para pedreira e edifício | Não comprova proporções históricas |
| `tests/elongated_buildings.test.mjs:5` | Plantas 2 × 10, 10 × 2, 3 × 12, 12 × 3 | Casos necessários para revisão dos telhados |
| `docs/performance-shutter-geometry.md:1` | Registro anterior de imagem preservada e redução de geometria | Resultado histórico do repositório, não reexecutado nesta auditoria |

Nenhuma captura foi produzida aqui. Para a futura galeria, cada imagem deve ficar abaixo de 1.000.000 bytes e declarar estilo, semente, uso, pavimentos, lote, rotação, horário e câmera. Comparar mesma cena antes/depois, elevação e vista oblíqua; confrontar também planta quando a hipótese envolver pátio, pilotis, uso misto ou circulação.

## Catálogo separado das casas de sobrevivência

Há outra rota, independente de `HOUSE_STYLES`: entidades com `properties.house`/casa de líder usam geometrias e instâncias de `js/renderer_3d.js`. A lista efetiva possui **29 variantes residenciais**, apesar do fallback/contador de 30 e dos comentários antigos. A enumeração comentada pula o número 28. A inicialização dos arrays em `js/renderer_3d.js:4730` é a evidência de contagem; não somar essas formas aos 232 IDs urbanos.

| Índice efetivo | Gerador (`create…WallGeo` / `create…RoofGeo`) | Identificação no comentário ou função |
| --- | --- | --- |
| 0 | `WoodCabin` | Cabana de madeira, 2 pisos |
| 1 | `StoneCottage` | Cottage de alvenaria, 2 pisos |
| 2 | `ThatchedHut` | Casa redonda de cobertura cônica, 2 pisos |
| 3 | `LogLodge` | Casa de troncos, 3 pisos |
| 4 | `HalfTimbered` | Tudor em enxaimel, 2 pisos |
| 5 | `MudBrickAdobe` | Adobe/pueblo, 2 pisos escalonados |
| 6 | `MountainStilt` | Casa alpina elevada, 3 níveis |
| 7 | `Longhouse` | Longhouse nórdica, salão alto |
| 8 | `BoneOssuary` | Ossuário de ossos, 3 pisos |
| 9 | `WatchtowerVilla` | Vila senhorial, 4 pisos |
| 10 | `TimberTower` | Torre de madeira, 3 pisos |
| 11 | `StoneTownhouse` | Casa urbana estreita de pedra, 3 pisos |
| 12 | `StiltWatchShack` | Abrigo de vigia elevado |
| 13 | `PlasterSteeple` | Casa urbana de reboco em torre |
| 14 | `SingleCabin` | Cabana térrea |
| 15 | `SingleStoneCottage` | Cottage térreo de pedra |
| 16 | `FencedRanch` | Rancho cercado |
| 17 | `CourtyardHacienda` | Hacienda de pátio |
| 18 | `AdobeRancho` | Rancho térreo de adobe |
| 19 | `GroundCroft` | Pequena casa térrea |
| 20 | `LShapedVilla` | Vila em L |
| 21 | `SteppedSanctuary` | Pavilhão em pirâmide escalonada |
| 22 | `OctagonalMill` | Torre octogonal |
| 23 | `CantileverChalet` | Chalé em balanço |
| 24 | `BridgeHouse` | Casa com passagem sob o volume |
| 25 | `SunkenAtriumVilla` | Vila de átrio |
| 26 | `MinaretHermitage` | Torre esguia com cúpula |
| 27 | `BarbicanManor` | Casa fortificada com duas torres |
| 28 | `CruciformGrange` | Casa de alas em cruz; comentário diz 29 |

Os nomes identificam intenções do código, não certificam autenticidade. Os geradores estão entre `js/renderer_3d.js:1684` e `:2213`. A seleção usa `houseVariant` ou hash da posição; o número real de variantes vem de `instHouseWallVariants.length`. Capacidade alocada: 200 instâncias por variante; rotação cardinal. `js/renderer_3d.js:4793`, `:9164`, `:9212`.

Há sete variantes de casas de líderes, inicializadas em `js/renderer_3d.js:4810`: `LeaderCitadel`, `LeaderJarlHall`, `LeaderZiggurat`, `LeaderPagoda`, `LeaderSanctuary`, `LeaderMonolith`, `LeaderImperial`. Recebem índice módulo sete e capacidade de 50 instâncias por variante (`js/renderer_3d.js:9193`). Cada variante exige uma avaliação própria de forma e escala.

Também existem geradores de armazém, abatedouro, cozinha e poço nessa rota, a partir de `js/renderer_3d.js:2425`. Esta auditoria localizou essas rotas para não aplicar correções urbanas à família errada; não realizou validação histórica integral dos modelos de sobrevivência.
