# R6c · Porte da otimizada para a v2.95

A base do Felps é b340a533a79563364de8735aaa85bf66395daf67. As otimizações vieram de ad3970fbfad830a624c7cbb2f41cfcb91eff49da. O porte parte das resoluções da R6a; usa o codificador da v2.95 f96512a e reaproveita os prazos de resposta do Worker A4. A candidata identifica a versão na montagem, na geometria do portal, na miniatura e nos avisos de canhões. Nos snapshots, cada parede mantém um índice lógico e os handles das cápsulas em ordem.

A sonda em janela Xvfb confirmou Chromium 159, canvas 2D e raster acelerados no ANGLE (NVIDIA, Vulkan 1.4.357). O fork serve Pages a partir de `pages-2.9`, na raiz, com build do tipo `legacy`. [GPU](evidencias/gpu.log) · [Ref conferida](evidencias/refs.tsv)

## Física

| Motor da candidata | Bateria | Sondas v2.95 |
| --- | ---: | ---: |
| Principal | 44/44 | 6/6 |
| Worker | 44/44 | 6/6 |

A referência é a série publicada em `origin/bancada-2.95` para b340a53. A unidade de oito processos completou a série do motor principal que começou em fila única e rodou a do Worker pela interface de mensagens do produto no Node. [Série inicial](evidencias/fisica-principal.log) · [Série final](evidencias/fisica.log)

A sonda de recuo avançou a previsão além dos cortes e voltou pelos marcos 12 e 29, preservando as três cápsulas da parede 5. Em ambos os recuos, os handles apontaram para os colisores do mundo restaurado. As três cápsulas ficaram desligadas após o corte. O estado conferido coincidiu com o motor principal da base nos passos 17, 31 e 52. [Recuo do Worker](evidencias/recuo-worker.log)

## Checkpoints e Recomeçar

As 23 pistas repetiram 20 reinícios em cada cenário de largada, checkpoint e mudança de ajuste. A prova conferiu o passo zero e 300 passos por rodada contra um mundo novo de b340a53. A comparação por `Object.is` abrangeu estado cinemático, CCD, resultados, handles e estado de cada cápsula. Nas sete pistas acima da guarda, cada motor executou 427 restaurações do snapshot vazio. A sonda que combina portal em S, bumper espelho e parede segmentada ganhou postes distantes para ativar a guarda real.

| Motor | Pistas | Cenários | Reinícios | Passos iguais |
| --- | ---: | ---: | ---: | ---: |
| Principal | 23 | 69 | 1.380 | 434.700/434.700 |
| Worker | 23 | 69 | 1.380 | 434.700/434.700 |

A primeira passagem da fita comparava campos booleanos e ausentes com os valores que o vetor numérico havia convertido. A fita foi corrigida para comparar a mesma representação nos dois lados. O produto permaneceu no mesmo SHA. [Tomadas por cenário](evidencias/recomecar.jsonl) · [Contagem](evidencias/recomecar-resumo.json) · [Diagnóstico da fita](evidencias/recomecar-ajuste-fita.log)

## Sondas de imagem em janela

As tomadas de controle usam b340a53. Quando o modo Worker está ativo, quem usa o Worker é a candidata. Os dois lados recebem as mesmas poses, câmera e entradas. As fitas fixam os custos internos nos ramos de 2 e 9 ms. A RTX, o canvas 2D acelerado e os DPRs foram conferidos dentro das fitas.

| Sonda RTX com Worker | DPR | Custo interno | Resultado |
| --- | ---: | ---: | --- |
| F73 · Maratona, 1.280 × 720, sem cortes | 1 | 2 ms | 75/75 quadros e abertura |
| R5 · portal, funil, abertura e Maratona com cortes | 2 | 2 ms | 85/85 quadros |
| F85 · pista v2.95 com portal em S, bumper e parede segmentada | 2 | 9 ms | 93/93 quadros, seis cortes e abertura |

As sondas tiveram A/A estável. A matriz completa segue em execução. [F73](evidencias/sonda-f73-rtx.jsonl.gz) · [R5](evidencias/sonda-r5-rtx.jsonl.gz) · [F85](evidencias/sonda-cortes-rtx.jsonl.gz)

## Montagem e primeira rodada da F73

A sonda da montagem alternou a versão nos mesmos objetos de bloco e com o mesmo cache de arrasto. O portal mediu 136,5 → 710 → 136,5 px nas versões v2.9 → v2.95 → v2.9. Os pisos, as paredes, os portais, o bumper, o caminho e a geometria usada pelos avisos coincidiram com a montagem de b340a53. [Sonda da montagem](evidencias/sonda-geo.log)

Na RTX, sem Worker e a 2 ms, 39 dos 40 casos já coincidiram, com 3.225 quadros e 39 aberturas aprovados. O caso Maratona 911 × 697, DPR 1, sem cortes, segue na ampliação do conjunto de hashes da base. A fita guardou duas tomadas inteiras iniciais de b340a53, cinco aberturas de controle e continua coletando a sequência inteira nas tomadas extras. [F73 parcial](evidencias/f73-a-w0-2-parcial.jsonl.gz)
