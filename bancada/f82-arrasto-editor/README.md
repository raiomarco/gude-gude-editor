# F82 · O cache acelera o arrasto e fica na bancada

O cache de caminhos passou do A/A no FPS do arrasto em SwiftShader com CPU 4×. A bateria da primeira candidata encontrou duas diferenças de abertura na RTX herdadas de `0e88584`. O protótipo que adia a consulta do raster resolveu as duas na F73. Ainda faltam parte da R5, a página e os pares de corrida na mesma revisão. As branches de entrega ficam reservadas para uma candidata com a bateria completa.

A revisão parte da otimizada `0e88584`, sobre a v2.9 `a174470`. Durante o arrasto que já reaproveita a geometria, o editor guarda trechos contíguos de 64 pisos ou paredes e os reúne no caminho completo na mesma ordem. Uma troca de referência no trecho pede um novo caminho. A montagem já troca as referências quando mudam a posição, os parâmetros ou a largura herdada. O cache dura o gesto. O preenchimento dos pisos e o traço das paredes continuam usando um caminho composto por camada, na mesma posição na sequência de desenho.

## Protótipos locais

| Revisão | Base | SHA |
|---|---|---|
| `spike/f82-caminhos` | `0e88584` | `51c7a4b` |
| `spike/f82-pagina` | `cb906ae` | `372980d` |
| `spike/f82-abertura-sem-sonda` | `51c7a4b` | `fbe8957` |

O aplicativo acrescenta 31 linhas e remove 7 em `editor.js`. A página recebeu o mesmo diff por `git apply -3 --directory=otimizado`.

## Triagem do cache de caminhos

No piloto, tanto o cache de um `Path2D` por piso quanto o cache de trechos de pisos e paredes coincidiram com a v2.9 em 272/272 quadros por raster. Foram os mesmos gestos de editor em 1280 × 720, DPR 1 e 2, com custo de 2 e 9 ms. A triagem de desempenho usou três pares no perfil B.

| Candidata | Delta de FPS no arrasto · A/A | Delta de p95 no arrasto · A/A |
|---|---:|---:|
| `c54b621`, caminho por piso | +1,6% · 11,5% | 0,0% · 0,2% |
| `51c7a4b`, trechos de pisos e paredes | +26,6% · 12,1% | −16,7% · 22,3% |

O caminho por piso ficou dentro do A/A. Os trechos poupam também as chamadas que montam o caminho das paredes e ficaram para a validação completa. As tentativas anteriores de recortar a região do quadro ou copiar uma camada intermediária mudaram pixels na F62. O cache da F82 conserva todos os contornos e acrescenta os subcaminhos na ordem original.

## Máquina e roteiro

Chromium 159.0.8154.6 em janela X11/Xvfb com Canvas 2D e rasterização acelerados na RTX 4090 Laptop, ou ambos em software SwiftShader. O perfil A usa CPU 4× e Chromium nas CPUs 4–11. B e C usam software e Chromium nas CPUs 20–27, com CPU 4× e 6×. Node fica na CPU 28 e a conferência de física na CPU 18. Cada navegador tem escopo systemd com limite de 4 GiB. A unidade verifica o load1 e a fila do GUDE, registra seu PID e libera a vaga ao sair.

O roteiro da F81 fornece a pista mista da F79 com canais distintos entre os pares de portais, mantendo os 200 blocos. O editor recebe eventos de ponteiro e rodinha nos handlers normais. A fita de imagem usa 12 movimentos para cada arrasto, dois quadros de soltura por gesto, desfazer, 25 quadros de zoom e nove de deslocamento. Depois abre o Testar, visualiza Simples e 3D, larga, segue uma bolinha, desloca a câmera, aproxima nas bordas, recomeça e volta ao editor. Os dois tamanhos são 911 × 697 e 1280 × 720, ambos com DPR 1 e 2. O custo interno dos encontros e do preparo de ladrilhos é fixado em 2 e 9 ms. Os controles são duas tomadas separadas da v2.9. Uma divergência aciona pelo menos mais três controles. O Canvas de leitura recebe uma cópia 1:1 para preservar o raster do Canvas do editor.

