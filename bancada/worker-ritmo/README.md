# F54 · A abertura do 3D explica a perda de ritmo reproduzida na RTX

Em duas tomadas curtas na RTX, o Worker da F52 caiu para **91,8% e 90,6%**. O teto de quatro passos descartou tempo nos primeiros quadros, quando o 3D ainda estava abrindo. Os retratos estavam disponíveis nos dois casos e a cota de 25 ms não descartou saldo. A F52 registrou historicamente **99,2% → 93,8%** no DPR 1 em 5 s (`41e9cb2:bancada/worker-v27/README.md`).

Em cinco pares de **20 s**, o mesmo Worker sustentou **99,75% a frio e 99,83% com preparo**. A diferença pareada ficou dentro do A/A. A mudança fica na aferição do ritmo em regime. A largada fria continua como um resultado separado.

A execução foi interrompida depois da série longa na RTX, do conferidor físico e de sete dos oito casos de imagem em software. Ficaram pendentes a última tomada de imagem em software, a prova de imagem do protótipo na RTX e as séries de cinco pares em software a 1× e no perfil B. O protótipo fica no spike.

## De onde saiu o tempo

A v2.7 soma o intervalo de RAF ao acumulador, com teto de quatro passos de 1/60 s. Se o 3D atrasa o RAF seguinte, a parcela acima de 66,7 ms é cortada. Depois de consumir pelo menos um passo, a cota de 25 ms pode zerar o saldo. A F52 calcula a cota do Worker com relógio de parede, inclusive quando o laço aguarda um retrato.

A sonda estabelece o intervalo de RAF, o tempo descartado pelo teto, o saldo zerado pela cota e o saldo fracionário que fica ao final. Para atribuir a entrega dos retratos, mede também a ida do pedido, a física no Worker, a volta da mensagem e a folga em passos. A instrumentação fica no servidor de teste.

| F52 na primeira sonda RTX, DPR 1 | Ritmo | FPS | RAFs longos nos primeiros quadros | Saldo cortado pelo teto | Esperas e perda pela cota |
| --- | ---: | ---: | --- | ---: | ---: |
| Tomada 1 | 91,79% | 47,69 | 383 e 500 ms | 750,0 ms | 0 e 0 ms |
| Tomada 2 | 90,63% | 36,98 | 350 e 567 ms | 783,4 ms | 0 e 0 ms |

Por exemplo, na primeira tomada, a fita de RAF avançou 5.366,4 ms. Descontando 750,0 ms do teto e 16,4 ms restantes no acumulador, a física avançou 4.600 ms em 5.011,5 ms de coleta. O RAF que liberou a medição já tinha timestamp 380,8 ms atrás do início do cronômetro. O segundo RAF longo, de 500 ms, aconteceu dentro da coleta.

Nos dois casos, a folga mediana era de oito passos. A volta do retrato chegou a centenas de milissegundos durante as travadas, com entrega a tempo de consumir cada retrato. Pausa e câmera lenta ficaram desligadas na janela medida. O primeiro quadro 3D numa sonda separada levou 238 ms com o Worker e 272 ms na v2.7. Esses custos e as travadas de RAF aparecem na transição de modo e nos primeiros quadros. [Sonda RTX](evidencias/sonda-rtx.jsonl) · [Largada fria instrumentada](evidencias/largada-fria.jsonl)

## A aferição começa com o 3D preparado

A primeira alternativa, `5674757`, suspende a cota de 25 ms durante esperas assíncronas. No teste controlado com entrega 40 ms mais tarde, a F52 consome um passo com fração 0. A v2.7 síncrona e o protótipo consomem três passos com fração 0,84. Esse mecanismo não alcança o corte de tempo da RTX, que aconteceu com todos os retratos disponíveis. [Roteiro](provar-espera.mjs) · [Saída](evidencias/espera-injetada.jsonl)

A correção da aferição usa o mesmo `b1aacce` e prepara o Canvas por oito quadros desenhados após Largar, com a física pausada. Depois começa a janela de coleta. A primeira sonda aquecida mediu **99,19%, 48,73 FPS e 0 ms** perdidos no teto. [Largada aquecida instrumentada](evidencias/largada-aquecida.jsonl)

Em software a 1×, as sondas iniciais usaram 5 s por versão, com Chromium nas CPUs 29–31 e Node na CPU 19. Rodaram durante a F53, que usava as CPUs 4–11 e 2. O 3D tinha folga mediana de sete passos, mesmo com intervalo mediano de 25,6 ms da postagem do retrato à entrega na página. No simples, as três esperas ocorreram nos primeiros três passos, todas abaixo de 25 ms.

