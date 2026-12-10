# F92 · Índice de pisos nos avisos de choque do editor

| Versão | Ref no fork | Candidata | Base |
| --- | --- | --- | --- |
| v2.9 | `v29/avisos-indice` | `706a8ba1de7d0f6495cc632689fe8236da578db8` | `a174470` |
| Otimizada | `fix/otimizado-avisos-indice` | `bcaaab60377db9c35a5c678b5153025089bd77d8` | `fbe8957` |

Cada candidata toca apenas `editor.js` (+38/−1). A primeira análise com choque, pelo menos 4 canhões e 48 pisos, monta uma grade de células de 256 px. A caixa de cada piso cobre suas células. A consulta usa o mesmo `dentroDoPoligono`. Uma caixa que ocupa mais de 256 células ou excede a faixa de coordenadas da grade faz a análise usar a busca direta. [Sintaxe e arquivos de física](evidencias/sintaxe.tsv) · [Merge-tree](evidencias/merge-tree.log)

A rodada de retomada grava as evidências na worktree. O Chromium Headless Shell roda em escopo de 4 GiB com `--use-gl=disabled`. Cada tomada confere por CDP o renderer e a rasterização, composição e Canvas 2D por software.

## Reprodução

A partir do checkout da auditoria, prepare uma pasta vazia com nome `/tmp/gude-f92-*`.

```bash
pasta=/tmp/gude-f92-repro
r="$PWD/bancada/f92-avisos-indice/roteiros"
"$r/preparar.sh" "$pasta"
"$r/preparar-f85.sh" "$pasta"
```

Para uma etapa, use `systemd-run --user --unit=gude-f92-repro-ETAPA --collect --working-directory="$PWD" "$r/carga.sh" ETAPA Descrição "$r/ROTEIRO" "$pasta" ARGUMENTOS`. Aguarde a etapa liberar a carga antes da próxima.

| Etapa | Roteiro | Argumentos após a pasta |
| --- | --- | --- |
| Física | `fisica.sh` | |
| Avisos | `rodar-node.sh` | `prova` |
| Guarda | `rodar-node.sh` | `limiar` |
| Editor RGBA | `rodar-editor.sh` | `pixels` |
| Node | `rodar-node.sh` | `ganho` |
| Latência do quadro de arrasto | `rodar-editor.sh` | `ganho` |
| Seis cortes F85 | `seis-cortes.sh` | Par `ab`/ `cd`, custo `2`/ `9`, Worker `0`/ `1` |

A fita de editor usa o arrasto com Shift dos spikes de montagem e de setas. Abre a pista, seleciona um canhão com aviso, arrasta a peça por posições conhecidas e solta. A comparação verifica a câmera e a transformação efetivas, o estado da peça, os avisos e o hash SHA-256 dos bytes RGBA do Canvas. A prova fixa o custo de encontros em 2 e 9 ms e roda em DPR 1 e 2. A medida de latência usa DPR 1, CPU 4× e registra separadamente o tempo até sincronizar o Canvas, só nos quadros que recalculam avisos.

O F85 usa Maratona e Tudo Caro, a 2 e 9 ms, em DPR 1 e 2. A base v2.9 original roda sem Worker. Para a fatia v2.9 com Worker, a base é `5595e94` e a candidata é a árvore de `git merge-tree 5595e94 706a8ba`. Essa versão do Worker tem a operação de corte que a A4 removeu. O ramo otimizado roda com seu Worker integrado.

F92 janela pendente da placa
