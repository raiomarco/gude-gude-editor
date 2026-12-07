# F72 · Recortar o borrado reduz o custo do Testar 3D com queda

Com queda, a candidata reduziu o tempo por quadro na fita de **52,8% a 59,2%**. Em janela, a Maratona ganhou **45,2% de FPS em B e 56,1% em C**. A Tudo Caro ganhou **18,6% em C** e ficou dentro do A/A em B. O ajuste está no ramo local `fix/otimizado-3d-camera`, em `2e26feb`.

Bancada de 07/12/2026 no surge. Base `2fce95f`, com `?worker=1`, 1.000 bolinhas, Chromium 159.0.8154.6 em janela X11 e DPR 1 a 1.280 × 720. Os cortes foram aplicados pelo Worker a blocos próximos da posição inicial da câmera. A câmera acompanha a bolinha viva mais adiantada na projeção do caminho da pista, com zoom de 0,28 a 0,70.

## Perfil B e atribuição de custo

A CPU do renderizador, da composição e do raster é o denominador dos percentuais. O Worker roda em paralelo. Os eventos da categoria Skia incluem partes do `Commit` e da emissão de comandos. A categoria não tem eventos separados para o custo inteiro do `drawImage()`. As marcas em volta das chamadas delimitam o trabalho síncrono que elas provocam.

| Medida | Maratona | Maratona, com queda | Tudo Caro | Tudo Caro, com queda |
| --- | ---: | ---: | ---: | ---: |
| Tempo de parede por quadro | 124,91 ms | 543,21 ms | 146,69 ms | 458,59 ms |
| Quadros completos no trace | 71 | 19 | 61 | 20 |
| Posições distintas da câmera | 72 | 20 | 62 | 21 |
| Eventos da categoria Skia | 17,9% | 10,7% | 18,0% | 10,2% |
| Etapa das bolinhas | 43,1% | 14,2% | 41,7% | 17,2% |
| Ladrilhos | 31,5% | 17,5% | 7,2% | 6,8% |
| Sombra da plataforma e bolinhas por trás | 0,1% | 56,4% | 19,8% | 63,1% |
| CPU do Worker por quadro | 26,49 ms | 83,56 ms | 44,05 ms | 119,18 ms |

[Resumo](evidencias/perfil-b-inicial-resumo.jsonl) · [Quadros](evidencias/perfil-b-inicial.jsonl.gz) · [Maratona](evidencias/trace-cima4-normal-1.json.gz) · [Maratona com queda](evidencias/trace-cima4-queda-1.json.gz) · [Tudo Caro](evidencias/trace-tudo-caro-normal-1.json.gz) · [Tudo Caro com queda](evidencias/trace-tudo-caro-queda-1.json.gz)

Nos casos com queda, os três maiores picos da etapa da sombra ficaram entre 1,59 e 2,09 s na Maratona e entre 1,38 e 1,61 s na Tudo Caro. Nos quadros seguintes, o mesmo trecho ficou abaixo de 1 ms na Maratona e de 44 ms na Tudo Caro.

As sondas reaplicam a mesma fita de física do Worker, com 24 quadros medidos, relógio de desenho de 100 ms por quadro e duas tomadas da base. Cada linha retira só os comandos indicados. A leitura de um pixel sincroniza o Canvas. Nessa leitura, a cópia da sombra também força o borrado pendente, por isso as economias se sobrepõem.

| Comando removido | Maratona | Maratona, com queda | Tudo Caro | Tudo Caro, com queda |
| --- | ---: | ---: | ---: | ---: |
| Desenhos da skin e da luz no atlas | **41,6%** | **20,7%** | **37,8%** | 14,5% |
| Borrado que apaga a sombra de um bloco | −2,2% | **53,8%** | −1,0% | **58,7%** |
| Cópia da sombra da plataforma para a tela | 11,5% | **60,7%** | 12,0% | **62,4%** |
| Rampa das paredes nos ladrilhos | 0,6% | 5,3% | 2,2% | −2,6% |
| Pintura da plataforma nos ladrilhos novos | 6,5% | 6,5% | 7,1% | 2,4% |
| Diferença A/A | 0,05% | 6,62% | 0,86% | 0,45% |

A cadência inicial de 16,67 ms atravessava menos tamanhos de atlas. Nela, retirá-lo cortou 11,7% e 14,0% sem queda. O passo fixo de 100 ms aproxima a velocidade de zoom por quadro da rotina observada em janela no perfil B. [Sondas](evidencias/sondas.jsonl.gz) · [Resumo](evidencias/sondas-resumo.jsonl) · [Cadência inicial](evidencias/sonda-atlas-cadencia-inicial.jsonl)

