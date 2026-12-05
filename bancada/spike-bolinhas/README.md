# Bolinhas instanciadas no Testar

Spike descartável sobre `otimizado-2.7` (`40fba21`). Abra o editor com `?bolinhas=gl` para ativar o WebGL2. Acrescente `&spike5000=1` para testar até 5.000. A caixa da largada cresce com a quantidade selecionada. O Testar mantém o Canvas 2D como padrão e volta a ele se o WebGL falhar.

## Resultado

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

## Como foi medido

Surge, Chromium 157 com Canvas 2D e WebGL2 acelerados pela RTX 4090 Laptop via ANGLE/Vulkan. CPUs 12–13, Node na 19, Chromium em scope de 4 GiB. Usei as flags solicitadas com `VulkanFromANGLE` na lista de recursos. Sem esse recurso, a criação do contexto WebGL2 falhou com `VK_ERROR_OUT_OF_DEVICE_MEMORY` na importação de memória compartilhada. O recurso usa o Vulkan do ANGLE também no Chromium. [Código do Chromium](https://chromium.googlesource.com/chromium/src/+/7ff01e252a409a5d0fd3b735dc476a243155a052/gpu/command_buffer/service/shared_image/shared_image_factory.cc)

Matriz de 32 pares, viewport de 1280 × 720 CSS, DPR 1 ou 2, câmera toda do Testar e perto (0,9×, centro nas medianas das bolinhas vivas). Semente 123456789, 90 passos reais de física, estado congelado para medir a mesma cena nos dois pintores, 35 quadros de aquecimento e 60 amostras com câmera parada. A instrumentação de CPU mede o trecho de coleta e desenho de bolinhas, sombras e efeitos adjacentes. Inclui chamadas ao driver e esperas que bloqueiam a thread. O timer de GPU cobre o upload do buffer de instâncias e o draw em 25 quadros separados. O intervalo entre RAFs inclui rasterização e composição do quadro inteiro em headless. A física foi medida à parte. CPU e GPU do host foram compartilhadas com outras frentes em parte da sessão. A rechecagem usou 14 quadros de aquecimento e 24 amostras por repetição.

Os pixels foram comparados em RGB na captura integral, com a interface do Testar escondida. As imagens lado a lado foram reduzidas para navegação. As sondas de oclusão usam 64 bolinhas posicionadas sobre a peça e incluem uma variante que deixa todo o desenho 2D atrás do WebGL.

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
