# F84 — queda de blocos na v2.9

Nenhum protótipo reuniu igualdade de RGBA e ganho sem piora acima do A/A. A entrega fica no diagnóstico local, sobre `origin/bancada-2.9` em `240b787`. O alvo de código foi `origin/otimizado-2.9` em `fbe8957`. A página de ensaio `2f54f09` aplica o diff de `b34738d` em `otimizado/` sobre `6f3d86e`. A comparação de blobs confirmou o mesmo desenho.js no aplicativo e na página de ensaio. [Patches e SHAs](prototipos/revisoes.tsv)

## Física

O recorte final da sombra, `652326a`, passou em **44/44** na CPU 18 com `bancada/conferir.mjs` e as cinco referências `referencia-a174470*.json` de `origin/bancada-2.9`. Conferi os seis arquivos byte a byte antes de executar. [Assinaturas](evidencias/fisica-sombra-precisa.log)

## Triagem de imagem

Usei a v2.9 do Felps em `a174470` como referência de RGBA e a otimizada `fbe8957` como base dos protótipos e do A/A de desempenho. A primeira triagem reutiliza a matriz F73 em 1280 × 720 com a Maratona e a Tudo Caro, quedas, SwiftShader, DPR 1 e 2 e Worker ligado. O custo dos ladrilhos alterna entre 2 e 9 ms na agenda da F73. Os índices de quadros nos dados são baseados em zero.

| Protótipo | SHA local | Quadros RGBA divergentes | Aberturas iguais |
|---|---|---:|---:|
| Foto da plataforma do bloco durante o tremor | `40ee77c` | 21 de 90 | 1/1 |
| Recorte direto da sombra | `502eb80` | 288 de 360 | 4/4 |
| Recorte com uma verificação de matriz | `2339d85` | 2 de 90 | 1/1 |
| Ladrilho vazio sem canvas nos dois DPRs | `782dd46` | 5 de 360 | 4/4 |
| Recorte com as duas verificações de arredondamento | `652326a` | 0 de 360 | 4/4 |
| Restauração só da matriz nas bolinhas em queda | `33db75f` | 0 de 360 | 4/4 |
| Cache da rampa com os mesmos pisos e paredes | `b34738d` | 0 de 360 | 4/4 |

Os hashes de física e de poses coincidiram nesses quadros. O primeiro ensaio da foto termina ao encontrar divergências. A foto mantém a pintura do cenário, a sombra vermelha, a máscara e o vermelho no destino. Só o desenho da plataforma passa pela superfície intermediária. Os 21 quadros diferentes caem nos três intervalos de tremor da Maratona em DPR 1.

O recorte direto da sombra diverge antes do primeiro corte. O primeiro controle de escala e origem em ponto flutuante reduz o caso da Maratona em DPR 1 de 78 divergências para duas, nos quadros 80 e 81. O último protótipo também verifica a largura calculada pelo arredondamento das duas bordas e a translação com e sem arredondamento do produto.

A versão que dispensa canvases vazios nos dois DPRs diverge em cinco quadros de DPR 2. Na Maratona, o quadro 78 diverge em 340 pixels perto da borda do piso, com diferença máxima de dois níveis RGB e alfa idêntico. Repeti o caso com a v2.9, a otimizada e os dois protótipos. A v2.9, a otimizada e o protótipo restrito ao DPR 1 dão o mesmo RGBA nesse quadro. O protótipo que também altera DPR 2 reproduz os desvios nos quadros 78 e 87. [Captura original](evidencias/quadro78-original.png) · [Captura da candidata](evidencias/quadro78-vazio.png) · [Comparação RGBA](evidencias/quadro78-diferenca.jsonl)

Os protótipos descartados por RGBA mantêm suas divergências na auditoria. O recorte de quedas fora da tela de `51d777d` já tinha sido ensaiado na F79. [Patches e SHAs](prototipos/revisoes.tsv)

## Seis cortes na Tudo Caro reprovam o recorte final da sombra

Com SwiftShader, Worker ligado e custo de 2 ms, os dois controles da v2.9 repetiram todos os hashes. O recorte final gerou 45 divergências de 93 quadros em cada DPR, com seis cortes por tomada. O contador registrou 45 cópias recortadas em 93 tentativas por DPR. A abertura e os estados coincidiram. Os ensaios da Maratona dessa rodada pararam porque o bloco saiu do enquadramento ao seguir o líder. O roteiro revisado segue o deslocamento de uma bolinha próxima e verifica o enquadramento em cada quadro de tremor. [Dados e contagem](evidencias/extra-contagem-b-w1-2.jsonl.gz)

## Desempenho com três pares e A/A