As medições usam 1280 × 720, DPR 1 e relógio real. Cada tomada de editor tem 72 quadros do gesto. O zoom alterna 12 eventos de aproximação e 12 de recuo, três vezes. O FPS é calculado pelos intervalos de RAF e o p95 é o percentil 95 desses intervalos. A candidata fica entre dois controles em três pares. Para cada par, comparamos o resultado com a média dos dois controles. O A/A é a diferença absoluta entre os controles em relação à mesma média. A tabela apresenta as medianas dos três pares. A corrida usa os cenários da F81, Maratona sem cortes em DPR 1 e Tudo Caro com cortes em DPR 2, com e sem Worker.

## Editor com 200 peças

| Perfil | FPS no arrasto · delta · A/A | p95 no arrasto · delta · A/A | FPS no zoom · delta · A/A | p95 no zoom · delta · A/A |
|---|---:|---:|---:|---:|
| A | 49,54 → 51,33 · +4,94% · 14,96% | 33,4 → 33,3 ms · 0,0% · 66,14% | 60,00 → 60,00 · 0,0% · 0,0% | 16,75 → 16,80 ms · +0,30% · 0,60% |
| B | 22,21 → 23,03 · +13,93% · 4,55% | 58,4 → 50,1 ms · −14,38% · 22,25% | 19,40 → 20,38 · +2,73% · 9,09% | 116,7 → 100,0 ms · −14,31% · 0,0% |
| C | 11,81 → 13,15 · +6,50% · 15,08% | 108,4 → 116,6 ms · +5,82% · 15,31% | 13,31 → 12,91 · −3,04% · 2,14% | 158,4 → 166,7 ms · +5,24% · 10,48% |

Os deltas vêm dos pares. Os FPS e tempos absolutos são medianas apresentadas separadamente. O ganho de FPS no arrasto em B passou do A/A na triagem e na rodada oficial.

No perfil C, o FPS no zoom recuou 3,04% na primeira série, com A/A de 2,14%. O reteste com 144 quadros por tomada registrou 17,09 → 17,06 FPS (−0,20% · A/A 0,40%) e p95 de 133,35 → 133,30 ms (−0,04% · A/A 0,07%). [Reteste](evidencias/reteste-editor-c.jsonl.gz)

## Desempenho na corrida

A primeira série teve três pares por cenário. Os deltas de p95 usam os intervalos entre desenhos da corrida. Os retestes de 9 s na Tudo Caro com Worker usaram mais três pares por perfil. Nas tomadas com cortes, a janela pode se estender até ficarem registrados pelo menos dois cortes.

| Perfil | Cenário | Delta de FPS · A/A | Delta de p95 · A/A | Reteste de 9 s (FPS · p95) |
|---|---|---:|---:|---:|
| A | Maratona sem Worker | +0,29% · 5,38% | −4,62% · 2,95% | — |
| A | Maratona com Worker | 0,00% · 0,02% | −1,18% · 0,34% | — |
| A | Tudo Caro com cortes, sem Worker | −0,18% · 1,74% | +2,56% · 4,80% | — |
| A | Tudo Caro com cortes e Worker | −3,65% · 0,70% | +5,78% · 6,81% | +1,32% · A/A 8,74% / −5,23% · A/A 13,01% |
| B | Maratona sem Worker | −2,44% · 3,10% | +10,84% · 22,66% | — |
| B | Maratona com Worker | +0,05% · 1,29% | −3,47% · 7,31% | — |
| B | Tudo Caro com cortes, sem Worker | +2,97% · 1,82% | −4,00% · 3,61% | — |
| B | Tudo Caro com cortes e Worker | +3,60% · 2,52% | +9,98% · 0,99% | +0,39% · A/A 2,92% / −6,01% · A/A 3,73% |
| C | Maratona sem Worker | +0,05% · 6,40% | +14,63% · 33,51% | — |
| C | Maratona com Worker | −0,56% · 4,42% | −7,43% · 37,58% | — |
| C | Tudo Caro com cortes, sem Worker | +0,50% · 1,84% | −8,37% · 4,47% | — |
| C | Tudo Caro com cortes e Worker | −3,22% · 6,75% | +9,71% · 3,24% | +3,16% · A/A 5,83% / −20,73% · A/A 39,91% |

