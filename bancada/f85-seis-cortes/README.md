# F85 — o roteiro de seis cortes comparava câmeras diferentes

A bisseção localizou a primeira divergência em `0bc31df` após um reparo de sintaxe feito apenas no servidor do ensaio. `3496260` passou e `0da28b7`, o primeiro commit seguinte que o Chromium conseguia executar sem o reparo, repetiu os mesmos 51 desvios. A causa da divergência visual é a troca de câmera feita pelo gancho da F84. A correção entra no roteiro e os builds sob prova são a otimizada `fbe8957` e a página `6f3d86e`.

## Bisseção e câmera efetiva

O recorte compara do índice 40 até o 93º quadro (índice 92), com o histórico anterior preservado. Usei RTX, 2 ms e Worker desligado, na Tudo Caro em DPR 1 e na Maratona em DPR 2. Os commits de `0bc31df` a `a650a58` declaram `vez` duas vezes no mesmo escopo de `recomecar`. Para medir esses pontos, a cópia de `externo.js` servida no ensaio omite só a segunda declaração. O erro e a bisseção sem esse ajuste também ficam registrados. [Bisseção](evidencias/bissecao.jsonl) · [Sintaxe dos 33 commits](evidencias/sintaxe.tsv) · [Tomadas originais sem reparo](evidencias/bissect-bruto-16.jsonl.gz)

`0bc31df` separou o desenho do Testar em `pintarQuadroDoTeste(sim, agora, cam, modo)`. O gancho antigo da F84 escrevia a câmera de acompanhamento em `teste.cam` na v2.9 e no argumento local `cam` na otimizada. Ao parar de injetar o acompanhamento, a primeira versão conservava a última posição e a segunda retomava a visão geral. O gancho registrava `camaraFinal` dos dois lados, o que ocultava a diferença na câmera efetivamente desenhada. O caminho síncrono de `0bc31df` continuou passando `teste.cam` à função extraída e a diferença apareceu mesmo com o Worker desligado.

| Caso | Zoom real da v2.9 no quadro 48 | Zoom real da otimizada no quadro 48 | Quadros RGBA diferentes |
|---|---:|---:|---:|
| Maratona, DPR 2 | 0,370039 | 0,012407 | 6 |
| Tudo Caro, DPR 1 | 0,370039 | 0,024971 | 45 |

A captura do argumento entregue a `desenharQuadro` encontrou diferença de câmera apenas no quadro 48. Os enquadramentos seguintes coincidiram e o desvio RGBA ainda apareceu em quadros posteriores. Congelar a última câmera pintada antes de desligar o acompanhamento zerou o desvio. Uma segunda tomada manteve a transição original e refez apenas no gancho a atribuição a `teste.cam` durante o acompanhamento. Também zerou os desvios. Os dois ensaios rodaram a árvore `fbe8957` intacta. [Câmera capturada](evidencias/resumo-camera.jsonl) · [Tomadas brutas](evidencias/camera-bruta-rtx-w0-2.jsonl.gz) · [Câmera congelada](evidencias/camera-congelada-rtx-w0-2.jsonl.gz) · [Atribuição antiga no gancho](evidencias/camera-gancho-antigo-rtx-w0-2.jsonl.gz)

## Roteiro reutilizável

O roteiro fixa a câmera antes de desenhar o primeiro quadro parado. A captura guarda a câmera que `desenharQuadro` recebeu e a comparação exige as mesmas coordenadas e zoom em todo quadro. Isso detecta uma entrada desigual mesmo quando a câmera que aparece nos metadados do roteiro parece igual.

```bash
pasta_f85=$(mktemp -d /tmp/gude-f85.XXXXXX)
bash bancada/f85-seis-cortes/roteiros/preparar.sh "$pasta_f85"
prova="$pasta_f85/prova"
F85_MAX_SEC=8100 "$prova/lancar-f85.sh" provas \
  bash "$prova/provas-f85.sh" fbe8957 6f3d86e
until ! systemctl --user is-active --quiet gude-f85-provas.service; do sleep 5; done
node "$prova/conferir-f84.mjs" "$prova/f81/evidencias" "$prova/f81" fbe8957 6f3d86e
node "$prova/conferir-camera-f85.mjs" "$prova/f81/evidencias" --pagina
```

No mesmo preparo, `bash "$prova/localizar-f85.sh"` refaz a bisseção. `bash "$prova/confirmar-camera-f85.sh"` refaz as tomadas de câmera.

A bateria de seis cortes integra esse roteiro de prova. Cada execução usa um raster e custo por vez, com Maratona e Tudo Caro, DPR 1 e 2, com e sem Worker. Os primeiros três cortes seguem uma bolinha próxima ao piso, os outros três usam a câmera parada. Cada corte tem início, meio e fim do tremor e quadros após a queda.

Para rodar só os seis cortes, depois do preparo acima, passe a revisão a comparar com `a174470`.

