# F110 · A base reproduziu os oito hashes de 13+17

**15/12/2026 · Os oito passam.** Recomendo liberar o porte 13 quanto a este bloqueio de imagem, sem ajuste de desenho. A [tomada 85](dados/tomada85.jsonl) da v2.97 com o Worker de bancada reproduziu **32 de 32 quadros** da dupla, inclusive a sequência de oito que faltava na R8b-2. O verificador comparou os oito RGBA descompactados byte a byte. A tomada 75 com espera repetiu os 12 quadros do prefixo. O trio 13+14+17 já tinha passado na R8b-2. Nada foi alterado nas candidatas ou na publicação.

## O que rodou

O [histórico das 900 tomadas](historico.md) discrimina lotes, ordem das candidatas, estado e SHA da referência. O controle é a árvore `be8a6d67` montada sobre `d0b95ec` pelo Worker independente da R8b-2. Mesma câmera efetiva e mesmos campos de estado registrados, com a simulação pausada no passo zero. Chromium 159.0.8154.6 em janela Xvfb, ANGLE NVIDIA Vulkan na RTX 4090 Laptop, canvas e raster acelerados, DPR 1, 1280 × 720, custo de 2 ms. As 900 anteriores já incluíam 597 tomadas em trios de páginas e 300 em pares.

A F110 fez 100 lotes de três páginas da base por série. Cada página tem um contexto novo no mesmo navegador da série. Na série completa, duas tomadas sequenciais de referência precederam os lotes, como antes da dupla. A F110 substituiu os três códigos do lote original por três controles. O histórico de cenas anteriores do processo da R8b-2 e o escalonamento exato da GPU não foram recriados. O nome de arquivo `trio` indica três páginas da **base**.

| Condição | Quadros por tomada | Tomadas | Acertos por alvo | Sequência que coincidiu |
|---|---:|---:|---:|---|
| [Concorrência original](dados/trio.jsonl.gz) | 32 | 300 | 1 | 85, primeira página do lote 29 |
| [Espera e carga](dados/ambas.jsonl.gz) | 12 | 300 | 0 | — |
| [Só espera](dados/espera.jsonl.gz) | 12 | 300 | 1 | 75, terceira página do lote 25 |
| [Só carga](dados/carga.jsonl.gz) | 12 | 300 | 0 | — |

A [espera ocupada](adaptar.py) usa o relógio real no primeiro `preparar(d)`. Os 3,25 ms nominais vêm da diferença de medianas da R8b-2 entre 73,45 e 70,2 ms, medida lá com desaceleração de CPU 4×. É uma perturbação de ordem de grandeza. Adicionar tempo não simula acelerar a base. A mediana real foi 3,3 ms nas duas séries, com faixa de 3,3 a 6,5 ms isolada e 3,3 a 3,6 ms com carga. O relógio de teste segue igual. A [carga leve](ocupar.py) ocupa a CPU 6 por 25 ms e descansa 75 ms, no padrão da F98c. O navegador fica nas CPUs 8–15.

São 1.200 controles novos e 20.400 quadros, além das cinco âncoras completas, nenhum desvio de estado. Houve uma segunda tentativa de navegação antes da fita na série combinada. O extrato da tomada 85, as âncoras e a sonda não são contados novamente. A [tabela de frequências](dados/frequencias.tsv) contém os SHA-256 completos por índice das sete séries. Os [25 RGBA](dados/rgba) incluem a referência e as variantes de cada posição que oscilou na F110.

## Decisão por hash

| Índice | 13+17 | Base R8b-2 | Base F110 | Resultado |
|---:|---|---:|---:|---|
| 4 | 978ebef5 | 0/900 | 2/1.200 | passa |
| 5 | 200674ed | 0/900 | 2/1.200 | passa |
| 6 | 62fbcc6a | 0/900 | 2/1.200 | passa |
| 7 | e6eb3836 | 0/900 | 2/1.200 | passa |
| 8 | 820e3d4e | 0/900 | 2/1.200 | passa |
| 9 | e92bbcf5 | 0/900 | 2/1.200 | passa |
| 10 | 8fc57c97 | 0/900 | 2/1.200 | passa |
| 11 | 8f261afd | 0/900 | 2/1.200 | passa |

## Conteúdo e composição

O [diagnóstico de pixels e do diff](diagnostico.md) coloca todos os deltas contra a modal na área do mesmo ladrilho. De 4.403 a 9.695 pixels por quadro, picos de 30 a 37 níveis RGB e alfa sempre 255. A variante mais próxima entre as 900 já diferia por só 1–2 níveis. Agora o delta é zero para a sequência exata encontrada na base.

A [sonda separada](dados/sonda.tsv) comparou duas páginas sequenciais de controle, o lote original 13+17, 14+17 e 17, e depois três controles concorrentes. Nas oito páginas, o primeiro acesso a contexto em 43 canvases HTML seguiu a mesma sequência de tamanhos e identificadores. No 13 a única diferença observada nos argumentos foi explicitar `willReadFrequently: false` para piso e cenário, índices 13 e 14. Antes do 3D os mapas e a contagem de pixels estavam zerados. No quadro 4 havia uma entrada de piso, uma de tema e nenhuma miniatura. Sem raio mínimo configurado, sem restauração observada, 200 bolinhas, atlas de chave `3|` no canvas 35 e ladrilho `-6|-1|0` no 22 durante os oito quadros.

Os [dados da sonda](dados/sonda.jsonl.gz) incluem os hashes de piso, cenário, atlas, ladrilho e sombras, lidos após o quadro 11. Todos coincidiram e a sonda deu a imagem modal. Isso não recupera o estado interno da antiga tomada rara. A reprodução exata pela base favorece uma variação de composição acelerada. O mecanismo específico e qualquer efeito na frequência permanecem indeterminados. Não há evidência de conteúdo diferente que justifique mudar o porte 13 neste caso.

[Como reproduzir e conferir os dados](reproduzir.md)
