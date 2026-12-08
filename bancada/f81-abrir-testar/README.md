# F81 · Abertura do Testar 3D na v2.9

A candidata agrupa rampas com pontas soltas no raster de software reconhecido pelo jogo. Cada lote usa a mesma camada temporária e uma composição `darken` no ladrilho. As caixas incluem os traços, os degradês e uma folga de quatro pixels de raster. Um lote só recebe uma linha quando a caixa dela fica separada das demais. A RTX conserva a sequência de composição por linha da v2.9.

## Diagnóstico e alternativas testadas

O clique do editor enquadra a pista toda. Na abertura da montagem da F79 a 1280 × 720, DPR 1, o primeiro desenho pediu quatro ladrilhos `k-2`, um por quadrante. Os quatro entram na faixa lida pelo quadro e têm cobertura. O diagnóstico de software atribuiu 4.013 ms à chamada dos ladrilhos, dos quais 3.056 ms somados nas rampas. O caminho escolhido reduz o custo dessas composições. Adiamento de ladrilhos e cache de `Path2D` de arrasto ficaram fora da candidata.

| Tentativa | Observação |
|---|---|
| Lotes nos dois rasters | Software 48/48. RTX 24/48. No quadro 0 da RTX, 658 pixels divergiram, com delta máximo de 5 em um canal. O A/A desse quadro teve zero divergência. |
| Recorte dentro da camada do tamanho do ladrilho | 48/48 em cada raster. Em uma tomada B, a primeira apresentação passou de 8,06 s para 9,87 s. |
| Camada menor com transformação deslocada | Software 8/48. A primeira composição terminou mais cedo em uma tomada B, de 6,55 s para 3,79 s. |
| Lotes de linhas consecutivas em software | Software 48/48 no piloto. A primeira composição levou 7,28 s contra 6,56 s em uma tomada B. A versão final reutiliza qualquer lote cujas caixas sejam disjuntas. |
| Lotes por caixas disjuntas em software | Piloto com relógio fixo em 2 e 9 ms, 48/48 em cada raster. No primeiro piloto que passou pelo editor com 200 blocos, 188/188 em software, com e sem Worker. |

A pista do perfil F79 começa com 200 peças fornecidas ao editor e fica com 195 quando o editor remove saídas de portal repetidas. A prova e a medição da entrega usam pares de portais com canais distintos e substituem a saída sem par por uma reta. O Testar confirma 200 blocos e 1.000 bolinhas.

## Revisões locais

| Revisão | Base | SHA |
|---|---|---|
| `fix/otimizado-2.9-abrir-testar` | `9bd8c4e` | `0e8858486ee749fa6d7f54a23334b316a1babdbd` |
| `pages-2.9-abrir-testar` | `4fea7c6` | `cb906ae5dc42868de045d931eeff29f6dddab435` |

O diff do jogo tem 38 linhas acrescentadas e 11 removidas em `desenho.js`. O diff da página foi aplicado com `git apply -3 --directory=otimizado`. Os dois arquivos resultantes têm o mesmo conteúdo.

## Ambiente e leitura das medições

Chromium 159.0.8154.6 em X11/Xvfb, Canvas 2D acelerado na RTX ou desativado em SwiftShader. Perfil A com CPU 4× e RTX nas CPUs 4–11. B e C em software nas CPUs 20–27, com CPU 4× e 6×. Node na CPU 28, física na CPU 18. Cada navegador rodou em escopo systemd de 4 GiB. A unidade pesada registra a própria carga e libera o registro ao sair.

A medição da abertura usa 1280 × 720, DPR 1, no fluxo real do editor. A primeira apresentação é medida do clique até o primeiro RAF agendado pelo desenho do primeiro quadro, antes do próximo desenho do jogo. O pior intervalo considera a janela de três segundos após o primeiro quadro. O FPS da corrida do editor é medido em outra janela de três segundos após Largar, com a câmera seguindo. As sondas F79 da Maratona e da Tudo Caro medem também FPS em janelas de 4,5 s. Os pares alternam a ordem e têm duas tomadas da base por candidata.

## Física e referência de imagem

A física passou em 44/44 casos das cinco referências `referencia-a174470*.json` da `bancada-2.9`. A conferência compara as assinaturas da v2.9 original e inclui botão com porta, estresse e queda. O R5 passou em 1.080/1.080 quadros por raster, 540 por DPR, cobrindo portas, abertura, F52, editor e eventos.

