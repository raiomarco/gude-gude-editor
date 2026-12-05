# Índice espacial preserva os pixels e fica na bancada

O índice espacial preservou os 1.632 quadros do gesto e as 40 capturas de pausa. Em X11, o p95 caiu em 26 de 40 combinações. Nas 12 replicadas, quatro melhoraram nas duas tomadas e o arrasto da Maratona DPR 2 piorou nas duas. O resultado não atingiu o critério de desempenho consistente. O [experimento com imagens esticadas](../spike-zoom/esticada-spike5.md) ficou na bancada após a decisão repassada em 04/12, às 23h55.

O rascunho local `pr/zoom-piramide` tem um commit sobre a v2.7. O índice espacial manteve os 1.632 quadros de gesto e as 40 capturas paradas idênticos. A tomada de seleção mostrou ganho no zoom e na volta da Longa DPR 1. A matriz pós-M3 e a memória já foram medidas em X11.

## Mudança

Os ladrilhos da v2.7 já são guardados com chaves que incluem o nível de zoom. Para acelerar a pintura de um ladrilho faltante, o índice usa caixas por trecho da pista para encontrar pisos, paredes, obstáculos e postes na área visível. Os índices saem na mesma ordem da pista, inclusive os segmentos que formam as emendas da rampa. A fila, a escala, a reciclagem de canvas e os comandos de pintura continuam os mesmos.

A segunda candidata também reutiliza as cores dos traços da rampa e as marcas de proximidade das pontas das paredes, calculadas uma vez por geometria. O patch dessa variante aplica sobre o índice espacial arquivado com `gzip -dc bancada/spike-zoom/rampa-spike5.patch.gz | git apply`. [Patch do experimento](../spike-zoom/rampa-spike5.patch.gz)

## Método

- **Tempos** em Chromium 157 com janela X11 no Xvfb. Canvas 2D acelerado via ANGLE/Vulkan, surge com i9-13980HX e RTX 4090 Laptop, Chromium nas CPUs 16–17 com escopo de 4 GiB e Node na CPU 18.
- **Pixels** em Chromium headless, com SHA-256 do RGBA inteiro de cada quadro de gesto. O relógio do desenho usa os mesmos valores lógicos nos dois lados, inclusive em torno dos limites de tempo dos ladrilhos. A leitura ocorre numa superfície separada.
- **Casos** com 1.000 bolinhas, viewport CSS de 1.280 × 720, Maratona e Longa, DPR 1 e 2. Os JSONL trazem os valores de load de início e fim.

O [primeiro comparativo X11](../spike-zoom/x11-esticada-vs-indice-spike5.jsonl.gz) registra a v2.7, a variante esticada e a candidata com índice espacial. As métricas são tempo síncrono de desenho no meio do gesto e intervalo entre RAFs. A abertura de uma página nova por tomada mantém o aquecimento do roteiro igual entre versões.

A M3 documentou a diferença entre os compostores em `git show 4b13b14:bancada/janela/README.md`. Na Maratona DPR 2, o pan do Spike 4 passou de **91,6 → 50,9 ms** em headless para **10,0 → 22,2 ms** em janela. Para a decisão de proposta, os tempos deste spike usam X11.

## Tempos no Xvfb

Na seleção, com a GPU compartilhada pela M3, o índice espacial ficou com a menor média geométrica do p95 do zoom em relação à v2.7, **8,7% menor** nas quatro combinações. A variante que também simplifica o preparo da rampa ficou **3,1% abaixo** da v2.7. [Dados das duas tomadas](../spike-zoom/x11-paridade-spike5.jsonl.gz)

Valores em ms. A carga de 1 minuto variou de 17,6 a 33,1. A coluna de pausa reúne o maior tempo síncrono do desenho e a última coluna o maior intervalo entre RAFs nas mesmas pausas.

