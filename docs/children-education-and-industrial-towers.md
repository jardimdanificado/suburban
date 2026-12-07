# Infância, educação e edifícios industriais

## Crescimento e compatibilidade

Crianças ganham um ano de idade a cada 1.440 minutos simulados, até os 18 anos. Adultos continuam envelhecendo um ano a cada 12 dias. A maioridade encerra a dependência financeira e permite contratação pelas regras existentes.

Cada morador conserva um relógio biológico próprio. Estados anteriores preservam a idade e a fração do ano já vivida; somente o tempo restante da infância passa a usar o ritmo acelerado. Transferências entre cidades ajustam a origem do relógio à data local, preservando a idade, os estudos e as habilidades.

## Ensino público presencial

A escola atende dos 6 aos 17 anos, das 08h às 14h, com limite de 240 minutos de aprendizado por dia. Um professor atende até 12 alunos; uma sala comporta até quatro. Matrícula usa vagas físicas e acesso real. A aula exige aluno sentado na sala e professor trabalhando, presente no mesmo andar e remunerado. Necessidades urgentes continuam interrompendo os estudos.

Alunos mais novos desenvolvem comunicação e gestão. A partir dos 12 anos, também praticam uma habilidade profissional, escolhida de forma estável entre agricultura, construção, manutenção, panificação, comércio, logística, medicina e artes. O ensino escolar limita cada habilidade a 60 pontos e preserva valores superiores já adquiridos. Habilidades e registro de frequência permanecem na vida adulta.

A escola pública contrata inicialmente adultos desempregados elegíveis, sem retirar trabalhadores de outras empresas. Cargo público, controle pelo jogador, custódia e tarefas incompatíveis impedem essa contratação. Salários usam caixa real do serviço e o financiamento público existente.

O planejamento considera também crianças menores de seis anos, pois a construção demora mais que um ano infantil. Primeiro tenta o orçamento executivo. Quando a contratação não pode começar, encaminha proposta à Câmara, preferindo autor da base governista. Propostas pendentes são deduplicadas; rejeições permitem nova tentativa após um dia. Votação, veto, reserva fiscal, terreno, capacidade de obras, materiais e trabalho continuam obrigatórios. No modo de prefeito controlado pelo jogador, esse planejamento automático fica suspenso.

Uma escola aprovada pode ocupar uma quarta vaga de obra pública quando as três vagas ordinárias estão ocupadas e há mais crianças que vagas escolares físicas. A exceção admite somente uma escola, exige todos os recursos e mantém a proteção contra crise de alimentação e moradia. Escolas legislativas recebem prioridade 90, igual à contratação executiva.

A interface apresenta escolas, matrículas, vagas com professor, frequência e habilidades na aba de educação e nas fichas de alunos e prédios.

## Indústrias por andar

Edifícios industriais oferecem andares para 55 atividades de transformação. Cada empresa locatária conserva conta, estoque, equipe, máquinas, compras, entregas e produção próprios. Capacidade de estoque e postos de trabalho correspondem ao andar ocupado. Extração, cultivo, carvoaria, estaleiro e atividades que precisam de terreno próprio continuam usando instalações específicas.

O planejador aproveita andares disponíveis antes de contratar fábricas independentes. Demanda por vários processadores viáveis pode financiar um edifício compartilhado. A exceção para uma fila de construção cheia exige pelo menos duas atividades viáveis, dois adultos disponíveis, espera mínima de 12 horas, financiamento completo e nenhuma outra torre pendente. Uma estrutura sem financiamento não bloqueia a instalação de fábricas independentes.

O capital operacional depende da atividade. O aporte integral do fundador precede o cálculo do incentivo de abertura, que continua limitado pelo investimento efetivo, necessidade operacional e orçamento público. O aluguel usa as regras existentes de pagamento, desconto municipal e encerramento por insolvência.

## Verificação

Os testes cobrem calendários infantil e adulto, migração de estados e entre cidades, maioridade, salários docentes, chegada às carteiras, capacidade por andar, frequência, graduação, orçamento escolar, votação, locação industrial, transporte de insumos, produção encadeada e conservação monetária.

```sh
node --test --test-isolation=none tests/child_aging.test.mjs tests/child_migration.test.mjs tests/education.test.mjs tests/industrial_towers.test.mjs tests/advanced_industry_rollout.test.mjs tests/offices.test.mjs tests/farm_towers.test.mjs tests/development_incentives.test.mjs tests/business_heights.test.mjs
node scripts/audit.mjs --population=64 --days=23 --seed=1337
```

A auditoria autônoma avança deslocamento, necessidades, política, construção e produção conjuntamente, sem transportar alunos ou professores artificialmente. Resultados medidos ficam em `children-education-and-industrial-towers-results.json`.

Um cenário controlado começou com escola operacional de dois andares, caixa real e um aluno de 13 anos com responsável. Após seis dias usando somente `city.update(.25)`, o aluno estava vivo e adulto, com 418 minutos de aula. O registro escolar atribuiu ganhos de 2,95 pontos em comunicação, 4,73 em gestão e 10,70 em manutenção; os ganhos permaneceram após a maioridade. Necessidades, rotas, tarefas e pagamentos evoluíram normalmente. A oferta monetária permaneceu igual à emissão líquida registrada. Esse cenário prova o funcionamento das aulas com escola disponível; não prova que uma cidade recém-fundada sempre construirá uma escola a tempo da primeira turma.

O conjunto final passou em 73 testes focados. A leitura das telas de educação também foi verificada sem alteração do estado da simulação.

A cidade recém-fundada, com 64 moradores iniciais, seed 1337 e 23 dias simulados, chegou ao dia 24 com 36 empresas, 3 edifícios industriais e 8 locatárias industriais. Os tipos industriais com produção registrados foram charcoal, flour_mill, composting, foundry. A escola ficou pronta no dia 13, após o envelhecimento da primeira turma; a frequência acumulada nesse ensaio foi 0 minutos. Portanto, o ensaio comprova construção escolar e instalação industrial autônomas, mas ainda não garante atendimento da primeira geração de crianças. A oferta monetária foi conservada. As violações da auditoria estão preservadas no JSON; a diferença de ferry já existia na referência.

Falhas preexistentes de filas de serviço, limite do histórico geral, catálogo de outras tarefas e distância presumida na fixture da Câmara não são corrigidas por esta mudança. A diferença de estoque de ferry também já existia na auditoria de referência.
