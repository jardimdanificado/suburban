# Texturas de rocha

Texturas de rocha da Poly Haven, distribuídas sob CC0 1.0. A licença permite uso, modificação e redistribuição, inclusive comercial, sem exigência de atribuição. A autoria e a procedência estão registradas em [sources.json](sources.json).

| Material | Autoria | Dimensão física informada pela fonte |
| --- | --- | --- |
| [Rock 06](https://polyhaven.com/a/rock_06) | Rob Tuytel | 1,5 × 1,5 m |
| [Dark Rock 02](https://polyhaven.com/a/dark_rock_02) | Amal Kumar | aproximadamente 2 × 2 m |
| [Rock Boulder Dry](https://polyhaven.com/a/rock_boulder_dry) | Dimitrios Savva (fotografia), Rico Cilliers (processamento) | aproximadamente 1,8 × 1,8 m |

## Licença e fontes

- Licença do provedor: https://polyhaven.com/license
- CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/
- Metadados oficiais: https://api.polyhaven.com/info/{id}
- Arquivos oficiais: https://api.polyhaven.com/files/{id}

O manifesto registra as URLs originais de download, autores, dimensões, tamanho dos arquivos e SHA-256 dos JPEGs de origem e WebPs derivados. Os valores físicos em milímetros foram preservados dos metadados oficiais, inclusive a precisão original.

## Processamento

Os nove arquivos foram convertidos dos JPEGs oficiais de 2K com Pillow, mantendo 2048 × 2048 pixels e os três canais RGB. Não houve redimensionamento, edição de cor, inversão de normal ou reempacotamento de canais.

- `*_diff_2k.webp`: albedo em WebP com `quality=90`, `method=6`; interpretar em sRGB.
- `*_nor_gl_2k.webp`: normal em convenção OpenGL, WebP sem perdas com `method=6`; interpretar como dados lineares.
- `*_arm_2k.webp`: R = oclusão ambiente, G = rugosidade, B = metalicidade; WebP sem perdas com `method=6`; interpretar como dados lineares.

Os arquivos originais foram conferidos contra o tamanho e MD5 publicados pela API. Após a conversão, as dimensões e o modo RGB foram conferidos, e os pixels decodificados dos mapas de normal e ARM foram comparados byte a byte com a decodificação dos JPEGs de origem. A conversão sem perdas preserva esses pixels de origem; ela não desfaz a compressão JPEG já existente no material baixado.
