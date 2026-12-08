# F83 · A abertura na RTX volta à referência e o arrasto ganha FPS

Entrega local em `fix/otimizado-2.9-arrasto-editor` (`fbe8957`) e `pages-2.9-arrasto-editor` (`6f3d86e`). A física passou em 44/44 e todos os fluxos de imagem passaram nos dois rasters. As duas aberturas investigadas na RTX repetiram o RGBA da v2.9 em 300/300 tomadas cada. O FPS do arrasto passou do A/A nos perfis A e C.

A candidata `fbe8957` parte da otimizada publicada `0e88584`. O commit `51c7a4b` guarda trechos contíguos dos caminhos de piso e paredes durante o arrasto. O commit `fbe8957` adia a consulta do raster enquanto o Testar desenha o quadro de carregamento, com `SIM_VAZIO`. Na RTX, a publicada produziu dois hashes de abertura ausentes nas 600 tomadas por caso da v2.9 original `a174470`. [Diagnóstico da F82](../f82-arrasto-editor/README.md)

## Versões e escopo

A página `6f3d86e` parte de `cb906ae` e recebe os diffs dos dois arquivos com `git apply -3 --directory=otimizado`. O patch conserva os ganchos da demo em `externo.js`. Os diffs da página e do aplicativo somam 33 inserções e 10 remoções e dão o mesmo `git patch-id --stable` quando os caminhos da página são relativos a `otimizado/`.

O caminho isolado por piso ficou na triagem da F82. No perfil B, ganhou 1,6% em FPS de arrasto com A/A de 11,5%. [Triagem](../f82-arrasto-editor/README.md)

## Matriz e método

As provas de RGBA usam Chromium em X11/Xvfb, Canvas 2D acelerado na RTX ou raster de software SwiftShader. São usados DPR 1 e 2, relógio programado e custos internos de 2 e 9 ms nas decisões por tempo. A F73 cruza os hashes dos quadros, as assinaturas e os estados com as duas referências de `c31d9cb`. Cada combinação de raster e Worker cobre cinco tamanhos, duas pistas, com e sem cortes. O reteste de abertura roda com novos contextos Chromium, sem Worker, na Tudo Caro sem cortes. O comparador exige o hash exato do original em todas as 300 tomadas de cada tamanho.

A prova de editor em 1280 × 720 da F82 foi feita no mesmo `fbe8957` e conferida novamente a partir dos hashes e controles. Na R5 em software, reaproveitamos os 948 quadros já concluídos nesse SHA e retomamos a Maratona 3D em DPR 2 com e sem Worker. As duas tomadas interrompidas na F82 foram substituídas pelos ensaios completos da F83. [Editor na RTX](../f82-arrasto-editor/evidencias/adiar/adiar-editor-a.jsonl.gz) · [Editor em SwiftShader](../f82-arrasto-editor/evidencias/adiar/adiar-editor-b.jsonl.gz) · [R5 anterior em DPR 1](../f82-arrasto-editor/evidencias/adiar/r5-b-1.jsonl.gz) · [DPR 2](../f82-arrasto-editor/evidencias/adiar/r5-b-2.jsonl.gz)

No carregamento, a pista mista de 200 blocos vem do roteiro da F81. O teste abre o editor público em 1280 × 720, DPR 1, e mede do clique em Testar ao primeiro quadro desenhado e ao RAF seguinte, que delimita a oportunidade de apresentação. Simples e 3D rodam em contextos separados, com e sem Worker. O quadro bidimensional de espera fica fora da contagem do 3D. O servidor de ensaio pré-carrega os módulos do Rapier e do Worker em memória para que as leituras de objetos Git fiquem fora do intervalo. O contexto Chromium ainda inicia frio a cada tomada.

As medições usam CPU 4× com RTX nas CPUs 4–11 no perfil A, CPU 4× com SwiftShader nas CPUs 20–27 no B, e CPU 6× com SwiftShader nessas mesmas CPUs no C. Node roda na CPU 28, física na CPU 18. Cada Chromium fica em um escopo systemd de 4 GiB. A unidade registra seu PID na fila do GUDE sob `flock` e o retira ao sair.

