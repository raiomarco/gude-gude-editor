# E176 — Medição e poda de `pr/desenho-cache`

Objetivo: medir isoladamente contra a v2.97 (`d0b95eca`) as duas partes sem medida de `origin/pr/desenho-cache` (`texturas` e `atlas`), aplicar a regra pré-registrada, montar `v297/desenho-cache-2` com commits limpos e rodar as provas de imagem, invalidação de miniaturas, limite de memória e mescla com `origin/pr/miniatura-cache`.

## Regra escrita antes de medir

- Cada parte (`texturas`, `atlas`) é medida isoladamente contra a v2.97 (`d0b95eca`) no cenário em que mais ajuda.
- Protocolo: CPU 4× e 1×, placa de vídeo verificada por CDP (`2d_canvas: enabled`), tomadas A B B A com Chrome headless novo em cada tomada (`BelowNormal`), no mínimo 6 blocos ABBA + 2 blocos A/A de ruído, rejeitando qualquer tomada com carga alheia > 25%.
- Critério: a parte fica se o ganho passar do ruído **e** for de pelo menos **5 ms em CPU 4×** numa ação que a pessoa nota; senão sai. As miniaturas já ficam (medidas antes: 40,3 → 4,7 ms com placa, 132,3 → 1,9 ms sem).

## Roteiros

- `variantes.mjs`: reconstrói a partir de `d0b95eca` cada parte isolada (`texturas`, `atlas`, `miniaturas`) e valida fidelidade byte a byte contra `origin/pr/desenho-cache`.
- `comum.mjs`: servidor local COOP/COEP, lançamento de Chrome headless `BelowNormal` com checagem CDP de placa/software, guarda de janela de silêncio e medição de carga alheia (descontando a árvore de processos própria).
- `medir.mjs`: medição retomável A B B A + A/A para `texturas` e `atlas`.
- `provar-imagem.mjs`: prova de imagem pixel a pixel nas 5 superfícies (lista, miniaturas, editor, Testar 2D, Testar 3D + 8 temas) com controle de 1 bit plantado em cada superfície; aceita `--mescla refA,refB`.
- `provar-miniaturas.mjs`: prova de invalidação de miniaturas após editar, trocar tema, renomear, importar e apagar/recriar com o mesmo ID, com mutante de cache cego acusado.
- `provar-limite-miniaturas.mjs`: prova dos limites (1.000 segmentos, 64 entradas, 4.000.000 px, LRU, zeragem `0×0` e `esquecerDesenhosProntos`), com mutante sem limite acusado.
- `resumir.mjs`: consolida todos os `.jsonl` e `.json` em `dados/`.
