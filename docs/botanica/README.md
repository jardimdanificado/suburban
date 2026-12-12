# Modelos de plantas

## Catálogo

Mantenha o identificador interno, o nome popular, o nome científico e os sinônimos em campos distintos. Ao incluir uma espécie em [plant_catalog.js](../../js/plant_catalog.js), confira a compatibilidade das cidades salvas. Crescimento, rendimento, preço e raridade são parâmetros da simulação.

## Geometria e validação

- Diferencie folhas simples lobadas de folhas compostas. Nas compostas, preserve as divisões dos folíolos e sua disposição ao longo do eixo.
- Confira a posição das folhas, a forma do caule e a presença de rosetas, estipes, rizomas ou raízes aéreas.
- Modele flores, brácteas, inflorescências e frutos na posição e na fase de desenvolvimento correspondentes.
- Avalie a silhueta na escala do jogo e execute os [testes dos modelos botânicos](../../tests/botanical_trees.test.mjs).
