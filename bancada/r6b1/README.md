# R6b-1 · Portes para a v2.95

Base do Felps `b340a533a79563364de8735aaa85bf66395daf67`. Os quatro portes foram publicados no fork em refs novas. [SHAs e origens](evidencias/refs.tsv) · [Diff stat](evidencias/diff-stat.txt) · [Merge-tree dos seis pares](evidencias/merge-tree.txt)

- **PR 8 · Grade fina.** Cherry-pick limpo. A grade esparsa cobre os intervalos de piso e zona e o caminho de refazer células depois da queda.
- **PR 9 · Preparo.** A ref original é independente da grade fina, então a branch é filha direta da v2.95. Em `criarMundo`, o cache guarda grades e descritores puros. Cada mundo cria os colisores na ordem original, conserva um índice por parede segmentada e resolve o rebote do bumper pela versão da pista. Em `derrubarBlocos`, o primeiro corte copia as grades compartilhadas e desliga todas as cápsulas de cada parede afetada. A árvore combinada do PR 8 e PR 9 consta no merge-tree.
- **PR 4 · Codificação.** Cherry-pick limpo.
- **PR 10 · Ímã.** Cherry-pick limpo do porte R5 `origin/v29/ima-editor`.

A janela de teste em Xvfb desenhou com Canvas e raster acelerados na RTX 4090. [Perfil observado](evidencias/rtx.jsonl)

## Provas

- **Física.** O conferidor da R6a compara as cinco baterias, que somam 44 casos, e as seis sondas da v2.95. A bateria de queda sonda pisos, paredes, zonas e células da grade no corte e verifica o isolamento entre mundos. [Referências](https://github.com/raiomarco/gude-gude-editor/tree/6b8e269/bancada)
- **Checkpoint.** Três bandeiras da Maratona reaproveitam as coordenadas da F95. Três bandeiras da Tudo Caro foram posicionadas no início do percurso, em pontos que comportam 30 bolinhas. A prova compara coordenadas de largada, poses, velocidades, rotações, estados e horários da simulação com `Object.is`, no início e em 300 passos por bandeira. [Roteiro](roteiros/checkpoint.mjs) · [Coordenadas](roteiros/bandeiras.mjs)
- **Código.** Cinco montagens em duas versões e cinco modos de codificação deram 50 comparações com bytes idênticos e a mesma decodificação. Foram 10 casos forçando o formato 9, além da leitura de três códigos legados, das versões 1.95 e 2.5. [Evidências](evidencias/codigo.jsonl)
- **Imagem.** A R5 usa a abertura, a corrida em Simples e 3D, a queda, a porta e os fluxos do editor. A fita de arrasto começa no portal azul montado com um S de 640 px para transição de 800 a 160 px. A F85 usa as duas pistas em RTX e software, DPR 1 e 2, a 2 e 9 ms. Nas tomadas com Worker, o transporte de cortes `130fb73` roda dos dois lados, com passo solicitado por quadro, em vez de previsão entre quadros. O roteiro registra a câmera passada para o desenho, as poses e o conjunto de hashes produzido pelos controles A/A de cada perfil. [Comparador](roteiros/comparar-imagem.mjs) · [Instrumentação](roteiros/preparar-imagem.py)
- **Ganho.** Três pares quentes em janela Xvfb, na RTX e DPR 1. A referência A/A é a diferença absoluta da mediana de dois braços da base dentro de cada par. O Recomeçar usa a última bandeira de cada pista. A codificação mede o botão de confirmação até o código aparecer. O arrasto inclui o evento, o desenho e a leitura de um pixel para concluir o quadro. [Medição em janela](roteiros/medir-janela.mjs) · [Resumo dos pares](roteiros/resumir.mjs)

## Ganho medido em janela

| PR | Operação | Base → porte | Redução pareada | A/A | Pares acima do A/A |
| --- | --- | ---: | ---: | ---: | ---: |
| 8 | Recomeçar na Maratona | 3.009,4 → 203,9 ms | 93,1% | 88,2 ms (3,4%) | 3/3 |
| 8 | Recomeçar na Tudo Caro | 3.088,9 → 258,1 ms | 91,6% | 88,5 ms (2,9%) | 3/3 |
| 9 | Recomeçar na Maratona | 2.684,0 → 34,8 ms | 98,7% | 75,4 ms (2,9%) | 3/3 |
| 9 | Recomeçar na Tudo Caro | 2.609,7 → 45,7 ms | 98,3% | 202,4 ms (7,8%) | 3/3 |
| 4 | Gerar código com 200 peças | 331,0 → 40,0 ms | 89,0% | 7,5 ms (2,3%) | 3/3 |
| 10 | Quadro de arrasto com portal | 24,65 → 23,85 ms | 3,2% | 0,80 ms (3,2%) | 1/3 |

No PR 10, a redução medida ficou dentro da variação do controle na fita com portal. Os demais recortes ficaram acima do A/A em todos os pares. [Tomadas](evidencias/ganho.jsonl)

O pré-teste da Tudo Caro também conferiu 94 quadros da grade fina em software, DPR 1 e 2 ms, com a previsão do Worker ativa. [Tomadas com previsão](evidencias/preflight-worker-com-previsao.jsonl)

## Imagem

Os quatro perfis da R5 e os 16 perfis da F85 fecharam com zero diferenças RGBA, de estado ou de câmera. Os controles da base deram um único hash por quadro nos perfis concluídos. Os 21.424 quadros abaixo incluem apenas as comparações oficiais com as candidatas.

| PR ou combinação | Fluxo R5 | Seis cortes | Total |
| --- | ---: | ---: | ---: |
| 8 · Grade fina | 1.200 | 3.008 | 4.208 |
| 9 · Preparo | 1.200 | 3.008 | 4.208 |
| 8 + 9 | 1.200 | 3.008 | 4.208 |
| 4 · Codificação | 1.424 | 3.008 | 4.432 |
| 10 · Ímã | 1.360 | 3.008 | 4.368 |

O primeiro ensaio dos seis cortes na RTX foi repetido após corrigir o encerramento da rota do Rapier no Playwright durante as tomadas extras da abertura. A prova final registrou as cinco aberturas da Maratona em cada perfil RTX. [Etapas e retestes](evidencias/etapas.tsv)

## Física e checkpoints

| PR ou combinação | Física | Sondas da v2.95 | Checkpoints de 300 passos |
| --- | ---: | ---: | ---: |
| 8 · Grade fina | 44/44 | 6/6 | 6/6 |
| 9 · Preparo | 44/44 | 6/6 | 6/6 |
| 8 + 9 | 44/44 | 6/6 | 6/6 |
| 4 · Codificação | 44/44 | 6/6 | 6/6 |
| 10 · Ímã | 44/44 | 6/6 | 6/6 |

A combinação usa a árvore `14b023f44a011b3b21e5165360e2cf76ba39a818`, produzida pelo merge-tree. Os seis pares das quatro branches passaram sem conflitos. [Resumo por perfil](evidencias/resumo.json) · [Saídas brutas](evidencias) · [Merge-tree](evidencias/merge-tree.txt)
