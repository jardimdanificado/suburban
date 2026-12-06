# Circulação econômica observável

A auditoria acompanha a cidade autônoma com deslocamentos, necessidades e fretes reais. O observador não injeta dinheiro, estoques ou trabalhadores.

As lojas registram o custo médio das mercadorias recebidas, incluindo frete, tarifas e intermediação. Importações preservam o custo pago no depósito durante a entrega local. Refeições e mercadorias revendidas consideram esse custo e o imposto da venda ao formar o preço; alimentos acessíveis e assistência pública continuam sujeitos às regras de renda. O custo dos insumos ainda não é incorporado automaticamente aos novos produtos de todas as receitas industriais.

A reposição automática protege a reserva operacional e pode contratar um lote menor quando o pedido completo não cabe no caixa. Mercados e quitandas revisam diariamente seu sortimento conforme a produção local. Bancas sem produto vendável deixam os trabalhadores disponíveis para a produção; bancas esgotadas encerram sua atividade.

Funcionários presentes na banca recebem salário e recolhem imposto pelo mesmo fluxo do trabalho no estabelecimento. Deslocamento não conta como atendimento remunerado; donos continuam trabalhando sem salário próprio. A falta de caixa interrompe a atividade da banca. Compras de refeições para levar entram no faturamento e na tributação alimentar.

```sh
node scripts/audit.mjs --population=64 --days=8 --seed=1337 > /tmp/suburban-circulation.jsonl
```

Cada registro `checkpoint` inclui `economicFlow.period`, desde o relatório anterior, e `economicFlow.cumulative`, desde o início da auditoria. Em uma retomada com `--resume`, os totais começam na retomada. Os relatórios saem a cada 360 minutos de simulação e no encerramento.

- `consumer`: pagamentos de moradores a empresas locais por varejo, refeições, comida para levar e refeições na feira, incluindo refeições públicas pagas ao tesouro. Participações empresariais, imóveis, reservas, estornos e compras externas não entram. `buyers` conta contas pagadoras distintas; filhos podem compartilhar a conta de um responsável.
- `wholesale`: pagamentos de atacado a empresas locais por compradores locais que não são moradores, incluindo compras públicas. O comprador é o contratante identificado pelo frete ou pela obra, não a conta de caução.
- `wages`: quantidade e valor dos pagamentos líquidos de salário, com destinatários distintos. Impostos e subsídios ficam fora dessa soma.
- `produced` e `consumed`: variação dos contadores físicos de cada mercadoria. Produção inclui as origens já contabilizadas pela simulação, como coleta natural; esse total sozinho não comprova uma colheita agrícola.
- `deliveries`: quantidade de fretes concluídos no intervalo.

`amount` usa centavos; `units` informa quantidades por produto quando o pagamento fornece esse dado. Refeições podem usar o identificador da receita, como `single_alface`; seus insumos físicos aparecem em `consumed`. Os contadores observam cada transferência concluída e não dependem da retenção limitada do diário comercial.

Há circulação sustentada quando períodos sucessivos mostram produção, entregas, pagamentos locais e consumo. Para avaliar uma cadeia específica, compare suas mercadorias em `produced`, `consumed` e `units`; vendas de pedra ou comida importada não comprovam uma cadeia agrícola local. A conservação de mercadorias inclui importações registradas por produto.

Uma execução descreve sua semente, população e horizonte. Não garante equilíbrio em todas as cidades. Compare os intervalos e a composição das cadeias, além dos totais acumulados.

Os [resultados registrados](economic-circulation-results.json) usam população inicial de 128 moradores, semente 1337 e doze dias. Houve 4.295 compras ou refeições pagas, 1.213 entregas, produção de 509 girassóis e 239 óleos, com conservação de dinheiro em todas as inspeções. Mercado e quitanda apresentaram receitas superiores às despesas registradas. A cadeia de trigo produziu 140 unidades, mas a padaria ainda não havia produzido pão nessa rodada; a presença de vendas de pão não deve ser confundida com produção local.

A auditoria não está inteiramente aprovada: aponta `ferry expected:2 actual:3`, também reproduzido no commit de referência `c3cc5ac`. Os testes existentes de patrimônio e reforma econômica mantêm as mesmas sete falhas desse commit, ligadas às instalações e aos bancos esperados pelas fixtures.