Os recuos acima do A/A na série curta deixaram de aparecer na série de 9 s. [Tomadas A](evidencias/ganho-corrida-a.jsonl.gz) · [B](evidencias/ganho-corrida-b.jsonl.gz) · [C](evidencias/ganho-corrida-c.jsonl.gz) · [Retestes A](evidencias/reteste-corrida-a.jsonl.gz) · [B](evidencias/reteste-f82-corrida-b.jsonl.gz) · [C](evidencias/reteste-f82-corrida-c.jsonl.gz)

## Física e RGBA do editor

A conferência usou as cinco referências `referencia-a174470*.json` de `bancada-2.9`. Os 44 casos passaram, incluindo as pistas de estresse, as quedas e o par botão e porta. [Assinaturas](evidencias/fisica.log)

| Fluxo | SwiftShader | RTX |
|---|---:|---:|
| Abrir o editor | 32/32 | 32/32 |
| Arrastar uma peça e soltar | 224/224 | 224/224 |
| Arrastar um grupo e soltar | 224/224 | 224/224 |
| Desfazer | 64/64 | 64/64 |
| Rodinha | 400/400 | 400/400 |
| Deslocamento | 144/144 | 144/144 |
| Testar em carregamento no Simples | 16/16 | 16/16 |
| Primeiro quadro e abertura em 3D | 976/976 | 976/976 |
| Seguir uma bolinha | 192/192 | 192/192 |
| Deslocar e aproximar nas bordas do Testar | 256/256 | 256/256 |
| Recomeçar e voltar ao editor | 64/64 | 64/64 |
| **Total** | **2.592/2.592** | **2.592/2.592** |

São 1.296 quadros por modo de Worker em cada raster. Os controles do editor foram estáveis em todos esses quadros. [SwiftShader](evidencias/editor-f82-b.jsonl.gz) · [RTX](evidencias/editor-f82-a.jsonl.gz)

## R5, página e matriz F73

A R5 confirmou 1.080/1.080 quadros em cada raster. A página confirmou 512/512 por raster, com posições iguais nos iframes do original e da otimizada. As tomadas da página passaram por Simples e 3D, DPR 1 e 2, com e sem cortes, câmera seguindo e câmera livre. [R5 em SwiftShader, DPR 1](evidencias/r5-b-1.jsonl.gz) · [DPR 2](evidencias/r5-b-2.jsonl.gz) · [R5 na RTX, DPR 1](evidencias/r5-rtx-1.jsonl.gz) · [DPR 2](evidencias/r5-rtx-2.jsonl.gz) · [Página SwiftShader](evidencias/iframes-b.jsonl.gz) · [RTX](evidencias/iframes-rtx.jsonl.gz)

A F73 usou os arquivos `f73-app-{b,rtx}.jsonl.gz` da auditoria `c31d9cb`, com Maratona e Tudo Caro, com e sem cortes, em cinco tamanhos e DPR 1 e 2. Os hashes da imagem, da assinatura e das poses bateram quadro a quadro em toda a fita 3D.

| Raster | Modo | Abertura em Simples | Quadros 3D |
|---|---|---:|---:|
| SwiftShader | Sem Worker | 40/40 | 3.300/3.300 |
| SwiftShader | Com Worker | 40/40 | 3.300/3.300 |
| RTX | Sem Worker | 38/40 | 3.300/3.300 |
| RTX | Com Worker | 40/40 | 3.300/3.300 |

