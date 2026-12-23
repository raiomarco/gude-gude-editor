# F143 · A corrida anda com a grade fina pela metade

**Física: passou, sem nenhuma diferença. Entrega parcial: o tempo em Node foi interrompido na tomada 60 de 63 e nada foi rodado no navegador.** (22/12/2026, buck, Apple M5 Max, Node 26.15.1)

Candidata `v297/grade-vazia` 3d067854 (+26/−30), sobre `pr/grade-adiada` 48c5c539. Comparação com d0b95eca (v2.97).

## Quem lê a grade (linhas de `fisica.js` em 3d067854)

| Consumidor | Com 0 | Com `null` | Pela metade |
|---|---|---|---|
| Zona e força, antes do passo (1560, 1571); vale para setas, roleta, funil e largada | `zi = -1`: `direcaoNoPonto`, a conta exata | igual a 0 | célula pronta dá a mesma zona e a mesma `direcaoDaZona` |
| Piso, depois do passo (1882) | não confirmado: `emCimaDoPiso` | igual a 0 | célula pronta só diz «tem piso» |
| Fora da caixa / sem bloco guardado (`-2` / `-1`) | não lê a célula; `c.vazio` já nasce certo | conta exata | igual à grade cheia: o índice dos blocos nasce inteiro |
| Atalhos de parede, turbo, bumper, caixa e canhão (`atalhosValidosNoPasso`, 616) | — | `atalhos: null` = máscara 0: consulta tudo | seguem `null` até a marcação acabar; entram de uma vez |
| Bumper, choque no ar, pouso, desenho | não leem a grade | — | — |
| `refazerCelulas` (658) | 0 é o estado de espera da própria queda | não roda | só existe depois de `derrubarBlocos`, que completa a grade |
| `derrubarBlocos` (2284) | célula 0 não entra na fila | pula | completa antes de copiar. Sem isso o resultado também é igual (modo `nunca`), mas a cópia nunca mais seria preenchida |
| `largar`, `lugaresNoCheckpoint`, portais, pás rápidas, funil | não leem a grade | — | — |

Não achei lugar em que 0 signifique outra coisa.

## Física

| Prova | Resultado | Dados |
|---|---|---|
| Base contra a referência | 57/57 | `dados/fisica.tsv`, `base` |
| Grade `null` | 57/57 | `nula` |
| Grade nunca preenchida, nem na queda | 57/57, e 57/57 no commit final (118.648 passos cada) | `nunca`, `f-nunca` |
| Grade síncrona | 57/57, e 57/57 no final | `cheia`, `f-cheia` |
| Fatias sorteadas, passo 1 (sementes 1–20) | 1.140/1.140 | `s1`–`s20` |
| Fatias sorteadas, commit final (sementes 21–40) | 1.140/1.140; 653 casos andaram com a grade parcial (419.286 passos) e 237 quedas a pegaram incompleta | `f21`–`f40`, `dados/fisica-contas.tsv` |
| Checkpoint, Recomeçar, duas simulações, queda e canhões, a cada passo | 44/44 (22 pistas × 2 sementes): 165.480 passos, 70.843 com grade parcial, 75 Recomeçar com ela pela metade, 3.631 voos | `dados/ciclos-final.jsonl` |
| Erro plantado: zona vizinha em 1 a cada 97 células | acusado em 31 de 57 casos e em 4 de 4 ciclos | `mut-zona`, `dados/ciclos-mutante.jsonl` |
| Erro plantado: piso confirmado na borda | acusado em 18 de 57 | `mut-piso` |

`fisica.js` do passo 1 e do commit final são o mesmo arquivo (SHA-1 efcdad9c), então o passo 2 repete a prova com outras sementes. Nos casos com queda, o conteúdo da própria grade fica fora da comparação onde ele é diferente de propósito (`bancada-2.97.patch`); todo o resto entra.

## Tempo em Node (dimensionamento, não é medida final)

Largada com 200 bolinhas, de `criarMundo` ao fim do primeiro passo, mediana de 7 trios (`dados/tempo-abrir.jsonl`), carga residual das provas:

