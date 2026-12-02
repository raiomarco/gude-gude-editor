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

## F16 editor

02/12/2026, surge (Core i9-13980HX), Node 26.13.1 e Chrome for Testing 159.0.8154.6 do Playwright, presos às CPUs 30–31. Base `4b701c3`. A auditoria A3 está em `6159cdb:bancada/auditoria/editor-carga.md`.

### Medição

Cada linha compara o commit da mudança com o anterior. **Arrasto acumulado** compara a base com todas as mudanças. Cinco pares A/B, alternando qual lado vai primeiro, após dois pares de aquecimento por caso. Cada perfil usa a mesma janela de 1280 × 800, DPR 1 e Chromium headless sem GPU. O CDP aplica 4× a um renderizador por vez. O servidor escuta só em `127.0.0.1` e encerra junto da bancada. A CPU emulada não representa um celular físico.

| Etapa na ordem do A/B | Commit |
|---|---|
| Base da bancada | `4b701c3` |
| A3-01/07 · biblioteca e ímã | `315fa89` |
| A3-02 · codificar | `3355be3` |
| A3-03 · ligações e cruzamentos | `ce3f4d5` |
| A3-05/06 · Testar, gerar e ler | `60c5fd0` |
| A3-12 · checkpoints no quadro | `5b2804a` |

Mediana [mín–máx] em ms, antes → depois. Cada amostra de arrasto inclui quatro eventos da biblioteca no mesmo quadro e o trabalho até desenhar esse quadro. A peça acrescentada completa a contagem da linha. A amostra do ímã mede a média de 20 consultas no mesmo gesto, com encaixe próximo. Testar mede a etapa síncrona do clique, antes de criar a simulação. Gerar mede a validação até abrir a janela de nomes. Ler inclui a decodificação, validação e abertura da pista no editor. A medição de checkpoints usa 1.000 consultas com três bandeiras, expressas em µs por consulta.

