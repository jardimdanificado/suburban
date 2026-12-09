# Novos gargalos corrigidos — 9 de dezembro de 2026

Esta rodada parte de `a697324`, que já contém as sete correções anteriores. Foram aplicadas três correções novas em quatro módulos, com reprodução antes/depois e verificação de comportamento.

| Causa raiz | Mudança aplicada | Resultado medido |
|---|---|---|
| Porto lotado recriava e descartava modelos de embarcações sem vaga em cada quadro | Criar modelo somente após posição válida e reutilizar buscas exaustivas sem vaga enquanto seus inputs permanecem iguais | 27,716→0,374 ms de CPU/quadro no cenário real de 32 cidades; 28→0 extrusões e 91.915→61 consultas de terreno |
| Rotas internas recriavam coordenadas imutáveis já existentes, gerando novos registros nos pacotes | Reutilizar pontos de caminhada e escada dentro do layout, mantendo filas individuais | 78,1% menos registros novos de coordenadas; 7,4% menos bytes JSON; cerca de 12,6% menos CPU para codificar/copiar/aplicar os 15 deltas medidos |
| Finanças domésticas percorriam todos os depósitos para cada adulto | Agrupar os registros por cliente durante cada chamada, mantendo referências e ordem | Varredura global de 219.008→472 registros; cerca de 3,47 ms economizados por hora simulada na cidade desenvolvida de 512 moradores |

O maior ganho desta rodada é o porto lotado. O caso de 32 cidades deixa 14 embarcações municipais sem vaga de fundeio; cada uma reconstruía seu modelo, era descartada e repetia o processo no quadro seguinte. O patch preserva as embarcações e suas posições e tenta novamente quando a ocupação, o terreno ou o porto mudam. Em cenários com vagas disponíveis, esse custo repetido não existia. [Medição e prova do porto](investigations/performance-more-2026-12-09/frontend/findings.md).

A reutilização de coordenadas reduz alocação e tráfego do grafo sem ampliar o cache de 512 rotas. Todos os campos do estado final completo coincidiram nas quatro execuções de 720 updates. A variação do tempo total foi maior que a economia total média; a evidência mais estável está no volume transmitido e nas etapas do transporte. [Medição e prova dos trajetos](investigations/performance-more-2026-12-09/transport/findings.md).

O ganho bancário é secundário. Saldos, crédito, ordem de saques e criação de contas foram preservados, com hashes integrais iguais tanto nas chamadas isoladas quanto em updates reais. O agrupamento dura uma única chamada e métodos customizados mantêm a varredura original. [Medição e prova bancária](investigations/performance-more-2026-12-09/simulation/findings.md).

Uma tentativa de acelerar a validação de ninhos foi rejeitada: a economia local era pequena e o custo total não melhorou. O código de fauna permanece igual à referência. [Experimentos rejeitados](investigations/performance-more-2026-12-09/fauna/findings.md).

## Validação

O gate integrado dos módulos afetados passou com **97 testes, zero falhas**. Ele inclui os três novos arquivos de regressão e os vizinhos de interiores, movimento, sincronização, barcos, porto, rede mundial e bancos. O log está em `investigations/performance-more-2026-12-09/focused-gate.log`. Sintaxe dos quatro módulos alterados e `git diff --check` também passaram. As correções receberam revisão independente.

Os gates ampliados encontraram três falhas de travessia/reboque, seis de moeda e duas de economia. Todas foram reproduzidas na referência com os mesmos erros e estão documentadas nos relatórios respectivos. A suíte completa não foi repetida nesta rodada; o gate integrado cobre os módulos alterados.

As medições são de CPU e trabalho efetivo, em Node v24.21.0, usando Three real no porto. Elas não medem GPU ou FPS do navegador. Os JSONs completos, hashes e harnesses de reprodução estão no diretório de investigação. Nenhum commit foi criado nesta rodada.
