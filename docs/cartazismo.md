# Cartazismo: comércio, emprego e aluguel

Os anúncios usam letras e números próprios de ponta chata: produto preto, preço vermelho, papel amarelo ou branco, margens e identificação discreta do estabelecimento. Há doze composições comerciais, com 156 combinações de composição e setor, além de seis composições para vagas e seis para aluguel. A prévia e as peças instaladas usam os mesmos renderers Canvas.

![Doze composições comerciais com as fontes próprias](cartazismo/previa.png)

## Emprego e aluguel na cidade

![Cartazes de emprego e aluguel](cartazismo/avisos.png)

`city_notice_posters.js` deriva os avisos das ofertas atuais, na sincronização dos edifícios. Vagas usam `openPositions`, respeitando o proprietário que trabalha na empresa e exigindo caixa para pelo menos uma hora de folha. O cartaz informa a atividade, quantidade de vagas e salário-base por hora; não inventa cargos específicos, requisitos ou jornada.

O aluguel anuncia uma moradia realmente disponível, escolhida pelo menor valor, com a soma dos aluguéis de seus cômodos. Todos precisam estar livres e disponíveis para locação. Moradias sociais são excluídas. O anúncio identifica quantidade de cômodos e andar, sem confundir cômodos com quartos. Torres comerciais, industriais e agrícolas precisam estar ativas para anunciar; usam o valor da locação do andar, incluindo piso e desconto municipal aplicáveis. A cobrança do jogo é diária, por isso aparece `/ DIA`.

Os cartazes preferem uma parede sólida próxima à entrada, preservando portas, janelas, varandas e instalações existentes. Sem parede adequada, procuram espaço livre para uma placa junto à entrada. A disponibilidade, o valor e a identificação atualizam a textura; preencher as vagas, ocupar o imóvel ou demolir o edifício remove o aviso. A decoração é derivada: não cria cobrança, contrato ou estado persistente na simulação.

As seis novas composições comerciais variam a ordem e a distribuição: preço à esquerda, preço acima do produto, composição em cantos, círculo simples, moldura aberta e preço alto à direita. Os seis arranjos anteriores conservam seu desenho. A escolha continua determinística por identidade; ampliar o conjunto de seis para doze redistribui parte dos anúncios antigos quando redesenhados.

## Gesto e implementação

O source Esenho foi consultado: a ponta chata de `calligraphy_ribbon.c` ajuda a compreender o contraste entre direções de traço. Seu motor e suas APIs não são necessários para o renderer Canvas existente. Não foi encontrada ali uma TTF cartazista apropriada e livre para incorporar.

## Tipografia original e licença

- [Suburban Cartaz](../data/fonts/suburban-cartaz.ttf): descrição de produto e informações secundárias, Regular 400.
- [Suburban Preco](../data/fonts/suburban-preco.ttf): algarismos mais cheios e com gesto inclinado, Regular 400.

Cada TTF tem 161 caracteres mapeados, incluindo ASCII imprimível, acentos portugueses, cedilha, moeda, porcentagem e pontuação. Os dois arquivos somam aproximadamente 56 KB e são carregados localmente por `data/fonts/cartazismo.css`. Quando o carregamento termina, os canvases e as texturas são redesenhados.

Os contornos são originais, produzidos por linhas e curvas próprias com uma ponta em paralelogramo. Fontes e gerador têm [dedicação CC0 1.0](../licenses/cartaz-fonts-CC0-1.0.txt).

Para reproduzir: `python3 scripts/build-cartaz-fonts.py`. Requer fontTools e Shapely somente na geração; `--specimen /tmp/cartaz-fonts.png` usa também Pillow. O jogo utiliza apenas os arquivos estáticos. Dois builds consecutivos geram arquivos idênticos.

## Conteúdo e encaixe

O produto aparece como manchete. Reais, vírgula e centavos são medidos como um grupo; os reais predominam e os centavos ficam elevados. Unidades explícitas e quantidade da embalagem permanecem em uma linha secundária. Quando não há unidade ou quantidade a explicar, essa linha pode mostrar o texto após o preço, desde que caiba inteiro: até dez palavras e 72 caracteres. O texto vem do próprio anúncio e não é dividido em pontos de milhares ou abreviações. Anúncios sem preço preservam sua chamada inicial, incluindo o humor. Mensagens extensas são abreviadas com reticências apenas na representação; o texto salvo permanece intacto.

O encaixe considera os limites reais dos glifos, inclusive acentos e cedilha. Palavras normais permanecem inteiras; termos excepcionais podem quebrar e ser abreviados para conservar tamanho legível. Valores muito extensos reduzem o corpo para manter todos os dígitos. Essas decisões não criam preço, unidade, desconto ou prazo ausente da mensagem.

## Linguagem de comércio de bairro

O gerador escolhe frases completas escritas para cada produto ou serviço. Os antigos encaixes de pergunta, uso, foco e ideia foram substituídos por um repertório de português cotidiano, com chamadas diretas e humor leve. Há 14 categorias e 25 perfis de produto; pão tem seu próprio repertório, separado de marmitas e refeições. A diversidade vem de frases que fazem sentido sozinhas, em vez de multiplicar fragmentos abstratos.