| Pista | Síncrona A / A′ | Adiada | Diferença [faixa] | \|A−A′\| mediana, máx |
|---|---|---|---|---|
| Maratona (é a `cima4`) | 195 / 189 ms | 75 ms | −118 [−209..−111] | 9, 171 |
| Tudo Caro | 213 / 205 ms | 81 ms | −128 [−141..−121] | 7, 21 |
| Longa | 231 / 231 ms | 70 ms | −161 [−226..−150] | 7, 70 |

A grade enche em 31 a 34 fatias de 4 ms (123 a 159 ms no total). A maior fatia levou 10,8 ms: uma linha de blocos não é interrompida no meio.

Custo por passo em ms, 180 passos, rodada 2 (`dados/rodada2-passos-*.jsonl`, load1 de 17 a 29 por outros programas; 6 ou 7 tomadas):

| Pista | Bolinhas | Cheia | Meia | Vazia | Vazia − cheia [faixa] | A/A máx | Passos até empatar |
|---|---|---|---|---|---|---|---|
| Maratona | 200 | 0,49 | 0,58 | 0,63 | 0,12 [0,09..0,14] | 0,02 | ~980 |
| Maratona | 1.000 | 1,94 | 2,31 | 2,46 | 0,52 [0,37..0,57] | 0,05 | ~230 |
| Maratona | 2.000 | 4,94 | 5,53 | 5,90 | 0,91 [0,88..1,08] | 0,12 | ~130 |
| Tudo Caro | 200 | 0,56 | 0,62 | 0,66 | 0,09 [0,09..0,12] | 0,02 | ~1.420 |
| Tudo Caro | 1.000 | 2,22 | 2,52 | 2,63 | 0,41 [0,37..0,42] | 0,04 | ~310 |
| Tudo Caro | 2.000 | 5,35 | 5,85 | 6,16 | 0,80 [0,61..0,85] | 0,08 | ~160 |
| Longa | 200 | 0,37 | 0,41 | 0,44 | 0,06 [0,05..0,08] | 0,01 | ~2.680 |
| Longa | 1.000 | 1,51 | 1,66 | 1,77 | 0,27 [0,25..0,36] | 0,03 | ~600 |
| Longa | 2.000 | 4,01 | 4,34 | 4,59 | 0,56 [0,41..0,65] | 0,10 | ~290 |

«Passos até empatar» = espera poupada na largada ÷ custo extra por passo, se a grade ficasse vazia. Ela enche em ~34 quadros. O Testar aceita até 1.000 bolinhas. A rodada 1 (`rodada1-*`) teve load1 de até 116 e não serve para conclusão.

## Efeito na página (lido no código, não testado)

- Troca de simulação, Recomeçar e sair: a fatia confere `teste.sim !== sim` e para. O próximo mundo da mesma pista continua de onde a grade parou.
- Pausa: a grade continua enchendo.
- As fatias ficam fora de `medirLentidao`, que só mede os passos. Num PC lento, o quadro ganha a fatia de 4 ms e o passo mais caro ao mesmo tempo.
- Worker (`pr/worker-testar`): 1 conflito em `externo.js`, no mesmo trecho em que `pr/grade-adiada` já conflita. O Worker chama a física sem `adiarCelulas` e continua com a grade inteira; na página, `montarSimulacaoDoTeste` passaria `{ ...opcoes, adiarCelulas: true }`.
- Mescla (`dados/mescla.tsv`): 31 ramos `pr/*` limpos e 20 com conflito, os mesmos 20 que já conflitam com `pr/grade-adiada`.

## O que falta

`preparar.sh` monta tudo em `/tmp/gude-f143` (não foi executado ainda). Memória não foi medida em nenhuma prova.

1. Tempo por passo em máquina quieta: `bash medir.sh passos`, depois `node resumo.mjs`. 3 processos, 2 min 15 s no buck, 5 min 19 s de CPU.
2. Largada em máquina quieta: `bash medir.sh abrir`. 1 processo, 25 s no buck.
3. No navegador (arc): do clique ao primeiro quadro no Início e no checkpoint, quadros longos no primeiro segundo, com 200 e 1.000 bolinhas e CPU 4× mais lenta; imagem. Não há roteiro aqui.
4. Só se quiser repetir a física: `bash final.sh 14` (57 casos × 22 modos + ciclos; ~8 min com 14 processos) ou `bash ciclos.sh 10` (2 min 42 s com 10 processos, 16 min de CPU).