A F73 revalidou 3.300/3.300 quadros 3D por raster e modo de Worker, totalizando 13.200. A matriz cobre Maratona e Tudo Caro, com e sem cortes, nos cinco tamanhos da referência `c31d9cb`. Também foram conferidos a assinatura e os estados da física. As fitas fixam o custo interno dos ladrilhos em 2 e 9 ms.

SwiftShader passou nas 80 aberturas da F73 contra a referência gravada. Na RTX, 79 de 80 aberturas bateram com a referência gravada. A abertura restante foi a Maratona com cortes, 1920 × 1080, DPR 1, com Worker. O primeiro quadro em Simples produziu `ff2b9c9a662f5b6216625a07d05c69d68320a568d4c2c3a82f7ccaeb9441042e`. Esse mesmo hash apareceu em 1 de 80 repetições de `a174470` e também em `9bd8c4e`. Todos os 90 quadros 3D seguintes da tomada original bateram. O reteste direto registrou a abertura canônica, os mesmos 90 quadros e os mesmos estados. O caso atende à regra da bancada para a primeira abertura instável. Os resultados brutos mantêm o desvio em relação ao arquivo fixo e o reteste que estabeleceu a variante.

## Fluxo do editor

A candidata bateu com `a174470` em 2.256/2.256 quadros por raster, com 1.128 quadros por modo de Worker. A v2.9 original roda sem Worker nos controles. São 24 cenários por raster, combinando 585 × 464, 1280 × 720 e 1920 × 1080, DPR 1 e 2, custo interno fixado em 2 e 9 ms e candidata com e sem Worker. Os dois controles de cada cenário repetiram o mesmo RGBA.

| Fase | RGBA idêntico por raster |
|---|---:|
| Pista aberta no editor | 24/24 |
| Carregamento em Simples | 24/24 |
| Primeiros 60 quadros do Testar 3D | 1.440/1.440 |
| Câmera seguindo uma bolinha | 288/288 |
| Deslocamento rápido para as bordas | 96/96 |
| Zoom nas bordas | 288/288 |
| Recomeçar | 72/72 |
| Voltar ao editor | 24/24 |

## Página lado a lado

A demo de `cb906ae` abriu os dois iframes da Maratona e deu 512/512 quadros idênticos, com poses iguais, em cada raster. A prova passa por Simples e 3D, com e sem cortes, câmera seguindo e câmera livre, DPR 1 e 2. O original roda sem Worker e a versão otimizada cobre os dois modos.

## Desempenho da abertura

Cada linha usa três pares e duas tomadas da base otimizada `9bd8c4e` por par. A/A é a mediana das diferenças absolutas entre os dois controles, divididas pela média do respectivo par. O delta compara a candidata com essa média e usa a mediana dos três deltas. A coluna mostra também os tempos ou FPS medianos de cada lado.

| Perfil | Primeira apresentação | Pior intervalo em 3 s | FPS após Largar |
|---|---:|---:|---:|
| A, sem Worker | 0,78 → 0,65 s (−3,6% · A/A 4,6%) | 0,24 → 0,27 s (+4,4% · A/A 7,4%) | 15,3 → 18,0 FPS (+14,9% · A/A 13,0%) |
| A, com Worker | 0,98 → 0,82 s (−13,4% · A/A 18,7%) | 0,32 → 0,21 s (−33,2% · A/A 45,6%) | 27,3 → 27,7 FPS (−6,2% · A/A 14,7%) |
| B, sem Worker | 5,87 → 3,64 s (−38,0% · A/A 4,4%) | 1,69 → 0,74 s (−57,3% · A/A 9,2%) | 4,2 → 4,0 FPS (−4,0% · A/A 24,0%) |
| B, com Worker | 6,78 → 4,74 s (−33,5% · A/A 21,9%) | 2,01 → 0,63 s (−68,9% · A/A 18,9%) | 4,2 → 4,3 FPS (+8,3% · A/A 15,4%) |
| C, sem Worker | 8,21 → 4,72 s (−40,7% · A/A 7,3%) | 2,63 → 0,86 s (−67,3% · A/A 10,2%) | 2,7 → 3,0 FPS (0,0% · A/A 0,0%) |
| C, com Worker | 7,10 → 4,65 s (−36,5% · A/A 9,7%) | 2,14 → 0,78 s (−62,4% · A/A 2,4%) | 2,7 → 4,0 FPS (+60,0% · A/A 13,3%) |

