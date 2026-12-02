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

## F10 mapa caindo (02/12/2026)

No **Testar → engrenagem → Mapa caindo**, o padrão é **Desligado**. Ao trocar a versão, o teste recomeça com a mesma semente. A primeira chegada dispara um timer de 60 s simulados. **Iniciar queda agora** dispara o mesmo timer e serve também em pista sem final.

### A frente percorre o caminho em 60 s

A frente anda a `comprimentoDoCaminho / 60` e chega à metade no passo 1.800. O último corte acontece no passo 3.600. Em `cima1` são 10.358 px, 173 px/s e 16 cortes. Em `cima4` são 369.607 px, 6.160 px/s e 276 cortes. O cálculo usa os comprimentos acumulados da F8 (`progresso.js`).

**Proposta a confirmar pelo VOD/Felps.** Um pedaço é um bloco inteiro. A frente apaga o bloco ao atingir seu fim, com até um a cada passo. Os 50% aos 30 s são da distância percorrida pela frente. O chão muda em degraus, de acordo com o comprimento de cada bloco. Em uma divisão, as saídas são enfileiradas juntas na ordem dos encaixes. Grupos desconectados saem depois da parte conectada. Peças soltas acompanham o chão mais próximo do seu centro.

Saem no mesmo corte piso, força, paredes, postes, roletas, turbos, funis e canhões do trecho. Quem está no chão que sumiu entra no efeito de queda. Quem está no cano de um funil removido cai no ponto atual. Um voo de canhão continua até pousar e usa o piso ainda presente. Chegada e arco saem junto com o bloco final. Peças de uma caixa saem com ela, e seus pedaços já assentados também somem se perderem o chão.

### Três implementações no mesmo motor

| Versão | Física | Desenho |
|---|---|---|
| Reconstrução integral | Refaz todas as grades e a grade fina a cada corte | Invalida todos os ladrilhos e refaz as duas camadas de sombra |
| Ingênua | Atualiza as grades grossas e reconstrói as células finas tocadas | Refaz as regiões tocadas das sombras e invalida os ladrilhos que as cruzam |
| Otimizada | Atualiza as grades grossas e invalida os atalhos das células finas tocadas. Nessas células, consulta a geometria que sobrou | No 2D, reutiliza os contornos entre cortes. No 3D, para de copiar o bloco apagado. Os vizinhos permanecem no cache |

Os índices, as máscaras e as cópias das grades alteradas pertencem à simulação. As três versões removem os mesmos colisores na mesma ordem. O Rapier 0.14 recebe um `removeCollider` por colisor e um `removeRigidBody` por bolinha. A versão 3D por bloco compõe emendas e sombras separadamente e limita o raster a 0,25 px por unidade da pista. No zoom próximo, o acabamento é mais suave e blocos que entram na tela ainda podem precisar de rasterização.

### Como medir

Node v26.13.1 na CPU 19 do surge. Chromium headless 157 nas CPUs 12–13, com Canvas2D, composição e rasterização acelerados via ANGLE/Vulkan na RTX 4090 Laptop GPU. Foram três pares A/B no recorte de Chromium e cinco no Node a 60 s, com a ordem do par alternada. As faixas das tabelas são o mínimo e o máximo das repetições.

No Chromium, o recorte da F8 usa 1.280 × 720, DPR 1, câmera na pista toda ou seguindo a frente com zoom 0,55, física em todos os passos e desenho real a cada 30 passos. As bolinhas começam adiante, nas mesmas posições da F8. Depois de 5 s de corrida, T0 dispara a frente. O desenho é o tempo da chamada no Chromium com GPU habilitada. Com duas amostras de desenho por segundo, seu p95 coincide com o máximo daquele segundo.

Cada vista tem seu canvas e compartilha a física da execução. Nos casos `cima4` com 0 e 1.000 bolinhas, o mesmo Chromium também capturou DPR 2. As linhas entregues usam DPR 1. A entrega em DPR 1 tem os dois modos e as duas câmeras. A captura em grupo mede o tempo de submissão do desenho e pode compartilhar trabalho e fila gráfica entre vistas.

No Node, as bolinhas partem da largada e a chave dispara após 1 s, para exercitar a remoção simultânea de corpos. Os testes de 15 s e 120 s alteram só a duração no laboratório. O Testar usa 60 s. A reconstrução integral foi cronometrada nos quatro primeiros cortes dos respectivos cenários de controle.

