# F80 — Pincel cego e cópia do cenário na v2.9 otimizada

A F80 integra os dois protótipos da F79. A física bate com a v2.9 nos 44 casos. Os 15.360 quadros das fitas F73 e R5 têm RGBA idêntico, além dos 1.024 quadros da página. Na RTX, o quadro 67 da Tudo Caro com cortes e os quatro vizinhos coincidem nos cinco tamanhos e dois DPRs, com e sem Worker.

| Branch local | Base | Commits |
| --- | --- | --- |
| `fix/otimizado-2.9-pincel-cenario` | `origin/otimizado-2.9` · `505db40` | `d40b04d`, `9bd8c4e` |
| `pages-2.9-pincel-cenario` | `origin/pages-2.9` · `713a91f` | `b5679df`, `4fea7c6` |
| `aud/f80-pincel-cenario` | `origin/bancada-2.9` · `240b787` | README e evidências da F80 |

O código do app muda em `desenho.js`, com 66 inserções e 19 remoções. Os dois patches foram aplicados com `git apply -3 --directory=otimizado` na página. O `otimizado/desenho.js` resultante é idêntico ao `desenho.js` de `9bd8c4e`.

- **Pincel cego.** Um objeto cacheado por contexto substitui o `Proxy` e o `.bind()`. Ele encaminha as propriedades e transformações usadas pelos desenhistas e ignora as chamadas de pintura. O pulo do corpo do canhão fora da tela já valia em software e agora vale na RTX, depois de desenhar as bolinhas que precisam da transformação do canhão. O pouso fora da tela na RTX continua passando pelo pincel cego. A tentativa da F73b também pulava o pouso.
- **Cenário e ladrilhos em software.** O preenchimento tem a área visível com 2 unidades de folga e compensação da translação. A cópia pula ladrilhos sem cobertura nos dois DPRs e pode limitar a área copiada no DPR 1. O caminho é condicionado a `rasterDeCobertura`.

## Física e imagem

A referência da v2.9 é `a174470`. O conferidor `bancada/conferir.mjs` rodou na CPU 18, com Node 26.13.1, sobre os cinco arquivos `bancada/referencia-a174470*.json` de `240b787`. Passaram 8 cenários oficiais, 9 extras, 10 de estresse, 16 de queda e o caso de botão e porta com assinatura `febbbcf1`. [44 assinaturas](evidencias/fisica-9bd8c4e.log.gz)

| Prova | RTX sem Worker | RTX com Worker | SwiftShader sem Worker | SwiftShader com Worker |
| --- | ---: | ---: | ---: | ---: |
| F73, quadros 3D | 3.300/3.300 | 3.300/3.300 | 3.300/3.300 | 3.300/3.300 |
| R5, DPR 1 | 390/390 | 150/150 | 390/390 | 150/150 |
| R5, DPR 2 | 390/390 | 150/150 | 390/390 | 150/150 |
| App, total | 4.080/4.080 | 3.600/3.600 | 4.080/4.080 | 3.600/3.600 |
| Página, total | 256/256 | 256/256 | 256/256 | 256/256 |

