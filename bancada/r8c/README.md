# R8c · Editor v2.97

**Recomendação em 16/12/2026 às 23h37 de Brasília — publicar `pages-2.97`.** A revisão corrigida passou nas 48 séries. Nenhum hash da candidata ficou fora do conjunto reproduzido pela base no mesmo perfil. A câmera e o estado coincidiram. A configuração do Pages ficou intacta.

| Árvore | Commit verificado |
|---|---|
| Original | `d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b` |
| otimizado-2.97 | `cea94e1010d961232c3e26d91ea0de82e89781f3` |
| pages-2.97 | `d5ab87289fa67daeb1653a916ab767331b148810` |

O porte conserva os caminhos rápidos de 5299be8 e incorpora os ajustes dos portes 4, 8, 9, 11, 13, 14, 17 e 22. A física usa a leitura compartilhada da v2.97. O porte 23 ficou de fora para preservar o desvio publicado no empurrão da batalha. A otimizada acompanha o carregamento do Rapier e a recuperação de contexto do original, invalidando também os caches gráficos que introduz.

A [primeira revisão](primeira/README.md) foi reprovada por dois pixels exclusivos. No Recomeçar, o botão Largar agora mantém o estado anterior até o novo mundo ficar pronto. O clique continua condicionado à existência da simulação. No 3D, o Worker só limpa a superfície antes do fundo no passo zero, como no porte 17. A revisão atual passou em cinco repetições de cada cena, com [370 comparações](dados/pilotos/resumo.txt). Esses pilotos ficam fora da contagem da matriz.

## Provas

Em Chromium 159 com Xvfb, a matriz cruza RTX 4090 Laptop via Vulkan e SwiftShader, DPR 1 e 2, custos de 2 e 9 ms e candidata com e sem Worker. A base usa sempre o motor original. A comparação usa SHA-256 dos pixels RGBA. Cada perfil começa com duas páginas da base e uma da otimizada. Quando a base varia, há pelo menos cinco controles. Toda ausência inicial na matriz gerou mais 300 tomadas em trios.

| Bateria | Casos | Comparações aprovadas |
|---|---:|---:|
| R5 | 416 | 10.304 |
| Seis cortes por pista | 48 | 4.512 |
| F73 | 320 | 26.720 |
| Matriz | 784 | 41.536 |
| Arrasto adicional | | 512 |
| Checkpoints adicionais | | 1.856 |
| Total sem os pilotos | | 43.904 |

A F73 inclui 320 aberturas e 26.400 quadros posteriores. A R5 inclui 912 capturas da [arena sintética](ALCANCE.md), 384 de janela e 2.576 dos seis gestos de editor. A lista repetiu os resumos nas três aberturas. Passaram os cinco cenários de recuperação, incluindo 930 impulsos de batalha.

## Física, reinícios e batalha

| Motor | Casos | Resumos | Diagnósticos | Resumos de diagnóstico | Recomeçar | Passos com a primeira corrida |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Página | 57/57 | 6.705 | 2/2 | 120 | 1.380 | 434.700 |
| Worker | 57/57 | 6.705 | 2/2 | 120 | 1.380 | 434.700 |

A [série de física](dados/fisica.log) confere cada caso de referência de 39535c1, incluindo os dois diagnósticos de desvio. A sonda de transporte instala o controlador de teste dentro do Worker e clona a pista uma vez para manter a identidade das peças naquela cópia. No editor, uma batalha que recebe um controlador migra para a página. As funções do controlador usam os corpos do Rapier.

Os [reinícios](dados/recomecar) cobrem 23 pistas, três cenários e 20 repetições por cenário e motor. O conferidor compara cada passo com um mundo novo do Felps usando `Object.is`. O [recuo](dados/recuos.log) voltou aos marcos 12 e 29 e confirmou a parede segmentada, com conferências nos passos 17, 31 e 52.

Os [cinco cenários de recuperação](dados/recuperacao.jsonl) incluem a falha do Worker, a restauração da tela e uma batalha sintética com 930 impulsos. Após a batalha, a nova pista voltou ao Worker. A sequência seguinte coincidiu por 300 passos com 30 bolinhas. A [troca de pistas](dados/lista.jsonl) abriu códigos de 200, 100 e 200 blocos e conferiu a saída da construção.

## Comparação local

Sem estimativa de desempenho nesta série. O diff integral dos [43 arquivos da página](dados/pages.txt) foi vazio após aplicar apenas os ganchos da demo ao original e à otimizada. Nos dois ensaios locais da [demo](dados/pages-ensaio.jsonl), os modos simples e 3D deram a mesma assinatura `9ac326d3` no passo 420 e o comparador ao vivo confirmou o passo 60.

## Variantes

Os [89 quadros com variantes na matriz](dados/imagens/frequencias.tsv) e [quatro nos checkpoints](dados/imagens/checkpoints.tsv) têm contagens por hash e indicação da variante da candidata. Os índices da matriz começam em zero. Nos checkpoints a numeração começa em um. O arquivo inclui [142 imagens distintas](dados/imagens/rgba) da matriz verificadas pelo hash dos bytes descompactados.

| Caso que motivou controles extras | Frequência na base da variante da candidata |
|---|---|
| RTX, Circuito Espacial 3D, índice 12 | 102/302 |
| RTX, Longa, índices 4 a 6 | 194/302 cada |
| RTX, Tudo Caro com queda, 911×697, índices 1 a 3 | 295, 295 e 299 de 302 |
| RTX, Maratona sem queda, 1920×1080, índices 22 e 28 com Worker | 89 e 100 de 302 |
| RTX, janela, índice 2, 759 e 761 px | 86 e 175 de 302 |
| SwiftShader, janela, índice 2, 2 ms | 761 px sem Worker 109/302, 760 e 761 px com Worker 61 e 81 de 302 |
| SwiftShader, janela, índice 2, 9 ms | 759 e 760 px sem Worker 57 e 52 de 302, 760 px com Worker 47/302 |
| RTX, zoom, índice 88 | 2/608 |
| RTX, checkpoints do Circuito Espacial, quadros 16 e 31 | 99 e 256 de 302 sem Worker, 97 e 254 de 302 com Worker |

O [histórico](dados/imagens/etapas.tsv) tem 49 saídas para 48 séries. O zoom a 9 ms com Worker e DPR 2 parou após 305 controles sem `ef6cb7df`. No [segundo lote](dados/imagens/controles/r5-rtx-2-9-w1_editor-zoom-9_88_0.jsonl.gz), as tomadas 49 e 291 da base intacta reproduziram o RGBA da candidata, com o mesmo estado nos 89 quadros. A retomada completou os dois casos restantes. Dois trios adicionais recuperaram os RGBA dos índices 57 do zoom e 19 da Maratona. Os trios contam nas frequências. O índice 88 terminou com 603 `f0f9f762`, 3 `bf19b2b2` e 2 `ef6cb7df`. A causa da variação do raster não foi isolada.

## Conferência

Na raiz de `aud/r8c`, com o histórico das três árvores, Git, Bash, Python 3 e Pillow, execute `python3 -I bancada/r8c/roteiros/conferir-arquivo.py`. A conferência usa os registros versionados, refaz a comparação das árvores e recalcula o placar. Para nova coleta, consulte a [retomada](RETOMADA.md).
