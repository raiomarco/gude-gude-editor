# Spike 8 · Bolinhas em Canvas 2D

Base do spike `otimizado-2.7` (`40fba21`). Referência visual v2.7 (`0741412`).

## Prova em RGBA

Alfa, recorte e spike combinado ficaram com **zero pixels diferentes** em 752 quadros com relógio sincronizado contra a v2.7. São 640 da matriz e 112 da sonda. A matriz cobre Maratona e cima1, 1.000 e 5.000 bolinhas, DPR 1 e 2, visual 3D e simples, câmera parada com a pista toda e perto, arrasto e roda. A sonda inclui pinça, bordas da tela e efeitos.

Os outros 48 quadros também foram idênticos à v2.7. O teste usou relógio real, avançou a física a cada quadro de arrasto e roda e repetiu a v2.7 em um segundo canvas como controle. Foram 24 quadros por pista em 3D, com 1.000 e DPR 2.

O ajuste de alfa reaproveita o valor entre corpos e atualiza o Canvas quando o halo ou o fade exige outro valor. O recorte preserva a ordem das passadas e descarta só cópias cuja área de destino, com dois pixels físicos de folga, fica inteira fora. Inclui a projeção com quique, o tamanho efetivo do atlas e o alcance do halo. Atlas e sombra de contato já eram imagens reaproveitadas.

A variante com `setTransform` direto fica na bancada. Mudou até 1.082 pixels de um quadro na matriz principal, com delta de até 7 por canal. Na sonda, chegou a 811 pixels e delta de 14. [Matriz RGBA](pixels.tsv)

## Medição em janela

Na matriz de 24 cenários 3D, a mediana das variações ante a base otimizada foi −7,2% no p50 do trecho das bolinhas e −5,5% no p50 do desenho completo. O p50 e o p95 dos RAFs tiveram variação mediana de 0%. As assinaturas de física das três revisões coincidiram nos 16 casos de pista × quantidade × DPR × modo.

| 3D · Tempo das bolinhas p50/p95 (ms) | v2.7 | Otimizado | Spike |
|---|---:|---:|---:|
| Maratona · 1.000 · DPR 2 · perto | 9,85/22,40 | 9,65/18,90 | 8,60/11,50 |
| cima1 · 5.000 · DPR 2 · perto | 22,65/31,30 | 16,20/19,60 | 12,05/16,40 |
| Maratona · 5.000 · DPR 1 · toda | 68,05/88,70 | 57,25/63,60 | 83,30/132,50 |

A carga concorrente oscilou no surge. [Matriz completa com desenho e RAF](matriz.tsv)

Na rechecagem com 5.000, as duas revisões se alternaram na mesma página na ordem base, spike, spike, base. O p95 dos RAFs melhorou nos quatro cenários perto. Na Maratona em DPR 1, perto caiu de 66,7 para 33,4 ms e com a pista toda subiu de 100,0 para 133,4 ms. O p95 durante o gesto piorou em três cenários e empatou no quarto. A recomendação é manter o spike na bancada até resolver as regressões de cadência. [Rodada alternada](pareado.tsv)

O Testar público limitou 5.000 a 1.000 nas duas pistas. Largou em 3D e passou de 29 passos sem pausa automática. O ensaio de 5.000 usou o motor real, com montagem direta via bancada.

## O que cada bolinha manda ao Canvas

Na passada de contato há um `drawImage` com as duas sombras já compostas. No 3D, o corpo usa um `drawImage` do atlas e a skin 5 pode somar um `drawImage` de halo. De perto, acima do limite do atlas, o corpo usa dois `drawImage` (adesivo e luz) e um `save`, `translate`, `rotate` e `restore` para o adesivo. Voos, funil, quedas, chegadas e mortes mantêm suas passadas e opacidades. Morte também escreve `fillStyle` e pinta o círculo vermelho. Cada reconstrução do atlas custa 640 combinações de adesivo e luz, com 128 rotações para cada uma das cinco skins.

[Perfil por operação](perfil.tsv) mede chamadas e tempo bruto no JavaScript. As somas de duração por chamada têm custo de instrumentação e incluem o que bloqueou na thread principal. O trabalho da GPU e a composição aparecem na cadência, fora das métricas por chamada.

