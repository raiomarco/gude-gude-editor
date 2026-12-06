# F63 — arrasto incremental passou na RTX e na página

Em 06/12/2026 no surge, `c0dfc97` foi comparado à v2.7 `0741412`. A página local `dc1c937` parte de `3801628` e traz `otimizado/blocos.js` idêntico ao da candidata; `original/` não mudou. Não houve push.

## Matriz de arrasto na RTX

Sete cenários da F49/F61, 20 quadros por cenário, com relógio interno de encontros fixado em 2 e 9 ms. Estado e SHA-256 do RGBA bruto foram comparados a cada quadro. A/A usa dois contextos separados da v2.7 e foi executado antes da candidata.

| Comparação | DPR 1 | DPR 2 |
| --- | ---: | ---: |
| A/A v2.7 | 280/280 | 280/280 |
| `c0dfc97` × v2.7 | 280/280 | 280/280 |

No cenário de física após o arrasto, 200 bolinhas e 361 estados, o A/A e a candidata coincidiram com a referência: assinatura final `9a30f086` e SHA-256 `458291094942800393f869843413a4d686c959b7f113de4c7db983f0279b096e`. A F61 já havia registrado a matriz equivalente em software, 560/560, e física igual; ver [relatório da F61](../arrasto-proximo/README.md).

## Página nas duas pontas

Para cada perfil (RTX e software), DPR (1 e 2) e Worker (desligado e ligado):

- **Testar:** 64/64 quadros com RGBA e poses iguais, em simples e 3D, com e sem queda. A página de comparação fornece os dois iframes.
- **Editor:** 446/446 quadros iguais, somando 223 a 2 ms e 223 a 9 ms. A fita inclui arrasto, zoom e geração; a bancada abre os dois editores da página em contextos separados.

Chromium 159.0.8154.6 em Xvfb; RTX 4090 Laptop via ANGLE Vulkan, Canvas e rasterização acelerados confirmados por CDP. Software usou Canvas e rasterização em software. Navegadores tiveram 4 GiB de limite e CPUs 4–11 na RTX ou 20–27 em software; Node, CPU 2. Cada unidade registrou e retirou sua linha na fila de carga. [Evidências brutas](evidencias.tar.gz).

As provas solicitadas passaram; as branches estão prontas para a liderança avaliar a publicação, sem publicação realizada nesta frente.

## Reprodução

Em diretório temporário próprio e vazio, com as dependências já instaladas no surge:

```bash
export F42_TEMP=/tmp/gude-f63-prova
bash bancada/arrasto2-rtx/preparar.sh
systemd-run --user --wait --collect --unit=gude-f63-aa --working-directory="$PWD" --setenv="F42_TEMP=$F42_TEMP" /usr/bin/bash bancada/arrasto2-rtx/matriz.sh 0741412 "$F42_TEMP/aa.jsonl"
systemd-run --user --wait --collect --unit=gude-f63-candidata --working-directory="$PWD" --setenv="F42_TEMP=$F42_TEMP" /usr/bin/bash bancada/arrasto2-rtx/matriz.sh c0dfc97 "$F42_TEMP/candidata.jsonl"
systemd-run --user --wait --collect --unit=gude-f63-pagina-rtx-testar --working-directory="$PWD" --setenv=F63_PAGINA=dc1c937 /usr/bin/bash bancada/arrasto2-rtx/pagina.sh rtx testar "$F42_TEMP/pagina-rtx-testar"
systemd-run --user --wait --collect --unit=gude-f63-pagina-rtx-editor --working-directory="$PWD" --setenv=F63_PAGINA=dc1c937 /usr/bin/bash bancada/arrasto2-rtx/pagina.sh rtx editor "$F42_TEMP/pagina-rtx-editor"
systemd-run --user --wait --collect --unit=gude-f63-pagina-software-testar --working-directory="$PWD" --setenv=F63_PAGINA=dc1c937 /usr/bin/bash bancada/arrasto2-rtx/pagina.sh software testar "$F42_TEMP/pagina-software-testar"
systemd-run --user --wait --collect --unit=gude-f63-pagina-software-editor --working-directory="$PWD" --setenv=F63_PAGINA=dc1c937 /usr/bin/bash bancada/arrasto2-rtx/pagina.sh software editor "$F42_TEMP/pagina-software-editor"
```
