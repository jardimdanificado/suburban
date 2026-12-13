# Superfícies CC0

Materiais CC0 1.0 da Poly Haven para o jogo. O [manifesto de origem](sources.json) registra a autoria, as dimensões físicas, os endereços oficiais e os hashes.

| Material | Arquivo da fonte | Aplicação |
| --- | --- | --- |
| Areia fina | Sand 03 · Charlotte Baglioni | Praia seca, faixa submersa e resíduos deixados por sapatos e pneus |
| Terra seca | Brown Mud Dry · Rob Tuytel | Solo exposto, trilhas, canteiros de obra e resíduos transportados |
| Solo agrícola | Farm Soil · Amal Kumar | Fazendas ao ar livre e pisos de cultivo |
| Algodão | Cotton Jersey · colormass / Rico Cilliers | Roupas, bandeiras, velas, toldos, cadeiras de praia, colchões e almofadas |
| Juta | Hessian 230 · colormass / Rico Cilliers | Sacos de mercadorias nas barracas |
| Madeira | Fine Grained Wood · Rob Tuytel | Barcos, fachadas, móveis e estruturas de barracas |
| Casca | Bark Brown 02 · Rob Tuytel | Troncos e ramos |
| Reboco | White Plaster Rough 02 · Rob Tuytel | Paredes e ornamentos |
| Metal pintado | Rusty Painted Metal · Amal Kumar | Cascos, cabines e detalhes arquitetônicos |

Os arquivos de uso são WebP derivados dos JPEGs oficiais de 1K. Os três mapas da terra seca e do solo agrícola são reduzidos a 128 × 128 px por média de área. Os demais mantêm as dimensões de origem, com 1024 px de largura. O algodão tem 1025 px de altura e a juta tem 1018 px.

- `*_diff_*.webp` guarda o albedo em sRGB, com qualidade 90.
- `*_nor_gl_*.webp` guarda as normais OpenGL em WebP sem perdas.
- `*_arm_*.webp` guarda a oclusão, rugosidade e metalicidade nos canais R, G e B em WebP sem perdas. Os materiais de solo são não metálicos.

A projeção do terreno usa coordenadas do mundo e a escala física do material, mantendo continuidade entre tiles, transições e praia submersa. A areia recebe uma multiplicação de cor no material para manter o tom quente da costa; o scan distribuído permanece intacto. Faces verticais recebem projeção lateral. As duas câmeras compartilham os arquivos; o controle de detalhe continua podendo desativar os mapas normais. A geometria e a navegação não são alteradas.

Algodão, juta e madeira também são incorporados ao atlas existente em `../outdoor-props/`, preservando cores, listras, costuras, remendos e desgaste. Essa composição é reduzida às células existentes de 128 px; não aumenta a resolução do atlas nem cria um carregamento por objeto. O manifesto do atlas registra os insumos e os hashes dos resultados.

O [manifesto dos mapas auxiliares](../material-details/sources.json) registra as versões compactas de algodão, madeira, reboco e metal. O atlas das árvores junta a casca da Poly Haven ao Leaf Set 001 da ambientCG. Guarda uma faixa opaca para as folhas individuais e outra com recortes para a copa. As marcas e ondulações dos vidros são geradas no projeto.

Para reproduzir os arquivos (Python 3, Pillow e curl):

```sh
python3 scripts/import-cc0-surfaces.py
node scripts/generate-outdoor-prop-textures.mjs
```

Licença do provedor: https://polyhaven.com/license

CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/
