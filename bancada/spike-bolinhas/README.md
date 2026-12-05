# Bolinhas instanciadas no Testar

Spike descartável sobre `otimizado-2.7` (`40fba21`). Abra o editor com `?bolinhas=gl` para ativar o WebGL2. Acrescente `&spike5000=1` para testar até 5.000. A caixa da largada cresce com a quantidade selecionada. O Testar mantém o Canvas 2D como padrão e volta a ele se o WebGL falhar.

## Spike 6b · DPR 2

O Chromium do Spike 6 acelerava o WebGL2, mas usava composição em software na saída headless. Na Maratona inteira com 1.000 bolinhas a DPR 2, o CDP registrou uma leitura síncrona do WebGL para a CPU por quadro. A superfície passa de 3,5 para 14,1 MiB em RGBA de DPR 1 para DPR 2, antes de contar buffers extras.

O `GLES2::ReadPixels` tomou 38,7 ms/quadro em média, dos quais 34,0 ms foram espera pelo comando. O commit da thread principal passou de 44,6 ms no Canvas 2D para 84,2 ms no Spike 6. A composição dos quads em software, em outra thread, subiu de 12,2 para 30,9 ms/quadro. Esses intervalos se sobrepõem. O upload e o draw das bolinhas mediram 0,10 ms na GPU na mesma cena. [Perfil por quadro](perfil-6b.tsv)

