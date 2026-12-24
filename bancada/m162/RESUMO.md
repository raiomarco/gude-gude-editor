# M162: resultado das duas medidas

24/12/2026, em três partes: 7h30 às 8h35, 8h56 às 10h51 e 10h52 às 11h14 (Brasília). A regra é a do `README.md`, em commit antes de qualquer número, e não mudou entre as partes. As tabelas saem de `node bancada/m162/contas.mjs`.

**As duas medidas terminaram, com 8 de 8 rodadas em todas as células, e não há PIORA em nenhuma célula de candidata.**

- **Setas (F145):** GANHO na primeira vez e na repetição, na maratona, na tudo-caro e na longa, a 4×. A lista de setas saiu igual nos dois lados.
- **Puxar da biblioteca (F146):** GANHO no tempo do evento com as três peças, na cima1, na tudo-caro e na canhoes-198 a 4× e na tudo-caro a 1×. O estado final saiu igual.
- **Sem ganho:** entre quadros na cima1, que já desenhava a 60 por segundo; P95 e pior vão com o Canhão. Na canhoes-198 eles foram de 270,8 para 279,2 ms, dentro do ruído (16,7).
- **Encontros:** diferentes em 1 de 8 rodadas na tudo-caro a 1× com o Turbo solto; a regra só tira a conclusão a partir de 2.

## Controles

- **Base contra base:** nenhum GANHO e nenhuma PIORA (puxar na cima1, setas na tudo-caro; 8 rodadas cada). Não precisou de repetição.
- **5 ms plantados:** acusados nas três peças (+9,8 ms por evento, com duas montagens) e nas setas (+6,6 na primeira vez, +6,1 na repetição). 2 rodadas cada.
- **Alcance:** os controles não cobriram todas as pistas. O tempo não deu.

## Máquina

- Apple M5 Max, 18 processadores, 128 GB, na tomada; macOS 27.3; Node 26.15.1.
- Chrome 159.0.8154.6 sem janela (headless shell), na prioridade normal (`nice` 0).
- Placa ligada: ANGLE Metal, Apple M5 Max. O `chrome://gpu` não abre sem janela (`ERR_FAILED`); o mesmo estado foi lido por `SystemInfo.getInfo`: canvas 2D, composição e rasterização `enabled`, Skia Graphite ligado.
- Carga: a máquina esteve ocupada por processos de outros (Spotlight, OrbStack, `tsgolint`, testes em Python e bun). O load1 foi de 6 a 19 na medida de puxar. Mais da metade das tomadas de puxar com a candidata caiu na trava de 25%.
- A CPU alheia é o total da máquina menos a árvore de processos do lote.

## Tabelas

«Rodadas a favor»: a candidata foi menor. «Acima do ruído»: a diferença passou do ruído. «Incompleta»: menos de 8 rodadas válidas, sem veredito.
Nos blocos `igual` e `atraso`, «candidata» é a própria base (com os 5 ms, no `atraso`).

### puxar-igual