| Pista | DPR | Gesto | v2.7 pico / p95 | Índice pico / p95 | Pico das pausas | Pico RAF das pausas |
| --- | --- | --- | --- | --- | --- | --- |
| Maratona | 1 | Arrasto | 22,8 / 14,8 | 22,2 / 18,1 | 20,0 → 22,6 | 66,7 → 66,7 |
| Maratona | 1 | Zoom | 81,3 / 30,9 | 76,9 / 33,7 | 42,4 → 47,2 | 116,7 → 116,7 |
| Maratona | 1 | Pinça | 37,2 / 35,0 | 37,1 / 29,0 | 73,3 → 63,6 | 116,7 → 116,6 |
| Maratona | 2 | Arrasto | 37,5 / 20,5 | 26,6 / 20,6 | 55,4 → 42,2 | 133,2 → 83,4 |
| Maratona | 2 | Zoom | 89,3 / 63,6 | 76,4 / 55,9 | 39,9 → 45,4 | 150,0 → 116,7 |
| Maratona | 2 | Pinça | 34,9 / 29,6 | 42,5 / 35,3 | 78,2 → 58,6 | 116,7 → 116,6 |
| Longa | 1 | Arrasto | 11,6 / 10,4 | 11,3 / 9,6 | 7,0 → 6,6 | 50,1 → 33,4 |
| Longa | 1 | Zoom | 44,3 / 28,9 | 39,2 / 23,6 | 19,4 → 12,8 | 83,4 → 66,7 |
| Longa | 1 | Pinça | 41,0 / 31,1 | 28,3 / 22,9 | 8,6 → 9,4 | 66,7 → 33,4 |
| Longa | 2 | Arrasto | 20,4 / 13,3 | 14,0 / 11,0 | 12,6 → 11,9 | 50,0 → 50,0 |
| Longa | 2 | Zoom | 317,5 / 117,1 | 336,9 / 104,1 | 39,6 → 54,5 | 199,9 → 250,0 |
| Longa | 2 | Pinça | 24,6 / 20,7 | 24,5 / 20,9 | 11,1 → 10,4 | 50,1 → 66,6 |

A Longa DPR 1 melhorou no zoom durante o gesto (**28,9 → 23,6 ms** no p95) e nas pausas (**19,4 → 12,8 ms** no pico). Na Longa DPR 2 o p95 do zoom caiu de **117,1 para 104,1 ms**, e o pico da pausa subiu de **39,6 para 54,5 ms**. A meta de igualar ou melhorar todas as pausas continua aberta.

### Matriz pós-M3

A tomada em X11 iniciada às 02h09 de 05/12 cobriu 40 combinações, com load de 1 minuto entre 17,5 e 30,66. O p95 caiu em 26 de 40. As pausas pioraram em 12. No zoom, o p95 caiu em seis de oito casos. No arrasto, caiu em três de oito, subiu em quatro e empatou em um. [Matriz completa](../spike-zoom/matriz-exata-spike5.md)

Na Longa DPR 1 sem queda, o p95 do zoom caiu de **27,0 para 24,6 ms** e o pico das pausas de **13,1 para 7,2 ms**. Na Maratona, o arrasto sem queda subiu de **12,8 para 13,4 ms** em DPR 1 e de **19,1 para 22,5 ms** em DPR 2. [Dados da tomada](../spike-zoom/x11-final-spike5.jsonl.gz)

### Repetição dos três gestos sem queda

A repetição começou às 02h21, com a ordem dos lados invertida. O arrasto da Maratona DPR 2 piorou de **19,1 para 22,5 ms** na matriz e de **16,3 para 30,9 ms** na confirmação. O p95 do zoom melhorou nas duas tomadas na Longa DPR 1. Os dois DPRs da Maratona mudaram de direção entre tomadas. A contagem e os tempos abaixo sustentam a decisão de arquivar a proposta na bancada. [Dados da repetição](x11-confirmacao-spike5.jsonl.gz)

| Pista | DPR | Gesto | p95 na matriz | p95 na repetição | Pausa na matriz | Pausa na repetição |
| --- | --- | --- | --- | --- | --- | --- |
| Maratona | 1 | Arrasto | 12,8 → 13,4 | 12,4 → 11,1 | 23,5 → 21,0 | 21,4 → 24,4 |
| Maratona | 1 | Zoom | 30,4 → 20,1 | 20,7 → 22,0 | 37,2 → 28,3 | 35,1 → 31,8 |
| Maratona | 1 | Pinça | 25,1 → 21,4 | 24,2 → 23,1 | 88,1 → 33,2 | 35,8 → 40,8 |
| Maratona | 2 | Arrasto | 19,1 → 22,5 | 16,3 → 30,9 | 38,2 → 37,5 | 35,8 → 33,6 |
| Maratona | 2 | Zoom | 88,5 → 46,7 | 50,5 → 59,0 | 60,0 → 37,8 | 66,1 → 54,8 |
| Maratona | 2 | Pinça | 37,2 → 36,7 | 22,9 → 28,9 | 57,4 → 56,5 | 42,5 → 38,2 |
| Longa | 1 | Arrasto | 9,5 → 9,1 | 17,8 → 13,1 | 6,8 → 5,7 | 13,6 → 11,1 |
| Longa | 1 | Zoom | 27,0 → 24,6 | 35,7 → 30,7 | 13,1 → 7,2 | 26,0 → 24,9 |
| Longa | 1 | Pinça | 37,4 → 25,5 | 38,4 → 38,1 | 8,0 → 5,9 | 12,8 → 16,4 |
| Longa | 2 | Arrasto | 10,6 → 10,6 | 14,7 → 8,7 | 8,4 → 16,4 | 18,6 → 12,9 |
| Longa | 2 | Zoom | 106,2 → 106,3 | 119,6 → 102,8 | 28,8 → 26,2 | 29,8 → 28,0 |
| Longa | 2 | Pinça | 15,6 → 15,7 | 26,5 → 13,6 | 6,7 → 7,6 | 13,4 → 9,1 |