- **F73.** Quarenta cenários por raster e modo de Worker. A fita passa pela abertura em Simples e continua no mesmo canvas em 3D. Alterna o custo interno fixado em 2 e 9 ms, com a câmera seguindo e parada. Cobre Maratona e Tudo Caro, com e sem cortes, em 320 × 239, 585 × 464, 911 × 697, 1280 × 720 e 1920 × 1080 nos DPRs 1 e 2. Os hashes SHA-256 comparam os bytes RGBA copiados em escala 1:1 e também foram comparadas assinatura e poses da física. As referências são `f73-app-rtx.jsonl.gz` e `f73-app-b.jsonl.gz` de `c31d9cb:bancada/otimizado-2.9/`. [RTX com Worker](evidencias/f73-prova-rtx-w1.jsonl.gz) · [RTX sem Worker](evidencias/f73-prova-rtx-w0.jsonl.gz) · [Software com Worker](evidencias/f73-prova-b-w1.jsonl.gz) · [Software sem Worker](evidencias/f73-prova-b-w0.jsonl.gz)
- **Quadro 67 na RTX.** Na tomada dedicada 1.650/1.650 por modo de Worker, cada um dos 10 casos com cortes (5 tamanhos × 2 DPRs) bateu no índice 67 e nos índices 65, 66, 68 e 69. O resultado se repetiu na F73 completa. São índices de base zero, como no registro da F73b. [Com Worker](evidencias/critico-tc-rtx-w1.jsonl.gz) · [Sem Worker](evidencias/critico-tc-rtx-w0.jsonl.gz)
- **R5.** Vinte e um casos por raster e DPR, com portas, abertura, os fluxos da F52 e as fitas de eventos, desenho e editor. Os controles da v2.9, os estados e o RGBA coincidiram. [RTX DPR 1](evidencias/r5-prova-rtx-1.jsonl.gz) · [RTX DPR 2](evidencias/r5-prova-rtx-2.jsonl.gz) · [Software DPR 1](evidencias/r5-prova-b-1.jsonl.gz) · [Software DPR 2](evidencias/r5-prova-b-2.jsonl.gz)
- **Página.** A demo real abre os dois iframes em `4fea7c6` e compara os pixels e as poses. São 32 cenários por raster, com Maratona, Simples e 3D, DPR 1 e 2, queda ligada e desligada, câmera seguindo e parada com zoom e deslocamento. O lado original roda sem Worker. O lado otimizado cobre os dois modos. [RTX](evidencias/iframes-rtx.jsonl.gz) · [Software](evidencias/iframes-b.jsonl.gz)

**Primeiro quadro da Tudo Caro em 1280 × 720, DPR 2, RTX sem Worker.** Na primeira matriz F73, uma abertura em Simples deu `c5309c26a489…` e as outras 159 aberturas da matriz combinada coincidiram. Nesse caso específico, os 90 quadros 3D seguintes bateram, e a tomada dedicada da Tudo Caro também bateu desde a abertura. O reteste ao vivo repetiu a abertura e os 90 quadros. Em seguida, 10 tomadas de cada lado e mais 20 tomadas de cada revisão (`a174470`, `505db40` e `9bd8c4e`) deram `a91529753b31…`. O hash isolado segue como divergência de carregamento sem variante correspondente no controle da v2.9. [Dez tomadas](evidencias/abertura-tc-queda2-rtx-w0.jsonl.gz) · [Reteste ao vivo](evidencias/reteste-tc-queda2-rtx-w0.jsonl.gz) · [Vinte tomadas por revisão](evidencias/abertura-aa-rtx-w0.jsonl.gz)

A rechecagem na ordem dos oito casos de 1280 × 720 da F73 deu 8/8 aberturas e 660/660 quadros iguais tanto na v2.9 quanto na F80, cada uma contra a referência gravada. A abertura divergente antecede o 3D e o uso do pincel cego. Sua causa segue indeterminada. [Referência repetida](evidencias/abertura-prefixo-rtx-a174470.jsonl.gz) · [F80 repetida](evidencias/abertura-prefixo-rtx-9bd8c4e.jsonl.gz)

## Desempenho

A base de desempenho é a v2.9 otimizada `505db40`. O perfil A usa CPU desacelerada 4× e RTX. O perfil B usa CPU desacelerada 4× e SwiftShader. São três pares por cenário, com uma tomada da F80 entre duas tomadas da base. A ordem dos controles alterna a cada par. A janela nominal é de 4,5 s, com câmera seguindo 1.000 bolinhas já espalhadas em 1280 × 720. Nos cenários de queda, a janela pode se estender até registrar dois cortes.

Cada Δ compara o FPS da F80 à média dos dois controles do mesmo par. O A/A é a diferença absoluta entre os controles, em percentual dessa média. A tabela mostra a mediana de cada medida pareada e o A/A máximo observado. A coluna de pares indica quantas das três tomadas superaram o próprio A/A para cima ou para baixo. Os valores absolutos de FPS e p95 são medianas por versão e podem ter ordenação diferente da mediana dos deltas pareados.