```sh
taskset -c 19 node bancada/mapa-caindo-verificar.mjs
taskset -c 19 node bancada/mapa-caindo.mjs 5 'cima[14]/(0|200|1000)/minuto'
taskset -c 19 node bancada/mapa-caindo.mjs 3 'cima[14]/(0|1000)/(rapido|devagar)' 4 integral,otimizada
taskset -c 12-13 node bancada/mapa-caindo-chromium.mjs http://127.0.0.1:48319 bancada/mapa-caindo 3 '^cima[14]/(0|200|1000)/(3d|simples)/(toda|segue)/1$' 30 0
python3 bancada/mapa-caindo-grafico.py
```

O comando de Chromium espera um servidor estático do repositório na porta indicada. Em outro terminal, rode `taskset -c 12-13 python3 -m http.server 48319 --bind 127.0.0.1`. `PLAYWRIGHT` pode apontar para `playwright/index.mjs`. `RETOMAR=1` preserva capturas completas no destino.

A matriz completa inclui `cima2`, `cima3` e DPR 2. O comando abaixo grava cinco pares em uma pasta separada.

```sh
taskset -c 12-13 node bancada/mapa-caindo-chromium.mjs http://127.0.0.1:48319 bancada/mapa-caindo-completa 5 . 30 0
```

Os códigos das assinaturas de custo são (1) contínuo e proporcional às bolinhas vivas, (2) cresce conforme a frente avança mesmo sem bolinhas, (3) fixo em relação ao número de bolinhas. Os picos são apresentados à parte dos custos recorrentes.

### Física da largada no Node

Mediana [mín–máx] de cinco execuções, cada uma com o minuto da queda e 30 passos de referência. Cada célula mostra **média / p99 / máximo em passo de corte**, em ms.

| Pista | Bolinhas | Ingênua | Otimizada | Quedas |
|---|---:|---|---|---:|
| cima1 | 0 | 0,004 [0,004–0,017] / 0,022 [0,021–0,039] / 1,90 [1,78–12,02] | 0,003 [0,002–0,008] / 0,023 [0,022–0,038] / 0,53 [0,47–1,06] | 0 |
| cima1 | 200 | 0,965 [0,838–1,273] / 1,656 [1,441–8,678] / 3,59 [3,04–11,93] | 0,964 [0,836–1,115] / 1,646 [1,457–1,956] / 2,26 [1,80–10,11] | 4 |
| cima1 | 1.000 | 4,375 [4,211–5,698] / 10,486 [8,940–13,506] / 9,61 [7,45–15,07] | 4,461 [3,892–5,800] / 9,776 [8,027–12,710] / 8,30 [6,19–10,23] | 500 |
| cima4 | 0 | 0,166 [0,164–0,241] / 3,187 [3,089–5,202] / 14,11 [12,36–22,16] | 0,064 [0,057–0,093] / 1,001 [0,852–1,500] / 4,33 [2,00–14,70] | 0 |
| cima4 | 200 | 0,211 [0,199–0,327] / 3,363 [3,011–6,439] / 13,06 [12,20–41,40] | 0,126 [0,110–0,170] / 2,637 [2,258–3,205] / 3,14 [2,33–16,15] | 200 |
| cima4 | 1.000 | 0,418 [0,408–0,513] / 12,681 [12,584–15,729] / 13,53 [12,62–23,11] | 0,349 [0,308–0,413] / 13,846 [12,145–16,527] / 3,85 [3,15–8,75] | 1.000 |

O pico no corte da `cima4` aparece sem bolinhas. O p99 com 1.000 também inclui passos anteriores ao primeiro corte, quando a multidão ainda está no Rapier. Na `cima1`, parte das bolinhas segue viva durante o minuto. Isso aumenta a média da `cima1` com 1.000 em relação à Maratona, mesmo com menos geometria.

As 60 execuções produziram o mesmo estado dentro de cada cenário A/B. A primeira chegada foi verificada na `cima1` partindo do checkpoint perto do final. O timer terminou no passo 3.600, o último corte tirou o último colisor e as três versões deram a assinatura `8d4fd63d`.

O teste de chegada também passou numa integração local com o preparo da F12 (`334bca3`). A versão combinada usou os blocos esparsos de 8 × 8 do cache da F12 e uma cópia privada dos valores por corrida.

### Controle com reconstrução integral