| Célula | Métrica | Base | Candidata | Diferença (base − candidata) | Ruído | Rodadas a favor | Acima do ruído | Veredito |
|---|---|---|---|---|---|---|---|---|
| cima1 CPU 4x | reta: evento (ms) | 2,67 | 2,75 | 0,02 | 0,42 | 4/8 | 0/8 | sem ganho |
| cima1 CPU 4x | reta: montagens por movimento | 2,00 | 2,00 | 0,00 | 0,00 | 0/8 | 0/8 | sem ganho |
| cima1 CPU 4x | reta: entre quadros, mediana (ms) | 16,66 | 16,66 | 0,00 | 0,00 | 0/8 | 0/8 | sem ganho |
| cima1 CPU 4x | reta: entre quadros, P95 (ms) | 16,67 | 16,67 | 0,00 | 0,00 | 0/8 | 0/8 | sem ganho |
| cima1 CPU 4x | reta: entre quadros, pior vão (ms) | 16,67 | 16,67 | 0,00 | 0,00 | 1/8 | 1/8 | sem ganho |
| cima1 CPU 4x | turbo_solto: evento (ms) | 1,79 | 1,82 | -0,03 | 0,30 | 4/8 | 2/8 | sem ganho |
| cima1 CPU 4x | turbo_solto: montagens por movimento | 2,00 | 2,00 | 0,00 | 0,00 | 0/8 | 0/8 | sem ganho |
| cima1 CPU 4x | turbo_solto: entre quadros, mediana (ms) | 16,66 | 16,66 | 0,00 | 0,00 | 0/8 | 0/8 | sem ganho |
| cima1 CPU 4x | turbo_solto: entre quadros, P95 (ms) | 16,67 | 16,67 | 0,00 | 0,00 | 0/8 | 0/8 | sem ganho |
| cima1 CPU 4x | turbo_solto: entre quadros, pior vão (ms) | 16,67 | 16,67 | 0,00 | 0,00 | 0/8 | 0/8 | sem ganho |
| cima1 CPU 4x | canhao: evento (ms) | 2,31 | 2,31 | 0,05 | 0,18 | 5/8 | 0/8 | sem ganho |
| cima1 CPU 4x | canhao: montagens por movimento | 2,00 | 2,00 | 0,00 | 0,00 | 0/8 | 0/8 | sem ganho |
| cima1 CPU 4x | canhao: entre quadros, mediana (ms) | 16,66 | 16,66 | 0,00 | 0,00 | 0/8 | 0/8 | sem ganho |
| cima1 CPU 4x | canhao: entre quadros, P95 (ms) | 16,67 | 16,67 | 0,00 | 0,00 | 0/8 | 0/8 | sem ganho |
| cima1 CPU 4x | canhao: entre quadros, pior vão (ms) | 16,67 | 16,67 | 0,00 | 0,00 | 0/8 | 0/8 | sem ganho |

Tomadas: 56, nas rodadas válidas 32. CPU alheia durante a tomada: mediana 16,30%, máxima 24,30%. Inválidas: 24 (CPU alheia acima de 25% durante; CPU alheia acima de 25% depois | CPU alheia acima de 25% durante | CPU alheia acima de 25% depois).
Movimentos seguidos sem quadro, máximo nas válidas: 1.

### puxar-atraso

| Célula | Métrica | Base | Candidata | Diferença (base − candidata) | Ruído | Rodadas a favor | Acima do ruído | Veredito |
|---|---|---|---|---|---|---|---|---|
| cima1 CPU 4x | reta: evento (ms) | 2,88 | 12,70 | -9,82 | 0,29 | 0/2 | 0/2 | PIORA |
| cima1 CPU 4x | reta: montagens por movimento | 2,00 | 2,00 | 0,00 | 0,00 | 0/2 | 0/2 | sem ganho |
| cima1 CPU 4x | reta: entre quadros, mediana (ms) | 16,66 | 16,66 | 0,00 | 0,00 | 0/2 | 0/2 | sem ganho |
| cima1 CPU 4x | reta: entre quadros, P95 (ms) | 16,67 | 16,67 | 0,00 | 0,00 | 0/2 | 0/2 | sem ganho |
| cima1 CPU 4x | reta: entre quadros, pior vão (ms) | 16,67 | 33,33 | -16,66 | 0,00 | 0/2 | 0/2 | PIORA |
| cima1 CPU 4x | turbo_solto: evento (ms) | 1,96 | 11,76 | -9,80 | 0,20 | 0/2 | 0/2 | PIORA |
| cima1 CPU 4x | turbo_solto: montagens por movimento | 2,00 | 2,00 | 0,00 | 0,00 | 0/2 | 0/2 | sem ganho |
| cima1 CPU 4x | turbo_solto: entre quadros, mediana (ms) | 16,66 | 16,66 | 0,00 | 0,00 | 0/2 | 0/2 | sem ganho |
| cima1 CPU 4x | turbo_solto: entre quadros, P95 (ms) | 16,67 | 16,67 | 0,00 | 0,00 | 0/2 | 0/2 | sem ganho |
| cima1 CPU 4x | turbo_solto: entre quadros, pior vão (ms) | 16,67 | 16,67 | 0,00 | 0,00 | 0/2 | 0/2 | sem ganho |
| cima1 CPU 4x | canhao: evento (ms) | 2,41 | 12,30 | -9,89 | 0,11 | 0/2 | 0/2 | PIORA |
| cima1 CPU 4x | canhao: montagens por movimento | 2,00 | 2,00 | 0,00 | 0,00 | 0/2 | 0/2 | sem ganho |
| cima1 CPU 4x | canhao: entre quadros, mediana (ms) | 16,66 | 16,66 | 0,00 | 0,00 | 0/2 | 0/2 | sem ganho |
| cima1 CPU 4x | canhao: entre quadros, P95 (ms) | 16,67 | 16,67 | 0,00 | 0,00 | 0/2 | 0/2 | sem ganho |
| cima1 CPU 4x | canhao: entre quadros, pior vão (ms) | 16,67 | 16,67 | 0,00 | 0,00 | 0/2 | 0/2 | sem ganho |