[Tomadas do perfil A](evidencias/ganho-a.jsonl.gz) · [Complemento sem Worker no perfil A](evidencias/ganho-a-w0.jsonl.gz) · [Tomadas do perfil B](evidencias/ganho-b.jsonl.gz) · [Perfil B sem Worker](evidencias/ganho-b-w0.jsonl.gz)

Os 32 cenários da matriz de desempenho tiveram três pares completos. No perfil A, as medianas pareadas de FPS ficaram entre +4,6% e +75,2%. O maior ganho foi na Tudo Caro com cortes em DPR 2 e Worker, com A/A mediano de 3,0% e 3/3 pares acima do A/A. No perfil B, a melhor mediana foi +9,1% na Maratona sem cortes em DPR 2 com Worker, com A/A de 4,7% e 2/3 pares acima do A/A. A mediana de −1,3% na Tudo Caro com cortes em DPR 2 sem Worker ficou dentro do A/A de 2,0%. As outras medianas de FPS do perfil B foram positivas.

| Perfil | Cenário | FPS base → F80 | Δ FPS | A/A med. (máx.) | Pares além do A/A ↑/↓ | p95 base → F80 (A/A) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| A | `cima4-normal-dpr1-w0` | 19,92 → 21,62 | +13,6% | 7,1% (13,3%) | 2/3 · 0/3 | 65,5 → 62,7 (67,7) ms |
| A | `cima4-normal-dpr1-w1` | 54,86 → 59,76 | +4,6% | 7,4% (9,0%) | 0/3 · 0/3 | 36,3 → 34,2 (32,4) ms |
| A | `cima4-normal-dpr2-w0` | 17,55 → 18,81 | +9,0% | 5,1% (8,0%) | 3/3 · 0/3 | 68,1 → 65,2 (76,1) ms |
| A | `cima4-normal-dpr2-w1` | 46,20 → 58,64 | +23,2% | 5,8% (36,2%) | 3/3 · 0/3 | 33,6 → 32,8 (32,9) ms |
| A | `cima4-queda-dpr1-w0` | 17,91 → 19,39 | +7,9% | 0,3% (3,2%) | 3/3 · 0/3 | 75,7 → 76,1 (77,5) ms |
| A | `cima4-queda-dpr1-w1` | 51,43 → 56,66 | +4,9% | 9,6% (17,7%) | 0/3 · 0/3 | 41,9 → 34,5 (34,7) ms |
| A | `cima4-queda-dpr2-w0` | 15,05 → 17,58 | +11,2% | 8,0% (14,2%) | 2/3 · 0/3 | 90,8 → 73,5 (85,1) ms |
| A | `cima4-queda-dpr2-w1` | 45,78 → 55,37 | +23,7% | 4,0% (4,9%) | 3/3 · 0/3 | 37,6 → 34,9 (41,4) ms |
| A | `tudo-caro-normal-dpr1-w0` | 19,13 → 23,54 | +19,6% | 6,1% (6,8%) | 3/3 · 0/3 | 66,2 → 54,5 (64,6) ms |
| A | `tudo-caro-normal-dpr1-w1` | 47,71 → 59,78 | +23,7% | 2,1% (2,5%) | 3/3 · 0/3 | 38,0 → 31,2 (34,1) ms |
| A | `tudo-caro-normal-dpr2-w0` | 15,62 → 20,61 | +27,6% | 7,2% (9,0%) | 3/3 · 0/3 | 77,7 → 63,6 (72,3) ms |
| A | `tudo-caro-normal-dpr2-w1` | 34,60 → 56,76 | +67,3% | 3,0% (7,0%) | 3/3 · 0/3 | 47,4 → 31,2 (45,5) ms |
| A | `tudo-caro-queda-dpr1-w0` | 15,71 → 19,65 | +23,2% | 5,8% (19,7%) | 3/3 · 0/3 | 91,5 → 78,1 (79,2) ms |
| A | `tudo-caro-queda-dpr1-w1` | 44,19 → 53,46 | +20,6% | 3,8% (30,5%) | 2/3 · 0/3 | 47,0 → 34,9 (38,4) ms |
| A | `tudo-caro-queda-dpr2-w0` | 13,74 → 17,92 | +27,6% | 4,4% (5,9%) | 3/3 · 0/3 | 101,5 → 74,0 (87,2) ms |
| A | `tudo-caro-queda-dpr2-w1` | 30,19 → 50,43 | +75,2% | 3,0% (8,2%) | 3/3 · 0/3 | 60,9 → 36,9 (56,0) ms |
| B | `cima4-normal-dpr1-w0` | 9,30 → 10,08 | +6,2% | 4,5% (4,8%) | 2/3 · 0/3 | 142,5 → 124,3 (118,4) ms |
| B | `cima4-normal-dpr1-w1` | 14,08 → 13,80 | +8,3% | 5,2% (16,9%) | 1/3 · 1/3 | 86,4 → 116,2 (85,7) ms |
| B | `cima4-normal-dpr2-w0` | 3,26 → 3,45 | +5,6% | 1,4% (1,8%) | 3/3 · 0/3 | 337,1 → 337,9 (341,5) ms |
| B | `cima4-normal-dpr2-w1` | 3,08 → 3,29 | +9,1% | 4,7% (5,6%) | 2/3 · 0/3 | 424,5 → 349,6 (368,3) ms |
| B | `cima4-queda-dpr1-w0` | 8,59 → 9,00 | +4,9% | 2,1% (3,6%) | 2/3 · 0/3 | 218,6 → 254,4 (222,9) ms |
| B | `cima4-queda-dpr1-w1` | 7,61 → 7,63 | +4,1% | 5,8% (10,5%) | 1/3 · 1/3 | 419,0 → 427,7 (405,7) ms |
| B | `cima4-queda-dpr2-w0` | 3,27 → 3,40 | +7,4% | 5,6% (10,2%) | 2/3 · 0/3 | 352,2 → 356,7 (416,1) ms |
| B | `cima4-queda-dpr2-w1` | 2,78 → 3,03 | +5,9% | 8,7% (12,4%) | 1/3 · 0/3 | 617,5 → 618,9 (645,9) ms |
| B | `tudo-caro-normal-dpr1-w0` | 7,44 → 8,10 | +6,2% | 3,5% (5,0%) | 2/3 · 0/3 | 155,1 → 243,6 (242,7) ms |
| B | `tudo-caro-normal-dpr1-w1` | 11,77 → 12,67 | +5,8% | 6,6% (8,3%) | 1/3 · 0/3 | 104,6 → 100,7 (101,2) ms |
| B | `tudo-caro-normal-dpr2-w0` | 2,85 → 2,89 | +3,1% | 4,4% (6,3%) | 1/3 · 0/3 | 391,3 → 396,7 (375,8) ms |
| B | `tudo-caro-normal-dpr2-w1` | 3,44 → 3,44 | +3,8% | 7,7% (8,5%) | 0/3 · 0/3 | 335,2 → 356,2 (375,0) ms |
| B | `tudo-caro-queda-dpr1-w0` | 6,42 → 6,48 | +3,3% | 2,8% (7,3%) | 2/3 · 0/3 | 332,3 → 315,6 (253,7) ms |
| B | `tudo-caro-queda-dpr1-w1` | 6,78 → 7,37 | +0,9% | 14,5% (42,3%) | 0/3 · 1/3 | 298,2 → 309,5 (335,6) ms |
| B | `tudo-caro-queda-dpr2-w0` | 2,77 → 2,72 | -1,3% | 2,0% (5,1%) | 0/3 · 1/3 | 476,5 → 509,5 (469,1) ms |
| B | `tudo-caro-queda-dpr2-w1` | 2,39 → 2,44 | +4,1% | 0,1% (7,1%) | 2/3 · 1/3 | 788,0 → 862,7 (845,1) ms |