A primeira apresentação e o pior intervalo se moveram dentro do A/A na RTX. Em software, o delta da primeira apresentação foi de −33,5% a −40,7% e o do pior intervalo foi de −57,3% a −68,9%. Os seis casos atenderam ao A/A para tempo de abertura, pior intervalo e FPS após Largar.

## FPS na Maratona e na Tudo Caro

O complemento usa Maratona sem cortes em DPR 1 e Tudo Caro com cortes em DPR 2, com e sem Worker. A janela nominal é de 4,5 s e pode se estender até o segundo corte. Na RTX, Maratona sem Worker indicou −0,8% com A/A de 0,7% na rodada curta. A repetição com janela de 9 s deu +4,0%, com A/A de 1,6%, e o recuo mediano não se repetiu.

O lançador do perfil B retornou erro de sintaxe depois que editei o mesmo arquivo que estava em execução. O processo de medição já tinha gravado 36 tomadas. Os quatro cenários têm três pares completos, cada um com base, candidata e A/A.


| Perfil | Cenário | Pares | Delta de FPS | A/A | Reteste de 9 s |
|---|---|---:|---:|---:|---:|
| A | `cima4-normal-dpr1-w0` | 3/3 | −0,8% | 0,7% | +4,0% · A/A 1,6% |
| A | `cima4-normal-dpr1-w1` | 3/3 | +1,3% | 2,7% | — |
| A | `tudo-caro-queda-dpr2-w0` | 3/3 | +7,9% | 10,3% | — |
| A | `tudo-caro-queda-dpr2-w1` | 3/3 | +28,7% | 17,0% | — |
| B | `cima4-normal-dpr1-w0` | 3/3 | +3,6% | 1,4% | — |
| B | `cima4-normal-dpr1-w1` | 3/3 | +0,8% | 11,1% | — |
| B | `tudo-caro-queda-dpr2-w0` | 3/3 | −1,4% | 9,5% | — |
| B | `tudo-caro-queda-dpr2-w1` | 3/3 | −3,7% | 22,4% | — |
| C | `cima4-normal-dpr1-w0` | 3/3 | +7,2% | 4,1% | — |
| C | `cima4-normal-dpr1-w1` | 3/3 | −1,0% | 13,2% | — |
| C | `tudo-caro-queda-dpr2-w0` | 3/3 | −4,2% | 19,0% | — |
| C | `tudo-caro-queda-dpr2-w1` | 3/3 | +2,2% | 4,9% | — |

Os 12 cenários completaram os três pares. Nenhum recuo acima do A/A se sustentou.

## Reprodução

A reprodução usa o checkout local do fork, com Chromium, Playwright e Xvfb instalados no surge. Os lançadores verificam a carga e o registro GUDE no início da unidade. As evidências incluem as assinaturas, os hashes RGBA, as tomadas pareadas e os números de quadro. [Roteiros](roteiros.tar.gz) · [Evidências](evidencias.tar.gz)

```bash
temp_f81=$(mktemp -d /tmp/gude-f81.XXXXXXXX)
git show aud/f81-abrir-testar:bancada/f81-abrir-testar/roteiros.tar.gz |
  tar -xz -C "$temp_f81"
bash "$temp_f81/preparar-f81.sh" "$temp_f81"

systemd-run --user --wait --collect --unit=gude-f81-repro --working-directory="$PWD" \
  --property="StandardOutput=append:$temp_f81/evidencias/suite.log" \
  bash "$temp_f81/unidade-f81.sh" repro cmd \
  bash "$temp_f81/suite-f81.sh" 0e88584 cb906ae \
  fisica r5-b r5-rtx f73-b f73-rtx ganho-a ganho-b ganho-c \
  editor-b editor-a pagina corrida-a corrida-b corrida-c

systemd-run --user --wait --collect --unit=gude-f81-repro-reteste --working-directory="$PWD" \
  bash "$temp_f81/unidade-f81.sh" repro-reteste cmd \
  bash "$temp_f81/retestar-corrida.sh" 0e88584

node "$temp_f81/resumir-f81.mjs" "$temp_f81/evidencias"
```

A saída bruta da F73 compara com os hashes gravados. Quando há uma abertura fora do conjunto gravado na RTX, a etapa seguinte reúne os controles ao vivo da v2.9 e repete a fita completa do caso. O resumo registra explicitamente as variantes confirmadas.
