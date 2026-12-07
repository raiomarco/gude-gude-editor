# F72 · Perfil do Testar 3D com câmera seguindo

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

A candidata `5d43e77` usa só o recorte do borrado. A matriz cruza as duas pistas, presença ou ausência de corte, DPR 1 e 2 e cinco tamanhos em pixels CSS, de 320 × 239 a 1.920 × 1.080. Cada configuração compara o SHA-256 do RGBA inteiro, assinatura, poses, eventos de queda, placar e câmera com a v2.7 (`0741412`). Usa o Testar 3D da aplicação, com física na página para a v2.7 e no Worker para as outras versões.

O relógio congela os limites da física por quadro e cobre 2 e 9 ms na decisão sobre pintar novos ladrilhos. A sequência passa pela largada, 48 quadros seguindo a corrida, 12 com a câmera parada e a corrida em curso, e 12 enquadramentos de turbos. Com queda, inclui tremor, quatro cortes, pelo menos um bloco ocupado e 15 quadros extras seguindo a corrida para observar as bolinhas caindo. O quadro de carregamento é comparado à parte, depois do A/A da v2.7.

A série parou por interrupção do turno. O software completou **37/40 casos, 3.045 quadros iguais à v2.7**, com A/A, carregamento e física iguais nos casos completos. A prova na RTX, o conferidor de física em Node e os cinco pares de desempenho em B e C ficaram pendentes. A candidata ficou no spike, sem ramo `fix/otimizado-3d-camera`. [Prova parcial](evidencias/prova-software-parcial.jsonl.gz) · [Resumo](evidencias/prova-software-parcial-resumo.jsonl)

## Como reproduzir

`executar.sh` registra o PID na fila de carga, verifica `load1 ≤ 60` e trava outra unidade pesada do GUDE. O Node usa a CPU 28. O Chromium roda em escopo de 4 GiB, CPUs 20–27 em software (B a 4× e C a 6×) ou CPUs 4–11 na RTX. A janela X11 roda no Xvfb. Os ensaios abrem as versões por SHA e barram requisições externas.

```bash
tmp_f72=$(mktemp -d /tmp/gude-f72-repetir.XXXXXXXX)
ref_f72=5d43e77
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
      --working-directory="$PWD" --setenv=F72_MS=9000 \
      --property="StandardOutput=append:$tmp_f72/$modo_f72-$perfil_f72.jsonl" \
      /usr/bin/bash bancada/3d-camera/executar.sh "$modo_f72" "$perfil_f72" "$tmp_f72" "$ref_f72"
  done
done
python3 -I bancada/3d-camera/resumir.py perfil "$tmp_f72/perfil-b.jsonl"
python3 -I bancada/3d-camera/resumir.py sondas "$tmp_f72/sondas.jsonl"
python3 -I bancada/3d-camera/resumir.py prova "$tmp_f72"/prova-*.jsonl
python3 -I bancada/3d-camera/resumir.py tempo "$tmp_f72"/{fita,janela}-{b,c}.jsonl
```
