# F73b · Paridade do canhão e do atlas 3D

Bancada local no surge em 07/12/2026. A referência é a v2.7 (`0741412`). A otimizado publicada (`2e26feb`) reproduziu dois desvios de RGBA na RTX com a física igual.

## Quadro 67

O primeiro commit da linha da v2.7 com a mudança de canhão é `59fd0f2`, que integrou a F2 (`691ade7`). O pouso e o corpo fora do recorte deixaram de executar a sequência original no Canvas. O rascunho `fb3eb13` faz um corte semelhante sobre a v2.7. A comparação do histórico e dos trechos mostra que a otimizado herdou a F2.

Na Tudo Caro, sem cortes, em 1.280 × 720 e DPR 1, a diferença pega três pixels junto ao canhão do bloco 121. A F73 isolou o corpo e o pouso. Repor só o corpo deixou um pixel diferente. Repor os dois zerou a diferença. [Evidência da F73](../3d-atlas/README.md#prova-de-imagem-e-física-no-testar-3d)

## Quadro 78

O desvio ocorre na passagem para zoom 0,04 após quatro cortes, em DPR 2. Repetiu em `c8ea9c0`, na publicada e no Worker isolado sobre a v2.7 (`b1aacce`). O predecessor imediato `c346370`, com física na página, passou nesse quadro.

A fita conserva a assinatura da física, as poses, os cortes e a câmera. Em 1.280 × 720, a F73 contou 288 pixels diferentes em um nível de canal. [Pixels da F73](../3d-atlas/evidencias/quadro-78.json)

O Worker isolado reproduziu os mesmos 288 pixels com `desenho.js` da v2.7. Com e sem Worker, a sonda registrou os mesmos 9.081 comandos do Canvas, os mesmos atributos do pincel e os mesmos hashes das 25 imagens desenhadas. A diferença persistiu na leitura direta, na cópia para `OffscreenCanvas`, via `ImageBitmap` e após ceder uma tarefa do navegador.

A sonda de `clearRect` antes do fundo opaco removeu a diferença. O resultado isola uma dependência da composição acelerada do quadro em relação ao estado anterior da superfície. As sondas do navegador expõem comandos e pixels. O ponto interno da implementação do raster que arredonda os canais continua sem confirmação.

## Correção local

`fix/otimizado-canhao` (`96c11ae`) restaura no raster acelerado as chamadas originais do pouso e do corpo dos canhões fora da tela, com o pincel que aplica estado sem pintar. Também limpa a superfície antes de compor quadros acelerados com blocos cortados. Em software, permanece o caminho de descarte já otimizado.

`fix/otimizado-3d-atlas` (`00079ac`) acrescenta a seleção parcial de células da F73. `pages-2.7-atlas` (`1a14923`) leva o mesmo `desenho.js` a `otimizado/` da comparação local.

## PRs e rascunhos

Na RTX, quatro cenários com 1.000 bolinhas na Tudo Caro somaram 330 quadros por ref. Cada cenário combina corte ligado ou desligado com DPR 1 ou 2. Os cinco SHAs mantiveram física e poses.

| Ref local | SHA | RGBA |
| --- | --- | ---: |
| `pr/canhoes-fora` | `fb3eb13` | 329/330 · quadro 67, sem cortes, DPR 1 |
| `pr/desenho-cache`, PR 13 | `0ec5ed5` | 330/330 |
| `pr/fases-dos-turbos` | `5334890` | 330/330 |
| `pr/queda-piso` | `94d51fd` | 330/330 |
| `fix/pr-worker-testar-v27` | `b1aacce` | 329/330 · quadro 78, com cortes, DPR 2 |

[Hashes e casos da RTX](evidencias/bissecao-rtx.jsonl.gz) · [Resumo por ref](evidencias/bissecao-resumo.jsonl)
