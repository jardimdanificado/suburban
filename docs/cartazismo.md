# Cartazismo comercial

Os anúncios agora usam letras e números próprios de ponta chata: produto preto, preço vermelho, papel amarelo ou branco, margens e identificação discreta do estabelecimento. As seis composições continuam estáveis por anúncio, com 78 combinações de composição e setor. A prévia e as peças instaladas usam o mesmo `drawAdvertisement`.

![Seis composições com as fontes próprias](cartazismo/previa.png)

## Gesto e implementação

O source Esenho foi consultado: a ponta chata de `calligraphy_ribbon.c` ajuda a compreender o contraste entre direções de traço. Seu motor e suas APIs não são necessários para o renderer Canvas existente. Não foi encontrada ali uma TTF cartazista apropriada e livre para incorporar.

## Tipografia original e licença

- [Suburban Cartaz](../data/fonts/suburban-cartaz.ttf): descrição de produto e informações secundárias, Regular 400.
- [Suburban Preco](../data/fonts/suburban-preco.ttf): algarismos mais cheios e com gesto inclinado, Regular 400.

Cada TTF tem 161 caracteres mapeados, incluindo ASCII imprimível, acentos portugueses, cedilha, moeda, porcentagem e pontuação. Os dois arquivos somam aproximadamente 56 KB e são carregados localmente por `data/fonts/cartazismo.css`. Quando o carregamento termina, os canvases e as texturas são redesenhados.

Os contornos são originais, produzidos por linhas e curvas próprias com uma ponta em paralelogramo. Fontes e gerador têm [dedicação CC0 1.0](../licenses/cartaz-fonts-CC0-1.0.txt).

Para reproduzir: `python3 scripts/build-cartaz-fonts.py`. Requer fontTools e Shapely somente na geração; `--specimen /tmp/cartaz-fonts.png` usa também Pillow. O jogo utiliza apenas os arquivos estáticos. Dois builds consecutivos geram arquivos idênticos.

## Conteúdo e encaixe

O produto aparece como manchete, sem acrescentar slogans promocionais. Reais, vírgula e centavos são medidos como um grupo; os reais predominam e os centavos ficam elevados. Unidades explícitas e quantidade da embalagem permanecem em uma linha secundária. Anúncios sem preço preservam seu texto real. Mensagens extensas são abreviadas com reticências apenas na representação; o texto salvo permanece intacto.

O encaixe considera os limites reais dos glifos, inclusive acentos e cedilha. Palavras normais permanecem inteiras; termos excepcionais podem quebrar e ser abreviados para conservar tamanho legível. Valores muito extensos reduzem o corpo para manter todos os dígitos. Essas decisões não criam preço, unidade, desconto ou prazo ausente da mensagem.

## Verificação

Os testes de anúncios, contratação, demanda, importação, estado, superfícies e interface passaram. Os 16 cenários de layout verificam identidade, combinações estáveis, preço exato, unidade, quantidade, hierarquia, palavras, escalas, limites, estado Canvas e carregamento assíncrono.

A [validação no Chromium](cartazismo/validacao.json) verificou 360 renderizações com as TTF reais e rede externa bloqueada: seis arranjos, 12 mensagens e cinco combinações de tamanho/deslocamento. Não houve erros de JavaScript, texto fora do canvas ou colisão entre preço e os demais textos. As 78 composições da galeria e os exemplos extremos foram inspecionados visualmente. Essa é uma prova do renderer Canvas compartilhado; não mede FPS nem legibilidade de todos os níveis de zoom da cena 3D.

Para repetir os testes: `node --test tests/city_advertisement_layouts.test.mjs tests/city_advertising*.test.mjs`.

Para repetir a validação visual, aponte `SUBURBAN_BENCH_PLAYWRIGHT` para o módulo Playwright instalado e `SUBURBAN_BENCH_CHROMIUM` para o executável Chromium. Execute `node scripts/validate-cartazismo.mjs /tmp/suburban-cartazismo`. O script usa apenas servidor local e gera imagens e JSON; não adiciona dependências ao jogo.

A galeria manual está em [advertisement_layouts_preview.html](../tests/advertisement_layouts_preview.html), servida junto com o projeto.
