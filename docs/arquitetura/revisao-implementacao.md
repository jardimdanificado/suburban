# Registro da revisão arquitetônica do jogo

Data: 12 de dezembro de 2026. Esta etapa responde à crítica de repetição de caixas introduzindo receitas de planta e cobertura para novas moradias. **O remake completo das 232 variantes urbanas, casas de sobrevivência, casas de líderes ou programas cívicos continua pendente.**

## Mudanças implementadas nesta etapa

### Contexto urbano e escala

- A seleção contextual de São Luís, Amsterdam, Recife/Maurícia e Nova Amsterdam permanece explícita e associada a cada edifício. O modo legado continua determinístico e não afirma um lugar histórico específico.
- A geração inicial em `growing` e `developed` considera faixas de altura para moradia em cada contexto. Em Nova Amsterdam, as casas iniciais ficam entre um e dois pavimentos; o número de casas aumenta para compensar a redução da capacidade planejada. Os demais edifícios de infraestrutura e torres mantêm os pavimentos previstos pelo preset.
- Projetos residenciais com altura automática usam a faixa do contexto. Alturas passadas explicitamente e expansões continuam sob controle do projeto/construtor.

As faixas de geração controlam a variedade de alturas no jogo.

### Formas e materiais

- Amsterdam recebe seções próprias de cobertura de duas águas para as frentes estreitas representadas pelo jogo. O frontão escalonado forma uma silhueta construída e acompanha a cumeeira.
- Recife/Maurícia passa a incluir uma variante híbrida com tela de madeira na fachada, além das formas de empena escalonada e quatro águas já registradas.
- Nova Amsterdam conserva casas de madeira ou tijolo, e esses fechamentos agora usam texturas diferentes: tábuas com juntas verticais ou fiadas de alvenaria. O contexto também reduz a altura da moradia gerada.
- As águas do telhado e os fechamentos de empena usam malhas e materiais separados. A empena deixa de parecer uma face de telha colada sobre a casa.
- A geometria de quatro águas mantém cumeeira longitudinal e a altura correta do perfil em relação ao beiral, sem acrescentar o mesmo trecho de inclinação duas vezes quando há beiral.

### Plantas e composição espacial

- A construção de casa residencial pode gravar uma receita de planta explícita sem mudar o ID visual salvo. Construções antigas sem a receita preservam o arranjo antigo.
- `courtyard` constrói alas ao redor de um vazio central; o vazio não ganha unidade residencial nem laje de pavimento. A circulação interior inclui o pátio apenas no térreo, há uma ligação coberta, e as seções de cobertura contornam o vazio.
- `shotgun` passa a ocupar uma faixa de um cômodo de largura com sequência conectada da entrada ao fundo; a casca e o telhado acompanham essa faixa e deixam o restante do lote aberto.
- A nova família `meia_morada` representa uma organização residencial de um vão com sequência interior e cobertura própria.
- O seletor `comparative` torna as formas caribenhas existentes alcançáveis no jogo como opções de composição.
- Amsterdam agora alinha aberturas frontais aos centros das baias e desenha divisórias contínuas entre as coberturas individuais. É ainda uma subdivisão de fachada sobre um edifício simulado, não uma reconstrução parcelar de casas independentes.

A comparação em [prévia arquitetônica](../../tests/fixtures/architectural_plan_preview.html) usa o renderer do jogo, escala e câmera comuns para Amsterdam, pátio, shotgun e meia-morada. A captura inspecionada em `/tmp/suburban-architectural-plan-preview.jpg` tem 53.473 bytes e não registrou erros de página ou shader. Ela valida leitura espacial relativa, não autenticidade, navegação no mundo completo ou desempenho em mapa populado.

A seleção de uma região é opcional. O jogo ainda não reproduz canal, muralhas, quintais, adensamento, pontes e distribuição funcional dos bairros como uma malha urbana regional completa.

## O que falta antes de considerar o retrabalho completo

- Pátio, shotgun e meia-morada agora possuem receitas para novas casas residenciais. As outras famílias continuam sem esse nível de remake: palafitas não elevam corpo e acesso; galerias ainda não integram circulação; sobrado mercantil não possui separação de uso térreo/superior; casa rural/quinta não tem programa ou implantação própria; e casa térrea ainda não impõe altura de um pavimento.
- Os rótulos de variantes neerlandesas genéricas, caribenhas, açorianas, sertanejas e casas de sobrevivência ainda precisam de revisão individual.
- Esta etapa não refaz as 232 variantes de fachadas e volumetrias, as 29 casas de sobrevivência, sete casas de líderes, nem os programas cívicos, religiosos e produtivos.
- A prévia comum confere massa e cobertura das quatro composições. Falta testar chegada e ocupação no jogo completo, fachada interna do pátio, variantes rotacionadas de lote retangular, desempenho em assentamento denso e uma revisão comparativa de vãos em estilos fora de Amsterdam.

## Verificação registrada

Passaram os testes focados de cobertura, materiais de fachada, contexto, persistência de identidade, altura regional, presets de assentamento, consistência de vãos, receitas de planta e rotas internas. `git diff --check` e a verificação de sintaxe dos módulos alterados passaram. A suíte `world_presets.test.mjs` passou no caso isolado de seleção dos contextos; a execução integral junto de vários testes demorados terminou com a suíte agregada marcada como falha sem detalhe individual. A suíte completa não está declarada aprovada.