O `conferir.mjs` e os cinco arquivos `referencia-a174470*.json` extraídos pelo roteiro foram conferidos byte a byte pelos IDs dos blobs em `origin/bancada-2.9`. Os dois arquivos da matriz F73 foram comparados com os originais de `origin/aud/otimizado-2.9` após descompressão.

O controle de desempenho é `0e88584`. Cada par mede dois controles e uma candidata em ordem alternada. O delta usa a média dos dois controles de cada par e o A/A é a distância percentual entre esses controles. A comparação usa as medianas dos pares. Os quatro cenários de corrida da F81 são Maratona sem cortes em DPR 1 e Tudo Caro com cortes em DPR 2, com e sem Worker. O roteiro registra FPS e p95 dos intervalos. Os ensaios de arrasto e rodinha usam o fluxo da F82.

O roteiro seleciona para repetição os casos em que o recuo mediano supera o A/A ou em que isso ocorre em pelo menos dois pares. A repetição usa três novos pares, janela de corrida de 9 s e 144 quadros por gesto no editor. Se o indicador ainda aciona a mesma condição, a série longa usa outros três pares, com 18 s de corrida ou 360 quadros por gesto. As séries de abertura mantêm a mesma janela até o primeiro quadro e reabrem o contexto para cada lado.

## Aberturas que divergiam na RTX

| Cenário sem Worker | Igual à v2.9 | SHA-256 do RGBA |
|---|---:|---|
| Tudo Caro, 1280 × 720, DPR 1 | 300/300 | `152027431dd859e1a3a5a73684bd5f42a1d79daced40dab67d832407895f9a13` |
| Tudo Caro, 911 × 697, DPR 2 | 300/300 | `f8b66c8208616e881e39b1110519513b06d97ca42cdd602a2b62291c6169aed0` |

As repetições usaram a candidata com os dois commits e o hash de `a174470` na matriz gravada. São 600 aberturas em contextos novos. [DPR 1](evidencias/abertura-1280x720-dpr1.jsonl.gz) · [DPR 2](evidencias/abertura-911x697-dpr2.jsonl.gz)

## Editor e Testar

Os resultados valem por raster e somam os dois DPRs, os dois custos internos e os dois modos de Worker. Os controles foram estáveis nesses quadros.

| Fluxo | SwiftShader | RTX |
|---|---:|---:|
| Abrir o editor | 16/16 | 16/16 |
| Arrastar uma peça e soltar | 112/112 | 112/112 |
| Arrastar um grupo e soltar | 112/112 | 112/112 |
| Desfazer | 32/32 | 32/32 |
| Rodinha | 200/200 | 200/200 |
| Deslocamento | 72/72 | 72/72 |
| Testar em carregamento no Simples | 8/8 | 8/8 |
| Primeiro quadro e abertura em 3D | 488/488 | 488/488 |
| Seguir uma bolinha | 96/96 | 96/96 |
| Deslocar e aproximar nas bordas do Testar | 128/128 | 128/128 |
| Recomeçar e voltar ao editor | 32/32 | 32/32 |
| **Total** | **1.296/1.296** | **1.296/1.296** |

## Página e R5

Os dois iframes da página `6f3d86e` ficaram com RGBA e poses iguais em 512/512 quadros por raster. São 32 tomadas por raster, com Simples, 3D, câmera livre e seguindo, cortes e Worker. [RTX](evidencias/iframes-rtx.jsonl.gz) · [SwiftShader](evidencias/iframes-b.jsonl.gz)

A R5 em SwiftShader fechou em 1.080/1.080, com 540/540 em DPR 1 e 540/540 em DPR 2. As duas tomadas da Maratona em DPR 2 completaram 132/132 quadros pendentes, com controles estáveis e estados iguais. [Retomada](evidencias/r5-b-2-restante.jsonl.gz)

