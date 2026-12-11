# Expansão eleitoral no Suburban

Implementação de 11/12/2026. As medidas do catálogo são escolhas da simulação.

## Materiais e meios

| Material | Apresentação | Circulação no jogo |
| --- | --- | --- |
| Santinho | Retrato, nome, cargo e número; propostas e vice no verso | Três exemplares impressos por contrato, entregues individualmente |
| Colinha | Identificação na frente e cargos/números reais no verso | Impressos portáteis; chapas extensas recebem indicação da quantidade restante |
| Santão | Maior espaço para apresentação e pautas | Distribuição de exemplares físicos |
| Folder | Capa e contracapa, interior em dois painéis e uma dobra | Distribuição de exemplares físicos |
| Praguinha | Composição circular com área segura para rosto, nome e número | Exemplar portátil de identificação |
| Cartazete | Composição vertical, retrato e mensagem breve | Instalação em parede autorizada, papel dentro da área disponível |
| Adesivo de parede | Faixa horizontal de reconhecimento | Instalação em parede autorizada, proporção distinta do cartazete |
| Bandeira | Grandes massas de cor, retrato e número | Tecido instalado no mundo; mantém os mecanismos de bandeiraço, janela e telhado |
| Faixa | Identificação horizontal de fachada | Tecido e autorização do imóvel |
| Pintura | Cor partidária aplicada à fachada | Tinta, trabalho e autorização; sem letreiro pintado com nome e número |
| Anúncio em jornal | Apresentação identificada como publicidade paga, com slogan, vice e programa | Encomenda à redação privada, impressão, circulação e leitura do exemplar |

O catálogo compartilhado está em `js/city_campaign_formats.js`. O número de um candidato vem dos dados da candidatura; o compositor não cria sufixos eleitorais. Um vice sem número próprio aparece identificado pelo nome e cargo.

## Visual e interface

A identidade usa as cores e a bandeira do partido, uma assinatura consistente entre seus candidatos, variações de composição e tipografia de acordo com o suporte. Nome e número são medidos e quebrados sem deformação horizontal. Os retratos conservam a proporção do cidadão fotografado. Campos claros e escuros usam tinta contrastante.

O compositor oferece frente e verso de santinhos, colinhas e santões, capa/contracapa e interior do folder, recorte circular da praguinha e composições horizontais para adesivos e faixas. Texturas de parede respeitam a geometria física do papel. Há espaço para identificação do produtor e tiragem quando esses dados existem.

Na mesa de campanha, **Propaganda eleitoral** permite escolher, visualizar e contratar os formatos. A ficha da candidatura reúne identidade, materiais e produção. O acervo permite abrir o exemplar distribuído e consultar frente e verso de sua edição preservada.

Em **Imprensa e debates**, o jogador pode escolher uma redação privada e encomendar um anúncio do programa. A encomenda aguarda a próxima edição aberta, papel e trabalho. A cobrança acontece na impressão pelo fundo partidário, com os registros normais da economia. A interface mostra a situação das encomendas e oferece acesso ao acervo do jornal.

## Produção e preservação

Os formatos usam as cadeias existentes de panfletos, tecido, tinta e jornais. Contratos respeitam estoque, caixa partidário, trabalhadores, deslocamento, autorização, instalação e limites de equipes. Cada exemplar portátil pode ser entregue uma vez; não há contatos extras depois que a equipe fica sem exemplares.

A retirada registra o conteúdo e a aparência impressos. Uma mudança posterior de slogan, programa, roupa ou candidatura não reescreve o exemplar. O acervo conserva o material fechado e a leitura aprende as propostas efetivamente impressas. Os novos campos acompanham o save, e contratos antigos usam o formato correspondente ao seu tipo físico.

Anúncios encomendados não geram conhecimento eleitoral no agendamento. Uma edição pode trazer até dois anúncios políticos; novas cópias da mesma edição preservam o conteúdo e não cobram novamente. Ordens vencidas ou sem candidatura válida são canceladas. A organização automática respeita o controle manual do jogador.

## Linguagem política

Os slogans podem partir da proposta real e do nome da cidade, com variações de compromisso, prioridade e apresentação. A abertura da eleição, o segundo turno e a confirmação do programa pelo jogador utilizam esse caminho. As frases existentes nos saves e nos exemplares já produzidos são preservadas.

Nomes partidários mantêm os eixos ideológicos, as regras de herança e a unicidade das siglas. A revisão gramatical trata adjetivos com concordância e doutrinas como complementos nominais.

## Verificação

Os testes focados cobrem composição, contraste, nomes longos e acentos, números de cinco dígitos, retratos, cache e orçamento de fotografia, frente/verso, formatos, permissões, escalada e instalação, estoque, circulação individual, caixa partidário, jornais, leitura do conteúdo impresso e persistência em saves. Slogans e nomes partidários têm provas de determinismo, diversidade, concordância e integração com as candidaturas.

A galeria reproduzível está em `tests/campaign_materials_preview.html`; a captura abaixo usa o retrato 3D real e os mesmos compositores da interface. A conferência no Chromium cobriu nove formatos visuais, treze faces, desktop e largura de 390 pixels, sem erros de página ou transbordamento horizontal.

![Materiais eleitorais](previa-materiais.png)
