# F93 · Recomeçar e preparo da pista no Worker

A referência de produto é `5962194110a50d59a8161118c8683b69fc7222bc`. A referência de publicação é `760717b9694c11b7b8f00cbdf0aa2b7c4cb1dba1`. A execução usou o fork `raiomarco/gude-gude-editor`.

## Snapshot do mundo vazio

O commit `d7845d3c0e86bcc5c962906c816b25a7c395f6bb` altera quatro arquivos (+65/−14). O Testar fotografa o mundo antes das bolinhas e recupera os corpos cinemáticos e colisores pelos handles. Os objetos mutáveis de cada corrida são reconstruídos. A foto é descartada ao sair ou ao trocar a pista ou o ajuste. A guarda de 4.096 paredes e postes exclui pistas pequenas: a tomada exploratória mostrou ganho dentro do A/A ou regressão no Circuito Espacial.

O tempo inclui o clique em Recomeçar e termina quando o primeiro quadro com bolinhas novas acaba de ser desenhado. Cada linha tem nove trios alternados A/B/A e A/A com 1.000 bolinhas. Cada tomada descarta o primeiro Recomeçar e usa a mediana dos três seguintes. O ganho é a mediana da diferença entre a média dos dois controles de cada trio e a candidata. O A/A é a mediana da diferença absoluta entre os controles. Tanto a RTX quanto o SwiftShader foram confirmados via CDP em janela Xvfb. A CPU da página foi limitada em 4× pelo CDP. O Worker manteve o agendamento habitual do Chromium.

| Perfil | Pista | Worker | Base (ms) | Candidata (ms) | Ganho pareado (ms) | A/A (ms) | Pares acima do A/A |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| A | Maratona | Não | 84,2 | 51,2 | 25,5 | 16,2 | 5/9 |
| A | Maratona | Sim | 34,4 | 34,4 | 0,6 | 1,6 | 3/9 |
| A | Tudo Caro | Não | 91,0 | 52,9 | 37,5 | 6,3 | 9/9 |
| A | Tudo Caro | Sim | 61,7 | 35,4 | 19,9 | 9,9 | 7/9 |
| A | Circuito Espacial | Não | 17,9 | 19,2 | -1,6 | 1,8 | 1/9 |
| A | Circuito Espacial | Sim | 16,5 | 16,1 | 0,4 | 0,6 | 3/9 |
| B | Maratona | Não | 82,0 | 56,9 | 21,5 | 9,8 | 7/9 |
| B | Maratona | Sim | 64,9 | 72,6 | -1,4 | 5,4 | 1/9 |
| B | Tudo Caro | Não | 134,4 | 97,9 | 40,6 | 16,5 | 8/9 |
| B | Tudo Caro | Sim | 99,7 | 103,1 | 10,7 | 29,7 | 1/9 |
| B | Circuito Espacial | Não | 38,3 | 46,3 | -8,7 | 6,6 | 0/9 |
| B | Circuito Espacial | Sim | 49,9 | 50,2 | -0,5 | 4,6 | 1/9 |

As tomadas do Circuito Espacial usaram o protótipo sem o limite de tamanho. A prova de paridade usa o limite de produção. Ganhos acima do A/A apareceram nas duas pistas grandes e nos dois rasters no motor principal, e na Tudo Caro com Worker na RTX. A Maratona com Worker e a Tudo Caro com Worker em software ficaram dentro do A/A.

O protótipo em Node reproduziu os primeiros 300 passos e restaurou bytes idênticos na Maratona, Tudo Caro, Circuito Espacial e Botão e Porta. A foto vazia mediu 2.352.850 bytes na Maratona e 4.039.298 bytes em Tudo Caro.

[Tempos RTX](evidencias/snapshot-a.jsonl.gz) · [Tempos SwiftShader](evidencias/snapshot-b.jsonl.gz) · [Protótipo Node](evidencias/prototipo.log)
