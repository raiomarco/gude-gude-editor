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

## F4 worker (02/12/2026)

Abra o editor com `?worker=1` para experimentar. O worker de módulo carrega o Rapier, cria o mundo e executa o mesmo `fisica.js`. Se o módulo falhar ao abrir, o teste usa o motor na página. Se falhar no meio, volta ao começo com a mesma semente. Recomeçar e trocar a bandeira criam outro mundo. Sair ou recomeçar encerra o worker antigo.

A página continua dona do relógio do teste. Cada `requestAnimationFrame` pede até quatro passos de 1/60 s. A pausa deixa de pedir passos a partir do quadro seguinte. A câmera lenta usa 20% do tempo, e o checkpoint espera a largada antes de pedir o primeiro passo. Só um lote viaja por vez, com mais um de até quatro passos aguardando a resposta. Se atrasar além disso, descarta tempo de parede e executa os passos em sequência. A largada fica na fila entre os passos de antes e os de depois.

Cada retrato leva os estados atual e anterior do último passo. Enquanto o worker avança, a página desenha o último retrato com interpolação e uma folga de um passo de relógio para a resposta chegar. Se o retrato atrasar além da folga, o desenho segura a posição final até receber outro. Os comandos do botão respondem na página. Os efeitos de largada, placar e tempo aparecem com a resposta do worker. Um lote já pedido pode terminar após apertar Pausar.

### O que o desenho lê

| Dados | Como chegam à cópia usada pelo desenho |
|---|---|
| Bolinhas | `Float64Array` transferível que vai e volta. Sete números por bolinha com posição, ângulo, valores do passo anterior e estado. A página atribui a skin de cor pelo índice. |
| Voo, tubo, quique e saída do cano | Registros das bolinhas com efeito ativo, com os tempos, a altura, a origem e o voo livre. Índices restauram as referências aos canhões e funis da pista local. |
| Quedas, mortes, choques, chegadas e saídas | Deltas em ordem. Cada chegada atualiza a bolinha já existente com o passo e a velocidade do fade. Saltos ficam na física e aparecem no desenho por meio de `voo`. |
| Rotores, caixas e bumpers | Ângulo anterior e atual, passo da quebra e passo da última batida, no mesmo buffer. A geometria vem da pista local. |
| Pedaços de caixa | Forma, posições atual e anterior, ângulo, presença de corpo e passos de voo, queda e sumiço. Saem do retrato depois do fade. |
| Relógio, porteira e piso | Passos, tempo, largada e porteira acompanham cada retrato. A grade de piso vai uma vez para o 3D conferir sombras e quedas. |

O 2D e o 3D recebem essa cópia com a mesma forma que já leem. O buffer para 1.000 bolinhas leva 56 kB antes das peças móveis, mais os eventos e efeitos ativos. O `ArrayBuffer` transferível roda com os cabeçalhos padrão do GitHub Pages.

### Medição no Chromium

`bancada/worker.mjs` compara o editor original de `c482f3f` com esta versão. Sirva os dois diretórios no mesmo servidor estático local, com uma cópia de `git archive c482f3f` para o original. Use as URLs com barra no fim.

```sh
CHROMIUM_GPU=vulkan PLAYWRIGHT_MODULE=/caminho/do/node_modules/playwright \
  taskset -c 4-7 node bancada/worker.mjs http://127.0.0.1:PORTA/base/ http://127.0.0.1:PORTA/worker/
```

Chromium 157 headless no surge, CPUs 4–7, viewport 1.280 × 720, DPR 1, câmera mostrando a pista toda. Uma janela de 15 s por caso depois de 3 s de aquecimento, mesma semente 123456789 e largada no passo 0. A bancada chama a entrada do botão Testar com a definição oficial inteira. A `cima4` tem 276 blocos e passa do limite de 200 do código público. O JSON da bancada informa qual GPU e tipo de rasterização o Chromium usou.

FPS é a cadência observada dos quadros desenhados no `requestAnimationFrame`. O tempo na principal soma o custo síncrono do quadro e o tratamento dos retratos desde o quadro anterior. A coluna **> 16,7 ms** conta quadros acima desse orçamento na principal. A coluna **Intervalos ≥ 25 ms** conta os atrasos entre chamadas do rAF. **Tempo real** é passos avançados divididos por 60 vezes os segundos medidos. Rasterização e composição assíncronas afetam o FPS.

#### Canvas acelerado pela RTX 4090 Laptop (Vulkan)

Os valores vão do original para o worker.

