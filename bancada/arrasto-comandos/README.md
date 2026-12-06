# F68 · Remover comandos repetidos não acelerou o replay do arrasto

**Spike encerrado no corte de 5%.** A maior economia estimada no replay equivaleu a **1,04% do evento**, dentro do A/A. O maior ganho mediano de ponta a ponta foi **1,72%**, com **5,75%** de A/A na mesma série. O commit contém a bancada e o resultado.

A base é `b953bc6`, ponta de `otimizado-2.7` no início da frente. A referência da matriz oficial é a v2.7 `0741412`.

## Comandos por movimento

Médias de 16 movimentos. A contagem inclui métodos e atribuições no contexto 2D principal. Uma chamada feita ao contexto pode ser descartada pelo navegador antes de chegar ao Skia.

| Chamada redundante | Retas longe | Mista perto | Mista com setas |
| --- | ---: | ---: | ---: |
| `lineWidth` | 328,00 | 94,00 | 94,00 |
| `fillStyle` | 18,69 | 93,00 | 93,00 |
| `strokeStyle` | 8,13 | 70,00 | 70,00 |
| `lineJoin` | 3,00 | 8,00 | 8,00 |
| `lineCap` | 3,00 | 3,00 | 3,00 |
| `globalAlpha` | 0 | 0,63 | 0,63 |
| **Atribuições redundantes** | **360,81** | **268,63** | **268,63** |
| **Total de chamadas** | **4.918,75** | **4.480,75** | **8.032,75** |

As três pistas tiveram zero `save`/`restore` sem mutação de estado, zero transformações iguais e zero `beginPath`, `fill` ou `stroke` redundantes por caminho vazio. O Canvas principal também teve zero criações de gradientes e patterns durante esses movimentos.

Na mista, com e sem setas, havia mais **357,19 chamadas por movimento** com o caminho inteiro fora do Canvas, sendo 233,19 `fill` e 124 `stroke`. Nas retas de longe, a sonda encontrou zero, após o recorte de conexões que já existe em `b953bc6`.

O caso de choque de canhões teve 981,94 chamadas por movimento. Dessas, 55,69 repetiam estado e 41 tinham o caminho inteiro fora da tela. O pattern de listras estava em cache. Os oito `CanvasPattern.setTransform` observados nos 16 movimentos reaplicavam a mesma matriz.

## Ganho medido no perfil B

As porcentagens são medianas dos cinco ganhos pareados. A/A é o maior desvio mediano entre os dois controles ao longo das cinco rodadas. A última coluna divide a economia pareada em milissegundos na leitura pelo tempo total do controle. Valor positivo indica redução de tempo.

| Supressão e pista | Evento → Canvas | A/A do evento | Replay na leitura | A/A da leitura | Economia do replay sobre o evento |
| --- | ---: | ---: | ---: | ---: | ---: |
| Estado · retas | +0,19% | 6,40% | +1,96% | 7,55% | **+1,04%** |
| Estado · mista | −0,34% | 5,84% | +0,81% | 4,76% | +0,36% |
| Estado · mista com setas | −0,45% | 9,94% | −0,61% | 9,05% | −0,31% |
| Estado e caminhos fora · retas | +1,72% | 5,75% | +0,82% | 8,79% | +0,39% |
| Estado e caminhos fora · mista | +0,50% | 6,69% | −0,23% | 4,83% | −0,09% |
| Estado e caminhos fora · mista com setas | −0,32% | 4,87% | −1,20% | 4,36% | −0,57% |
| Estado e caminhos fora · choque | −0,22% | 6,40% | +1,77% | 8,92% | +0,81% |

Nenhum ganho passou o A/A. As duas tomadas tiveram load1 de 9,73 a 18,03 e de 3,25 a 7,02, respectivamente. Compare os iframes dentro da mesma série. [Dados de estado](estado.jsonl.gz) · [Dados de estado e caminhos fora](fora.jsonl.gz)

