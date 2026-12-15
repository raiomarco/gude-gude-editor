# R8b-1 · Quatro portes para a v2.97

**Parcial de 14/12/2026.** As branches estão no fork. Provas visuais e medições em andamento. A publicação nos PRs cabe à liderança.

**Ressalva do 11.** A série principal segue no commit a4b4233. A liderança apontou um falso negativo na revisão A27. O [caso mínimo](resultados/a27/vertice.jsonl) confirma o defeito com e sem o 22. A correção do 11, 1dad782, é avaliada [à parte](A27.md).

Cada commit parte diretamente de [d0b95ec](https://github.com/FelpsFelpsFelps/gude-gude-editor/commit/d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b). O [registro do remoto](resultados/heads.tsv) traz os identificadores completos.

| PR | Branch | Commit | Arquivo | Acréscimos | Remoções |
|---|---|---|---|---:|---:|
| 8 | v297/grade-fina | [53dfe01](https://github.com/raiomarco/gude-gude-editor/commit/53dfe01d17f3393aaa057d7be627db1c2975ea85) | fisica.js | 157 | 37 |
| 9 | v297/preparar-pista | [383917c](https://github.com/raiomarco/gude-gude-editor/commit/383917c58d28a17bbf8540ab4a5738209e5cd3f3) | fisica.js | 151 | 64 |
| 11 | v297/montagem-editor | [a4b4233](https://github.com/raiomarco/gude-gude-editor/commit/a4b4233cf49ab79b340df14ee6d86fe8f6485975) | blocos.js | 138 | 43 |
| 22 | v297/lados-faixas | [b1b9fe0](https://github.com/raiomarco/gude-gude-editor/commit/b1b9fe0d5ce0f83239a5da74810bdf8b1191d1be) | blocos.js | 44 | 2 |

O 8 inclui a limpeza de comentários de `4dd5ddb`. O 9 usa a resolução de `4071e32` para `e156035`. Preserva a batalha inicialmente nula, caixas com os campos da pista, quique zero, cápsulas, escala da bolinha e as leituras do Rapier da v2.97. No 11 e no 22, consolidei as duas mensagens e mantive integralmente as árvores que resultam da mescla de `e4d8a22` e `c9f678e` com a publicação. Os tempos históricos nos comentários dos portes são de versões anteriores.

[Mesclas e estatísticas](resultados/mesclas.txt) · 24 testes sem conflitos, incluindo cada porte com a base, os seis pares, cada um com o 4 reduzido e a correção da batalha, e esses dois cruzamentos com cada uma das três combinações. Árvores de prova de 8+9 (`89`, 1ccb4d6), 11+22 (`1122`, d0b9ae0) e do conjunto completo (`todos`, c135270). O conjunto muda dois arquivos, com 490 acréscimos e 146 remoções.

## Física

Os seis checkpoints passaram nas seis árvores. Foram 10.800 passos iguais, além dos estados de partida. Cada árvore também passou nos 57 casos comuns e nos dois diagnósticos da batalha. No conjunto, foram 342 comparações comuns e 12 diagnósticos iguais, ou 40.950 resumos.

| Árvore | Checkpoints | Assinaturas na Maratona | Assinaturas na Tudo Caro |
|---|---:|---|---|
| [8](resultados/8-checkpoint.jsonl) | 6/6 | 6b2c5b8d, 4bc925b8, f70cda54 | 0267068a, 50fe3cae, d564e140 |
| [9](resultados/9-checkpoint.jsonl) | 6/6 | 6b2c5b8d, 4bc925b8, f70cda54 | 0267068a, 50fe3cae, d564e140 |
| [8+9](resultados/89-checkpoint.jsonl) | 6/6 | 6b2c5b8d, 4bc925b8, f70cda54 | 0267068a, 50fe3cae, d564e140 |
| [11](resultados/11-checkpoint.jsonl) | 6/6 | 6b2c5b8d, 4bc925b8, f70cda54 | 0267068a, 50fe3cae, d564e140 |
| [22](resultados/22-checkpoint.jsonl) | 6/6 | 6b2c5b8d, 4bc925b8, f70cda54 | 0267068a, 50fe3cae, d564e140 |
| [Todos](resultados/todos-checkpoint.jsonl) | 6/6 | 6b2c5b8d, 4bc925b8, f70cda54 | 0267068a, 50fe3cae, d564e140 |

As referências da [bancada 39535c1](https://github.com/raiomarco/gude-gude-editor/blob/39535c19b2e2a7419da390d8d965c381053ea816/bancada/v297.md) comparam 6.705 resumos em 57 casos por árvore, incluindo 16 quedas. Em oito dessas quedas o conferidor retira o primeiro piso e verifica que a alteração das grades não vaza para o outro mundo já aberto nem para o próximo. Os [checkpoints](roteiros/checkpoint.mjs) comparam por Object.is as posições iniciais e 300 passos de 30 bolinhas em três bandeiras na Maratona e três na Tudo Caro.

O [controle de transporte](resultados/transporte.jsonl) reproduziu as seis assinaturas da v2.97 com um único Worker do Node. A sonda comparou posição, rotação, estado de chegada e assinatura a cada passo, incluindo o estado inicial.

**A batalha mantém o defeito publicado.** O arquivo de desvio acrescenta 120 resumos em dois casos por árvore. A [sonda de mundos](resultados/mundos.jsonl) encontrou um único objeto em 120 entregas a empurrar, com valores alterados após a chamada. Comparou as leituras imediatas e assinaturas dos 60 passos com as da base, em quatro combinações de salto e CCD, no processo principal e no Worker do Node. Em três mundos abertos na mesma pista, os raios ficaram em 10,5 / 21 / 21 px e os turbos em 7 / 6 / 6 depois da queda no primeiro. O controlador é sintético. O autor não publicou arena.js. A correção `e55561d` entrou somente na prova de mescla.

## Montagem

O [comparador](roteiros/montagem.mjs) confrontou a análise inteira, exceto o tempo medido dos encontros. Preservou a ordem dos encaixes, larguras, avisos, cruzamentos e os arrays de lados. Usou 23 definições, 200 e 1.000 bolinhas, com e sem encontros. As sondas internas só expõem funções em cópias temporárias.

| Árvore | Montagens | Lados | Botões / chapados | Arrays sintéticos | Consultas com dado não finito |
|---|---:|---:|---:|---:|---:|
| [11](resultados/montagem-11.jsonl) | 92 | 537.220 | 1.820 / 728 | 192 | sem faixas |
| [22](resultados/montagem-22.jsonl) | 92 | 537.220 | 1.820 / 728 | 192 | 139.360 |
| [11+22](resultados/montagem-1122.jsonl) | 92 | 537.220 | 1.820 / 728 | 192 | 139.360 |
| [Todos](resultados/montagem-todos.jsonl) | 92 | 537.220 | 1.820 / 728 | 192 | 139.360 |

Os limites incluem 31/32/33 botões, 511/512/513 paredes, lotes parciais, segmentos degenerados, contato exato e deslocamentos de 0,0000001 px. O 22 passou também por 176 mil consultas por árvore em polígonos de 16 a 512 vértices, incluindo NaN e os dois infinitos em pontos e vértices. As 192 comparações de arrays abrangem também polígonos com 15 vértices.

## Imagem e tempos

O [piloto](resultados/piloto/) comparou o conjunto completo com a base na RTX, DPR 1, custo 2 ms. Houve igualdade nos 93 quadros da R5 e nos 94 da pista com portal e bumper em cada transporte. A comparação direta entre os dois transportes da candidata também coincidiu nos 187 quadros. Esses dados são separados dos totais da grade principal.

A [reprodução](REPRODUZIR.md) descreve a captura, os controles, as medições e os limites da prova. O Worker existe apenas nas cópias locais da bancada.

A [grade parcial](resultados/imagens.tsv) inclui os 12 perfis da RTX com DPR 1 e 2 e do SwiftShader com DPR 1, custos 2 e 9 ms, com e sem Worker. Foram 34.776 quadros das candidatas na R5 e 13.536 nos seis cortes, somando 48.312. Nenhum quadro ficou fora do conjunto da base. A [tabela de variantes](resultados/variantes.tsv) separa os hashes por quadro.

### F52, quadro 12 da cima1 em 3D

Na RTX em DPR 1, custo 2 ms e motor local, 9 e 8+9 produziram [4b2c3fb0](resultados/rgba/4b2c3fb0bafda01ea7de73b948038017d523013f459401289c279a940f05ff5c-1280x720.rgba.gz). O 8 e os quatro juntos produziram [0b2f6be4](resultados/rgba/0b2f6be48967433fe8bb9d82d43d196c92bff6f7ee43fa3df5261559bbd596f7-1280x720.rgba.gz). Os dois RGBA de 1280 × 720 foram preservados antes da repetição. Cinco pixels diferiram em uma unidade no vermelho e um no azul. Fase, câmera, assinatura, poses e placar coincidiram.

| Base v2.97 | 0b2f6be4 | 4b2c3fb0 |
|---|---:|---:|
| [Sequencial, 66 quadros](resultados/r5-rtx-1-2-w0.jsonl) | 300 | 0 |
| [Três páginas por lote, até o quadro 12](resultados/controles/r5-rtx-1-2-w0.jsonl) | 101 | 199 |

A primeira rodada registrou reprovação e bloqueou o restante das fitas do 9 e de 8+9. A segunda rodada reproduziu a concorrência das candidatas com a própria base. O perfil e o SHA-256 do estado dos 66 quadros foram conferidos antes de comparar cada prefixo de 13 quadros. Uma navegação precisou ser repetida antes de abrir a fita. O hash das duas candidatas faz parte do conjunto da v2.97. A série retomou só as provas que faltavam. Os registros de reprovação inicial são mantidos no arquivo original.

### Recomeçar na janela composta

Em SwiftShader, DPR 1, custo 2 ms e Worker, a janela de 759 px em 8+9 produziu [428e790f](resultados/rgba/428e790f737ee40379a503b262014afaf50a34aff3e3e97bd6ee925e64aaf020-759x720.png). A própria base o produziu em 8 de 300 tomadas. As outras 292 deram [c392ae27](resultados/rgba/c392ae27e9e1d9ecb541491a256e3aadd5f223ebc5c12736f8079dd2c5cccee2-759x720.png). A diferença ficou no pixel (403, 64). Em 760 px, as duas variantes apareceram em uma e quatro das cinco tomadas iniciais, com diferença em (403, 63) e (403, 64). A faixa inferior começava em y = 698 nas duas larguras. Veja [limites e diferenças por canal](resultados/diferencas.tsv).

Na RTX em DPR 2 e 9 ms, na foto 3D de índice 5, os quatro portes juntos produziram uma variante em 759 px sem Worker e outra em 760 px com Worker. A própria base reproduziu cada uma em 7 de 300 tomadas do respectivo caso. O custo e as dimensões permaneceram fixos. Os PNGs, as tabelas de frequência e as diferenças medidas por canal acompanham os lotes.