Os picos medianos dos quatro primeiros cortes isolam o custo de reconstruir as grades. Na Maratona vazia, a reconstrução integral leva segundos por corte.

| Pista | Bolinhas | Duração do timer | Pico integral → otimizado (ms) | Quedas até o quarto corte |
|---|---:|---:|---:|---:|
| cima1 | 0 | 15 s | 80,41 → 2,42 | 0 |
| cima1 | 0 | 120 s | 82,84 → 0,79 | 0 |
| cima1 | 1.000 | 15 s | 80,53 → 6,56 | 888 |
| cima1 | 1.000 | 120 s | 89,30 → 10,09 | 66 |
| cima4 | 0 | 15 s | 7.949,89 → 3,02 | 0 |
| cima4 | 0 | 120 s | 8.657,60 → 2,66 | 0 |
| cima4 | 1.000 | 15 s | 8.773,23 → 11,94 | 1.000 |
| cima4 | 1.000 | 120 s | 8.719,69 → 4,85 | 1.000 |

### Chromium · média e pior segundo

Cada célula mostra a mediana de **média / máximo do pior segundo**, em ms. Na física entram os 60 passos de cada segundo. No desenho entram duas amostras por segundo.

| Pista | Bolinhas | Física ingênua | Física otimizada | 3D toda ingênua | 3D toda otimizada |
|---|---:|---|---|---|---|
| cima1 | 0 | 0,005 [0,005–0,008] / 2,80 [2,60–5,10] | 0,005 [0,004–0,005] / 1,10 [1,00–1,10] | 7,40 [7,06–8,71] / 65,10 [52,50–85,60] | 0,19 [0,18–0,19] / 0,60 [0,50–0,60] |
| cima1 | 200 | 0,442 [0,434–0,450] / 6,50 [4,90–7,70] | 0,463 [0,451–0,465] / 2,10 [2,10–4,10] | 7,71 [7,25–7,83] / 58,60 [54,80–65,70] | 0,71 [0,68–0,76] / 2,00 [1,40–6,60] |
| cima1 | 1.000 | 1,589 [1,569–1,721] / 14,80 [13,60–18,40] | 1,571 [1,562–1,653] / 7,80 [7,30–14,10] | 8,74 [8,68–8,91] / 61,40 [61,00–62,60] | 1,42 [1,39–1,47] / 5,90 [4,40–8,10] |
| cima4 | 0 | 0,119 [0,118–0,126] / 8,70 [8,10–13,70] | 0,054 [0,052–0,062] / 2,30 [2,20–21,70] | 76,84 [72,76–77,50] / 240,80 [229,50–242,90] | 3,15 [3,06–3,25] / 11,70 [9,40–11,70] |
| cima4 | 200 | 0,651 [0,637–0,860] / 18,60 [10,40–33,00] | 0,635 [0,547–0,696] / 7,70 [6,20–11,70] | 68,86 [65,10–82,64] / 233,60 [229,60–321,60] | 3,26 [2,90–3,44] / 12,00 [12,00–12,30] |
| cima4 | 1.000 | 3,736 [3,310–3,932] / 38,70 [27,20–50,00] | 3,337 [3,326–3,731] / 34,40 [32,40–50,20] | 96,86 [86,05–97,80] / 323,90 [319,70–328,20] | 7,94 [7,92–9,14] / 40,90 [36,30–41,30] |

### Chromium · todas as vistas do recorte

Medianas de **média / máximo / quadros acima de 16,7 ms**. Cada execução tem 120 quadros amostrados. Os p50, p95 e p99 de cada corrida estão nos resumos.