As versões A e A/A usam `fbe8957`. O cálculo compara cada candidata à média dos dois controles do par e resume os três deltas pela mediana. O A/A é a mediana de `|A − A/A| / média`, em percentual. Uma piora acima do A/A mediano ou em dois dos três pares reprova. A fita registra o tempo por quadro com flush. A janela também registra FPS e p95 dos intervalos entre quadros.

Usei X11/Xvfb e Chromium 159 em scopes de 4 GiB. O perfil A usa RTX com CPU a 4× nas CPUs 4–11. B e C usam SwiftShader a 4× e 6× nas CPUs 20–27. Node fica na CPU 28. Os ensaios registram carga e resultados por tomada. Todos os casos de desempenho usam Worker ligado. [Resultados por par](evidencias/resumo-desempenho.jsonl)

A variante de ladrilhos vazios restrita a DPR 1 perdeu **19,3% de FPS** na janela B da Maratona, ante **12,8%** de A/A. O p95 aumentou **21,0%** ante **9,1%**. Na Tudo Caro em DPR 2, a fita inteira terminou com mediana dentro do A/A e piora acima do controle em dois pares. As regressões ocorrem na mesma série em que o p95 da janela B da Tudo Caro em DPR 1 caiu **11,7%** ante **3,8%**. [Fita B](evidencias/ganho-fita-b.jsonl.gz) · [Janela B](evidencias/ganho-janela-b.jsonl.gz)

A restauração só da matriz ganhou **4,8% de FPS** na janela B da Tudo Caro em DPR 2, ante **0,9%** de A/A. O p95 piorou **11,0%** ante **7,3%**, com piora além do controle em dois pares. As duas janelas do recorte final da sombra ficaram dentro do A/A. [Matriz das bolinhas](evidencias/ganho-matriz-janela-b.jsonl.gz) · [Recorte final](evidencias/ganho-sombra-precisa-janela-b.jsonl.gz)

O cache da rampa usa três pares em A, B e C para Maratona em DPR 1 e Tudo Caro em DPR 2. Cada fita tem 24 quadros medidos. Os valores mostram o delta pareado e o A/A, em percentual.

| Perfil | Pista e DPR | Fita inteira | Intervalo com corte na fita | FPS da janela | p95 da janela |
|---|---|---:|---:|---:|---:|
| A | Maratona, 1 | -0,25 / 1,77 | -1,37 / 1,18 | +3,35 / 4,23 | +2,62 / 11,59 |
| A | Tudo Caro, 2 | -1,11 / 1,64 | +0,52 / 1,52 | -15,04 / 33,62 | **+35,30 / 17,44** |
| B | Maratona, 1 | +1,25 / 4,54 | **+2,14 / 1,61** | +7,64 / 21,25 | -1,21 / 21,59 |
| B | Tudo Caro, 2 | -0,93 / 1,44 | -1,11 / 0,59 | -6,44 / 14,38 | +17,36 / 30,82 |
| C | Maratona, 1 | **+0,66 / 0,40** | **+1,35 / 0,69** | -0,80 / 6,39 | -0,77 / 7,39 |
| C | Tudo Caro, 2 | **+2,07 / 1,45** | **+1,14 / 3,99** | -3,14 / 15,59 | +5,64 / 13,29 |

## Provas do cache da rampa

| Raster | F73 sem Worker | F73 com Worker | Aberturas F73 |
|---|---:|---:|---:|
| SwiftShader | 3.300/3.300 | 3.300/3.300 | 80/80 |
| RTX | 3.300/3.300 | 3.300/3.300 | 80/80 |

Comparei os hashes quadro a quadro com as referências F73 de `origin/aud/otimizado-2.9`, conferidas byte a byte após descompressão. As quatro séries cobrem DPR 1 e 2, cinco tamanhos e as duas pistas com e sem cortes. O relógio da F73 alterna os custos de 2 e 9 ms. Todos os hashes de física também coincidiram. [Resumo por modo](evidencias/resumo-imagem.jsonl)

A bateria adicional tem 93 quadros por tomada e seis cortes por pista. Nos três primeiros cortes a câmera acompanha o deslocamento de uma bolinha próxima ao bloco. Nos três últimos fica parada junto ao piso. Todos os cortes têm nove quadros de tremor, com início, meio e fim, e cinco quadros de queda. Os controles da v2.9 ficaram estáveis. O modo com Worker reutiliza os controles da v2.9 do mesmo raster e custo.

| Raster | Quadros extras | Quadros divergentes | Aberturas | Cortes |
|---|---:|---:|---:|---:|
| SwiftShader | 1.488 | 398 | 16/16 | 96 |
| RTX | 1.488 | 398 | 16/16 | 96 |

