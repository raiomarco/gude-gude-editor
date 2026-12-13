# Onde ficou o tempo de criarSimulacao

A bissecção não apontou um recurso cuja liberação reproduzisse a regressão nas duas pistas. O tempo acompanhou sobretudo a frequência da CPU durante o preenchimento da grade. A F103 não gravou frequência nem trace. Assim, esta rodada identifica uma causa plausível da diferença histórica e mede o tamanho dos outros efeitos no novo ensaio, sem estabelecer uma causa única para o passado.

## Atribuição

Cada célula com seta compara o controle sem liberação à liberação completa. São medianas de cinco reentradas naturais por condição. As duas últimas linhas usam as 60 reentradas naturais por pista. Os tempos estão em ms.

| Hipótese | Maratona | Longa | Leitura |
|---|---:|---:|---|
| H1 · faltas menores do renderer | 4.306 → 3.942 | 6.316 → 5.263 | Correlação com o tempo de criação de −0,22 e +0,05 entre as 60 tomadas. Não houve aumento sistemático. |
| H1 · faltas maiores, soma nos cinco ciclos | 0 → 0 | 0 → 1 | Na Longa, houve 46 em 60 ciclos, 40 delas em apenas dois ciclos de outros braços. |
| H1 · alocar e preencher os vetores iniciais com −1 e zero | 5,7 → 5,8 | 3,4 → 2,9 | Inicialização dos vetores incluída na grade. Tempo de sistema do renderer de 20 → 20 e 20 → 20 ms. |
| H2 · união de pausas GC na thread principal | 51,2 → 53,1 | 36,3 → 38,5 | Cerca de 1,4% da criação. Houve 3 e 2 MajorGC nas 60 tomadas de cada pista. O máximo da união em uma tomada foi 72,0 e 59,3 ms. |
| H3 · criação bruta | 3.628,9 → 3.468,2 | 2.875,6 → 2.934,8 | Sentidos opostos. Abaixo está a decomposição por recurso. |
| H4 · tempo na grade / criação | 97,8% | 97,5% | A mediana só do preenchimento foi 3.507,3 e 2.524,8 ms. A espera para ganhar CPU foi 4,9 e 2,3 ms. |
| H4 · correlação de Pearson com 1 / MHz, e com load1 | 0,970 e 0,121 | 0,992 e 0,305 | A frequência do núcleo executando a thread foi mais informativa do que a carga de um minuto. |

Na F103, a correlação entre carga no início do lado e mediana de criação foi 0,981 e −0,498, com só seis lados por pista. A Maratona começou os dois B mais lentos com carga 19,28 e 16,20, contra 9,25 e 8,31 nos A. A Longa não mostra a mesma relação. Na nova série, o processo quase sempre estava trabalhando durante a criação. As medianas de tempo de CPU da thread foram 3.581,4 e 2.601,0 ms para 3.596,2 e 2.626,9 ms de parede.

Após coleta forçada, a liberação completa teve mais faltas menores na reentrada que o controle, de 10.665 para 19.533 e de 11.574 para 14.363. Nessas tomadas a criação passou de 3.416,7 para 3.015,8 e de 1.858,2 para 1.813,4 ms. É só uma observação por condição. As faltas são de todo o processo, sem distinção de arena, e o tempo de sistema tem resolução de 10 ms. Não se pode atribuir uma falta individual ao heap, ao alocador de páginas ou ao Wasm. A memória linear visível do Wasm ficou em 10,5 MiB nesses quatro casos.

## Recursos liberados ao sair

M e L indicam Maratona e Longa. A coluna a 3 GHz é uma estimativa de trabalho, calculada em cada ciclo como tempo da criação × frequência média em MHz / 3.000. Não houve ajuste da máquina. Os resultados brutos determinam a aprovação. Heap e canvas são leituras depois de uma coleta à parte, com o Testar fechado. O campo canvas inclui o editor.

