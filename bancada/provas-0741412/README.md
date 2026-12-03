# Provas da Rodada 4 — v2.7

O Felps trocou o desenho repetido do 2D por caminhos reaproveitados e camadas do chão e das paredes. As bolinhas no chão são preenchidas por cor. A câmera segue o alvo da rodinha de forma gradual, e os puxadores de tamanho ficam sobre a caixa tracejada da peça.

## Testar 2D na Maratona

Mediana de três pares v2.5 → v2.7, com ordem intercalada, 120 quadros por tomada, 25 de aquecimento, 1.280 × 720 e a física parada no mesmo passo. O tempo de desenho mede o callback. O FPS vem dos intervalos do navegador e inclui rasterização e composição. O corte inteiro e o corte de perto usam a mesma simulação em cada lado.

| DPR | Bolinhas | Vista | Desenho por quadro (ms) | FPS |
| ---: | ---: | --- | ---: | ---: |
| 1 | 200 | Toda | 13,31 → 0,37 | 27,0 → 60,0 |
| 1 | 200 | Perto | 12,99 → 0,34 | 49,0 → 60,0 |
| 1 | 1.000 | Toda | 13,37 → 0,52 | 27,1 → 60,0 |
| 1 | 1.000 | Perto | 13,24 → 0,48 | 44,7 → 60,0 |
| 2 | 200 | Toda | 14,46 → 0,42 | 20,8 → 60,0 |
| 2 | 200 | Perto | 14,52 → 0,43 | 38,3 → 60,0 |
| 2 | 1.000 | Toda | 14,83 → 0,68 | 20,1 → 59,5 |
| 2 | 1.000 | Perto | 15,07 → 0,56 | 32,4 → 53,3 |

O Node 26.13.1 rodou na CPU 2 do surge. O Chromium 159.0.8154.6 rodou nas CPUs 4–11, com ANGLE/Vulkan na RTX 4090 Laptop. As amostras incluem a carga da máquina.