Exemplos do repertório: “Antes do café, até o bom-dia demora”, “A fome não espera a reunião acabar”, “Seu cabelo tá pedindo tesoura?” e “Alugar bicicleta não faz a subida sumir”. Preço e produto continuam vindo das ofertas reais; serviços não anunciam desconto, resultado, prazo ou disponibilidade que o jogo não informou.

![Frases cotidianas aplicadas nos cartazes](cartazismo/textos-cotidianos.png)

Para contribuir, acrescente frases completas nos repertórios de [produtos](../js/gerador_comercial.js) e [serviços](../js/city_commercial_text.js). A primeira frase de serviço deve identificar o assunto mesmo quando aparece sozinha no cartaz. Evite depender do gênero ou do número de nomes arbitrários de produtos; não prometa características que a simulação não verifica. Novas palavras e flexões são registradas explicitamente no catálogo de [vocabulário](../js/vocabulario.js). A galeria mostra o cartaz e seu anúncio completo lado a lado para conferir o resultado.

As novas frases entram nos próximos anúncios e rascunhos gerados. Obras e publicações existentes conservam o texto registrado.

## Verificação

Os testes direcionados de geração comercial, adaptação às ofertas, vocabulário, layouts, avisos, estado, superfícies e interface passaram. Os 27 cenários de layout verificam identidade, combinações estáveis, preço exato, unidade, quantidade, hierarquia, palavras, escalas, limites, estado Canvas, carregamento assíncrono e preservação das chamadas. Os testes de integração de avisos cobrem ofertas reais, base por hora, aluguel diário, ocupação, colocação, atualização, descarte e reaproveitamento entre frames.

A [validação no Chromium](cartazismo/validacao.json) verificou 1.020 renderizações com as TTF reais e rede externa bloqueada: 720 comerciais e 300 avisos, em cinco combinações de tamanho/deslocamento. Não houve erros de JavaScript, texto fora do canvas ou colisão entre textos. As composições da galeria e os exemplos extremos foram inspecionados visualmente.

A [validação das frases cotidianas](cartazismo/validacao-textos.json) ampliou essa cobertura para 1.920 renderizações: 1.620 comerciais, incluindo doze anúncios produzidos pelos geradores reais, e 300 avisos. Também terminou sem erros JavaScript, texto fora dos limites ou sobreposições. As novas peças foram inspecionadas visualmente.

Uma [cena 3D de verificação](cartazismo/validacao-cena.json), com Three.js real e renderização por software, confirmou dois avisos presentes, um após preencher vagas, zero após alugar a moradia e dois ao restaurar disponibilidade. Essa prova não mede FPS nem legibilidade em todos os níveis de zoom.

![Cartazes aplicados às fachadas da cena 3D](cartazismo/cena.png)

Para repetir os testes: `node --test tests/city_advertisement_layouts.test.mjs tests/city_notice_posters.test.mjs tests/city_advertising*.test.mjs tests/wall_posters.test.mjs`.

Para os testes específicos de texto: `node --test tests/gerador_comercial.test.mjs tests/city_commercial_text.test.mjs tests/city_advertisement_layouts.test.mjs tests/expanded_vocabulary.test.mjs tests/vocabulario_qualidade.test.mjs`.

Na revisão dos textos, `city_advertising.test.mjs` apresentou doze falhas em `prepareStreetMarkets` porque a fixture não define `economy.city`, e `wall_posters.test.mjs` apresentou uma falha de campanhas porque o grupo da fixture não implementa `traverse`. As mesmas falhas ocorreram carregando as versões `HEAD` dos três módulos de produção desta mudança por um hook Node, sem modificar o workspace. Elas não foram causadas pela revisão dos textos. A suíte completa não foi validada nesta etapa.

A execução adicional de `tests/presential_employment_meals.test.mjs` encontrou quatro falhas existentes: cadeia inicial, dois cenários de entrevista e quantidade de lugares do refeitório. As mesmas quatro falhas foram reproduzidas substituindo os módulos alterados por suas versões de `HEAD` por um hook de carregamento Node. Nenhuma regra de contratação, refeições ou inicialização foi alterada neste trabalho.

Para repetir a validação visual, aponte `SUBURBAN_BENCH_PLAYWRIGHT` para o módulo Playwright instalado e `SUBURBAN_BENCH_CHROMIUM` para o executável Chromium. Execute `node scripts/validate-cartazismo.mjs /tmp/suburban-cartazismo`. O script usa apenas servidor local e gera imagens e JSON; não adiciona dependências ao jogo.

A galeria manual está em [advertisement_layouts_preview.html](../tests/advertisement_layouts_preview.html), servida junto com o projeto.

A cena de integração está em [notice_posters_preview.html](../tests/notice_posters_preview.html). O parâmetro `?three=/caminho/three.mjs` permite usar um módulo Three.js servido localmente; os botões preenchem as vagas e ocupam a moradia da fixture para conferir a remoção dos avisos.
