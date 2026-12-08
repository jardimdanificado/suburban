# Classificação de campos: candidato não promovido

Baseline `ae39510`, Node v24.21.0, cidade desenvolvida real com 512 moradores no minuto 5520. A cada encode o visitante genérico consulta conjuntos para excluir campos locais e reconhecer os seis nomes que podem ter getters. Um candidato temporário em `/tmp` combinou essas decisões numa tabela de classificação por nome, mantendo a consulta de descritores para os accessors e a ordem de leitura.

O [controle ABBA ABBA](compare-field-classification.mjs) mediu 48 encodes por versão depois de seis aquecimentos; a revisão avança em todos eles, forçando a descoberta. Simulação, transporte, profiler e hashes ficam fora da região medida. Os dois encoders visitaram 148.281 objetos, produziram zero nós alterados e zero remoções. Checkpoints completos coincidiram por SHA-256.

[Resultado](field-classification-results.json): CPU média 203,89 → 197,63 ms/encode (3,1%). A dispersão entre blocos foi maior que a diferença: baseline 195,41–214,10 ms; candidato 194,76–203,94 ms. Não houve ganho grande consistente; a alteração permanece somente no checkout experimental. O custo dominante continua sendo o percurso do grafo mutável, cujo contrato exige observar escritas por aliases. Nenhuma mudança de produção foi promovida nesta frente.