## Protótipos

1. **Pintar só as células do atlas de bolinhas pedidas pelo quadro** (`f870744`). Preserva as posições e a ordem dos desenhos que atingem cada região, com um recorte inteiro por célula. Na prova inicial em software a 1.280 × 720, DPR 1, o protótipo com esse atlas e o recorte do borrado mudou 112 de 300 quadros. A Maratona sem queda divergiu em 26 de 75 quadros, o que isola o atlas nessa tomada.
2. **Reduzir o retângulo de origem na cópia da sombra para a tela** (`8d83d06`). Conserva o fator de escala em coordenadas de mundo, com quatro pixels de folga de cada lado na origem. Somado ao atlas parcial, mudou 253 de 300 quadros. Na Maratona sem queda, acrescentou pelo menos 41 quadros divergentes ao ensaio anterior.
3. **Reduzir a área do borrado que apaga a sombra no corte de um bloco.** A foto, os comandos de preenchimento e traço, a escala, o filtro e a ordem de composição ficam iguais. O recorte na camada da sombra começa em `(0, 0)` e termina após a caixa do bloco, com folga para o traço e para seis vezes o raio do borrado. Usa a assinatura do raster de software da F70b. O caminho integral atende à RTX, onde esse recorte já mostrou diferenças na F44.

O A/A da v2.7 e a base repetiram os 300 quadros do ensaio inicial. Os protótipos repetiram a física da v2.7. [Saída por quadro](evidencias/prova-prototipos.jsonl.gz)

## Matriz de prova

A matriz cruza as duas pistas, presença ou ausência de corte, DPR 1 e 2 e cinco tamanhos em pixels CSS, de 320 × 239 a 1.920 × 1.080. Cada configuração compara o SHA-256 do RGBA inteiro, assinatura, poses, eventos de queda, placar e câmera com a v2.7 (`0741412`). Usa o Testar 3D da aplicação, com física na página para a v2.7 e no Worker para as outras versões.

O relógio congela os limites da física por quadro e cobre 2 e 9 ms na decisão sobre pintar novos ladrilhos. A sequência passa pela largada, 48 quadros seguindo a corrida, 12 com a câmera parada e a corrida em curso, e 12 enquadramentos de turbos. Com queda, inclui tremor, quatro cortes, pelo menos um bloco ocupado e 15 quadros extras seguindo a corrida para observar as bolinhas caindo. O quadro de carregamento é comparado à parte, depois do A/A da v2.7.

Em software, a candidata repetiu **3.300 quadros em 40 casos**, além dos 40 quadros de carregamento. O A/A e o controle também repetiram o RGBA e a física da v2.7. A última retomada acrescentou os três casos de Tudo Caro em 1.920 × 1.080 que faltavam. [Prova em software](evidencias/prova-software.jsonl.gz) · [Resumo](evidencias/prova-software-resumo.jsonl)

Na RTX 4090 Laptop, com canvas 2D e raster acelerados, os outros **3.300 quadros 3D em 40 casos** repetiram a v2.7, inclusive após os cortes e com a câmera parada. A matriz de corrida foi coletada com `5d43e77`. A revisão `d9ba69e` altera só a fase anterior à disponibilidade da física. [Prova na RTX](evidencias/prova-rtx.jsonl.gz) · [Resumo](evidencias/prova-rtx-resumo.jsonl)

Na primeira série da RTX, o controle `2fce95f` produziu um segundo hash no carregamento da Tudo Caro, a 1.920 × 1.080 e DPR 1. A repetição de 24 aberturas reproduziu o hash em 2/24 tomadas de `2fce95f` e 2/24 de `5d43e77`, com 24/24 hashes da v2.7 iguais. A primeira pintura ainda passa pelo Simples. A sonda de raster devolveu `false` tanto no hash alternativo quanto no esperado. O hash alternativo apareceu em 2/24 quando a leitura caiu entre os comandos do quadro e em 0/24 quando a leitura foi antecipada ou omitida. [Primeira série](evidencias/prova-rtx-primeira-serie.jsonl.gz) · [Repetições](evidencias/aberturas-rtx.jsonl.gz) · [Isolamento](evidencias/isolar-abertura-rtx.jsonl.gz)

A revisão `d9ba69e` consulta a sonda antes de pintar o carregamento. O primeiro quadro repetiu a v2.7 nas 20 combinações distintas de pista, tamanho e DPR de cada raster, e em 24/24 repetições extras da configuração que divergia na RTX. O carregamento antecede a configuração da agenda de queda. [Aberturas em software](evidencias/abertura-final-b.jsonl.gz) · [Aberturas na RTX](evidencias/abertura-final-rtx.jsonl.gz) · [24 repetições](evidencias/abertura-final-rtx-repeticao.jsonl.gz)

