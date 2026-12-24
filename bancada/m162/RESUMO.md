# M162: resultado das duas medidas

24/12/2026, das 7h30 às 8h35 (Brasília). Regra e método no `README.md`, em commit antes de qualquer número. As tabelas saem de `node bancada/m162/contas.mjs`.

**A medida de puxar não terminou.** Só 2 das 8 rodadas ficaram válidas na tudo-caro a 4×; cima1, canhoes-198 e tudo-caro a 1× não foram medidas com a candidata. Por isso não há veredito para a F146, só indício.

**A medida das setas terminou só na tudo-caro: GANHO nas duas métricas.** Primeira vez, de 66,8 para 15,9 ms; repetição, de 56,5 para 11,3 ms; 8 de 8 rodadas acima do ruído. A maratona ficou com 1 rodada e a longa não foi medida.

**PIORA: nenhuma nas setas.** Em puxar ainda não dá para dizer: com 2 rodadas, nenhuma métrica foi para o lado ruim.

A lista inteira de setas saiu igual nos dois lados (11.948 na tudo-caro, 9.624 na maratona).

## Controles

- **Base contra base:** nenhum GANHO e nenhuma PIORA (puxar na cima1, setas na tudo-caro; 8 rodadas cada). Não precisou de repetição.
- **5 ms plantados:** acusados nas três peças (+9,8 ms por evento, com duas montagens) e nas setas (+6,6 na primeira vez, +6,1 na repetição). 2 rodadas cada.
- **Alcance:** os controles não cobriram todas as pistas. O tempo não deu.

## Indício da F146 na tudo-caro a 4×

- Nas 40 tomadas, contando as descartadas, o evento dos dois lados não se sobrepõe na Reta nem no Turbo solto: Reta de 65 a 74 ms na base e de 32 a 39 na candidata; Turbo solto de 65 a 94 e de 32 a 38.
- No Canhão também não: de 66 a 121 ms na base e de 36 a 63 na candidata, com 1,29 montagem por movimento nas válidas, e não 1.
- As descartadas não entram na tabela nem na regra. Servem só para dizer que o sentido se repetiu.
- Nunca houve mais de 1 movimento seguido sem quadro. O defeito de envio do n146 não apareceu.
- Encontros: `nunca` nos dois lados, em todas as tomadas. O estado final foi igual.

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
| tudo-caro CPU 4x | reta: evento (ms) | 66,84 | 35,88 | 30,96 | 2,50 | 2/2 | 2/2 | incompleta |
| tudo-caro CPU 4x | reta: montagens por movimento | 2,00 | 1,00 | 1,00 | 0,00 | 2/2 | 2/2 | incompleta |
| tudo-caro CPU 4x | reta: entre quadros, mediana (ms) | 104,16 | 68,75 | 35,41 | 8,33 | 2/2 | 2/2 | incompleta |
| tudo-caro CPU 4x | reta: entre quadros, P95 (ms) | 116,67 | 83,33 | 33,33 | 0,00 | 2/2 | 2/2 | incompleta |
| tudo-caro CPU 4x | reta: entre quadros, pior vão (ms) | 120,83 | 87,50 | 33,33 | 8,33 | 2/2 | 2/2 | incompleta |
| tudo-caro CPU 4x | turbo_solto: evento (ms) | 66,82 | 33,75 | 33,08 | 2,90 | 2/2 | 2/2 | incompleta |
| tudo-caro CPU 4x | turbo_solto: montagens por movimento | 2,00 | 1,00 | 1,00 | 0,00 | 2/2 | 2/2 | incompleta |
| tudo-caro CPU 4x | turbo_solto: entre quadros, mediana (ms) | 100,00 | 66,67 | 33,33 | 0,00 | 2/2 | 2/2 | incompleta |
| tudo-caro CPU 4x | turbo_solto: entre quadros, P95 (ms) | 116,67 | 83,33 | 33,33 | 0,00 | 2/2 | 2/2 | incompleta |
| tudo-caro CPU 4x | turbo_solto: entre quadros, pior vão (ms) | 120,83 | 87,50 | 33,33 | 8,33 | 2/2 | 2/2 | incompleta |
| tudo-caro CPU 4x | canhao: evento (ms) | 68,97 | 40,75 | 28,22 | 3,89 | 2/2 | 2/2 | incompleta |
| tudo-caro CPU 4x | canhao: montagens por movimento | 2,00 | 1,29 | 0,71 | 0,00 | 2/2 | 2/2 | incompleta |
| tudo-caro CPU 4x | canhao: entre quadros, mediana (ms) | 108,33 | 79,16 | 29,17 | 16,66 | 2/2 | 2/2 | incompleta |
| tudo-caro CPU 4x | canhao: entre quadros, P95 (ms) | 129,16 | 112,50 | 16,66 | 8,33 | 2/2 | 2/2 | incompleta |
| tudo-caro CPU 4x | canhao: entre quadros, pior vão (ms) | 133,33 | 125,00 | 8,33 | 16,66 | 2/2 | 1/2 | incompleta |

Tomadas: 40, nas rodadas válidas 8. CPU alheia durante a tomada: mediana 21,80%, máxima 24,80%. Inválidas: 29 (CPU alheia acima de 25% depois | CPU alheia acima de 25% durante; CPU alheia acima de 25% depois | CPU alheia acima de 25% durante).
Movimentos seguidos sem quadro, máximo nas válidas: 1.

### setas

| Célula | Métrica | Base | Candidata | Diferença (base − candidata) | Ruído | Rodadas a favor | Acima do ruído | Veredito |
|---|---|---|---|---|---|---|---|---|
| tudo-caro CPU 4x | setas, primeira vez (ms) | 66,79 | 15,89 | 49,95 | 3,28 | 8/8 | 8/8 | GANHO |
| tudo-caro CPU 4x | setas, repetição (ms) | 56,48 | 11,28 | 45,22 | 2,47 | 8/8 | 8/8 | GANHO |
| maratona CPU 4x | setas, primeira vez (ms) | 64,90 | 14,40 | 50,50 | 1,35 | 1/1 | 1/1 | incompleta |
| maratona CPU 4x | setas, repetição (ms) | 57,25 | 10,75 | 46,49 | 0,16 | 1/1 | 1/1 | incompleta |

Tomadas: 58, nas rodadas válidas 36. CPU alheia durante a tomada: mediana 15,20%, máxima 22,60%. Inválidas: 22 (CPU alheia acima de 25% depois | CPU alheia acima de 25% durante; CPU alheia acima de 25% depois | CPU alheia acima de 25% durante).