## Pixels durante os gestos

As duas candidatas com o pintor da v2.7 bateram nos **580 de 580 quadros**. A variante esticada bateu em **94 de 580**. Cada par usou pose, passo, cortes e relógio iguais. [Hashes RGBA por quadro](../spike-zoom/hashes-gestos-spike5.jsonl.gz)

No complemento, que inclui a queda, o vai e volta e a pista toda, o índice bateu em **1.052 de 1.052 quadros do roteiro** e em **40 de 40 quadros parados**. A versão escolhida conservou a reciclagem de canvas da v2.7. [Hashes do complemento](../spike-zoom/hashes-complemento-spike5.jsonl.gz)

A [matriz de paridade](../spike-zoom/matriz-exata-spike5.md) cobre 40 combinações.

| Pista | DPR | Queda | Gesto | Tomada | Quadros | Esticada | Índice espacial | Índice e rampa |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Maratona | 1 | não | pan | 1 | 60 | 50/60 | 60/60 | 60/60 |
| Maratona | 1 | não | zoom | 1 | 66 | 3/66 | 66/66 | 66/66 |
| Maratona | 1 | não | pinca | 1 | 24 | 0/24 | 24/24 | 24/24 |
| Maratona | 2 | não | pan | 1 | 60 | 0/60 | 60/60 | 60/60 |
| Maratona | 2 | não | zoom | 1 | 66 | 0/66 | 66/66 | 66/66 |
| Maratona | 2 | não | pinca | 1 | 24 | 0/24 | 24/24 | 24/24 |
| Longa | 1 | não | pan | 1 | 60 | 41/60 | 60/60 | 60/60 |
| Longa | 1 | não | zoom | 1 | 56 | 0/56 | 56/56 | 56/56 |
| Longa | 1 | não | pinca | 1 | 24 | 0/24 | 24/24 | 24/24 |
| Longa | 2 | não | pan | 1 | 60 | 0/60 | 60/60 | 60/60 |
| Longa | 2 | não | zoom | 1 | 56 | 0/56 | 56/56 | 56/56 |
| Longa | 2 | não | pinca | 1 | 24 | 0/24 | 24/24 | 24/24 |

Esticada 94/580 · Índice espacial 580/580 · Índice e rampa 580/580

## Memória do índice espacial em janela X11

MiB, v2.7 → índice espacial. A bancada abriu um Chromium novo por tomada. O RSS soma os processos do navegador no escopo e o PSS rateia as páginas compartilhadas. O CDP mediu o heap JS do renderer e o volume RGBA soma as superfícies conhecidas. A última coluna é a amostra de VRAM do PID da GPU.

| Pista | DPR | Pose | RSS | PSS | Heap JS usado | RGBA conhecido | Pico do escopo | VRAM do processo GPU |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Maratona | 1 | perto | 1274,9 → 1273,6 | 583,6 → 586,3 | 37,1 → 54,6 | 132,0 → 130,0 | 484,8 → 487,3 | 369 → 346 |
| Maratona | 1 | longe | 1299,6 → 1308,2 | 602,2 → 614,9 | 57,9 → 55,8 | 138,3 → 136,2 | 540,6 → 546,2 | 255 → 252 |
| Maratona | 2 | perto | 1258,1 → 1264,9 | 570,0 → 576,8 | 51,0 → 48,9 | 189,5 → 189,5 | 505,3 → 493,7 | 385 → 552 |
| Maratona | 2 | longe | 1319,0 → 1325,0 | 623,7 → 628,4 | 47,6 → 61,5 | 187,0 → 187,0 | 527,7 → 533,9 | 481 → 513 |
| Longa | 1 | perto | 1215,3 → 1220,7 | 527,9 → 530,7 | 41,0 → 43,9 | 117,5 → 117,5 | 437,6 → 439,6 | 242 → 248 |
| Longa | 1 | longe | 1259,9 → 1267,3 | 564,5 → 568,8 | 42,1 → 39,8 | 123,8 → 123,8 | 470,1 → 471,5 | 239 → 225 |
| Longa | 2 | perto | 1216,2 → 1199,7 | 525,3 → 510,9 | 28,4 → 35,0 | 177,9 → 180,0 | 437,7 → 501,5 | 361 → 337 |
| Longa | 2 | longe | 1257,0 → 1260,1 | 557,8 → 562,9 | 47,6 → 50,7 | 186,0 → 186,0 | 461,4 → 501,5 | 445 → 387 |

