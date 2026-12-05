# Otimização do Testar 3D com paridade durante o gesto

A prova de aceitação compara cada quadro do zoom, da pinça e do arrasto com a v2.7, na mesma pose, no mesmo passo da física e com o mesmo relógio. O [experimento com imagens esticadas](../spike-zoom/esticada-spike5.md) ficou na bancada após a decisão repassada em 04/12, às 23h55.

O rascunho local `pr/zoom-piramide` tem um commit sobre a v2.7. O índice espacial manteve os 1.632 quadros de gesto e as 40 capturas paradas idênticos. A tomada de seleção mostrou ganho no zoom e na volta da Longa DPR 1. A matriz de tempo e a memória da versão exata aguardam a liberação da GPU pela M3.

## Mudança

Os ladrilhos da v2.7 já são guardados com chaves que incluem o nível de zoom. Para acelerar a pintura de um ladrilho faltante, o índice usa caixas por trecho da pista para encontrar pisos, paredes, obstáculos e postes na área visível. Os índices saem na mesma ordem da pista, inclusive os segmentos que formam as emendas da rampa. A fila, a escala, a reciclagem de canvas e os comandos de pintura continuam os mesmos.

A segunda candidata também reutiliza as cores dos traços da rampa e as marcas de proximidade das pontas das paredes, calculadas uma vez por geometria. O patch dessa variante aplica sobre o código do rascunho local com `gzip -dc bancada/spike-zoom/rampa-spike5.patch.gz | git apply`. [Patch do experimento](../spike-zoom/rampa-spike5.patch.gz)

## Método

- **Tempos** em Chromium 157 com janela X11 no Xvfb. Canvas 2D acelerado via ANGLE/Vulkan, surge com i9-13980HX e RTX 4090 Laptop, Chromium nas CPUs 16–17 com escopo de 4 GiB e Node na CPU 18.
- **Pixels** em Chromium headless, com SHA-256 do RGBA inteiro de cada quadro de gesto. O relógio do desenho usa os mesmos valores lógicos nos dois lados, inclusive em torno dos limites de tempo dos ladrilhos. A leitura ocorre numa superfície separada.
- **Casos** com 1.000 bolinhas, viewport CSS de 1.280 × 720, Maratona e Longa, DPR 1 e 2. Os JSONL trazem os valores de load de início e fim.

O [primeiro comparativo X11](../spike-zoom/x11-esticada-vs-indice-spike5.jsonl.gz) registra a v2.7, a variante esticada e a candidata com índice espacial. As métricas são tempo síncrono de desenho no meio do gesto e intervalo entre RAFs. A abertura de uma página nova por tomada mantém o aquecimento do roteiro igual entre versões.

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

## Pixels durante os gestos

As duas candidatas com o pintor da v2.7 bateram nos **580 de 580 quadros**. A variante esticada bateu em **94 de 580**. Cada par usou pose, passo, cortes e relógio iguais. [Hashes RGBA por quadro](../spike-zoom/hashes-gestos-spike5.jsonl.gz)

No complemento, que inclui a queda, o vai e volta e a pista toda, o rascunho bateu em **1.052 de 1.052 quadros do roteiro** e em **40 de 40 quadros parados**. A versão escolhida conservou a reciclagem de canvas da v2.7. [Hashes do complemento](../spike-zoom/hashes-complemento-spike5.jsonl.gz)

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

## Física

A candidata escolhida e a segunda passaram nos 18 casos do conferidor da `bancada-2.7`. Maratona e Longa rodaram com 1.000 bolinhas por 12 s. Os outros 16 casos exercitaram quedas. [Resultado da candidata escolhida](../spike-zoom/fisica-pr-spike5.log.gz) · [Resultado da segunda candidata](../spike-zoom/fisica-exata-spike5.log.gz)

## Integração

O rascunho local está em `7e6369a8eb3df499538baf7ecc4e951c4aaf5289`, com um único arquivo de jogo, `desenho.js`. O histórico do fork continua local. Para reverter o patch depois de aplicá-lo, use `git revert 7e6369a8eb3df499538baf7ecc4e951c4aaf5289`.

As duas candidatas conflitam apenas com o PR 12, `pr/queda-rampa`, em `desenho.js`. O resultado foi o mesmo usando as pontas locais e os SHAs revalidados sobre a v2.7. Os outros 12 PRs da lista juntam sem conflito textual. Os PRs 6 e 15 são obsoletos. [Recibo do Git](../spike-zoom/conflitos-exata-spike5.tsv) · [Lista das pontas](../provas-0741412/prs.tsv)

## Reprodução

```sh
export PLAYWRIGHT_MODULE=/caminho/para/node_modules/playwright
pasta=$(mktemp -d)
candidato=pr/zoom-piramide
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' bancada/spike-zoom/carga.sh --janela-x11 --base 0741412 --candidato "$candidato" --roteiros pan,zoom,pinca --pausa-tempos 24 --repeticoes 2 > "$pasta/tempos.jsonl"
python3 bancada/spike-zoom/resumir.py "$pasta/tempos.jsonl"
bancada/spike-zoom/carga.sh --hash-gestos --pixels-sem-raf --base 0741412 --anterior spike/zoom-piramide-5-esticada --candidato "$candidato" --roteiros pan,zoom,pinca --pausa-pixels 20 --repeticoes 1 > "$pasta/pixels.jsonl"
python3 bancada/spike-zoom/resumir.py "$pasta/pixels.jsonl" --hash-gestos
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' bancada/spike-zoom/carga.sh --janela-x11 --base 0741412 --candidato "$candidato" --queda sim --roteiros pan,zoom,pinca,vai-volta,toda --pausa-tempos 24 --repeticoes 1 > "$pasta/tempos-extra.jsonl"
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' bancada/spike-zoom/carga.sh --janela-x11 --base 0741412 --candidato "$candidato" --roteiros vai-volta,toda --pausa-tempos 24 --repeticoes 1 >> "$pasta/tempos-extra.jsonl"
bancada/spike-zoom/carga.sh --hash-gestos --pixels-sem-raf --base 0741412 --candidato "$candidato" --queda sim --roteiros pan,zoom,pinca,vai-volta,toda --pausa-pixels 20 --repeticoes 1 > "$pasta/pixels-extra.jsonl"
bancada/spike-zoom/carga.sh --hash-gestos --pixels-sem-raf --base 0741412 --candidato "$candidato" --roteiros vai-volta,toda --pausa-pixels 20 --repeticoes 1 >> "$pasta/pixels-extra.jsonl"
python3 bancada/spike-zoom/resumir.py "$pasta/tempos-extra.jsonl"
python3 bancada/spike-zoom/resumir.py "$pasta/pixels-extra.jsonl" --hash-gestos
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' bancada/spike-zoom/carga.sh --janela-x11 --base 0741412 --candidato "$candidato" --roteiros zoom --pausa-tempos 48 --repeticoes 1 --memoria > "$pasta/memoria.jsonl"
python3 bancada/spike-zoom/resumir.py "$pasta/memoria.jsonl" --memoria
mkdir -p "$pasta/base" "$pasta/candidato"
git archive 0741412 | tar -x -C "$pasta/base"
git archive "$candidato" | tar -x -C "$pasta/candidato"
bancada/spike-zoom/fisica.sh "$pasta/base" "$pasta/candidato" "$pasta/fisica"
```