```bash
F85_MAX_SEC=3600 "$prova/lancar-f85.sh" seis-cortes \
  bash "$prova/prova-extra-f85.sh" fbe8957
until ! systemctl --user is-active --quiet gude-f85-seis-cortes.service; do sleep 5; done
node "$prova/conferir-camera-f85.mjs" "$prova/f81/evidencias"
```

## Provas da versão publicada

A física de `fbe8957` reproduziu **44 de 44** assinaturas da v2.9 na CPU 18 com `conferir.mjs` e as cinco referências de `origin/bancada-2.9`. [Log da física](evidencias/fisica.log)

Os seis cortes passaram com **1.488 de 1.488 quadros e 16 de 16 aberturas iguais por raster**, na RTX e no SwiftShader. Cada raster cobre 96 cortes. O A/A da v2.9 foi estável e todos os quadros comparados também tiveram a mesma câmera efetiva, as mesmas poses e a mesma assinatura de física. A série com Worker comparou contra a v2.9 do mesmo raster, DPR e custo. [Conferência câmera a câmera](evidencias/conferencia-camera.jsonl)

A F73 passou com **3.300 de 3.300 quadros e 40 de 40 aberturas em cada combinação de raster e modo do Worker**. Foram cinco tamanhos, DPR 1 e 2, e custo alternando deterministicamente entre 2 e 9 ms. Comparei cada hash e cada abertura com as variantes de `a174470` registradas em `origin/aud/otimizado-2.9`. [RTX sem Worker](evidencias/f73-rtx-w0.jsonl.gz) · [RTX com Worker](evidencias/f73-rtx-w1.jsonl.gz) · [SwiftShader sem Worker](evidencias/f73-b-w0.jsonl.gz) · [SwiftShader com Worker](evidencias/f73-b-w1.jsonl.gz)

O fluxo do editor passou com **1.296 de 1.296 quadros por raster**, em oito tomadas por raster nos dois DPRs, modos do Worker e custos. [RTX](evidencias/editor-f82-a.jsonl.gz) · [SwiftShader](evidencias/editor-f82-b.jsonl.gz)

A página lado a lado de `6f3d86e` passou com **1.024 de 1.024 quadros por raster**, 512 a 2 ms e 512 a 9 ms, nos dois DPRs e modos do Worker. O recorte da bisseção servido diretamente de `otimizado/` também passou com **186 de 186 quadros por raster**, nas duas pistas a 2 ms e sem Worker. Essa segunda prova aplica o roteiro corrigido aos mesmos 93 quadros completos de cada pista, com a câmera efetiva conferida quadro a quadro. [Página a 2 ms na RTX](evidencias/iframes-rtx.jsonl.gz) · [Página a 2 ms no SwiftShader](evidencias/iframes-b.jsonl.gz) · [Página a 9 ms na RTX](evidencias/iframes-rtx-9.jsonl.gz) · [Página a 9 ms no SwiftShader](evidencias/iframes-b-9.jsonl.gz) · [Conferência do recorte](evidencias/conferencia-camera.jsonl)

A R5 passou com **1.080 de 1.080 quadros por raster**, 540 por DPR. Os 84 casos reproduziram a referência da v2.9. A conferência final passou nas 21 verificações de física e imagem. [Resumo por fluxo](evidencias/resumo-imagem.jsonl) · [Conferência final](evidencias/conferencia.jsonl) · [Log das etapas](evidencias/etapas-provas.log)

## Custo em execução

O custo da correção no jogo é zero, pois a mudança é toda na bancada. O ensaio serviu `fbe8957` sob os três rótulos de cada par, com três pares e A/A nos perfis A e B. Mediu a fita inteira de 24 quadros, a janela de quadros ao redor do corte na fita e a janela da corrida em tempo real. As duas pistas usaram Worker, com DPR 1 na Maratona e DPR 2 na Tudo Caro.

Cada célula mostra a mediana da variação percentual do tempo por quadro e a mediana do A/A. As janelas em tempo real tiveram de quatro a seis cortes por tomada no perfil A e de dois a quatro no B.

| Perfil | Pista | Fita inteira Δ / A/A | Queda na fita Δ / A/A | Janela em tempo real Δ / A/A |
|---|---|---:|---:|---:|
| A | Maratona | +6,23% / 3,45% | +0,72% / 3,51% | +11,61% / 49,07% |
| A | Tudo Caro | −3,61% / 5,49% | −3,86% / 2,43% | −11,52% / 39,46% |
| B | Maratona | +0,85% / 0,14% | +2,69% / 1,90% | +2,84% / 22,26% |
| B | Tudo Caro | +1,00% / 1,25% | +1,52% / 0,42% | −21,61% / 8,77% |

As execuções do mesmo código apresentaram variação acima do A/A em alguns cenários. O resumo preserva os três pares, inclusive esses valores e as métricas de FPS e p95. [Pares e medianas](evidencias/resumo-custo.jsonl) · [Log da medição](evidencias/etapas-custo.log) · [Unidades](evidencias/unidades.log)
