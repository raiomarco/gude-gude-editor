# F96 · Preload dos módulos e células da grade em 16 bits

| Candidata | Base | Commit | Diff |
| --- | --- | --- | --- |
| `v29/modulepreload` | `a174470` | `2112c42` | `index.html` +12 |
| `fix/otimizado-modulepreload` | `ad3970f` | `3096e50` | `index.html` +13 |
| `v29/grade-16bits` | `a174470` | `c8f44ae` | `fisica.js` +3/−1 |
| `v29/grade-fina-16bits` | `63ac6c3` | `83939d1` | `fisica.js` +3/−1 |
| `fix/otimizado-grade-16bits` | `ad3970f` | `609548d` | `fisica.js` +3/−1 |

O grafo da v2.9 tem doze módulos estáticos contando `externo.js`. A otimizada também importa `raster.js`. O carregamento do Rapier segue a chamada dinâmica do Testar. A grade densa usa `Int16Array` até 32.768 zonas, pois guarda índices a partir de zero e o sentinela −1. A esparsa usa `Uint16Array` até 32.767 zonas. Nela, o índice mais um ocupa os 15 bits altos e a presença de piso ocupa o bit baixo.

O Chromium em janela Xvfb confirmou a RTX 4090 Laptop GPU via `ANGLE (NVIDIA, Vulkan 1.4.357 …)`, com canvas 2D e rasterização acelerados. [Sonda do renderer](evidencias/renderer.log)

## Compatibilidade com as branches v2.9

O `git merge-tree --write-tree` usou as referências verificadas no fork. Cada candidata foi cruzada com as 24 outras branches sob `v29/`.

| Candidata | Integrações limpas | Conflitos em `fisica.js` |
| --- | ---: | --- |
| `v29/modulepreload` | 24 | 0 |
| `v29/grade-16bits` | 22 | `v29/grade-fina` e `v29/grade-fina-16bits` |
| `v29/grade-fina-16bits` | 23 | `v29/grade-16bits` |

[Resultado e referências de cada combinação](evidencias/merge-tree.tsv) · [Readback do código](evidencias/codigo-readback.tsv) · [Diff stat](evidencias/diff-stat.txt)
