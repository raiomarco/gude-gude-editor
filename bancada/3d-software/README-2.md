# F38 — O recorte parcial dos ladrilhos mudou o RGBA

O descarte de cópias inteiras zerou a divergência da F37. A regressão vem da troca dos retângulos de origem e destino de `drawImage` quando o ladrilho continua parcialmente visível dentro do clip do tremor. Os três protótipos passaram na prova visual. O ganho em janela ficou dentro do A/A nos perfis A e B, e os patches ficaram na bancada.

## Como a causa foi isolada

| Ensaio sobre `0741412` | Diferentes / comparados |
| --- | ---: |
| Patch original da F37, com recorte e descarte | 36 / 344 |
| Apenas descarte da F37, com a cópia original dos ladrilhos visíveis | 0 / 344 |
| Apenas recorte parcial da F37, com as cópias inteiras mantidas | 36 / 344 |

A variante de recorte parcial reproduziu os mesmos quadros, as mesmas contagens por quadro e os mesmos primeiros pixels do patch original. Foram 3 quadros com câmera parada, 16 durante zoom e 17 durante arrasto.

Na Cima1, passo 5, foi possível reproduzir a diferença emitindo uma só cópia do mesmo ladrilho, com a mesma matriz, o mesmo `Path2D` de clip e o mesmo fundo. No pixel (461, 240), a cópia inteira isolada produziu RGBA `(201, 215, 242, 255)` e a parcial produziu `(202, 216, 242, 255)`. Sem o clip, as duas deram `(208, 223, 246, 255)` nesse pixel. Ele ficava a mais de 50 pixels físicos da borda mais próxima do retângulo reduzido. Na composição completa, os dois valores de RGBA foram `(189, 195, 225, 255)` e `(190, 196, 225, 255)`.

Com uma fonte branca opaca nas mesmas dimensões e fundo transparente, as duas cópias sob o clip produziram alfa 208 nesse pixel e zero diferenças na tela inteira. Isso localiza a diferença na amostragem da textura quando o Chromium rasteriza a cópia recortada sob o clip. Nesse contraexemplo, a cobertura do clip é igual. A sondagem não identifica qual operação interna do Skia arredondou diferente.

A F35 `7701b60` já descartava cópias inteiras pela caixa real do clip, com margem, e também fotos do fade que saíam da tela. Preservou 720/720 quadros e ficou dentro do ruído. A correção da F38 guarda a caixa geométrica de `comLado`, cobre os dois sinais do deslocamento da lateral e volta a caixa para o sistema de coordenadas do ladrilho após o tremor. Mantém dois pixels físicos de margem e preserva a chamada original de todos os ladrilhos que tocam essa caixa. O fade segue o caminho da base.

## Protótipos independentes

1. **Descarte no tremor.** Testa só o destino total, incluindo a borda que cobre as emendas. A seleção, a confecção, a substituição e a ordem dos ladrilhos continuam no mesmo caminho.
2. **Snapshot da sombra da plataforma.** Materializa uma `ImageBitmap` na primeira cópia após o preparo ou um corte. Faz a exclusão borrada no canvas original e fecha a imagem antiga antes de qualquer corte. A cópia mantém as dimensões e o destino da base.
3. **Máscara preta da rampa por ladrilho.** Reaproveita o `fill` e o `stroke` rasterizados com a mesma transformação quando a sequência de polígonos de piso é a mesma. A chave do ladrilho fixa a dimensão e a transformação. Preserva `destination-in` e `multiply` e limita a retenção a 12 máscaras por desenho. A foto de queda e o desenho direto continuam no canvas temporário.

## Provas

O comparador usa Cima1 e Maratona, 200 e 1.000 bolinhas, DPR 1 e 2, com e sem queda, em vista inteira e próxima. Cada dupla compartilha o mesmo estado físico e recebe os mesmos relógios, zoom e arrasto subpixel. A sequência inclui tremor, cortes e o fade de 250 ms. O comparador lê as quatro componentes do pixel e usa o canal alfa padrão do Testar.

Cada variante preservou **1.376/1.376 quadros em software** na v2.7 e **344/344 na RTX** no ensaio suplementar da Maratona. Este último contou 49 descartes em DPR 2, 332 reutilizações da sombra entre cortes e preparos, e um acerto natural da máscara de 188 confecções. Forçando a reconstrução de ladrilhos em quadros de câmera parada na Cima1, a máscara teve 99 acertos em cada backend, incluindo DPR 1 e 2, e preservou mais **344/344 quadros em cada backend**.

As três variantes da v2.7 mudam somente `desenho.js`. O `conferir.mjs` confirmou 12 checkpoints por corrida e a assinatura final, nas quatro corridas de 6 s, contra uma referência gerada de `0741412`.

## Medição com janela

05/12/2026, surge. Chromium 159 com viewport de 1280×720, DPR 1, janela no Xvfb 2800×1800×24, CDP 4× e limite de 4 GiB. Chromium nas CPUs 4–11 e Node na CPU 2. O perfil A usa RTX e rasterização acelerada. No perfil B o Canvas 2D e a rasterização rodam em CPU, com SwiftShader identificado pelo CDP.

Maratona, 1.000 bolinhas, câmera enquadrando a pista toda e queda simulada no passo 1 e depois a cada 10 passos. Cada cenário tem cinco pares, com 2,5 s nominais por tomada, alternância da base contra as candidatas e rotação entre candidatas. O A/A é outro snapshot da mesma base e compartilha a rodada com as outras variantes.

