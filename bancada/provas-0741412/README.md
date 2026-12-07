# Provas da Rodada 4 — v2.7

O Felps trocou o desenho repetido do 2D por caminhos reaproveitados e camadas do chão e das paredes. As bolinhas no chão são preenchidas por cor. A câmera segue o alvo da rodinha de forma gradual, e os puxadores de tamanho ficam sobre a caixa tracejada da peça.

## Testar 2D na Maratona

Mediana de três pares v2.5 → v2.7 com o limite efetivo de 4 GiB, ordem intercalada, 90 quadros por tomada, 25 de aquecimento, 1.280 × 720 e a física parada no mesmo passo. O tempo de desenho mede o callback. O FPS vem dos intervalos do navegador e inclui rasterização e composição.

| DPR | Bolinhas | Desenho por quadro (ms) | FPS na pista inteira |
| ---: | ---: | ---: | ---: |
| 1 | 200 | 11,66 → 0,66 | 31,4 → 60,0 |
| 1 | 1.000 | 12,17 → 0,97 | 29,5 → 60,0 |
| 2 | 200 | 12,44 → 0,39 | 23,8 → 60,0 |
| 2 | 1.000 | 12,25 → 0,55 | 23,9 → 60,0 |

O Node 26.13.1 rodou na CPU 2 do surge. O Chromium 159.0.8154.6 rodou nas CPUs 4–11, com ANGLE/Vulkan na RTX 4090 Laptop. As amostras incluem a carga da máquina.

O Chromium havia migrado para seu próprio escopo systemd nas primeiras tomadas. A repetição isolou o barramento D-Bus apenas no Chromium e verificou 4 GiB e as CPUs 4–11 em `/proc`, inclusive no processo da GPU. O arquivo de resultados guarda a primeira tomada, com vista inteira e de perto, e a repetição. [Registro do escopo pelo Chromium](https://chromium.googlesource.com/chromium/src/+/refs/tags/138.0.7186.0/components/dbus/xdg/systemd.cc)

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
| Cima1 | 8,92 → 5,82 | 19,27 → 7,85 | 0,73 → 0,10 |
| Maratona | 22,36 → 19,84 | 19,09 → 8,37 | 25,95 → 0,13 |

Em `c772c8a`, 448 quadros 2D e 3D em DPR 1 e 2 e 32 miniaturas com cache frio e quente reproduziram os pixels da v2.7. O fork confirmou o SHA do #13 após o envio com lease.

A prova com limite efetivo de 4 GiB reproduziu os 162 quadros com queda. A prova de pista guardada e zoom móvel soltou dois atlas e doze ladrilhos fixos. Os dez quadros comparados ficaram iguais à v2.7.

## PRs e física

A v2.7 pura reproduziu as 43 referências de física da v2.5. O recorte por PR inclui o portal, o Apocalipse, a pista com bumper e caixa e a largada do checkpoint final da Maratona. O #5 também passou na prova de fundo de portal e de saída caída. A prova de dados do editor conferiu 23 pistas, três opções de montagem e os formatos de código.

| PR | Resultado na v2.7 |
| --- | --- |
| #3, #4, #5, #7, #8, #9, #11 e #12 | Base sem mudança relevante. Conferidor igual. |
| #10 | Ímã de 200 peças, 3,75 → 0,13 ms por chamada. |
| #13 | Atualizado no fork em `c772c8a` após as provas de pixels e miniaturas. |
| #14 | Ler e abrir 200 peças, 12,2 → 6,9 ms. Montagens ao abrir, 2 → 1. Ao Testar, 2 → 0. |
| #16 | Recomeçar durante a carga, 2 → 1 simulações. Sem WebAssembly, 1 → 0 importações do Rapier. Falha de quadro 3D recupera o 2D. |
| #17 | Ativar o Worker reduziu o trabalho na thread principal de 5,05 → 1,00 ms/quadro no simples e de 14,60 → 11,10 ms/quadro no 3D. |

Nos PRs #10, #14, #16 e #17, o editor reproduziu os três PNGs de posição, encaixe e avisos do arrasto da v2.7. Os códigos e as montagens coincidiram, assim como os fluxos de abrir, gerar, testar, alterar e reabrir, o código legado fora do campo e a alça laranja. Os quatro patches já se aplicavam limpos.

No #17, seis casos reproduziram as assinaturas, incluindo reinício da Maratona, portais e choque dos canhões. As duas recuperações colocaram a simulação na thread principal. A repetição da Maratona usa DPR 1, 1.000 bolinhas e duas tomadas de três segundos por modo e motor. Na própria candidata, os FPS foram 60,0 → 60,0 no simples e 57,3 → 60,0 no 3D. A queda no Worker isolado reproduziu os 84 quadros da referência.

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

Na cadência com queda, cada lado deu a assinatura `e5e38cd7`. A mediana do p95 por quadro passou de 224,2 para 46,2 ms com a pista toda e de 252,0 para 64,1 ms seguindo a frente. Foram dois pares de 180 quadros, 1.000 bolinhas, DPR 1, e cada versão usou seu próprio motor de física. Os cortes são da bancada. A prova de pista guardada liberou doze ladrilhos fixos e um atlas na I4.

## Pages

O original preserva os 18 arquivos de `0741412` e só altera `externo.js`, com o gancho da demo. Em `bancada/pages.mjs`, a Maratona com 1.000 bolinhas deu a mesma assinatura `2b85482f` no passo 420 nos quatro ensaios de medição, nos dois visuais e com e sem Worker. No ensaio ao vivo, os dois motores receberam a mesma largada e deram assinaturas iguais no passo 60. A repetição com 4 GiB manteve esses resultados. A cópia otimizada do Pages também reproduziu os 24 quadros da queda no Apocalipse com Worker. A cópia foi servida em localhost sob um subcaminho.

O [quadro dos PRs](prs.tsv) lista o SHA testado e o head de cada branch no fork. O [arquivo de amostras](resultados.json.gz) reúne as saídas dos conferidores, tomadas A/B e cargas.
