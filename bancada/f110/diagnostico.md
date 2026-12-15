# Onde aparece a diferença

A [tabela](dados/pixels.tsv) compara a captura original de 13+17 com a imagem mais frequente e com a mais próxima em número de pixels diferentes entre as 900 da R8b-2. A mais próxima é sempre a mesma execução, a **tomada 266 da série principal**. Os oito hashes dela também são raros. Cada um só apareceu uma vez em 900. Os pixels dessa tomada são a melhor evidência de que a própria base varia no mesmo local e com intensidade semelhante.

| Quadro | 13+17 | Modal | Pixels | Caixa x,y inclusiva | Máx. absoluto R/G/B | >10 | Perto de parede | Base 266 | Pixels vs. 266 |
|---:|---|---|---:|---|---|---:|---:|---|---:|
| 4 | 978ebef5 | 0d29dc3f | 4.458 | 497,82–695,490 | 34/33/36 | 741 | 4.328 | 495bf318 | 1.199 |
| 5 | 200674ed | 4fd68dbd | 4.449 | 497,82–695,490 | 32/33/37 | 734 | 4.319 | 7ebdf936 | 1.197 |
| 6 | 62fbcc6a | a8b64aa1 | 5.770 | 485,30–712,499 | 33/33/34 | 1.034 | 5.563 | 92d96899 | 1.519 |
| 7 | e6eb3836 | e6b892d5 | 7.610 | 471,6–733,509 | 30/29/34 | 1.353 | 7.267 | 191e3d19 | 1.985 |
| 8 | 820e3d4e | 6e82f77e | 9.695 | 456,0–756,521 | 30/33/37 | 1.689 | 9.232 | ab8c8ba2 | 2.544 |
| 9 | e92bbcf5 | b526d4ec | 7.638 | 496,6–758,509 | 28/29/32 | 1.359 | 7.302 | 942e10b5 | 1.995 |
| 10 | 8fc57c97 | 2f6e6f54 | 5.754 | 532,30–759,499 | 31/32/33 | 1.023 | 5.559 | 4f6de15c | 1.548 |
| 11 | 8f261afd | 8ec6aa08 | 4.403 | 563,82–760,490 | 28/29/30 | 757 | 4.273 | a6996677 | 1.128 |

Em todas as linhas o alfa é 255 em cada pixel das três imagens. Contra a tomada 266 os deltas assinados de 13+17 ficam entre **−1 e 0 em R e G, −2 e 0 em B**. Contra a modal o escurecimento chega a 37 níveis, com apenas 9 a 25 pixels por quadro clareando algum canal e só por uma unidade. O quadro 8, em (507,425), passa de (109,137,180) para (79,105,143). O contraste maior que o observado nas investigações de alguns poucos pixels da F98 merece atenção.

## Localização e hipótese

Todos os pixels diferentes cabem na projeção de um mesmo ladrilho da plataforma, chave `-6|-1|0`. São 512 px a 1/64, no intervalo de mundo x de −32.768 a 0 e y de 0 a 32.768, com 1 px adicional de tela em cada borda em `copiarLadrilho`. O zoom parte de 0,012407, chega a 0,018869 e volta. O nível solicitado muda de −6 para −5 e volta. Durante o movimento, `desenharLadrilhos` pode reaproveitar o nível inferior. A área do desvio acompanha o zoom e o deslocamento da câmera.

De 95,2% a 97,1% dos pixels diferentes contra a modal ficam a até 2 px de um segmento de parede. O [cálculo](pixels.py) usa os centros dos pixels e os 13.986 segmentos da [pista remontada](geometria.mjs), projetados pela câmera efetivamente passada ao desenho. As contagens de proximidade dos 14 funis e 21 rotores usam raio ou braço mais 2 px e podem coincidir com as de parede. Os dados incluem os histogramas do maior delta absoluto de canal por pixel, coordenadas do pico e RGBA dos pares. A conferência valida os SHA-256 dos 120 arquivos da R8b-2 antes da análise.

