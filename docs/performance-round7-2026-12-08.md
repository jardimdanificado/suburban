# Continuação: geração de gramado e avaliação de novos custos

Baseline desta continuação: `8d18e67`. A alteração de produção está em `js/volumetric_grass.js`.

## Correção promovida: círculos de pastagem por triângulo

Cada raiz de gramado verificava todos os círculos de pastagem do mapa. Agora o gerador seleciona os círculos que podem atingir o retângulo da lattice do triângulo antes de testar suas raízes. O filtro é conservador, recalculado a cada triângulo, e mantém o caminho original quando há callback capaz de alterar a máscara durante a geração.

Na captura real de 512 moradores, 66 círculos e 105 superfícies, reconstruir 2.209.120 raízes passou de **590,116 para 413,759 ms de CPU**, redução de **29,89%**. ABBA ABBA, dois aquecimentos por versão, custo do filtro incluído. Raízes, formas e tons têm o mesmo hash binário. O ganho ocorre na construção/reconstrução do gramado; os caches já evitam esse trabalho em terreno aquecido. Não é uma medição de FPS.

Os **34 testes focados passaram**, incluindo geração incremental e worker. As três falhas no gate ampliado de fauna foram reproduzidas com o gerador original. Sintaxe e `git diff --check` passaram; a suíte integral não foi executada. [Medição, reprodução e limites](investigations/performance-round6-2026-12-08/graphics/findings.md).

## Transporte: protótipo rejeitado após revisão do contrato

Enviar somente o sufixo dos Maps crescentes conservava alterações locais do espelho que a aplicação completa anterior restaurava. Um encode intermediário também pode substituir o baseline local usado na validação. A alternativa que verifica o Map real contra o pacote completo não mostrou ganho consistente: **678,896 → 683,476 ms de CPU por lote**. Nenhuma mudança de protocolo ou aplicação do grafo foi promovida. [Prova e comparação](investigations/performance-round7-2026-12-08/transport/findings.md).

## Rotas internas: aumentar o cache não compensa nesta carga

O replay de 213.998 consultas reais passou de **1.928,779 para 1.291,166 ms de CPU** ao elevar o limite de 512 para 4.096 entradas. O heap retido, porém, passou de **7,25 para 23,55 MB**. A economia de 638 ms nas 1.440 atualizações representa cerca de 1,2% do perfil completo anterior apenas como projeção; não houve medição de ganho global. Os quatro blocos ABBA preservaram todos os valores dos trajetos. O aumento de memória e o teto pequeno de ganho não justificaram alterar a produção. [Método, dados e limites](investigations/performance-round7-2026-12-08/simulation/findings.md).

## Servidor: fechamento da validação anterior

A correção das rotas por origem já está em `8d18e67`. A revisão final confirmou **21 testes aprovados** e o benchmark da implementação final: em 128 cidades, **580,235 → 6,354 ms por rodada**, com consultas e hashes idênticos. RPC imediato, sem rede real. A contribuição desta continuação é documentar e conferir o resultado já incorporado. [Evidências](investigations/performance-round6-2026-12-08/server/findings.md).