A R5 na RTX também fechou em 1.080/1.080, com 540/540 por DPR. São 21 tomadas por DPR. Os hashes foram conferidos com os controles e os estados da prova coincidiram. [DPR 1](evidencias/r5-rtx-1.jsonl.gz) · [DPR 2](evidencias/r5-rtx-2.jsonl.gz)

## Matriz F73

| Raster | Modo | Aberturas no Simples | Quadros 3D | Evidência |
|---|---|---:|---:|---|
| SwiftShader | Sem Worker | 40/40 | 3.300/3.300 | [JSONL](evidencias/f73-b-w0.jsonl.gz) |
| SwiftShader | Com Worker | 40/40 | 3.300/3.300 | [JSONL](evidencias/f73-b-w1.jsonl.gz) |
| RTX | Sem Worker | 40/40 | 3.300/3.300 | [JSONL](evidencias/f73-rtx-w0.jsonl.gz) |
| RTX | Com Worker | 40/40 | 3.300/3.300 | [JSONL](evidencias/f73-rtx-w1.jsonl.gz) |

As 160 aberturas e os 13.200 quadros 3D coincidiram com os hashes gravados de `a174470`. Também coincidiram a assinatura e o estado físico em cada quadro 3D. Uma tomada da Maratona em SwiftShader com Worker foi reiniciada após o módulo do Testar exceder a espera de inicialização. A nova tomada completou a comparação desde a abertura.

## Física

`bancada/conferir.mjs` confirmou **44/44** assinaturas e encerrou as cinco baterias de referência da v2.9 com igualdade. [Assinaturas](evidencias/fisica.log) · [Conferência de todas as provas](evidencias/conferencia.jsonl)

## Carregamento do Testar

| Perfil | Cenário | Primeiro desenho (ms) · delta · A/A | RAF seguinte (ms) · delta · A/A | Série |
|---|---|---:|---:|---|
| A | Simples, sem Worker | 37,4 → 29,4 · −22,73% · 7,10% | 46,3 → 35,7 · −23,63% · 3,75% | Inicial |
| A | 3D, sem Worker | 625,6 → 606,5 · −3,94% · 22,25% | 646,5 → 627,0 · −4,75% · 22,06% | Inicial |
| A | Simples, com Worker | 34,4 → 28,6 · −18,66% · 26,49% | 42,2 → 36,3 · −16,62% · 20,17% | Inicial |
| A | 3D, com Worker | 487,5 → 428,6 · −17,90% · 11,86% | 502,8 → 440,5 · −17,82% · 11,85% | Reteste |
| B | Simples, sem Worker | 50,1 → 41,1 · −21,07% · 10,34% | 115,4 → 108,6 · −6,22% · 9,53% | Inicial |
| B | 3D, sem Worker | 2834,4 → 2725,4 · −2,86% · 1,52% | 2898,9 → 2786,1 · −2,62% · 1,49% | Inicial |
| B | Simples, com Worker | 46,7 → 35,9 · −20,63% · 5,90% | 104,8 → 101,6 · −3,01% · 2,71% | Inicial |
| B | 3D, com Worker | 2841,0 → 2862,0 · +0,29% · 1,41% | 2905,6 → 2921,6 · +0,13% · 1,02% | Inicial |

O 3D com Worker no perfil A acusou +15,90% até o primeiro desenho, com A/A de 9,32%, e +15,81% até o RAF seguinte, com A/A de 8,60%, na série inicial. Os três novos pares inverteram o sinal nas duas medidas. O Simples no perfil B adiantou o primeiro desenho em cerca de 10 ms, com e sem Worker. Os valores absolutos são as medianas de cada lado. Os deltas usam as medianas das diferenças relativas pareadas. [Tomadas A](evidencias/abertura-tempo-a.jsonl.gz) · [Tomadas B](evidencias/abertura-tempo-b.jsonl.gz) · [Reteste A](evidencias/reteste-abertura-a.jsonl.gz)

## Corrida