Tomadas: 22, nas rodadas válidas 8. CPU alheia durante a tomada: mediana 18,90%, máxima 24,60%. Inválidas: 14 (CPU alheia acima de 25% durante | CPU alheia acima de 25% durante; CPU alheia acima de 25% depois | CPU alheia acima de 25% depois).
Movimentos seguidos sem quadro, máximo nas válidas: 1.

### setas-igual

| Célula | Métrica | Base | Candidata | Diferença (base − candidata) | Ruído | Rodadas a favor | Acima do ruído | Veredito |
|---|---|---|---|---|---|---|---|---|
| tudo-caro CPU 4x | setas, primeira vez (ms) | 65,76 | 68,18 | -1,83 | 1,90 | 1/8 | 0/8 | sem ganho |
| tudo-caro CPU 4x | setas, repetição (ms) | 56,05 | 54,94 | 0,30 | 1,25 | 5/8 | 2/8 | sem ganho |

Tomadas: 42, nas rodadas válidas 32. CPU alheia durante a tomada: mediana 9,90%, máxima 21,30%. Inválidas: 10 (CPU alheia acima de 25% depois | CPU alheia acima de 25% durante; CPU alheia acima de 25% depois | CPU alheia acima de 25% durante).

### setas-atraso

| Célula | Métrica | Base | Candidata | Diferença (base − candidata) | Ruído | Rodadas a favor | Acima do ruído | Veredito |
|---|---|---|---|---|---|---|---|---|
| tudo-caro CPU 4x | setas, primeira vez (ms) | 65,88 | 72,44 | -6,56 | 4,11 | 0/2 | 0/2 | PIORA |
| tudo-caro CPU 4x | setas, repetição (ms) | 56,97 | 63,09 | -6,13 | 2,13 | 0/2 | 0/2 | PIORA |

Tomadas: 16, nas rodadas válidas 8. CPU alheia durante a tomada: mediana 14,80%, máxima 22,40%. Inválidas: 8 (CPU alheia acima de 25% durante | CPU alheia acima de 25% durante; CPU alheia acima de 25% depois | CPU alheia acima de 25% depois).

### puxar

