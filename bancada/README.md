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

## F15 canhões (02/12/2026)

A grade dos choques reaproveita buffers por simulação e conserva a ordem das
bolinhas, das células vizinhas e dos pares dentro de cada célula. A altura e a
velocidade são lidas uma vez por bolinha candidata a cada passo. O clarão
expira depois de 0,35 s. A conferência extra guarda o histórico completo
dos eventos para comparar os mesmos resumos das referências.

As pistas já montadas estão em `pistas-estresse/canhoes-*`. O A/B usa apenas
`pistas-teste/canhoes-cruzados.json`. A grade dos gatilhos ficou como ideia.
Se for retomada, a busca deve cobrir o trecho entre as duas posições e manter
a ordem dos canhões da pista até o primeiro disparo válido.

No surge, com Node 26.13.1, CPU 23 e semente 123456789, foram cinco pares
A/B intercalados por caso, 30 s de simulação por processo. A é a bancada em
`4b701c3` e B inclui as duas mudanças. Tempos em ms/passo, mediana [mín–máx].

| Bolinhas | Média A → B | p99 A → B | Pico A → B |
|---:|---|---|---|
| 200 | 1,715 [1,627–1,761] → 1,641 [1,543–1,821] | 11,013 [9,548–16,930] → 10,566 [9,535–11,241] | 42,410 [39,160–119,190] → 45,090 [39,290–54,470] |
| 1.000 | 7,032 [5,892–7,855] → 6,855 [6,105–7,630] | 32,968 [28,761–35,746] → 30,171 [27,996–33,806] | 81,480 [69,420–101,300] → 85,590 [84,950–99,840] |

A média caiu na mediana, com sobreposição das faixas. Com 1.000 bolinhas,
o p99 melhorou nos cinco pares. As duas referências deram
`OK: tudo idêntico ao original`. Na conferência adicional de 1.000 bolinhas,
os 406 choques e os resumos a cada seis passos também bateram. No caso de
200 bolinhas por 60 s, a lista visual reteve até 10 dos 68 choques e terminou
vazia, com o total preservado.

```sh
taskset -c 23 node bancada/ab.mjs /caminho/4b701c3 . 23 canhoes-cruzados 200,1000 30 5
```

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

`bancada/worker.mjs` foi usado para comparar `c482f3f` com a F4 nos resultados históricos abaixo. A versão da integração também mede o otimizado na thread principal. Sirva os dois diretórios no mesmo servidor estático local, com uma cópia de `git archive c482f3f` para o original. Use as URLs com barra no fim.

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

## F2 desenho

Medição em 02/12/2026 no surge (Core i9-13980HX, RTX 4090 Laptop, Chromium 157.0.8103.38, Playwright 1.62.1). Chromium, renderizadores e processo de GPU ficaram nas CPUs 8–11 com `taskset`. A linha de base é `c482f3f`.

O Playwright abre o editor por HTTP em loopback, com a tela de teste visível e sem acesso externo. Usa os pintores do botão **Testar**, monta cada pista oficial para 1000 vagas, aplica as cinco cores do editor e larga com a semente 123456789. Congela a simulação no passo 180. O quadro recebe a fração 0,375 e um relógio que avança 1000/60 ms por chamada. A câmera «toda» usa o enquadramento do editor, e «perto» centraliza na primeira bolinha viva com zoom 0,9. A rodada principal usa 1280 × 720, DPR 1, 30 quadros de aquecimento e 120 amostras por combinação e versão.

`performance.now()` mede o tempo síncrono da chamada no renderizador, incluindo o trabalho de Canvas 2D que bloqueia o retorno. O intervalo entre timestamps de `requestAnimationFrame` inclui a cadência de aproximadamente 60 Hz, o trabalho pendente e o agendamento do navegador. O placar, o passo da física e a leitura de pixels ficam fora dos tempos. Os percentis usam o rank mais próximo para cima.

O Chromium headless em ANGLE/Vulkan na RTX 4090 mostrou **Canvas** e **Rasterization** como `Hardware accelerated` em `chrome://gpu`. É o cenário mais próximo de um usuário de Chromium com aceleração ligada. A rodada com GPU, Canvas 2D acelerado e rasterização GPU desativados mostrou `Software only. Hardware acceleration disabled` nos dois campos. Ela representa o controle e usuários cujo navegador usa rasterização por software. A cadência medida é a do headless nesse host compartilhado.

### Repetir

Com Node e Playwright instalados, execute na raiz do repo. `PLAYWRIGHT` pode apontar para uma instalação existente do pacote. `CHROMIUM` pode trocar o executável padrão `/usr/bin/chromium`. O servidor escolhe uma porta alta livre e fecha com o navegador ao fim.

```sh
taskset -c 8-11 node bancada/desenho.mjs --quadros 120 --aquecer 30
taskset -c 8-11 node bancada/desenho.mjs --acao pixels
taskset -c 8-11 node bancada/desenho.mjs --acao pixels --dpr 2 --pistas cima3,cima4 --cameras perto,cano
taskset -c 8-11 node bancada/desenho.mjs --acao perfil --alvo c482f3f --so-alvo --pistas cima4 --bolinhas 1000 --quadros 90 --saida /tmp/f2-perfil
taskset -c 8-11 node bancada/desenho.mjs --acao fontes --alvo c482f3f --so-alvo --pistas cima4 --bolinhas 1000 --modos 3d --quadros 75
```

O padrão do script é 300 amostras. `--base` e `--alvo` escolhem commits locais; o alvo padrão é a worktree atual. `--mover` desloca a câmera a cada quadro durante a medição. `--acao pixels` compara o SHA-256 dos bytes RGBA em seis cenas por caso, incluindo primeiro quadro, ladrilhos aquecidos, mudança de fração, translação fracionária e troca de zoom. Se houver divergência, imprime quantos pixels mudaram e o maior delta por canal. Com `--saida`, salva os PNGs antes/depois do quadro que divergiu. O comando sai com código 1 se qualquer quadro divergir.

### O que o perfil encontrou

- No simples, a Maratona reconstruía os caminhos de pisos, paredes e postes a cada quadro. O recorte dos turbos montava o mesmo caminho de pisos uma segunda vez. `closePath` foi a maior amostra de CPU. O desenho ainda percorre peças paradas e as setas animadas, usa `save/restore` nos turbos e canhões e troca `fillStyle` por bolinha. As bolinhas no ar e nos quiques têm uma sombra translúcida sem desfoque.
- No 3D, o piso com textura, o material, as laterais, o topo das paredes e as pedras já vêm de ladrilhos em coordenadas de mundo. As sombras da plataforma e do piso já são feitas com `filter: blur` no preparo. O `shadowBlur` aparece ao preparar a textura de um tema. `getImageData` é usado para a cor média do cenário, no preparo. O cenário já guarda seus `CanvasPattern`; o piso e o funil criam padrões ao pintar ladrilhos novos.
- O atlas já guarda as bolinhas por skin, tamanho e rotação. As sombras de contato, o brilho rosa e os topos dos postes também já são imagens reutilizadas. As bolinhas voando, caindo ou com zoom acima do limite do atlas ainda usam o caminho de composição correspondente. Os gradientes do canhão, o brilho do bumper e o clarão podem ser criados no quadro. O 3D redesenha o corpo dos canhões, as marcas dos pousos, as roletas, as caixas, os bumpers e o arco conforme o enquadramento e a simulação. O texto do placar e as bandeiras do teste pertencem à interface.
- Em 75 quadros da Maratona com GPU, a sonda por fonte contou 1.859 cópias por quadro de topo de pino de 128 × 128 na vista inteira. Essas chamadas somaram 18,8 ms por quadro na sonda. De perto, os ladrilhos ficaram em 8 cópias e 8,3 ms por quadro. As chamadas instrumentadas incluem tempo que o navegador pode cobrar ao descarregar trabalho já enfileirado.
- O Tracing de 90 quadros 3D da Maratona inteira registrou 268.777 eventos `Canvas2DResourceProvider::Snapshot` (291,4 ms acumulados). De perto, o total desse evento foi 136,2 ms. Os eventos contêm tempo de trechos que podem se sobrepor e os perfis têm instrumentação. A tabela principal usa uma rodada sem profiler.


Top 10 por tempo próprio amostrado no CDP Profiler, em ms acumulados (Maratona, 1000 bolinhas, GPU, 90 quadros). Em software, `closePath` e `drawImage` também lideram no simples e no 3D, respectivamente.

| # | Simples · toda | Simples · perto | 3D · toda | 3D · perto |
|--:|---|---|---|---|
| 1 | `closePath` · 956,4 | `closePath` · 1164,8 | `drawImage` · 2229,6 | `drawImage` · 1119,2 |
| 2 | `desenharSimples · externo.js:364` · 89,8 | `desenharSimples · externo.js:364` · 104,4 | `desenharQuadro · desenho.js:725` · 92,3 | `set · desenho.js:702` · 90,7 |
| 3 | `lineTo` · 70,3 | `lineTo` · 84,2 | `fill` · 19,8 | `desenharQuadro · desenho.js:725` · 59,5 |
| 4 | `fill` · 39,1 | `fill` · 45,9 | `(anônima) · desenho.js:2045` · 14,3 | `save` · 23,7 |
| 5 | `arc` · 33,0 | `arc` · 40,2 | `(garbage collector)` · 14,2 | `get · desenho.js:701` · 22,2 |
| 6 | `desenhar · desenho-pagina.mjs:38` · 29,7 | `desenhar · desenho-pagina.mjs:38` · 34,7 | `desenharRotor · desenho.js:1578` · 11,4 | `em · desenho.js:1976` · 21,6 |
| 7 | `moveTo` · 23,1 | `moveTo` · 22,4 | `desenharCanhao · desenho.js:1968` · 8,6 | `desenharCanhao · desenho.js:1968` · 20,6 |
| 8 | `stroke` · 14,5 | `stroke` · 15,9 | `css · desenho.js:367` · 8,2 | `misturar · desenho.js:368` · 14,6 |
| 9 | `caminhoDaBoca · desenho.js:1078` · 10,3 | `caminhoDaBoca · desenho.js:1078` · 9,7 | `stroke` · 7,1 | `(anônima) · desenho.js:2045` · 13,0 |
| 10 | `(anônima) · externo.js:389` · 6,5 | `clip` · 7,9 | `(anônima) · desenho.js:2120` · 6,8 | `restore` · 12,4 |

### Tempos antes e depois

Cada célula de tempo está em ms, na ordem **média / p95 / p99**. A coluna rAF mede o intervalo até o quadro seguinte. Todos os pares corresponderam na assinatura da simulação.

#### GPU (ANGLE/Vulkan)

