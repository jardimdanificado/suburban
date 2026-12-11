# Campanhas políticas: identidade e materiais

A linguagem dos materiais eleitorais reúne santinho, santão, colinha, folder, adesivos, praguinha, cartazete, bandeira e comunicação digital, com uma identidade que conecta as peças. O código do Esenho foi consultado como recurso técnico possível.

## Como os materiais funcionam em conjunto

A candidatura tem um núcleo reconhecível: nome, número, cargo, identificação partidária, retrato e uma linguagem de cores, formas e letras. Esse núcleo recebe composições diferentes conforme a função e o suporte.

A marca eleitoral pode integrar nome e número em um bloco desenhado. Uma fotografia pode aparecer recortada sobre campos de cor, em uma situação documentada ou em enquadramento cadastral para urna. Cada uso impõe necessidades distintas.

O impresso também faz parte de uma cadeia de trabalho: definição de conteúdo, criação, revisão dos dados, produção, acabamento e circulação. Essa cadeia envolve comunicação, finanças, jurídico, operação e relacionamento com a gráfica. A qualidade da imagem é uma etapa desse processo.

## Função e composição de cada suporte

Cada suporte exige composição adequada à sua função e às condições de leitura.

| Material | Função principal | Consequência para a composição |
| --- | --- | --- |
| Santinho | Reconhecimento e apresentação breve que cabe na mão | Frente e verso têm papéis próprios; nome, número, cargo e rosto precisam sobreviver à redução |
| Santão | Apresentação com mais espaço para pautas | Ampliar a informação útil com hierarquia, preservando identificação |
| Colinha / como votar | Apoiar identificação dos cargos e sequência numérica | Campos, ordem e quantidade de dígitos são conteúdo funcional; exemplo de urna e confirmação têm função didática |
| Folder | Desenvolver apresentação e propostas | Planejar capa, interior, dobra e percurso de leitura; o espaço aberto difere da peça fechada |
| Praguinha / adesivo de peito | Identificação rápida em área pequena | Concentrar a mensagem; desenhar para o recorte circular e preservar área segura |
| Adesivo pequeno | Reconhecimento em um suporte específico | Nome/número e marca ganham prioridade sobre texto longo |
| Adesivo perfurado | Identificação no vidro real do veículo | Composição larga, leitura breve, forma do vidro, margens e limpador precisam ser considerados |
| Cartazete | Exposição frontal com identificação e mensagem breve | Aproveitar a área para leitura a distância adequada, com retrato e bloco tipográfico claros |
| Bandeira | Reconhecimento com movimento e distância | Pouca informação, grandes massas de cor e nome/número fortes |
| Feed, stories e demais peças digitais | Comunicação sequenciada em telas e recortes diferentes | Recompor informação para cada proporção; preservar identidade e legibilidade na tela |

## Critérios de composição visual

| Elemento | Papel na composição | Critério de trabalho |
| --- | --- | --- |
| Número | Grupo principal de reconhecimento, integrado à identidade das peças | Preservar os dígitos completos e corretos e dar ao grupo uma leitura clara. Quantidade de dígitos depende do cargo/ciclo representado |
| Nome | Forma um bloco de identidade, com decisões de quebra, largura, peso e relação com o sobrenome | Compor o nome real; testar nomes longos e acentos sem mutilar a identidade |
| Cargo | Identifica a disputa e orienta o entendimento do número e da chapa | Manter leitura distinta de slogan e nome; preservar clareza mesmo em corpo menor |
| Retrato | O rosto ajuda a reconhecer a candidatura; recorte e pose são parte da composição | Usar enquadramento e proporção consistentes; preparar a integração entre rosto, fundo e texto |
| Partido e chapa | Assinaturas e apoios ocupam papéis próprios; majoritária e proporcional não recebem automaticamente o mesmo rodapé | Derivar informações dos dados reais da candidatura e do contexto representado |
| Cor e formas | Cores e formas definem a linguagem de cada identidade | Construir uma identidade coerente para cada candidatura |
| Tipografia | Há marca expressiva e texto informativo; simplificações podem melhorar reduções | Definir papéis, contraste, espaçamento e variantes; conferir glifos portugueses e a fonte efetivamente carregada |
| Slogan e pautas | Sintetizam ou desenvolvem o conceito, conforme o espaço | Adequar a quantidade de conteúdo ao suporte e manter a relação com o programa apresentado |
| Vazio e alinhamento | Espaço vazio e percurso de leitura organizam as informações | Agrupar informações, criar margens e evitar competição entre todos os elementos |
| Expediente | Identificação de contratante, produtor e tiragem | Reservar espaço desde a composição e revisar conteúdo, legibilidade e contexto; zeros de modelo não são dados finais |

Proporção de retrato, fonte, grid e paleta são decisões de cada identidade. Um recurso estético não demonstra ganho causal de votos.

## Procedimento para trabalhos futuros

1. **Definir a candidatura e os dados.** Nome de campanha, cargo, número, partido/chapa, identidade existente, retratos, programa e autoria/produção dos materiais.
2. **Definir o conjunto de peças.** Finalidade, suporte, proporção, frente/verso, área disponível e conteúdo necessário de cada aplicação.
3. **Construir o núcleo da identidade.** Marca, relação nome/número/cargo, paleta, tipografia, fotografia e formas; prever versões completas e reduzidas.
4. **Compor por função.** Preparar cada formato a partir do mesmo núcleo, respeitando suas necessidades de leitura, corte, dobra e distância.
5. **Revisar conteúdo.** Conferir dígitos, cargos, nomes, apoios, contatos, QR e dados de produção; retirar placeholders e dados herdados de outro ciclo.
6. **Preparar a saída concreta.** Usar dimensões, acabamento, resolução, sangria e condições de cor exigidas pelo destino.
7. **Conferir no uso final.** Examinar a peça em tamanho real/reduzido, frente e verso, recortes e fundo. Na simulação, verificar também a textura no objeto e nas distâncias da câmera.

Esse procedimento organiza decisões de produção visual. As regras e o calendário de uma eleição real exigem fontes vigentes do respectivo ciclo.

## Utilidade do Esenho e relação com o projeto

O Esenho oferece objetos SVG, tipografia SVG, imagens, recortes, camadas raster, composição e efeitos materiais. O estudo verificou diferenças entre esses recursos, o núcleo bitmap e a fachada do SDK. Há métodos de alto nível sem comando padrão registrado e limites de fontes, medição e exportação; o nome de uma API, isoladamente, não prova um fluxo completo funcional.

O Suburban já possui retratos dos cidadãos, identidade partidária, materiais físicos e instalação. O compositor atual de campanha é um Canvas de 512 × 256 em [city_campaign_renderer.js](/home/jardel/repos/suburban/js/city_campaign_renderer.js:34), com número partidário, nome, bandeira e retrato. Sua existência é um ponto de entrada para uma eventual tarefa de composição; exige decisões próprias de formato e composição. A auditoria detalha o que já existe e quais decisões dependem de trabalho futuro em [esenho.md](/home/jardel/repos/suburban/docs/campanhas-politicas/esenho.md).

Este trabalho registra conhecimento e observações de código. Nenhum comportamento da simulação, renderer ou arquivo do Esenho foi alterado.