| Pista | Bolinhas | Visual | Câmera | Ingênua | Otimizada |
|---|---:|---|---|---|---|
| cima1 | 0 | simples | toda | 0,22 / 5,00 / 0 | 0,16 / 0,60 / 0 |
| cima1 | 0 | simples | segue | 0,12 / 0,40 / 0 | 0,06 / 0,20 / 0 |
| cima1 | 0 | 3d | toda | 7,40 / 65,10 / 16 | 0,19 / 0,60 / 0 |
| cima1 | 0 | 3d | segue | 15,60 / 66,90 / 42 | 0,87 / 16,50 / 0 |
| cima1 | 200 | simples | toda | 0,24 / 0,60 / 0 | 0,24 / 0,80 / 0 |
| cima1 | 200 | simples | segue | 0,17 / 1,90 / 0 | 0,11 / 0,40 / 0 |
| cima1 | 200 | 3d | toda | 7,71 / 58,60 / 15 | 0,71 / 2,00 / 0 |
| cima1 | 200 | 3d | segue | 15,82 / 60,70 / 42 | 0,85 / 16,20 / 0 |
| cima1 | 1.000 | simples | toda | 0,37 / 1,80 / 0 | 0,35 / 1,30 / 0 |
| cima1 | 1.000 | simples | segue | 0,26 / 1,20 / 0 | 0,23 / 0,70 / 0 |
| cima1 | 1.000 | 3d | toda | 8,74 / 61,40 / 18 | 1,42 / 5,90 / 0 |
| cima1 | 1.000 | 3d | segue | 16,28 / 62,80 / 44 | 0,98 / 16,00 / 0 |
| cima4 | 0 | simples | toda | 6,78 / 28,10 / 2 | 4,98 / 39,70 / 2 |
| cima4 | 0 | simples | segue | 5,23 / 13,80 / 0 | 0,72 / 5,30 / 0 |
| cima4 | 0 | 3d | toda | 76,84 / 240,80 / 112 | 3,15 / 11,70 / 0 |
| cima4 | 0 | 3d | segue | 53,73 / 125,90 / 119 | 24,69 / 87,70 / 88 |
| cima4 | 200 | simples | toda | 6,04 / 23,20 / 2 | 4,32 / 12,30 / 0 |
| cima4 | 200 | simples | segue | 4,80 / 22,40 / 1 | 0,73 / 2,90 / 0 |
| cima4 | 200 | 3d | toda | 68,86 / 233,60 / 110 | 3,26 / 12,00 / 0 |
| cima4 | 200 | 3d | segue | 48,42 / 111,70 / 119 | 22,59 / 81,00 / 83 |
| cima4 | 1.000 | simples | toda | 7,78 / 20,80 / 6 | 4,83 / 16,10 / 0 |
| cima4 | 1.000 | simples | segue | 6,01 / 17,20 / 1 | 0,98 / 4,80 / 0 |
| cima4 | 1.000 | 3d | toda | 96,86 / 323,90 / 117 | 7,94 / 40,90 / 26 |
| cima4 | 1.000 | 3d | segue | 62,95 / 128,60 / 119 | 25,77 / 91,00 / 88 |

### Degrau em T0 e assinatura de custo

Pista toda em 3D. Cada par mostra a média dos 5 s antes → dos 5 s depois de T0, mediana das repetições, em ms.

| Pista | Bolinhas | Implementação | Física −5 s → +5 s | Desenho −5 s → +5 s | Assinatura (1/2/3) |
|---|---:|---|---|---|---|
| cima1 | 0 | ingenua | 0,01 → 0,00 | 10,68 → 3,21 | 3 por corte |
| cima1 | 0 | otimizada | 0,01 → 0,00 | 0,25 → 0,27 | 3 por corte |
| cima1 | 200 | ingenua | 0,89 → 0,62 | 11,86 → 3,65 | 1 no motor, 3 por corte |
| cima1 | 200 | otimizada | 0,89 → 0,66 | 1,12 → 1,08 | 1 no motor, 3 por corte |
| cima1 | 1.000 | ingenua | 3,17 → 3,08 | 13,35 → 5,39 | 1 no motor, 3 por corte |
| cima1 | 1.000 | otimizada | 3,18 → 3,12 | 2,84 → 2,61 | 1 no motor, 3 por corte |
| cima4 | 0 | ingenua | 0,08 → 0,20 | 36,37 → 136,38 | 3 por corte |
| cima4 | 0 | otimizada | 0,07 → 0,10 | 5,65 → 7,20 | 3 por corte |
| cima4 | 200 | ingenua | 1,86 → 2,12 | 34,38 → 121,71 | 1 no motor, 3 por corte |
| cima4 | 200 | otimizada | 1,91 → 2,30 | 5,89 → 7,58 | 1 no motor, 3 por corte |
| cima4 | 1.000 | ingenua | 9,70 → 11,30 | 55,61 → 179,37 | 1 no motor, 3 por corte |
| cima4 | 1.000 | otimizada | 9,97 → 10,43 | 21,78 → 24,04 | 1 no motor, 3 por corte |