| Etapa | Peças | Pista | Desktop | CPU 4× |
|---|---:|---|---:|---:|
| A3-01 · Arrasto | 50 | solta | 16,0 [13,4–20,4] → 7,8 [5,6–15,8] | 53,4 [50,1–65,0] → 21,3 [18,2–25,9] |
| A3-01 · Arrasto | 200 | solta | 159,0 [134,5–176,1] → 43,6 [26,5–54,3] | 591,2 [551,0–625,2] → 103,9 [91,5–108,6] |
| A3-07 · Ímã | 50 | solta | 0,64 [0,61–0,77] → 0,08 [0,07–0,16] | 2,31 [2,26–2,37] → 0,29 [0,28–0,36] |
| A3-07 · Ímã | 200 | solta | 8,54 [8,47–8,94] → 0,26 [0,22–0,28] | 35,22 [34,65–35,87] → 1,18 [0,93–1,25] |
| A3-02 · Codificar | 50 | conectada | 0,6 [0,6–1,7] → 0,7 [0,6–1,4] | 1,8 [1,6–3,7] → 3,0 [1,3–5,1] |
| A3-02 · Codificar | 50 | solta | 3,0 [2,8–8,6] → 0,5 [0,4–0,7] | 11,4 [9,1–14,0] → 2,2 [2,1–3,2] |
| A3-02 · Codificar | 50 | mista | 1,8 [1,5–3,3] → 0,5 [0,3–0,7] | 6,2 [5,2–6,4] → 1,8 [1,4–2,3] |
| A3-02 · Codificar | 200 | conectada | 6,2 [3,3–16,4] → 1,6 [1,6–9,0] | 22,5 [14,7–33,2] → 6,9 [5,6–9,3] |
| A3-02 · Codificar | 200 | solta | 152,6 [150,4–168,9] → 2,0 [2,0–2,2] | 627,2 [605,3–652,8] → 10,0 [7,1–10,1] |
| A3-02 · Codificar | 200 | mista | 77,1 [76,4–118,0] → 1,6 [1,4–1,9] | 314,9 [311,4–354,3] → 6,8 [3,9–7,0] |
| A3-03 · Montagem completa | 50 | conectada | 2,4 [1,7–2,9] → 2,0 [1,6–2,9] | 11,1 [6,9–12,0] → 7,2 [4,9–12,2] |
| A3-03 · Montagem completa | 50 | solta | 2,5 [1,9–4,2] → 1,2 [1,1–1,8] | 7,8 [7,3–11,1] → 7,0 [4,8–8,4] |
| A3-03 · Montagem completa | 50 | mista | 1,9 [1,6–3,5] → 1,1 [1,0–2,9] | 7,1 [6,2–7,5] → 4,3 [3,0–5,8] |
| A3-03 · Montagem completa | 200 | conectada | 13,3 [11,8–22,7] → 4,5 [3,7–8,6] | 54,1 [44,2–65,6] → 18,0 [14,1–20,4] |
| A3-03 · Montagem completa | 200 | solta | 17,4 [15,9–19,2] → 3,4 [2,7–5,1] | 56,2 [51,8–59,8] → 9,8 [7,9–14,3] |
| A3-03 · Montagem completa | 200 | mista | 14,5 [14,2–17,0] → 2,7 [2,6–4,0] | 56,8 [52,1–59,2] → 10,4 [10,2–11,6] |
| A3-03 · Montagem completa | 500 | conectada | 74,1 [64,8–93,6] → 10,9 [6,0–15,1] | 350,1 [340,9–383,6] → 39,0 [29,2–50,6] |
| A3-03 · Montagem completa | 500 | solta | 80,3 [78,1–85,7] → 6,0 [4,7–7,7] | 369,5 [364,9–439,1] → 24,8 [21,7–29,7] |
| A3-03 · Montagem completa | 500 | mista | 85,7 [81,5–90,5] → 5,6 [5,4–6,8] | 364,4 [347,9–386,6] → 25,2 [21,4–29,2] |
| A3-03 · Montagem rápida | 50 | solta | 1,2 [0,9–1,3] → 0,4 [0,4–0,5] | 4,5 [3,9–4,8] → 2,0 [1,6–2,9] |
| A3-03 · Montagem rápida | 200 | solta | 13,7 [13,2–25,3] → 1,4 [1,3–3,4] | 59,8 [58,4–64,2] → 7,1 [6,4–15,6] |
| A3-03 · Montagem rápida | 500 | solta | 81,2 [79,2–86,2] → 3,6 [3,5–3,7] | 372,8 [362,7–392,4] → 15,9 [13,2–18,2] |
| A3-05 · Testar | 50 | conectada | 5,0 [2,9–10,4] → 1,8 [1,3–3,7] | 13,4 [12,7–16,9] → 5,3 [4,9–5,9] |
| A3-05 · Testar | 200 | conectada | 8,3 [7,7–13,2] → 2,0 [1,7–2,3] | 31,6 [28,5–39,5] → 7,5 [6,2–8,2] |
| A3-06 · Gerar | 50 | conectada | 1,8 [0,9–2,1] → 1,0 [0,1–2,9] | 7,9 [7,0–7,9] → 4,4 [4,0–4,4] |
| A3-06 · Gerar | 200 | conectada | 3,7 [2,8–5,0] → 1,2 [0,5–1,7] | 15,0 [8,9–16,5] → 5,2 [4,4–6,0] |
| A3-06 · Ler | 50 | conectada | 3,7 [3,1–5,0] → 3,5 [2,4–4,3] | 12,7 [8,2–15,2] → 11,0 [10,0–12,8] |
| A3-06 · Ler | 200 | conectada | 8,6 [7,5–15,5] → 5,5 [5,4–6,6] | 31,7 [31,1–35,3] → 23,2 [21,8–23,4] |
| A3-12 · Checkpoints (µs) | 50 | solta | 3,3 [3,3–4,4] → 3,4 [3,2–4,9] | 14,3 [13,2–20,8] → 11,0 [7,6–14,8] |
| A3-12 · Checkpoints (µs) | 200 | solta | 3,3 [3,2–7,3] → 3,0 [2,6–4,6] | 14,0 [13,6–16,5] → 11,9 [11,0–13,0] |
| Arrasto acumulado | 50 | solta | 14,2 [12,7–16,4] → 3,9 [3,5–6,4] | 55,0 [50,3–62,1] → 13,3 [12,6–16,5] |
| Arrasto acumulado | 200 | solta | 130,6 [126,2–152,2] → 9,4 [6,1–16,7] | 615,7 [559,8–637,5] → 30,5 [28,2–41,2] |

