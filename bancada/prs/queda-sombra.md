# Recorta o borrado da sombra na queda de blocos

Candidata local **`c6d4a33`**, um commit em cima da v2.0 (`6e572f1`). O recorte limita a área temporária do borrado e mantém os três apagamentos originais.

## O que trava

O apagamento combina `destination-out` e `filter: blur()` no canvas da sombra do cenário. O Chromium grava os comandos rapidamente e paga pela camada filtrada quando a copia para a tela. O Blink usa os limites do clipe para registrar a área alterada quando há filtro. [Código do Chromium](https://chromium.googlesource.com/chromium/src/+/8e12d2c62671c1c8a4002dff6a6e7fdbd1f3a97d/third_party/blink/renderer/modules/canvas/canvas2d/base_rendering_context_2d.h#570)

O recorte termina depois do bloco, com folga para o traço mais grosso e o borrado. Os limites usam coordenadas inteiras do canvas. Os ensaios com recorte justo e margens de 3σ, 6σ e 12σ mudaram os mesmos pixels de alfa na Maratona. Fixar apenas o eixo X ainda mudou 16 pixels no corte do passo 209. Fixar os dois eixos na origem da camada preservou todos os pixels nessas amostras.

## Bancada local

Surge, i9-13980HX, RTX 4090 Laptop, Chromium 157.0.8103.38 com ANGLE/Vulkan. CDP confirmou Canvas 2D, rasterização e composição por GPU. Chromium nas CPUs 16–17 e coleta no Node 26.13.1 na CPU 18.

Há um quadro 3D por passo de 1/60 s, em 1.280 × 720, DPR 1. A bancada renderiza cada câmera em um caso próprio. O tempo mede a chamada do desenho e inclui o trabalho que o Chromium força dentro dela. A câmera próxima aponta para o próximo bloco da frente, com zoom 0,55. Circuito Espacial (`cima1`, 15 cortes) representa uma pista curta para comparação.

O agendador da R3 é uma **suposição sobre o `corrida.js` fechado**. Os cortes seguem a ordem dos encaixes ao longo de 60 s de simulação e preservam o Final. O trecho medido começa no primeiro vencedor nas corridas com bolinhas e no passo 300 nas vazias.

### Primeira comparação do minuto

Em milissegundos, com 3.600 quadros por versão e um par concluído.

| Pista | Bolinhas | Câmera | p95 v2.0 → candidata | p99 | Pior quadro |
|---|---:|---|---:|---:|---:|
| Maratona | 0 | Toda | 480,0 → 256,4 | 710,1 → 406,6 | 1.200,5 → 663,7 |

Na Maratona vazia, a composição da sombra nos 275 cortes caiu de 376,2 para 106,4 ms de mediana. Entre cortes, ficou abaixo de 0,1 ms de mediana dos dois lados. No pior quadro original, a cópia da sombra levou 709,6 ms e os ladrilhos, 359 ms. [Resumo por rodada e fase](../queda/cadencia-sombra.jsonl)

### Prova de equivalência

**RGBA.** Zero pixels diferentes em 388 quadros com 1.000 bolinhas, nas quatro pistas, nas duas câmeras e em DPR 1 e 2. As comparações fixam simulação, interpolação, câmera, relógio do desenho e orçamento dos ladrilhos. A amostra cobre tremor, corte, fade e o quadro após o fade. [Pixels por quadro](../queda/pixels-sombra.jsonl)

No teste isolado da sombra, os primeiros 60 cortes de cada pista grande e os 15 da curta deram zero pixels diferentes. Também passaram 33 cortes de um visual alternativo com plataforma de 78 px, inclinação gráfica lateral negativa e luz a 227°. [Leituras da camada e ensaios de recorte](../queda/perfil-recorte-sombra.json)

**Provas independentes.** Os 162 quadros da F21 (`9e2a371`) também bateram. Na física, passaram os 26 casos das três referências da v2.0 e os 16 casos da F21 com queda. A branch `pr/queda-sombra` parte de `6e572f1` e o commit modifica só `desenho.js`.

### Reprodução

`CHROMIUM` aponta para um executável que chama `taskset -c 16-17 /usr/bin/chromium "$@"`. `PLAYWRIGHT` pode indicar a instalação local. Rode no topo da branch de bancada, que carrega a física de `6e572f1` para os dois lados.

```sh
taskset -c 18 node bancada/queda/cadencia-sombra.mjs --saida quadros.jsonl --perfil
taskset -c 18 node bancada/queda/resumir-cadencia-sombra.mjs quadros.jsonl
taskset -c 18 node bancada/queda/cadencia-sombra.mjs --saida sombra.jsonl --camada --quadros 60 --repeticoes 1
taskset -c 18 node bancada/queda/cadencia-sombra.mjs --saida pixels.jsonl --prova --dpr 1,2 --bolinhas 1000 --repeticoes 1 --pistas cima1,cima4 --quadros 480
taskset -c 18 node bancada/queda/cadencia-sombra.mjs --saida pixels.jsonl --prova --dpr 1,2 --bolinhas 1000 --repeticoes 1 --pistas longa,diagonal --quadros 140 --janelas
```

Para conferir física, rode `bancada/conferir.mjs comparar` com a candidata e as três referências `referencia-6e572f1*.json` de `bancada-2.0`, além de `referencia-6e572f1-queda.json` com o conferidor F21 (`9e2a371`).

## Reversão

`git revert c6d4a33` restaura o apagamento da v2.0.
