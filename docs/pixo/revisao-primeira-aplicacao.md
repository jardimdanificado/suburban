# Revisão formal do lettering aplicado

Registro histórico da primeira aplicação. A [segunda leitura](segunda-leitura-visual.md) contestou a suficiência visual desse parecer; o estado atual é examinado em [revisao-visual.md](revisao-visual.md). As imagens e o JSON abaixo foram preservados, sem substituição pelos da versão nova.

Revisão em 11/12/2026, confrontando os desenhos originais de `js/city_graffiti_lettering.js` com a [gramática consolidada](gramatica.md). A aprovação abaixo é de uma interpretação procedural para o Suburban; não afirma reprodução de uma assinatura, domínio de toda a prática de graffiti ou autenticidade de pertencimento a uma cena.

## Evidências examinadas

- [Prancha de palavras e português](imagens/primeira-aplicacao/palavras.jpg), versão de 08:39:40, 142.177 bytes.
- [Prancha de alfabeto, dígitos e diacríticos](imagens/primeira-aplicacao/repertorio.jpg), mesma versão, 204.612 bytes.
- Capturas Chromium de 08:42:07: [amostras](imagens/primeira-aplicacao/amostras.jpg) e [superfícies](imagens/primeira-aplicacao/superficies.jpg), respectivamente 152.029 e 106.805 bytes. Já incluem o redesenho final de bomb. Mostram os quatro repertórios, comparação controlada dos instrumentos, inscrição em faixa e composição em coluna. São pranchas 2D; a prova da fixture tridimensional está registrada separadamente.
- Código dos caminhos, famílias por autor, conexões de tag, composição, faces/contraformas e limites de material. O relatório [navegador.json](validacao/navegador-primeira-aplicacao.json) dessa execução registra 576 casos de desenho e 16 de integração, 9.905.223 pixels pintados, nenhuma violação e nenhum erro de página. A prova cobre os parâmetros exercitados, não todas as mensagens/superfícies possíveis.

## Parecer por repertório

| Repertório | O que foi conferido | Parecer e limite |
|---|---|---|
| Pixo | Hastes compridas, ritmo estreito, losangos, retornos e ombros de famílias coerentes; curvas controladas em outra família. | Estrutura distingue-se de capitais comuns comprimidas. Famílias são originais e limitadas, sem pretensão de representar todos os autores/regiões. |
| Tag gestual | Curvas, laços, retornos e conexões selecionadas por entradas/saídas efetivas. Letras que terminam alto não recebem um conector baixo arbitrário. | Forma um repertório gestual legível e distinto do pixo. O repertório tem aglutinação e complexidade limitadas; o rótulo não equivale a xarpi. |
| Bomb | Faces fechadas próprias, bojos e lobos inflados, braços volumosos, contraformas pequenas e letras que se aproximam/encostam. A versão final usa cor clara com contorno escuro na prancha para tornar a construção verificável. | A última revisão abandona o aspecto anterior de caixa-alta de bloco e atende ao recorte de massa compacta. A composição ainda é um sistema de glifos com encaixe controlado, não um desenho manual exclusivo para cada nome. |
| Bubble | Faces mais arredondadas e abertas, contraformas e diferença de silhueta em relação ao bomb mais compacto. | Distinção operacional útil ao jogo. Não é uma separação histórica universal entre dois estilos independentes. |

Nas pranchas, “SERENO”, “ALVORADA” e “AÇÃO & UNIÃO” mantêm os caracteres, incluindo til e cedilha. A prancha de repertório permite inspecionar o parentesco A–Z, números e diacríticos; sua presença não significa que cada forma recebeu avaliação independente na resolução final do jogo.

## Composição e instrumento

As capturas de suporte mostram uma frase ampla e a marca `SUBURBAN` distribuída em três linhas numa área estreita. Há ocupação da área e não se observa corte de traços/acentos nesses exemplos. Quebrar uma palavra por restrição de largura é uma decisão de layout; uma composição de fachada exige também uma organização gráfica intencional.

Rolo tem terminais/depósito distintos de spray no código e nas amostras. A captura final compara `SUBURBAN` sob texto, autor, execução e dimensões constantes: o esqueleto é preservado e mudam peso, bordo e terminais. A galeria também oferece esse par controlado na seção “O instrumento deixa sua marca”. Nenhuma das duas renderizações simula fisicamente o cilindro ou aerossol completos.

## Resultado

**Revisão formal aprovada para o escopo de pixo, tag gestual, bomb e bubble procedurais originais.** As correções que sustentam o parecer são a coerência de famílias autorais, conexões gestuais ancoradas, faces e contraformas desenhadas e o redesenho do bomb em massas infladas. A execução final do validador também passou. Clipping, cobertura de pixels, alfa, determinismo e integração são conferidos pelos testes e pelo validador; não são deduzidos da aparência da prancha.

Wildstyle, 3D, stencil, characters e mural não foram implementados por este módulo. Não há necessidade de uma TTF para validar este renderer: paths próprios preservam o controle de composição, autoria, gesto e suporte usado pelo jogo.