| Pista | Bolinhas | Câmera | Modo | Desenho antes | Desenho depois | rAF antes | rAF depois |
|---|---:|---|---|---:|---:|---:|---:|
| cima1 | 200 | toda | simples | 0,33 / 0,40 / 0,50 | 0,23 / 0,40 / 0,40 | 16,67 / 16,70 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima1 | 200 | toda | 3d | 0,95 / 1,40 / 1,50 | 1,12 / 1,50 / 1,70 | 16,67 / 16,70 / 16,80 | 16,67 / 16,80 / 16,80 |
| cima1 | 200 | perto | simples | 0,37 / 0,50 / 0,60 | 0,21 / 0,30 / 0,40 | 16,67 / 16,70 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima1 | 200 | perto | 3d | 12,45 / 16,90 / 17,00 | 13,20 / 18,10 / 18,40 | 17,36 / 16,80 / 33,40 | 17,64 / 33,30 / 33,40 |
| cima1 | 1000 | toda | simples | 0,57 / 0,90 / 1,00 | 0,45 / 0,60 / 0,70 | 16,67 / 16,80 / 16,80 | 16,67 / 16,80 / 16,80 |
| cima1 | 1000 | toda | 3d | 3,08 / 3,70 / 4,20 | 3,61 / 4,80 / 5,20 | 16,80 / 16,70 / 16,80 | 16,80 / 16,80 / 16,80 |
| cima1 | 1000 | perto | simples | 0,51 / 0,70 / 0,80 | 0,41 / 0,60 / 0,70 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima1 | 1000 | perto | 3d | 12,59 / 13,80 / 18,20 | 13,21 / 14,50 / 15,10 | 23,05 / 33,40 / 33,40 | 24,17 / 33,40 / 33,40 |
| cima2 | 200 | toda | simples | 0,27 / 0,40 / 0,40 | 0,16 / 0,30 / 0,30 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima2 | 200 | toda | 3d | 4,38 / 4,90 / 5,20 | 4,38 / 4,70 / 4,90 | 16,66 / 16,70 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima2 | 200 | perto | simples | 0,26 / 0,40 / 0,40 | 0,16 / 0,20 / 0,30 | 16,67 / 16,70 / 16,80 | 16,67 / 16,70 / 16,70 |
| cima2 | 200 | perto | 3d | 8,09 / 9,30 / 9,60 | 8,09 / 8,70 / 9,00 | 16,66 / 16,70 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima2 | 1000 | toda | simples | 0,49 / 0,70 / 0,80 | 0,36 / 0,50 / 0,70 | 16,67 / 16,70 / 16,80 | 16,66 / 16,70 / 16,80 |
| cima2 | 1000 | toda | 3d | 6,75 / 7,30 / 7,60 | 6,64 / 7,60 / 7,80 | 16,67 / 16,70 / 16,80 | 16,67 / 16,80 / 16,80 |
| cima2 | 1000 | perto | simples | 0,44 / 0,50 / 0,70 | 0,30 / 0,40 / 0,40 | 16,67 / 16,70 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima2 | 1000 | perto | 3d | 9,73 / 10,70 / 10,90 | 9,42 / 10,80 / 11,50 | 19,44 / 33,30 / 33,40 | 19,03 / 33,30 / 33,40 |
| cima3 | 200 | toda | simples | 0,48 / 0,60 / 0,80 | 0,21 / 0,30 / 0,30 | 16,67 / 16,70 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima3 | 200 | toda | 3d | 4,13 / 5,20 / 6,00 | 3,93 / 4,30 / 4,40 | 16,67 / 16,70 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima3 | 200 | perto | simples | 0,46 / 0,60 / 0,70 | 0,21 / 0,30 / 0,40 | 16,67 / 16,70 / 16,80 | 16,67 / 16,80 / 16,80 |
| cima3 | 200 | perto | 3d | 6,55 / 7,30 / 8,10 | 6,17 / 6,90 / 7,10 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima3 | 1000 | toda | simples | 0,56 / 0,60 / 0,70 | 0,35 / 0,40 / 0,50 | 16,67 / 16,70 / 16,70 | 16,67 / 16,70 / 16,80 |
| cima3 | 1000 | toda | 3d | 5,63 / 8,00 / 9,00 | 5,71 / 7,70 / 8,50 | 16,80 / 16,80 / 16,80 | 16,80 / 16,70 / 16,80 |
| cima3 | 1000 | perto | simples | 0,57 / 0,70 / 1,00 | 0,35 / 0,50 / 0,50 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima3 | 1000 | perto | 3d | 8,56 / 9,60 / 14,10 | 8,19 / 9,40 / 12,50 | 20,00 / 33,30 / 33,40 | 19,58 / 33,30 / 33,40 |
| cima4 | 200 | toda | simples | 12,57 / 13,80 / 14,10 | 0,88 / 1,20 / 1,30 | 45,14 / 50,10 / 50,10 | 31,39 / 33,40 / 33,50 |
| cima4 | 200 | toda | 3d | 5,20 / 5,80 / 7,30 | 5,28 / 6,00 / 6,80 | 16,67 / 16,70 / 16,80 | 16,67 / 16,80 / 16,80 |
| cima4 | 200 | perto | simples | 11,86 / 12,70 / 12,80 | 0,60 / 0,70 / 0,70 | 22,78 / 33,40 / 33,40 | 16,67 / 16,70 / 16,80 |
| cima4 | 200 | perto | 3d | 7,34 / 7,90 / 8,40 | 5,69 / 6,10 / 6,30 | 16,67 / 16,70 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima4 | 1000 | toda | simples | 12,73 / 19,60 / 20,30 | 1,03 / 1,40 / 1,50 | 46,80 / 66,70 / 83,30 | 34,72 / 50,00 / 50,10 |
| cima4 | 1000 | toda | 3d | 15,28 / 16,10 / 16,50 | 16,22 / 18,00 / 18,50 | 17,22 / 16,80 / 33,30 | 18,33 / 33,30 / 33,40 |
| cima4 | 1000 | perto | simples | 12,11 / 14,20 / 15,40 | 1,19 / 1,60 / 2,10 | 25,28 / 33,40 / 33,50 | 17,50 / 16,80 / 33,30 |
| cima4 | 1000 | perto | 3d | 10,23 / 11,00 / 11,10 | 7,88 / 8,60 / 10,50 | 21,53 / 33,40 / 33,40 | 18,89 / 33,30 / 33,40 |

#### Software

| Pista | Bolinhas | Câmera | Modo | Desenho antes | Desenho depois | rAF antes | rAF depois |
|---|---:|---|---|---:|---:|---:|---:|
| cima1 | 200 | toda | simples | 0,26 / 0,40 / 0,50 | 0,19 / 0,30 / 0,30 | 16,67 / 16,70 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima1 | 200 | toda | 3d | 0,89 / 1,20 / 1,40 | 0,70 / 1,10 / 1,20 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima1 | 200 | perto | simples | 0,28 / 0,40 / 0,50 | 0,16 / 0,20 / 0,30 | 16,67 / 16,70 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima1 | 200 | perto | 3d | 8,47 / 9,00 / 10,10 | 8,34 / 9,20 / 9,60 | 16,67 / 16,70 / 16,80 | 16,66 / 16,70 / 16,80 |
| cima1 | 1000 | toda | simples | 0,41 / 0,50 / 0,50 | 0,36 / 0,50 / 0,50 | 16,67 / 16,70 / 16,80 | 16,67 / 16,80 / 16,80 |
| cima1 | 1000 | toda | 3d | 2,60 / 3,10 / 4,00 | 2,67 / 3,00 / 3,20 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima1 | 1000 | perto | simples | 0,42 / 0,50 / 0,70 | 0,33 / 0,40 / 0,50 | 16,67 / 16,70 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima1 | 1000 | perto | 3d | 10,22 / 10,90 / 11,70 | 10,08 / 10,40 / 14,90 | 18,47 / 33,40 / 33,40 | 18,19 / 33,30 / 33,40 |
| cima2 | 200 | toda | simples | 0,26 / 0,40 / 0,40 | 0,20 / 0,30 / 0,50 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima2 | 200 | toda | 3d | 4,39 / 5,20 / 5,30 | 5,19 / 7,00 / 7,40 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima2 | 200 | perto | simples | 0,28 / 0,40 / 0,40 | 0,21 / 0,30 / 0,40 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima2 | 200 | perto | 3d | 10,86 / 14,60 / 16,30 | 10,93 / 13,60 / 15,80 | 17,08 / 16,80 / 33,40 | 16,80 / 16,70 / 16,80 |
| cima2 | 1000 | toda | simples | 0,53 / 0,70 / 0,80 | 0,67 / 1,10 / 1,80 | 16,67 / 16,80 / 16,80 | 16,67 / 16,80 / 16,80 |
| cima2 | 1000 | toda | 3d | 7,70 / 10,40 / 10,70 | 6,93 / 8,60 / 10,10 | 16,94 / 16,80 / 33,30 | 16,67 / 16,70 / 16,80 |
| cima2 | 1000 | perto | simples | 0,50 / 0,60 / 0,80 | 0,42 / 0,50 / 0,60 | 16,67 / 16,80 / 16,80 | 16,67 / 16,80 / 16,80 |
| cima2 | 1000 | perto | 3d | 9,90 / 11,00 / 11,60 | 11,45 / 12,80 / 13,80 | 20,00 / 33,40 / 33,40 | 22,91 / 33,40 / 33,40 |
| cima3 | 200 | toda | simples | 0,47 / 0,60 / 0,80 | 0,26 / 0,40 / 0,50 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima3 | 200 | toda | 3d | 4,47 / 5,10 / 5,40 | 10,58 / 21,70 / 26,80 | 16,67 / 16,70 / 16,80 | 25,69 / 50,00 / 50,10 |
| cima3 | 200 | perto | simples | 0,52 / 0,70 / 0,80 | 0,25 / 0,40 / 0,50 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,80 |
| cima3 | 200 | perto | 3d | 7,60 / 9,10 / 11,10 | 6,53 / 8,80 / 9,20 | 16,67 / 16,80 / 16,80 | 16,67 / 16,80 / 16,80 |
| cima3 | 1000 | toda | simples | 0,59 / 0,70 / 0,70 | 0,39 / 0,50 / 0,50 | 16,67 / 16,80 / 16,80 | 16,67 / 16,70 / 16,70 |
| cima3 | 1000 | toda | 3d | 6,26 / 8,30 / 10,00 | 6,63 / 9,00 / 9,40 | 16,67 / 16,70 / 16,80 | 16,80 / 16,80 / 16,80 |
| cima3 | 1000 | perto | simples | 0,58 / 0,80 / 0,90 | 0,39 / 0,50 / 0,60 | 16,67 / 16,70 / 16,80 | 16,67 / 16,80 / 16,80 |
| cima3 | 1000 | perto | 3d | 9,39 / 10,40 / 11,90 | 8,84 / 11,00 / 12,60 | 21,94 / 33,40 / 33,40 | 21,11 / 33,40 / 33,40 |
| cima4 | 200 | toda | simples | 13,87 / 16,90 / 18,70 | 0,98 / 1,40 / 1,60 | 49,72 / 66,70 / 66,70 | 35,69 / 50,00 / 50,00 |
| cima4 | 200 | toda | 3d | 6,21 / 7,90 / 10,40 | 6,14 / 8,60 / 9,80 | 16,94 / 16,80 / 33,30 | 17,22 / 16,80 / 33,30 |
| cima4 | 200 | perto | simples | 12,53 / 13,70 / 13,90 | 0,79 / 1,10 / 1,20 | 24,17 / 33,40 / 33,40 | 16,67 / 16,80 / 16,80 |
| cima4 | 200 | perto | 3d | 9,18 / 10,10 / 13,60 | 6,43 / 7,20 / 7,60 | 16,67 / 16,70 / 16,80 | 16,67 / 16,80 / 16,80 |
| cima4 | 1000 | toda | simples | 13,30 / 15,10 / 16,00 | 1,09 / 1,50 / 1,90 | 48,33 / 50,10 / 66,70 | 35,69 / 50,00 / 50,10 |
| cima4 | 1000 | toda | 3d | 18,15 / 25,00 / 29,30 | 17,34 / 19,30 / 21,80 | 20,55 / 33,40 / 33,40 | 19,72 / 33,40 / 33,40 |
| cima4 | 1000 | perto | simples | 13,81 / 15,10 / 16,10 | 1,13 / 1,40 / 1,70 | 28,47 / 33,40 / 33,40 | 16,67 / 16,80 / 16,80 |
| cima4 | 1000 | perto | 3d | 13,36 / 16,20 / 19,30 | 8,78 / 9,90 / 11,30 | 27,91 / 33,40 / 33,40 | 20,97 / 33,40 / 33,40 |

A Maratona no simples caiu para cerca de 1 ms de desenho síncrono. Na vista inteira, o intervalo de rAF ainda passa de 30 ms, mesmo com o custo de montagem dos caminhos bem menor. No 3D, o recorte rende principalmente de perto. A vista inteira com 1000 bolinhas piorou na rodada com GPU e melhorou na rodada por software. As pistas leves e as caudas de latência têm variação entre os pares medidos no host compartilhado.

### Comparação de pixels e decisões

As 384 comparações da matriz principal bateram byte a byte, com 192 no simples e 192 no 3D, divididas igualmente entre GPU e software. Outras 48 capturas 3D em DPR 2 bateram nas câmeras de perto e junto aos canhões de `cima3` e `cima4` nos dois backends. A montagem por `Path2D` também passou em 96 comparações isoladas, nas duas câmeras de `cima1` e `cima4`, com DPR 1 e 2 nos dois backends.

Foram mantidos os caminhos de piso, paredes e postes em coordenadas de mundo no simples. O piso e o recorte dos turbos referenciam o mesmo caminho. No 3D, o recorte evita copiar os topos de pinos fora da tela e executar a geometria das marcas de pouso, das roletas e dos canhões que já estavam fora do recorte anterior. O estado do pincel que afeta os desenhos seguintes foi preservado.

Com a câmera se movendo em até 35 px do mundo a cada lado, no ensaio de 60 quadros da Maratona com GPU e 1000 bolinhas, o simples de perto foi de 11,02 para 0,74 ms de desenho e de 22,78 para 16,67 ms de rAF. O 3D de perto foi de 9,84 para 7,63 ms de desenho e de 20,56 para 18,33 ms de rAF. Na vista inteira 3D, o rAF arredondou para 17,78 ms nos dois lados.

Ensaios descartados na Maratona com GPU e 1000 bolinhas. A camada opaca, o agrupamento, os sprites simples, o padrão e o atlas foram comparados ao renderizador já com caminhos ou recorte, no passo 45 e com 30 amostras. As duas primeiras conversões para `ImageBitmap` foram medidas contra `c482f3f`, no passo 180 e com 60 amostras. Os tempos são médias em ms.

| Ensaio | Tempo antes → depois | Comparação de imagem |
|---|---|---|
| Guardar cenário e piso opacos do simples em um canvas do tamanho da tela | rAF na vista inteira 30,00 → 35,00. De perto 16,67 → 16,66 | 12 de 12 iguais. O cache se perde ao mover a câmera ou mudar o zoom. |
| Um caminho por cor de bolinha no simples | Desenho de perto 1,17 → 1,16. rAF 16,66 → 16,67 | 12 de 12 divergiram. Até 43.656 pixels alterados e delta máximo de 52/255. A ordem da cobertura e a serrilha nas sobreposições mudam. |
| Sprite de bolinha no simples, 32 × 32 por cor | Desenho de perto 1,18 → 1,59. rAF 16,67 → 16,67 | 12 de 12 divergiram. Até 63.234 pixels alterados e delta máximo de 116/255. A reamostragem muda as bordas. |
| Reutilizar o padrão do piso entre ladrilhos e funis | Desenho de perto 7,52 → 7,83. rAF 17,22 → 17,78 | 6 de 6 iguais. O ensaio quente deu pouco sinal para mexer na criação a frio. |
| Topos dos pinos em `ImageBitmap` com recorte 3D | Desenho na vista inteira 23,93 → 25,83. De perto 16,78 → 11,88 | 24 de 24 iguais em GPU e software. A vista inteira perdeu tempo. |
| Ladrilhos e topos de pinos em `ImageBitmap` com recorte 3D | Desenho na vista inteira 23,72 → 24,95. De perto 16,08 → 12,93 | Ao isolar os ladrilhos, 6 de 12 divergiram, todas na vista inteira. Até 3.380 pixels alterados e delta máximo de 118/255. |
| Atlas de bolinhas e sombras de contato em `ImageBitmap` | Desenho na vista inteira 14,25 → 13,78. De perto 6,67 → 8,11 | 12 de 12 iguais. De perto o rAF também aumentou, de 16,67 para 18,33. |