| Perfil | Cenário | FPS · delta · A/A | p95 (ms) · delta · A/A | Série |
|---|---|---:|---:|---|
| A | Maratona, sem Worker | 19,85 → 19,18 · −2,61% · 7,54% | 69,2 → 69,5 · −0,07% · 3,65% | Inicial |
| A | Maratona, com Worker | 57,92 → 57,67 · −1,80% · 3,29% | 37,5 → 38,6 · +3,35% · 10,67% | 9 s |
| A | Tudo Caro, sem Worker | 11,97 → 13,79 · +1,90% · 10,39% | 122,4 → 109,8 · −2,83% · 12,22% | Inicial |
| A | Tudo Caro, com Worker | 31,70 → 36,02 · +13,62% · 18,76% | 72,1 → 58,2 · −19,28% · 34,40% | Inicial |
| B | Maratona, sem Worker | 8,29 → 8,19 · −4,11% · 5,00% | 223,3 → 199,9 · −6,85% · 14,77% | Inicial |
| B | Maratona, com Worker | 12,00 → 12,06 · +4,43% · 5,12% | 142,8 → 141,9 · −1,68% · 1,26% | 18 s |
| B | Tudo Caro, sem Worker | 2,29 → 2,35 · +2,49% · 4,41% | 625,5 → 642,3 · +2,69% · 15,28% | Inicial |
| B | Tudo Caro, com Worker | 2,33 → 2,08 · −2,65% · 7,85% | 884,5 → 843,9 · −6,49% · 13,84% | Inicial |
| C | Maratona, sem Worker | 5,72 → 5,65 · +4,06% · 8,60% | 264,9 → 245,6 · −7,89% · 9,19% | Inicial |
| C | Maratona, com Worker | 8,53 → 9,32 · +7,08% · 2,79% | 169,0 → 137,4 · +4,91% · 42,30% | 9 s |
| C | Tudo Caro, sem Worker | 1,57 → 1,61 · −2,33% · 13,95% | 881,0 → 900,2 · +9,13% · 12,38% | 9 s |
| C | Tudo Caro, com Worker | 1,50 → 1,65 · +10,14% · 18,35% | 1225,1 → 1059,3 · −14,28% · 15,41% | Inicial |

Os recuos iniciais acima do A/A ficaram dentro do A/A nas séries seguintes. A Maratona com Worker no B passou de −19,72% de FPS e +31,48% de p95 na série curta a −3,76% e +2,82% na de 9 s. Dois pares ainda acionaram o alerta do p95. Na medição de 18 s, os três pares ficaram sem recuo acima do A/A em FPS ou p95. [Séries iniciais A](evidencias/ganho-corrida-a.jsonl.gz) · [B](evidencias/ganho-corrida-b.jsonl.gz) · [C](evidencias/ganho-corrida-c.jsonl.gz) · [Retestes A](evidencias/reteste-corrida-a.jsonl.gz) · [B](evidencias/reteste-corrida-b.jsonl.gz) · [C](evidencias/reteste-corrida-c.jsonl.gz) · [18 s no B](evidencias/reteste-corrida-longo-b.jsonl.gz)

## Arrasto e zoom com 200 blocos

| Perfil | Cenário | FPS · delta · A/A | p95 (ms) · delta · A/A | Série |
|---|---|---:|---:|---|
| A | Arrasto | 53,96 → 58,36 · +6,16% · 5,06% | 33,3 → 16,8 · −49,63% · 0,30% | Inicial |
| A | Zoom | 60,00 → 60,00 · +0,00004% · 0,00004% | 16,67 → 16,67 · 0,00% · 0,00% | Relógio com maior precisão |
| B | Arrasto | 17,97 → 17,68 · +6,45% · 8,00% | 91,7 → 83,3 · −9,11% · 18,22% | Inicial |
| B | Zoom | 19,77 → 21,63 · +13,08% · 9,26% | 116,8 → 116,6 · −0,04% · 0,09% | Inicial |
| C | Arrasto | 14,52 → 15,16 · +4,41% · 3,75% | 91,8 → 100,0 · −0,05% · 18,00% | Inicial |
| C | Zoom | 11,29 → 10,44 · −0,25% · 13,92% | 225,1 → 183,4 · −9,99% · 0,06% | Inicial |

