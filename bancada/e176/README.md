# E176 — Medição e poda de `pr/desenho-cache`

Objetivo: medir isoladamente contra a v2.97 (`d0b95eca`) as duas partes sem medida de `origin/pr/desenho-cache` (`texturas` e `atlas`), aplicar a regra pré-registrada, montar `v297/desenho-cache-2` com commits limpos e rodar as provas de imagem, invalidação de miniaturas, limite de memória e mescla com `origin/pr/miniatura-cache`.

## Regra escrita antes de medir

- Cada parte (`texturas`, `atlas`) é medida isoladamente contra a v2.97 (`d0b95eca`) no cenário em que mais ajuda.
- Protocolo: CPU 4× e 1×, placa de vídeo verificada por CDP (`2d_canvas: enabled`, Chrome 159 / RTX 5090), tomadas A B B A com Chrome headless novo em cada tomada (`BelowNormal`), 6 blocos ABBA + 2 blocos A/A de ruído, rejeitando qualquer tomada com carga alheia > 25%.
- Critério: a parte fica se o ganho passar do ruído **e** for de pelo menos **5 ms em CPU 4×** numa ação que a pessoa nota; senão sai. As miniaturas já ficam (medidas antes: 40,3 → 4,7 ms com placa, 132,3 → 1,9 ms sem).

## Resultados das medições

| Parte | Cenário / métrica | CPU | v2.97 (med.) | Candidato (med.) | Dif. med. | Ruído A/A (intra) | Blocos válidos | Decisão |
|---|---|---:|---:|---:|---:|---:|---:|---|
| `texturas` | 2ª vez no Testar 3D (`acaoMs`, tema `floresta`) | 4× | 353,20 ms | 210,83 ms | **−138,83 ms** (6/6) | −2,19 ms (17,73) | 6 AB + 2 AA | **FICA** |
| `texturas` | Troca de pista, mesmo tema (`acaoMs`) | 4× | 361,59 ms | 239,30 ms | **−124,59 ms** (6/6) | −27,79 ms (12,52) | 6 AB + 2 AA | **FICA** |
| `texturas` | Troca entre 2 temas (`floresta`/`gelo`, `acaoMs`) | 4× | 342,57 ms | 202,24 ms | **−142,12 ms** (6/6) | −28,98 ms (6,65) | 6 AB + 2 AA | **FICA** |
| `texturas` | 2ª vez / troca mesmo tema / 2 temas (`acaoMs`) | 1× | 62,49 / 66,22 / 58,18 ms | 40,84 / 45,48 / 37,89 ms | **−21,65 / −21,54 / −20,13 ms** (6/6) | +0,97 / +0,21 / +0,13 ms | 6 AB + 2 AA | **FICA** |
| `atlas` | Alternar 2 zooms (`1.85`↔`2.15`, 1.000 bolinhas, `desenharMedMs`) | 4× | 15,45 ms | 4,93 ms | **−10,64 ms** (6/6) | +0,77 ms (0,37) | 6 AB + 2 AA | **FICA** |
| `atlas` | Idem, intervalo real de quadro (`rafMedMs` / `rafP95Ms`) | 4× | 19,54 / 28,87 ms | 9,77 / 10,09 ms | **−9,75 / −18,75 ms** (6/6) | +0,28 / +2,32 ms | 6 AB + 2 AA | **FICA** |
| `atlas` | Idem (`desenharMedMs` / `rafMedMs`) | 1× | 3,00 / 9,79 ms | 1,00 / 9,71 ms | **−2,02 / −0,10 ms** | −0,15 / −0,16 ms | 6 AB + 2 AA | (piso vsync em 1×) |

Ressalva registrada sobre `atlas`: o cache `atlasPorZoom` indexa pelo `z` exato (acerta em 100% ao alternar com `V`/`verPistaToda` e em ~82% dos pares `wheel` `×1.15` / `÷1.15` em IEEE 754) e o ganho de ~10 ms em 4× corresponde a zooms com atlas grande (`s=41..48`); em 1× com placa dedicada o `desenharQuadro` cai 2 ms mas o intervalo de rAF já está no piso do vsync (~9,7 ms).

## Branch `v297/desenho-cache-2`

Base: `d0b95eca` (v2.97). Três commits limpos e independentes (um por cache), +1 linha de segurança zerando `width=0, height=0` das miniaturas em `esquecerDesenhosProntos()`:

1. `9e0e5738` — miniaturas grandes com limites e limpeza/zeragem na restauração (`+53/−6`)
2. `79acc01b` — texturas de piso, tema e cenário com limite de 2 temas (`+33/−9`)
3. `67d00bf5` — atlas das bolinhas entre dois zooms (`+39/−7`)

