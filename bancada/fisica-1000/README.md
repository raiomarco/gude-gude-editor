# F39 — física com 1.000 bolinhas

Em 05/12/2026, no surge, a bancada parte de `bancada-2.7` (`d7d9966`); as tomadas usam a física de `otimizado-2.7` (`96ccda2`), Node v26.13.1 e 1.000 bolinhas. As três pistas foram simuladas por 1.200 passos (20 s). Cada tomada foi fixada à CPU 14 em unidade systemd. Antes dela, `mpstat -P 14,15 1 1` registrou as ocupações: acima de 30% espera 30 s e tenta novamente, até cinco repetições; depois mede e marca ruído. O executável `mpstat` veio do pacote CachyOS `sysstat` 12.8.0-1.1, extraído em diretório temporário sem instalação; seu SHA-256 conferiu com o banco local do pacman. As amostras e resultados estão em [perfis.jsonl](perfis.jsonl).

## Perfil do passo

Amostras exclusivas de `--cpu-prof` sob a pilha de `passo`, desconsiderando criação e inicialização. O tempo rotulado WASM inclui as chamadas ao solver e outras operações Rapier; a cola JS contabiliza apenas amostras atribuídas ao arquivo JavaScript do Rapier. Isso **não mede diretamente toda a travessia JS↔WASM**: custo de transição pode aparecer em funções WASM, JS ou runtime. O otimizador pode incorporar funções JS umas nas outras. Perfis completos e resumidor estão em [perfis](perfis/) e [resumir-perfil.mjs](resumir-perfil.mjs).

| Pista | WASM (% das amostras do passo) | Cola JS Rapier (% das amostras) |
|---|---:|---:|
| Maratona | 78,5 | 1,2 |
| Grande Prêmio | 78,8 | 1,6 |
| Funis | 63,6 | 1,9 |

Na pilha das amostras WASM, 95,1%–95,6% descendem do `step` do Rapier; o restante aparece principalmente em leituras de ângulo e velocidade. Isso localiza amostras, mas não mede a latência das transições nem distingue os contatos dentro do solver.

Uma segunda execução de cada pista temporizou as fases do mesmo passo, em tempo decorrido; ela introduz chamadas de relógio e as porcentagens não são intercambiáveis com as amostras acima. A assinatura final coincidiu com a execução sem instrumentação nas três pistas, mas isso não substitui a prova completa de estados.

| Pista | Preparação | Forças | Chamada do solver Rapier | Auxiliares, pás e pedaços | Pós-passo e elementos | Choques no ar e limpeza |
|---|---:|---:|---:|---:|---:|---:|
| Maratona | 0,9% | 11,1% | 73,2% | 3,1% | 11,4% | 0,2% |
| Grande Prêmio | 0,2% | 13,7% | 74,7% | 1,2% | 10,2% | <0,1% |
| Funis | 1,1% | 8,5% | 53,1% | <0,1% | 37,3% | <0,1% |

O processamento de contatos do Rapier está dentro da chamada do solver; a instrumentação não o separa dos demais cálculos internos. A fase final mede choques no ar e limpeza de registros, não todos os contatos do motor. Nenhum dos três perfis aciona a derrubada programada de blocos; ela foi medida separadamente na prova de queda abaixo.

## Candidatos e protótipos

O perfil mostrou `indiceDaCelula` em 2,6%–3,0% das amostras do passo nas três pistas e `empurraoDasParedes` em 1,6%–2,8% nas duas oficiais. Dois protótipos, gerados por [prototipos.mjs](prototipos.mjs) em cópias descartáveis da base, testaram respectivamente o reaproveitamento da última consulta ao bloco da grade e o pré-cálculo de `dx`, `dy` e comprimento quadrado de cada parede. Esses percentuais **não são ganhos esperados**: incluem trabalho que as mudanças não eliminam. O perfil Funis também mostra tempo no pós-passo, mas as frentes já abertas de funis não foram repetidas.

Além dos dois protótipos, há dois pontos para investigação, sem estimativa de ganho e sem prova de identidade: a resolução da grade esparsa de paredes (`get`, linha 772 da base) ocupa 1,9%–2,8% das amostras e não memoriza todas as consultas vazias; `paredeEncostada` ocupa 1,4% na Grande Prêmio e repete contas de segmentos. A invalidação com queda e a ordem das paredes precisam ser preservadas. O solver em si concentra 53%–75% do tempo por fase, mas o perfil não demonstra um corte seguro dentro do Rapier existente. As parcelas não são somáveis como ganhos e as funções incorporadas pelo V8 podem estar atribuídas ao próprio `passo`.

