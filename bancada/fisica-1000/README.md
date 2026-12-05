# F39 — física com 1.000 bolinhas: medições em andamento

Em 05/12/2026, no surge, a bancada parte de `bancada-2.7` (`d7d9966`); as tomadas usam a física de `otimizado-2.7` (`96ccda2`), Node v26.13.1 e 1.000 bolinhas. As três pistas foram simuladas por 1.200 passos (20 s). Cada tomada foi fixada à CPU 14 em unidade systemd. Antes dela, `mpstat -P 14,15 1 1` registrou as ocupações: acima de 30% espera 30 s e tenta novamente, até cinco repetições; depois mede e marca ruído. O executável `mpstat` veio do pacote CachyOS `sysstat` 12.8.0-1.1, extraído em diretório temporário sem instalação; seu SHA-256 conferiu com o banco local do pacman. As amostras e resultados estão em [perfis.jsonl](perfis.jsonl).

## Perfil do passo

Amostras exclusivas de `--cpu-prof` sob a pilha de `passo`, desconsiderando criação e inicialização. O tempo rotulado WASM inclui as chamadas ao solver e outras operações Rapier; a cola JS contabiliza apenas amostras atribuídas ao arquivo JavaScript do Rapier. Isso **não mede diretamente toda a travessia JS↔WASM**: custo de transição pode aparecer em funções WASM, JS ou runtime. O otimizador pode incorporar funções JS umas nas outras. Perfis completos e resumidor estão em [perfis](perfis/) e [resumir-perfil.mjs](resumir-perfil.mjs).

| Pista | WASM (% das amostras do passo) | Cola JS Rapier (% das amostras) |
|---|---:|---:|
| Maratona | 78,5 | 1,2 |
| Grande Prêmio | 78,8 | 1,6 |
| Funis | 63,6 | 1,9 |

Uma segunda execução de cada pista temporizou as fases do mesmo passo, em tempo decorrido; ela introduz chamadas de relógio e as porcentagens não são intercambiáveis com as amostras acima. A assinatura final coincidiu com a execução sem instrumentação nas três pistas, mas isso não substitui a prova completa de estados.

| Pista | Preparação | Forças | Chamada do solver Rapier | Auxiliares, pás e pedaços | Pós-passo e elementos | Choques no ar e limpeza |
|---|---:|---:|---:|---:|---:|---:|
| Maratona | 0,9% | 11,1% | 73,2% | 3,1% | 11,4% | 0,2% |
| Grande Prêmio | 0,2% | 13,7% | 74,7% | 1,2% | 10,2% | <0,1% |
| Funis | 1,1% | 8,5% | 53,1% | <0,1% | 37,3% | <0,1% |

O processamento de contatos do Rapier está dentro da chamada do solver; a instrumentação não o separa dos demais cálculos internos. A fase final mede choques no ar e limpeza de registros, não todos os contatos do motor. Nenhum dos três perfis aciona a derrubada programada de blocos; a medida específica de queda e sua validação ainda estão pendentes.

## Hipóteses em teste

O perfil mostrou `indiceDaCelula` em 2,6%–3,0% das amostras do passo nas três pistas e `empurraoDasParedes` em 1,6%–2,8% nas duas oficiais. Dois protótipos, gerados por [prototipos.mjs](prototipos.mjs) em cópias descartáveis da base, testam respectivamente o reaproveitamento da última consulta ao bloco da grade e o pré-cálculo de `dx`, `dy` e comprimento quadrado de cada parede. Esses percentuais **não são ganhos esperados**: incluem trabalho que as mudanças não eliminam. O perfil Funis também mostra tempo no pós-passo, mas as frentes já abertas de funis não foram repetidas.

A matriz A/A/B/C usa cinco rodadas por pista com ordem giratória. Na CPU 14, um dos quatro pares A/A completos da Maratona variou 28,2%, acima do limite de 15%; a série foi interrompida e preservada em [tomadas-cpu14.jsonl](tomadas-cpu14.jsonl), sem concluir ganho. Foi iniciada uma repetição integral na CPU E 18, escolhida entre as CPUs 16–19 após amostra pontual. Cada tomada verifica as CPUs 14, 15 e 18; os dados vão para [tomadas.jsonl](tomadas.jsonl). Faltam completar a nova matriz, calcular o ruído, concluir as quatro referências de física para ambos e medir a queda. Nenhum ganho nem rascunho de PR foi declarado até aqui.