Na `cima1`, a frente leva 14,13 s para atravessar o bloco de largada. Na `cima4`, leva 0,40 s. A janela de T0 da `cima1` observa o timer e o motor antes do primeiro corte. Na `cima4`, o degrau do desenho já aparece vazio e antes de qualquer bolinha ser atingida pela frente. O custo da frente tem assinatura **3 por corte**. A média por segundo varia com a geometria e cai quando sobra menos mapa. A física também tem a componente **1**, que acompanha a população viva. As curvas capturadas não mostram crescimento acumulado do custo ao longo do minuto como na assinatura **2**.

### Comparação parcial com a parede da morte

Mesmo recorte de pista e janela de T0, com as CPUs reservadas de cada frente. Com 200 e 1.000 bolinhas adiante na `cima4`, o degrau mediano da **física do mapa otimizado** foi de **+0,28 e +1,00 ms por passo**, calculado por par de janelas em cada repetição. A referência parcial da F8, repassada pela liderança, foi de **+17,7 e +71,7 ms por passo** com projeção por força bruta por bolinha. A F8 também mediu **+1,9 ms por quadro** de crescimento até o fim ao redesenhar o rastro inteiro. O mapa caindo desloca o custo para o desenho dos cortes e dos blocos frios que entram no quadro. Estes números descrevem as implementações do editor testadas pelas duas frentes.

**Recomendação para o Testar.** Usar a física incremental com o cache por bloco. Na Maratona vazia, isso reduz o desenho na visão da pista toda de 76,84 para 3,15 ms em média. Com 1.000 bolinhas, essa visão passa de 96,86 para 7,94 ms e ainda tem 26 dos 120 quadros amostrados acima de 16,7 ms. Seguindo a frente em 3D, a versão otimizada ficou em 25,77 ms com 1.000 e teve 88 quadros acima do orçamento. Essa vista ainda paga para criar as imagens dos blocos que entram na câmera. O 2D na mesma câmera ficou em 0,98 ms.

As referências original e extra de `c0bf620` terminaram com **`OK: tudo idêntico ao original`** com o recurso desligado. As 36 execuções do Chromium repetiram a assinatura por cenário. O teste da tela confirmou o padrão desligado, a chave imediata, a troca para 3D aos 30 s, o mapa vazio aos 60 s e o reinício.

- [Curva da Maratona com 0 e 1.000 bolinhas](mapa-caindo/curva-cima4.svg)
- [Amostras por segundo](mapa-caindo/) e [resumo de p50, p95, p99, picos de corte e orçamento](mapa-caindo/resumo-chromium.jsonl)
- [Física no Node em 60 s](mapa-caindo/node-minuto.jsonl) e [controle com reconstrução integral](mapa-caindo/node-integral.jsonl)

## F18 ladrilhos (02/12/2026)

Sem parede da morte e sem mapa caindo, a câmera da Maratona já passa do orçamento. Na F10 (`0b22fd2`), com zoom 0,55, a câmera parada na largada custa 7,48 ms com a pista vazia e 7,95 ms com 1.000 bolinhas. Fazendo a mesma viagem da frente a 6.160 px/s, sobe para 45,59 e 47,19 ms. Ligando a queda otimizada, o mesmo trajeto custa 25,99 e 25,13 ms. Nesse último par muda também o renderizador, de ladrilhos para blocos.

Mantendo o cache por bloco da F10 nos dois lados, o controle congela os cortes sem alterar o trajeto da câmera. A diferença entre as medianas mede o custo de andar e o saldo dos cortes, na mesma configuração de render.

| Bolinhas | Parada, cortes congelados | Segue, cortes congelados | Segue, cortes ativos | Efeito da câmera | Saldo dos cortes |
|---|---:|---:|---:|---:|---:|
| 0 | 1,76 ms | 19,08 ms | 17,93 ms | +17,32 ms | −1,15 ms |
| 1.000 | 2,06 ms | 21,08 ms | 18,66 ms | +19,02 ms | −2,42 ms |

O custo dominante dos 25,8 ms históricos da F10 vem da viagem da câmera. O controle atribui cerca de 19 ms ao movimento com 1.000 bolinhas. Os cortes têm trabalho próprio, mensurado no perfil abaixo, e deixam menos mapa para desenhar. O saldo no quadro foi uma redução de 2,42 ms. A captura histórica desenhava mais vistas por amostra, então seus 25,8 ms ficam como referência histórica.

### Perfil da Maratona vazia

