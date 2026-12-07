# F72b · Página 3D passou na bancada

Em 07/12/2026, no surge, a página local `pages-2.7-3d` em `f3d40b24ddb13d6f9a59a37fe6fba1de65ec28ad` passou nas provas abaixo. Ela parte de `pages-2.7` em `f63c372` e incorpora em `otimizado/` as mudanças de `2e26feb`: `desenho.js`, `externo.js` e o novo `raster.js`. Os imports e o gancho da demo foram preservados; `original/` não mudou. Não houve push.

| Prova | Software DPR 1 | Software DPR 2 | RTX DPR 1 | RTX DPR 2 |
| --- | ---: | ---: | ---: | ---: |
| Testar, câmera parada, zoom e arrasto | 128/128 | 128/128 | 128/128 | 128/128 |
| Testar, câmera seguindo | 128/128 | 128/128 | 128/128 | 128/128 |
| Editor | 892/892 | 892/892 | 892/892 | 892/892 |
| Abertura: quadros após carregar | 252/252 | 252/252 | 252/252 | 252/252 |

Cada célula do Testar cobre Simples e 3D, Worker ligado e desligado, com e sem queda: oito cenários de 16 quadros. RGBA e poses coincidiram. A câmera seguindo acompanha a bolinha viva com zoom 0,45; a janela mede 1280 × 800 CSS e os canvases 585 × 464 CSS. O editor cobre peça, zoom e geração; cenários longe, recorte e choque; Worker ligado e desligado; e custos internos fixos de 2 e 9 ms. A física após os gestos coincidiu nos 40 casos por backend.

A abertura independente serviu `original/` e `otimizado/` da própria página fora dos iframes, em Maratona e Tudo Caro, nos tamanhos 585 × 464 e 1280 × 720 CSS. Em cada cenário houve cinco referências originais; o A/A foi estável, a abertura da candidata coincidiu com a família original e os 63 quadros seguintes tiveram RGBA e estado iguais. Para um primeiro quadro instável, o critério admite apenas uma variante observada nas cinco referências; os quadros seguintes precisam ser idênticos. A prova de abertura usou Worker na candidata e não incluiu queda; a matriz Testar cobre essas combinações.

A física da árvore `otimizado/` da página repetiu **43/43 referências**, incluindo estresse e queda. Chromium 159 no Xvfb confirmou canvas e raster dos respectivos perfis, limite de 4 GiB, RTX nas CPUs 4–11, software nas CPUs 20–27 e Node na CPU 2. Os ganhos de desempenho da F72 são históricos, medidos na bancada anterior, não nesta frente.

Evidências: [Testar em software](evidencias-pagina/software-testar.jsonl.gz), [Testar na RTX](evidencias-pagina/rtx-testar.jsonl.gz), [seguir em software](evidencias-pagina/software-seguir.jsonl.gz), [seguir na RTX](evidencias-pagina/rtx-seguir.jsonl.gz), [editor em software](evidencias-pagina/software-editor.tar.gz), [editor na RTX](evidencias-pagina/rtx-editor.tar.gz), [abertura em software](evidencias-pagina/software-abertura.jsonl.gz), [abertura na RTX](evidencias-pagina/rtx-abertura.jsonl.gz) e [física](evidencias-pagina/fisica.log).

## Reprodução

Os roteiros da página vêm de `f78a16f`: `bancada/worker-otimizado/pagina-direta` e `bancada/arrasto2-rtx/pagina.sh`. Ajuste `aqui` no segundo para os roteiros extraídos, use `F63_PAGINA=f3d40b24ddb13d6f9a59a37fe6fba1de65ec28ad` e execute `software testar`, `rtx testar`, `software editor` e `rtx editor` em unidades systemd distintas, com a fila e o limite de load do roteiro. Para a câmera seguindo, aplique em `testar.mjs` o patch `bancada/simples-camera/pagina-roteiro/seguir.patch` de `94f0340` e repita `testar` nos dois perfis.

Para a abertura, extraia os roteiros de `bancada/simples-camera` de `94f0340`, aplique `pagina-roteiro/abertura.patch` em `medir.mjs`, troque a afinidade do Node de 28 para 2 em `executar.sh` e use `F71_TAMANHOS=585x464,1280x720`, argumento `prova b` ou `prova rtx`, candidata `f3d40b24ddb13d6f9a59a37fe6fba1de65ec28ad` e filtro `normal`. A física usa `bancada/conferir.mjs comparar` sobre `otimizado/` da página, na CPU 2, com as quatro referências `bancada/referencia-d2f2987*.json` usadas na F71b, em unidade registrada na fila.

**Resultado:** pronta para publicação, sujeita à decisão de publicação; esta frente produziu apenas commits locais.