| Célula | Métrica | Base | Candidata | Diferença (base − candidata) | Ruído | Rodadas a favor | Acima do ruído | Veredito |
|---|---|---|---|---|---|---|---|---|
| tudo-caro CPU 4x | reta: evento (ms) | 66,81 | 36,37 | 30,77 | 2,50 | 8/8 | 8/8 | GANHO |
| tudo-caro CPU 4x | reta: montagens por movimento | 2,00 | 1,00 | 1,00 | 0,00 | 8/8 | 8/8 | GANHO |
| tudo-caro CPU 4x | reta: entre quadros, mediana (ms) | 100,00 | 66,67 | 33,33 | 0,00 | 8/8 | 8/8 | GANHO |
| tudo-caro CPU 4x | reta: entre quadros, P95 (ms) | 116,67 | 83,33 | 33,33 | 0,00 | 8/8 | 8/8 | GANHO |
| tudo-caro CPU 4x | reta: entre quadros, pior vão (ms) | 120,83 | 91,66 | 33,33 | 0,00 | 8/8 | 8/8 | GANHO |
| tudo-caro CPU 4x | turbo_solto: evento (ms) | 66,99 | 33,49 | 33,62 | 3,38 | 8/8 | 8/8 | GANHO |
| tudo-caro CPU 4x | turbo_solto: montagens por movimento | 2,00 | 1,00 | 1,00 | 0,00 | 8/8 | 8/8 | GANHO |
| tudo-caro CPU 4x | turbo_solto: entre quadros, mediana (ms) | 100,00 | 66,67 | 33,33 | 0,00 | 8/8 | 8/8 | GANHO |
| tudo-caro CPU 4x | turbo_solto: entre quadros, P95 (ms) | 116,67 | 83,33 | 33,33 | 0,01 | 8/8 | 8/8 | GANHO |
| tudo-caro CPU 4x | turbo_solto: entre quadros, pior vão (ms) | 125,00 | 91,66 | 33,33 | 0,01 | 8/8 | 8/8 | GANHO |
| tudo-caro CPU 4x | canhao: evento (ms) | 69,83 | 45,96 | 23,99 | 3,18 | 8/8 | 8/8 | GANHO |
| tudo-caro CPU 4x | canhao: montagens por movimento | 2,00 | 1,40 | 0,60 | 0,00 | 8/8 | 8/8 | GANHO |
| tudo-caro CPU 4x | canhao: entre quadros, mediana (ms) | 108,33 | 83,33 | 25,00 | 16,66 | 8/8 | 8/8 | GANHO |
| tudo-caro CPU 4x | canhao: entre quadros, P95 (ms) | 125,00 | 116,67 | 12,50 | 16,66 | 6/8 | 3/8 | sem ganho |
| tudo-caro CPU 4x | canhao: entre quadros, pior vão (ms) | 133,33 | 125,00 | 8,33 | 16,66 | 6/8 | 2/8 | sem ganho |
| cima1 CPU 4x | reta: evento (ms) | 2,76 | 1,87 | 1,07 | 0,21 | 8/8 | 8/8 | GANHO |
| cima1 CPU 4x | reta: montagens por movimento | 2,00 | 1,00 | 1,00 | 0,00 | 8/8 | 8/8 | GANHO |
| cima1 CPU 4x | reta: entre quadros, mediana (ms) | 16,66 | 16,66 | 0,00 | 0,00 | 0/8 | 0/8 | sem ganho |
| cima1 CPU 4x | reta: entre quadros, P95 (ms) | 16,67 | 16,67 | 0,00 | 0,00 | 0/8 | 0/8 | sem ganho |
| cima1 CPU 4x | reta: entre quadros, pior vão (ms) | 25,00 | 16,67 | 8,33 | 8,33 | 5/8 | 1/8 | sem ganho |
| cima1 CPU 4x | turbo_solto: evento (ms) | 1,91 | 1,33 | 0,53 | 0,20 | 8/8 | 8/8 | GANHO |
| cima1 CPU 4x | turbo_solto: montagens por movimento | 2,00 | 1,00 | 1,00 | 0,00 | 8/8 | 8/8 | GANHO |
| cima1 CPU 4x | turbo_solto: entre quadros, mediana (ms) | 16,66 | 16,66 | 0,00 | 0,00 | 0/8 | 0/8 | sem ganho |
| cima1 CPU 4x | turbo_solto: entre quadros, P95 (ms) | 16,67 | 16,67 | 0,00 | 0,00 | 0/8 | 0/8 | sem ganho |
| cima1 CPU 4x | turbo_solto: entre quadros, pior vão (ms) | 16,67 | 16,67 | 0,00 | 0,00 | 0/8 | 0/8 | sem ganho |
| cima1 CPU 4x | canhao: evento (ms) | 2,51 | 1,73 | 0,81 | 0,30 | 8/8 | 8/8 | GANHO |
| cima1 CPU 4x | canhao: montagens por movimento | 2,00 | 1,13 | 0,87 | 0,00 | 8/8 | 8/8 | GANHO |
| cima1 CPU 4x | canhao: entre quadros, mediana (ms) | 16,66 | 16,66 | 0,00 | 0,00 | 0/8 | 0/8 | sem ganho |
| cima1 CPU 4x | canhao: entre quadros, P95 (ms) | 16,67 | 16,67 | 0,00 | 0,00 | 0/8 | 0/8 | sem ganho |
| cima1 CPU 4x | canhao: entre quadros, pior vão (ms) | 16,67 | 16,67 | 0,00 | 0,00 | 0/8 | 0/8 | sem ganho |
| canhoes-198 CPU 4x | reta: evento (ms) | 197,68 | 117,34 | 79,46 | 6,46 | 8/8 | 8/8 | GANHO |
| canhoes-198 CPU 4x | reta: montagens por movimento | 2,00 | 1,00 | 1,00 | 0,00 | 8/8 | 8/8 | GANHO |
| canhoes-198 CPU 4x | reta: entre quadros, mediana (ms) | 214,58 | 133,33 | 77,08 | 8,33 | 8/8 | 8/8 | GANHO |
| canhoes-198 CPU 4x | reta: entre quadros, P95 (ms) | 270,83 | 150,00 | 116,66 | 8,33 | 8/8 | 8/8 | GANHO |
| canhoes-198 CPU 4x | reta: entre quadros, pior vão (ms) | 270,83 | 150,00 | 116,66 | 8,33 | 8/8 | 8/8 | GANHO |
| canhoes-198 CPU 4x | turbo_solto: evento (ms) | 192,46 | 115,48 | 76,35 | 4,50 | 8/8 | 8/8 | GANHO |
| canhoes-198 CPU 4x | turbo_solto: montagens por movimento | 2,00 | 1,00 | 1,00 | 0,00 | 8/8 | 8/8 | GANHO |
| canhoes-198 CPU 4x | turbo_solto: entre quadros, mediana (ms) | 212,49 | 133,33 | 79,16 | 0,01 | 8/8 | 8/8 | GANHO |
| canhoes-198 CPU 4x | turbo_solto: entre quadros, P95 (ms) | 229,16 | 150,00 | 79,16 | 16,66 | 8/8 | 8/8 | GANHO |
| canhoes-198 CPU 4x | turbo_solto: entre quadros, pior vão (ms) | 229,16 | 150,00 | 79,16 | 16,66 | 8/8 | 8/8 | GANHO |
| canhoes-198 CPU 4x | canhao: evento (ms) | 198,13 | 119,10 | 76,22 | 10,14 | 8/8 | 8/8 | GANHO |
| canhoes-198 CPU 4x | canhao: montagens por movimento | 2,00 | 1,25 | 0,75 | 0,00 | 8/8 | 8/8 | GANHO |
| canhoes-198 CPU 4x | canhao: entre quadros, mediana (ms) | 216,66 | 137,50 | 77,08 | 4,17 | 8/8 | 8/8 | GANHO |
| canhoes-198 CPU 4x | canhao: entre quadros, P95 (ms) | 270,82 | 279,16 | -12,50 | 16,66 | 2/8 | 0/8 | sem ganho |
| canhoes-198 CPU 4x | canhao: entre quadros, pior vão (ms) | 270,82 | 279,16 | -12,50 | 16,66 | 2/8 | 0/8 | sem ganho |
| tudo-caro CPU 1x | reta: evento (ms) | 15,69 | 7,85 | 7,78 | 0,21 | 8/8 | 8/8 | GANHO |
| tudo-caro CPU 1x | reta: montagens por movimento | 2,00 | 1,00 | 1,00 | 0,00 | 8/8 | 8/8 | GANHO |
| tudo-caro CPU 1x | reta: entre quadros, mediana (ms) | 16,67 | 16,66 | 0,01 | 0,00 | 8/8 | 8/8 | GANHO |
| tudo-caro CPU 1x | reta: entre quadros, P95 (ms) | 33,34 | 16,67 | 16,66 | 0,00 | 8/8 | 8/8 | GANHO |
| tudo-caro CPU 1x | reta: entre quadros, pior vão (ms) | 41,67 | 33,34 | 8,33 | 16,66 | 8/8 | 0/8 | sem ganho |
| tudo-caro CPU 1x | turbo_solto: evento (ms) | 18,87 | 9,59 | 9,07 | 0,33 | 8/8 | 8/8 | GANHO (encontros diferentes em 1) |
| tudo-caro CPU 1x | turbo_solto: montagens por movimento | 2,00 | 1,00 | 1,00 | 0,00 | 8/8 | 8/8 | GANHO (encontros diferentes em 1) |
| tudo-caro CPU 1x | turbo_solto: entre quadros, mediana (ms) | 33,33 | 16,66 | 16,66 | 0,00 | 8/8 | 8/8 | GANHO (encontros diferentes em 1) |
| tudo-caro CPU 1x | turbo_solto: entre quadros, P95 (ms) | 33,34 | 33,33 | 0,00 | 0,00 | 7/8 | 7/8 | GANHO (encontros diferentes em 1) |
| tudo-caro CPU 1x | turbo_solto: entre quadros, pior vão (ms) | 41,67 | 33,34 | 8,33 | 8,33 | 7/8 | 5/8 | sem ganho (encontros diferentes em 1) |
| tudo-caro CPU 1x | canhao: evento (ms) | 19,77 | 10,17 | 9,62 | 0,29 | 8/8 | 8/8 | GANHO |
| tudo-caro CPU 1x | canhao: montagens por movimento | 2,00 | 1,09 | 0,91 | 0,00 | 8/8 | 8/8 | GANHO |
| tudo-caro CPU 1x | canhao: entre quadros, mediana (ms) | 33,33 | 16,66 | 16,66 | 0,00 | 8/8 | 8/8 | GANHO |
| tudo-caro CPU 1x | canhao: entre quadros, P95 (ms) | 33,34 | 33,34 | 0,00 | 0,00 | 3/8 | 3/8 | sem ganho |
| tudo-caro CPU 1x | canhao: entre quadros, pior vão (ms) | 45,83 | 41,66 | 8,33 | 8,33 | 5/8 | 4/8 | sem ganho |

