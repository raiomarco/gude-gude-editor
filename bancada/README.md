# Bancada de desempenho (fork do raiomarco)

Roda o motor da corrida do editor (`fisica.js`, Rapier 2D 0.14) sem tela, em Node. A bancada aceita as quatro pistas oficiais e as pistas de teste.

```
node bancada/bench.mjs <pasta-do-repo> [pistas] [bolinhas] [segundos]
node bancada/bench.mjs . cima1,cima2,cima3,cima4 200,1000 60
```

Cada linha sai em JSON: ms por passo (média, p50, p95, p99, máx), passos acima de 16,7 ms e a `assinatura()` final.

**Regra de ouro:** toda otimização tem de dar a MESMA assinatura do original (mesma pista, mesma semente 123456789, mesmo número de passos). A física é aprovada pelo Felps e não pode mudar.

Perfil de CPU: `node --cpu-prof --cpu-prof-dir=prof bancada/bench.mjs . cima4 1000 20 && node bancada/top.mjs` (rodar de dentro da pasta onde está `prof/`).

## Linha de base oficial (surge, 02/12/2026)

Intel Core i9-13980HX, Node v26.13.1 e motor do commit `c0bf620`. Foram cinco processos, cada um com as quatro pistas × 200/1000 bolinhas, 60 s de corrida (3.600 passos) e semente 123456789.

```sh
for repeticao in {1..5}; do
  taskset -c 14 node bancada/bench.mjs . cima1,cima2,cima3,cima4 200,1000 60
done
```

A CPU 14 rodou o benchmark. A CPU irmã 15 ficou sem carga reservada para a bancada. Pelos deltas de `/proc/stat`, ficou ociosa em 97,46%, 98,65%, 95,54%, 89,03% e 94,53% do tempo, na ordem das repetições. As faixas incluem essa variação do host.

Mediana [mín–máx] das cinco repetições. As 40 assinaturas bateram com a referência original. [Medições brutas](baseline-surge-2026-12-02.jsonl).

| Pista | Bolinhas | Média (ms) | p95 (ms) | p99 (ms) | Máx. (ms) | Passos > 16,7 ms | Assinatura |
|---|---:|---:|---:|---:|---:|---:|---|
| cima1 | 200 | 0,842 [0,576–1,205] | 1,207 [0,882–1,885] | 5,008 [2,917–7,100] | 37,700 [17,420–102,680] | 6 [1–9] | `a9dbddff` |
| cima1 | 1000 | 4,041 [3,081–6,922] | 5,653 [4,417–9,753] | 8,102 [6,113–15,347] | 37,530 [32,520–62,690] | 14 [6–32] | `882d530b` |
| cima2 | 200 | 0,903 [0,507–1,206] | 1,345 [0,769–2,245] | 1,994 [0,916–3,568] | 20,400 [18,460–26,560] | 2 [1–4] | `c27f23de` |
| cima2 | 1000 | 5,201 [3,558–7,533] | 7,505 [5,166–12,127] | 9,968 [6,137–24,492] | 13,420 [10,090–166,890] | 0 [0–87] | `5d50e853` |
| cima3 | 200 | 1,360 [0,901–1,822] | 1,718 [1,247–2,647] | 6,270 [3,088–9,569] | 28,810 [19,960–47,180] | 10 [4–10] | `383d19ec` |
| cima3 | 1000 | 6,813 [4,029–9,529] | 8,652 [5,308–13,207] | 10,306 [6,196–27,329] | 62,500 [43,940–140,690] | 2 [2–90] | `09d81ae1` |
| cima4 | 200 | 3,265 [2,176–3,985] | 4,456 [2,957–5,216] | 13,334 [7,802–15,297] | 52,830 [41,410–116,050] | 27 [13–33] | `1638a67c` |
| cima4 | 1000 | 14,813 [9,619–18,204] | 18,930 [12,664–25,703] | 25,145 [14,089–32,854] | 93,550 [67,260–122,210] | 519 [9–2285] | `4540ee44` |

## Comparação A/B

```sh
node bancada/ab.mjs /caminho/original /caminho/experimento 13 cima1,cima2,cima3,cima4 200,1000 60 5
```

Para cada combinação, inicia um processo novo para A e um para B, intercalados no mesmo núcleo via `taskset`. Os dois usam o mesmo Node, a mesma bancada e a mesma semente. A comparação falha na primeira assinatura divergente, inclusive entre repetições de A ou de B.