Os dois desvios foram na primeira abertura da Tudo Caro sem cortes e sem Worker. Todos os 75 quadros 3D seguintes de cada tomada bateram. Os mesmos hashes divergentes apareceram em `0e88584`, antes da F82. A v2.9 original repetiu o hash da referência em 600/600 tomadas de cada caso. O critério da bancada exige reproduzir na original a variante vista na candidata. [F73 SwiftShader sem Worker](evidencias/f73-b-w0.jsonl.gz) · [Com Worker](evidencias/f73-b-w1.jsonl.gz) · [F73 RTX sem Worker](evidencias/f73-rtx-w0.jsonl.gz) · [Com Worker](evidencias/f73-rtx-w1.jsonl.gz) · [Repetições](evidencias/reteste-aberturas.jsonl.gz)

| Abertura na RTX | Hash divergente | Ocorrências de 540 em `0e88584` | Ocorrências de 600 em `a174470` |
|---|---|---:|---:|
| 1280 × 720, DPR 1 | `3ae92995ede48a14d6d0839293aa7e3d12fb1306cdb1318e6c5e0b007baa98df` | 10 | 0 |
| 911 × 697, DPR 2 | `06fc2e395c2a7d99c7704c5c983f9e24ceca7a75c639db868d77dbb30711c251` | 15 | 0 |

## Sonda da abertura herdada

As capturas dos dois hashes e dos dois quadros de referência em `0e88584` reproduziram as diferenças. Em DPR 1 foram 878 pixels. Em DPR 2 foram 970 pixels. A maior diferença foi uma unidade em um canal, nos dois tamanhos. A posição da câmera foi igual. [Comparação dos pixels](evidencias/diferencas-rgba.jsonl)

A sonda removeu chamadas de `usaRasterDeCobertura` no roteiro, em etapas. No DPR 1, omitir só a primeira chamada ainda permite que o desenho consulte o raster antes do traço das paredes. Suprimir as consultas do carregamento inteiro fez os dois tamanhos repetirem o hash da v2.9 em todas as tomadas. A comparação foi feita sobre `0e88584` depois de corrigir a seleção da revisão base do roteiro de diagnóstico, que era fixada em `a174470`.

| Sonda na RTX | 1280 × 720, DPR 1 · desvios | 911 × 697, DPR 2 · desvios |
|---|---:|---:|
| Controle da sonda da primeira chamada | 1/200 | 3/200 |
| Suprime só a primeira consulta | 6/200 | 0/200 |
| Controle da sonda de todas as chamadas | 3/200 | 2/200 |
| Suprime todas as consultas durante o Simples | 0/200 | 0/200 |

[Primeira chamada, DPR 1](evidencias/sonda-otimizada-1280x720.jsonl.gz) · [DPR 2](evidencias/sonda-otimizada-911x697.jsonl.gz) · [Todas as chamadas, DPR 1](evidencias/sonda-sem-raster-1280x720.jsonl.gz) · [DPR 2](evidencias/sonda-sem-raster-911x697.jsonl.gz)

## Adiar a consulta do raster passou na F73

O protótipo `fbe8957` mantém o cache de caminhos da F82 e adia a consulta do raster até a simulação sair do carregamento. São duas inserções e três remoções em `externo.js`. A F73 completa dessa revisão passou em **3.300/3.300 quadros 3D e 40/40 aberturas em Simples por raster e modo de Worker**. A assinatura e as poses gravadas também coincidiram em todos os quadros 3D. [SwiftShader sem Worker](evidencias/adiar/f73-b-w0.jsonl.gz) · [Com Worker](evidencias/adiar/f73-b-w1.jsonl.gz) · [RTX sem Worker](evidencias/adiar/f73-rtx-w0.jsonl.gz) · [Com Worker](evidencias/adiar/f73-rtx-w1.jsonl.gz)