A matriz A/A/B/C usou cinco rodadas por pista, com ordem giratória e 600 passos (10 s) por tomada. Na CPU 14, um dos quatro pares A/A completos da Maratona variou 28,2%; a série foi interrompida e preservada em [tomadas-cpu14.jsonl](tomadas-cpu14.jsonl). A repetição completa usou a CPU E 18 e verificou as ocupações de 14, 15 e 18 antes de cada tomada. Nenhuma das 60 tomadas finais esgotou as tentativas de espera. Os dados estão em [tomadas.jsonl](tomadas.jsonl) e [resumo-medidas.jsonl](resumo-medidas.jsonl).

Ganho abaixo é a mediana, nas cinco rodadas, de `100 × (1 − variante / média(A, AA))`; valor negativo indica piora. A/A é a diferença percentual absoluta entre A e AA na mesma rodada. A diferença máxima mostra os pares extremos que a mediana esconde.

| Pista | Grade: ganho | Paredes: ganho | A/A mediano | A/A máximo |
|---|---:|---:|---:|---:|
| Maratona | −4,58% | −0,72% | 7,57% | 8,93% |
| Grande Prêmio | −0,10% | −7,17% | 1,13% | 20,51% |
| Funis | −1,93% | −5,92% | 0,68% | 21,72% |

As 20 tomadas de cada pista produziram a mesma assinatura final: respectivamente `b84dcec1`, `872cf73c`, `71a79a48`. É uma conferência rápida e ainda não prova a igualdade dos estados intermediários. Os extremos A/A acima de 15% também na CPU 18 limitam a confiança em diferenças pequenas. Não há ganho demonstrado e não foi criado rascunho de PR. A base e as duas variantes passaram em 43/43 casos cada uma: oito oficiais (quatro pistas × 200/1.000), nove adicionais, dez de estresse e 16 de queda. Os recibos estão em [provas.jsonl](provas.jsonl). A medição instrumentada da queda também reproduziu os 16 casos.

## Queda de blocos

Na CPU 18, a referência de queda instrumentada registrou 722 chamadas de `derrubarBlocos`, somando 1.018,3 ms, ou 1,41 ms por chamada em média. As chamadas incluem as sondas de isolamento da própria prova; os casos, tamanhos dos cortes e custos variam, e a instrumentação acrescenta chamadas de relógio. São totais de uma única execução, não p95 nem custo típico de cada quadro. O conjunto das fases instrumentadas registrou 10.888 passos em 16 casos. Os 16 casos passaram na comparação de estados também com a instrumentação. A prova mede chamadas explícitas de derrubada separadamente do passo; a fase de auxiliares da tabela inclui movimento de pedaços, que é outra coisa.

## Reproduzir

As variantes testadas estão em [prototipo-grade.patch](prototipo-grade.patch) e [prototipo-paredes.patch](prototipo-paredes.patch), aplicáveis sobre `96ccda2`, não sobre `0741412`. Elas são experimentos e não branches de PR. Para repetir, extraia `96ccda2` em três diretórios descartáveis, use `node bancada/fisica-1000/prototipos.mjs <base> <grade> <paredes>` e execute `medir.mjs <base> <grade> <paredes> <mpstat> <cpu> 10` em unidade systemd com a afinidade correspondente. O arquivo `tomadas.jsonl` é incremental; use uma pasta de resultados limpa por série. `resumir-medidas.mjs` calcula os pares por pista e rodada.

Para conferir a física, `provar.mjs <base> <base> <grade> <paredes>` compara com as quatro referências `d2f2987`. Os perfis por função e fase usam `perfilar.mjs <base> <cópia> <mpstat>`; ele grava os perfis brutos e instrumenta apenas a cópia. Depois, `instrumentar-queda.mjs <cópia>` e `provar-queda.mjs <base> <cópia>` medem as derrubadas. As cópias e o `mpstat` precisam existir antes dos comandos; respeite a fila e o lock compartilhados e execute uma tomada de cada vez.