O zoom perto foi amostrado após nove quadros de pausa. A pose longe veio depois de mais 48 quadros ao fim do roteiro. As quatro duplas tiveram os mesmos passos e poses em ambos os pontos.

O maior pico do escopo foi de **546,2 MiB**, com zero eventos de limite ou OOM. A API `measureUserAgentSpecificMemory` ficou indisponível sem isolamento entre origens. A amostra de VRAM é do processo GPU inteiro. [Dados de memória em janela](../spike-zoom/memoria-exata-spike5.jsonl.gz)

## Física

A candidata escolhida e a segunda passaram nos 18 casos do conferidor da `bancada-2.7`. Maratona e Longa rodaram com 1.000 bolinhas por 12 s. Os outros 16 casos exercitaram quedas. [Resultado da candidata escolhida](../spike-zoom/fisica-pr-spike5.log.gz) · [Resultado da segunda candidata](../spike-zoom/fisica-exata-spike5.log.gz)

## Integração

O experimento tem um único commit e altera só `desenho.js`. Para reverter após aplicá-lo, use `git revert 7e6369a8eb3df499538baf7ecc4e951c4aaf5289`.

As duas candidatas conflitam apenas com o PR 12, `pr/queda-rampa`, em `desenho.js`. O resultado foi o mesmo usando as pontas locais e os SHAs revalidados sobre a v2.7. Os outros 12 PRs da lista juntam sem conflito textual. Os PRs 6 e 15 são obsoletos. [Recibo do Git](../spike-zoom/conflitos-exata-spike5.tsv) · [Lista das pontas](../provas-0741412/prs.tsv)

## Reprodução

```sh
export PLAYWRIGHT_MODULE=/caminho/para/node_modules/playwright
pasta=$(mktemp -d)
candidato=spike/zoom-piramide-5-indice
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' bancada/spike-zoom/carga.sh --janela-x11 --base 0741412 --candidato "$candidato" --queda nao,sim --roteiros pan,zoom,pinca,vai-volta,toda --pausa-tempos 24 --repeticoes 1 > "$pasta/tempos.jsonl"
python3 bancada/spike-zoom/resumir.py "$pasta/tempos.jsonl"
bancada/spike-zoom/carga.sh --hash-gestos --pixels-sem-raf --base 0741412 --anterior spike/zoom-piramide-5-esticada --candidato "$candidato" --roteiros pan,zoom,pinca --pausa-pixels 20 --repeticoes 1 > "$pasta/pixels.jsonl"
python3 bancada/spike-zoom/resumir.py "$pasta/pixels.jsonl" --hash-gestos
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' bancada/spike-zoom/carga.sh --janela-x11 --base 0741412 --candidato "$candidato" --lados spike,base --roteiros pan,zoom,pinca --pausa-tempos 24 --repeticoes 1 > "$pasta/confirmacao.jsonl"
python3 bancada/spike-zoom/resumir.py "$pasta/confirmacao.jsonl"
bancada/spike-zoom/carga.sh --hash-gestos --pixels-sem-raf --base 0741412 --candidato "$candidato" --queda sim --roteiros pan,zoom,pinca,vai-volta,toda --pausa-pixels 20 --repeticoes 1 > "$pasta/pixels-extra.jsonl"
bancada/spike-zoom/carga.sh --hash-gestos --pixels-sem-raf --base 0741412 --candidato "$candidato" --roteiros vai-volta,toda --pausa-pixels 20 --repeticoes 1 >> "$pasta/pixels-extra.jsonl"
python3 bancada/spike-zoom/resumir.py "$pasta/pixels-extra.jsonl" --hash-gestos
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' bancada/spike-zoom/carga.sh --janela-x11 --base 0741412 --candidato "$candidato" --roteiros zoom --pausa-tempos 48 --repeticoes 1 --memoria > "$pasta/memoria.jsonl"
python3 bancada/spike-zoom/resumir.py "$pasta/memoria.jsonl" --memoria
mkdir -p "$pasta/base" "$pasta/candidato"
git archive 0741412 | tar -x -C "$pasta/base"
git archive "$candidato" | tar -x -C "$pasta/candidato"
bancada/spike-zoom/fisica.sh "$pasta/base" "$pasta/candidato" "$pasta/fisica"
```
