# R6c · Porte da otimizada para a v2.95

Base do Felps: b340a533a79563364de8735aaa85bf66395daf67. Origem das otimizações: ad3970fbfad830a624c7cbb2f41cfcb91eff49da. O porte parte das resoluções da R6a; usa o codificador da v2.95 f96512a e reaproveita os prazos de resposta do Worker A4. A candidata identifica a versão na montagem, na geometria do portal, na miniatura e nos avisos de canhões. Nos snapshots, cada parede mantém um índice lógico e os handles das cápsulas em ordem.

A sonda em janela Xvfb confirmou Chromium 159, canvas 2D e raster acelerados no ANGLE (NVIDIA, Vulkan 1.4.357). O fork serve Pages a partir de `pages-2.9`, na raiz, com build do tipo `legacy`. [GPU](evidencias/gpu.log) · [Ref conferida](evidencias/refs.tsv)

## Física

| Motor da candidata | Bateria | Sondas v2.95 |
| --- | ---: | ---: |
| Principal | 44/44 | 6/6 |
| Worker | 44/44 | 6/6 |

A referência é a série publicada em `origin/bancada-2.95` para b340a53. A unidade de oito processos completou a série do motor principal que começou em fila única e rodou a do Worker pela interface de mensagens do produto no Node. [Série inicial](evidencias/fisica-principal.log) · [Série final](evidencias/fisica.log)

A sonda de recuo avançou a previsão além dos cortes e voltou pelos marcos 12 e 29, preservando as três cápsulas da parede 5. Em ambos os recuos, os handles apontaram para os colisores do mundo restaurado. As três cápsulas ficaram desligadas após o corte. O estado conferido coincidiu com o motor principal da base nos passos 17, 31 e 52. [Recuo do Worker](evidencias/recuo-worker.log)