A tabela mostra mediana e faixa mín–máx por métrica. Para cada duração em ms, o ganho em cada par é `100 × (A − B) / A`. A faixa dos ganhos é o menor e o maior ganho medidos entre os pares. Um ganho positivo significa que B levou menos tempo.

## Conferência de determinismo

```sh
node bancada/conferir.mjs comparar . bancada/referencia-c0bf620.json
node bancada/conferir.mjs comparar . bancada/referencia-c0bf620-extra.json
```

A referência original tem os oito casos oficiais de 60 s. A referência extra foi gerada com os arquivos do commit `c0bf620` e registra a assinatura final, contadores e resumos do estado em intervalos de `K` passos. As três pistas JSON em `bancada/pistas-teste/` passam em `montarPista`. O segundo ramo de `canhoes-cruzados` termina em borda aberta, o que gera um aviso de saída solta.

Cada argumento de `gravar-extra` segue a forma `pista/bolinhas/segundos[/K][@final]`. Use um checkout do código original para gerar a referência.

```sh
node bancada/conferir.mjs gravar-extra /caminho/original bancada/referencia-c0bf620-extra.json \
  bumper-e-caixa/100/35/6 funil-com-pinos/200/90/6 canhoes-cruzados/200/60/6 \
  cima3/200/180 cima4/200/180 cima4/30/15@final
```

`@final` usa a função de checkpoint do editor para posicionar a fila 100 px antes da entrada do bloco final.

### Cobertura de `passo`

| Caminho em `fisica.js` | Pista e evidência |
|---|---|
| Ativação periódica das peças próximas, descida inicial, empurrão da rampa, atrito lateral e força mínima | `bumper-e-caixa`. O desvio de quem fica lenta por mais de 30 passos também executou |
| Atualização de posição e rotação, detecção de parada e descarte de bolinhas inativas no laço | `bumper-e-caixa` |
| Turbo e rotação das pás cinemáticas | `cima3` e `cima4` na suíte oficial |
| Varredura das pás rápidas | `cima3` e `cima4` |
| Salto por cima da parede, fim de voo e queda fora do piso | `bumper-e-caixa` gerou 47 `saltos` e 47 `quedas` |
| Detecção e rebote no bumper, incluindo a espera entre dois toques | `bumper-e-caixa` teve 1 bumper tocado |
| Detecção e quebra de caixa, voo, pouso, queda e expiração dos pedaços | Em `bumper-e-caixa`, 1 caixa quebrou em 12 pedaços, dos quais 3 caíram fora do piso e 9 pousaram e expiraram |
| Bacia do funil 3D, perda de giro nos pinos e travessia do cano | `funil-com-pinos` registrou 44 `toquesNoPino` |
| Boca retangular, parada à espera de vaga e retomada | Em `funil-com-pinos`, 107 bolinhas esperaram por vaga e 188 saíram do cano. Nos casos oficiais de 60 s, a `cima4` também executou a espera e a saída |
| Disparo com mira em área, choque entre canhões e pouso após voo livre | `canhoes-cruzados` disparou dos 2 canhões e registrou 68 `choques`. Houve retorno do voo livre |
| Cruzar a linha de chegada | Em `cima3`, 163 bolinhas chegaram em 180 s. Em `cima4`, as 30 do checkpoint chegaram em 15 s |

A referência extra inclui a largada de `cima4` com 200 bolinhas e 180 s. Uma sondagem de 2.400 s com essa mesma largada também terminou com zero chegadas e seis bolinhas vivas. O checkpoint exercita a chegada da Maratona.

As pistas salvas geram funis com boca retangular e canhões com mira em área. Os ajustes padrão desabilitam a marcação de contatos e a curva antiga de força no funil, o puxão da roleta para a saída, a rejeição de pouso ruim e os pedaços móveis após pousar. A cobertura de blocos do V8 também apontou caminhos sem ocorrência nos casos medidos, entre eles a remoção pelo limite externo, o passo de uma bolinha sem zona e o rebote do bumper fora de uma zona.

Para testar a detecção de regressão, a condição `FUNIL_3D.pinoTiraGiro > 0` foi trocada por `> 1` em uma cópia descartável do original. O conferidor retornou `DIFERENTE` no resumo do passo 300, com assinatura `d11241a5` em vez de `e7ab7258` e código de saída 1. O A/B também rejeitou a assinatura divergente com código 1.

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

## F12 preparação (02/12/2026)

