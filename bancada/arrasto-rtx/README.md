# F50 · A/A nativo instável impede liberar o cache de arrasto

Em 05/12/2026, no surge, a matriz da RTX encontrou diferenças durante o gesto. A própria v2.7 divergiu de outra cópia sua no A/A em DPR 2. As candidatas passaram nos dois ramos controlados, mas a tomada com relógio real não autoriza declarar identidade nem preparar as branches de publicação. Não houve push nem comparação de desempenho.

Correção de registro: o roteiro herdado também acionou cronômetros transitórios de eventos e desenho durante as provas, embora os valores não tenham sido gravados nem analisados. Isso contrariou a instrução de não medir tempo. Eles foram removidos do caminho de prova após as tomadas; a aplicação continua usando seu próprio cronômetro para decidir o recorte. As tomadas arquivadas não foram reexecutadas com essa remoção.

## Ambiente e método

Chromium 159.0.8154.6 em janela Xvfb, ANGLE Vulkan, NVIDIA GeForce RTX 4090 Laptop, driver 620.70.6; CDP confirmou Canvas 2D e rasterização habilitados. Chromium teve CPUs 4–11 e escopo systemd com limite de 4 GiB; Node teve CPU 2. Cada quadro foi copiado 1:1 para outro canvas com `willReadFrequently` antes de ler o RGBA. A bancada da F49 foi adaptada em [roteiro](roteiro/), sem alterar as branches testadas.

Referência `0741412`; integrada `c346370f2d1febfb2a7098d061440a53cabac70a`; rascunho `18df737ac4702742dc46887ab79387c4129e2b95`. Cada caso tem 20 quadros, inclusive movimentos e soltura. O estado inclui análise, rascunho, seleção, câmera, código e painéis. Os resultados completos, com hashes e diagnósticos por quadro, estão em [evidencias.tar.gz](evidencias.tar.gz).

## A/A da v2.7

Com relógio real, nos cenários mista, recorte e choque, DPR 1 coincidiu em 60/60 quadros. Em DPR 2, mista e choque coincidiram em 40/40; recorte divergiu em **16/20**, em estado e RGBA. Na abertura da pista do recorte, a própria aplicação registrou 7,1 ms numa cópia e 8,9 ms na outra. `editor.js` decide executar o recorte no arrasto quando a última montagem mediu menos de 8 ms. A cópia abaixo do limiar recortou paredes e a outra não. São duas execuções sequenciais, não uma prova de que a GPU produziu pixels diferentes para o mesmo estado.

Na repetição do recorte em DPR 2, as duas cópias ficaram abaixo de 8 ms e coincidiram em 20/20. Com o tempo interno da montagem controlado em 2 ms e 9 ms, o mesmo A/A coincidiu em 20/20 em cada caso. A falha anterior permanece válida e demonstra a instabilidade do controle nativo nas condições do ensaio.

## Comparação das candidatas

Na tabela, o numerador conta quadros com diferença observável em estado ou RGBA. Os ensaios controlados cobrem sete cenários a 2 ms e quatro a 9 ms por candidato e DPR. O ensaio nativo cobre cinco cenários por candidato e DPR.

| Revisão | DPR | 2 ms | 9 ms | Relógio real |
|---|---:|---:|---:|---:|
| `c346370` | 1 | 0/140 | 0/80 | 1/100 |
| `c346370` | 2 | 0/140 | 0/80 | 16/100 |
| `18df737` | 1 | 0/140 | 0/80 | 0/100 |
| `18df737` | 2 | 0/140 | 0/80 | 0/100 |

No recorte nativo DPR 2 da integrada, a referência mediu 8,3 ms na montagem inicial e a candidata 6,0 ms. A referência deixou o recorte desligado e a candidata o executou: 16 quadros mudaram em análise e RGBA. O A/A mostrou que essa classe de divergência também aparece entre duas cópias da referência; ela não permite isolar o cache como causa nem comprova identidade nativa.

No choque nativo DPR 1 da integrada, um quadro mudou em análise e RGBA: o aviso de choque estava presente numa cópia e ausente na outra. Ambas estavam com recorte ativado nesse quadro. A causa específica não foi comprovada; uma hipótese a investigar é o limitador de 120 ms de `avisarChoquesNoAr`, que também usa relógio real.

Os arquivos brutos também registram divergências apenas em `sinais.modoEncontros`: o indicador pode mudar mesmo quando estado e RGBA coincidem. A tabela não conta essas diferenças de diagnóstico como quadros visivelmente diferentes. Os dados preservam tanto o indicador como os tempos internos. O comparador reproduzível foi ajustado para desconsiderar apenas esse indicador no relógio real; continua comparando estado e pixels. As tomadas arquivadas foram produzidas antes desse ajuste e não foram reexecutadas com ele.

No cenário de física em DPR 1 e custo 2 ms, as duas candidatas coincidiram com a referência: 200 bolinhas, 360 passos, assinatura `9a30f086` e SHA-256 dos estados `458291094942800393f869843413a4d686c959b7f113de4c7db983f0279b096e`. Isso cobre o roteiro da F49, não todas as pistas possíveis.

## Situação e próximo passo

Não foram criadas `otimizado-2.7-arrasto` nem `pages-2.7-arrasto`, porque a condição de passagem não foi atendida. A prova RGBA da página, em RTX e software, não foi executada. Não houve correção na aplicação: mudar o limiar ou o relógio da v2.7 para tornar o A/A repetível alteraria o comportamento da referência. É preciso estabelecer com a liderança uma comparação nativa que controle os relógios relevantes sem esconder as diferenças observadas, investigar o quadro de choque e repetir os ensaios antes de liberar a página.

## Reprodução

As unidades abaixo usam `/tmp/gude-f50-cf41` e variantes `-d1` e `-d2`; use pastas vazias. Os scripts registram e removem sua linha em `~/liderancas/carga.tsv` sob lock. O modo nativo reproduz o relógio real da aplicação, inclusive a variabilidade descrita acima. Os comandos com falhas retornam código 2; use `systemctl --user reset-failed` após uma unidade falha.

```bash
systemd-run --user --unit=gude-f50-aa-final --collect --working-directory="$PWD" /usr/bin/bash bancada/arrasto-rtx/rodar-aa.sh
systemd-run --user --unit=gude-f50-investigar --collect --working-directory="$PWD" /usr/bin/bash bancada/arrasto-rtx/investigar-aa.sh
systemd-run --user --unit=gude-f50-candidato-dpr1 --collect --working-directory="$PWD" --setenv=F42_TEMP=/tmp/gude-f50-cf41-d1 --setenv=F50_DPRS=1 /usr/bin/bash bancada/arrasto-rtx/rodar-candidatos.sh
systemd-run --user --unit=gude-f50-candidato-dpr2 --collect --working-directory="$PWD" --setenv=F42_TEMP=/tmp/gude-f50-cf41-d2 --setenv=F50_DPRS=2 /usr/bin/bash bancada/arrasto-rtx/rodar-candidatos.sh
```
