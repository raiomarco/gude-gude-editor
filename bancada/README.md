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

## F1 cola wasm-bindgen

02/12/2026, surge (i9-13980HX), Node 26.13.1. O passo usa os mesmos getters
WASM para posição, velocidade e ângulo e libera cada retorno na hora. Isso
evita criar os wrappers do wasm-bindgen e registrar seus finalizadores.
Os vetores escrevem no mesmo objeto temporário do passo. Com o bundle 0.14.0
original, a física usa os getters de sempre.

Na tabela, A é a branch `bancada` em `c482f3f` e B é a F1. Foram cinco pares
A/B intercalados por caso, um processo por execução, no CPU 2 (`taskset -c 2`),
20 s de corrida (1.200 passos) e semente 123456789. Cada célula em ms/passo
traz a mediana dos cinco percentis da bancada e a faixa [mín–máx].

| Pista | Bolinhas | p50 A | p50 B | Δ p50 | p99 A | p99 B |
|---|---:|---:|---:|---:|---:|---:|
| cima1 | 200 | 0,801 [0,712–0,943] | 0,542 [0,512–0,843] | -32,3% | 10,529 [7,714–10,560] | 8,429 [5,568–10,163] |
| cima1 | 1000 | 4,860 [4,067–5,369] | 3,316 [3,208–4,462] | -31,8% | 26,416 [24,566–31,019] | 27,448 [26,625–35,313] |
| cima2 | 200 | 0,887 [0,723–1,048] | 0,605 [0,584–0,694] | -31,8% | 11,231 [8,355–14,567] | 9,354 [8,903–10,747] |
| cima2 | 1000 | 5,168 [4,756–5,705] | 3,738 [3,587–3,937] | -27,7% | 26,390 [25,037–27,586] | 22,782 [15,559–28,736] |
| cima3 | 200 | 0,997 [0,918–1,086] | 0,655 [0,652–0,722] | -34,3% | 10,321 [9,351–11,190] | 10,111 [9,340–12,136] |
| cima3 | 1000 | 5,819 [5,266–6,115] | 3,970 [3,782–4,450] | -31,8% | 29,929 [28,184–33,806] | 27,324 [24,489–29,020] |
| cima4 | 200 | 2,115 [1,831–2,208] | 1,052 [0,903–1,156] | -50,3% | 10,886 [9,010–11,453] | 11,494 [8,296–12,287] |
| cima4 | 1000 | 10,821 [9,374–12,026] | 5,191 [5,060–7,559] | -52,0% | 33,847 [28,311–41,940] | 28,242 [26,354–45,351] |

Perfil de CPU dos mesmos 20 s de corrida, via `bench.mjs` e `top.mjs`.
A coluna de cola soma as amostras do JS do bundle Rapier. As outras colunas
mostram a parcela no coletor e nas funções de criar e desfazer wrappers.

| Caso | Cola JS A → B | GC A → B | `__wrap` A → B | `__destroy_into_raw` A → B |
|---|---:|---:|---:|---:|
| cima4 / 1000 | 29,71% → 1,85% | 1,42% → 1,52% | 18,47% → 0,05% | 7,91% → 0,06% |
| cima1 / 200 | 20,66% → 4,50% | 3,27% → 3,16% | 11,77% → 0,00% | 4,54% → 0,15% |

Pilotos de 15 s, também com cinco pares intercalados por candidata. A tabela
mostra a mediana das variações de p50 calculadas em cada par. A leitura pela
API raw do Rapier ainda cria wrappers. Reusar o objeto de entrada de um
impulso ou de um `setLinvel` ainda cria um vetor WASM no caminho público.

| Candidata | Δ p50 cima1 / 200 | Δ p50 cima4 / 1.000 |
|---|---:|---:|
| Reusar velocidade antes dos impulsos | -4,7% | -5,0% |
| Reusar objeto JS nas escritas | +1,2% | -4,5% |
| Reusar vetor WASM nas escritas | -4,3% | +2,8% |
| Ler pela API raw existente | +4,9% | +4,5% |
| Ler direto pelos exports WASM | -21,8% | -49,3% |
| Leitura direta + reúso de velocidade + vetor WASM de escrita | -34,3% | -47,7% |

A leitura direta ficou no patch. As demais mudanças acrescentavam estado ou
operações sem um ganho adicional consistente nos dois cenários medidos.

Conferência com `c0bf620`: **OK: tudo idêntico ao original**, tanto nos
oito casos oficiais quanto nos seis extras da F0 (`395c6fc`).

A ponte usa os exports internos que o próprio bundle 0.14.0 chama. Uma
atualização do Rapier precisa revisar esses nomes e repetir a conferência.
