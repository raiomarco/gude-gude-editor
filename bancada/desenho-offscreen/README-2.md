# F58 · Paridade do desenho em OffscreenCanvas

Spike de 06/12/2026 no surge. A régua de pixels é a v2.7, `0741412`. A régua de desempenho é a otimizada com `?worker=1`, `316d0cf`. O ponto de partida é a [F57](README.md), `2286a54`.

## O recorte muda a borda do turbo no modo simples

Na Cima1, com 200 bolinhas, software e DPR 1, a sonda executou prefixos da mesma lista de comandos sobre canvas HTML e OffscreenCanvas. Ela bisseccionou a lista e conferiu os prefixos anteriores para detectar diferenças que seriam cobertas depois. O primeiro comando que divergiu foi sempre o `fill()` de um triângulo laranja do turbo sob `clip(caminhos.pisos)`. A posição desse comando variou entre o 4º e o 7º de pintura. Foram 19/24 quadros com diferença, de 1 a 6 pixels em cada quadro. Retirar o recorte dos dois lados zerou as diferenças da sonda. Criar o destino com `transferControlToOffscreen()` reproduziu os mesmos totais de `new OffscreenCanvas()`. [Bissecção](sonda-simples-2-software.jsonl)

No Chromium, o contexto HTML habilita o antialias de `clip` pela configuração do documento. O contexto Offscreen mantém o valor inicial `kNotAntiAliased` no mesmo gravador de comandos. Isso altera a cobertura parcial do triângulo na borda do piso. O preenchimento do triângulo sem recorte bateu no controle. [Contexto HTML](https://chromium.googlesource.com/chromium/src/+/393647823d5ade448266565876675323b68e23cc/third_party/blink/renderer/modules/canvas/canvas2d/canvas_rendering_context_2d.cc) · [Estado padrão do gravador](https://chromium.googlesource.com/chromium/src/+/393647823d5ade448266565876675323b68e23cc/third_party/blink/renderer/modules/canvas/canvas2d/canvas_2d_recorder_context.h)

A F58 pinta fundo, piso, turbos e paredes no canvas HTML se um turbo pode aparecer. Envia a base opaca como `ImageBitmap`, e o Worker a copia a 1:1 antes das bolinhas e das peças móveis. Fora da área de um turbo, o Worker pode executar o quadro inteiro. A margem da seleção inclui as setas e a cobertura da borda.

## O 3D precisa preservar o canvas das superfícies e dos recortes

O controle reutiliza o destino HTML e troca apenas os auxiliares. Em software, a Cima1 em 3D divergiu nos 24 quadros com OffscreenCanvas padrão. Esse resultado persistiu com `willReadFrequently: true`, `desynchronized: true`, opções padrão explícitas e com a criação por `transferControlToOffscreen()`. `alpha: false` e `display-p3` alteraram a saída e também divergiram nos 24. Por construção, sombras e máscaras precisam preservar o alfa.

As rampas recortam grupos de traços antes de mesclar as camadas de sombra. Sombras de piso e o sprite de iluminação da bolinha também usam `clip`. Rasterizar essas camadas com o canvas HTML preserva o recorte da v2.7. Como vários auxiliares se compõem em sequência, a F58 envia a base 3D opaca inteira em um bitmap. O atlas, a luz, as cores e a sombra de contato das bolinhas são gerados em HTML e enviados quando necessários. Na Cima1 em software, transferir só a base deixou 68/96 quadros diferentes. Transferir também os sprites e o atlas zerou os 96. [Base sozinha](sonda-base-2-software.jsonl) · [Base e sprites](sonda-sprites-2-software.jsonl)

Na vista ampla da Maratona, a traseira de um canhão recorta a porta depois das bolinhas. O caso conservador pinta o quadro 3D inteiro em HTML quando o canhão pode aparecer, ou em pistas com portais, e envia o quadro a 1:1. O Worker preserva a seleção do retrato da física e recebe os bitmaps por transferência de propriedade. A página mantém a ordem das mensagens do motor durante a captura.

## O pattern PNG bate na RTX ao forçar a rasterização em CPU

Na sonda da F57, o destino RTX padrão mudou 578 pixels no DPR 1 e 22.908 no DPR 2. A F58 reproduziu os dois totais ao passar o próprio `HTMLImageElement` para um OffscreenCanvas criado na página. Transferir o PNG como bitmap, decodificá-lo no Worker ou copiá-lo antes para um canvas também manteve a diferença. Mudar `colorSpaceConversion` ou pedir premultiplicação explicitamente manteve os mesmos totais. `premultiplyAlpha: "none"` introduziu outra diferença no DPR 2. As qualidades `imageSmoothingQuality: "medium"` e `"high"` deram a mesma contagem. Desligar a suavização nos dois lados reduziu a discrepância no DPR 2, com 501 pixels ainda diferentes. [Controles na RTX](pattern-2-rtx.jsonl)

O Chromium pede o fallback para CPU no `fillRect` de um padrão cuja origem não está acelerada. O contexto HTML implementa esse fallback. O OffscreenCanvas mantém o comportamento padrão do gravador, com `DisableAcceleration()` vazio. Criar o destino Offscreen usado por esse pattern com `{ willReadFrequently: true }` forçou rasterização em CPU e zerou os pixels diferentes nos dois DPRs. O Testar usa padrões procedurais, então a correção do PNG fica na sonda. [Seleção no gravador](https://chromium.googlesource.com/chromium/src/+/393647823d5ade448266565876675323b68e23cc/third_party/blink/renderer/modules/canvas/canvas2d/canvas_2d_recorder_context.cc) · [Seleção de CPU e GPU no OffscreenCanvas](https://chromium.googlesource.com/chromium/src/+/393647823d5ade448266565876675323b68e23cc/third_party/blink/renderer/modules/canvas/offscreencanvas2d/offscreen_canvas_rendering_context_2d.cc)

## Prova quadro a quadro

A fita preservou os 32 cenários da F57 por perfil, cruzando Cima1 e Maratona, 200 e 1.000 bolinhas, DPR 1 e 2, simples e 3D, com e sem queda. Cada cenário produziu 24 quadros com intervalo fixo de 20 ms. O A/A comparou duas execuções da v2.7. O A/B comparou a v2.7 com a F58, incluindo os hashes do RGBA inteiro, a assinatura da física e a pose interpolável de todas as bolinhas.

| Perfil | Modo | DPR 1 · quadros iguais | DPR 2 · quadros iguais |
| --- | --- | ---: | ---: |
| Software | Simples | 192/192 | 192/192 |
| Software | 3D | 192/192 | 192/192 |

A física, a pose e o controle A/A também bateram nos 768 quadros em software. O conjunto inclui 16 cortes de bloco. [Prova completa em software](quadros-2-software.jsonl)