### Rechecagens em ordem inversa

Dois casos do 3D foram repetidos com a versão otimizada primeiro, 120 amostras e as mesmas câmeras fixas. Na ordem original → otimizada, a Maratona inteira com GPU e 1000 bolinhas deu 14,50 → 14,49 ms de desenho e 16,94 → 17,22 ms de rAF. A diferença no tempo de desenho foi menor que 0,01 ms nesta repetição. Em `cima3` inteira com software e 200 bolinhas, o desenho deu 3,81 → 3,90 ms e o rAF ficou em 16,67 ms nos dois lados. O pico de 10,58 ms de desenho da primeira rodada não se repetiu.

As medições reproduzem o desenho do editor no Chromium e nos estados de corrida congelados acima. O tempo real do jogo ainda depende dos passos da física no mesmo quadro e da cadência do monitor.

## F19 desenho 2

**02/12/2026, surge.** Referência `cf0f375` da branch `otimizado`. A F2 já reaproveitava o `Path2D` de piso, paredes e postes no simples. A F19 reaproveita as texturas determinísticas por tema/material/cenário, guarda dois atlas por escala física exata e reaproveita a miniatura pronta. A miniatura usa a definição do cartão ou a geometria montada, mais tema, dimensões e margem. O cache tem até 64 entradas e 4 milhões de pixels.

No simples, a placa e as setas de turbos fora da tela ficam de fora do desenho. Se alguma pode aparecer, o primeiro turbo visível abre o recorte global do piso e os turbos visíveis continuam na mesma ordem. Pistas com pelo menos 100 polígonos de piso guardam o fundo opaco com o piso quando a câmera repete exatamente a transformação. Panorama, zoom, mudança de tamanho ou de tema refazem o piso. A cópia tem no máximo 4 milhões de pixels e a placa animada do turbo fica fora dela.

### Topos dos postes

Na Maratona inteira, o passe manda 2.065 `drawImage` por quadro. São 1.659 cópias de um sprite de 128 × 128 e 406 de um de 308 × 308, com 406 trocas de sprite. O zoom de 0,013806 da bancada projeta cada um em 0,41 e 1,03 px físicos em DPR 1 e em 0,83 e 2,07 px em DPR 2. O custo está em milhares de cópias minificadas de apenas dois sprites. A troca por `ImageBitmap` preservou os pixels no ensaio, com 22,74 → 22,45 ms no passe em DPR 2.