A grade fina conserva o tamanho de 15 px e a caixa de consulta da F3. Cada
quadrado de 120 px com candidatos de zona ou piso na grade grossa reserva um
bloco de 8 × 8 células. A consulta usa um `Map` para chegar ao bloco, com o
índice da zona e o bit de confirmação do piso no mesmo `Uint32Array`. As
células de borda continuam usando o cálculo geométrico original.

O `WeakMap` guarda a preparação por objeto de pista montada. O Testar do
editor reutiliza a última pista montada quando nome, tema e blocos são
iguais. Mudar o checkpoint ou a quantidade de bolinhas reutiliza a
geometria. Alterar a faixa da rampa refaz a grade grossa das paredes na
próxima criação. Cada simulação monta seus próprios corpos e colisores, na
ordem original, e tem seu próprio estado de corrida.

### Medição no surge

Intel Core i9-13980HX, Node v26.13.1, CPU 0, semente 123456789. Cinco
repetições por pista e versão, com ordem rotativa entre original
(`395c6fc`, física de `c0bf620`), F3 (`517b382`) e F12. Cada execução usa
um processo novo que inicializa o Rapier e monta a pista antes do
cronômetro. Libera o primeiro mundo, coleta o lixo e cria o segundo sobre
o mesmo objeto de pista. Os passos são os primeiros 1.800 após largar no
segundo mundo. [Medições brutas](preparacao-surge-2026-12-02.jsonl).

```sh
taskset -c 0 node --expose-gc bancada/preparacao.mjs . cima4 1000 30
```

Para montar sem cronometrar passos, use `0` no último argumento. Os
cenários `diagonal-200` e `diagonal-602` encadeiam retas de 900 px no giro
padrão de 30°, com Começo e Final. São 198 e 600 retas, respectivamente.
O limite do editor é 200 blocos ao todo. A pista menor também passou no
codificador. A maior é um caso de estresse da bancada.

Tempos em ms. Cada valor é a mediana de cinco medições e a faixa mín–máx.
Os bytes contam os buffers da grade fina. Na F12 somam também o `Map`
e a tabela interna medidos em um snapshot do heap do V8, fora do
cronômetro.

| Pista | Versão | Mundo 1ª | Mundo 2ª | Grade 1ª | Grade 2ª | Grade (bytes) |
|---|---|---:|---:|---:|---:|---:|
| cima1 | Original | 161,7 [144,1–171,3] | 96,0 [85,3–98,3] | 147,8 [127,0–157,0] | 86,4 [77,1–88,6] | 428.970 |
| cima1 | F3 | 117,8 [94,3–168,6] | 40,9 [39,5–51,2] | 101,0 [79,0–148,5] | 30,4 [16,7–40,8] | 428.970 |
| cima1 | F12 | 111,0 [85,1–134,1] | 4,8 [3,8–5,5] | 95,1 [58,5–111,5] | 0,0 [0,0–0,0] | 179.272 |
| cima2 | Original | 190,8 [181,6–223,6] | 109,3 [98,8–117,8] | 165,8 [159,5–197,3] | 97,2 [86,8–103,1] | 534.910 |
| cima2 | F3 | 133,6 [106,1–159,2] | 46,8 [44,4–56,0] | 109,0 [82,6–129,6] | 33,1 [31,6–41,3] | 534.910 |
| cima2 | F12 | 97,8 [77,6–122,1] | 9,9 [8,5–27,3] | 57,7 [49,5–83,1] | 0,0 [0,0–0,0] | 191.560 |
| cima3 | Original | 268,0 [267,3–303,8] | 173,9 [169,8–182,6] | 237,5 [234,3–268,0] | 157,9 [154,0–166,0] | 1.204.535 |
| cima3 | F3 | 173,7 [162,6–207,2] | 64,3 [55,7–80,4] | 140,1 [123,2–167,9] | 46,4 [41,3–53,8] | 1.204.535 |
| cima3 | F12 | 156,5 [140,2–192,6] | 9,4 [8,3–16,7] | 109,4 [106,5–160,1] | 0,0 [0,0–0,0] | 277.064 |
| cima4 | Original | 5.169,3 [5.036,8–6.365,1] | 5.319,4 [4.971,3–5.787,4] | 4.971,5 [4.832,2–6.100,1] | 5.132,4 [4.794,6–5.581,7] | 43.225.875 |
| cima4 | F3 | 855,0 [776,6–1.024,0] | 718,3 [633,8–800,5] | 652,7 [583,7–786,8] | 515,4 [457,7–592,0] | 43.225.875 |
| cima4 | F12 | 632,3 [554,6–884,7] | 52,9 [48,5–63,3] | 433,6 [383,3–637,2] | 0,0 [0,0–0,0] | 7.778.376 |
| diagonal-200 | Original | 1.860,8 [1.800,3–1.994,7] | 1.689,3 [1.657,9–1.831,4] | 1.794,0 [1.735,5–1.924,4] | 1.661,5 [1.627,6–1.796,8] | 316.343.475 |
| diagonal-200 | F3 | 1.592,3 [1.552,1–1.763,3] | 1.500,7 [1.450,8–1.647,3] | 1.530,5 [1.489,9–1.693,2] | 1.471,1 [1.420,2–1.613,2] | 316.343.475 |
| diagonal-200 | F12 | 249,7 [227,5–285,0] | 4,6 [3,3–5,4] | 189,6 [173,2–220,7] | 0,0 [0,0–0,0] | 2.938.184 |
| diagonal-602 | Original | 14.572,0 [12.735,7–19.706,4] | 15.245,8 [13.040,8–18.690,6] | 14.441,5 [12.613,7–19.519,1] | 15.137,5 [12.936,5–18.553,8] | 2.838.439.350 |
| diagonal-602 | F3 | 14.304,9 [13.176,0–16.838,1] | 13.419,8 [11.818,4–16.940,4] | 14.128,2 [13.049,8–16.665,7] | 13.297,7 [11.698,4–16.811,7] | 2.838.439.350 |
| diagonal-602 | F12 | 394,0 [365,3–571,8] | 6,2 [4,8–22,5] | 305,7 [282,7–431,8] | 0,0 [0,0–0,0] | 8.312.648 |

