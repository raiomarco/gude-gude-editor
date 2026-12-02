# Bancada de desempenho (fork do raiomarco)

Roda o motor da corrida do editor (`fisica.js`, Rapier 2D 0.14) sem tela, em Node 22, nas 4 pistas oficiais.

```
node bancada/bench.mjs <pasta-do-repo> [pistas] [bolinhas] [segundos]
node bancada/bench.mjs . cima1,cima2,cima3,cima4 200,1000 60
```

Cada linha sai em JSON: ms por passo (média, p50, p95, p99, máx), passos acima de 16,7 ms e a `assinatura()` final.

**Regra de ouro:** toda otimização tem de dar a MESMA assinatura do original (mesma pista, mesma semente 123456789, mesmo número de passos). A física é aprovada pelo Felps e não pode mudar.

Perfil de CPU: `node --cpu-prof --cpu-prof-dir=prof bancada/bench.mjs . cima4 1000 20 && node bancada/top.mjs` (rodar de dentro da pasta onde está `prof/`).

## Linha de base (02/12/2026, container de 2 vCPU, Node 22, commit c0bf620)

| pista | bolinhas | ms/passo médio | p95 | p99 | passos > 16,7 ms | assinatura |
|---|---|---|---|---|---|---|
| cima1 | 200 | 0,94 | 1,83 | 3,36 | 0 | a9dbddff |
| cima1 | 1000 | 5,25 | 7,68 | 9,63 | 0 | 882d530b |
| cima2 | 200 | 0,94 | 1,75 | 2,56 | 1 | c27f23de |
| cima2 | 1000 | 5,29 | 8,26 | 10,32 | 1 | 5d50e853 |
| cima3 | 200 | 1,37 | 2,18 | 4,10 | 1 | 383d19ec |
| cima3 | 1000 | 7,23 | 10,28 | 12,95 | 6 | 09d81ae1 |
| cima4 | 200 | 2,91 | 4,51 | 7,36 | 6 | 1638a67c |
| cima4 | 1000 | 13,88 | 18,64 | 31,74 | 307 | 4540ee44 |

60 s de corrida (3600 passos) depois da largada. Orçamento: 16,7 ms por quadro para física + desenho; o laço do editor faz até 4 passos por quadro quando atrasa, e acima disso a corrida fica em câmera lenta.

## Perfil (cima4, 1000 bolinhas, 20 s)

- 42% em JS do jogo (`fisica.js`): `distanciaAoSegmento` 14%, `dentroDoPoligono` 8%, `varrerPasRapidas` 5%, `passo` 4%
- 21% na cola JS do Rapier (wasm-bindgen): `__wrap` 15%, `__destroy_into_raw` 5% — objetos criados a cada `translation()`/`linvel()`/`rotation()` por bolinha por passo
- 7% coletor de lixo (consequência do item acima)
- só ~28% é a física em WASM de verdade

## F3 geometria (02/12/2026)

Em `cima4` com 1.000 bolinhas, o perfil de 20 s conta a montagem junto com a corrida.
Na base `c482f3f`, todas as amostras de `distanciaAoSegmento` nesse perfil vieram de
`montarCelulas`. A grade fina já evita quase todas as chamadas durante o passo.

| Contagem instrumentada em `cima4` / 1.000, 3.600 passos | Base | F3 |
|---|---:|---:|
| `distanciaAoSegmento` na montagem | 140.406.040 | 8.701.831 |
| `distanciaAoSegmento` no passo, beirada do piso | 23.084 (6,41/passo) | 23.084 (6,41/passo) |
| `distanciaAoSegmento` no passo, zona mais perto | 0 | 0 |
| Leituras de `translation()` na varredura das pás | 74.092.095 | 3.533.769 |
| `Math.hypot` na varredura das pás | 74.092.095 | 170.702 |
| Deslocamentos pelas pás | 5.574 | 5.574 |

A montagem reaproveita os cruzamentos do raio e os segmentos candidatos por linha.
A varredura reaproveita a posição entre roletas e relê o Rapier após um acerto.
O primeiro laço de `passo` reaproveita um objeto para a direção da força.

Medição no surge, i9-13980HX, Node v26.13.1, `taskset -c 0`. São cinco pares
base/F3 intercalados por caso, cada lado em um processo novo. `bench.mjs`
mede 30 s de corrida (1.800 passos). Cada valor é a mediana das cinco
execuções, com a faixa mín–máx entre colchetes. A criação da simulação foi
cronometrada à parte, em processos novos, após montar a pista e inicializar o Rapier.

| Pista / bolinhas | p50 base → F3 (ms/passo) | p99 base → F3 (ms/passo) | Criação base → F3 (ms) |
|---|---:|---:|---:|
| `cima4` / 1.000 | 16,330 [14,239–17,925] → 9,315 [8,754–10,206] | 46,675 [38,630–56,457] → 38,764 [36,206–41,948] | 7.663 [6.726–9.096] → 1.397 [1.029–1.413] |
| `cima1` / 200 | 1,271 [1,242–1,344] → 1,270 [1,138–1,332] | 11,414 [8,406–14,332] → 12,801 [10,046–15,817] | 196 [178–242] → 144 [125–192] |

Em `cima4`, o p50 caiu 43%, o p99 caiu 17% e a criação da simulação caiu 82%.
Em `cima1`, o p50 ficou estável e a mediana do p99 subiu 12%, com faixas
sobrepostas. A CPU 1, irmã da 0, teve de 0,3% a 13,8% de ocupação do sistema
durante as medições.

| Perfil de 20 s (`top.mjs`), base → F3 | `cima4` / 1.000 | `cima1` / 200 |
|---|---:|---:|
| `fisica.js` no perfil inteiro | 35,0% → 22,8% | 20,7% → 18,0% |
| `distanciaAoSegmento`, tempo próprio no perfil inteiro | 11,8% → 1,7% | 2,6% → 1,6% |
| `varrerPasRapidas`, tempo próprio no perfil inteiro | 4,9% → 1,6% | 0% → 0% |
| `varrerPasRapidas` e suas chamadas, dentro de `passo` | 40,5% → 4,6% | 0% → 0% |

Um filtro adicional em x ficou fora do patch. Em cinco pares alternados de
`cima4`/1.000, baixou a mediana da criação de 1.353 para 1.186 ms, com faixas
sobrepostas (1.202–1.364 e 1.010–1.258 ms). O filtro só roda na montagem.

`conferir.mjs` deu «OK: tudo idêntico ao original» nos oito casos oficiais e
nos seis casos da referência extra da F0, com semente `123456789`. As grades
de zona e piso bateram célula por célula nas quatro pistas oficiais (9.078.858
células). Duas roletas sobrepostas num teste sintético também produziram o
mesmo estado a cada passo, inclusive em 134 acertos na mesma bolinha já
deslocada por outra roleta naquele passo.