O recorte novo usa a amostragem bilinear sem mipmap do Chromium na qualidade `low`. Para um topo menor que 1 px físico, procura centros de pixels dentro do retângulo com uma folga para arredondamento. Quando todos os centros ficam fora, as amostras vêm da borda transparente do adesivo. A guarda exige transformação sem rotação, composição `source-over` e pintura sem sombra nem filtro. Os outros navegadores continuam com o recorte geométrico que já existia. [Amostragem no Chromium](https://chromium.googlesource.com/chromium/src/+/HEAD/cc/paint/paint_flags.cc)

| Maratona inteira | Cópias de topo antes → depois | Passe dos topos médio antes → depois | Desenho médio antes → depois |
| --- | ---: | ---: | ---: |
| DPR 1 | 2.065 → 717 | 14,93 → 1,36 ms | 23,21 → 9,48 ms |
| DPR 2 | 2.065 → 1.597 | 19,80 → 19,28 ms | 32,51 → 32,24 ms |

Cinco pares intercalados de 16 quadros quentes no passo 180. O exame dos centros elimina 65% das cópias em DPR 1 e 23% em DPR 2.

A camada transparente foi desenhada na mesma transformação, com os mesmos sprites e na ordem original. A cópia da camada para o quadro usou transformação identidade, alinhada ao pixel físico. A hipótese para o desvio de 1/255 é o arredondamento da composição no intermediário transparente, seguido de uma segunda composição sobre o quadro. Os topos são pintados depois das bolinhas e das sombras, então incorporá-los aos ladrilhos também mudaria essa ordem.

| Ensaio na Maratona inteira, DPR | Desenho médio antes → ensaio | Passe dos topos médio antes → ensaio | Maior diferença RGBA nas capturas |
| --- | ---: | ---: | ---: |
| Camada transparente, 1 | 28,71 → 10,21 ms | 18,11 → 0,03 ms | 123 / 921.600 pixels (0,0133%), Δ máx. 1/255 |
| Camada transparente, 2 | 40,97 → 16,74 ms | 24,35 → 0,03 ms | 435 / 3.686.400 pixels (0,0118%), Δ máx. 1/255 |
| Pular todo topo menor que 1 px, 1 | 24,29 → 9,34 ms | 15,37 → 0,80 ms | 226 / 921.600 pixels (0,0245%), Δ máx. 32/255 |
| Pular todo topo menor que 1 px, 2 | 33,40 → 14,16 ms | 20,00 → 0,76 ms | 856 / 3.686.400 pixels (0,0232%), Δ máx. 125/255 |
| Passar as coordenadas físicas ao `drawImage`, 1 | 24,46 → 23,76 ms | 15,41 → 15,15 ms | 13 / 921.600 pixels (0,0014%), Δ máx. 4/255 |
| Passar as coordenadas físicas ao `drawImage`, 2 | 33,03 → 33,63 ms | 19,76 → 20,21 ms | 57 / 3.686.400 pixels (0,0015%), Δ máx. 4/255 |

Cada variante da tabela muda o visual, precisa do aval do Felps. Os valores são de cinco pares de 12 quadros para a camada transparente e 16 quadros para as demais variantes, com ladrilhos quentes. A comparação usa passo 180, com câmera nominal e deslocamento fracionário.

### Medição antes × depois

Chromium 157.0.8103.38 com ANGLE/Vulkan na RTX 4090 Laptop. O CDP confirmou Canvas 2D, raster e composição acelerados. O Chromium rodou nas CPUs 28–29 e o Node na CPU 3, com servidor local em `127.0.0.1` e pedidos externos bloqueados. Viewport de 1.280 × 720 CSS, 1.000 bolinhas, semente `123456789` e cinco pares A/B de 24 quadros intercalados. A comparação inverte a ordem dentro do par a cada repetição.

Os tempos de desenho estão em média / p95 / p99. O replay congela a física no passo 180 com fração 0,5 e aquece a câmera parada por pelo menos 11 quadros. A câmera toda enquadra a caixa da pista e a de perto parte da primeira bolinha em zoom 0,8. O Testar usa a página e o Rapier reais, com física na thread principal. A câmera toda é a do botão do editor. De perto, mantém zoom 0,8 na posição inicial da primeira bolinha. A coleta começa no clique de **Largar**, após 12 quadros de preparação. O FPS é o inverso da média dos intervalos de rAF, com física, desenho e interface.

| Pista | Modo | Câmera | DPR | Desenho congelado (ms) | Desenho no Testar (ms) | FPS no Testar |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| cima1 | simples | toda | 1 | 0,67 / 0,90 / 1,00 → 0,68 / 0,90 / 1,00 | 0,43 / 0,60 / 0,70 → 0,44 / 0,60 / 0,90 | 60,01 → 60,00 |
| cima1 | simples | perto | 1 | 0,63 / 1,00 / 1,10 → 0,69 / 1,00 / 1,00 | 0,37 / 0,50 / 0,60 → 0,50 / 1,10 / 2,10 | 60,00 → 50,00 |
| cima1 | 3D | toda | 1 | 8,07 / 9,20 / 10,70 → 7,79 / 9,00 / 10,50 | 3,78 / 4,30 / 5,10 → 3,78 / 4,20 / 4,30 | 54,55 → 54,14 |
| cima1 | 3D | perto | 1 | 10,90 / 11,90 / 19,60 → 11,07 / 12,50 / 17,10 | 13,61 / 15,50 / 17,30 → 13,13 / 14,20 / 15,70 | 33,33 → 34,78 |
| cima1 | simples | toda | 2 | 0,42 / 0,50 / 0,50 → 0,44 / 0,50 / 0,60 | 0,42 / 0,60 / 1,20 → 0,42 / 0,50 / 1,50 | 59,01 → 60,01 |
| cima1 | simples | perto | 2 | 0,46 / 0,60 / 0,60 → 0,48 / 0,60 / 0,70 | 0,36 / 0,40 / 0,50 → 0,35 / 0,40 / 0,50 | 60,01 → 60,00 |
| cima1 | 3D | toda | 2 | 14,43 / 15,20 / 16,00 → 14,46 / 15,30 / 16,70 | 17,47 / 20,20 / 22,40 → 17,16 / 18,50 / 19,70 | 27,59 → 27,80 |
| cima1 | 3D | perto | 2 | 31,63 / 37,50 / 43,10 → 32,08 / 38,10 / 42,10 | 39,79 / 50,10 / 51,70 → 38,94 / 48,20 / 53,10 | 11,65 → 11,88 |
| cima4 | simples | toda | 1 | 1,21 / 1,40 / 1,60 → 1,20 / 1,30 / 1,50 | 1,16 / 1,30 / 1,50 → 1,20 / 1,40 / 1,60 | 21,18 → 22,71 |
| cima4 | simples | perto | 1 | 0,93 / 1,10 / 1,10 → 1,14 / 1,40 / 1,60 | 1,00 / 1,20 / 1,20 → 0,96 / 1,10 / 1,20 | 51,43 → 60,00 |
| cima4 | 3D | toda | 1 | 23,12 / 25,20 / 26,80 → 9,57 / 11,20 / 12,60 | 22,21 / 23,80 / 25,40 → 8,97 / 10,60 / 11,10 | 30,00 → 37,70 |
| cima4 | 3D | perto | 1 | 17,96 / 18,50 / 26,70 → 18,44 / 19,60 / 27,10 | 11,14 / 12,60 / 22,50 → 11,09 / 15,40 / 22,30 | 30,25 → 30,64 |
| cima4 | simples | toda | 2 | 1,20 / 1,30 / 1,40 → 1,23 / 1,30 / 2,70 | 1,19 / 1,50 / 1,90 → 1,18 / 1,30 / 1,50 | 15,69 → 16,94 |
| cima4 | simples | perto | 2 | 1,07 / 1,10 / 4,50 → 0,97 / 1,00 / 1,10 | 1,08 / 1,30 / 1,90 → 1,02 / 1,20 / 1,30 | 31,17 → 34,12 |
| cima4 | 3D | toda | 2 | 33,68 / 43,40 / 46,70 → 31,97 / 36,50 / 40,30 | 31,75 / 35,80 / 38,30 → 14,63 / 15,50 / 17,40 | 19,84 → 21,62 |
| cima4 | 3D | perto | 2 | 83,00 / 91,70 / 94,90 → 85,17 / 95,30 / 106,90 | 56,05 / 67,20 / 75,10 → 55,06 / 69,60 / 73,90 | 10,68 → 10,88 |

Em `cima1` simples de perto e DPR 1, o Testar variou de 60,00 a 50,00 FPS. As três últimas repetições da F19 ficaram em 60 FPS. Uma rechecagem com outros cinco pares deu 59,02 → 60,00 FPS, com 0,39 ms de desenho médio dos dois lados.

### Reentrada, zoom e miniaturas

Cinco pares A/B na Maratona. A reentrada mede `criarDesenho` pela segunda vez em Floresta, com a mesma geometria. O zoom alterna entre 17/21 e 18/21 px físicos por unidade do mundo por 16 quadros congelados, perto da bolinha 100. A miniatura mede um novo desenho num canvas de 400 × 240 CSS e margem de 10 CSS, depois de já ter desenhado a mesma pista.

| Ensaio | DPR 1, média antes → depois | DPR 2, média antes → depois |
| --- | ---: | ---: |
| Reentrada em Floresta | 89,50 → 38,92 ms | 97,16 → 40,60 ms |
| Desenho com zoom alternado | 40,28 → 13,01 ms | 79,93 → 54,32 ms |
| Cadência do replay com zoom alternado | 17,91 → 35,56 FPS | 10,30 → 14,16 FPS |
| Miniatura já desenhada | 16,38 → 0,20 ms | 15,30 → 0,26 ms |

O quadro da reentrada em Floresta coincidiu em cinco pares por DPR. As miniaturas coincidiram em 60 comparações, com duas larguras e variação de tema e definição.

### Equivalência de imagem e física

Foram **384 quadros RGBA idênticos**, 884.736.000 pixels no total, nas quatro pistas, nos dois modos, nas duas câmeras e em DPR 1 e 2. O replay usou passos 0, 120 e 450, fração 0,5, mesmo relógio de animação e do cache de ladrilhos. Em cada passo houve uma captura na câmera nominal e três após um deslocamento fracionário. Também passaram 24 quadros de `cima4` de perto com zoom físico alternado entre 17/21 e 18/21, 216 quadros 3D de `cima4` inteira variando as frações da câmera e 16 quadros de `cima4` com o Canvas 2D em software. Ao todo, **640 quadros de jogo idênticos**.

```sh
taskset -c 3 node bancada/conferir.mjs comparar . bancada/referencia-c0bf620.json
taskset -c 3 node bancada/conferir.mjs comparar . bancada/referencia-c0bf620-extra.json
```

O conferidor devolveu `IGUAL` nos oito casos oficiais e nos seis extras.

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

## Integração otimizado

**02/12/2026, surge.** A branch `otimizado` parte de `395c6fc`. Integra a grade e a varredura das pás da F3 (`517b382`), os getters da F1 (`f86f4c3`), o Worker opcional da F4 (`432f8c6`) e os caminhos em `Path2D` e o recorte fino dos topos dos postes da F2 (`f9305b8`), além da grade esparsa e do cache de preparação da F12 (`334bca3`). As seções anteriores registram os ensaios das frentes antes da integração.

Na varredura das pás, a primeira roleta que precisa de posições preenche o `Float64Array` com os números devolvidos por `posicaoEm`. Se uma pá desloca uma bolinha, a posição dela é invalidada para a próxima roleta reler o valor já arredondado pelo Rapier. `velocidadeEm` e `posicaoEm` usam o mesmo objeto temporário. Em todo o passo, cada posição ou velocidade é consumida antes da próxima leitura nesse objeto. Os auxiliares que ainda chamam os getters públicos recebem vetores independentes.

Na F12, a grade esparsa mantém os blocos de 8 × 8 e o `WeakMap` usa a pista montada como chave. A integração mantém a pista e seus arrays como somente leitura. No editor, a ordem dos checkpoints é calculada em uma cópia, a câmera lê os pisos e o placar e o desenho atualizam o estado do Testar. No Worker, as peças móveis do retrato são atualizadas na simulação ou na cópia usada para desenhar. Os arrays da pista são usados como geometria e para resolver referências a canhões e funis. A fumaça da demo conferiu também a igualdade da geometria serializada antes e depois de largar nas duas versões, com e sem Worker.

Na thread principal, Recomeçar usa a mesma pista montada e o mesmo cache de preparação, com um mundo Rapier novo. Com `?worker=1`, Recomeçar termina o Worker antigo e cria outro. A thread principal mantém a pista montada, mas cada Worker recebe uma cópia por mensagem e monta seu próprio cache, do zero. Alterações futuras que passem a escrever na pista montada precisam produzir uma nova pista ou invalidar o cache.

### Prova e reprodução

Rode os comandos desta seção no checkout de `otimizado`.

```sh
taskset -c 2 node bancada/conferir.mjs comparar . bancada/referencia-c0bf620.json
taskset -c 2 node bancada/conferir.mjs comparar . bancada/referencia-c0bf620-extra.json
taskset -c 2 node bancada/ab.mjs /caminho/original . 2 cima1,cima2,cima3,cima4 200,1000 20 5

taskset -c 4-11 node bancada/desenho.mjs --acao pixels --base c0bf620
taskset -c 4-11 node bancada/desenho.mjs --acao pixels --base c0bf620 --dpr 2 --pistas cima3,cima4 --cameras perto,cano

CHROMIUM_GPU=vulkan PLAYWRIGHT_MODULE=/caminho/node_modules/playwright \
  taskset -c 4-11 node bancada/worker.mjs http://127.0.0.1:PORTA/original/ http://127.0.0.1:PORTA/otimizado/ tudo 8 2
```

Para os comandos que recebem o original, use `git archive c0bf620` extraído em seu próprio diretório. Para o Chromium, sirva essa cópia e o checkout de `otimizado` no mesmo servidor estático. As URLs dos dois diretórios terminam com barra. Para o ensaio de desenho, `PLAYWRIGHT` pode apontar para o mesmo pacote local. As medições do Testar usam as versões sem a instrumentação da página de comparação.

O conferidor deu **OK: tudo idêntico ao original** nos oito casos oficiais e nos seis extras. O verificador de desenho encontrou **zero pixels diferentes** em 384 comparações a DPR 1 e 192 a DPR 2, com Canvas acelerado e por software. Foram comparados os bytes RGBA do canvas nos modos simples e 3D, em passos congelados, com variação de câmera, interpolação e cache.

### Física no Node

Node v26.13.1 na CPU 2. Cinco pares por combinação, cada execução em um processo novo. Foram 20 s de simulação após a largada, 1.200 passos, com semente `123456789`. As setas indicam original → otimizado. Tempos e contagens são medianas dos cinco pares. A coluna de ganho traz a mediana e a faixa dos ganhos calculados par a par. As assinaturas bateram nos 40 pares.

| Pista / bolinhas | Passo médio (ms) | p50 (ms) | p95 (ms) | p99 (ms) | Passos > 16,7 ms | Ganho p50 por par | Assinatura |
|---|---:|---:|---:|---:|---:|---:|---|
| cima1/200 | 1,346 → 1,083 | 0,947 → 0,630 | 3,416 → 3,058 | 6,654 → 7,140 | 2,0 → 1,0 | 33,5% [24,7%–44,9%] | `bbe33a21` |
| cima1/1000 | 6,556 → 5,062 | 5,393 → 4,154 | 13,834 → 11,275 | 22,689 → 18,282 | 37,0 → 16,0 | 24,0% [19,6%–30,0%] | `d702bd76` |
| cima2/200 | 1,462 → 1,288 | 0,979 → 0,748 | 3,710 → 4,003 | 6,554 → 7,241 | 1,0 → 2,0 | 22,6% [4,8%–34,4%] | `4ce1a030` |
| cima2/1000 | 6,689 → 5,074 | 6,039 → 4,558 | 11,739 → 9,956 | 18,691 → 17,320 | 22,0 → 12,0 | 24,2% [15,4%–39,9%] | `839d54af` |
| cima3/200 | 1,448 → 1,157 | 1,049 → 0,779 | 3,671 → 3,258 | 7,620 → 7,147 | 1,0 → 1,0 | 28,4% [20,7%–30,0%] | `442f2b16` |
| cima3/1000 | 7,140 → 5,265 | 6,588 → 4,532 | 12,339 → 11,139 | 22,486 → 18,074 | 31,0 → 15,0 | 31,6% [24,3%–35,5%] | `c781293c` |
| cima4/200 | 2,588 → 1,427 | 2,183 → 1,010 | 4,599 → 3,088 | 10,027 → 8,714 | 2,0 → 3,0 | 53,7% [51,7%–57,4%] | `5ff73d4c` |
| cima4/1000 | 14,078 → 6,647 | 13,388 → 5,907 | 18,241 → 13,186 | 34,406 → 21,388 | 75,0 → 27,0 | 55,2% [54,6%–58,1%] | `e5fbc72c` |

O p50 caiu nos oito casos. Com 1.000 bolinhas na Maratona, passou de 13,388 para 5,907 ms. As caudas pioraram em alguns casos leves, entre eles o p95 de `cima2/200`, de 3,710 para 4,003 ms.

### Pincel cego em 3D

Ensaio isolado entre `775333f` (Proxy) e a versão com o mesmo código e apenas o estado manual do pincel de `f9305b8`. Chromium com GPU, CPUs 4–11, Maratona no passo 180, 30 quadros de aquecimento e 120 medidos por lado. Três pares por caso, com a ordem invertida no segundo. Os tempos são medianas por versão, e o ganho de cada par usa o tempo de desenho.

| Bolinhas | Câmera | Desenho médio (ms) | Ganho por par | rAF médio (ms) |
|---:|---|---:|---:|---:|
| 200 | perto | 9,64 → 7,17 | 26,5% / 25,6% / 28,6% | 16,67 → 16,67 |
| 200 | toda | 6,06 → 6,13 | 3,5% / -1,1% / 0,9% | 16,67 → 16,67 |
| 200 | cano | 13,11 → 11,45 | 22,3% / 12,7% / 17,9% | 19,72 → 18,06 |
| 1000 | perto | 12,79 → 9,61 | 27,8% / 23,2% / 29,5% | 26,80 → 23,05 |
| 1000 | toda | 19,70 → 18,99 | 11,7% / 6,9% / 3,6% | 22,50 → 21,53 |
| 1000 | cano | 13,68 → 14,10 | -12,7% / -3,1% / 23,5% | 20,55 → 21,11 |

O estado manual entrou em `d638792`. De perto com 1.000 bolinhas, os três pares reduziram o tempo de desenho em 23,2% a 29,5%, e a mediana do intervalo de quadros foi de 26,80 para 23,05 ms. O caso junto ao canhão com 1.000 bolinhas oscilou mais. Se o desenho de uma roleta ou de um canhão mudar, as atribuições manuais em `desenho.js` podem divergir em silêncio. A revisão deve conferir o estado que sobra no pincel e repetir o teste de pixels nas câmeras de perto e junto ao canhão.

Para repetir o ensaio, use o mesmo script do desenho. Inverta `--base` e `--alvo` no segundo par.

```sh
taskset -c 4-11 node bancada/desenho.mjs --base 775333f --alvo d638792 \
  --raster gpu --pistas cima4 --cameras perto,toda,cano --modos 3d --quadros 120 --aquecer 30
```

### Chromium com GPU

Chromium 157.0.8103.38 headless no surge, CPUs 4–11, viewport de 1.280 × 720, DPR 1 e câmera mostrando a pista toda. O Canvas 2D e a rasterização estavam acelerados pela RTX 4090 Laptop via ANGLE/Vulkan, com `--enable-gpu --use-gl=angle --use-angle=vulkan --enable-features=Vulkan --disable-vulkan-surface`.

Cada configuração rodou em página própria após largar com semente `123456789`. Foram duas janelas de 8 s após 2 s de aquecimento, com ordem invertida na segunda. A coluna `rAF` mede o intervalo entre quadros. A coluna `Trabalho` mede a duração do callback na thread principal e, no Worker, soma nela o processamento dos retratos. O percentual de tempo real usa os passos efetivamente recebidos no intervalo. A contagem de intervalos acima de 16,7 ms também inclui pequenas variações em torno dos 60 Hz. O host e a GPU eram compartilhados.

O Testar é chamado com a pista oficial inteira, inclusive na Maratona, que passa do limite de 200 blocos do código público. A medição de criação começa na entrada normal do Testar ou no clique de Recomeçar e termina com a nova simulação pronta, antes da próxima pintura. O teste também confere que Recomeçar mantém a pista e cria outra simulação, com outro Worker quando ativado.

**Worker e thread principal no Chromium, passo 600**

- `cima1/200` · `506235b6`
- `cima1/1000` · `e7a0932e`
- `cima4/200` · `2c7cd350`
- `cima4/1000` · `dda8fb80`

| Pista | Bolinhas | Modo | Versão | FPS | rAF p50 / p95 / p99 (ms) | rAF > 16,7 ms | Trabalho p50 / p95 / p99 (ms) | Trabalho > 16,7 ms | Tempo real |
|---|---:|---|---|---:|---:|---:|---:|---:|---:|
| cima1 | 200 | simples | Original | 60,0 | 16,7 / 16,7 / 16,8 | 19,0 | 1,5 / 2,2 / 2,6 | 0,0 | 100,0% |
| cima1 | 200 | simples | Otimizado | 59,9 | 16,7 / 16,8 / 16,8 | 27,5 | 1,8 / 3,1 / 4,8 | 0,0 | 100,0% |
| cima1 | 200 | simples | Worker | 60,0 | 16,7 / 16,7 / 16,8 | 18,5 | 0,4 / 0,6 / 0,7 | 0,0 | 100,0% |
| cima1 | 200 | 3d | Original | 60,0 | 16,7 / 16,7 / 16,8 | 19,5 | 1,9 / 2,4 / 3,0 | 0,0 | 100,0% |
| cima1 | 200 | 3d | Otimizado | 60,0 | 16,7 / 16,7 / 16,8 | 20,0 | 1,8 / 2,4 / 3,0 | 0,0 | 99,8% |
| cima1 | 200 | 3d | Worker | 60,0 | 16,7 / 16,7 / 16,8 | 20,5 | 1,1 / 1,6 / 3,0 | 0,0 | 100,0% |
| cima1 | 1000 | simples | Original | 59,9 | 16,7 / 16,8 / 16,8 | 25,5 | 7,6 / 9,6 / 11,8 | 0,5 | 100,0% |
| cima1 | 1000 | simples | Otimizado | 60,0 | 16,7 / 16,7 / 16,8 | 22,5 | 6,3 / 8,1 / 11,1 | 0,0 | 100,0% |
| cima1 | 1000 | simples | Worker | 60,0 | 16,7 / 16,7 / 16,8 | 19,0 | 0,6 / 0,9 / 1,1 | 0,0 | 100,0% |
| cima1 | 1000 | 3d | Original | 44,2 | 16,8 / 33,4 / 41,7 | 133,0 | 10,4 / 22,0 / 27,2 | 75,0 | 100,0% |
| cima1 | 1000 | 3d | Otimizado | 47,1 | 16,7 / 33,4 / 33,4 | 116,0 | 9,5 / 17,7 / 20,4 | 32,5 | 99,9% |
| cima1 | 1000 | 3d | Worker | 57,4 | 16,7 / 25,0 / 33,3 | 45,5 | 3,9 / 5,7 / 6,7 | 0,0 | 99,7% |
| cima4 | 200 | simples | Original | 16,2 | 58,4 / 75,1 / 108,4 | 129,5 | 22,2 / 28,5 / 35,9 | 127,5 | 90,6% |
| cima4 | 200 | simples | Otimizado | 24,2 | 41,6 / 50,1 / 50,1 | 194,0 | 4,2 / 6,4 / 8,6 | 0,0 | 99,9% |
| cima4 | 200 | simples | Worker | 25,9 | 33,4 / 50,0 / 50,1 | 207,5 | 1,1 / 1,8 / 1,9 | 0,0 | 99,7% |
| cima4 | 200 | 3d | Original | 47,5 | 16,7 / 33,4 / 33,4 | 109,5 | 9,7 / 13,8 / 18,8 | 8,0 | 99,9% |
| cima4 | 200 | 3d | Otimizado | 51,6 | 16,7 / 33,3 / 33,4 | 76,5 | 8,5 / 11,4 / 15,2 | 3,0 | 100,0% |
| cima4 | 200 | 3d | Worker | 53,8 | 16,7 / 33,3 / 33,4 | 69,0 | 7,1 / 9,3 / 11,3 | 0,0 | 100,1% |
| cima4 | 1000 | simples | Original | 9,2 | 108,3 / 133,4 / 150,0 | 73,5 | 65,1 / 80,2 / 96,9 | 73,5 | 61,1% |
| cima4 | 1000 | simples | Otimizado | 13,2 | 75,0 / 91,7 / 100,1 | 105,0 | 33,3 / 43,6 / 48,6 | 102,5 | 84,1% |
| cima4 | 1000 | simples | Worker | 22,4 | 50,0 / 50,1 / 58,4 | 179,0 | 1,4 / 2,4 / 2,9 | 0,0 | 99,7% |
| cima4 | 1000 | 3d | Original | 15,6 | 66,7 / 83,4 / 100,0 | 125,5 | 60,5 / 80,4 / 88,6 | 125,5 | 91,0% |
| cima4 | 1000 | 3d | Otimizado | 19,9 | 50,0 / 75,1 / 100,0 | 159,5 | 44,6 / 73,0 / 90,9 | 159,5 | 95,2% |
| cima4 | 1000 | 3d | Worker | 37,4 | 25,0 / 33,4 / 50,0 | 180,0 | 21,9 / 30,9 / 37,8 | 300,0 | 99,5% |

#### Criação da simulação na Maratona

Mediana e faixa [mín–máx] de quatro medições por configuração.

| Bolinhas | Ação | Original (s) | Otimizado (s) | Worker (s) |
|---:|---|---:|---:|---:|
| 200 | Testar | 5,05 [4,64–5,39] | 0,61 [0,54–0,75] | 0,64 [0,63–0,65] |
| 200 | Recomeçar | 5,21 [4,50–5,56] | 0,02 [0,02–0,02] | 0,52 [0,47–0,58] |
| 1000 | Testar | 5,39 [5,15–5,49] | 0,69 [0,66–0,73] | 0,78 [0,72–0,81] |
| 1000 | Recomeçar | 5,22 [4,88–5,35] | 0,03 [0,03–0,04] | 0,59 [0,53–0,65] |

### Página estática de comparação

Na branch `pages`, o `index.html` abre duas cópias do Testar com a mesma pista, quantidade, modo e semente `123456789`. A configuração inicial usa Maratona, 1.000 bolinhas e modo simples. O seletor de pista oferece as quatro oficiais, e o Worker pode ser habilitado no lado otimizado. O botão de largada espera os dois lados pintarem o primeiro quadro e usa o mesmo relógio para iniciar os dois no passo 0.

Os contadores usam uma janela móvel de dois segundos. O FPS vem da cadência do `requestAnimationFrame`. A média e o p95 em ms/quadro medem o trabalho síncrono de cada Testar na thread principal. O percentual de tempo real é `100 × passos / (60 × segundos)`. A assinatura da física é coletada no passo 0 e a cada 60 passos. A página compara as duas no último passo em comum. Os iframes dividem recursos, por isso as medidas do navegador acima são feitas com um lado por vez.

No diretório `original/`, só o `externo.js` difere de `c0bf620`. O gancho para `?demo=…` abre o Testar com a pista e a semente escolhidas, espera a largada da página de comparação e envia tempo dos quadros, passos e assinaturas. Os módulos de física e desenho e os demais arquivos são os blobs originais. No diretório `otimizado/`, há o mesmo gancho e o transporte opcional das assinaturas no retrato do Worker, calculadas dentro dele no passo exato. A demo usa caminhos relativos e funciona sob o prefixo do repositório com os cabeçalhos padrão de um servidor estático.

```sh
python3 -m http.server 42817 --bind 127.0.0.1
PLAYWRIGHT_MODULE=/caminho/node_modules/playwright \
  taskset -c 4-11 node bancada/pages.mjs http://127.0.0.1:42817/
```

O teste local serviu o site no subcaminho `/gude-gude-editor/` em `127.0.0.1`. Confirmou o primeiro quadro dos dois lados, a mesma hora de largada no passo 0, os oito contadores em movimento e assinaturas iguais no passo 60. Passou na Maratona com 1.000 bolinhas em modo simples e no Circuito Espacial com 200 em 3D e Worker no otimizado. Os dois casos rodaram sem isolamento de origem, erros de página ou pedidos externos. Conferência de arquivos contra `git archive` confirmou que o único blob mudado na cópia original é `externo.js`.

## Integração otimizado — I2

### A página antiga acoplava os dois testes

No Chromium 157.0.8103.38 do surge, as marcas do `requestAnimationFrame` do original e do otimizado da página `df3b505` saíram com o mesmo PID e TID no rastreamento CDP. Os iframes da mesma origem dividiam a thread principal do renderer, inclusive com o Worker de física habilitado em um deles.

Medi a Maratona (`cima4`) com 1.000 bolinhas, semente `123456789`, viewport de 1.280 × 1.000, DPR 1, Node na CPU 2 e Chromium nas CPUs 4–11. O Canvas 2D e o raster estavam acelerados na RTX 4090 Laptop via ANGLE/Vulkan. Na página antiga, o ensaio solo trocou o outro iframe por `about:blank` após a preparação, preservando tamanho e câmera. Fiz duas rodadas de 8 s por configuração, invertendo a ordem das três condições na segunda. Os valores são medianas das rodadas, cada rodada resumida pela mediana das últimas 16 leituras de sua janela móvel de 2 s. A GPU era compartilhada.

| Visual | Worker no otimizado | Original FPS solo → junto | Otimizado FPS solo → junto | Original tempo real solo → junto | Otimizado tempo real solo → junto |
|---|---|---:|---:|---:|---:|
| Simples | Desligado | 15,3 → 9,6 (−37%) | 27,6 → 9,6 (−65%) | 91,3% → 64,1% | 100,0% → 64,1% |
| Simples | Ligado | 13,6 → 10,5 (−23%) | 34,0 → 10,4 (−69%) | 85,4% → 69,9% | 100,0% → 69,6% |
| 3D | Desligado | 28,1 → 10,6 (−62%) | 39,2 → 10,4 (−73%) | 100,0% → 70,4% | 100,0% → 69,5% |
| 3D | Ligado | 27,3 → 13,5 (−51%) | 57,0 → 13,5 (−76%) | 99,6% → 84,6% | 100,0% → 83,0% |

### Um de cada vez, com o mesmo trecho da corrida

O padrão mede o original por 8 s após o primeiro quadro pronto. Remove o iframe e só então cria o do otimizado, no mesmo lugar e com a mesma configuração. O comparador usa quadros da largada até o quadro que contém a última assinatura comum dentro das duas janelas. Assim, se um lado se adiantar, a tabela compara a mesma parte da corrida. O tempo por quadro mede o callback de atualização e desenho. No Worker, o recebimento dos dados em outra tarefa fica fora desse contador. **Ao vivo** mantém a largada conjunta com aviso de disputa pela thread da aba.

O teste `bancada/pages.mjs` rodou a página sob um subdiretório em loopback, com o mesmo navegador, afinidade e semente do ensaio anterior. Verificou a troca de iframes, as dimensões idênticas de 592 × 580, o motor selecionado, o cancelamento, a largada simultânea ao vivo e as assinaturas.

Uma rodada da página por configuração, original → otimizado. O último passo comum foi 420 em todos os casos, com assinatura `2961b9f2`.

| Visual | Worker no otimizado | FPS | Média (ms/quadro) | p95 (ms/quadro) | Tempo real | Duração do trecho (s) |
|---|---|---:|---:|---:|---:|---:|
| Simples | Desligado | 14,6 → 27,0 | 40,4 → 11,2 | 53,0 → 19,0 | 88,3% → 99,0% | 7,93 → 7,07 |
| Simples | Ligado | 15,8 → 37,7 | 36,8 → 0,9 | 48,2 → 1,5 | 90,5% → 99,2% | 7,74 → 7,06 |
| 3D | Desligado | 29,7 → 38,7 | 31,7 → 23,8 | 48,3 → 38,0 | 94,0% → 96,0% | 7,44 → 7,29 |
| 3D | Ligado | 25,7 → 50,2 | 36,7 → 17,6 | 48,0 → 22,9 | 96,1% → 96,9% | 7,28 → 7,22 |

### Recomeçar reaproveita a preparação do Worker

O Worker guarda o Rapier carregado e a última pista que recebeu. A preparação usa o cache já existente da física, pela identidade da pista montada. Cada reinício cria um mundo e um retrato novos. As mensagens identificam a corrida para descartar retratos antigos. O ensaio de troca de pista registrou um único Worker, envio completo na primeira abertura e na troca, e três reinícios sem reenvio da pista. A saída para o editor encerra a simulação.

Quatro pares na Maratona com 1.000 bolinhas. Medição no botão **Testar** (entrada com a pista oficial inteira) e no **Recomeçar**, até o botão **Largar** ficar habilitado, antes da próxima pintura. A referência desta medição é o otimizado da página `df3b505`. Tempos em ms, mediana [mín–máx].

| Motor | Testar antes → depois | Recomeçar antes → depois |
|---|---:|---:|
| Thread principal | 594,2 [569,8–640,7] → 585,5 [574,3–608,9] | 22,5 [21,9–35,0] → 23,4 [21,3–33,7] |
| Worker | 640,8 [563,7–684,2] → 686,8 [584,9–830,3] | 464,5 [455,2–534,0] → 23,4 [20,9–39,9] |

O Worker reduziu a mediana de **Recomeçar** em 95%. Na primeira criação, as faixas se sobrepuseram.

### Diagnóstico do Testar

A correção da F13 entrou na thread principal e em `/otimizado/` da branch `pages`. A falha de abertura ou de execução do Worker aciona a thread principal com a mesma semente. Se a física também falhar lá, o Testar devolve o editor com o recado. O conteúdo de `original/` foi conferido contra `c0bf620`. A única diferença é o gancho em `externo.js`.

No botão **Testar**, usei Grande Prêmio codificada, 200 bolinhas, os dois checkouts otimizados e as opções com e sem `?worker=1`. WebKit com perfil iPhone 13 e WebAssembly removido mostrou o recado sem pedir o Rapier. Chromium com HTTP 503 no módulo do Rapier mostrou o erro da carga e retornou ao editor. Com canvas temporário sem contexto, o jogo avisou **Continuando em 2D** e a corrida avançou. WebKit com `ctx.filter` ausente desenhou em 3D sem desfoque. Também foi verificada a recuperação quando o Worker falha na abertura ou após o clique de largada.

O conferidor retornou **OK: tudo idêntico ao original** nos oito casos oficiais e nos seis extras. A bancada F4 comparou as assinaturas no passo 600 de `cima1` e `cima4`, com 200 e 1.000 bolinhas, no original, na thread principal e no Worker. As posições atual e anterior coincidiram a cada lote de quatro passos na comparação com o Worker. Na Maratona com 1.000 bolinhas, o reinício no mesmo Worker repetiu a assinatura `dda8fb80`.

A bancada F2 comparou os bytes RGBA a partir de quadros congelados no passo 180, em modo simples e 3D. Foram **zero pixels diferentes** em 384 comparações a DPR 1 e 192 a DPR 2, somando Canvas acelerado e raster por software.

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

## F17 criação (02/12/2026)

As cinco [pistas de estresse da F14](pistas-estresse/README.md) e a Maratona (`cima4`) foram montadas com o mesmo limite de 1.000 lugares do editor. Cada processo mede `montarPista` e `criarSimulacao` em separado, com 200 ou 1.000 bolinhas e semente `123456789`. A medição termina antes da largada. O RSS de pico do processo inclui o Node, as alocações do Wasm e toda a criação. O relógio começa depois dos imports, da leitura do JSON e de `Rapier.init()`. O pico vem de `VmHWM` no Linux, com `maxRSS` nas duas primeiras amostras da Longa/200 (original e otimizado).

No surge (i9-13980HX, Node v26.13.1), usamos a CPU 1 para as três versões. O original veio de `c0bf620` e o otimizado de `213c675`. Foram três rodadas na Longa e cinco nas demais pistas, por lotação, com a ordem das três versões alternada entre rodadas e processo novo em cada amostra. [Medições brutas](criacao-surge-2026-12-02.jsonl).

Foram 168 amostras. A CPU irmã (0) passou 95,2% do tempo ociosa durante os processos, pelos deltas de `/proc/stat`.

Tempos em segundos. Cada coluna de tempo traz as medianas independentes de montar / simulação / total. Para a memória, o valor de cada versão é a mediana dos picos de RSS em MiB, com o maior pico observado entre parênteses.

| Pista | Bolinhas | Original (s) | Otimizado (s) | F17 (s) | RSS original / otimizado / F17 (MiB) |
|---|---:|---:|---:|---:|---:|
| Tudo caro | 200 | 0,265 / 9,491 / 9,765 | 0,244 / 0,669 / 0,913 | 0,234 / 0,394 / 0,637 | 291 (293) / 261 (263) / 239 (239) |
| Tudo caro | 1000 | 0,245 / 9,218 / 9,562 | 0,254 / 0,861 / 1,116 | 0,261 / 0,421 / 0,683 | 292 (294) / 261 (262) / 239 (240) |
| Longa | 200 | 1,182 / 121,975 / 123,157 | 1,208 / 4,913 / 6,121 | 0,436 / 1,981 / 2,418 | 3381 (3446) / 719 (728) / 613 (614) |
| Longa | 1000 | 1,129 / 130,064 / 131,366 | 1,208 / 5,143 / 6,352 | 0,518 / 2,102 / 2,631 | 3156 (3292) / 726 (729) / 613 (614) |
| Diagonal | 200 | 0,131 / 22,259 / 22,390 | 0,129 / 1,149 / 1,269 | 0,031 / 0,475 / 0,503 | 3564 (3613) / 354 (359) / 210 (213) |
| Diagonal | 1000 | 0,130 / 20,720 / 20,860 | 0,144 / 1,205 / 1,354 | 0,028 / 0,475 / 0,503 | 3462 (3517) / 355 (356) / 212 (213) |
| Roletas | 200 | 0,187 / 8,075 / 8,264 | 0,194 / 0,702 / 0,892 | 0,175 / 0,408 / 0,579 | 228 (232) / 238 (245) / 229 (230) |
| Roletas | 1000 | 0,202 / 8,027 / 8,231 | 0,193 / 0,691 / 0,885 | 0,180 / 0,398 / 0,574 | 235 (239) / 246 (248) / 229 (231) |
| Funis | 200 | 0,222 / 11,225 / 11,455 | 0,228 / 0,782 / 1,010 | 0,225 / 0,372 / 0,598 | 256 (262) / 254 (256) / 240 (243) |
| Funis | 1000 | 0,230 / 11,213 / 11,427 | 0,227 / 0,773 / 0,998 | 0,219 / 0,409 / 0,625 | 259 (264) / 256 (259) / 240 (244) |
| cima4 | 200 | 0,193 / 4,738 / 4,921 | 0,192 / 0,559 / 0,751 | 0,154 / 0,329 / 0,493 | 260 (264) / 224 (228) / 197 (200) |
| cima4 | 1000 | 0,184 / 4,868 / 5,052 | 0,178 / 0,589 / 0,767 | 0,158 / 0,347 / 0,504 | 264 (265) / 237 (239) / 203 (206) |

A F17 reduziu a mediana da criação em 30% a 63% frente ao otimizado. Com 1.000 bolinhas, a Longa foi de 6,35 s para 2,63 s e a Diagonal de 1,35 s para 0,50 s.

Para repetir uma amostra na CPU 1, use a mesma bancada para os três checkouts.

```sh
taskset -c 1 node bancada/criacao.mjs /caminho/original longa 1000
taskset -c 1 node bancada/criacao.mjs /caminho/otimizado longa 1000
taskset -c 1 node bancada/criacao.mjs . longa 1000
```

### Onde estava o tempo no `otimizado`

Perfis frios com 1.000 bolinhas. `montarPista` + `criarSimulacao` levaram 1.260 + 4.912 ms na Longa e 135 + 1.094 ms na Diagonal nos processos perfilados. A tabela usa tempo amostrado por pilha, em ms. Coleta de lixo e inicialização aparecem à parte. As amostras de `createCollider` incluem JS e Wasm.

| Etapa amostrada | Longa | Diagonal |
|---|---:|---:|
| Grade fina (`montarCelulas`) | 3.321 (53%) | 686 (52%) |
| Grades grossas de zona, piso e turbo | 456 | 50 |
| Grade das paredes no motor | 185 | 116 |
| Lados das paredes na montagem | 252 | 59 |
| Cruzamentos entre blocos na montagem | 656 | < 1 amostra |
| Geometria da tartaruga/blocos | 5 | 2 |
| Transformações, encaixes e restante da montagem | 168 | 23 |
| Rapier, colisores de parede e porteira | 92 | 4 |
| Rapier, outros colisores | 11 | 7 |
| Rapier, criação de corpos | 4 | 6 |
| Quadrados das peças | 4 | 2 |
| Pontas das paredes | 3 | < 1 amostra |
| Restante da criação | 213 | 40 |
| Coletor | 788 | 229 |
| Imports, inicialização, bancada e ociosidade | 106 | 98 |

`distanciaAoSegmento` sozinha apareceu em 34% das amostras de cada pista. `ligarPecasPerto` só entra em `passo`. A versão original guardava os quadrados em `guardarPeca`, e o `otimizado` os monta em `quadradosDaPeca` na preparação. O Rapier 2D JS 0.14.0 expõe um descritor por chamada em `World`, `ColliderSet` e na interface Wasm. A API dessa versão não oferece inserção em lote. [World](https://unpkg.com/@dimforge/rapier2d-compat@0.14.0/pipeline/world.d.ts) · [ColliderSet](https://unpkg.com/@dimforge/rapier2d-compat@0.14.0/geometry/collider_set.d.ts) · [Wasm](https://unpkg.com/@dimforge/rapier2d-compat@0.14.0/rapier_wasm2d.d.ts).

```sh
taskset -c 1 node --cpu-prof --cpu-prof-name=longa.cpuprofile bancada/criacao.mjs /caminho/otimizado longa 1000
node bancada/top.mjs longa.cpuprofile --criacao
```

### O que mudou na criação

- Piso e zona reaproveitam a transformação quando saem do mesmo polígono. A grade fina faz uma conta por contorno e centro de célula. Os segmentos que podem estar perto usam a projeção e o `Math.hypot` de sempre, com rejeição antecipada pelos resíduos em X e Y. As listas de piso e de zona continuam com as folgas próprias.
- As grades grossas calculam os limites uma vez por polígono. Para paredes com caixa grande nos dois eixos, a montagem e o motor guardam intervalos de linhas por coluna. Uma consulta resolve os mesmos índices da célula, na ordem original, e guarda o resultado ao encontrar uma parede da faixa. A Diagonal tinha 533.603 chaves na grade de paredes do motor antes da compressão.
- A busca de encaixes e o laço de pares de blocos ainda são quadráticos no número de blocos. Na Longa, o custo maior vinha dos pares de polígonos dentro de caixas de blocos sobrepostas. A montagem agora reaproveita os polígonos encolhidos e descarta pares com caixas de polígonos disjuntas antes de procurar cruzamentos. A F12 já cortava a grade fina da caixa inteira da pista. O trabalho que resta nessa grade percorre as células finas das caixas de cada zona ou piso.

### Conferência

As três referências do original deram **OK: tudo idêntico ao original** (8 casos oficiais, 6 extras e 10 de estresse). A comparação antes do passo 1 entre `213c675` e F17 conferiu as 12 pistas das referências, com geometria, células finas, listas de paredes, descritores, ordem, handles e bytes do snapshot do Rapier iguais. Na Longa foram 67.420 criações de corpo ou colisor. Os descritores, a ordem, os handles e os snapshots também bateram nas 12 pistas com `c0bf620`. Nessa checagem isolada, um gancho em `montarCelulas` no original pulou a grade fina, que só é consultada a partir de `passo`. Um ensaio adicional conferiu 81 montagens (23 com sobreposição) e 111.690 consultas de parede, incluindo chaves negativas, colisões de chave e células vazias.

```sh
for ref in bancada/referencia-c0bf620{,-extra,-estresse}.json; do
  node bancada/conferir.mjs comparar . "$ref"
done
node bancada/conferir-criacao.mjs /caminho/otimizado . diagonal

## Integração otimizado — I3

02/12/2026, surge. A partir da I2 (`cf0f375`), entraram a F16 (`1868c92`), a F15 (`8678d1d`) e a F17 (`f50b63a`), que traz as pistas de estresse da F14. O Testar reaproveita a análise completa do editor pela chave da pista e conserva o diagnóstico e o cache da I2. A leitura da velocidade nos choques usa o auxiliar da F1. O Worker manda a lista atual de clarões e o contador acumulado. O conferidor guarda o histórico dos choques na prova extra e mantém a leitura das referências do jogo original. A grade da F16 filtra os pares de blocos e conserva a ordem dos erros de cruzamento. Dentro de cada par, a F17 reutiliza os polígonos encolhidos e filtra as zonas pelas caixas. Também compartilha o contorno entre piso e zona e compacta as grades de paredes da montagem e da física.

### Equivalência com o original

- **Física** — 8 casos oficiais e 6 extras iguais a `c0bf620`. Em `canhoes-cruzados`, a prova adicional de 1.000 bolinhas por 30 s conferiu 406 choques, resumos a cada 6 passos e a assinatura `ed25e4a6`. A referência de estresse também passou nos 10 casos da F14. Na criação, a Maratona e a Longa também mantiveram as grades, os descritores, a ordem, os handles e os snapshots do Rapier. Foram 17.772 e 67.420 criações de corpos ou colisores, respectivamente.
- **Editor** — a F16 comparou 20 definições em três configurações de montagem. Bateram o JSON canônico, os códigos byte a byte quando geráveis e o resultado da leitura. Três PNGs de arrasto bateram byte a byte. Os fluxos de abrir código, gerar e Testar mantiveram o mesmo estado. As montagens do Testar sem alteração foram de 2 para 0.
- **Pixels** — F2 no passo 180, em simples e 3D, com GPU e por software. Zero divergências em 384 comparações a DPR 1 e 192 a DPR 2.
- **Worker** — original, principal e Worker bateram em quatro casos oficiais no passo 600, inclusive no reinício da Maratona com 1.000 bolinhas (`dda8fb80`). Em `canhoes-cruzados`, bateram no passo 1.800 (`ed25e4a6`). A cada lote de quatro passos, o retrato coincidiu com as posições atuais e anteriores, os clarões ativos e o contador. A lista encolheu durante a corrida e o total chegou a 406.

- **Diagnóstico F13** — no checkout integrado e na cópia da comparação, com e sem Worker, a falta de WebAssembly, o bloqueio por CSP, o erro HTTP 503 do Rapier e a falta do Canvas 2D principal devolveram a edição com recado. Sem canvas temporário, o teste avisou e prosseguiu em 2D. WebKit com perfil iPhone 13 e sem filtro de canvas seguiu em 3D. As falhas induzidas do Worker na abertura e na largada acionaram a recuperação na thread principal.

- **Página de comparação** — `bancada/pages.mjs` rodou num subdiretório local. Em **Um de cada vez**, simples e 3D deram `2961b9f2` no passo 420, com e sem Worker. Em **Ao vivo**, os dois motores largaram com o original no passo 0 e as assinaturas bateram no passo 60. A bancada também conferiu o cancelamento e a troca de iframes em série.

### Medição sobre a I2

Cinco pares por caso no surge, Node 26.13.1 na CPU 2 e Chromium 157 nas CPUs 4–11. Os tempos são medianas das amostras de cada lado.

No editor, as pistas sintéticas tinham 200 peças. O arrasto incluiu quatro eventos no mesmo quadro. A opção CPU 4× é a desaceleração do Chromium via CDP. Tempos em ms, mediana [mín–máx], I2 → I3.

| Operação | Pista | Desktop | CPU 4× |
|---|---|---:|---:|
| Arrasto | solta | 99,6 [91,5–108,9] → 7,8 [4,9–11,9] | 371,3 [360,4–413,9] → 21,9 [19,8–33,5] |
| Codificar | conectada | 4,4 [2,4–6,1] → 1,4 [1,1–2,3] | 11,8 [8,1–19,3] → 4,5 [4,2–6,0] |
| Codificar | solta | 95,6 [91,0–105,8] → 1,5 [1,4–1,7] | 337,9 [336,7–389,9] → 5,6 [4,7–5,9] |
| Codificar | mista | 54,9 [46,9–66,5] → 1,3 [1,1–1,6] | 181,9 [176,7–212,7] → 4,7 [4,2–5,9] |
| Montar | conectada | 7,0 [6,9–9,7] → 2,6 [2,2–2,8] | 28,7 [28,2–38,3] → 10,5 [8,3–10,9] |
| Montar | solta | 8,1 [7,8–11,7] → 2,0 [1,7–2,3] | 30,4 [28,7–45,9] → 7,5 [6,7–9,6] |
| Montar | mista | 8,2 [7,8–14,7] → 1,6 [1,5–2,1] | 30,6 [28,8–40,2] → 7,8 [6,1–10,8] |

Em `canhoes-cruzados` com 1.000 bolinhas, cada processo simulou 30 s. A média por passo foi de 3,614 para 3,466 ms na integração da F15 e F16. No conjunto com a F17, foi de 3,267 [3,171–3,747] para 3,246 [3,186–3,417] ms, com ganho mediano pareado de −0,6% [−4,0%–13,4%]. O p50 passou de 2,468 para 2,573 ms e o p99 de 16,925 para 16,630 ms. As faixas se sobrepuseram, e a assinatura `ed25e4a6` bateu nos cinco pares de cada rodada.

A criação fria usa 1.000 bolinhas e um processo por amostra. Os cinco pares alternam qual versão roda primeiro. Montagem, simulação e total são medianas independentes. O pico de RSS inclui todo o processo. Tempos em segundos, mediana [mín–máx], I2 → I3.

| Pista | Montar (s) | Criar a simulação (s) | Total (s) | Pico de RSS (MiB) |
|---|---:|---:|---:|---:|
| `cima4` | 0,202 [0,174–0,206] → 0,131 [0,129–0,189] | 0,604 [0,538–0,653] → 0,365 [0,316–0,382] | 0,810 [0,714–0,856] → 0,496 [0,446–0,567] | 229,8 [226,8–236,8] → 202,3 [201,2–205,7] |
| `longa` | 1,229 [1,051–1,626] → 0,471 [0,376–0,507] | 4,736 [4,374–4,909] → 1,921 [1,830–1,943] | 6,127 [5,476–6,362] → 2,375 [2,261–2,410] | 725,9 [722,0–727,1] → 614,9 [614,0–619,6] |

Para repetir o A/B a partir de `otimizado`, extraia `cf0f375` com `git archive` para o diretório de referência. Aponte `CHROMIUM` para um executável que lance o navegador com afinidade nas CPUs 4–11.

```sh
taskset -c 2 node bancada/editor-f16.mjs medir-integracao /caminho/I2 .
taskset -c 2 node bancada/ab.mjs /caminho/I2 . 2 canhoes-cruzados 1000 30 5
# Para cada pista e versão, repita em processos novos e alterne a ordem.
taskset -c 2 node bancada/criacao.mjs /caminho/I2 cima4 1000
taskset -c 2 node bancada/criacao.mjs . cima4 1000
taskset -c 2 node bancada/criacao.mjs /caminho/I2 longa 1000
taskset -c 2 node bancada/criacao.mjs . longa 1000
```

## Medição oficial — 02/12/2026, surge CPU 14

Original `c0bf620` (confirmado em `upstream/main` antes da bateria) e `otimizado`
`bdc2e2b` na física. A corrida no navegador usa a integração da F19
`c8af61a`. A cópia local da página foi validada em `2e9cc97`.
Intel Core i9-13980HX, Node v26.13.1, semente 123456789 e passo fixo de 1/60 s.
A CPU 14 rodou o Node e a CPU irmã 15 ficou disponível nos blocos de física.
Os blocos e suas execuções foram em série. [Dados da bancada](m1-surge-2026-12-02.jsonl).

### Física nas quatro pistas

Sete pares intercalados por caso. Cada processo roda 3.600 passos de corrida
(60 s). As células mostram mediana [mín–máx], original → otimizado. A última
coluna é a assinatura comum a todos os processos de cada caso.

| Pista | Bolinhas | Média (ms) | p50 (ms) | p95 (ms) | p99 (ms) | Máx. (ms) | Passos > 16,7 ms | Assinatura |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| cima1 | 200 | 0,589 [0,555–0,599] → 0,454 [0,443–0,516] | 0,546 [0,542–0,561] → 0,384 [0,378–0,418] | 0,915 [0,813–0,963] → 0,750 [0,714–1,095] | 3,596 [2,511–3,857] → 3,764 [3,331–3,913] | 22,980 [15,920–30,600] → 22,730 [14,290–25,090] | 1 [0–2] → 1 [0–1] | `a9dbddff` |
| cima1 | 1000 | 2,992 [2,923–3,770] → 2,272 [2,208–2,352] | 2,794 [2,747–3,352] → 2,006 [1,986–2,094] | 4,453 [4,315–7,757] → 3,828 [3,671–4,237] | 9,618 [8,827–14,864] → 8,039 [7,539–8,363] | 51,350 [47,500–54,590] → 47,170 [42,740–64,070] | 5 [2–26] → 3 [2–5] | `882d530b` |
| cima2 | 200 | 0,620 [0,611–0,706] → 0,519 [0,514–0,600] | 0,551 [0,547–0,577] → 0,398 [0,393–0,415] | 1,771 [1,731–2,112] → 1,907 [1,777–1,972] | 4,003 [3,825–4,630] → 4,169 [3,969–4,576] | 32,790 [26,760–33,210] → 26,390 [21,690–88,800] | 1 [1–1] → 1 [1–2] | `c27f23de` |
| cima2 | 1000 | 3,029 [3,014–3,110] → 2,306 [2,290–2,345] | 2,847 [2,823–2,875] → 2,045 [2,030–2,077] | 4,796 [4,663–5,312] → 4,158 [4,035–4,392] | 9,289 [8,933–9,833] → 7,723 [7,214–7,807] | 47,890 [42,990–50,460] → 44,190 [41,850–61,800] | 2 [2–3] → 2 [1–3] | `5d50e853` |
| cima3 | 200 | 0,857 [0,850–0,863] → 0,665 [0,661–0,681] | 0,687 [0,682–0,693] → 0,502 [0,497–0,512] | 2,188 [2,033–2,211] → 1,997 [1,924–2,071] | 4,645 [4,278–4,822] → 3,971 [3,852–4,261] | 30,310 [24,600–37,660] → 28,560 [25,790–31,480] | 1 [1–1] → 1 [1–1] | `383d19ec` |
| cima3 | 1000 | 3,894 [3,862–4,001] → 2,944 [2,910–2,956] | 3,588 [3,559–3,621] → 2,627 [2,609–2,647] | 6,481 [6,393–6,793] → 5,702 [5,630–5,827] | 11,118 [10,785–11,575] → 8,712 [8,432–9,126] | 56,830 [45,700–62,350] → 55,300 [45,040–73,390] | 5 [4–6] → 3 [2–5] | `09d81ae1` |
| cima4 | 200 | 1,657 [1,630–1,692] → 0,882 [0,870–0,900] | 1,412 [1,394–1,437] → 0,634 [0,629–0,648] | 3,076 [2,988–3,163] → 2,330 [2,292–2,370] | 5,990 [5,739–6,163] → 5,078 [4,856–5,413] | 51,930 [45,040–58,340] → 43,960 [39,490–55,270] | 1 [1–2] → 1 [1–3] | `1638a67c` |
| cima4 | 1000 | 7,375 [7,308–7,511] → 3,304 [3,275–3,415] | 6,856 [6,774–6,935] → 2,766 [2,743–2,804] | 9,250 [8,944–10,615] → 6,432 [6,328–6,594] | 18,275 [17,999–19,394] → 11,746 [10,969–14,583] | 85,770 [76,990–90,040] → 71,900 [64,550–80,640] | 53 [47–61] → 11 [9–23] | `4540ee44` |

Na Maratona com 1.000 bolinhas, a média caiu de 7,375 para 3,304 ms por passo
(ganho pareado mediano de 55,5%) e o p99 de 18,275 para 11,746 ms.
Nas pistas `cima1` e `cima2` com 200 bolinhas, o p99 mediano subiu
0,168 e 0,166 ms, respectivamente, com faixas sobrepostas.

### Estresse e criação da simulação

Cinco pares intercalados por pista de estresse, 1.000 bolinhas e 1.800 passos
(30 s), usando as mesmas definições JSON dos dois lados. Tempos em ms por passo
e contagens por execução, mediana [mín–máx], original → otimizado.

| Pista | Bolinhas | Média (ms) | p50 (ms) | p95 (ms) | p99 (ms) | Máx. (ms) | Passos > 16,7 ms | Assinatura |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| tudo-caro | 1000 | 10,324 [10,118–10,614] → 5,573 [5,568–5,675] | 9,451 [9,371–9,651] → 4,855 [4,784–4,882] | 13,389 [13,192–14,907] → 12,986 [11,948–13,348] | 30,528 [27,996–38,097] → 23,279 [21,852–25,012] | 98,870 [90,660–103,240] → 91,390 [81,380–96,550] | 70 [51–75] → 46 [41–48] | `cf8eb0b7` |
| longa | 1000 | 4,132 [4,063–4,220] → 3,207 [3,168–3,306] | 3,789 [3,739–3,818] → 2,935 [2,917–3,020] | 6,473 [6,338–6,549] → 5,316 [5,306–5,390] | 11,375 [10,741–12,204] → 8,377 [7,842–9,038] | 65,790 [65,010–79,830] → 65,710 [58,430–71,620] | 5 [3–7] → 1 [1–2] | `e44d586c` |
| diagonal | 1000 | 3,545 [3,492–3,864] → 2,693 [2,664–2,789] | 3,411 [3,400–3,711] → 2,601 [2,575–2,679] | 4,053 [3,930–4,994] → 3,105 [3,085–3,472] | 7,294 [5,476–8,482] → 6,319 [5,543–6,586] | 47,710 [46,060–52,720] → 46,500 [41,690–48,330] | 3 [2–4] → 2 [1–2] | `0d502b77` |
| roletas | 1000 | 26,784 [26,278–26,931] → 4,474 [4,445–4,509] | 25,920 [25,802–26,276] → 4,062 [4,042–4,143] | 38,309 [36,604–39,241] → 6,578 [6,505–6,684] | 49,888 [48,847–51,223] → 14,328 [13,518–14,815] | 119,270 [105,390–139,710] → 75,290 [69,990–84,520] | 1.576 [1.555–1.615] → 8 [8–13] | `5eb439ff` |
| funis | 1000 | 14,533 [14,281–15,043] → 14,008 [13,726–14,920] | 13,526 [13,406–14,245] → 13,920 [13,560–14,309] | 27,420 [24,553–29,284] → 25,865 [23,327–29,398] | 58,306 [55,504–60,689] → 55,958 [54,113–63,093] | 255,370 [252,940–263,090] → 245,430 [95,400–317,700] | 314 [253–356] → 248 [201–419] | `4c4695e8` |

Na criação são cinco pares alternados por pista, 1.000 bolinhas e processo
novo por amostra. O tempo é a soma de criar o mundo e colocar as bolinhas.
A segunda criação reaproveita a pista montada após liberar o primeiro
mundo e executar GC. O cronômetro exclui a montagem e o GC. Mediana
[mín–máx], original → otimizado.

| Pista | 1ª criação (s) | 2ª criação (s) |
| --- | ---: | ---: |
| cima4 | 3,257 [3,237–3,501] → 0,227 [0,212–0,248] | 3,197 [3,132–3,237] → 0,036 [0,034–0,042] |
| longa | 72,802 [71,825–73,595] → 1,342 [1,314–1,400] | 73,594 [73,383–74,366] → 0,097 [0,086–0,109] |

O original foi extraído com `git archive c0bf620`. Do checkout da bancada,
com `ORIGINAL` e `OTIMIZADO_I3` apontando para as duas versões:

```sh
taskset -c 14 node bancada/ab.mjs "$ORIGINAL" "$OTIMIZADO_I3" 14 cima1,cima2,cima3,cima4 200,1000 60 7
taskset -c 14 node bancada/ab.mjs "$ORIGINAL" "$OTIMIZADO_I3" 14 tudo-caro,longa,diagonal,roletas,funis 1000 30 5
# Repetir para cada versão e pista, alternando a ordem dentro de cinco pares.
taskset -c 14 node --expose-gc bancada/preparacao.mjs "$ORIGINAL" cima4 1000 0
```

### Provas da integração F19

- **Física** — 8 casos oficiais, 6 extras e 10 de estresse passaram em
  `conferir.mjs`. Bateram os resumos intermediários, os contadores e as
  assinaturas finais de `c0bf620`.
- **Pixels** — `desenho.mjs --acao pixels --base c0bf620 --dpr 1,2`
  comparou 384 imagens em DPR 1 e 384 em DPR 2.
  Zero diferenças RGBA em simples e 3D, câmera toda e de perto, com GPU e
  em software.
- **Worker** — quatro corridas oficiais no passo 600 e canhões no passo
  1.800. As assinaturas bateram no original, na principal e no Worker.
  A Maratona com 1.000 também bateu no reinício (`dda8fb80`).
  Os 406 choques e os retratos por lote de quatro passos
  passaram em `worker.mjs prova`.
- **Editor** — 20 definições, três configurações de montagem, códigos,
  leitura e três PNGs de arrasto deram equivalência em `editor-f16.mjs`.
  Os fluxos de abrir código, gerar e Testar produziram o mesmo estado.
- **Página local** — `pages.mjs` comprovou simples sem Worker no passo 420 (`2961b9f2`), simples com Worker no passo 420 (`2961b9f2`), 3d sem Worker no passo 420 (`2961b9f2`), 3d com Worker no passo 420 (`2961b9f2`). A bancada
  confirmou troca serial de iframes, cancelamento e largada em **Ao vivo**
  com e sem Worker, com assinatura igual no passo 60.
  O tree Git de `/original/` coincide com o de `c94fe3f`.

A detecção de Chromium pelos brands e as condições de amostragem,
transformação e pintura do Canvas do recorte dos topos foram preservadas.

### Navegador com GPU

Chromium `157.0.8103.38` nas CPUs 12–15. ANGLE/Vulkan confirmou
Canvas 2D, rasterização e composição acelerados. Renderizador
`ANGLE (NVIDIA, Vulkan 1.4.357 (NVIDIA NVIDIA GeForce RTX 4090 Laptop GPU (0x00002757)), NVIDIA-620.70.6.0)`.

Cinco amostras por célula, em ordens alternadas. Viewport de 1.280 × 720
CSS, DPR 1 e 2, câmera pista toda e 8 s de coleta após 2 s de aquecimento.
A ordem das colunas dentro da célula é original → otimizado → otimizado
com Worker. Cada valor é uma mediana. O tempo na thread principal soma
o callback do Testar e o processamento das mensagens do Worker entre
quadros. Para o tempo real, 100% equivale a 60 passos por segundo.

| Pista | Bolinhas | Visual | DPR | FPS | Principal p50/p95/p99 (ms) | Quadros > 16,7 ms | Tempo real (%) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| cima1 | 200 | simples | 1 | 60,0 → 60,0 → 60,0 | 2,70/3,50/4,20 → 2,40/3,20/3,80 → 0,40/0,70/0,90 | 0 → 0 → 0 | 100,0 → 100,0 → 100,0 |
| cima1 | 200 | 3d | 1 | 60,0 → 60,0 → 60,0 | 2,50/3,30/4,00 → 2,50/3,20/3,80 → 1,70/2,00/2,40 | 0 → 0 → 0 | 100,0 → 100,0 → 100,0 |
| cima1 | 1000 | simples | 1 | 60,0 → 60,0 → 60,0 | 5,10/6,70/8,10 → 4,90/6,10/7,90 → 0,90/1,40/1,60 | 0 → 0 → 0 | 100,0 → 100,0 → 99,8 |
| cima1 | 1000 | 3d | 1 | 60,0 → 60,0 → 60,0 | 5,60/7,60/9,30 → 5,10/6,70/7,90 → 2,40/3,30/4,10 | 0 → 0 → 0 | 100,0 → 100,0 → 100,0 |
| cima4 | 200 | simples | 1 | 31,3 → 45,1 → 46,8 | 10,80/11,80/13,80 → 1,80/2,80/3,50 → 0,90/1,20/1,40 | 0 → 0 → 0 | 100,0 → 100,0 → 100,0 |
| cima4 | 200 | 3d | 1 | 60,0 → 60,0 → 60,0 | 4,90/6,20/7,90 → 4,60/6,00/7,50 → 4,10/5,20/6,40 | 0 → 0 → 0 | 100,0 → 100,0 → 100,0 |
| cima4 | 1000 | simples | 1 | 20,8 → 34,8 → 42,6 | 26,00/33,50/41,40 → 8,40/11,50/14,50 → 1,10/1,50/1,80 | 167 → 1 → 0 | 99,6 → 100,0 → 100,2 |
| cima4 | 1000 | 3d | 1 | 48,4 → 59,6 → 60,0 | 17,00/25,80/31,50 → 8,10/11,80/14,40 → 4,40/6,90/8,70 | 252 → 2 → 0 | 100,0 → 100,0 → 100,0 |
| cima1 | 200 | simples | 2 | 60,0 → 60,0 → 60,0 | 1,80/2,70/3,20 → 1,60/2,40/2,80 → 0,40/0,60/0,80 | 0 → 0 → 0 | 100,0 → 100,0 → 100,0 |
| cima1 | 200 | 3d | 2 | 60,0 → 60,0 → 60,0 | 8,60/9,80/10,90 → 8,50/9,60/11,50 → 8,20/9,40/10,70 | 0 → 0 → 0 | 100,0 → 100,0 → 100,0 |
| cima1 | 1000 | simples | 2 | 60,0 → 60,0 → 60,0 | 4,40/6,40/7,70 → 4,10/5,90/7,00 → 0,70/0,90/1,10 | 0 → 0 → 0 | 100,0 → 100,0 → 100,0 |
| cima1 | 1000 | 3d | 2 | 51,0 → 52,5 → 59,9 | 13,00/17,90/21,50 → 12,50/16,90/19,60 → 9,90/11,20/13,80 | 47 → 24 → 1 | 100,0 → 100,0 → 100,0 |
| cima4 | 200 | simples | 2 | 24,5 → 33,8 → 35,1 | 11,90/14,70/18,20 → 2,60/3,80/4,30 → 1,00/1,30/2,00 | 5 → 0 → 0 | 99,8 → 100,0 → 100,2 |
| cima4 | 200 | 3d | 2 | 59,3 → 60,0 → 60,0 | 7,70/9,10/11,10 → 6,90/8,00/9,60 → 6,20/7,20/8,70 | 0 → 0 → 0 | 100,0 → 100,0 → 100,0 |
| cima4 | 1000 | simples | 2 | 17,1 → 26,5 → 32,3 | 28,00/38,30/43,40 → 9,40/14,70/19,60 → 1,20/1,60/2,20 | 136 → 5 → 0 | 95,0 → 100,0 → 100,0 |
| cima4 | 1000 | 3d | 2 | 33,3 → 41,5 → 53,3 | 27,80/33,90/39,80 → 12,50/18,40/23,30 → 8,10/10,80/13,60 | 265 → 41 → 0 | 100,0 → 100,0 → 100,0 |

Na Maratona com 1.000 bolinhas e DPR 2, o 3D foi de 33,3 para
41,5 FPS no otimizado e 53,3 FPS com Worker. No simples, a mesma pista
foi de 17,1 para 26,5 e 32,3 FPS. O tempo real mede a cadência dos passos
e pode ficar alguns décimos acima de 100% pela posição dos passos nas
bordas da janela amostrada.

A contagem > 16,7 ms considera o trabalho do quadro na principal. Os
intervalos de rAF também estão no arquivo de dados. Para repetir, sirva
as duas versões originais do editor, cada uma em seu subdiretório local,
com barras finais. `CHROMIUM` aponta para um wrapper que executa
`taskset -c 12-15 /usr/bin/chromium "$@"` e `PLAYWRIGHT_MODULE` para a
instalação local do Playwright.

```sh
CHROMIUM_GPU=vulkan taskset -c 14 node bancada/worker.mjs "$URL_ORIGINAL" "$URL_OTIMIZADO" quadros 8 5 1
CHROMIUM_GPU=vulkan taskset -c 14 node bancada/worker.mjs "$URL_ORIGINAL" "$URL_OTIMIZADO" quadros 8 5 2
```

### Editor com 200 peças

`editor-f16.mjs medir-integracao` em Chromium preso às CPUs 12–15.
A bancada do editor usa 1.280 × 800 CSS, DPR 1 e renderização por software.
São cinco pares depois de dois pares de aquecimento em cada caso. A CPU
4× usa throttling no renderizador via CDP. O arrasto cronometra quatro
eventos da biblioteca no mesmo quadro e a pintura desse quadro. Tempos em
ms, mediana [mín–máx], original → otimizado.

| Ensaio | Pista sintética | Desktop (ms) | CPU 4× (ms) |
| --- | ---: | ---: | ---: |
| Arrasto | solta | 65,7 [63,5–72,5] → 4,1 [3,2–6,9] | 257,9 [245,2–282,7] → 16,9 [13,0–24,4] |
| Codificar | conectada | 3,7 [1,6–5,6] → 0,8 [0,7–1,2] | 8,3 [5,5–14,4] → 2,8 [2,5–4,4] |
| Codificar | solta | 64,1 [64,0–67,4] → 1,1 [1,0–1,3] | 275,0 [263,5–303,9] → 4,7 [3,8–5,2] |
| Codificar | mista | 33,4 [33,3–34,2] → 1,1 [0,9–1,4] | 141,1 [138,7–149,5] → 3,9 [3,4–4,1] |
| Montar | conectada | 4,9 [4,4–6,1] → 2,6 [2,1–3,5] | 20,4 [19,6–20,9] → 9,1 [7,0–11,8] |
| Montar | solta | 5,8 [5,4–13,8] → 1,2 [1,2–1,7] | 23,9 [22,8–26,4] → 6,6 [5,2–9,1] |
| Montar | mista | 5,4 [5,3–6,1] → 1,3 [1,1–2,3] | 23,6 [21,2–24,0] → 4,9 [4,3–5,2] |

Na pista solta, o arrasto passou de 65,7 para 4,1 ms no desktop e de
257,9 para 16,9 ms em CPU 4×.

### Parede e mapa caindo

Maratona com 1.000 bolinhas. Node na CPU 14, cinco rodadas por variante.
Usamos o cenário silencioso da F20 (`a764b20`) e os lugares de largada
adiantados das bancadas F8/F10. O relógio forçado começa após 300 passos.
Cronometramos somente `F.passo` nos 300 passos anteriores e nos 300
seguintes, incluindo T0 no segundo intervalo. O pior passo do primeiro
segundo vem dos primeiros 60 passos após o disparo.

Para (a), a bancada usa `estrategia: "ingenua"` e
`consultaIngenua: (p) => B.distanciaNoCaminho(pista, p)`, como na F8.
Para (c), usa os baldes da F20 (`605e6c4`). O mapa usa a implementação
otimizada de `0b22fd2`. Cada amostra roda em um processo novo e as
rodadas alternam a ordem. Tempos em ms, mediana [mín–máx].

| Variante | −5 s (ms/passo) | +5 s (ms/passo) | T0 (ms) | Pior passo do 1º s (ms) | Δ depois − antes (ms/passo) | Assinatura |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Parede (a), projeção global | 7,460 [7,414–7,821] | 34,214 [33,862–34,269] | 55,211 [51,526–56,828] | 55,211 [51,526–56,828] | 26,610 [26,393–26,808] | `1332d98d` |
| Parede (c), baldes F20 | 7,608 [7,487–7,742] | 7,146 [7,000–7,271] | 17,083 [15,114–20,221] | 23,890 [23,007–26,552] | -0,463 [-0,527–-0,336] | `1332d98d` |
| Mapa caindo, otimizado | 7,505 [7,439–7,575] | 7,322 [7,311–7,368] | 7,759 [7,353–8,175] | 21,873 [21,191–24,272] | -0,194 [-0,252–-0,071] | `1332d98d` |

O delta reúne a evolução natural da corrida e o efeito de acionar a frente
nas duas janelas. Na parede (a), o custo médio subiu 26,610 ms por passo.
Na parede (c) e no mapa otimizado, a média da janela caiu. O mapa fez
o primeiro corte no passo 24 do relógio nas cinco rodadas.

### Carga do surge

As amostras são de `uptime` e `/proc/loadavg`, em horário de Brasília.
A ociosidade vem dos deltas de `/proc/stat` para a CPU 15. Nos blocos
Chromium, essa CPU faz parte do conjunto reservado ao navegador.

| Bloco | Horário de Brasília | Load 1/5/15 min no início | Load 1/5/15 min no fim | CPU 15 ociosa |
| --- | ---: | ---: | ---: | ---: |
| fisica-oficial | 04:00:38–04:16:20 | 0,71 / 1,25 / 2,35 | 1,25 / 1,45 / 1,88 | 99,7% |
| fisica-estresse | 04:16:21–04:38:59 | 1,25 / 1,45 / 1,88 | 3,32 / 2,11 / 1,86 | 99,8% |
| criacao | 04:38:59–04:52:02 | 3,32 / 2,11 / 1,86 | 1,22 / 1,44 / 1,68 | 99,8% |
| prova-fisica-oficial | 04:52:14–04:53:02 | 1,03 / 1,39 / 1,66 | 1,49 / 1,46 / 1,67 | 99,8% |
| prova-fisica-extra | 04:53:02–04:53:54 | 1,53 / 1,47 / 1,67 | 1,78 / 1,54 / 1,69 | 100,0% |
| prova-fisica-estresse | 04:53:54–04:56:30 | 1,78 / 1,54 / 1,69 | 2,99 / 1,92 / 1,80 | 99,7% |
| prova-pixels | 04:56:30–05:01:41 | 2,99 / 1,92 / 1,80 | 2,34 / 2,41 / 2,07 | 65,4% |
| prova-editor-dados | 05:01:41–05:01:43 | 2,34 / 2,41 / 2,07 | 2,23 / 2,39 / 2,07 | 100,0% |
| prova-editor-fotos | 05:01:43–05:01:44 | 2,23 / 2,39 / 2,07 | 2,23 / 2,39 / 2,07 | 69,9% |
| prova-editor-fluxos | 05:01:44–05:01:45 | 2,23 / 2,39 / 2,07 | 2,23 / 2,39 / 2,07 | 63,6% |
| prova-worker | 05:01:45–05:02:26 | 2,23 / 2,39 / 2,07 | 4,93 / 2,96 / 2,27 | 68,6% |
| prova-pages | 05:03:26–05:04:57 | 2,96 / 2,81 / 2,26 | 2,60 / 2,64 / 2,25 | 70,8% |
| navegador-dpr1 | 05:05:06–05:28:41 | 2,39 / 2,59 / 2,24 | 1,15 / 1,29 / 1,55 | 71,8% |
| navegador-dpr2 | 05:28:47–05:52:33 | 1,06 / 1,26 / 1,54 | 1,90 / 1,79 / 1,65 | 65,2% |
| editor-medicao | 05:52:35–05:52:46 | 1,90 / 1,79 / 1,65 | 1,76 / 1,76 / 1,64 | 49,6% |
| frentes | 05:52:46–05:55:32 | 1,76 / 1,76 / 1,64 | 2,02 / 1,78 / 1,66 | 99,9% |

Os blocos aguardaram sempre que o load1 estava acima de 4. Os horários e as amostras de espera estão nos dados da bancada.
No DPR 1, o load1 registrado ao fim de cada amostra foi de 1,06 a 2,43. 0 de 120 amostras terminaram acima de 4.
No DPR 2, o load1 registrado ao fim de cada amostra foi de 0,84 a 2,69. 0 de 120 amostras terminaram acima de 4.
