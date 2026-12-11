# R6b-1 · Portes para a v2.95

Base do Felps `b340a533a79563364de8735aaa85bf66395daf67`. Os quatro portes foram publicados no fork em refs novas. [SHAs e origens](evidencias/refs.tsv) · [Diff stat](evidencias/diff-stat.txt) · [Merge-tree dos seis pares](evidencias/merge-tree.txt)

- **PR 8 · Grade fina.** Cherry-pick limpo. A grade esparsa cobre os intervalos de piso e zona e o caminho de refazer células depois da queda.
- **PR 9 · Preparo.** A ref original é independente da grade fina, então a branch é filha direta da v2.95. Em `criarMundo`, o cache guarda grades e descritores puros. Cada mundo cria os colisores na ordem original, conserva um índice por parede segmentada e resolve o rebote do bumper pela versão da pista. Em `derrubarBlocos`, o primeiro corte copia as grades compartilhadas e desliga todas as cápsulas de cada parede afetada. A árvore combinada do PR 8 e PR 9 consta no merge-tree.
- **PR 4 · Codificação.** Cherry-pick limpo.
- **PR 10 · Ímã.** Cherry-pick limpo do porte R5 `origin/v29/ima-editor`.

A janela de teste em Xvfb desenhou com Canvas e raster acelerados na RTX 4090. [Perfil observado](evidencias/rtx.jsonl)