Na janela X11 do Xvfb, mantendo ANGLE/Vulkan e a RTX 4090, o mesmo cenário teve rasterização da GPU e saída pelo Skia. As 12 amostras do Spike 6 tiveram zero `ReadPixels` e zero quads pelo compositing em software. O p50/p95 sem trace passou de 100/117 ms headless para 50/67 ms em janela. São dois caminhos de saída diferentes do Chromium, embora `SystemInfo` diga `gpu_compositing: enabled` em ambos. [Documentação do Chromium sobre Ozone](https://chromium.googlesource.com/chromium/src/+/main/docs/ozone_overview.md)

| Sonda headless, Maratona inteira, 1.000, DPR 2 | RAF p50/p95 (ms) | ReadPixels, média (ms) |
|---|---:|---:|
| 2D da base otimizada | 67 / 83 | 0 |
| Spike 6 | 100 / 117 | 38,7 |
| **Recorte da superfície WebGL** | **67 / 83** | **3,7** |
| Canvas 2D da frente a 1× CSS | 83 / 100 | 31,0 |
| WebGL desenhado no Canvas 2D de fundo (`drawImage`) | 117 / 133 | 40,8 |
| Controle com WebGL visível e sem enviar instâncias | 100 / 117 | 30,8 |

O recorte calcula a área das instâncias, incluindo sombra e halo, e mantém o backbuffer em pixels físicos. Os limites são arredondados em blocos de 64 pixels e incluem margem para reaproveitar o backbuffer enquanto a câmera ou as bolinhas se movem. O shader usa o deslocamento do recorte e as camadas 2D seguem em resolução nativa. A variante com a frente a 1× barateou a composição em software e manteve a leitura da superfície WebGL inteira. Na variante com `drawImage`, a leitura passou do commit para dentro da chamada de desenho. O contexto do Spike 6 usa `alpha: true`, `premultipliedAlpha: true` e `preserveDrawingBuffer: false`. As três opções foram mantidas no recorte, que só muda a área a ler e compor.

As 16 capturas do Spike 6b mantiveram a assinatura física da v2.7 e do Spike 6. Contra o Spike 6, até 0,031% da tela mudou em algum canal, com diferença máxima de 3 níveis. Contra a v2.7, até 0,097% da tela mudou mais de 8 níveis em algum canal. As diferenças visíveis do WebGL concentram-se na filtragem da skin, na sombra e nas bordas das bolinhas. [Maratona lado a lado](comparacoes/maratona-6b.png)

### Matriz do Spike 6b

Maratona (`cima4`) e `cima1`, 1.000 e 5.000 bolinhas, pista toda e perto, DPR 1 e 2, em 3D. A matriz traz p50/p95 de intervalo entre RAFs, desenho na thread principal, desenho das bolinhas na thread principal e upload mais draw na GPU. O custo do commit e da composição, fora da função de desenho, aparece no perfil CDP. A base oficial é `0741412`, a base otimizada em Canvas 2D é `40fba21` e o Spike 6 é `4394849`. [Matriz completa](matriz-6b.tsv) · [Amostras brutas](medidas-6b.jsonl.gz)

A medição headless usou a RTX 4090 Laptop do surge com Chromium 157.0.8103.38 e ANGLE/Vulkan. O Chromium rodou nas CPUs 12–13 em um scope de 4 GiB. O Node rodou na CPU 19. O quadro usa viewport de 1280 × 720 CSS, semente 123456789 e física congelada após 90 passos. Cada caso teve 24 quadros de aquecimento, 32 amostras de CPU/RAF e, para WebGL, até 12 amostras separadas do timer da GPU. As revisões rodaram em sequência no host compartilhado.

| 3D em DPR 2, p50 / p95 dos RAFs em ms | v2.7 | 2D otimizado | Spike 6 | Spike 6b |
|---|---:|---:|---:|---:|
| Maratona · 1.000 · toda | 50 / 83 | 67 / 83 | 67 / 83 | **33 / 33** |
| Maratona · 1.000 · perto | 117 / 117 | 100 / 150 | 83 / 100 | **67 / 83** |
| Maratona · 5.000 · toda | 100 / 150 | 83 / 117 | 50 / 50 | **33 / 50** |
| Maratona · 5.000 · perto | 133 / 167 | 142 / 233 | 100 / 150 | 83 / 167 |
| cima1 · 1.000 · toda | 33 / 33 | 33 / 50 | 50 / 67 | **33 / 50** |
| cima1 · 1.000 · perto | 83 / 117 | 83 / 150 | 67 / 83 | 100 / 100 |
| cima1 · 5.000 · toda | 67 / 83 | 117 / 150 | 50 / 67 | **33 / 50** |
| cima1 · 5.000 · perto | 117 / 150 | 133 / 167 | 83 / 100 | 92 / 117 |

Em DPR 2 com a pista toda, a superfície instanciada usou 1,0% a 14,4% da área anterior. Os quatro cenários melhoraram o p50 ante o Spike 6. Perto, a superfície ocupou de 75% a 100% do original. As duas rodadas perto em cima1 pioraram na matriz sequencial. Em DPR 1, o p50 ficou próximo de 17 ms em sete dos oito casos e de 33 ms no restante.

Em cima1, a rodada alternada na mesma página usou superfície inteira, recorte, recorte, superfície inteira. Em DPR 2, o p50/p95 passou de 50/67 para 33/33 ms com 1.000 na pista toda, de 83/100 para 67/83 ms com 1.000 perto e de 50/50 para 33/33 ms com 5.000 na pista toda. Com 5.000 perto, as duas superfícies ocuparam 2.560 × 1.440 pixels e o p50 empatou em 83 ms, com p95 de 100 para 117 ms. Cada valor agrega 36 quadros por caminho. [Amostras da rechecagem](medidas-6b.jsonl.gz)

Em janela X11, a rodada alternada na Maratona inteira com 1.000 bolinhas e DPR 2 empatou em 17/33 ms de p50/p95 com a superfície inteira e recortada. O ganho grande do recorte ficou no caminho headless com composição em software.

As sondas de pinos, canhão e portal tiveram pixels idênticos aos do Spike 6. Pela interface do Testar, as duas pistas largaram com 5.000 bolinhas e passaram de 30 passos sem pausa automática. Depois de mudar o viewport e centralizar a pista, o recorte passou a 640 × 448 numa tela de 1.920 × 1.080 pixels. Ao forçar a perda de contexto WebGL2, o Testar continuou em Canvas 2D no modo 3D.

### Reproduzir

```sh
export PLAYWRIGHT_MODULE=/caminho/do/node_modules/playwright
dir=/tmp/gude-bolinhas-6b
mkdir -p "$dir/matriz-headless"
for lado in v27 gl6 gl 2d; do
  bancada/spike-bolinhas/carga.sh --lado "$lado" --modos 3d --quadros 32 --aquecer 24 --gpuQuadros 12 \
    --saida "$dir/matriz-headless/$lado" > "$dir/matriz-headless/$lado.jsonl"
done
for lado in 2d gl6; do
  bancada/spike-bolinhas/carga.sh --lado "$lado" --pistas cima4 --bolinhas 1000 --dpr 2 --modos 3d \
    --quadros 24 --aquecer 20 --trace --saida "$dir/trace-$lado" > "$dir/trace-$lado.jsonl"
done
bancada/spike-bolinhas/carga.sh --lado gl --pistas cima4 --bolinhas 1000 --dpr 2 --modos 3d \
  --quadros 20 --aquecer 18 --trace --saida "$dir/trace-gl" > "$dir/trace-gl.jsonl"
for variante in frente-1x sem-instancias compor-2d; do
  bancada/spike-bolinhas/carga.sh --lado gl6 --variante "$variante" --pistas cima4 --bolinhas 1000 \
    --dpr 2 --modos 3d --cameras toda --quadros 20 --aquecer 18 --trace --semFoto --saida "$dir/$variante" > "$dir/$variante.jsonl"
done
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' bancada/spike-bolinhas/carga.sh \
  --lado gl6 --pistas cima4 --bolinhas 1000 --dpr 2 --modos 3d --cameras toda \
  --quadros 20 --aquecer 20 --trace --janela --semFoto --saida "$dir/trace-gl6-janela" > "$dir/trace-gl6-janela.jsonl"
for lado in gl6 gl; do
  bancada/spike-bolinhas/carga.sh --lado "$lado" --oclusao --saida "$dir/oclusao-$lado" > "$dir/oclusao-$lado.jsonl"
done
bancada/spike-bolinhas/carga.sh --lado gl --testar --saida "$dir/testar" > "$dir/testar.jsonl"
bancada/spike-bolinhas/carga.sh --lado gl --parearRecorte --pistas cima1 --bolinhas 1000,5000 \
  --dpr 2 --modos 3d --quadros 18 --aquecer 12 --saida "$dir/pareado" > "$dir/pareado.jsonl"
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' bancada/spike-bolinhas/carga.sh \
  --lado gl --parearRecorte --janela --pistas cima4 --bolinhas 1000 --dpr 2 --modos 3d --cameras toda \
  --quadros 18 --aquecer 12 --saida "$dir/pareado-janela" > "$dir/pareado-janela.jsonl"
python3 bancada/spike-bolinhas/resumir-6b.py "$dir" bancada/spike-bolinhas
```

## Resultado do Spike 6 original

Faixa das medianas dos oito cenários por linha, em ms por quadro. CPU cobre o trecho das bolinhas. No 3D com 5.000, esse trecho ocupava de 58% a 91% do tempo de desenho na thread principal e passou para 2% a 39%. [Matriz com p50, p95, cadência, física e pixels](matriz.tsv)

| Modo | Bolinhas | CPU Canvas 2D | CPU WebGL2 | GPU WebGL2 |
|---|---:|---:|---:|---:|
| Simples | 1.000 | 0,4–1,2 | 0,2–0,3 | 0,18–0,27 |
| Simples | 5.000 | 1,6–5,1 | 0,5–1,2 | 0,24–0,36 |
| 3D | 1.000 | 3,0–33,9 | 0,7–1,9 | 0,21–0,45 |
| 3D | 5.000 | 24,2–98,0 | 1,1–9,5 | 0,38–0,66 |

Na Maratona com 5.000, DPR 1, a mediana entre quadros 3D caiu de 117 para 50 ms com a pista toda e de 67 para 33 ms perto. A matriz assinada teve o mesmo estado físico em todos os pares. Um passo de física com 5.000 custou 21–67 ms nas medianas por pista e rodada. A queda no custo das bolinhas apareceu em todos os pares, com pioras na cadência do quadro inteiro, principalmente em DPR 2.

Na rechecagem da Maratona com 1.000 em DPR 2, alternando 2D/WebGL/WebGL/2D na mesma página sob carga alta, a cadência mediana no simples foi de 50 para 83 ms com a pista toda e de 67 para 83 ms perto. No 3D, foi de 83 para 117 ms com a pista toda e de 183 para 167 ms perto. Vale evoluir o 3D, começando pelo custo de compor os canvases em DPR 2. O modo simples segue com o Canvas 2D como escolha para uso normal.

O teste pela interface largou as 5.000 nas duas pistas e completou 33 passos em cada uma, sem pausa automática. Forçar a perda do contexto manteve o Testar em 3D com o Canvas 2D. [Amostras brutas e teste pela interface](medidas.jsonl.gz)

No 3D, a sombra usa a textura do pintor original e entra antes dos corpos. O índice de skin e o ângulo selecionam o recorte do atlas de 128 giros. O fragment shader combina o halo rosa com o corpo, e o Canvas 2D mantém os passes de voos, quedas, chegadas e mortes na ordem original. O zoom em que o original desenha a skin diretamente amplia um atlas de 2× no spike.

No 3D da matriz, de 0,05% a 62,39% dos pixels mudaram algum canal, com no máximo 0,10% da tela mudando mais de 8 níveis. De perto, sombra, volume e halo se parecem com o original e a diferença fica principalmente no arredondamento e na filtragem. No simples, a borda dos círculos e as bolinhas subpixel ficam diferentes. De 0,01% a 11,78% da tela mudou algum canal, com até 8,16% acima de 8 níveis. [Comparações lado a lado](comparacoes/)

Com o WebGL simplesmente por cima, as bolinhas cobrem os topos dos pinos, aparecem sobre o corpo do canhão e ficam à frente da face translúcida do portal. O segundo Canvas 2D, acima do WebGL, recupera essas oclusões. No canhão, a fração da tela com diferença acima de 8 níveis caiu de 2,56% para 0,0001% nessa sonda. [Pinos](comparacoes/pinos.png) · [Canhão](comparacoes/canhao.png) · [Portal](comparacoes/portal.png) · [Diferenças por pixel](oclusao.tsv)

## Como o Spike 6 original foi medido

Surge, Chromium 157 com Canvas 2D e WebGL2 acelerados pela RTX 4090 Laptop via ANGLE/Vulkan. CPUs 12–13, Node na 19, Chromium em scope de 4 GiB. Usei as flags solicitadas com `VulkanFromANGLE` na lista de recursos. Sem esse recurso, a criação do contexto WebGL2 falhou com `VK_ERROR_OUT_OF_DEVICE_MEMORY` na importação de memória compartilhada. O recurso usa o Vulkan do ANGLE também no Chromium. [Código do Chromium](https://chromium.googlesource.com/chromium/src/+/7ff01e252a409a5d0fd3b735dc476a243155a052/gpu/command_buffer/service/shared_image/shared_image_factory.cc)

Matriz de 32 pares, viewport de 1280 × 720 CSS, DPR 1 ou 2, câmera toda do Testar e perto (0,9×, centro nas medianas das bolinhas vivas). Semente 123456789, 90 passos reais de física, estado congelado para medir a mesma cena nos dois pintores, 35 quadros de aquecimento e 60 amostras com câmera parada. A instrumentação de CPU mede o trecho de coleta e desenho de bolinhas, sombras e efeitos adjacentes. Inclui chamadas ao driver e esperas que bloqueiam a thread. O timer de GPU cobre o upload do buffer de instâncias e o draw em 25 quadros separados. O intervalo entre RAFs inclui rasterização e composição do quadro inteiro em headless. A física foi medida à parte. CPU e GPU do host foram compartilhadas com outras frentes em parte da sessão. A rechecagem usou 14 quadros de aquecimento e 24 amostras por repetição.

Os pixels foram comparados em RGB na captura integral, com a interface do Testar escondida. As imagens lado a lado foram reduzidas para navegação. As sondas de oclusão usam 64 bolinhas posicionadas sobre a peça e incluem uma variante que deixa todo o desenho 2D atrás do WebGL. Os comandos abaixo reproduzem o Spike 6 no commit `4394849`.

```sh
export PLAYWRIGHT_MODULE=/caminho/do/node_modules/playwright
mkdir -p /tmp/meu-spike
bancada/spike-bolinhas/carga.sh --lado 2d --saida /tmp/meu-spike/2d > /tmp/meu-spike/2d.jsonl
bancada/spike-bolinhas/carga.sh --lado gl --saida /tmp/meu-spike/gl > /tmp/meu-spike/gl.jsonl
bancada/spike-bolinhas/carga.sh --lado 2d --oclusao --saida /tmp/meu-spike/2d
bancada/spike-bolinhas/carga.sh --lado gl --oclusao --saida /tmp/meu-spike/gl
bancada/spike-bolinhas/carga.sh --lado gl --testar --saida /tmp/meu-spike/gl
bancada/spike-bolinhas/carga.sh --lado gl --pareado --pistas cima4 --bolinhas 1000 --dpr 2 --quadros 24 --aquecer 14 --saida /tmp/meu-spike/pareado
python3 bancada/spike-bolinhas/resumir.py /tmp/meu-spike bancada/spike-bolinhas
```