Mediana de três capturas do CDP `Profiler` e marcas de tempo no desenho da F10. Cada linha usa as 120 amostras depois do disparo. A coluna de cópias mede `drawImage` na tela. As rampas incluem as cópias entre suas próprias telas auxiliares. O tempo medido na chamada pode incluir espera pelo raster de comandos anteriores.

| Média por quadro | Queda desligada | Queda otimizada |
|---|---:|---:|
| Imagens novas | 3,88 ladrilhos | 1,93 blocos, com sombra e plataforma |
| Geração dessas imagens | 26,87 ms, 6,93 ms por ladrilho | 10,23 ms, 5,29 ms por bloco |
| ↳ Seleção de peças | 2,06 ms | 0,005 ms |
| ↳ Rampas | 22,11 ms | 8,94 ms |
| ↳ Padrão do piso | 0,075 ms | 0,029 ms |
| ↳ Sombras com `filter: blur` | Fora da geração. Os ladrilhos copiam a sombra pronta | 0,15 ms no cenário e 0,12 ms no piso |
| Cópias na tela | 13,05 ms, 40,31 chamadas | 8,31 ms, 28,13 chamadas |
| Atualização da vista após os cortes | — | 1,03 ms |
| Recorte, turbos, pouso e demais operações | 2,8 ms | 1,7 ms |

A amostragem do CDP atribui 66,8% do tempo dentro de `desenharQuadro` a `ladrilho` com a queda desligada e 47,9% a `pintarImagemDoBloco` com a queda ligada. A rampa aparece em 42,4% e 41,9%, respectivamente, já inclusa nessas funções. O limite de dois ladrilhos novos é do nível pedido e da antecipação de vizinhos. O fallback de 4× menos detalhe da F10 também gera ladrilhos quando falta cobertura, o que explica a média acima de dois.

### Antes × depois em 3D

Cada célula mostra **média / p95 / pico**, em ms, e **quadros acima de 16,7 ms** de 120. São medianas de três repetições pareadas. A terceira repetição da Maratona com 1.000 bolinhas foi refeita depois de detectar outro Chromium nas CPUs de medição.

| Pista | Bolinhas | Câmera | Queda | F10 | F18 |
|---|---:|---|---|---|---|
| cima4 | 0 | segue | desligada | 39,40 / 59,40 / 70,50 / 118 | 37,17 / 56,60 / 67,70 / 118 |
| cima4 | 0 | segue | otimizada | 22,61 / 48,10 / 65,50 / 87 | 21,55 / 41,00 / 72,60 / 82 |
| cima4 | 0 | toda | desligada | 5,11 / 6,50 / 22,30 / 1 | 5,01 / 6,00 / 9,00 / 0 |
| cima4 | 0 | toda | otimizada | 4,23 / 8,90 / 27,00 / 1 | 3,49 / 6,00 / 22,00 / 1 |
| cima4 | 0 | parada | desligada | 7,31 / 10,20 / 19,40 / 1 | 7,27 / 9,40 / 22,50 / 1 |
| cima4 | 1.000 | segue | desligada | 40,13 / 61,80 / 95,30 / 119 | 38,18 / 56,90 / 84,70 / 118 |
| cima4 | 1.000 | segue | otimizada | 19,87 / 40,30 / 69,50 / 75 | 19,29 / 41,30 / 60,20 / 71 |
| cima4 | 1.000 | toda | desligada | 17,07 / 26,20 / 28,60 / 40 | 17,29 / 26,00 / 36,80 / 38 |
| cima4 | 1.000 | toda | otimizada | 7,24 / 21,20 / 34,20 / 10 | 7,15 / 19,90 / 26,10 / 9 |
| cima4 | 1.000 | parada | desligada | 7,44 / 10,60 / 25,50 / 1 | 7,38 / 10,90 / 25,10 / 1 |
| cima1 | 0 | segue | desligada | 8,45 / 17,40 / 28,00 / 8 | 8,40 / 17,70 / 25,60 / 8 |
| cima1 | 0 | segue | otimizada | 0,86 / 4,00 / 14,00 / 0 | 0,85 / 3,80 / 15,30 / 0 |
| cima1 | 0 | toda | desligada | 3,24 / 3,80 / 4,70 / 0 | 3,21 / 3,90 / 4,50 / 0 |
| cima1 | 0 | toda | otimizada | 0,20 / 0,30 / 0,60 / 0 | 0,21 / 0,30 / 0,50 / 0 |
| cima1 | 1.000 | segue | desligada | 9,05 / 18,80 / 25,80 / 10 | 8,93 / 18,90 / 25,20 / 10 |
| cima1 | 1.000 | segue | otimizada | 1,07 / 4,50 / 15,30 / 0 | 1,06 / 4,60 / 15,00 / 0 |
| cima1 | 1.000 | toda | desligada | 4,30 / 6,10 / 8,80 / 0 | 4,31 / 6,00 / 8,50 / 0 |
| cima1 | 1.000 | toda | otimizada | 1,38 / 3,50 / 4,80 / 0 | 1,38 / 3,70 / 4,90 / 0 |