**Interpretação.** A forma e a direção dos deltas são compatíveis com composição de sombra ou material do piso em um ladrilho persistente. Em particular, `desenharRampa` usa `darken`, `destination-in` e `multiply` junto às paredes. Não há indício geométrico de uma bolinha deslocada, objeto adicional ou alteração geral da cor do cenário. A localização não identifica qual operação de rasterização mudou. A tomada 266 é próxima, mas cada hash ainda exige igualdade exata no próprio quadro.

## O caminho do porte 13

Linhas abaixo no [desenho.js do 13](https://github.com/raiomarco/gude-gude-editor/blob/1fe44345b9052cb06197c879afe8e7de8f58ba0f/desenho.js). As quatro linhas adicionais de limpeza do 17 também existem no controle Worker. O desenho do controle coincide byte a byte com o do 17.

- **Primeira abertura.** Cada página tem um contexto novo. O editor usa as rotinas de desenho simples e miniaturas. O 3D nasce em [externo.js do 17, linhas 701–704](https://github.com/raiomarco/gude-gude-editor/blob/dba0472a80d7a46f3db8978858a7fe83d24099b2/externo.js#L701-L704). O 13 não altera a física ou o Worker. O passo continua em zero, com limpeza da superfície antes de pintar no controle e na dupla.
- **Texturas.** Os mapas por piso, tema e cenário começam vazios. `prepararTexturas` (576–593, 643) os preenche no preparo do desenho. A miniatura não alimenta esses mapas. O piso granulado e o cenário usam as mesmas sementes. O 13 explicita `willReadFrequently: false` em quatro criadores de texturas. Essa é uma diferença real de solicitação de contexto mesmo a frio. O padrão fica associado à tela. Com esses zooms, abaixo de 0,25, o fundo usa a cor média e o material do piso ainda é pintado nos ladrilhos. No tema clássico não há manchas. Se um tema precisar de manchas e do cenário substituto, a ordem de consulta destes mudou.
- **Atlas.** Cada desenho começa com atlas nulo e mapa próprio (716). A expressão de raio mínimo (842), sem mínimo configurado no Testar, e o fator de escala permanecem iguais. Com raio 10,5 e estes zooms, `ceil(21 × zoom) + 2` vale 3 em toda a sequência. O retorno pelo atlas ativo vem antes da consulta do mapa por zoom (2164–2185), como na base para a mesma chave, após conferir a geração. Os cinco adesivos são consultados antes de criar o canvas do atlas. A função só seleciona fontes existentes em [bolinhas.js, linha 122](https://github.com/raiomarco/gude-gude-editor/blob/1fe44345b9052cb06197c879afe8e7de8f58ba0f/bolinhas.js#L122). Isso não cria cinco canvases novos. O atlas é chamado depois da plataforma.
- **Miniaturas e restauração.** Os cartões grandes e o seletor de tema podem criar uma cópia extra em CPU (2873 em diante). O ciclo abre a definição diretamente. O cache de miniaturas não é uma fonte do desenho 3D. A restauração do editor passa a chamar `esquecerDesenhosProntos` imediatamente e de novo após 1 s. A função (3068) limpa também mapas e contagem das miniaturas e muda a geração dos atlas. O ciclo não injeta perda de contexto. A invalidação por restauração das fontes também não é uma operação normal do primeiro quadro.

A leitura do diff não indica troca de conteúdo intencional nem reaproveitamento de atlas do 2D. O efeito de `willReadFrequently`, da ordem de comandos e do tempo sobre a composição ainda é hipótese. Se for preciso identificar a origem da variação, testar em bancada as texturas com a criação de contexto original e, separadamente, apenas o cache de miniaturas. Comparar a camada da rampa e o ladrilho antes da cópia em uma sonda independente, pois ler pixels intermediários pode mudar o comportamento observado. Qualquer nova revisão exigiria repetir a matriz de paridade. A F110 reproduziu os hashes com a própria base e não recomenda alterar o porte atual.
