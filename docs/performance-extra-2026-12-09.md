# Gargalo adicional corrigido — 9 de dezembro de 2026

Referência: `4d4c2fe` (`otimização 8`), que já contém as correções da rodada anterior. Esta rodada corrigiu dois custos crescentes: a busca de barcos locais na frota online e a classificação de campos durante a serialização de estado.

## Cópia da frota mundial para cada barco local

`syncCityWatercraft` copiava todas as embarcações do coordenador para um array e procurava a representação mundial de cada barco local. O coordenador gera uma embarcação municipal por rota dirigida: N cidades produzem N × (N − 1) embarcações. Com 256 cidades e 14 barcos locais, o renderer percorria 1.044.480 referências por quadro e expandia 15 arrays globais, além da passagem dos retornos.

A correção monta um índice das representações locais junto da seleção das embarcações atracadas, em uma única passagem. O índice dura uma chamada e conserva a primeira correspondência da busca original, a igualdade estrita dos identificadores e a ordem dos atracados. Alterações de dono, status, identificador, inserções e remoções são observadas no quadro seguinte.

As versões foram medidas em quatro processos separados, na ordem antes/depois/depois/antes, com 80 chamadas de aquecimento por cenário e cinco amostras de 30 quadros. A contagem de operações ocorreu em outros dois processos, sem instrumentar o trecho cronometrado. A tabela apresenta a média das duas medianas por versão.

| Cidades online | Embarcações globais | CPU antes, ms/quadro | CPU depois, ms/quadro | Redução |
| --- | ---: | ---: | ---: | ---: |
| 32 | 992 | 0,400 | 0,217 | 45,8% |
| 64 | 4.032 | 0,715 | 0,317 | 55,7% |
| 128 | 16.256 | 2,699 | 1,131 | 58,1% |
| 256 | 65.280 | 30,059 | 5,316 | 82,3% |

As passagens globais caíram de 16 para duas por quadro. No cenário de 256 cidades, foram evitadas 979.200 referências copiadas por quadro. IDs, classes, posições, ângulos e vagas de fundeio coincidiram em todas as execuções; liberar uma vaga continuou exibindo imediatamente o barco que aguardava.

O ensaio usa cidade, coordenador e Three reais, com diretórios online sintéticos. Mede CPU de preparação em Node, sem desenho WebGL. O ganho grande se aplica a redes online grandes; estes números não são uma medição de GPU ou FPS no navegador. [Harness, resultados e limites](investigations/performance-extra-2026-12-09/frontend/findings.md).

## Classificação de campos na serialização de estado

O encoder testava cada chave contra dois `Set`s (`localFields` e `accessorFields`). Um `Map` imutável com máscara de bits combina essas consultas em uma classificação por chave, mantendo a precedência dos campos locais e as verificações de descritor apenas para os seis nomes de accessors. Os pacotes e os campos transmitidos permanecem iguais; caches locais e accessors calculados continuam omitidos, getters comuns e valores armazenados com nomes de accessor continuam no caminho original.

No ensaio BAAB com um estado desenvolvido de 512 moradores, 32 encodes por bloco e oito aquecimentos, os pacotes iniciais e os deltas de aquecimento coincidiram exatamente. Os blocos medidos enviaram zero nós alterados. A CPU média dos blocos caiu de 5.856,120 para 5.640,418 ms: **3,68% menos CPU**, equivalente a **6,74 ms por encode** neste fixture parado. A melhora é secundária e diz respeito ao custo de descoberta; não demonstra redução no tempo total da simulação, latência da interface ou FPS. [Método, resultados e limites](investigations/performance-extra-2026-12-09/transport/findings.md).

## Outros candidatos medidos

- Rotas internas: 47.126 chamadas fizeram 41.178 buscas e descobriram 17,25 milhões de nós em 360 updates. Um protótipo com campos de distância preservou os trajetos e o estado final, mas piorou CPU em 12,3% e aumentou a alocação de buffers. Foi descartado; o módulo de interiores permanece igual à referência.
- Crédito empresarial: 2.611 tentativas percorreram 3,61 milhões de registros. O histórico cresceu de 740 para 2.042 empréstimos porque 1.302 créditos aprovados foram cancelados após falhar a abertura do empreendimento. A filtragem respondeu por aproximadamente 0,7% das amostras de CPU nesta janela. O crescimento foi documentado; não foi acrescentado um índice complexo para um ganho global ainda pequeno.
- Opiniões políticas: dispensar a enumeração de 89.088 campos imutáveis mostrou diferença de apenas 1,68%, dentro da deriva observada. A tentativa foi descartada.
- Efeitos de sujeira: trocar a forma de percorrer as fontes ficou mais lento após aquecimento. A tentativa foi descartada.

[Evidências da simulação](investigations/performance-extra-2026-12-09/simulation/findings.md) e [do transporte](investigations/performance-extra-2026-12-09/transport/findings.md) incluem os cenários e os limites das conclusões.

## Validação

A correção do renderer passou em cinco testes novos e 44 testes vizinhos únicos de barcos, porto e rede mundial: **49 testes únicos, zero falhas**. O encoder passou em um teste novo e 32 testes vizinhos de protocolo, movimento, exportação e sincronização: **33 testes, zero falhas**. Nesta retomada, o gate combinado passou em **22 arquivos focados, sem falhas**. Duas verificações adicionais fora do escopo falharam em testes inalterados: `boat_towing.test.mjs` tem duas expectativas de ID (`undefined !== 2`), e `justice_funeral_transport.test.mjs` espera `/interior/` numa mensagem que retorna `Coleta aguarda acesso ao prédio onde o corpo está`. As alterações desta rodada não tocam nesses testes nem nos módulos citados por eles. Revisões independentes não encontraram regressões evidentes. A suíte completa não foi executada nesta rodada.

Código alterado: `js/city_watercraft_renderer.js` e `js/city_state.js`. Regressões: `tests/watercraft_vessel_index.test.mjs` e `tests/state_scalar_encoding.test.mjs`. Nenhum commit foi criado nesta rodada.
