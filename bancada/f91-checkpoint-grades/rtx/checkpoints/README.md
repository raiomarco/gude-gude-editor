# F91 · A otimizada divergiu em um quadro de Recomeçar na RTX

Chromium 159.0.8154.58 em janela X11 no Xvfb usou ANGLE com NVIDIA Vulkan 1.4.357, driver 620.85.02, Canvas 2D e rasterização acelerados. A sonda de 64 × 64 concluiu `fill()` com e sem a opção `willReadFrequently` e leu RGBA `[96, 165, 250, 255]`. [Validação do Canvas](../validacao/validacao.log)

## Checkpoint na RTX

| Versão | DPR | RGBA candidata/base | RGBA A/A | Câmera candidata/base |
| --- | ---: | ---: | ---: | ---: |
| v2.9 | 1 | 230/230 | 230/230 | 230/230 |
| v2.9 | 2 | 202/202 | 202/202 | 202/202 |
| Otimizada | 1 | 344/344 | 344/344 | 344/344 |
| Otimizada | 2 | 85/86 | 86/86 | 86/86 |

A v2.9 comparou `ff9bc63` com `a174470` nas três pistas. A otimizada comparou `b514e0a` com `fbe8957` e chegou até Cima1 (Circuito Espacial). Os denominadores da otimizada cobrem a parte realizada da matriz. [Resumo por versão e DPR](resumo.jsonl) · [Cima1 v2.9](cima1-v29.jsonl.gz) · [Maratona e Tudo Caro v2.9](pistas-grandes-v29.jsonl.gz) · [Tomadas na otimizada e perfil RTX](pixels-rtx.jsonl.gz)

A divergência ocorreu em `recomeçar/0`, quadro 31 da fita, em DPR 2, 3D, com Worker e custo de encontros fixado em 2 ms. As três tomadas tinham câmera efetiva `[1651.859, 1738.898, 0.48]`, checkpoint 0 e zero passos. Os outros 42 quadros da mesma tomada coincidiram.

| Tomada | SHA-256 do RGBA |
| --- | --- |
| Base e repetição A/A | `4293f1c01e07ac5651fa86d92f1c8cc452a9a455af6dc3d131ff68f157fa2e09` |
| Candidata | `8c93400aa507d894ec7e8484c31cc94e16cc478fee91def475f3e1f9cfa46401` |

A unidade encerrou na primeira falha de igualdade. Os seis cortes na RTX, a latência de checkpoint e as rodadas da F92 ficaram pendentes. A causa da divergência segue em aberto. [Quadro divergente](divergencia.json) · [Asserção do roteiro](pixels-rtx.err)
