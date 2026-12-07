# Checklist de testes desde os letreiros

Levantamento do commit `312f8d0` (**letreiros**, 06/12/2026) até `3282d12` (**bastante coisa 2**, 07/12/2026), incluindo os seis commits posteriores. Os letreiros entram como marco inicial. A lista descreve o comportamento atual: mudanças intermediárias que foram substituídas não são funcionalidades adicionais.

As caixas estão desmarcadas porque este levantamento veio da leitura do histórico, do código e dos testes existentes. Não representa uma execução dos testes abaixo.

## Preparação e acesso às prévias

Na raiz do projeto, execute:

```sh
python3 scripts/serve.py
```

Abra [o jogo](http://127.0.0.1:8000). Para testar efeitos e aparência, use a visualização 3D e velocidade normal. Use cidades novas para conferir nomes e materiais recém-gerados; use também uma cidade anterior para conferir compatibilidade e persistência.

As prévias permitem conferir o visual sem esperar o acontecimento na simulação:

| Prévia | O que conferir |
| --- | --- |
| [Letreiros](http://127.0.0.1:8000/tests/retail_signs_preview.html) | Placas comerciais pintadas |
| [Cartazes](http://127.0.0.1:8000/tests/wall_posters_preview.html) | Papel colado, inclinação e retratos |
| [Poses eleitorais](http://127.0.0.1:8000/tests/campaign_poses_preview.html) | Poses dos candidatos |
| [Cabelos](http://127.0.0.1:8000/tests/hair_preview.html) | Cortes, cores, boné e animações |
| [Chapéus](http://127.0.0.1:8000/tests/headwear_preview.html) | Catálogo, encaixe, cabelo e proporções |
| [Caimento das roupas](http://127.0.0.1:8000/tests/clothing_fit_preview.html) | Vestidos, saias e diferentes corpos/poses |
| [Bandeiras](http://127.0.0.1:8000/tests/party_flags_preview.html) | Fundos, composições, símbolos e tipografia |
| [Efeitos de acontecimentos](http://127.0.0.1:8000/tests/city_event_effects_preview.html) | Todos os efeitos, inclusive os seis ainda sem acontecimento no jogo |

Uma prévia valida aparência. Os itens que dependem de trabalho, dinheiro, rotas, produção ou presença também precisam ser observados no jogo.

## 1. Letreiros, cartazes e propaganda eleitoral

- [ ] **L01 — Letreiros comerciais:** visitar lojas, instalações ao ar livre e barracas de feira. Conferir placas com nome e slogan próprios. O visual atual é pintado, sem as lâmpadas piscantes e bandeirolas da primeira versão.
- [ ] **L02 — Iluminação das placas:** comparar dia, noite e sombra. O letreiro deve responder à iluminação do cenário.
- [ ] **P01 — Cartaz comercial colado:** em **Arte urbana → Anúncios comerciais**, contratar cartaz numa parede, fachada ou arrimo. A instalação deve terminar como papel apoiado na superfície.
- [ ] **P02 — Inclinações:** testar **Variada**, **−12°**, **−6°**, **Alinhado**, **+6°** e **+12°**. Conferir rotação, recorte e encaixe nos limites da parede.
- [ ] **P03 — Cartaz sobre pintura ou pichação:** instalar papel sobre uma superfície pintada. A obra inferior deve continuar registrada; outro cartaz ou instalação reservada não deve ser sobreposto.
- [ ] **P04 — Execução do cartaz:** acompanhar trabalhador, material, autorização e pagamentos. A nova modalidade deve respeitar deslocamento e conclusão reais.
- [ ] **P05 — Estado do formulário:** selecionar inclinação e abrir novamente a janela de anúncio. Conferir que a opção acompanha o formulário, sem trocar silenciosamente.
- [ ] **P06 — Cartaz eleitoral:** durante campanha, contratar **Cartaz colado com retrato**. Conferir papel instalado, consumo de panfletos e autorização. A contratação respeita o limite por tipo/candidato/dia e o horário de 07h a 22h.
- [ ] **P07 — Retratos reais:** aproximar câmera de cartazes, faixas e bandeiras eleitorais. Conferir corpo e pele do candidato, com camisa e boné partidários.
- [ ] **P08 — Poses eleitorais:** comparar materiais diferentes do mesmo candidato. Conferir aceno, aplauso, comemoração, conversa e danças; a pose de cada material deve permanecer estável ao recarregar.
- [ ] **P09 — Aparência registrada:** instalar material, salvar/carregar e comparar corpo, pele e pose com o registro inicial. O retrato deve conservar as características físicas registradas na instalação.

Referências: `js/city_retail_signs.js`, `js/city_wall_posters.js`, `js/city_advertising_ui.js`, `js/city_campaign_materials.js`, `js/city_campaign_portraits.js`, `js/city_campaign_pose.js`.

## 2. Cabelos e barbearia

- [ ] **C01 — Catálogo de cortes:** conferir os 12 na galeria: raspado/militar, social com risca, penteado para trás, cacheado curto, afro curto, black power, flat-top, jheri curl, mullet, surfista, chanel/pajem e coque.
- [ ] **C02 — Cores:** conferir preto, castanho escuro, castanho, loiro, ruivo, grisalho, branco, descolorido, vermelho, azul e roxo. Comparar também cor personalizada na prévia.
- [ ] **C03 — Movimento e encaixe:** alternar poses, ângulos e boné na galeria. O cabelo deve acompanhar a cabeça durante caminhada, dança, sono e gestos.
- [ ] **C04 — Persistência:** concluir uma mudança de cabelo, salvar e carregar. Corte e cor devem permanecer.
- [ ] **C05 — Cidade anterior:** carregar uma cidade sem os campos novos. Moradores devem receber aparência estável, e o catálogo deve reconhecer barbearias.
- [ ] **B01 — Novo negócio:** conferir **Barbearia e salão** no catálogo. Na automação, observar demanda a partir de 12 adultos, com referência de uma unidade por 180 habitantes.
- [ ] **B02 — Painel do personagem:** no modo personagem, abrir **G · Vida e gestão → Cabelos**. Conferir prévia, corte, tintura, orçamento, duração e opção de ir à barbearia.
- [ ] **B03 — Interação local:** aproximar-se da barbearia e usar a interação. As opções de corte e cor também devem aparecer por esse caminho.
- [ ] **B04 — Corte:** solicitar somente corte. Deve exigir 12 minutos de atendimento; cobrar e alterar o cabelo somente ao concluir.
- [ ] **B05 — Tintura:** solicitar somente cor. Deve exigir 18 minutos de atendimento e preservar o corte escolhido anteriormente.
- [ ] **B06 — Corte e tintura:** solicitar ambos. Deve exigir 25 minutos. Conferir o orçamento ajustado pela moeda; preços-base são 1.200/1.800/3.000 centavos para corte/tintura/ambos.
- [ ] **B07 — Presença e cadeira:** acompanhar chegada e acomodação do cliente. O atendimento exige cadeira e profissional fisicamente presente, trabalhando.
- [ ] **B08 — Fila:** levar dois clientes para um profissional. Apenas um atendimento deve avançar por vez; o outro aguarda.
- [ ] **B09 — Recusas:** tentar antes das 08h, a partir das 17h, sem dinheiro, sem profissional e sem rota. Conferir motivo exibido e ausência de cobrança ou mudança visual.
- [ ] **B10 — Interrupção:** sair, cancelar, trocar de atividade ou alcançar o fechamento durante o atendimento. Não deve cobrar nem aplicar mudança incompleta; reservas precisam ser liberadas.
- [ ] **B11 — Visitas autônomas:** observar adultos frequentando o salão com intervalo semanal e reserva financeira. O serviço deve seguir os mesmos requisitos físicos do personagem.

Referências: `js/city_hair.js`, `js/city_barber.js`, `js/character_player_ui.js`, `js/character_interactions.js` e [README](../README.md).

## 3. Chapéus, acessórios, vestidos e saias

Para os acessórios novos, conferir modelo na galeria e depois fabricação, compra e uso no jogo:

- [ ] **H01 — Chapéu de pescador.**
- [ ] **H02 — Boina.**
- [ ] **H03 — Gorro.**
- [ ] **H04 — Viseira.**
- [ ] **H05 — Turbante.**
- [ ] **H06 — Capacete de obra.**
- [ ] **H07 — Quepe.**
- [ ] **H08 — Chapéu de festa.**
- [ ] **H09 — Chapéu de cozinheiro.**
- [ ] **H10 — Boné para trás.**
- [ ] **H11 — Catálogo completo:** comparar os 20 modelos de cabeça, incluindo os anteriores redesenhados. Variar peso de 42 a 160 kg e altura de 148 a 196 cm na galeria.
- [ ] **H12 — Fixação à cabeça:** testar cabeça virada, dança, braços levantados, posição sentada e deitada. O acessório não deve seguir o braço nem se desprender.
- [ ] **H13 — Cabelo sob acessórios:** a viseira deve conservar o cabelo integral; os demais usam ajuste compacto. Conferir aba frontal do boné e aba traseira da nova versão.
- [ ] **H14 — Produção e estamparia:** acompanhar linhas automáticas de roupas. Acessórios entram a cada quarta linha; estampar o estoque deve preservar o tipo de acessório.
- [ ] **H15 — Vestir e combinar:** equipar acessório com roupas do corpo e das pernas. O item deve usar o espaço próprio da cabeça.
- [ ] **R01 — Vestido solto:** fabricar/comprar/vestir e comparar com vestido comum na galeria.
- [ ] **R02 — Saia solta:** fabricar/comprar/vestir e conferir abertura abaixo da cintura.
- [ ] **R03 — Saia longa solta:** fabricar/comprar/vestir e conferir barra e movimento.
- [ ] **R04 — Continuidade dos vestidos:** testar sentado, deitado e com pernas elevadas. O tecido deve ligar torso e barra, sem buraco na cintura.
- [ ] **R05 — Caimento:** variar peso, altura, pose e ângulo. Cortes soltos devem acompanhar o corpo sem perder sua forma.
- [ ] **R06 — Estampas:** aplicar padrão ao vestido solto. O corte deve continuar solto, sem virar outro tipo de roupa.

Referências: `js/city_clothing.js`, `js/city_citizen_models.js`, `js/city_citizen_skirts.js`, `tests/headwear_catalog.test.mjs`, `tests/citizen_dresses.test.mjs`.

## 4. Infância e educação pública

- [ ] **E01 — Crescimento infantil:** acompanhar uma criança por um dia simulado. Deve ganhar um ano até os 18.
- [ ] **E02 — Ritmo adulto:** após a maioridade, conferir que um ano passa a exigir 12 dias simulados.
- [ ] **E03 — Maioridade:** acompanhar adolescente completar 18. Deve encerrar dependência financeira/tarefa de cuidado, liberar matrícula e poder procurar emprego.
- [ ] **E04 — Compatibilidade da idade:** carregar cidade anterior e transferir criança entre cidades com calendários diferentes. Idade e fração biológica do ano devem permanecer.
- [ ] **E05 — Tela de educação:** abrir **Cidade → Saúde e lazer → Educação**. Conferir idade escolar, matrículas, sem vaga, escolas e contratos pendentes.
- [ ] **E06 — Contratação escolar:** usar **CONTRATAR ESCOLA PÚBLICA**, quando disponível ao modo/permissão. A escola precisa passar por terreno, orçamento, materiais e trabalho antes de operar.
- [ ] **E07 — Planejamento antecipado:** na simulação autônoma, observar previsão de vagas incluindo menores de seis anos. No modo prefeito controlado pelo jogador, o planejamento automático fica suspenso.
- [ ] **E08 — Câmara:** quando a contratação executiva não puder começar, observar proposta escolar no Legislativo. Não deve duplicar proposta pendente; rejeição admite nova tentativa após um dia.
- [ ] **E09 — Prioridade de construção:** com três vagas ordinárias de obra pública ocupadas e déficit escolar, conferir a exceção para uma escola financiada ocupar a quarta vaga. Reserva, materiais e proteções sociais continuam necessários.
- [ ] **E10 — Professores:** escola pública com demanda e caixa deve contratar adultos desempregados elegíveis. Não deve retirar trabalhadores de outros negócios nem contratar pessoas impedidas.
- [ ] **E11 — Deslocamento dos alunos:** entre 08h e 14h, acompanhar crianças de 6 a 17 anos caminhando até a escola, entrando e sentando nas carteiras.
- [ ] **E12 — Aula real:** conferir frequência apenas com aluno sentado e professor presente, trabalhando, remunerado e no mesmo andar. Sem essas condições, o aprendizado deve parar.
- [ ] **E13 — Capacidade:** conferir quatro alunos por sala e até 12 por professor; distinguir vagas físicas de vagas com professor.
- [ ] **E14 — Horário e limite diário:** observar aulas das 08h às 14h e máximo de 240 minutos de aprendizado por dia.
- [ ] **E15 — Habilidades:** antes dos 12 anos, conferir ganhos de comunicação/gestão. A partir dos 12, conferir também uma habilidade profissional estável.
- [ ] **E16 — Teto de aprendizado:** escola não deve elevar habilidade acima de 60 pontos nem reduzir habilidade que já estava acima disso.
- [ ] **E17 — Necessidades e banheiro:** observar interrupção por necessidades urgentes. Aluno matriculado deve poder usar o banheiro da própria escola.
- [ ] **E18 — Fichas:** abrir aluno e escola. Conferir presença diária/total, habilidade prática, ganhos, matrículas e professores presentes/pagos.
- [ ] **E19 — Formação preservada:** completar 18, salvar/carregar e transferir entre cidades. Histórico e habilidades escolares devem continuar disponíveis.

Limite já documentado: uma auditoria autônoma construiu escola no dia 13, depois de a primeira turma envelhecer. Construção automática não garante atendimento da primeira geração. Para testar aulas, use uma cidade com escola operacional e crianças ainda em idade escolar.

Referência: [Infância, educação e edifícios industriais](children-education-and-industrial-towers.md).

## 5. Edifícios industriais, produção e ampliações

- [ ] **D01 — Edifício industrial:** construir ou localizar o novo prédio. Conferir arquitetura, interior e andares; referência inicial de três pavimentos, com tamanho automático limitado a 6 × 6.
- [ ] **D02 — Catálogo de locatárias:** abrir **ANDARES INDUSTRIAIS → Fundar empresa neste andar**. Conferir as 55 atividades de transformação compatíveis; extração, cultivo, carvoaria e estaleiro continuam exigindo instalações próprias.
- [ ] **D03 — Fundação manual:** selecionar atividade e fundador. Conferir capital operacional específico da atividade, primeiro aluguel e criação da locatária.
- [ ] **D04 — Contas e estoques:** alugar dois andares para fábricas diferentes. Caixa, equipe, estoque, máquinas e produção devem permanecer independentes.
- [ ] **D05 — Capacidade por andar:** comparar capacidade de trabalho e armazenamento da locatária com o espaço que ocupa.
- [ ] **D06 — Cadeia produtiva real:** acompanhar compra, transporte e processamento de insumos, por exemplo fibras/tecido e madeira/móveis. A instalação não deve criar insumos prontos.
- [ ] **D07 — Aporte e incentivo:** conferir que o capital integral do fundador entra antes do cálculo do incentivo inicial.
- [ ] **D08 — Aluguel:** conferir pagamento diário, desconto municipal e regra para fundador que também possui o edifício.
- [ ] **D09 — Insolvência:** acompanhar três dias sem pagar aluguel. Conferir encerramento/despejo e liberação do andar.
- [ ] **D10 — Aproveitamento automático:** em cidade com pelo menos 64 moradores e demanda industrial viável, observar uso de andares disponíveis antes de contratar fábricas independentes.
- [ ] **D11 — Torre com fila cheia:** a exceção exige duas atividades viáveis, dois adultos disponíveis, espera de 12 horas, financiamento completo e nenhuma outra torre pendente.
- [ ] **D12 — Torre sem financiamento:** conferir que uma torre inviável financeiramente não bloqueia a alternativa de fábrica independente.
- [ ] **D13 — Insumos já negociáveis:** com matéria-prima à venda, observar planejamento de uma etapa industrial mesmo sem outro fornecedor local instalado. Compra e entrega continuam obrigatórias.
- [ ] **D14 — Processador com fila cheia:** conferir exceção para fábrica processadora com demanda, três lotes de insumos, dois adultos disponíveis, espera de 12 horas e financiamento completo. Outro processador em construção impede a exceção.
- [ ] **D15 — Ampliação destravada:** contratar ampliação residencial e acompanhar operários trabalhando na célula do último andar existente. A obra deve receber trabalho e terminar, consumindo materiais.
- [ ] **D16 — Navegação e persistência:** localizar torre no filtro **Indústria**, abrir locatária e retornar à sede. Salvar/carregar e ampliar o edifício deve preservar contratos e interiores.

Referências: [Indústrias por andar](children-education-and-industrial-towers.md), [Cadeias produtivas e ampliações](development-and-urban-plans.md), `js/city_offices.js`.

## 6. Incentivos econômicos e promessas

- [ ] **I01 — Sete parâmetros novos:** conferir parcela diária para desenvolvimento, contrapartida ao capital próprio e apoios a agricultura, indústria, comércio, serviços e cultura/turismo.
- [ ] **I02 — Regras políticas:** alterar parâmetros pelas vias disponíveis de lei/decreto. Conferir tramitação e revisão pelas secretarias, conforme competência.
- [ ] **I03 — Capitalização inicial:** abrir empresa privada operacional, com investimento próprio e trabalhador. Conferir incentivo único, dentro das primeiras 24 horas, calculado sobre o investimento e limitado à necessidade operacional e ao orçamento.
- [ ] **I04 — Prioridade de diversificação:** comparar primeira empresa de um tipo com tipo já existente. A primeira recebe prioridade adicional, sem dispensar requisitos.
- [ ] **I05 — Apoio operacional:** deixar empresas elegíveis pagar custos e avançar o dia. Conferir reembolso parcial, com prioridade para tipos escassos e empresas com pouco caixa.
- [ ] **I06 — Exclusões:** conferir ausência desses incentivos para bancos e empresas municipais.
- [ ] **I07 — Dinheiro e proteção fiscal:** conferir saída do Tesouro e entrada na empresa, preservando 125% da reserva fiscal e o orçamento diário. Incentivo não deve aparecer como venda, lucro comercial ou emissão monetária.
- [ ] **I08 — Apoio zerado:** reduzir incentivo do setor a zero por via válida. Novos pagamentos daquele apoio devem parar.
- [ ] **I09 — Relatórios:** abrir relatório fiscal e seção de desenvolvimento. Conferir categoria própria, total pago, capitalizações, beneficiários, pagamentos do dia e totais por setor.
- [ ] **I10 — Promessas novas:** conferir polos dos cinco setores e contrapartida para novas empresas. O progresso deve depender de apoio efetivo e empresas com trabalhadores e receita.

Referências: [Incentivos e dinheiro público](development-and-urban-plans.md), `js/city_development_incentives.js`, `js/city_economic_policies.js`, `js/city_mandates.js`.

## 7. Planos urbanos dos partidos

- [ ] **U01 — Compacto:** conferir doutrina na ficha do partido e plano em exercício. Novos lotes usam espaçamento de três células e referência de quatro andares, sujeita ao lote e orçamento.
- [ ] **U02 — Equilibrado:** conferir espaçamento de três células e alturas variadas conforme atividade, lote e recursos.
- [ ] **U03 — Disperso:** conferir espaçamento de seis células, lotes amplos e altura ordinária limitada a dois andares.
- [ ] **U04 — Escassez de terreno:** em mapa pequeno/ocupado, observar adaptação para reaproveitamento e verticalização, inclusive sob doutrina dispersa.
- [ ] **U05 — Agricultura:** compacto/equilibrado priorizam andares agrícolas compatíveis; disperso favorece ar livre. Cultivos arbóreos incompatíveis devem continuar externos.
- [ ] **U06 — Remapeamento:** avançar simulação autônoma e conferir subdivisão somente de lotes municipais vagos elegíveis. Imóveis, títulos privados, obras e reservas de desembarque devem permanecer.
- [ ] **U07 — Reservas rurais excedentes:** sob plano que reaproveita lotes, depois de existir cultivo vertical ativo, conferir subdivisão de reservas agrícolas municipais vagas elegíveis, mantendo uma reserva rural. O lote original precisa ter pelo menos 10 × 8 e permitir subdivisão válida.
- [ ] **U08 — Mudança de gestão:** comparar doutrina partidária e execução após posse. O plano deve considerar área disponível e ocupação herdada.
- [ ] **U09 — Visibilidade e modo prefeito:** conferir plano no governo, partido e gabinete, além do histórico de remapeamentos. Remapeamento automático fica suspenso no modo prefeito controlado pelo jogador.

Referência: [Planos urbanos](development-and-urban-plans.md), `js/city_urbanism.js`, `js/city_development_ui.js`.

## 8. Textos, nomes, conversas e publicações

- [ ] **T01 — Vocabulário contextual:** ler textos de iluminação, oficinas, pesquisas e natação. Conferir referências compatíveis com lamparinas/óleo, mecânica, entrevistas/opiniões e rios.
- [ ] **T02 — Variedade e gramática:** gerar diferentes textos do mesmo contexto. Conferir concordância, contrações e variedade das novas cenas, sem frases deslocadas do assunto.
- [ ] **T03 — Slogans políticos:** gerar campanhas e pichações partidárias. Conferir objetivo, ação, meio e destinatário coerentes, preservando identificação política.
- [ ] **T04 — Insultos em muros:** conferir frases curtas e relacionadas à conduta, respeitando gênero do alvo e espaço disponível no suporte.
- [ ] **T05 — Acusação e boato político:** corrupção comprovada pode fundamentar acusação; boato deve ficar como dúvida/pergunta. Antipatia política não deve inventar roubo.
- [ ] **T06 — Títulos de arte:** gerar no editor e observar arte espontânea. Conferir imagens poéticas coerentes, concordância e ausência de repetição da mesma imagem no par.
- [ ] **T07 — Descrição visual de arte — integração:** validar geração quando o campo de descrição é omitido. Texto explícito, inclusive vazio, deve ser preservado. Não há botão específico no editor; conferir com `node --test tests/justice_art_narratives.test.mjs`.
- [ ] **T08 — Nomes de lugares e negócios:** criar cidades e estabelecimentos de ramos distintos; conferir também fornecedores externos. Nomes devem combinar com a atividade, variar e respeitar unicidade onde exigida.
- [ ] **T09 — Entrevistas e debates:** observar perguntas/respostas sobre prioridade, execução, avaliação e financiamento. Promessas devem aparecer completas, preservando números e unidades.
- [ ] **T10 — Resposta escolhida pelo jogador:** selecionar uma promessa numa resposta de campanha. A fala deve usar a promessa selecionada; conferir também prestação de contas e cobrança a adversários.
- [ ] **T11 — Anúncios institucionais:** gerar propaganda de ramos diferentes. Não deve inventar preço, estoque ou serviço; estabelecimento fechado deve indicar indisponibilidade.
- [ ] **T12 — Anúncios de produtos:** conferir novas chamadas e slogans comerciais. Produto, preço, anunciante e vendedor devem continuar corretos.
- [ ] **T13 — Manchetes de jornal:** publicar notícia baseada em evento. Conferir manchete separada e conservação do relato original.
- [ ] **T14 — Notas informativas:** quando não houver notícia compatível, conferir nota contextual. A nota não deve ser apresentada como prova de acontecimento simulado.
- [ ] **T15 — Fabricação de boatos:** observar histórias sobre ofensa ou infidelidade. Conferir descrição variada e linguagem condicional.
- [ ] **T16 — Circulação de boatos:** acompanhar a mesma história entre moradores. O relato original deve permanecer, com indicação de quem acreditou ou ficou em dúvida.
- [ ] **T17 — Assuntos sociais:** observar moradores com interesses diferentes, colegas de trabalho e familiares. O tema deve corresponder na ação, conversa e registro do evento.
- [ ] **T18 — Modelos de veículos/equipamentos:** fabricar novos modelos de bicicleta, bicicleta de carga, carrinho, patinete, patins, skate, canoa e embarcações dos tipos `launch`, `ferry` e `cargo`. Conferir nome contextual, tipo e código; modelos já salvos mantêm o nome anterior.
- [ ] **T19 — Nomes partidários:** criar partidos de orientações diferentes. Conferir gênero, qualificadores, causas, coerência ideológica e sigla única derivada do nome.
- [ ] **T20 — Nomes de fusão:** acompanhar fusão partidária. Conferir uso dos nomes completos de origem e contrações **do/da/de** adequadas.

Referência: [Gerador de textos](gerador-de-textos.md). Textos gerados não comprovam, por si, a existência de serviço, produto ou acontecimento na simulação.

## 9. Bandeiras partidárias

- [ ] **F01 — Fundos:** comparar os 24 fundos adicionados, dentro do catálogo atual de 209. Conferir formas, padrões, rios, vales e pontes.
- [ ] **F02 — Composições:** comparar as 16 composições adicionadas, dentro do total atual de 68. Conferir escudos, medalhões, cartelas, painéis e rosa dos ventos.
- [ ] **F03 — Símbolos e contraste:** alternar fundo e paleta. Emblemas devem manter contraste e não desaparecer nem invadir o texto. Quando houver base para o símbolo, conferir também o contraste dessa base.
- [ ] **F04 — Tipografia:** testar nomes e lemas longos nas resoluções 240 × 152, 120 × 76 e 60 × 38. Conferir alinhamento e quebras equilibradas, evitando palavra de ligação isolada ou linha final mínima quando houver espaço.
- [ ] **F05 — Fusão e persistência:** fundir partidos e conferir símbolos de ambas as origens. Salvar/carregar deve preservar composição e emblemas.

Referências: `js/city_flag_patterns.js`, `js/city_flag_compositions.js`, `js/city_flag_text.js`, `tests/party_flags_preview.html`.

## 10. Alívio sanitário emergencial

- [ ] **S01 — Duração real:** observar pessoa sem acesso a banheiro. Deve parar e ficar sentada por cinco minutos simulados; fezes e consequências entram ao concluir.
- [ ] **S02 — Controles:** durante esse intervalo no modo personagem, testar movimento manual. A pessoa deve permanecer parada até terminar.
- [ ] **S03 — Pose sincronizada:** conferir pessoa controlada e autônoma com a simulação normal em worker. A pose sentada deve chegar ao renderizador e desaparecer ao terminar.
- [ ] **S04 — Emergência interna:** observar emergência numa fila de banheiro interno. A pessoa deve permanecer no ponto de espera; as fezes devem ficar dentro do prédio.
- [ ] **S05 — Persistência e velocidade:** salvar durante o alívio e recarregar. Conferir tempo restante e pose, sem duplicar fezes ou penalidades. Repetir em velocidade acelerada.

Referências: `js/city_sanitation.js`, `js/character_game.js`, `js/citizen_motion.js`, `js/city_sim_bridge.js`.

## 11. Efeitos visuais ligados ao jogo

Observe o local durante o acontecimento, em 3D e velocidade normal. Nos itens raros, use a prévia para conferir o visual e mantenha a integração pendente até observar o gatilho real. Os efeitos são locais e não devem alterar decisões, necessidades ou estoques.

- [ ] **V01 — Venda:** concluir venda com valor positivo. Conferir moedas no estabelecimento ou na barraca que realizou a venda.
- [ ] **V02 — Obra concluída:** acompanhar conclusão. Conferir confete no local.
- [ ] **V03 — Empresa fundada:** acompanhar abertura de negócio. Conferir serpentinas.
- [ ] **V04 — Lazer:** observar atendimento em teatro/espaço de lazer. Conferir notas musicais.
- [ ] **V05 — Feira aberta:** acompanhar abertura de feira com vendedores. Conferir efeito de alimentos.
- [ ] **V06 — Eleição:** concluir disputa eleitoral. Conferir fogos na prefeitura, usando a cor do partido vencedor.
- [ ] **V07 — Colheita:** acompanhar colheita real. Conferir cesta/produtos e variação de cor/formato conforme cultivo.
- [ ] **V08 — Panificação:** observar produção positiva de pão. Conferir pão com vapor.
- [ ] **V09 — Entrega:** acompanhar carga ou importação chegar ao destino. Conferir caixas no destinatário, somente após conclusão.
- [ ] **V10 — Reparo:** concluir pequeno reparo ou reparo de equipamento. Conferir porca/fagulhas.
- [ ] **V11 — Jardinagem:** concluir serviço. Conferir folhas e terra.
- [ ] **V12 — Lavagem de roupa:** acompanhar lavagem concluída, inclusive roupa de brechó. Conferir espuma.
- [ ] **V13 — Faxina:** concluir limpeza ou remoção de fezes. Conferir efeito de sujeira/poeira.
- [ ] **V14 — Reciclagem:** observar produção de pedra consumindo resíduos. Conferir resíduos comprimidos e pedra.
- [ ] **V15 — Arte instalada:** concluir pintura e escultura. Conferir variantes de respingos e fragmentos, respeitando a localização da obra.
- [ ] **V16 — Pesquisa concluída:** acompanhar entrega de pesquisa. Conferir folhas de relatório.
- [ ] **V17 — Impacto em combate:** observar agressão que cause dano positivo. Conferir efeito de impacto no local e altura corretos.
- [ ] **V18 — Número de dano:** no mesmo combate, girar câmera. Valor negativo deve continuar legível e acompanhar a orientação de leitura.
- [ ] **V19 — Amizade:** observar aproximação de vínculo, reconciliação, elogio, presente, partilha de comida ou apoio. Efeito exige participantes próximos e no mesmo nível.
- [ ] **V20 — Romance:** observar flerte, união ou pedido aceito. Conferir corações entre os participantes.
- [ ] **V21 — Banheiro e fezes:** observar uso de banheiro ou incidente externo. Conferir efeito de mau cheiro; incidente interno não deve atravessar parede fechada.
- [ ] **V22 — Sono na rua:** observar morador sem casa dormindo do lado de fora. Conferir **Zz**, que deve desaparecer ao acordar.
- [ ] **V23 — Avaria:** acompanhar equipamento cruzar condição 15. Conferir porca solta e poeira; equipamentos humanos não devem produzir escapamento de motor.
- [ ] **V24 — Freada:** observar viagem interrompida por bloqueio real da rota. Conferir leque de poeira e pedrinhas; chegada normal não dispara esse efeito.
- [ ] **V25 — Piso irregular:** acompanhar equipamento entrar em outra célula de rua com condição até 20. Conferir duas ondas laterais de sujeira.
- [ ] **V26 — Poeira de construção:** concluir obra. Além do confete, conferir poeira no perímetro e fragmentos caindo do telhado.
- [ ] **V27 — Demolição:** concluir serviço de demolição. Conferir fragmentos convergindo para dentro da planta e poeira junto ao chão.
- [ ] **V28 — Panela de pressão:** observar cozinha produzir marmitas com fogão físico exposto. Conferir panela, válvula, tampa e vapor.
- [ ] **V29 — Susto:** observar pessoa fugir ou se render durante agressão. Conferir reação sobre a pessoa ameaçada.
- [ ] **V30 — Escorregão:** observar queda real ao escalar para pichação. Conferir marcas curvas e impacto no chão.
- [ ] **V31 — Tontura:** na mesma queda, com sobrevivente, conferir órbitas e estrelas desacelerando.
- [ ] **V32 — Saída da água:** acompanhar transição de nado para terra. Conferir gotas e sacudida; barco, passarela ou teletransporte não devem disparar.
- [ ] **V33 — Quebra de arte:** danificar ou destruir obra. Conferir lascas quicando, com posição correta em exteriores, interiores expostos e terraços.
- [ ] **V34 — Discussão:** observar insulto/humilhação entre pessoas próximas no mesmo nível. Conferir vapor angular na altura das cabeças.

## 12. Efeitos disponíveis somente na prévia

Estes seis visuais foram adicionados, mas ainda não possuem produtores de acontecimentos na simulação. Teste na [galeria de efeitos](http://127.0.0.1:8000/tests/city_event_effects_preview.html); não espere surgimento espontâneo no jogo.

- [ ] **V35 — Cano estourado:** conferir jato arqueado e gotas atingindo o chão.
- [ ] **V36 — Falha elétrica:** conferir faísca percorrendo o fio e caindo na conexão.
- [ ] **V37 — Máquina emperrada:** conferir trancos, pausa e porca tombando.
- [ ] **V38 — Comida queimada:** conferir fumaça em rolos e última baforada maior.
- [ ] **V39 — Espirro:** conferir rajada em cone e gotas com trajetórias diferentes.
- [ ] **V40 — Gol:** conferir poeira do chute e reação da rede.

## 13. Acabamento e persistência dos efeitos

- [ ] **Q01 — Marcos iniciais:** observar primeira colheita da cidade, primeira entrega de cada transportador e primeira arte de cada artista. Conferir brilho adicional quando o histórico permite identificar o primeiro feito.
- [ ] **Q02 — Fonte própria:** conferir dano, sinal, decimal e **Zz** na fonte **Suburban Event Sans**, com sombra preta. Essa alteração é dos efeitos, não da fonte geral da interface.
- [ ] **Q03 — Luz e sombra:** comparar efeitos de dia/noite. Geometrias devem integrar a iluminação e as sombras do cenário.
- [ ] **Q04 — Movimento e pausa:** conferir animação em 12 poses por segundo e congelamento ao pausar. O cenário mantém seu próprio ritmo de renderização.
- [ ] **Q05 — Interior e altura:** observar efeitos em andares, terraços e espaços expostos. Não devem surgir no térreo por engano nem atravessar ambientes fechados.
- [ ] **Q06 — Sem repetição atrasada:** carregar save, retornar com câmera ou retroceder tempo. Acontecimentos antigos não devem ser reproduzidos.
- [ ] **Q07 — Encerramento e limite:** observar vários acontecimentos. Partículas devem terminar e desaparecer; o campo compartilha limite de 24 efeitos e 512 partículas, com prioridade para combate.

Referências: [Efeitos locais de acontecimentos](event-effects.md), `js/city_event_effects.js`, `js/city_event_effect_triggers.js`, `js/city_event_effect_field.js`.

## Commits considerados

| Commit | Descrição |
| --- | --- |
| `312f8d0` | letreiros |
| `834ceb5` | muita coisa, balanços economicos e correções visuais. |
| `3a3321f` | correção em alguns contextos de vocabulario, e alguns efeitos visuais novos, e santinhos agora tem a foto do candidato |
| `30bcd47` | rodada grande, bastante coisa visual, melhorias de qualidade de vida,e alguns avanços na geração de texto |
| `1bf976b` | melhorias sociais e atualização da fonte |
| `89c9dd4` | bastante coisa. |
| `3282d12` | bastante coisa 2 |