Na Maratona perto com 1.000 e DPR 2, o p50 do perfil da base foi 996 cópias de sombra (2,08 ms), 996 de atlas (4,69 ms), 199 de halo (0,47 ms) e 1.395 escritas de alfa (1,01 ms). O spike baixou as chamadas para 968, 969, 198 e 397, respectivamente. Perto com 5.000, foram 4.260 → 3.788 cópias no conjunto e 2.713 → 705 escritas de alfa.

Nos nove quadros do gesto sem atlas (Maratona, 1.000, DPR 2), o p50 foi de 771 adesivos e 771 luzes (2,89 e 2,39 ms). Para 771 chamadas de cada operação de transformação, `save` custou 1,33 ms, `translate` 0,81 ms, `rotate` 0,70 ms e `restore` 1,00 ms.

Na pinça em DPR 1, os oito quadros com reconstrução de atlas na base otimizada custaram 10,46 ms de p50 nessa etapa, com 1.280 cópias, 640 rotações e 1.280 trocas de matriz por reconstrução. Na sonda em DPR 2, os 16 voos fizeram 48 cópias (0,13 ms de p50 nos quadros ativos), e as 18 mortes fizeram 18 escritas de `fillStyle` (0,035 ms).

## Como repetir

Surge, Chromium 157.0.8103.38, RTX 4090 Laptop via ANGLE/Vulkan, navegador nas CPUs 12–13 com `MemoryMax=4G`, Node 26.13.1 na CPU 19. O script registra a carga no TSV comum e libera o registro ao sair. As páginas vêm de objetos Git locais e do worktree do spike.

A matriz de desempenho usa janela X11 via Xvfb, viewport de 1.280 × 720 CSS, semente 123456789 e 90 passos de física seguidos pelo mesmo estado congelado em cada revisão. O quadro mede a função completa de desenho, incluindo pista e efeitos. A coluna RAF mede o intervalo entre quadros, inclusive trabalho de rasterização e composição. O loop do Testar completo também avança a física e atualiza o placar.

A prova headless compara os quatro canais do canvas inteiro a cada quadro. O relógio sincronizado iguala as janelas de criação de ladrilhos durante o replay. Os eventos de arrasto, roda e pinça entram nos handlers da câmera do Testar. A sonda adicional força skin texturizada, sobreposição de cores, haloes nas quatro bordas, quique, voos, quedas, mortes e chegadas.

```sh
export PLAYWRIGHT_MODULE=/caminho/do/node_modules/playwright
pasta=bancada/spike-bolinhas-2d
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' "$pasta/carga.sh" \
  --acao medir --lados v27,otimizado,spike --quadros 24 --aquecer 16 > matriz.jsonl
"$pasta/carga.sh" --relogio --lados v27,otimizado,alfa,matriz,recorte,spike \
  --quadros 24 --parados 8 --aquecer 12 --passos 30 > pixels.jsonl
"$pasta/carga.sh" --relogio --sonda --lados v27,otimizado,alfa,matriz,recorte,spike \
  --pistas cima4 --bolinhas 1000 --modos 3d --cameras perto,gesto,pinca \
  --quadros 24 --parados 8 --aquecer 12 --passos 10 > sonda.jsonl
"$pasta/carga.sh" --lados v27,v27b,otimizado,spike --dpr 2 --modos 3d \
  --bolinhas 1000 --cameras gesto --passos 30 > relogio-real.jsonl
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' "$pasta/carga.sh" \
  --acao parear --lados spike --modos 3d --bolinhas 5000 --quadros 24 --aquecer 8 > pareado.jsonl
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' "$pasta/carga.sh" \
  --acao perfil --lados otimizado,spike --pistas cima4 --modos 3d --dpr 2 > perfil.jsonl
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' "$pasta/carga.sh" \
  --acao perfil --lados otimizado,spike --pistas cima4 --modos 3d --bolinhas 1000 \
  --cameras perto,pinca --aquecer 8 --passos 10 --sonda > perfil-efeitos.jsonl
python3 "$pasta/resumir.py" medir matriz.jsonl > matriz.tsv
python3 "$pasta/resumir.py" medir pareado.jsonl > pareado.tsv
python3 "$pasta/resumir.py" pixels pixels.jsonl sonda.jsonl relogio-real.jsonl > pixels.tsv
python3 "$pasta/resumir.py" perfil perfil.jsonl perfil-efeitos.jsonl > perfil.tsv
```

[Amostras brutas e teste pela interface](medidas.jsonl.gz)