Nos dois rasters e nos dois modos de Worker, a bateria aponta 98 divergências a 2 ms e 101 a 9 ms. Todos os estados de física coincidem. [Resumo por raster e custo](evidencias/resumo-imagem.jsonl)

### A própria otimizada reproduz 98 hashes por raster

Repeti as quatro tomadas de cada raster a 2 ms sem Worker com `fbe8957`, usando os controles da v2.9 da mesma fita. A base reproduz exatamente todos os 98 hashes divergentes observados em `b34738d` nesse recorte, em cada raster. A Maratona tem dois quadros em DPR 1 e seis em DPR 2. A Tudo Caro tem os mesmos 45 quadros estacionários em cada DPR. Essa comparação identifica a origem na otimizada publicada para as tomadas repetidas. O critério de igualdade com `a174470` continua reprovando a bateria. [SwiftShader](evidencias/comparacao-extra-base-b.jsonl) · [RTX](evidencias/comparacao-extra-base-rtx.jsonl)

Na R5, os controles gravados na F82 e F83 servem de referência quando uma tomada nova de `a174470` reproduz seus hashes no mesmo raster, DPR e Chromium. O estado da candidata é comparado à tomada nova. Se a tomada nova diverge do arquivo, o roteiro volta aos controles novos em A/A. O JSONL informa quais casos reutilizaram os hashes.

A R5 fechou todas as 84 tomadas. A página fechou a série de 2 ms nos dois rasters. A unidade atingiu o teto de execução reservado para liberar a máquina e consolidar a auditoria dentro das 3 h da F84. A série de 9 ms registrou 256 quadros completos na RTX e 224 em SwiftShader, todos em DPR 1 e iguais. Ficaram pendentes dois casos de DPR 1 em SwiftShader e a etapa de DPR 2 nos dois rasters. [Encerramento da unidade](evidencias/fim-unidade-imagem.log)

### Editor, página lado a lado e R5

| Fluxo | SwiftShader | RTX |
|---|---|---|
| Editor | 1296/1296 iguais, 8/8 casos | 1296/1296 iguais, 8/8 casos |
| Página | 736/736 iguais, 46 casos, 2 e 9 ms | 768/768 iguais, 48 casos, 2 e 9 ms |
| R5 | DPR 1 com 540/540 quadros e 0 divergências<br>DPR 2 com 540/540 quadros e 0 divergências | DPR 1 com 540/540 quadros e 0 divergências<br>DPR 2 com 540/540 quadros e 0 divergências |

Os totais indicam apenas quadros registrados em disco. O plano completo da página cobre 64 casos por raster com custos de 2 e 9 ms. A R5 cobre 540 quadros por DPR em cada raster. [Contagens](evidencias/resumo-imagem.jsonl) · [Conferência](evidencias/conferencia.jsonl) · [Etapas e horários](evidencias/etapas-imagem-diagnostico.log)

## Reprodução local

Os scripts de F83 e F81 preparam as referências e lançadores. Os patches usam contexto zero e partem de `fbe8957`. As revisões da tabela são objetos Git locais. Para reconstruir um protótipo sem o objeto, aplique seu patch com `git apply --unidiff-zero` em um checkout da base e use a revisão reconstruída na chamada do ensaio.

```bash
pasta_f84=$(mktemp -d /tmp/gude-f84.XXXXXX)
bash bancada/f84-queda-tremor/roteiros/preparar.sh "$pasta_f84"
prova="$pasta_f84/prova"
F84_MAX_SEC=1600 "$prova/lancar-f84.sh" prova-fisica bash "$prova/fisica-f84.sh" 652326a
until ! systemctl --user is-active --quiet gude-f84-prova-fisica.service; do sleep 5; done
F84_MAX_SEC=3600 "$prova/lancar-f84.sh" prova-perfis bash "$prova/ganho-perfis.sh" b34738d
until ! systemctl --user is-active --quiet gude-f84-prova-perfis.service; do sleep 5; done
F84_MAX_SEC=5400 "$prova/lancar-f84.sh" prova-imagem bash "$prova/imagem-diagnostico.sh" b34738d 2f54f09
until ! systemctl --user is-active --quiet gude-f84-prova-imagem.service; do sleep 5; done
node "$prova/resumir-imagem.mjs" "$prova/f81/evidencias" "$prova/f81"
```

O lançador consulta a carga antes de cada unidade. A unidade registra a própria linha de GUDE sob `flock` e retira a linha no `trap EXIT`. Os JSONL são gravados a cada tomada. [Preparação](roteiros/preparar.sh) · [Resumo de imagem](roteiros/resumir-imagem.mjs) · [Resumo de desempenho](roteiros/resumir-f84.mjs)
