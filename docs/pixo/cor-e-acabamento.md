# Cor, acabamento e autoria

A pintura procedural combina preenchimento, contorno e luz. O campo de cor acompanha a palavra inteira, com transições contínuas entre letras. Para avaliar a forma, compare as mesmas inscrições em tinta única e em cores sobre paredes claras e escuras.

## Critérios de aplicação

- A paleta identifica escolhas do autor; a execução pode mudar o acabamento. Repetir a mesma entrada deve produzir os mesmos pixels.
- A tinta de partida da simulação contribui para a composição. Pixo, tag e estêncil mantêm execução econômica por padrão; um tratamento colorido pode ser solicitado explicitamente na prova.
- Seis operações são comparadas: degradê, divisão, cromado, faixas, manchas e raios. Padrões usam o espaço da inscrição inteira, preservando a continuidade entre tiles.
- Contornos, luzes, preenchimentos e laterais preservam as contraformas. A superfície anterior nunca pode ser apagada por um efeito da nova tinta.
- O material `fezes` usa execução em tinta única. Acabamento pictórico não altera o material narrado pela simulação.
- A prova mostra 128×64 e 256×128 pixels em escala CSS1:1, além de peças amplas e pilares. Tempo de criação de textura não equivale a FPS de uma partida.

A [galeria de pintura](../../tests/graffiti_paint_preview.html) usa os módulos de lettering e o renderer real do jogo. A [validação no navegador](../../scripts/validate-graffiti-paint.mjs) produz imagens JPEG abaixo de 1 MB e um relatório JSON com casos, limites, contraformas, determinismo e integração.
