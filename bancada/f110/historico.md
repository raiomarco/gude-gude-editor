# Como rodou a R8b-2

O [registro original](https://github.com/raiomarco/gude-gude-editor/blob/ed157335675422c5cbbd8c0f44bbd175293e6351/bancada/r8b-2/resultados/r5-rtx-1-2-w1.jsonl) separa o caso `ciclo/2/maratona` da abertura F73. O rótulo 13 com Worker corresponde à árvore `28a65a79` (13+17). O rótulo 14 usa `3e78dd31` (14+17), 17 é `dba0472` e o trio é `6ceb47b3`. A primeira chamada concorrente avaliou 13, 14 e 17 nessa ordem de submissão. Os registros de conclusão apareceram em ordem 17, 14, 13. O trio estava em outro lote, sozinho, e passou. Na prova da dupla, os únicos índices ausentes eram 4–11. As listas de divergências de estado vieram vazias nas quatro árvores.

## Os 900 controles históricos

| Série | Fita e páginas por lote | Tomadas de controle | Variantes do quadro 4 além da modal |
|---|---|---:|---|
| Rodada | 32 quadros, duas sequenciais antes das candidatas e, depois do desvio, 99 × 3 e uma última sozinha | 300 | 114 → e69da978, 266 → 495bf318 |
| [Extra 1](https://github.com/raiomarco/gude-gude-editor/blob/ed15733/bancada/r8b-2/resultados/controles/r5-rtx-1-2-w1-ciclo-1.jsonl) | 12 quadros, 100 × 3 | 300 | 98 → 2625c453, 177 → e2724334 |
| [Extra 2](https://github.com/raiomarco/gude-gude-editor/blob/ed15733/bancada/r8b-2/resultados/controles/r5-rtx-1-2-w1-ciclo-2.jsonl) | 12 quadros, 150 × 2 | 300 | 8 e 123 → e69da978, 72 → 2625c453 |

Em cada série as páginas compartilharam um processo de navegador, com contexto e página novos a cada tomada. As séries extras tiveram cada uma uma âncora completa adicional fora das 900. A [versão anterior à retomada do comparador](https://github.com/raiomarco/gude-gude-editor/blob/960a678/bancada/r8b-2/roteiros/comparar-imagem.mjs) já previa reteste concorrente. No ciclo houve dois controles iniciais, como confirma o evento de investigação. A antecipação de três controles antes das candidatas no ciclo foi acrescentada depois. A R8b-1 de cima1 tinha 300 sequenciais e depois 199 acertos em 300 concorrentes. Aqui as 900 já incluíam 597 tomadas em lotes de três, 300 em pares e três isoladas. A ausência na primeira amostra não demonstrava uma diferença de execução.

## Perfil e critério

- Base v2.97 `d0b95ec` mais [Worker de controle](https://github.com/raiomarco/gude-gude-editor/blob/ed15733/bancada/r8b-2/roteiros/worker.py) montado a partir de `97eb88f` e `b340a53`, árvore `be8a6d674fe742b32fe2d548893b4b334568caf2`. A base pura não implementa esse modo. O roteiro exige motor ativo. Na prova de pixels desliga o adiantamento do Worker. O controle inclui a limpeza da superfície do passo zero, igual à do 17. A URL termina em `?worker=1&maratona`.
- Chromium 159.0.8154.6 em janela X11 no Xvfb, RTX 4090 Laptop, ANGLE NVIDIA Vulkan 1.4.357, driver 620.85.2.0, canvas e rasterização acelerados. CPUs 8–15, escopo de 4 GiB, 1280 × 720, DPR 1, custo interno 2 ms, intervalo RTX 0, sem desaceleração por CDP. A prova de ganho em CPU 4× é outra medição.
- Índices a partir de zero. Editor em 0, carga de física suspensa em 1–3, primeiro 3D pausado em 4–11, com seis gestos de zoom. A fita de 32 inclui saída, reentradas e vencimento do aviso. O controle da câmera copia o argumento de desenho. O digest inclui nome, câmera, abertura, passo, aviso e situação. Não é uma comparação de toda a memória física. O SHA-256 dos estados é `077596e42d84b944fb8770be2b81afd3234c860929c8185116884fa2195e2528` na fita inteira e `44fbd57152a3edba604b133af6991deaaf73d66d9efdc9d72e12efd4b43a2a5c` no prefixo.
- Regra de [paridade](../AGENTS.md). Cada hash da candidata precisa ocorrer no mesmo quadro da base, com os mesmos campos de estado. A comparação de 13+17 com a tomada 85 da F110 vale para os 32 quadros de uma só tomada. O critério não depende de tolerância de cor.