A física coincidiu nos 6.600 quadros da matriz do Testar. A conferência complementar em Node repetiu os **24 casos que terminou** contra as referências históricas, antes de ser encerrada no limite do spike. [Node, série parcial](evidencias/fisica-parcial.log)

## Desempenho contra `2fce95f`

Os ensaios usam o perfil B a 4×, o C a 6×, `?worker=1`, 1.000 bolinhas, DPR 1 e 1.280 × 720. Cada ganho é a mediana de cinco comparações pareadas contra a média dos dois controles do par. O A/A máximo é a maior diferença relativa entre controles de um par. Na fita, a redução de tempo é um ganho. Em janela, mais FPS ou um intervalo p95 menor é um ganho.

A fita cronometrada tem 18 quadros por tomada e dois cortes nos casos com queda. O estado da física, a câmera e o relógio são reaplicados em todos os lados. O cronômetro inclui a leitura de um pixel que sincroniza o Canvas. No C, a montagem e a liberação do grupo de canvases ocorrem fora do intervalo cronometrado e fora da desaceleração. Os quadros de aquecimento de cada tomada passam a 6×. A rodada descartada antes dos cinco pares toca três quadros adicionais depois desse aquecimento.

Na janela, a tomada roda por pelo menos 6,2 s após a largada. Os casos com queda aguardam dois cortes. Os cortes entram por passo de física, então uma tomada mais rápida pode processar mais cortes no intervalo. O perfil B reinicia os dois controles em cada par. Na janela C, seis tomadas da base intercalam as cinco da candidata e formam os cinco A/A adjacentes. A mesma tomada de controle serve de fechamento de um par e de abertura do próximo.

### Fita. Tempo por quadro

| Perfil | Pista | Base → candidata (ms) | Ganho mediano | A/A máx. | Pares melhores |
| --- | --- | ---: | ---: | ---: | ---: |
| B | Maratona | 105,55 → 105,19 | −0,1% | 2,3% | 2/5 |
| B | Maratona, com queda | 296,62 → 126,42 | **+57,4%** | 4,4% | 5/5 |
| B | Tudo Caro | 170,27 → 170,47 | −0,1% | 2,6% | 1/5 |
| B | Tudo Caro, com queda | 336,03 → 157,52 | **+52,8%** | 4,7% | 5/5 |
| C | Maratona | 162,30 → 163,78 | −0,2% | 8,2% | 2/5 |
| C | Maratona, com queda | 409,43 → 165,49 | **+59,2%** | 20,3% | 5/5 |
| C | Tudo Caro | 196,84 → 196,05 | −0,5% | 2,7% | 2/5 |
| C | Tudo Caro, com queda | 453,96 → 201,54 | **+54,7%** | 1,7% | 5/5 |

### Janela. Quadros por segundo

| Perfil | Pista | Base → candidata (FPS) | Ganho mediano | A/A máx. | Pares melhores |
| --- | --- | ---: | ---: | ---: | ---: |
| B | Maratona | 6,74 → 6,77 | +8,6% | 35,3% | 4/5 |
| B | Maratona, com queda | 2,51 → 3,55 | **+45,2%** | 13,2% | 5/5 |
| B | Tudo Caro | 4,56 → 4,72 | +3,1% | 11,3% | 3/5 |
| B | Tudo Caro, com queda | 2,35 → 2,74 | +10,6% | 23,2% | 5/5 |
| C | Maratona | 4,46 → 4,29 | −0,7% | 16,2% | 2/5 |
| C | Maratona, com queda | 1,44 → 2,29 | **+56,1%** | 12,8% | 5/5 |
| C | Tudo Caro | 4,19 → 4,40 | +5,5% | 8,5% | 3/5 |
| C | Tudo Caro, com queda | 1,58 → 1,87 | **+18,6%** | 14,1% | 4/5 |

### Janela. p95 do intervalo entre quadros