Na Maratona vazia com a câmera rápida, a F18 tirou 2,23 ms da média sem as duas mecânicas e 1,06 ms com a queda ligada. Com 1.000 bolinhas, tirou 1,95 e 0,58 ms. O orçamento ainda estoura em 118 de 120 quadros sem as duas mecânicas e em 71 com a queda ligada, no caso de 1.000. Neste último caso, o pico caiu de 69,50 para 60,20 ms e o p95 subiu de 40,30 para 41,30 ms. Na pista toda sem queda, a média com 1.000 passou de 17,07 para 17,29 ms.

### Paridade visual e física

Zero pixels diferentes nos 2.600 quadros comparados. Com a queda desligada, a referência é `c0bf620` (1.040 quadros). Com a queda otimizada, a referência é a mesma versão na F10 (1.040). Na queda ingênua, a referência é a F10 ingênua (520 quadros sem bolinhas). Foram comparados `cima1`, `cima4`, câmera seguindo e pista toda.

Os dois desenhos ligados da própria F10 já divergiam. Na Maratona vazia, a comparação direta entre F10 ingênua e otimizada deu diferenças nos 26 de 26 quadros, inclusive antes do primeiro corte, chegando a 404.524 pixels diferentes num quadro de 921.600. A versão por bloco limita a escala a 0,25 e compõe as emendas por bloco. A F18 conservou o visual de cada versão correspondente.

Os conferidores padrão e extra terminaram com **`OK: tudo idêntico ao original`** nos 14 cenários. O teste do mapa caindo também passou, com assinatura `8d4fd63d` nas três versões e o último corte no passo 3.600.

[Resultados por repetição, perfil e comparações de pixels](ladrilhos/resultados.jsonl)

### Experimentos com a câmera seguindo a frente

Maratona vazia, uma vista por vez. Cada célula é a mediana das três médias por corrida, em ms. O controle da segunda rodada deu 44,64 ms com a queda desligada e 21,48 ms com a queda ligada. Os experimentos com a rampa partem do pacote com índice, telas por tamanho e turbo sob demanda. A antecipação e o worker partem da F10. O ensaio de pixels de cada protótipo lê 26 quadros no percurso.

| Candidato | Desligada | Otimizada | Pixels e decisão |
|---|---:|---:|---|
| Índice por ladrilho | 40,24 | — | 0/26 diferentes. As consultas conservam a ordem e as margens de antes. Entrou na F18 |
| Antecipação por direção | 43,07 | 19,92 | 0/26 diferentes em cada modo. A ordem dos vizinhos mudou nos ladrilhos. No cache por bloco, o deslocamento previa a próxima janela e a fila aceitava até dois blocos quando sobravam 8 ms de prazo ocioso. Mediana de 117 pedidos e zero aproveitados |
| `OffscreenCanvas` em worker | — | 24,26 | Mediana de 36 blocos aproveitados. O caminho com transferência por `ImageBitmap` alterou 10/26 quadros, com até 7.333 pixels diferentes |
| Índice, telas da rampa por tamanho e fases de turbo sob demanda | 41,99 | 20,53 | 0 diferenças no recorte inicial. As fases usam o mesmo piso e as mesmas paredes do primeiro quadro do turbo |
| As três telas pequenas da rampa na CPU | 41,29 | 20,15 | 0/26 diferentes em cada modo. Entrou na F18 junto com as demais melhorias |
| `Path2D` nas linhas sem pontas soltas | 41,67 | 20,36 | 0/26 diferentes em cada modo. Ganho pequeno frente ao custo de manter outro caminho de desenho |
| Recortar as telas da rampa aos limites do piso | 39,35 | 19,21 | 0/26 diferentes desligada. A queda ligada alterou 4/26 quadros. Recortar só direita e fundo, sem mudar a origem, ainda alterou 3/26 |
| Sombras e imagens estáticas também na CPU | 42,75 | 19,58 | 0/26 diferentes em cada modo. A F18 aplicou o modo de leitura às telas pequenas da rampa |
| `ImageBitmap` nas cópias da rampa, na thread principal | 51,12 | 21,43 | 26/26 quadros diferentes em cada modo |