| Pista | Bolinhas | Visual | FPS | Principal, ms p50 / p95 / p99 | > 16,7 ms (quadros/total) | Intervalos ≥ 25 ms | Tempo real |
|---|---:|---|---:|---|---|---|---:|
| cima1 | 200 | Simples | 60,0 → 60,0 | 1,4 / 2,3 / 3,2 → 0,5 / 0,8 / 1,7 | 0/899 → 0/899 | 0 → 0 | 100,0% → 100,0% |
| cima1 | 200 | 3D | 60,0 → 60,0 | 2,0 / 2,5 / 3,0 → 1,1 / 1,4 / 1,5 | 0/899 → 0/899 | 0 → 0 | 100,0% → 100,0% |
| cima1 | 1.000 | Simples | 60,0 → 60,0 | 5,4 / 7,7 / 10,5 → 0,8 / 1,1 / 1,5 | 0/899 → 0/899 | 0 → 0 | 100,0% → 100,0% |
| cima1 | 1.000 | 3D | 45,8 → 59,7 | 8,9 / 21,3 / 35,4 → 3,4 / 5,4 / 6,3 | 113/687 → 0/896 | 193 → 4 | 100,0% → 100,0% |
| cima4 | 200 | Simples | 18,7 → 20,8 | 18,6 / 23,9 / 25,5 → 14,0 / 15,8 / 16,6 | 240/280 → 3/313 | 280 → 313 | 97,0% → 98,7% |
| cima4 | 200 | 3D | 56,1 → 59,8 | 8,0 / 10,6 / 15,0 → 6,0 / 7,5 / 9,2 | 5/842 → 0/897 | 58 → 3 | 100,0% → 100,0% |
| cima4 | 1.000 | Simples | 11,4 → 15,7 | 51,5 / 64,9 / 73,9 → 16,3 / 22,7 / 27,8 | 171/171 → 96/236 | 171 → 236 | 75,5% → 85,7% |
| cima4 | 1.000 | 3D | 21,7 → 40,0 | 42,9 / 63,0 / 73,7 → 22,4 / 27,5 / 28,6 | 326/326 → 477/600 | 324 → 299 | 97,7% → 94,8% |

Na `cima4`, o 3D reaproveita ladrilhos da pista e o simples refaz os caminhos do Canvas a cada quadro. Isso pesa quando a câmera mostra a maratona toda. Com 1.000 bolinhas, a corrida com worker avançou mais devagar que o relógio nos dois visuais.

#### Rasterização por software (SwiftShader)

Mesmo teste headless sem a variável `CHROMIUM_GPU`. Os valores vão do original para o worker.

| Pista | Bolinhas | Visual | FPS | Principal, ms p50 / p95 / p99 | > 16,7 ms (quadros/total) | Intervalos ≥ 25 ms | Tempo real |
|---|---:|---|---:|---|---|---|---:|
| cima1 | 200 | Simples | 60,0 → 60,0 | 2,0 / 3,2 / 3,8 → 0,7 / 1,3 / 2,4 | 0/899 → 0/899 | 0 → 0 | 100,0% → 100,0% |
| cima1 | 200 | 3D | 60,0 → 60,0 | 3,2 / 5,0 / 6,1 → 1,6 / 3,5 / 4,6 | 0/900 → 0/900 | 0 → 0 | 100,0% → 100,0% |
| cima1 | 1.000 | Simples | 54,3 → 60,0 | 7,4 / 20,8 / 36,9 → 1,0 / 1,3 / 2,5 | 64/815 → 0/899 | 65 → 0 | 99,7% → 100,0% |
| cima1 | 1.000 | 3D | 39,6 → 52,8 | 12,8 / 22,4 / 32,3 → 5,1 / 6,1 / 7,6 | 160/594 → 0/793 | 295 → 108 | 100,0% → 99,8% |
| cima4 | 200 | Simples | 12,8 → 14,8 | 28,9 / 34,6 / 40,2 → 19,1 / 21,3 / 22,1 | 193/193 → 223/223 | 193 → 223 | 83,2% → 90,3% |
| cima4 | 200 | 3D | 42,8 → 48,6 | 11,0 / 14,6 / 24,0 → 8,2 / 11,3 / 12,3 | 15/643 → 0/730 | 253 → 171 | 100,0% → 99,9% |
| cima4 | 1.000 | Simples | 8,1 → 13,2 | 72,4 / 96,0 / 113,5 → 19,2 / 23,1 / 24,9 | 122/122 → 177/198 | 122 → 198 | 53,9% → 68,3% |
| cima4 | 1.000 | 3D | 14,7 → 35,6 | 63,9 / 90,3 / 107,2 → 24,7 / 33,3 / 35,4 | 221/221 → 503/533 | 221 → 342 | 87,5% → 86,2% |

Com rasterização por software, a `cima4` com 1.000 bolinhas ficou abaixo de 100% do tempo real nos dois visuais. No 3D, o worker aumentou a frequência dos quadros, com 86,2% de tempo real frente a 87,5% no original.

### Determinismo

No Chromium, mesma pista montada, semente 123456789, largada no passo zero, 600 passos. O motor original rodou na principal e o mesmo protocolo do editor exercitou o worker. Posições atuais e anteriores e os ângulos bateram exatamente a cada lote de quatro passos. A `assinatura(sim)` final da física foi igual pelos dois caminhos.

| Pista | Bolinhas | Original | Worker |
|---|---:|---|---|
| cima1 | 200 | `506235b6` | `506235b6` |
| cima1 | 1.000 | `e7a0932e` | `e7a0932e` |
| cima4 | 200 | `2c7cd350` | `2c7cd350` |
| cima4 | 1.000 | `dda8fb80` | `dda8fb80` |

O conferidor completo também deu `OK: tudo idêntico ao original` nos oito casos de `referencia-c0bf620.json`. Os arquivos `fisica.js`, `desenho.js` e o módulo do Rapier são idênticos aos da base.

No Chromium, também foram exercitados os botões do editor, a troca de checkpoint de 30 bolinhas para a largada com 200, o modo 3D, a pausa, a câmera lenta, o recomeço, a saída do teste e a recuperação quando o navegador não tem `Worker` ou não consegue carregar o módulo. Um teste de retratos conferiu canhão, tubo, saída do cano, caixas, pedaços, bumpers, quedas e roletas.
