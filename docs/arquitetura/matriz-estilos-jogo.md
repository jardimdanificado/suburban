# Prioridades de revisão dos modelos de arquitetura

| Ordem | Problema constatado no código | Correção proposta | Condição funcional a preservar |
| --- | --- | --- | --- |
| 1 | `architectureFor` não recebe região, época, lote, altura ou vizinhança; a sincronização recalcula `b.architecture`. | Definir identidade persistente do exemplar e contexto antes de escolher componentes; separar a escolha de estilo da escolha de paleta. | Determinismo das cidades, carregamento de saves, seleção e galeria de inspeção. |
| 2 | `hip` é pirâmide de ápice único até em retângulos muito compridos; altura do telhado é fixa. | Quatro águas retangulares com cumeeira, panos trapezoidais e tacaniças; inclinação e orientação coerentes com vão e corpo. | Lotes alongados, rotação cardinal, corte interior e agrupamento de malhas. |
| 3 | `pombalino → flat`, `barroco → mansard` e `platibanda → flat` são equivalências fixas. | Separar sistema de cobertura, coroamento e rótulo estilístico. | Pessoas, escadas e ações de lazer em terraços não podem ficar dentro de telhado inclinado. |
| 4 | Receitas de planta para pátio, shotgun e meia-morada já alteram novas casas; palafita, galerias e varanda envolvente continuam como acessórios. | Conservar vazio central, sequência de cômodos e faixa de um vão com circulação e cobertura coerentes. A elevação das palafitas e a passagem das galerias ainda precisam atravessar corpo e navegação. | Navegação, portas, escadas, unidades habitáveis, terreno e seleção física. |
| 5 | Aberturas e sacadas vêm de algoritmos independentes do estilo, com recortes retangulares comuns. | Definir eixos, hierarquia térreo/andar, exposição e meeiras; distinguir janela de peito, rasgada, balcão entalado e sacada. | Vãos reais, folhas móveis, acesso às sacadas e ocultação na vista interior. |
| 6 | Todo material principal de cobertura passa pela textura de telha portuguesa; materiais são parcialmente inferidos por cor. | Separar material, acabamento e cor. Tijolo, terra, madeira, pedra, metal e concreto não são uma paleta única sobre a mesma constituição. | Instâncias, materiais compartilhados, iluminação e custo de geometria. |
| 7 | Uma mesma marquise, cornija ou moldura pode aparecer em muitas famílias e faces. | Criar repertório de componentes compatíveis com o exemplar, concentrando ornamento em campos bem definidos. | Leitura em pequena escala e desempenho em ruas densas. |

## Conferência no jogo

A galeria precisa controlar estilo, semente, uso, lote, pavimentos, rotação, horário e câmera; a sincronização atual que sobrescreve arquitetura deve ser considerada ao preparar esse instrumento. Verificar navegação interior, portas e folhas, escadas, ocupação de sacadas e terraços, seleção física, carregamento e desempenho nas mesmas cenas. As fixtures existentes estão relacionadas na auditoria e podem ser reaproveitadas conforme a mudança.