### Como repetir

Chromium 157.0.8103.38 nas CPUs 12–13 do surge. O CDP `SystemInfo.getInfo` confirmou Canvas2D, composição e rasterização acelerados em ANGLE/Vulkan na RTX 4090 Laptop GPU. Node e servidor estático na CPU 19. Cada corrida usa 1.280 × 720, DPR 1, cinco segundos de aquecimento, semente `123456789` e 120 quadros medidos a cada 30 passos. O cronômetro envolve `desenharQuadro`. A física corre nos 60 passos de cada segundo simulado. Essa cadência reproduz o salto de câmera entre as amostras da F10.

No modo `pares`, antes e depois compartilham a mesma física. Cada vista guarda seus caches, tem seu próprio canvas e desenha numa chamada separada de `requestAnimationFrame`. A ordem A/B inverte no segundo dos três ensaios. A comparação de pixels `pixels-pares` lê os quatro canais a cada quadro amostrado, incluindo os dez de aquecimento, com passo, fração 0,5, relógio e câmera iguais.

Monte um diretório estático local com `base/` (arquivo de `git archive 0b22fd2` extraído), `original/` (`c0bf620`) e `f18/` (link para esta worktree). Rode `taskset -c 19 python3 -m http.server 48327 --bind 127.0.0.1 --directory DIRETORIO` e encerre o servidor após os ensaios. A variável `CHROMIUM` aponta para um executável que chama `exec taskset -c 12-13 /usr/bin/chromium "$@"`. `PLAYWRIGHT` pode apontar para `playwright/index.mjs`.

```sh
casos='^cima[14]/(0|1000)/(segue|toda)'
taskset -c 19 node bancada/ladrilhos-chromium.mjs http://127.0.0.1:48327 pares "$casos/(desligada|otimizada)$" base,f18
taskset -c 19 node bancada/ladrilhos-chromium.mjs http://127.0.0.1:48327 pares '^cima4/(0|1000)/(segue|parada)/(otimizada|sem-cortes)$' base
PIXELS_EXATOS=1 taskset -c 19 node bancada/ladrilhos-chromium.mjs http://127.0.0.1:48327 pixels-pares "$casos/desligada$" original,f18
PIXELS_EXATOS=1 taskset -c 19 node bancada/ladrilhos-chromium.mjs http://127.0.0.1:48327 pixels-pares "$casos/otimizada$" base,f18
PIXELS_EXATOS=1 taskset -c 19 node bancada/ladrilhos-chromium.mjs http://127.0.0.1:48327 pixels-pares '^cima[14]/0/(segue|toda)/ingenua$' base,f18
taskset -c 19 node bancada/ladrilhos-chromium.mjs http://127.0.0.1:48327 pixels '^cima4/0/segue/otimizada$' base:ingenua,base:otimizada
taskset -c 19 node bancada/conferir.mjs comparar "$PWD" bancada/referencia-c0bf620.json
taskset -c 19 node bancada/conferir.mjs comparar "$PWD" bancada/referencia-c0bf620-extra.json
taskset -c 19 node bancada/mapa-caindo-verificar.mjs
```

Para o perfil, copie `base/` para `perfil/` e rode `python3 -I bancada/ladrilhos-perfil.py DIRETORIO/perfil/desenho.js`. Em seguida, use `taskset -c 19 node bancada/ladrilhos-chromium.mjs http://127.0.0.1:48327 perfil '^cima4/0/segue/(desligada|otimizada)$' perfil`. Com `PERFIL`, o comando salva os arquivos `.cpuprofile` no prefixo indicado.

## Perfil (cima4, 1000 bolinhas, 20 s)

- 42% em JS do jogo (`fisica.js`): `distanciaAoSegmento` 14%, `dentroDoPoligono` 8%, `varrerPasRapidas` 5%, `passo` 4%
- 21% na cola JS do Rapier (wasm-bindgen): `__wrap` 15%, `__destroy_into_raw` 5% — objetos criados a cada `translation()`/`linvel()`/`rotation()` por bolinha por passo
- 7% coletor de lixo (consequência do item acima)
- só ~28% é a física em WASM de verdade
