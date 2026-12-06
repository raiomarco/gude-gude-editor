# F58 · Paridade do desenho em OffscreenCanvas

**A F58 fechou 768/768 quadros em software e 564/768 na RTX. A física bateu nos dois perfis. A paridade na RTX segue em aberto.**

Spike de 06/12/2026 no surge. A régua de pixels é a v2.7, `0741412`. A régua de desempenho é a otimizada com `?worker=1`, `316d0cf`. O ponto de partida é a [F57](README.md), `2286a54`.

## O recorte muda a borda do turbo no modo simples

Na Cima1, com 200 bolinhas, software e DPR 1, a sonda executou prefixos da mesma lista de comandos sobre canvas HTML e OffscreenCanvas. Ela bisseccionou a lista e conferiu os prefixos anteriores para detectar diferenças que seriam cobertas depois. O primeiro comando que divergiu foi sempre o `fill()` de um triângulo laranja do turbo sob `clip(caminhos.pisos)`. A posição desse comando variou entre o 4º e o 7º de pintura. Foram 19/24 quadros com diferença, de 1 a 6 pixels em cada quadro. Retirar o recorte dos dois lados zerou as diferenças da sonda. Criar o destino com `transferControlToOffscreen()` reproduziu os mesmos totais de `new OffscreenCanvas()`. [Bissecção](sonda-simples-2-software.jsonl)

