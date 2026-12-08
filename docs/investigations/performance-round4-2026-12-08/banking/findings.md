# Poupança: teto medido pequeno nesta cidade

O [perfil](savings-profile.json) acompanhou 180 updates reais de `.25s` em 1× na cidade desenvolvida de 512 moradores, com 472 depósitos e 740 empréstimos. Simulação sem renderização, transporte ou profiler; wrappers medem apenas as duas rotinas bancárias.

Em 7.885,8 ms de CPU total, 3.915 chamadas de `savings` somaram 65,3 ms de parede (~0,83% da CPU total como referência de escala), e três chamadas de `householdFinance` somaram 69,6 ms. São medidas diagnósticas aninhadas, não estimativas somáveis de economia. Não foi promovido índice persistente: nesta carga, o teto é pequeno e sua invalidação teria de preservar transferências, substituições do Map e aliases de contas.
