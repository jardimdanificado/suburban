# Superfícies CC0

Materiais CC0 1.0 da Poly Haven para o jogo. O [manifesto de origem](sources.json) registra a autoria, as dimensões físicas, os endereços oficiais e os hashes.

| Material | Arquivo da fonte | Aplicação |
| --- | --- | --- |
| Areia fina | Sand 03 · Charlotte Baglioni | Praia seca, faixa submersa e resíduos deixados por sapatos e pneus |
| Terra seca | Brown Mud Dry · Rob Tuytel | Solo exposto, trilhas, canteiros de obra e resíduos transportados |
| Solo agrícola | Farm Soil · Amal Kumar | Fazendas ao ar livre e pisos de cultivo |
| Algodão | Cotton Jersey · colormass / Rico Cilliers | Roupas, bandeiras, velas, toldos, cadeiras de praia, colchões e almofadas |
| Juta | Hessian 230 · colormass / Rico Cilliers | Sacos de mercadorias nas barracas |
| Madeira | Fine Grained Wood · Rob Tuytel | Barcos, cais, fachadas, móveis, placas, skates e barracas |
| Casca | Bark Brown 02 · Rob Tuytel | Troncos e ramos |
| Reboco | White Plaster Rough 02 · Rob Tuytel | Paredes e ornamentos |
| Metal pintado | Rusty Painted Metal · Amal Kumar | Cascos, cabines, guindastes, postes, veículos e equipamentos |

Os arquivos de uso são WebP derivados dos JPEGs oficiais de 1K. Os três mapas da terra seca e do solo agrícola são reduzidos a 128 × 128 px por média de área. Os demais mantêm as dimensões de origem, com 1024 px de largura. O algodão tem 1025 px de altura e a juta tem 1018 px.

- `*_diff_*.webp` guarda o albedo em sRGB, com qualidade 90.
- `*_nor_gl_*.webp` guarda as normais OpenGL em WebP sem perdas.
- `*_arm_*.webp` guarda a oclusão, rugosidade e metalicidade nos canais R, G e B em WebP sem perdas. Os materiais de solo são não metálicos.

A projeção do terreno usa coordenadas do mundo e a escala física do material, mantendo continuidade entre tiles, transições e praia submersa. A areia recebe uma multiplicação de cor no material para manter o tom quente da costa; o scan distribuído permanece intacto. Faces verticais recebem projeção lateral. As duas câmeras compartilham os arquivos; o controle de detalhe continua podendo desativar os mapas normais. A geometria e a navegação não são alteradas.

Algodão, juta e madeira também são incorporados ao atlas existente em `../outdoor-props/`, preservando cores, listras, costuras, remendos e desgaste. Essa composição é reduzida às células existentes de 128 px; não aumenta a resolução do atlas nem cria um carregamento por objeto. O manifesto do atlas registra os insumos e os hashes dos resultados.

O [manifesto dos mapas auxiliares](../material-details/sources.json) registra as versões compactas de algodão, madeira, reboco e metal. O atlas das árvores junta a casca da Poly Haven ao Leaf Set 001 da ambientCG. Guarda uma faixa opaca para as folhas individuais e outra com recortes para a copa. As marcas e ondulações dos vidros são geradas no projeto.

A textura de grama usa a fotografia Leafy Grass, de Charlotte Baglioni, da Poly Haven. A versão opaca de 512 × 512 px guarda os detalhes das folhas em tons neutros para receber a cor de cada região do mapa.

## Materiais da cidade

O [manifesto dos materiais da cidade](../city-materials/sources.json) reúne as fontes CC0 da Poly Haven e da ambientCG, os arquivos originais e os hashes das versões locais. Cada material compartilha uma imagem de cor neutra em sRGB e uma de normais OpenGL em espaço linear. Os mapas de cobertura e alvenaria têm 512 × 512 px, exceto a palha, que usa 256 × 256 px como os materiais de objetos pequenos.

| Fonte | Uso no jogo |
| --- | --- |
| Thatch Roof Angled · Rob Tuytel e Dimitrios Savva | Ninhos, amarrações no cais e coberturas de palha dos parques |
| Clay Roof Tiles 02 e Corrugated Iron 02 | Telhados de telha e de chapa |
| Smooth Concrete Floor, Painted Brick e Concrete Pavers 03 | Concreto, pedras pequenas, tijolos e pavimentação |
| Brown Leather | Botas, selins e bolas |
| Plastic 011 | Lixeiras, sacolas de resíduos e equipamentos |
| Cardboard 001 | Caixas, capas de livros e papéis |

O acabamento esmaltado da pia e do vaso combina o grão do reboco branco com relevo discreto e baixa rugosidade. Nos veículos, as partes pintadas recebem mapas de metal, couro ou madeira. As peças fixas compartilham o atlas de objetos externos, que também inclui detalhes gerados de borracha e metal. A bicicleta embarcada conserva o modelo e a cor usados em terra.

## Reprodução

Com Python 3, Pillow, curl e Node.js instalados, execute os comandos na raiz do projeto.

```sh
python3 scripts/import-cc0-surfaces.py
python3 scripts/import-cc0-city-materials.py
node scripts/generate-outdoor-prop-textures.mjs
```

Licença do provedor: https://polyhaven.com/license

CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/