| Recurso | M bruta | M a 3 GHz | L bruta | L a 3 GHz | Heap M / L em MiB | Canvas M / L em Mpx |
|---|---:|---:|---:|---:|---:|---:|
| Controle sem liberação | 3628,9 | 3963,9 | 2875,6 | 2940,5 | 44,2 / 35,3 | 27,7 / 23,0 |
| Completa F103 | 3468,2 | 3958,4 | 2934,8 | 2896,0 | 16,1 / 12,0 | 5,1 / 1,0 |
| Sombras e atlas | 3589,9 | 3977,6 | 2525,2 | 2861,0 | 44,6 / 35,6 | 9,7 / 5,0 |
| Ladrilhos e telas livres | 3608,8 | 3978,4 | 2631,1 | 2910,3 | 44,6 / 35,6 | 25,3 / 20,8 |
| Telas da rampa | 3641,4 | 3993,4 | 2535,6 | 2901,1 | 44,6 / 35,6 | 26,9 / 22,4 |
| Turbos, fotos e topos | 3586,0 | 3977,4 | 2622,8 | 2931,3 | 44,6 / 35,6 | 27,6 / 23,0 |
| Todos os canvases de liberarDesenho | 3603,3 | 3923,4 | 2410,5 | 2877,2 | 44,6 / 35,6 | 6,3 / 2,3 |
| Zerar tela do Testar | 3603,3 | 3959,0 | 3103,1 | 2881,0 | 44,6 / 35,6 | 26,8 / 22,1 |
| Liberar camadas do Simples | 3524,4 | 3964,7 | 3097,8 | 2877,0 | 44,6 / 35,6 | 27,7 / 23,0 |
| Só pista | 3484,7 | 3962,6 | 2483,5 | 2897,8 | 44,4 / 35,6 | 27,7 / 23,0 |
| Desenho, definição e checkpoints | 3690,4 | 3967,7 | 3109,3 | 2952,9 | 21,2 / 20,0 | 6,8 / 2,5 |
| Quatro referências, incluindo pista | 3552,1 | 3979,8 | 2436,3 | 2841,0 | 16,1 / 12,0 | 6,8 / 2,5 |

Soltar as referências ao desenho, à definição, aos checkpoints e à pista atingiu o mesmo heap da F103 nas duas pistas, com menos alterações. Os canvases liberados pelo GC passam a depender de quando ele roda. As telas compartilhadas da rampa, as camadas em cache do Simples e o canvas principal permanecem. Apenas zerar canvases reduziu pixels, mas reteve o heap. A prova de superfícies de cada candidata verifica a preservação desses recursos e das miniaturas. A decisão de entrega usa os pares independentes, sem tracing.

## Método e limites

O [servidor instrumentado](../roteiros/injetar.js) parte de `71a4b5f`. A abertura descarta o desenho como na base. Os blocos de liberação são ativados ao clicar Voltar e o efeito é medido na próxima abertura. O controle mantém as correções de comportamento. A rampa e os canvases são manipulados pela rotina original, inclusive a marca de desenho liberado quando essa rotina é chamada. O ensaio usa o fluxo 3D das duas pistas. Um recurso que a cena não criou não gera economia nesse braço.

O [roteiro](../roteiros/perfil.mjs) usa um Chromium por pista e duas entradas de aquecimento. São seis blocos com 12 condições. O início gira cinco posições a cada dois blocos e a ordem inverte em blocos ímpares. Os blocos 0 a 4 usam GC natural. No bloco 5, a bancada chama HeapProfiler.collectGarbage antes de cada reentrada e mede o heap, o PSS e as áreas. Como as condições se alternam na mesma página, a coleta pode atingir objetos de ciclos anteriores. A bissecção é exploratória. Ela não é um dos pares oficiais com exigência de load1 abaixo de 10.

O CDP identifica PID e TID por uma marca da página confirmada com SystemInfo. As marcas de Tracing delimitam a criação, a grade e seus vetores. O roteiro une os intervalos sobrepostos de GC na thread principal, recortados pela criação. O arquivo grava tipo, início relativo e duração em microssegundos, além das diferenças de Performance.getMetrics entre clique e desenho. Os contadores de /proc/PID/stat e schedstat são lidos a cada 8 ms pelo Node, com relógio monotônico alinhado ao trace. A janela externa excedeu a criação em até 14,2 e 16,3 ms. O núcleo da thread vem de /proc/PID/task/TID/stat e a frequência de cpuinfo_avg_freq. O tempo de GC está incluído nos trechos, assim como o tempo de sistema. Não some as linhas da tabela.

[Dados da Maratona](perfil-maratona.log) · [Dados da Longa](perfil-longa.log) · [Resumos e F103](resumo.jsonl) · [Cálculo](../roteiros/analisar.py)
