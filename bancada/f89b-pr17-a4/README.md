# F89b · Worker do Testar e provas em software

O commit `6b9c0c9c20068d0d2e88ef1b19021d774e7af05d` parte de `b0408a664ca9bb97fdaac4adc48465f0fdafe2be`. A referência é a v2.9 `a174470d51e4f44d5e3caeb6bd2ff93d963ee6b9`. As tomadas desta rodada usam Node ou Chromium no SwiftShader. A matriz na RTX fica pendente da recuperação da placa.

## Resultado de 10/12/2026

| Prova | Resultado |
| --- | --- |
| Sintaxe e diff do produto | `node --check` nos quatro arquivos. Diff de +31/−14 contra b0408a6 e +485/−28 contra a174470. [Sintaxe](evidencias/sintaxe.log) · [diff stat](evidencias/diff-stat.txt) |
| Física sem e com Worker | 44/44 em cada modo. [Matriz e logs](evidencias/fisica/) |
| R5 no SwiftShader, DPR 1 e 2, sem e com Worker | 214/214 quadros em cada combinação, 856/856 no total. RGBA, câmera efetiva e estados iguais. [DPR 1](evidencias/r5-software-1-pixel.jsonl.gz) · [DPR 2](evidencias/r5-software-2-pixel.jsonl.gz) |
| Seis cortes a 2 ms, sem e com Worker | 372/372 quadros em cada modo, 744/744 no total. [Sem Worker](evidencias/extra-b-w0-2.jsonl.gz) · [com Worker](evidencias/extra-b-w1-2.jsonl.gz) |
| Seis cortes a 9 ms, sem e com Worker | 372/372 quadros em cada modo, 744/744 no total. [Sem Worker](evidencias/extra-b-w0-9.jsonl.gz) · [com Worker](evidencias/extra-b-w1-9.jsonl.gz) |
| Recomeçar durante montagem | Nova rodada esperou 21 s simulados na fila e abriu no mesmo Worker. [Teste dirigido](evidencias/dirigido.log) |
| Worker sem responder a passo ou largada | Prazo de 20 s nos dois casos. Aviso persistiu nas trocas 2D → 3D → 2D. Recomeçar retomou o Testar no modo normal. [Teste dirigido](evidencias/dirigido.log) |
| Worker sem início ou sem pronto | Modo normal após 60 s sem início ou 20 s entre início e pronto. [Teste dirigido](evidencias/dirigido.log) |

A primeira inicialização reportou llvmpipe porque o lançador ainda apontava para o ICD do Mesa. A checagem de raster encerrou a prova antes das tomadas. O lançador passou a apontar para o ICD do SwiftShader que acompanha o Chromium. [Rejeição do raster](evidencias/software-raster-recusado.log)

Os **2.344 quadros** da R5 e dos cortes passaram com RGBA, câmera efetiva e estados iguais. A bateria também confirmou as 16 aberturas. [Conferência da câmera](evidencias/conferencia-camera.log) · [resumo verificado](evidencias/resumo.json) · [log da unidade](evidencias/software.log)

### FPS pareado

| Par | v2.9 | Controle A/A | Worker b0408a6 | Worker novo | Novo / b0408a6 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 12,13 | 8,34 | 13,74 | 16,52 | +20,2% |
| 2 | 14,22 | 14,79 | 18,87 | 23,49 | +24,5% |
| 3 | 13,43 | 12,17 | 29,25 | 28,91 | −1,1% |
| Mediana | 13,43 | 12,17 | 18,87 | 23,49 | +20,2% |

O ganho pareado mediano sobre a v2.9 foi de 65,2% para o novo Worker e 32,7% para b0408a6. A variação A/A mediana foi de 9,4%. A F89 havia medido +94,6% e a R5, +123,8%, em rodadas anteriores. Os três pares desta rodada variaram de −1,1% a +24,5% entre os dois Workers. [Tomadas de FPS](evidencias/fps.jsonl.gz)

## Método

- A física usa o conferidor e as cinco referências de `origin/bancada-2.9`. A prova com Worker executa o manipulador do produto em `worker_threads`.
- A fita R5 repete o fluxo de abertura, botão e porta, largada, zoom, pausa, câmera lenta, Recomeçar, Voltar e reabertura. O servidor de teste lê os contadores de saltos e toques diretamente da física do Worker para conservar a conferência quadro a quadro.
- A F85 mede as pistas Maratona e Tudo Caro, com seis cortes por pista. Três têm câmera seguindo e três têm câmera parada. A câmera efetiva, o hash RGBA e o estado físico são comparados em cada quadro. Os dois custos simulados são 2 e 9 ms. O acionador de cortes fica no servidor da prova.
- O teste dirigido usa os botões do Testar e o Web Worker real. O servidor coloca uma trava controlada na montagem. A página avança apenas o relógio dos prazos da física. O teste suprime `produzir` e `largar` em tomadas distintas e verifica o aviso, a troca de visual e a retomada no modo normal.
- O FPS usa Maratona com 1.000 bolinhas, Simples, 2,5 s de corrida por tomada, mesma semente, DPR 1 e CPU 4× via CDP. Cada par intercala duas tomadas da v2.9 e uma de cada revisão com Worker.

## Reprodução no surge

Execute do checkout do projeto, com os refs das provas disponíveis. Os lançadores conferem a carga antes de reservar o lock e registram a rodada em `~/liderancas/carga.tsv`. Espere a unidade de física encerrar antes de iniciar a de software.

Os roteiros usam `origin/bancada-2.9` em `240b787`, `origin/aud/f85-seis-cortes` em `66a2cea` e `origin/aud/f89-pr17-limpo` em `f3e9e81`. A revisão A4 e as regras da bancada vieram de `origin/bancada` em `e2c1246`.

```bash
pasta=/tmp/gude-f89b-provas
sha=6b9c0c9c20068d0d2e88ef1b19021d774e7af05d
roteiros=/caminho/para/bancada/f89b-pr17-a4/roteiros
bash "$roteiros/preparar.sh" "$sha"
systemd-run --user --unit=gude-f89b-fisica --collect --working-directory="$PWD" \
  --property=StandardOutput=append:/tmp/gude-f89b-provas/fisica-matriz.log --property=StandardError=inherit \
  bash "$pasta/unidade.sh" fisica 'F89b física com e sem Worker' bash "$pasta/fisica-matriz.sh" "$sha"
# Só depois de a física encerrar
systemd-run --user --unit=gude-f89b-software --collect --working-directory="$PWD" \
  --property=StandardOutput=append:/tmp/gude-f89b-provas/software.log --property=StandardError=inherit \
  bash "$pasta/unidade.sh" software 'F89b SwiftShader: prazos, FPS, R5 e seis cortes' bash "$pasta/pixels.sh" "$sha"
# Com as duas unidades encerradas
node "$pasta/resumir.mjs" "$pasta" "$sha"
```