Tomadas: 319, nas rodadas válidas 128. CPU alheia durante a tomada: mediana 15,30%, máxima 24,80%. Inválidas: 184 (CPU alheia acima de 25% depois | CPU alheia acima de 25% durante; CPU alheia acima de 25% depois | CPU alheia acima de 25% durante).
Movimentos seguidos sem quadro, máximo nas válidas: 1.

### setas

| Célula | Métrica | Base | Candidata | Diferença (base − candidata) | Ruído | Rodadas a favor | Acima do ruído | Veredito |
|---|---|---|---|---|---|---|---|---|
| tudo-caro CPU 4x | setas, primeira vez (ms) | 66,79 | 15,89 | 49,95 | 3,28 | 8/8 | 8/8 | GANHO |
| tudo-caro CPU 4x | setas, repetição (ms) | 56,48 | 11,28 | 45,22 | 2,47 | 8/8 | 8/8 | GANHO |
| maratona CPU 4x | setas, primeira vez (ms) | 65,44 | 15,00 | 50,60 | 2,27 | 8/8 | 8/8 | GANHO |
| maratona CPU 4x | setas, repetição (ms) | 58,65 | 11,19 | 47,52 | 5,50 | 8/8 | 8/8 | GANHO |
| longa CPU 4x | setas, primeira vez (ms) | 68,44 | 15,16 | 54,22 | 3,22 | 8/8 | 8/8 | GANHO |
| longa CPU 4x | setas, repetição (ms) | 52,84 | 10,06 | 42,94 | 1,76 | 8/8 | 8/8 | GANHO |

Tomadas: 134, nas rodadas válidas 96. CPU alheia durante a tomada: mediana 14,00%, máxima 25,00%. Inválidas: 38 (CPU alheia acima de 25% depois | CPU alheia acima de 25% durante; CPU alheia acima de 25% depois | CPU alheia acima de 25% durante).