| Perfil | Pista | Base → candidata (ms) | Ganho mediano | A/A máx. | Pares melhores |
| --- | --- | ---: | ---: | ---: | ---: |
| B | Maratona | 226,05 → 207,50 | +16,1% | 62,2% | 3/5 |
| B | Maratona, com queda | 2077,85 → 1127,70 | **+44,0%** | 13,4% | 5/5 |
| B | Tudo Caro | 298,30 → 259,20 | +18,9% | 21,0% | 4/5 |
| B | Tudo Caro, com queda | 2307,05 → 1778,30 | +23,6% | 30,3% | 5/5 |
| C | Maratona | 329,50 → 286,50 | +10,0% | 41,3% | 5/5 |
| C | Maratona, com queda | 3107,65 → 1758,20 | **+43,8%** | 15,4% | 5/5 |
| C | Tudo Caro | 300,40 → 278,70 | +5,6% | 23,9% | 4/5 |
| C | Tudo Caro, com queda | 3102,40 → 2508,60 | **+24,3%** | 7,4% | 4/5 |

[Fita B](evidencias/fita-b.jsonl.gz) · [Fita C](evidencias/fita-c.jsonl.gz) · [Janela B](evidencias/janela-b.jsonl.gz) · [Janela C](evidencias/janela-c.jsonl.gz)

O negrito indica ganhos acima do A/A máximo. Em janela, a melhora da Tudo Caro com queda no perfil B apareceu nos cinco pares, com medianas de FPS e p95 ainda dentro do A/A. Os cenários sem cortes ficaram dentro do A/A em todos os ensaios.

O commit `2e26feb` tem a mesma árvore de aplicação de `d9ba69e` e parte de `2fce95f`. O ramo de pesquisa conserva as sondas, os protótipos e a bancada.

## Como reproduzir

`executar.sh` registra o PID na fila de carga, verifica `load1 ≤ 60` e trava outra unidade pesada do GUDE. O Node usa a CPU 28. O Chromium roda em escopo de 4 GiB, CPUs 20–27 em software (B a 4× e C a 6×) ou CPUs 4–11 na RTX. A janela X11 roda no Xvfb. Os ensaios abrem as versões por SHA e barram requisições externas.

```bash
tmp_f72=$(mktemp -d /tmp/gude-f72-repetir.XXXXXXXX)
ref_f72=d9ba69e
systemd-run --user --wait --collect --unit=gude-f72-repetir-perfil \
  --working-directory="$PWD" --setenv=F72_SKIA=1 --setenv=F72_MS=9000 \
  --property="StandardOutput=append:$tmp_f72/perfil-b.jsonl" \
  /usr/bin/bash bancada/3d-camera/executar.sh perfil b "$tmp_f72" "$ref_f72"
systemd-run --user --wait --collect --unit=gude-f72-repetir-sondas \
  --working-directory="$PWD" --setenv=F72_PARES=1 \
  --setenv=F72_SONDAS=atlas,borrado-queda,sombra-plataforma,rampa,plataforma \
  --property="StandardOutput=append:$tmp_f72/sondas.jsonl" \
  /usr/bin/bash bancada/3d-camera/executar.sh fita b "$tmp_f72" 2fce95f
for perfil_f72 in b rtx; do
  systemd-run --user --wait --collect --unit="gude-f72-repetir-prova-$perfil_f72" \
    --working-directory="$PWD" --setenv=F72_PROVA_PISO_OCUPADO=1 \
    --setenv=F72_TAMANHOS=1280x720,320x239,585x464,911x697,1920x1080 \
    --property="StandardOutput=append:$tmp_f72/prova-$perfil_f72.jsonl" \
    /usr/bin/bash bancada/3d-camera/executar.sh prova "$perfil_f72" "$tmp_f72" "$ref_f72"
done
for perfil_f72 in b c; do
  for modo_f72 in fita janela; do
    systemd-run --user --wait --collect --unit="gude-f72-repetir-$modo_f72-$perfil_f72" \
      --working-directory="$PWD" --setenv=F72_MS=6200 --setenv=F72_QUADROS=18 \
      --property="StandardOutput=append:$tmp_f72/$modo_f72-$perfil_f72.jsonl" \
      /usr/bin/bash bancada/3d-camera/executar.sh "$modo_f72" "$perfil_f72" "$tmp_f72" "$ref_f72"
  done
done
python3 -I bancada/3d-camera/resumir.py perfil "$tmp_f72/perfil-b.jsonl"
python3 -I bancada/3d-camera/resumir.py sondas "$tmp_f72/sondas.jsonl"
python3 -I bancada/3d-camera/resumir.py prova "$tmp_f72"/prova-*.jsonl
python3 -I bancada/3d-camera/resumir.py tempo "$tmp_f72"/{fita,janela}-{b,c}.jsonl
systemd-run --user --wait --collect --unit=gude-f72-repetir-fisica \
  --working-directory="$PWD" \
  --property="StandardOutput=append:$tmp_f72/fisica.log" \
  /usr/bin/bash bancada/3d-camera/executar.sh fisica b "$tmp_f72" HEAD
```
