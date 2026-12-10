# F91 · Fita de checkpoint concluída na RTX

Chromium 159.0.8154.58 em janela X11 no Xvfb usou ANGLE com NVIDIA Vulkan 1.4.357, driver 620.85.02, Canvas 2D e rasterização acelerados. A sonda de 64 × 64 concluiu `fill()` com e sem a opção `willReadFrequently` e leu RGBA `[96, 165, 250, 255]`. [Validação do Canvas](../validacao/validacao.log)

## Checkpoint na RTX

| Versão | DPR | RGBA candidata/base | RGBA A/A | Câmera candidata/base |
| --- | ---: | ---: | ---: | ---: |
| v2.9 | 1 | 230/230 | 230/230 | 230/230 |
| v2.9 | 2 | 202/202 | 202/202 | 202/202 |
| Otimizada | 1 | 344/344 | 344/344 | 344/344 |
| Otimizada | 2 | 404/404 | 404/404 | 404/404 |

A v2.9 comparou `ff9bc63` com `a174470` nas três pistas. A otimizada comparou `b514e0a` com `fbe8957` em Cima1 (Circuito Espacial) no DPR 1 e nas três pistas no DPR 2. A retomada acrescentou 318 quadros em DPR 2. A combinação com Worker e a sem Worker fecharam em 202 quadros cada. [Tomadas da retomada](pixels-rtx-retomada.jsonl.gz) · [Contagens por Worker](resumo-retomada.jsonl) [Resumo por versão e DPR](resumo.jsonl) · [Cima1 v2.9](cima1-v29.jsonl.gz) · [Maratona e Tudo Caro v2.9](pistas-grandes-v29.jsonl.gz) · [Tomadas na otimizada e perfil RTX](pixels-rtx.jsonl.gz)

A divergência ocorreu em `recomeçar/0`, quadro 31 da fita, em DPR 2, 3D, com Worker e custo de encontros fixado em 2 ms. As três tomadas tinham câmera efetiva `[1651.859, 1738.898, 0.48]`, checkpoint 0 e zero passos. Os outros 42 quadros da mesma tomada coincidiram.

| Tomada | SHA-256 do RGBA |
| --- | --- |
| Base e repetição A/A | `4293f1c01e07ac5651fa86d92f1c8cc452a9a455af6dc3d131ff68f157fa2e09` |
| Candidata | `8c93400aa507d894ec7e8484c31cc94e16cc478fee91def475f3e1f9cfa46401` |

A F91c produziu os dois hashes na própria base. A liderança aceitou ambos somente nesse quadro. A retomada preservou a exigência de igualdade exata em todos os outros quadros e verificou câmera e estado também no quadro 31. A etapa seguinte, de seis cortes, encontrou um A/A instável na Maratona. [Quadro histórico](divergencia.json) · [F91c](https://github.com/raiomarco/gude-gude-editor/tree/897b94c/bancada/f91c-divergencia) · [Seis cortes](../cortes/README.md)
