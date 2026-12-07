# Desenvolvimento econômico e planos urbanos partidários

## Problemas reproduzidos

A auditoria autônoma de referência, com 128 moradores, seed 1337 e 23 dias, terminou no dia 24 com 33 empresas. Os setores industriais presentes eram mineração, cozinha e extração de argila. As etapas de transformação avançadas continuavam aguardando a fila de obras. Várias construções tinham materiais entregues e ainda não haviam recebido trabalho.

O planejador também exigia a instalação de um fornecedor antes de abrir o consumidor industrial, mesmo quando insumos negociáveis já estavam disponíveis. Habitação e outros serviços podiam ocupar toda a capacidade de construção. O cadastro de terrenos utilizava o mesmo espaçamento e catálogo para todos os governos.

Uma inspeção do estado autônomo revelou um bloqueio adicional: a sincronização de interiores tratava operários de ampliações como clientes de um serviço. Moradias sem balcão de atendimento mantinham esses trabalhadores esperando, antes de aplicar qualquer trabalho. Ampliações agora usam a célula física de trabalho definida no último andar existente. O teste de regressão falha antes da correção e comprova a conclusão, consumo de pedras e conservação de dinheiro depois dela.

## Cadeias produtivas

- Estoque negociável de insumos permite iniciar uma etapa de transformação sem esperar outro fornecedor local. A compra e a entrega continuam necessárias.
- Processadores com insumos disponíveis recebem prioridade sobre etapas sem condições de operar.
- Uma vaga adicional na fila exige demanda, três lotes de insumos disponíveis, espera mínima de 12 horas, trabalhadores disponíveis e financiamento completo. Outro processador em construção impede essa exceção.
- Incentivos setoriais ponderam a prioridade de investimento; não dispensam terreno, orçamento, materiais ou trabalho.

O teste `advanced_industry_rollout.test.mjs` usa demanda doméstica normal, sem injetar uma demanda artificial. Ele financia uma fábrica de móveis apesar da fila habitacional, transporta pedras e insumos comprados, conclui a obra com trabalho e produz um móvel. Também verifica a conservação monetária e a recusa da exceção quando faltam recursos.

## Incentivos e dinheiro público

Sete parâmetros entram no catálogo econômico existente, com projetos de lei, decretos quando permitidos, afinidade ideológica e revisão das secretarias:

- Percentual do orçamento diário destinado ao desenvolvimento.
- Contrapartida ao capital investido pelo fundador.
- Apoio à agricultura, indústria, comércio, serviços e cultura/turismo.

Uma empresa nova, privada e operacional pode receber contrapartida uma única vez, limitada pelo capital investido, necessidade operacional e orçamento. O primeiro empreendimento de um tipo recebe prioridade adicional. Empresas em atividade podem receber uma parcela dos custos efetivamente pagos, com prioridade para tipos escassos e empresas com pouco caixa. Bancos não recebem esses incentivos.

O orçamento diário aplica a parcela aprovada à receita operacional média mais 1% da folga fiscal. Os pagamentos preservam 125% da reserva fiscal e usam transferências do Tesouro. Não contam como venda, lucro comercial nem emissão de moeda. O relatório fiscal identifica a categoria `development` e informa valores pagos, setores e beneficiários.

## Planos urbanos

Cada partido mantém uma doutrina derivada de sua orientação. Ao governar, adapta a execução à área disponível e à ocupação recebida:

| Plano | Espaçamento entre terrenos | Novas construções | Agricultura |
| --- | --- | --- | --- |
| Compacto | 3 células | Lotes menores; referência de 4 andares | Prioriza andares agrícolas compatíveis |
| Equilibrado | 3 células | Preserva a variação de altura de cada atividade | Prioriza aproveitamento de torres |
| Disperso | 6 células | Lotes amplos; altura ordinária limitada a 2 andares | Prioriza cultivo ao ar livre |

O mínimo de três células preserva duas sacadas residenciais de até 0,85 célula e passagem entre elas. A escassez de terreno aumenta a preferência por verticalização e reaproveitamento, inclusive em um partido de doutrina dispersa.

O remapeamento subdivide somente terrenos municipais vagos. Cada novo lote precisa passar novamente pela validação de relevo e acesso. Falha desfaz a operação integralmente. Imóveis existentes, títulos privados, obras contratadas e áreas reservadas para desembarque são preservados.

Após existir cultivo vertical ativo, reservas agrícolas municipais vagas excedentes podem ser subdivididas para uso urbano. Uma reserva rural é mantida. A conversão de uma fazenda ativa em torre continua usando o contrato de obra existente; não reduz automaticamente sua área física e não remove cultivos arbóreos incompatíveis.

Planos e gastos aparecem no governo, no dossiê do partido, no gabinete do prefeito e no relatório fiscal. Estados antigos recebem os campos por inicialização gradual; títulos e leis existentes são preservados.

A leitura desses planos pela interface não altera o estado recebido do worker. A estimativa de área disponível inclui areia e colinas edificáveis; vias continuam excluídas da área de construção.

## Verificação

Comando do conjunto focado:

```sh
node --test --test-isolation=none tests/construction_expansion_access.test.mjs tests/interior_layout.test.mjs tests/immutable_interior_trails.test.mjs tests/construction_access.test.mjs tests/urban_plans.test.mjs tests/development_incentives.test.mjs tests/advanced_industry_rollout.test.mjs tests/mayor_play_ui.test.mjs tests/business_heights.test.mjs tests/compact_plot_spacing.test.mjs tests/building_planning_pace.test.mjs tests/economic_diversification_a.test.mjs tests/economic_diversification_b.test.mjs tests/economic_diversification_c.test.mjs tests/government_response.test.mjs
```

A auditoria corrigida chegou ao dia 24 com 30 empresas, contra 33 na referência. Portanto, esse ensaio não comprovou aumento na quantidade total de empresas. Comprovou diversificação: produziu 68 fibras e 17 tecidos; registrou tecelagem de cânhamo, tecelagem comum, serraria e fábrica de cordas instaladas. Foram pagos R$ 2.800,61 em incentivos a 15 empresas; duas fazendas operavam em andares alugados. O atacado movimentou R$ 376.207,12, contra R$ 194.354,80 na referência. Consumo e salários ficaram menores, conforme os valores registrados no JSON. A oferta monetária foi conservada; a diferença preexistente de ferry continuou presente.

Esse resultado corresponde à etapa anterior às escolas e aos edifícios industriais compartilhados. Não demonstra equilíbrio geral da economia nem de todas as cadeias.

Resultados quantitativos da simulação ficam em `development-and-urban-plans-results.json`. O comando de auditoria continua verificando contas, emprego, mercadorias e oferta monetária, agora também relatando incentivos, plano vigente, remapeamentos e tipos industriais com produção.

Falhas de testes preexistentes foram reproduzidas no commit de referência `e9e2970`: duas expectativas de quantidade de bancos em `economic_reform`, três casos de `fiscal_sustainability`, um veto em `executive_powers`, uma reação em `ideological_votes` e o mock incompleto de interface em `political_production_reform`. A auditoria de referência também apresenta a diferença de ferry: estoque esperado 2, observado 3. Esses problemas não são corrigidos por esta mudança.