No zoom da RTX, o relógio padrão registrou pequenos alertas de FPS nas séries de 72 e 144 quadros e uma diferença mediana pareada de 0,05 ms no p95 da série de 360. Os 5.157 intervalos das três séries ficaram em até 16,8 ms, sem perder um ciclo de atualização. Repetimos três pares de 720 quadros com os cabeçalhos de isolamento de origem cruzada no servidor de ensaio para aumentar a precisão dos tempos de RAF. O p95 bateu em 16,670 ms nas nove tomadas e esse também foi o maior dos 6.471 intervalos. A candidata e os controles ficaram a 60,00 FPS. [Séries A](evidencias/ganho-f82-a.jsonl.gz) · [B](evidencias/ganho-f82-b.jsonl.gz) · [C](evidencias/ganho-f82-c.jsonl.gz) · [144 quadros](evidencias/reteste-editor-a.jsonl.gz) · [360 quadros](evidencias/reteste-editor-longo-a.jsonl.gz) · [720 quadros com relógio de maior precisão](evidencias/diagnostico-zoom-a.jsonl.gz)

Os arquivos de resumo conservam a série inicial e todos os retestes. Os logs registram a ordem e a duração das etapas. [Pares e A/A](evidencias/resumo-desempenho.jsonl) · [Imagem](evidencias/imagem.log) · [Desempenho](evidencias/desempenho.log) · [Retestes](evidencias/retestes.log) · [Confirmação](evidencias/confirmar.log)

## Reprodução

O roteiro usa os objetos Git das auditorias anteriores, Chromium 159.0.8154.6, Playwright, Xvfb e o gerenciador systemd do usuário. A preparação extrai a bancada da F81 com as adaptações da F82. Cada unidade produz um log com o código de saída de cada etapa e grava as tomadas em JSONL. Os roteiros de carga conferem a fila novamente sob o lock da tabela.

```bash
pasta_f83=$(mktemp -d /tmp/gude-f83.XXXXXXXX)
bash bancada/f83-abertura-arrasto/roteiros/preparar.sh "$pasta_f83"
F83_MAX_SEC=4200 "$pasta_f83/lancar-f83.sh" imagem bash "$pasta_f83/imagem-f83.sh" fbe8957 6f3d86e
until ! systemctl --user is-active --quiet gude-f83-imagem.service; do sleep 10; done
F83_MAX_SEC=4200 "$pasta_f83/lancar-f83.sh" desempenho bash "$pasta_f83/desempenho-f83.sh" fbe8957
until ! systemctl --user is-active --quiet gude-f83-desempenho.service; do sleep 10; done
node "$pasta_f83/conferir-f83.mjs" "$pasta_f83/f81/evidencias" "$pasta_f83/f81" \
  fbe8957 6f3d86e bancada/f82-arrasto-editor/evidencias
F83_MAX_SEC=2400 "$pasta_f83/lancar-f83.sh" retestes bash "$pasta_f83/retestar-f83.sh" fbe8957
until ! systemctl --user is-active --quiet gude-f83-retestes.service; do sleep 10; done
F83_MAX_SEC=1800 "$pasta_f83/lancar-f83.sh" confirmar bash "$pasta_f83/confirmar-desempenho.sh" fbe8957
until ! systemctl --user is-active --quiet gude-f83-confirmar.service; do sleep 10; done
F83_MAX_SEC=360 "$pasta_f83/lancar-f83.sh" zoom-relogio bash "$pasta_f83/zoom-relogio.sh" fbe8957
until ! systemctl --user is-active --quiet gude-f83-zoom-relogio.service; do sleep 10; done
(
  shopt -s nullglob
  node "$pasta_f83/resumir-desempenho.mjs" "$pasta_f83"/f81/evidencias/{abertura-tempo,ganho-corrida,ganho-f82,reteste,diagnostico-zoom}-*.jsonl
)
```
