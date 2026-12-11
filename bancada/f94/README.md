# F94 · Ciclo do Testar, índice de pisos e integração

Execução de 10/12/2026 no surge. Os recibos acumulam conforme as provas fecham. A promoção depende da bateria completa.

| Ref | Base imediata | Commit | Diff sobre a base |
| --- | --- | --- | --- |
| `v29/testar-ciclo-2` | `7097c4f` | `2723077` | 3 arquivos, +15/−5 |
| `v29/avisos-indice-2` | `706a8ba` | `3764bc8` | 1 arquivo, +5/−1 |
| `fix/otimizado-avisos-indice-2` | `bcaaab6` | `dab653f` | 1 arquivo, +5/−1 |
| `fix/otimizado-2.9-f91-f92` | `fbe8957` | `5962194` | 3 arquivos, +69/−10 |

O push inicial das quatro refs novas foi atômico e o `ls-remote` retornou os quatro SHAs. O upstream do Felps foi tratado como somente leitura.

O Testar zera as superfícies temporárias da rampa e os canvases dos turbos antes de soltar as referências. A fábrica de camadas do Simples mantém uma instância independente por tela e o Testar libera somente a sua. A rampa recria suas superfícies sob demanda. A mudança dos avisos calcula os limites de cada piso antes de criar a grade e conserva a ordem dos polígonos por célula.

| Prova inicial | Resultado |
| --- | --- |
| RTX em janela Xvfb, leitura de pixel após um `fill()` | ANGLE NVIDIA Vulkan 1.4.357, Canvas 2D e raster habilitados, RGBA [170, 85, 0, 255] |
| Avisos em `3764bc8` contra `a174470` | 60/60, inclusive caixa gigante no último piso |
| Avisos em `dab653f` contra `fbe8957` | 60/60, inclusive caixa gigante no último piso |

As provas dos avisos usaram o conferidor de F92 em `d3f2e6d`, que verifica ordem, contornos, objetos e medidas via `Object.is`. Os registros brutos ficam em `evidencias/`.
