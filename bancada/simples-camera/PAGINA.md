# F71b · Página com a câmera otimizada passou na bancada

Em 07/12/2026, no surge, a página local `pages-2.7-camera` em `f63c372483ce3d68c95c0a514d9d7705470c0045` passou nas provas abaixo. Ela parte de `pages-2.7` em `e5d8a94` e incorpora a mudança de `2fce95f` em `otimizado/`. O lado `original/` não mudou. Não houve push.

| Prova | Software DPR 1 | Software DPR 2 | RTX DPR 1 | RTX DPR 2 |
| --- | ---: | ---: | ---: | ---: |
| Página, câmera parada e movimentos de zoom/arrasto | 128/128 | 128/128 | 128/128 | 128/128 |
| Página, câmera seguindo, janela 1280 × 800 | 128/128 | 128/128 | 128/128 | 128/128 |
| Página, câmera seguindo, janela 960 × 600 | 128/128 | 128/128 | 128/128 | 128/128 |
| Editor | 892/892 | 892/892 | 892/892 | 892/892 |
| Abertura e prova independente, quadros após carregar | 252/252 | 252/252 | 252/252 | 252/252 |

Nas três provas da página, cada perfil e DPR combinou Simples e 3D, Worker ligado e desligado, e com e sem queda: oito cenários de 16 quadros. RGBA e poses foram iguais. O roteiro mantém a câmera parada nos primeiros quadros e aplica zoom e arrasto depois; o roteiro de acompanhamento reposiciona a câmera pela bolinha viva, a cada passo, com zoom 0,45. Os canvases mediram 585 × 464 e 434 × 348 pixels CSS, respectivamente, nas janelas maior e menor. A chamada da faixa foi observada no Simples em software nos dois tamanhos e DPRs; na RTX ela não foi chamada.

O editor cobriu peça, zoom e geração, cenários longe/recorte/choque, Worker ligado/desligado e custos internos fixos de 2 e 9 ms. Os registros com prova de física após o gesto também coincidiram. A prova independente serviu os arquivos `original/` e `otimizado/` da própria página fora dos iframes: Maratona e Tudo Caro, tamanhos 585 × 464 e 1280 × 720, nos dois DPRs, sem queda e com Worker na candidata. Para cada um dos oito cenários por backend foram colhidas cinco referências originais; o A/A foi estável, a abertura da candidata coincidiu com a família de referências e os 63 quadros seguintes tiveram RGBA e estado iguais. Essa prova independente não substitui a matriz lado a lado, que cobre também queda e Worker desligado.

A física dos arquivos de `otimizado/` da página repetiu **43/43 referências**, incluindo estresse e queda. O Chromium 159 rodou no Xvfb com canvas e raster confirmados, escopo de 4 GiB, RTX nas CPUs 4–11, software nas 20–27 e Node na CPU 2. No JSON de abertura de software, o campo `cpuNode` registra incorretamente 28 por ser uma constante herdada do roteiro; o comando e o processo foram conferidos na CPU 2. O campo foi corrigido no patch de reprodução.

Evidências: [página em software](evidencias-pagina/software-testar.jsonl.gz), [página na RTX](evidencias-pagina/rtx-testar.jsonl.gz), [seguir em software](evidencias-pagina/software-seguir.jsonl.gz), [seguir na RTX](evidencias-pagina/rtx-seguir.jsonl.gz), [janela menor em software](evidencias-pagina/software-menor.jsonl.gz), [janela menor na RTX](evidencias-pagina/rtx-menor.jsonl.gz), [editor em software](evidencias-pagina/software-editor.tar.gz), [editor na RTX](evidencias-pagina/rtx-editor.tar.gz), [abertura em software](evidencias-pagina/software-abertura.jsonl.gz), [abertura na RTX](evidencias-pagina/rtx-abertura.jsonl.gz), [física](evidencias-pagina/fisica.log).

## Reprodução

Os roteiros da página vêm de `f78a16f`: `bancada/worker-otimizado/pagina-direta` e `bancada/arrasto2-rtx/pagina.sh`. Ajuste `aqui` no segundo para apontar aos roteiros extraídos; use `F63_PAGINA=f63c372`, execute `software testar`, `rtx testar`, `software editor` e `rtx editor` em unidades systemd distintas, respeitando a fila e a checagem de load presentes no próprio roteiro. Para seguir a bolinha, aplique [seguir.patch](pagina-roteiro/seguir.patch) em `testar.mjs`; `F71B_LARGURA` e `F71B_ALTURA` escolhem o tamanho da janela.

Para a prova independente, copie os roteiros de `bancada/simples-camera`, aplique [abertura.patch](pagina-roteiro/abertura.patch) em `medir.mjs`, troque a afinidade do Node de 28 para 2 em `executar.sh` e use `F71_TAMANHOS=585x464,1280x720`, argumento `prova b` ou `prova rtx`, candidata `f63c372` e filtro `normal`. A física usa `bancada/conferir.mjs comparar` sobre a árvore `otimizado/` extraída de `f63c372`, com cada uma das quatro referências `bancada/referencia-d2f2987*.json` usadas pelo roteiro F71.

**Resultado:** pronta para publicação, sujeita à decisão de publicação; esta frente apenas produziu commits locais.