Total vs `d0b95eca`: `+125/−22` (antes em `origin/pr/desenho-cache`: `+124/−22` em 2 commits, sendo o 2º marcado "Não testado").

## Provas finais (em `67d00bf5` vs `d0b95eca`)

Todas as provas abaixo rodaram em Chrome 159.0.8154.113 headless `software` (Skia CPU / SwiftShader, determinístico) com controle negativo (erro ou pixel plantado de 1 bit) verificado em cada superfície/suíte:

| Prova / superfície | Rodados | Iguais | Controle plantado acusado | Arquivo |
|---|---:|---:|---|---|
| Imagem `v297/desenho-cache-2` — `lista` (dpr 1 e 2) | 8 + 8 | 8 + 8 | Sim (ambos) | `prova-imagem-sw-dpr1.json`, `prova-imagem-sw-dpr2.json` |
| Imagem `v297/desenho-cache-2` — `miniaturas` (dpr 1 e 2) | 68 + 68 | 68 + 68 | Sim (ambos) | idem |
| Imagem `v297/desenho-cache-2` — `editor` (dpr 1 e 2) | 12 + 12 | 12 + 12 | Sim (ambos) | idem |
| Imagem `v297/desenho-cache-2` — `testar2d` (dpr 1 e 2) | 20 + 20 | 20 + 20 | Sim (ambos) | idem |
| Imagem `v297/desenho-cache-2` — `testar3d` (dpr 1 e 2) | 59 + 59 | 59 + 59 | Sim (ambos) | idem |
| Invalidação de miniaturas (editar, trocar tema, renomear, importar, apagar e recriar mesmo ID) | 11 etapas | 11 | Sim (`temas_depois_editar` e `apos_editar` acusados no mutante cego) | `prova-miniaturas.json` |
| Limite de memória das miniaturas (1.000 segs, 64 entradas, 4M px, LRU `0×0`, `esquecerDesenhosProntos`) | 1 suíte (0 falhas) | Passou | Sim (5 violações acusadas no mutante sem limite) | `prova-limite-miniaturas.json` |
| Mescla `v297/desenho-cache-2` + `origin/pr/miniatura-cache` (`cb59bd45`) | `merge-tree` `249d3b88` | 0 conflitos | — | `prova-mescla-sw-dpr1.json`, `prova-mescla-sw-dpr2.json` |
| Imagem da mescla — 5 superfícies (dpr 1 e 2) | 167 + 167 | 167 + 167 | Sim (5/5 superfícies em ambos) | idem |

## O que não ficou provado

- Paridade bit a bit em GPU (D3D11 / RTX 5090) no `editor`, `testar2d` e `testar3d`: mesmo `d0b95eca` contra si próprio (`base vs base`) varia 5–21 pixels (`maxD = 2`) no antialiasing 3D de hardware (na GPU, `lista` 8/8 e `miniaturas` 68/68 empataram com 0 diferenças). A paridade bit a bit foi fechada em `software` (dpr 1 e dpr 2), seguindo o protocolo das provas oficiais da bancada.
- Comportamento de `atlasPorZoom` em zoom contínuo interpolado onde o float `z` não se repete (só acerta com `z` exato; validado o caso de alternar dois zooms fixos).
- Teste interativo humano em navegador com janela/OBS e medição em outra máquina/GPU (ex.: integrada ou sem placa).

## Roteiros

- `variantes.mjs`: reconstrói cada parte isolada a partir de `d0b95eca` e valida fidelidade byte a byte contra `origin/pr/desenho-cache`.
- `comum.mjs`: servidor local COOP/COEP, Chrome headless `BelowNormal` com checagem CDP, guarda de janela de silêncio e carga alheia (descontando árvore própria).
- `medir.mjs`: medição retomável A B B A + A/A para `texturas` e `atlas`.
- `provar-imagem.mjs`: paridade pixel a pixel nas 5 superfícies (lista, miniaturas, editor, Testar 2D, Testar 3D + 8 temas) com controle de 1 bit plantado por superfície; aceita `--mescla refA,refB`.
- `provar-miniaturas.mjs`: invalidação após editar, trocar tema, renomear, importar e apagar/recriar com o mesmo ID, com mutante de cache cego acusado.
- `provar-limite-miniaturas.mjs`: limites (1.000 segmentos, 64 entradas, 4.000.000 px, LRU, zeragem `0×0` e `esquecerDesenhosProntos`), com mutante sem limite acusado.
- `resumir.mjs`: consolida todos os `.jsonl` e `.json` em `dados/`.