No Chromium, o contexto HTML habilita o antialias de `clip` pela configuração do documento. O contexto Offscreen mantém o valor inicial `kNotAntiAliased` no mesmo gravador de comandos. Isso altera a cobertura parcial do triângulo na borda do piso. O preenchimento do triângulo sem recorte bateu no controle. [Contexto HTML](https://chromium.googlesource.com/chromium/src/+/393647823d5ade448266565876675323b68e23cc/third_party/blink/renderer/modules/canvas/canvas2d/canvas_rendering_context_2d.cc) · [Estado padrão do gravador](https://chromium.googlesource.com/chromium/src/+/393647823d5ade448266565876675323b68e23cc/third_party/blink/renderer/modules/canvas/canvas2d/canvas_2d_recorder_context.h)

A F58 pinta fundo, piso, turbos e paredes no canvas HTML se um turbo pode aparecer. Envia a base opaca como `ImageBitmap`, e o Worker a copia a 1:1 antes das bolinhas e das peças móveis. Fora da área de um turbo, o Worker pode executar o quadro inteiro. A margem da seleção inclui as setas e a cobertura da borda.

## O 3D precisa preservar o canvas das superfícies e dos recortes

O controle reutiliza o destino HTML e troca apenas os auxiliares. Em software, a Cima1 em 3D divergiu nos 24 quadros com OffscreenCanvas padrão. Esse resultado persistiu com `willReadFrequently: true`, `desynchronized: true`, opções padrão explícitas e com a criação por `transferControlToOffscreen()`. `alpha: false` e `display-p3` alteraram a saída e também divergiram nos 24. Por construção, sombras e máscaras precisam preservar o alfa. Trocar só a superfície do ladrilho manteve 24/24 iguais quando os outros auxiliares ficaram em HTML. Trocar as superfícies da rampa mudou 24/24, e trocar as de sombra mudou 19/24. Ao desativar `clip` nos auxiliares dos dois lados, o controle HTML e o OffscreenCanvas voltaram a bater nos 24 quadros. [Opções e controles](sonda-opcoes-2-software.jsonl)

As rampas recortam grupos de traços antes de mesclar as camadas de sombra. Sombras de piso e o sprite de iluminação da bolinha também usam `clip`. Rasterizar essas camadas com o canvas HTML preserva o recorte da v2.7. Como vários auxiliares se compõem em sequência, a F58 envia a base 3D opaca inteira em um bitmap. O atlas, a luz, as cores e a sombra de contato das bolinhas são gerados em HTML e enviados quando necessários. Na Cima1 em software, transferir só a base deixou 68/96 quadros diferentes. Transferir também os sprites e o atlas zerou os 96. [Base sozinha](sonda-base-2-software.jsonl) · [Base e sprites](sonda-sprites-2-software.jsonl)

Na vista ampla da Maratona, a traseira de um canhão recorta a porta depois das bolinhas. Com base e sprites em HTML, restavam 19 quadros diferentes em 24 na sonda sem queda. Retirar só os recortes do canhão nos dois lados zerou os 24. O caso conservador pinta o quadro 3D inteiro em HTML quando o canhão pode aparecer, ou em pistas com portais, e envia o quadro a 1:1. O Worker preserva a seleção do retrato da física e recebe os bitmaps por transferência de propriedade. A página mantém a ordem das mensagens do motor durante a captura. [Controle do canhão](sonda-canhao-2-software.jsonl)

## O pattern PNG bate na RTX ao forçar a rasterização em CPU

Na sonda da F57, o destino RTX padrão mudou 578 pixels no DPR 1 e 22.908 no DPR 2. A F58 reproduziu os dois totais ao passar o próprio `HTMLImageElement` para um OffscreenCanvas criado na página. Transferir o PNG como bitmap, decodificá-lo no Worker ou copiá-lo antes para um canvas também manteve a diferença. Mudar `colorSpaceConversion` ou pedir premultiplicação explicitamente manteve os mesmos totais. `premultiplyAlpha: "none"` introduziu outra diferença no DPR 2. As qualidades `imageSmoothingQuality: "medium"` e `"high"` deram a mesma contagem. Desligar a suavização nos dois lados reduziu a discrepância no DPR 2, com 501 pixels ainda diferentes. [Controles na RTX](pattern-2-rtx.jsonl)

O Chromium pede o fallback para CPU no `fillRect` de um padrão cuja origem não está acelerada. O contexto HTML implementa esse fallback. O OffscreenCanvas mantém o comportamento padrão do gravador, com `DisableAcceleration()` vazio. Criar o destino Offscreen usado por esse pattern com `{ willReadFrequently: true }` forçou rasterização em CPU e zerou os pixels diferentes nos dois DPRs. Em software, o contexto padrão e o contexto com leitura frequente já zeraram a diferença. O Testar usa padrões procedurais, então a correção do PNG fica na sonda. [Seleção no gravador](https://chromium.googlesource.com/chromium/src/+/393647823d5ade448266565876675323b68e23cc/third_party/blink/renderer/modules/canvas/canvas2d/canvas_2d_recorder_context.cc) · [Seleção de CPU e GPU no OffscreenCanvas](https://chromium.googlesource.com/chromium/src/+/393647823d5ade448266565876675323b68e23cc/third_party/blink/renderer/modules/canvas/offscreencanvas2d/offscreen_canvas_rendering_context_2d.cc) · [Controles em software](pattern-2-software.jsonl)

## Prova quadro a quadro

A fita preservou os 32 cenários da F57 por perfil, cruzando Cima1 e Maratona, 200 e 1.000 bolinhas, DPR 1 e 2, simples e 3D, com e sem queda. Cada cenário produziu 24 quadros com intervalo fixo de 20 ms. O A/A comparou duas execuções da v2.7. O A/B comparou a v2.7 com a F58, incluindo os hashes do RGBA inteiro, a assinatura da física e a pose interpolável de todas as bolinhas.

| Perfil | Modo | DPR 1 · quadros iguais | DPR 2 · quadros iguais |
| --- | --- | ---: | ---: |
| Software | Simples | 192/192 | 192/192 |
| Software | 3D | 192/192 | 192/192 |
| RTX | Simples | 132/192 | 112/192 |
| RTX | 3D | 158/192 | 162/192 |

A física e a pose bateram nos 1.536 quadros, com 16 cortes de bloco por perfil. O A/A da v2.7 fechou 768/768 em software e 767/768 na RTX. O quadro instável da RTX apareceu na Cima1 com 200 bolinhas, simples, DPR 2 e sem queda. Os totais da tabela incluem esse quadro. [Software](quadros-2-software.jsonl) · [RTX](quadros-2-rtx.jsonl)

Na RTX, a sonda parou depois da base e antes das peças e bolinhas. Foram 72/72 quadros iguais em três casos com queda que divergiam no desenho completo, incluindo Cima1 simples, Cima1 3D e Maratona 3D. Em duas dessas sondas, pintar o quadro inteiro em HTML e copiá-lo ao Worker preservou o hash da origem nos 48 quadros. A pintura de origem ainda divergiu da v2.7 em seis deles. A otimizada com desenho local também divergiu em tomadas da Cima1 e da Maratona. A câmera, as poses e os dados visuais inspecionados, incluindo as roletas, bateram. Repor a rampa da v2.7 manteve as diferenças observadas na Maratona. [Base](sonda-prefixo-2-rtx.jsonl) · [Pintura completa e dados visuais](sonda-dados-2-rtx.jsonl) · [Repetição](sonda-referencia-2-rtx.jsonl) · [Rampa da v2.7](sonda-rampa-2-rtx.jsonl)

Uma segunda bissecção na RTX reproduziu as oito divergências do modo simples da Cima1 com 200 bolinhas, DPR 1 e sem queda. Depois de uma cópia da base com pixels iguais, a primeira divergência foi o `fill()` de um quadrado da chegada em sete quadros e o `fill(Path2D)` de um grupo de bolinhas no outro. No primeiro quadrado, só o azul do pixel (818, 379) mudou, de 230 para 229. A diferença aparece no preenchimento de geometrias em coordenadas fracionárias. `alpha: false` e `desynchronized: true` mantiveram os totais, enquanto `willReadFrequently: true` elevou o total para 1.594–1.875 pixels nesses quadros. [Bissecção do trecho final na RTX](sonda-cauda-2-rtx.jsonl)

## Medição com janela

Maratona com 1.000 bolinhas, vista ampla, DPR 1. Em cada modo e perfil, cinco pares A/B de 20 s comparam a otimizada em `316d0cf?worker=1` com o spike em `bd66d27?worker=1&desenhoWorker=1`. Outros cinco pares de 20 s A/A medem a oscilação da otimizada. As séries e os lados alternam a ordem. FPS conta conclusões de desenho, com confirmação do Worker quando ativo, antes da apresentação pelo compositor. Ritmo é tempo simulado dividido por tempo de parede.

O perfil B usa CPU 4× pelo CDP no alvo da página e Canvas 2D em software. O ganho inclui deslocar trabalho para um Worker fora do alvo limitado. A RTX usa Chromium com a RTX 4090 Laptop por ANGLE/Vulkan. Xvfb, CPUs 20–27 em software, CPUs 4–11 na RTX, Node na CPU 28, limite de 4 GiB no escopo do Chromium. O ganho abaixo é a mediana dos deltas de cada par. As colunas de FPS, ritmo e P95 usam as medianas de cada lado.

| Perfil | Modo | FPS referência → F58 | Ganho pareado | Maior A/A | Pares acima do A/A | Ritmo referência → F58 | P95 entre desenhos |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| B | Simples | 27,51 → 31,42 | +6,61 (+23,9%) | 2,98 FPS | 4/5 | 99,74% → 99,82% | 43,70 → 38,30 ms |
| B | 3D | 7,88 → 7,58 | −0,50 (−7,4%) | 1,40 FPS | 0/5 | 52,55% → 56,41% | 161,50 → 135,60 ms |
| RTX | Simples | 60,00 → 59,95 | +0,00 (+0,0%) | 1,05 FPS | 0/5 | 100,00% → 100,00% | 17,50 → 17,70 ms |
| RTX | 3D | 54,83 → 54,50 | −1,00 (−1,7%) | 8,70 FPS | 0/5 | 97,54% → 96,17% | 23,90 → 26,60 ms |

A criação do bitmap da base no perfil B levou 23,50 ms no simples e 8,90 ms no 3D, com P95 de 30,00 e 11,10 ms. São as medianas das estatísticas das tomadas, medidas em torno de `createImageBitmap`, incluindo a espera pela rasterização e a chegada do resultado. A base tem 3,52 MiB de RGBA para 1.280 × 720. O script contabilizou 730 capturas de quadros 3D completos em HTML e 3.194 bases parciais no simples. [Tomadas do perfil B](tempo-2-software.jsonl)

Na RTX, a espera pelo bitmap foi de 0,10 ms no simples e 0,70 ms no 3D, com P95 de 0,30 e 1,30 ms. Foram 5.973 bases simples e 5.162 quadros 3D completos em HTML. O 3D ficou dentro da oscilação do A/A nos dois perfis. Na RTX, o simples também ficou dentro dessa oscilação. As duas séries fecharam com 40 tomadas válidas cada. [Tomadas da RTX](tempo-2-rtx.jsonl)

## Reprodução

Os scripts já verificam o teto de carga e registram uma unidade por vez em `~/liderancas/carga.tsv`. A linha sai pelo `trap EXIT`. Use uma pasta nova para cada execução. Os comandos abaixo usam a versão medida em ambos os perfis. Substitua `software` por `rtx` no nome da unidade, no perfil e nas pastas ao trocar de perfil.

```bash
systemd-run --user --wait --collect --unit=gude-f58-prova-software \
  --setenv=F58_REV=bd66d27 --property=StandardOutput=file:/tmp/f58-quadros-software.jsonl \
  "$PWD/bancada/desenho-offscreen/rodar-2.sh" software testar /tmp/f58-prova-software pixel

systemd-run --user --wait --collect --unit=gude-f58-tempo-software \
  --setenv=F58_REV=bd66d27 --property=StandardOutput=file:/tmp/f58-tempo-software.jsonl \
  "$PWD/bancada/desenho-offscreen/rodar-2.sh" software testar /tmp/f58-tempo-software tempo

python3 -I bancada/desenho-offscreen/resumir.py /tmp/f58-quadros-software.jsonl /tmp/f58-tempo-software.jsonl
```

Para repetir as sondas, rode os comandos em sequência. `F58_SONDA=simples` habilita a bissecção no modo simples, `auxiliares` troca as opções e desativa os recortes nos controles, `sufixo` retira só os recortes do canhão nos dois lados e `prefixo` para antes das peças móveis e das bolinhas.

```bash
bancada/desenho-offscreen/rodar-2.sh rtx pattern-2 /tmp/f58-pattern-rtx

F58_SONDA=simples bancada/desenho-offscreen/rodar-2.sh software testar \
  /tmp/f58-sonda-simples pixel '^cima1/200/1/simples/0$'

F58_SONDA=auxiliares bancada/desenho-offscreen/rodar-2.sh software testar \
  /tmp/f58-sonda-auxiliares pixel '^cima1/200/1/3d/0$'

F58_REV=bd66d27 F58_SONDA=sufixo bancada/desenho-offscreen/rodar-2.sh software testar \
  /tmp/f58-sonda-canhao pixel '^cima4/1000/1/3d/0$'

F58_REV=bd66d27 F58_SONDA=cauda-simples bancada/desenho-offscreen/rodar-2.sh rtx testar \
  /tmp/f58-sonda-cauda pixel '^cima1/200/1/simples/0$'
```

## Continuação da bancada

A primeira operação divergente depois da base no 3D da RTX é o próximo ponto de isolamento. Um caminho é manter a rasterização nos pontos que precisam do canvas HTML da v2.7 e deslocar a preparação dos comandos para o Worker. Para recuperar o ganho no 3D em software, vale testar transferências por ladrilho e máscara só quando forem refeitos, mantendo a cópia de regiões restrita aos recortes que aparecem depois das bolinhas.
