# F54 · A espera por retrato pode zerar tempo de física

A F52 mediu **99,2% → 93,8% de ritmo** na RTX, em DPR 1. A primeira sonda da F54 em software a 1× mediu **82,7% → 99,1%** no 3D. O teste controlado reproduziu a perda por espera longa. A atribuição da perda observada na RTX depende da sonda no mesmo perfil. A referência histórica está em `41e9cb2:bancada/worker-v27/README.md`.

## Quando a espera custa passos

Em `b1aacce`, a página soma o intervalo de RAF ao acumulador e limita o saldo a quatro passos de 1/60 s. Ao faltar o retrato seguinte, o laço aguarda a mensagem do Worker. Depois de consumir o retrato, mede os 25 ms desde o início do laço. Se estourar, zera o saldo inteiro, inclusive a parte fracionária.

A sonda registra separadamente o tempo perdido no teto de quatro passos, o saldo zerado pela cota de 25 ms e o tempo de espera. Também mede o intervalo entre a postagem do retrato e sua entrega na página, o custo de física no Worker, a folga em passos e os estados de pausa e câmera lenta. Esses ganchos ficam no servidor de teste.

Na Maratona com 1.000 bolinhas, cada linha da tabela vem de uma tomada de 5 s por versão. O navegador rodou nas CPUs 29–31 e o Node na CPU 19. As sondas curtas rodaram durante a série da F53, que usava as CPUs 4–11 e 2.

| Software a 1×, DPR 1 | Ritmo v2.7 → F52 | FPS v2.7 → F52 | Esperas da F52 | Saldo zerado pela cota na F52 |
| --- | ---: | ---: | ---: | ---: |
| 3D | 82,7% → 99,1% | 16,14 → 21,81 | 0 | 0 ms |
| Simples | 99,1% → 99,5% | 44,08 → 58,69 | 3, total de 24,4 ms | 0 ms |

A primeira espera do simples ocorreu no passo 1 e durou 19,1 ms. Os três retratos que chegaram durante uma espera estavam nos três primeiros passos. No 3D, o Worker entregou os retratos com folga mediana de sete passos, mesmo com intervalo mediano de 25,6 ms entre postagem e entrega na página. Nenhuma tomada foi pausada ou usou câmera lenta. [Sonda 3D](evidencias/sonda-software.jsonl) · [Sonda simples](evidencias/sonda-simples.jsonl)

## Protótipo

O commit `5674757` suspende a cota de 25 ms durante a parte assíncrona. O relógio que dispara o aviso de lentidão ainda mede a espera inteira. O laço continua consumindo os retratos em ordem e aplicando o teto de quatro passos.

A sonda isolada chama o mesmo laço em Node. Com intervalo de 64 ms, custo de 2 ms por passo e entrega 40 ms mais tarde, a F52 consome um passo com fração 0. A v2.7 síncrona e o protótipo consomem três passos com fração 0,84. Com custo de 14 ms, ambos param no segundo passo. Câmera lenta e pausa também coincidem. [Roteiro](provar-espera.mjs) · [Saída](evidencias/espera-injetada.jsonl)

O piloto em Cima1 usou 200 bolinhas, modo simples e DPR 1 em software. Os **66/66 quadros** foram idênticos no A/A e com a candidata ligada e desligada. A fita exercitou 64 esperas do Worker. [Piloto](evidencias/pixel-piloto.jsonl)

## Reprodução local

A bancada reaproveita o Chromium e as fitas das frentes anteriores a partir dos objetos Git locais. Os scripts em `f52.patch` adaptam o filtro, registram a carga e acrescentam as comparações da F54. O Chromium roda com janela X11 e limite de 4 GiB. O perfil do Canvas é confirmado pelo CDP.

```bash
pasta_f54=$(mktemp -d /tmp/gude-f54.XXXXXXXX)
bancada/worker-ritmo/preparar.sh "$pasta_f54/apoio"
systemd-run --user --unit=gude-f54-repro --collect --wait \
  --setenv=F52_REPO="$PWD" --setenv=F52_CANDIDATO=5674757 --setenv=F54_CPU=1 \
  -p StandardOutput=append:"$pasta_f54/software-1x.jsonl" \
  "$pasta_f54/apoio/executar.sh" software tempo "$pasta_f54/software" '^cima4/3d/1$'
python3 -I bancada/worker-ritmo/resumir.py "$pasta_f54/software-1x.jsonl"
```

Use `F54_CPU=4` para o perfil B e `rtx` para GPU a 1×. A série formal inclui cinco pares do Worker anterior consigo mesmo, cinco pares do Worker anterior com a candidata e cinco tomadas de referência da v2.7. Os pares alternam a ordem, abrem contextos novos e medem 5 s depois de preparar a cena. Use `F54_SONDA=1` para obter os eventos de espera e perda de saldo.

O modo `pixel` usa a fita de tempo fixo da F52, compara RGBA, estado físico, fração, pose, placar e eventos. O filtro tem a forma `pista/bolinhas/modo/queda/DPR`. O modo `fisica` executa o conferidor v2.7 na CPU 19.