O critério de ganho em cadência é o delta mediano de FPS exceder o maior desvio absoluto do A/A do perfil, com vantagem sobre a tomada de controle em pelo menos quatro dos cinco pares. O p95 é o tempo síncrono de desenho por quadro. A base para criar rascunho é `0741412`.

### Base v2.7 `0741412`

| Perfil | Variante | FPS base → variante | Δ FPS pareado | Δ contra o A/A | p95 desenho (ms) |
| --- | --- | ---: | ---: | ---: | ---: |
| A | A/A | 7,37 → 7,35 | −1,3% | — | 152,2 → 223,1 |
| A | Descarte inteiro | 7,37 → 8,27 | +3,3% | +11,3% | 152,2 → 152,9 |
| A | Snapshot | 7,37 → 7,71 | +0,9% | +4,0% | 152,2 → 217,5 |
| A | Máscara | 7,37 → 7,70 | +10,7% | +4,3% | 152,2 → 163,9 |
| B | A/A | 0,57 → 0,60 | +5,5% | — | 2.700,4 → 2.584,3 |
| B | Descarte inteiro | 0,57 → 0,64 | +13,9% | −1,5% | 2.700,4 → 2.494,9 |
| B | Snapshot | 0,57 → 0,60 | +6,7% | −7,7% | 2.700,4 → 2.586,5 |
| B | Máscara | 0,57 → 0,66 | +14,9% | +9,1% | 2.700,4 → 2.336,2 |

O maior desvio do A/A de FPS foi 21,3% no A e 60,4% no B. A máscara ficou à frente da tomada de controle em quatro de cinco pares nos dois perfis, com deltas medianos de +4,3% e +9,1% sobre ela. São os sinais mais consistentes desta série, ainda dentro da variação do controle.

No perfil B da v2.7, cada tomada produziu só dois ou três quadros. Nessa amostra curta, o p95 coincide com o maior tempo de desenho da tomada. A série da base otimizada teve de 10 a 16 quadros por tomada no mesmo perfil. A carga de um minuto do surge variou de 8,3 a 16,1 durante as duas séries.

### Base otimizada `96ccda2`

| Perfil | Variante | FPS base → variante | Δ FPS pareado | Δ contra o A/A | p95 desenho (ms) |
| --- | --- | ---: | ---: | ---: | ---: |
| A | A/A | 10,41 → 11,03 | +1,1% | — | 58,6 → 51,1 |
| A | Descarte inteiro | 10,41 → 11,15 | +3,9% | +0,1% | 58,6 → 56,3 |
| A | Snapshot | 10,41 → 10,88 | +4,5% | −1,1% | 58,6 → 56,3 |
| A | Máscara | 10,41 → 10,85 | +4,5% | +2,6% | 58,6 → 62,1 |
| A | Recorte F37 | 10,41 → 10,35 | −0,6% | −1,6% | 58,6 → 70,2 |
| B | A/A | 4,73 → 4,43 | −4,5% | — | 442,4 → 482,5 |
| B | Descarte inteiro | 4,73 → 4,79 | −0,5% | +3,1% | 442,4 → 428,3 |
| B | Snapshot | 4,73 → 4,40 | −13,4% | +1,2% | 442,4 → 450,5 |
| B | Máscara | 4,73 → 4,76 | −6,3% | +8,4% | 442,4 → 425,7 |
| B | Recorte F37 | 4,73 → 4,46 | −6,2% | −2,8% | 442,4 → 439,5 |

O A/A de FPS variou de +0,3% a +25,3% no A e de −36,8% a +4,2% no B. O aumento de FPS observado no recorte parcial da F37 não reapareceu nesta série. A razão das medianas das colunas de FPS pode divergir da mediana dos deltas pareados. Os três protótipos preservaram 1.376/1.376 quadros na comparação em software com `96ccda2`.

Não foi criada branch `pr/*`. A série v2.7 registrada começa após corrigir a rota da base no servidor local da bancada. A primeira tentativa parou antes de coletar uma tomada. [Patches independentes](f38/patches) · [Amostras, provas e valores pareados](f38/amostras.json.gz).

## Reprodução

As versões vêm de objetos Git locais. Os scripts recuperam o executor da F34, a instrumentação da F37 e os patches independentes desta frente.

```bash
export F34_TEMP=$(mktemp -d /tmp/gude-f38.XXXXXX)
f38=bancada/3d-software/f38
"$f38/preparar.sh"

"$f38/executar.sh" pixel felps f37-so-descarte cima1,cima4 1000 1
"$f38/executar.sh" pixel felps f37-so-recorte cima1,cima4 1000 1  # sai com status 1
"$f38/executar.sh" pixel felps v27-descarte
"$f38/executar.sh" pixel felps v27-sombra
"$f38/executar.sh" pixel felps v27-mascara
F38_PIXEL_GPU=1 "$f38/executar.sh" pixel felps v27-mascara cima4 1000 1,2
F38_REFAZER=1 "$f38/executar.sh" pixel felps v27-mascara cima1 200 1,2

systemd-run --user --unit=gude-f38-reproduzir --collect --wait \
  --property=WorkingDirectory="$PWD" --setenv=F34_TEMP="$F34_TEMP" \
  --setenv=F34_CONTROLE_COMUM=1 --setenv=F34_PARES=5 --setenv=F34_MS=2500 \
  /usr/bin/bash -c 'for base in opt v27; do
    bancada/3d-software/f38/executar.sh janela a,b "pares-$base.json" > "$F34_TEMP/janela-$base.jsonl" || exit
  done'
python3 "$f38/resumir.py" "$F34_TEMP/janela-opt.jsonl" "$F34_TEMP/janela-v27.jsonl"
```