O fluxo de editor dessa revisão passou em **1.296/1.296 quadros por raster** em 1280 × 720, com DPR 1 e 2, dois custos internos e os dois modos de Worker. São 8 tomadas de 162 quadros, com abertura, arrasto de peça e grupo, soltura, desfazer, zoom, deslocamento e Testar. [Editor SwiftShader](evidencias/adiar/adiar-editor-b.jsonl.gz) · [Editor RTX](evidencias/adiar/adiar-editor-a.jsonl.gz)

A R5 em SwiftShader registrou 948 quadros iguais dos 1.080 previstos. DPR 1 completou 540/540. DPR 2 chegou a 408/540 quando a unidade atingiu o limite de execução. As tomadas concluídas também tiveram estado idêntico e controles estáveis. [DPR 1](evidencias/adiar/r5-b-1.jsonl.gz) · [DPR 2 parcial](evidencias/adiar/r5-b-2.jsonl.gz) · [Unidade](evidencias/adiar/adiar-r5-b.log)

## Próximos ensaios

1. Completar a validação do `fbe8957` nos 132 quadros restantes da R5 em SwiftShader, na R5 da RTX, na página e na corrida pareada. É o primeiro caminho porque a F73 já passou nos dois rasters e a mudança fica restrita ao carregamento.
2. Se o carregamento em software perder desempenho, mover a consulta para depois da primeira apresentação do Simples e conferir o próximo quadro 3D. O piloto mostrou que pular só a primeira chamada ainda deixa a consulta do traço das paredes em DPR 1.
3. Para o zoom, guardar a camada da escala anterior na mesma pista, com limite de dois tamanhos. Medir o vai e volta da rodinha separadamente para verificar a economia de reconstruções e o custo de memória.

## Reprodução

O checkout precisa ter os objetos Git das bancadas anteriores, Chromium, Playwright e Xvfb disponíveis. A preparação extrai os roteiros da F81 e aplica as mudanças da F82. A unidade grava uma linha JSON por tomada e pode ser acompanhada no arquivo `oficial.log`.

```bash
pasta_f82=$(mktemp -d /tmp/gude-f82.XXXXXXXX)
bash bancada/f82-arrasto-editor/roteiros/preparar.sh "$pasta_f82"
F82_MAX_SEC=8400 "$pasta_f82/lancar.sh" oficial bash "$pasta_f82/oficial.sh" 51c7a4b 372980d
until ! systemctl --user is-active --quiet gude-f82-oficial.service; do sleep 10; done
F82_MAX_SEC=1800 "$pasta_f82/lancar.sh" retestes bash "$pasta_f82/retestar.sh" 51c7a4b
until ! systemctl --user is-active --quiet gude-f82-retestes.service; do sleep 10; done
F82_MAX_SEC=1800 "$pasta_f82/lancar.sh" diagnostico bash "$pasta_f82/diagnostico.sh" 51c7a4b
until ! systemctl --user is-active --quiet gude-f82-diagnostico.service; do sleep 10; done
node "$pasta_f82/preparar-captura.mjs" "$pasta_f82/f81"
F82_MAX_SEC=900 "$pasta_f82/lancar.sh" sem-raster bash "$pasta_f82/sondar-sem-raster.sh"
until ! systemctl --user is-active --quiet gude-f82-sem-raster.service; do sleep 10; done
F82_MAX_SEC=600 "$pasta_f82/lancar.sh" capturas bash "$pasta_f82/capturar-aberturas.sh"
until ! systemctl --user is-active --quiet gude-f82-capturas.service; do sleep 10; done
node "$pasta_f82/conferir-provas.mjs" "$pasta_f82/f81/evidencias" "$pasta_f82/f81"
node "$pasta_f82/resumir-f82.mjs" "$pasta_f82"/f81/evidencias/ganho-*.jsonl
```

Para repetir a F73 e o editor do protótipo que adia a consulta, prepare outra pasta e passe `fbe8957` para `rodar-adiar.sh` dentro de uma unidade F82. Na rodada observada, a unidade de 25 minutos alcançou o limite durante o editor e o roteiro foi retomado em uma segunda unidade.