Na janela inicial de 4,5 s, o p95 pareado da Tudo Caro sem cortes, DPR 2, perfil B sem Worker, aumentou 5,6% com A/A de 2,3%. O aumento não se repetiu. O p95 caiu 5,0% no novo ensaio de 4,5 s (A/A de 7,3%) e 8,8% no de 9 s (A/A de 2,5%). O FPS nos dois retestes subiu 3,7% e 2,3%, respectivamente, dentro do A/A. O p95 pareado é calculado por tomada, com o mesmo centro usado para FPS. [Resumo do p95 pareado](evidencias/p95-pareado.log.gz) · [Reteste de 4,5 s](evidencias/ganho-reteste-b-4500.jsonl.gz) · [Reteste de 9 s](evidencias/ganho-reteste-b-9000.jsonl.gz)

## Reprodução

O arquivo de roteiros inclui a preparação e os lançadores usados na F80. A preparação combina os roteiros da F73 em `9b17200`, os ajustes R5b de `c31d9cb` e os testes de página de `f78a16f`. A medição usa os arquivos da F79 em `d5d7393`. Os comandos abaixo partem do checkout local do fork no surge. [Roteiros](evidencias/roteiros.tar.gz)

```bash
pasta_f80=$(mktemp -d /tmp/gude-f80.repetir.XXXXXXXX)
tar -xzf bancada/f80-pincel-cenario/evidencias/roteiros.tar.gz -C "$pasta_f80"
bash "$pasta_f80/preparar.sh" "$pasta_f80"
mkdir -p "$pasta_f80/f79"
for arquivo in camera.mjs chromium.sh instrumentar.mjs medir.mjs pagina.mjs; do
  git show "d5d7393:bancada/f79-perfil-2.9/$arquivo" > "$pasta_f80/f79/$arquivo"
done
chmod +x "$pasta_f80/f79/chromium.sh"

rodar_f80() {
  local etapa=$1
  shift
  systemd-run --user --wait --collect --unit="gude-f80-repetir-$etapa-$$" \
    --working-directory="$PWD" /usr/bin/bash "$pasta_f80/unidade.sh" "$etapa" "$@"
}

rodar_f80 fisica fisica 9bd8c4e
rodar_f80 tc cmd bash "$pasta_f80/rodar-critico-rtx.sh" 9bd8c4e
rodar_f80 rtx cmd bash "$pasta_f80/rodar-provas-imagem.sh" rtx 9bd8c4e ambos
rodar_f80 r5rtx cmd bash "$pasta_f80/rodar-r5-e-reteste-rtx.sh" 9bd8c4e
rodar_f80 software cmd bash "$pasta_f80/rodar-provas-imagem.sh" b 9bd8c4e ambos
rodar_f80 pagina cmd bash "$pasta_f80/rodar-pagina.sh" 4fea7c6
rodar_f80 ganhoa cmd bash "$pasta_f80/rodar-ganho.sh" a 9bd8c4e
rodar_f80 ganhob cmd bash "$pasta_f80/rodar-ganho.sh" b 9bd8c4e
rodar_f80 aberturaaa cmd bash "$pasta_f80/rodar-abertura-aa.sh" 9bd8c4e
rodar_f80 aberturaprefixo cmd bash "$pasta_f80/rodar-abertura-matriz.sh" 9bd8c4e
rodar_f80 ganhow0a cmd bash "$pasta_f80/rodar-ganho-complementar.sh" a 9bd8c4e
rodar_f80 ganhow0b cmd bash "$pasta_f80/rodar-ganho-complementar.sh" b 9bd8c4e
rodar_f80 ganhoreteste cmd bash "$pasta_f80/rodar-ganho-reteste.sh" 9bd8c4e
python3 -I "$pasta_f80/resumir_f80.py" imagem "$pasta_f80"
python3 -I "$pasta_f80/resumir_f80.py" ganho "$pasta_f80"/ganho-{a,a-w0,b,b-w0}.jsonl
```

Cada unidade verifica load1 ≤ 60 e usa `flock` para reservar a linha de carga do GUDE até o `trap EXIT`. O Chromium 159.0.8154.6 roda em X11/Xvfb, com limite de 4 GiB, CPUs 4–11 na RTX e 20–27 em software. O Node 26.13.1 roda na CPU 28 para imagem e ganho e na CPU 18 para a prova da física. Os logs registram o backend do Canvas e o renderer. [Registro das unidades](evidencias/unidades.log.gz)
