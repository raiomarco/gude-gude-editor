# F103 e F102 · Câmera e reentrada do Testar na v2.95

Base `b340a53`, controle da regressão `c12d046` e correção `71a4b5fb18718de7677e218cec557b4a0b899b7e`. A bancada deriva de `aud/f101` em `2f9bef6`. A correção guarda o pedido de enquadramento da abertura até a montagem ou o erro da tentativa vigente. Recomeçar durante o download herda esse pedido. Recomeçar no aviso mantém a câmera.

Provas em andamento. Os resultados parciais ficam em [etapas.tsv](evidencias/etapas.tsv) e [verificacao.json](evidencias/verificacao.json).
## F102 · Reentrada

A reentrada ficou mais lenta nas duas pistas pelo critério da F101. A diferença das medianas superou a maior diferença entre tomadas da própria base. Na Maratona a ordem e a carga limitam a interpretação. O par BA favoreceu a candidata em 89 ms, e a carga subiu antes de B nos dois pares AB mais lentos. Na Longa os três pares pioraram. A bancada mostra onde o tempo foi gasto. Ela não isola uma relação causal com a liberação de recursos. Nenhuma alteração adicional foi feita no produto.

A é a v2.95 e B é a correção sobre a F101. Cada par começou após verificar `load1 < 10` e obter a vaga da bancada. [Janelas](evidencias/janelas.tsv) registra horário de Brasília, par, carga e ocupação antes da reserva (1 indica outra unidade pesada do GUDE). A leitura no início de cada lado é posterior à abertura do navegador. A carga variou dentro de cada par. Todos os pares são da mesma máquina, no Chromium com janela, RTX, 1280 × 720 e DPR 1. Cada lado abre um Chromium novo e faz 30 ciclos, totalizando 360. A mediana do clique ao fim do primeiro quadro 3D usa os ciclos 2 a 30. O ciclo frio fica fora.

| Pista e par | Ordem | Carga ao reservar | Carga A | Carga B | A (s) | B (s) | B − A (s) |
|---|---|---:|---:|---:|---:|---:|---:|
| [Maratona 1](evidencias/memoria-maratona-1.log) | AB | 9,53 | 9,25 | 19,28 | 4,3529 | 5,7787 | +1,4258 |
| [Maratona 2](evidencias/memoria-maratona-2.log) | BA | 6,82 | 5,44 | 6,43 | 3,3384 | 3,2498 | −0,0886 |
| [Maratona 3](evidencias/memoria-maratona-3.log) | AB | 8,31 | 8,31 | 16,20 | 3,5467 | 5,1115 | +1,5648 |
| [Longa 1](evidencias/memoria-longa-1.log) | AB | 9,90 | 9,75 | 12,64 | 3,2669 | 3,3041 | +0,0372 |
| [Longa 2](evidencias/memoria-longa-2.log) | BA | 6,52 | 16,07 | 9,92 | 3,1045 | 3,4840 | +0,3795 |
| [Longa 3](evidencias/memoria-longa-3.log) | AB | 9,55 | 9,11 | 12,03 | 3,2759 | 3,5256 | +0,2497 |

### Onde a reentrada gasta tempo

Os tempos abaixo são medianas das três tomadas por lado, em ms. O A/A é a amplitude das três medianas da base. As marcas de tempo cercam as chamadas em `aoTestar` e `montarSimulacaoDoTeste`. O quadro vai do início ao retorno do callback, sem medir a apresentação no monitor. A bancada confere a soma das seis partes em cada reentrada. As medianas independentes não são aditivas.

| Trecho | Maratona A | B | A/A | Longa A | B | A/A |
|---|---:|---:|---:|---:|---:|---:|
| Clique até a montagem | 63,8 | 102,1 | 21,5 | 68,3 | 86,7 | 12,7 |
| `montarPista` | 56,6 | 78,1 | 12,4 | 57,6 | 58,7 | 4,8 |
| Entre as chamadas | 1,7 | 2,4 | 0,4 | 3,0 | 3,1 | 0,4 |
| `criarSimulacao` | 3.186,7 | 4.681,1 | 859,5 | 2.841,1 | 3.026,6 | 150,1 |
| Até o callback | 0,4 | 0,4 | 0,0 | 0,4 | 0,3 | 0,1 |
| Primeiro quadro 3D | 175,6 | 254,4 | 33,8 | 272,1 | 300,9 | 21,0 |
| **Total** | **3.546,7** | **5.111,5** | **1.014,5** | **3.266,9** | **3.484,0** | **171,4** |

A regressão medida é de 1.564,8 ms na Maratona e 217,1 ms na Longa. A mediana dos deltas pareados também supera o A/A, com 1.425,8 e 249,7 ms. A amplitude B/B do total é 2.528,9 e 221,5 ms. A hipótese da revisão sobre o custo dominante se confirmou. A fração de cada ciclo em `criarSimulacao` tem mediana de 91,63% → 91,67% na Maratona e 87,17% → 87,11% na Longa. As funções de montagem e simulação estão intactas. Os dois trechos com maior aumento absoluto foram a simulação (+1.494,4 e +185,5 ms) e o primeiro quadro (+78,8 e +28,8 ms).

### Memória após Voltar

Medição do ciclo 30 após coleta de lixo via CDP. O PSS soma os processos do Chromium. O PSS devolvido é a diferença dentro de cada tomada entre Testar aberto e editor após Voltar. Os pixels de canvas abrangem a página inteira, incluindo o editor. [Dados agregados e valores por tomada](evidencias/memoria.jsonl).

| Medida | Maratona A | B | A/A | Longa A | B | A/A |
|---|---:|---:|---:|---:|---:|---:|
| Heap JS (MiB) | 50,92 | 17,11 | 0,48 | 44,63 | 20,19 | 0,24 |
| PSS fora (MiB) | 644,07 | 422,84 | 12,95 | 455,04 | 375,18 | 204,83 |
| PSS devolvido (MiB) | 9,88 | 84,01 | 4,44 | 6,32 | 50,14 | 0,51 |
| Canvas (pixels) | 28.667.563 | 5.085.616 | 112 | 24.535.861 | 2.561.044 | 0 |
| Sombras (pixels) | 18.002.142 | 0 | 0 | 18.003.032 | 0 | 0 |

A redução do heap e o aumento do PSS devolvido excedem o A/A nas duas pistas. A queda do PSS total após sair excede o A/A na Maratona. Na Longa a diferença fica dentro do A/A e muda de sinal no terceiro par.
