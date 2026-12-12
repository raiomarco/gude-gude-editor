# R6c · Porte da otimizada para a v2.95

Base do Felps: b340a533a79563364de8735aaa85bf66395daf67. Origem das otimizações: ad3970fbfad830a624c7cbb2f41cfcb91eff49da. O porte parte das resoluções da R6a; usa o codificador da v2.95 f96512a e reaproveita os prazos de resposta do Worker A4. A candidata identifica a versão na montagem, na geometria do portal, na miniatura e nos avisos de canhões. Nos snapshots, cada parede mantém um índice lógico e os handles das cápsulas em ordem.

A sonda em janela Xvfb confirmou Chromium 159, canvas 2D e raster acelerados no ANGLE (NVIDIA, Vulkan 1.4.357). O fork serve Pages a partir de `pages-2.9`, na raiz, com build do tipo `legacy`. [GPU](evidencias/gpu.log) · [Ref conferida](evidencias/refs.tsv)