O Chromium havia migrado para seu próprio escopo systemd nas primeiras tomadas. A repetição isolou o barramento D-Bus apenas no Chromium e verificou 4 GiB e as CPUs 4–11 em `/proc`, inclusive no processo da GPU. O arquivo de resultados identifica as duas tomadas. [Registro do escopo pelo Chromium](https://chromium.googlesource.com/chromium/src/+/refs/tags/138.0.7186.0/components/dbus/xdg/systemd.cc)

## Editor na Maratona

O editor abriu o mapa com 276 peças, 712 polígonos de chão e 13.986 paredes. São medianas de três pares. A bancada oferece entrada a cada 16 ms e conta os quadros efetivamente desenhados por 2,4 s, após 0,6 s de aquecimento.

| Gesto | FPS, v2.5 → v2.7 | Intervalo p95, v2.5 → v2.7 |
| --- | ---: | ---: |
| Arrastar o mapa | 31,2 → 60,0 | 33,4 → 16,7 ms |
| Arrastar uma peça | 20,9 → 21,6 | 50,1 → 66,7 ms |
| Zoom com a rodinha | 31,4 → 60,0 | 33,4 → 16,7 ms |

Mover uma peça exige remontar a geometria. O FPS mediano mudou pouco e o intervalo p95 aumentou neste recorte. Mover o mapa e mudar o zoom reaproveitam a geometria.

## #13 · Texturas, atlas e miniaturas

O trecho que pintava o Testar 2D foi retirado da candidata. A medição da candidata usa a v2.7 como base, DPR 1, 1.000 bolinhas, 20 amostras e 5 de aquecimento. São medianas de três pares intercalados. O preparo 3D inclui a criação do desenho e a leitura das texturas. O ensaio de zoom alterna 0,85× e 1,025× com a mesma câmera. As miniaturas repetem a pista e incluem a leitura dos pixels.

| Pista | Preparo 3D (ms) | Quadro com zoom alternado (ms) | Miniatura repetida (ms) |
| --- | ---: | ---: | ---: |
| Cima1 | 10,22 → 7,04 | 23,49 → 10,60 | 0,90 → 0,13 |
| Maratona | 29,11 → 23,32 | 24,90 → 9,96 | 34,05 → 0,12 |

Em `c772c8a`, 448 quadros 2D e 3D em DPR 1 e 2 e 32 miniaturas com cache frio e quente reproduziram os pixels da v2.7. O fork confirmou o SHA do #13 após o envio com lease.

## PRs e física

A v2.7 pura reproduziu as 43 referências de física da v2.5. O recorte por PR inclui o portal, o Apocalipse, a pista com bumper e caixa e a largada do checkpoint final da Maratona. O #5 também passou na prova de fundo de portal e de saída caída. A prova de dados do editor conferiu 23 pistas, três opções de montagem e os formatos de código.

| PR | Resultado na v2.7 |
| --- | --- |
| #3, #4, #5, #7, #8, #9, #11 e #12 | Base sem mudança relevante. Conferidor igual. |
| #10 | Ímã de 200 peças, 4,71 → 0,16 ms por chamada. |
| #13 | Atualizado no fork em `c772c8a` após as provas de pixels e miniaturas. |
| #14 | Ler e abrir 200 peças, 16,5 → 9,9 ms. Montagens ao abrir, 2 → 1. Ao Testar, 2 → 0. |
| #16 | Recomeçar durante a carga, 2 → 1 simulações. Sem WebAssembly, 1 → 0 importações do Rapier. Falha de quadro 3D recupera o 2D. |
| #17 | Ativar o Worker reduziu o trabalho na thread principal de 6,50 → 0,80 ms/quadro no simples e de 15,70 → 12,10 ms/quadro no 3D. |

Nos PRs #10, #14, #16 e #17, o editor reproduziu os três PNGs de posição, encaixe e avisos do arrasto da v2.7. Os códigos e as montagens coincidiram, assim como os fluxos de abrir, gerar, testar, alterar e reabrir, o código legado fora do campo e a alça laranja. Os quatro patches já se aplicavam limpos.

No #17, seis casos reproduziram as assinaturas, incluindo reinício da Maratona, portais e choque dos canhões. As duas recuperações colocaram a simulação na thread principal. A medição da Maratona usa DPR 1, 1.000 bolinhas e três tomadas de cinco segundos por modo e motor. Na própria candidata, os FPS foram 60,0 → 60,0 no simples e 56,6 → 59,8 no 3D.

## Integração I4

A integração preserva a física das 43 referências e os três PNGs do editor. Os snapshots de Rapier, as grades e os descritores dos corpos e colisores coincidiram na Maratona, na pista de peças da v2.5 e no caso de portal.

O Chromium reproduziu 448 quadros 2D e 3D e 32 miniaturas. A referência de queda regravada na v2.7 reproduziu os mesmos hashes da v2.5 em 162 quadros. A I4 bateu nos 162 quadros com queda e em 84 quadros no Worker.

| Caso | v2.7 | I4 v2.7 |
| --- | ---: | ---: |
| Tempo médio por passo na Cima1 | 4,931 ms | 4,091 ms |
| Tempo médio por passo na Maratona | 5,662 ms | 5,102 ms |
| Primeiro mundo da Maratona | 4.331 ms | 236 ms |
| Segundo mundo da mesma Maratona | 4.238 ms | 39 ms |

O A/B de física usa a mediana de cinco pares de 480 passos e 1.000 bolinhas. A criação usa a mediana de três pares na Maratona.

## Pages

O original preserva os 18 arquivos de `0741412` e só altera `externo.js`, com o gancho da demo. Em `bancada/pages.mjs`, a Maratona com 1.000 bolinhas deu a mesma assinatura `2b85482f` no passo 420 nos quatro ensaios de medição, nos dois visuais e com e sem Worker. No ensaio ao vivo, os dois motores receberam a mesma largada e deram assinaturas iguais no passo 60. A cópia foi servida em localhost sob um subcaminho.

O [quadro dos PRs](prs.tsv) lista o SHA testado e o head de cada branch no fork. O [arquivo de amostras](resultados.json.gz) reúne as saídas dos conferidores, tomadas A/B e cargas.