| Software inicial a 1×, DPR 1 | Ritmo v2.7 → F52 | FPS v2.7 → F52 | Esperas da F52 |
| --- | ---: | ---: | ---: |
| 3D | 82,7% → 99,1% | 16,14 → 21,81 | 0 |
| Simples | 99,1% → 99,5% | 44,08 → 58,69 | 3, total de 24,4 ms |

[Sonda 3D em software](evidencias/sonda-software.jsonl) · [Sonda simples em software](evidencias/sonda-simples.jsonl)

## Medições com janela

As tomadas usam Maratona inteira, 1.000 bolinhas, 3D, DPR 1 e relógio real. O A/A compara duas tomadas frias de `b1aacce`. O A/B compara a largada fria com o preparo de oito quadros, ambos em `b1aacce`. Uma tomada aquecida da v2.7 em cada rodada serve de referência.

| Perfil | Duração | v2.7 aquecida, ritmo / FPS | F52 fria, ritmo / FPS | F52 aquecida, ritmo / FPS |
| --- | ---: | ---: | ---: | ---: |
| RTX a 1× | 20 s | 99,57% / 49,36 | 99,75% / 52,64 | 99,83% / 52,75 |

Na RTX, as medianas de p95 das três condições foram 33,4 ms. A mediana da diferença dentro dos pares foi de **−0,01 ponto percentual** de ritmo e **+2,16 FPS** ao aquecer. O maior desvio absoluto do A/A foi **1,75 ponto percentual** e **11,40 FPS**. Nenhum dos cinco pares ultrapassou esse desvio em ritmo ou FPS. A carga média de um minuto variou de 8,23 a 16,05. [Tomadas na RTX](evidencias/tempo-rtx.jsonl)

## Provas do protótipo

O conferidor independente confirmou **43/43 casos físicos**, com as referências da v2.7 de `d7d9966`. Os módulos de física, montagem e Rapier de `5674757` coincidem byte a byte com os de `0741412`. [Saída do conferidor](evidencias/fisica.txt)

Os sete casos concluídos em software deram **462/462 quadros RGBA idênticos** a cadência fixa. Foram 264 quadros no DPR 1 e 198 no DPR 2, com igualdade no A/A, no Worker ligado e com ele desligado. A interrupção ocorreu no caso Maratona, 1.000 bolinhas, 3D, com queda e DPR 2. [Matriz parcial](evidencias/pixel-software-parcial.jsonl)

## Reprodução local

A bancada reaproveita o Chromium e as fitas das frentes anteriores a partir dos objetos Git locais. O Chromium roda com janela X11, limite de 4 GiB e Canvas conferido pelo CDP. O lançador usa a fila de carga e o lock compartilhados.

```bash
pasta_f54=$(mktemp -d /tmp/gude-f54.XXXXXXXX)
bancada/worker-ritmo/preparar.sh "$pasta_f54/apoio"
systemd-run --user --unit=gude-f54-repro --collect --wait \
  --setenv=F52_REPO="$PWD" --setenv=F52_CANDIDATO=b1aacce \
  --setenv=F54_PREPARO=1 --setenv=F52_MS=20000 \
  -p StandardOutput=append:"$pasta_f54/rtx.jsonl" \
  "$pasta_f54/apoio/executar.sh" rtx tempo "$pasta_f54/rtx" '^cima4/3d/1$'
python3 -I bancada/worker-ritmo/resumir.py "$pasta_f54/rtx.jsonl"
```

A série faz cinco pares do Worker frio consigo mesmo e cinco pares do Worker frio com o mesmo Worker aquecido. Inclui uma tomada da v2.7 aquecida por rodada. Os pares alternam a ordem e usam contextos novos. Para as séries em software, troque `rtx` por `software`, `F52_MS` por `5000` e defina `F54_CPU=1` ou `F54_CPU=4` para o perfil B. Use `F54_SONDA=1` para coletar eventos de espera, desenho e corte de saldo.

O modo `pixel` usa a fita de tempo fixo da F52 e compara RGBA, estado físico, fração, pose, placar e eventos. O filtro tem a forma `pista/bolinhas/modo/queda/DPR`. O modo `fisica` executa o conferidor v2.7 na CPU 19.