As pistas de 500 peças são estresse de bancada. O formato e o editor limitam a 200. A codificação de 50 peças conectadas ficou um pouco mais lenta (medianas de 0,6 → 0,7 ms no desktop e 1,8 → 3,0 ms em 4×), com faixas sobrepostas. A redução por consulta de checkpoints ficou na escala de microssegundos. A grade ainda pode concentrar quase todos os pares se muitos blocos ocuparem a mesma região. O custo de choques entre vários canhões e o desempenho em celular físico ficaram fora desta medição.

### Conferência

- **Código e pista montada** — nas seis revisões, o código bateu byte a byte nas quatro oficiais e nas pistas conectadas, soltas e mistas de 50 e 200 peças. Vinte definições, incluindo disputas de ponta, mudança de largura, cruzamentos, chão de canhões, formatos antigos e o estresse de 500, bateram no JSON canônico com e sem lados e com 300 bolinhas. A comparação preserva a ordem de ligações, avisos, erros, cruzados e caminho. A leitura gerou a mesma definição e análise, ou a mesma recusa.
- **Física** — `node bancada/conferir.mjs comparar . bancada/referencia-c0bf620.json` passou nos oito casos da referência, com 200 e 1.000 bolinhas nas quatro oficiais. Todos os resumos por segundo e as assinaturas finais foram iguais.
- **Editor** — três PNGs do mesmo arrasto saíram byte a byte iguais em todas as revisões. O roteiro passa por peça solta, peça encaixada em cruzamento e abertura da lista de problemas. SHA-256 dos PNGs, na ordem do roteiro:
  - `b8cbb1957d81876d72d7c15c49a9c851ce4d0df52262f585c00d4273f25f79ee`
  - `c578a2e3d596becaee51ccd6cb073bf03f47c42601d1e6e5d076fd5e45f423e2`
  - `691e5ec20de20e75b85612a0c3e03c43e3286b7cfa6b0ad314abf9be8fa5dc78`
- **Contagem de montagens** — quatro movimentos no mesmo quadro passaram de 8 → 1. Repetir a mesma posição no quadro seguinte passou de 2 → 0. Abrir código passou de 2 → 1, Gerar de 1 → 0 e Testar de 2 → 0 quando a pista continua igual. Alterar nome, tema e tirar o Final antes de Testar provocou nova montagem (2 → 1) e abriu o teste com a pista atualizada. O roteiro também confere recusa de código corrompido, cancelamento do arrasto, ajuste e aviso do encaixe duplo e invalidação de quadro ao pôr, mover ou tirar checkpoint.

### Repetir a bancada

Extraia os seis commits da tabela com `git archive <SHA> | tar -x -C <pasta>`. Passe as pastas na ordem da tabela, a partir deste checkout.

```sh
taskset -c 30,31 node bancada/editor-f16.mjs igualdade base arrasto codigo espacial fluxos final
taskset -c 30,31 node bancada/editor-f16.mjs navegador base arrasto codigo espacial fluxos final
F16_SO_FLUXOS=1 taskset -c 30,31 node bancada/editor-f16.mjs navegador base arrasto codigo espacial fluxos final
taskset -c 30,31 node bancada/conferir.mjs comparar . bancada/referencia-c0bf620.json
```

O caminho local do Playwright pode ser configurado com `PLAYWRIGHT_CORE` e o navegador com `CHROMIUM`. Use `F16_SO_FOTOS=1` para rodar só a comparação visual e `F16_FOTOS=/caminho/das/fotos` para guardar os PNGs. O modo `navegador` imprime as cinco amostras de cada lado. O modo `igualdade` imprime os hashes dos resultados comparados.