Nos 112 movimentos com trace, cada posição teve a mesma contagem de primitivas do Skia nos três iframes. A mediana foi 751 nas retas, 99 na mista, 101 na mista com setas e 83,5 no choque. A contagem é consistente com o descarte dos caminhos fora da tela antes do replay observado.

## Paridade da sonda

Os **72 quadros** da passagem com caminhos fora bateram em SHA-256 do RGBA bruto, com duas cópias de controle de `b953bc6` e a supressão no terceiro iframe. A checagem cobriu início, movimentos e soltura, em software, DPR 1 e relógio interno de 2 ms.

O corte foi aplicado antes de alterar `editor.js` ou `desenho.js`. A matriz oficial de estado e RGBA contra `0741412`, a prova de física e a fita do perfil C ficaram para uma eventual candidata que passe o corte. A branch de correção não foi criada.

## Como a sonda mede

O proxy envolve o contexto 2D do Canvas principal do editor. Ele conta chamadas e atribuições entre o início e o fim do desenho de cada quadro. Compara o estado corrente da tinta, a pilha de `save`/`restore`, a transformação, o tracejado e o caminho corrente. Mede `b953bc6` em dois iframes de controle e em um terceiro que suprime os comandos marcados. O código dos três vem do mesmo SHA.

A tomada usa a fita determinística da F61, com cinco rodadas de três replays, 16 movimentos cronometrados por replay, ordem alternada e A/A. O relógio da aplicação é fixo e o cronômetro da fita é real. A fita mede do evento à leitura de um pixel. A leitura sincroniza o Canvas e estima o custo de replay junto com a cópia e a leitura.

Um replay separado marca a janela da leitura no trace do Chromium. Dentro dela, o resumo conta os eventos de desenho do Skia e mede a união de suas durações com `FinalizeFrame`, na thread da marca. O trace é uma checagem de atribuição e não entra nas cinco rodadas cronometradas.

O perfil B usa Chromium 159.0.8154.6, Canvas e raster em software, X11, 1280 × 720, DPR 1, CPU 4× e 200 peças. O Chromium roda nas CPUs 20–27, com a thread principal do renderizador na CPU 20 e limite de 4 GiB. Node 26.13.1 e Xvfb rodam na CPU 28. O ensaio foi feito no surge em 06/12/2026.

A passagem com `F68_FORA=1` trata apenas caminhos inteiros construídos no contexto corrente. A sonda cerca curvas Bézier pelos pontos de controle e inclui a elipse inteira na caixa. Traços ganham margem para pontas e junções, além de oito pixels físicos de folga. Um caminho só é suprimido se ficar fora do Canvas com composição `source-over`, sem filtro e sem sombra visível. Caminhos de `Path2D`, `arcTo` e caminhos com mudança de transformação durante a construção ficam fora desse teste.

## Reprodução

A preparação usa os objetos Git locais da F62 (`b364945`) e da F61 (`a88df2f`). Rode as unidades em sequência. Cada uma registra o próprio PID na fila de carga do surge e retira sua linha ao sair.

```bash
export F42_TEMP=$(mktemp -d /tmp/gude-f68.XXXXXX)
roteiro="$PWD/bancada/arrasto-comandos"
"$roteiro/preparar.sh"

systemd-run --user --wait --unit=gude-f68-sonda-b --collect --working-directory="$PWD" \
  --setenv="F42_TEMP=$F42_TEMP" --setenv=F49_CUSTO=2 \
  "$roteiro/executar.sh" sonda "$F42_TEMP/estado.jsonl"

systemd-run --user --wait --unit=gude-f68-fora-b --collect --working-directory="$PWD" \
  --setenv="F42_TEMP=$F42_TEMP" --setenv=F49_CUSTO=2 --setenv=F68_FORA=1 \
  --setenv=F42_CASOS=longe,mista,mista-setas,choque \
  "$roteiro/executar.sh" sonda "$F42_TEMP/fora.jsonl"

python3 -I "$roteiro/resumir.py" "$F42_TEMP/estado.jsonl" "$F42_TEMP/fora.jsonl"
```