| Pista / bolinhas | Versão | Passo p50 (ms) | Passo p99 (ms) |
|---|---|---:|---:|
| cima1 / 200 | Original | 1,055 [0,978–1,126] | 9,378 [6,435–9,883] |
| cima1 / 200 | F3 | 1,022 [0,989–1,036] | 9,184 [7,534–10,955] |
| cima1 / 200 | F12 | 1,071 [0,983–1,103] | 9,281 [7,393–10,524] |
| cima4 / 1000 | Original | 11,773 [11,390–12,934] | 34,622 [30,773–39,192] |
| cima4 / 1000 | F3 | 7,020 [6,272–7,661] | 25,780 [24,369–31,711] |
| cima4 / 1000 | F12 | 7,104 [6,541–8,181] | 27,970 [26,612–49,210] |

No segundo início da `cima4`, mundo e bolinhas somaram 5.332,7 ms
[4.995,9–5.806,7] no original, 733,7 ms [648,0–817,5] na F3 e
70,1 ms [66,4–81,1] na F12.

A CPU irmã 1 ficou sem carga reservada para esta bancada. A ocupação
durante os processos teve mediana de 0,39% e faixa de 0 a 14,53%, pelos
deltas de `/proc/stat`.

Na diagonal de 602 blocos, a grade fina passou de 2,84 GB para 8,31 MB e
a primeira criação do mundo ficou 97% mais rápida que a F3. Na `cima4`,
o p50 do passo subiu de 7,020 para 7,104 ms e o p99 subiu de 25,780 para
27,970 ms em relação à F3. As faixas se sobrepõem nos dois percentis.

### Conferência

```sh
taskset -c 24-31 node bancada/conferir.mjs comparar . bancada/referencia-c0bf620.json
taskset -c 24-31 node bancada/conferir.mjs comparar . bancada/referencia-c0bf620-extra.json
```

As duas rodadas deram «OK: tudo idêntico ao original» (8 casos oficiais e
6 extras). Uma comparação com a F3 percorreu 72.482.127 células, cobrindo
as quatro oficiais, as três pistas extras, a diagonal de 200 blocos e
uma pista sem pisos marcados. Conferiu também a ausência da grade numa
pista sem zonas. Os snapshots de cada mundo Rapier recém-criado bateram
byte a byte com a F3.

No teste de reinício, a primeira corrida quebrou uma caixa e acionou um
bumper. A segunda usou outra semente, população, faixa da rampa e
coeficientes de colisão. A grade fina foi reutilizada e o snapshot
inicial bateu com o da F3 sob as novas opções. Uma checagem do fluxo
`aoTestar` no Node confirmou o reuso com outra cópia da mesma definição,
o recálculo após editar um bloco e a validação de uma pista inválida.

O reaproveitamento depende de tratar a pista montada como somente
leitura. O editor gera uma nova montagem quando os blocos mudam e
mantém em memória a última montagem usada no Testar. O tempo de clique
em tela inclui reanálise, câmera e desenho além do trecho cronometrado.
