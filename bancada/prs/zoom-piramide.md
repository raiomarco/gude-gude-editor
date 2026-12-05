# Otimização do Testar 3D com paridade durante o gesto

A prova de aceitação compara cada quadro do zoom, da pinça e do arrasto com a v2.7, na mesma pose, no mesmo passo da física e com o mesmo relógio. O [experimento com imagens esticadas](../spike-zoom/esticada-spike5.md) ficou na bancada após a decisão repassada em 04/12, às 23h55.

O rascunho local `pr/zoom-piramide` tem um commit sobre a v2.7. A primeira versão reúne o índice espacial e a prova de 580 quadros idênticos. A segunda rodada mede se vale incluir a otimização da rampa.

## Mudança em avaliação

Os ladrilhos da v2.7 já são guardados com chaves que incluem o nível de zoom. Para acelerar a pintura de um ladrilho faltante, o índice usa caixas por trecho da pista para encontrar pisos, paredes, obstáculos e postes na área visível. Os índices saem na mesma ordem da pista, inclusive os segmentos que formam as emendas da rampa. A fila, a escala, a reciclagem de canvas e os comandos de pintura continuam os mesmos.

A segunda candidata também reutiliza as cores dos traços da rampa e as marcas de proximidade das pontas das paredes, calculadas uma vez por geometria.

## Método

- **Tempos** em Chromium 157 com janela X11 no Xvfb. Canvas 2D acelerado via ANGLE/Vulkan, surge com i9-13980HX e RTX 4090 Laptop, Chromium nas CPUs 16–17 com escopo de 4 GiB e Node na CPU 18.
- **Pixels** em Chromium headless, com SHA-256 do RGBA inteiro de cada quadro de gesto. O relógio do desenho usa os mesmos valores lógicos nos dois lados, inclusive em torno dos limites de tempo dos ladrilhos. A leitura ocorre numa superfície separada.
- **Casos** com 1.000 bolinhas, viewport CSS de 1.280 × 720, Maratona e Longa, DPR 1 e 2. Os JSONL trazem os valores de load de início e fim.

O [primeiro comparativo X11](../spike-zoom/x11-esticada-vs-indice-spike5.jsonl.gz) registra a v2.7, a variante esticada e a candidata com índice espacial. As métricas são tempo síncrono de desenho no meio do gesto e intervalo entre RAFs. A abertura de uma página nova por tomada mantém o aquecimento do roteiro igual entre versões.

## Pixels durante os gestos

As duas candidatas com o pintor da v2.7 bateram nos **580 de 580 quadros**. A variante esticada bateu em **94 de 580**. Cada par usou pose, passo, cortes e relógio iguais. [Hashes RGBA por quadro](../spike-zoom/hashes-gestos-spike5.jsonl.gz)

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

A segunda candidata passou nos 18 casos do conferidor da `bancada-2.7`. Maratona e Longa rodaram com 1.000 bolinhas por 12 s. Os outros 16 casos exercitaram quedas. [Resultado do conferidor](../spike-zoom/fisica-exata-spike5.log.gz)

## Reprodução

```sh
export PLAYWRIGHT_MODULE=/caminho/para/node_modules/playwright
pasta=$(mktemp -d)
candidato=pr/zoom-piramide
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' bancada/spike-zoom/carga.sh --janela-x11 --base 0741412 --candidato "$candidato" --roteiros pan,zoom,pinca --pausa-tempos 24 --repeticoes 2 > "$pasta/tempos.jsonl"
python3 bancada/spike-zoom/resumir.py "$pasta/tempos.jsonl"
bancada/spike-zoom/carga.sh --hash-gestos --pixels-sem-raf --base 0741412 --anterior spike/zoom-piramide-5-esticada --candidato "$candidato" --roteiros pan,zoom,pinca --pausa-pixels 20 --repeticoes 1 > "$pasta/pixels.jsonl"
python3 bancada/spike-zoom/resumir.py "$pasta/pixels.jsonl" --hash-gestos
mkdir -p "$pasta/base" "$pasta/candidato"
git archive 0741412 | tar -x -C "$pasta/base"
git archive "$candidato" | tar -x -C "$pasta/candidato"
bancada/spike-zoom/fisica.sh "$pasta/base" "$pasta/candidato" "$pasta/fisica"
```
