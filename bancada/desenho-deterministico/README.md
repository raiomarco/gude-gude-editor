# F40 · O descarte ficou dentro do A/A quadro a quadro

A matriz e a rechecagem ficaram completas. Os quatro protótipos ficaram na bancada e nenhum virou rascunho `pr/*`. O controle mais estável foi o da otimizada no B em janela, com A/A de 0,6% na mediana e 2,3% no máximo na rechecagem por quadro.

## Matriz principal

Medida em 05/12/2026 no surge. São 8 séries completas, 5 rodadas por série, 280 tomadas e 6.720 quadros cronometrados. A carga de um minuto do host variou de 6,45 a 36,00. As duas bases produziram a assinatura de simulação `dc2278cb` no fim dos 48 passos da fita.

### Tempo de parede com leitura de um pixel

Ganho positivo significa menos tempo de desenho. Entre parênteses, rodadas em que a variante ficou à frente do controle. A/A mostra a mediana e o máximo do desvio absoluto das cópias idênticas.

| Base | Modo | Perfil | Pares | Base ms/quadro | A/A med. abs. | A/A máx. abs. | Descarte | Juntos | Máscara | Sombra |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0741412 | headless | A | 5 | 434,46 | 11,8% | 25,9% | -10,3% (1/5) | +2,2% (3/5) | -2,9% (0/5) | -12,5% (2/5) |
| 0741412 | headless | B | 5 | 629,31 | 15,6% | 22,5% | +5,6% (3/5) | +6,1% (4/5) | +9,6% (3/5) | +3,4% (3/5) |
| 0741412 | janela | A | 5 | 166,74 | 15,2% | 62,9% | +2,5% (3/5) | -7,5% (2/5) | +12,2% (3/5) | +13,7% (3/5) |
| 0741412 | janela | B | 5 | 403,43 | 4,2% | 7,3% | +1,2% (3/5) | +0,7% (3/5) | -1,0% (2/5) | -3,1% (2/5) |
| 96ccda2 | headless | A | 5 | 367,08 | 14,6% | 48,4% | +6,1% (3/5) | +8,7% (3/5) | +5,4% (3/5) | -2,9% (2/5) |
| 96ccda2 | headless | B | 5 | 325,86 | 2,9% | 16,6% | -17,7% (2/5) | -2,8% (2/5) | +13,0% (4/5) | -0,5% (2/5) |
| 96ccda2 | janela | A | 5 | 107,48 | 9,5% | 16,1% | -6,7% (1/5) | -6,2% (2/5) | -9,6% (2/5) | -11,9% (2/5) |
| 96ccda2 | janela | B | 5 | 295,25 | 11,7% | 42,4% | +11,1% (4/5) | -2,0% (2/5) | -5,6% (2/5) | -7,9% (1/5) |

Os sinais mais consistentes foram o descarte na otimizada B em janela, +11,1%, e a máscara na otimizada B headless, +13,0%. Cada um ganhou quatro dos cinco pares. Seus controles chegaram a 42,4% e 16,6%, respectivamente. Os ganhos positivos da matriz ficaram abaixo do pior A/A de cada série.

O B da v2.7 em janela baixou de 60,4% de desvio máximo na F38 para 7,3%. Na RTX da v2.7 em janela houve um pico de 62,9%, acima dos 21,3% da F38. São comparações de ruído entre dois protocolos com unidades diferentes (FPS na F38, tempo de desenho na F40). [F38](../3d-software/README-2.md)

### Tempo de CPU da thread principal

| Base | Modo | Perfil | Pares | Base ms/quadro | A/A med. abs. | A/A máx. abs. | Descarte | Juntos | Máscara | Sombra |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0741412 | headless | A | 5 | 440,44 | 11,5% | 25,9% | -10,0% (1/5) | +2,3% (3/5) | -2,7% (0/5) | -12,4% (2/5) |
| 0741412 | headless | B | 5 | 631,83 | 15,3% | 21,3% | +5,3% (3/5) | +5,9% (4/5) | +9,5% (3/5) | +3,4% (3/5) |
| 0741412 | janela | A | 5 | 168,87 | 13,5% | 61,9% | +1,5% (3/5) | -8,5% (2/5) | +12,0% (3/5) | +13,1% (3/5) |
| 0741412 | janela | B | 5 | 409,25 | 4,2% | 7,3% | +1,3% (3/5) | +0,7% (3/5) | -0,9% (2/5) | -3,0% (2/5) |
| 96ccda2 | headless | A | 5 | 373,58 | 14,2% | 46,8% | +5,7% (3/5) | +8,6% (3/5) | +4,5% (3/5) | -3,1% (2/5) |
| 96ccda2 | headless | B | 5 | 332,78 | 2,7% | 16,1% | -17,9% (2/5) | -2,9% (2/5) | +12,7% (4/5) | -0,5% (2/5) |
| 96ccda2 | janela | A | 5 | 110,24 | 9,8% | 14,8% | -4,0% (1/5) | -6,3% (2/5) | -10,4% (2/5) | -16,4% (2/5) |
| 96ccda2 | janela | B | 5 | 300,95 | 11,6% | 41,8% | +10,9% (4/5) | -1,7% (2/5) | -6,8% (2/5) | -7,6% (1/5) |

[Medições por tomada](amostras.jsonl.gz)

## Rechecagem quadro a quadro no B em janela

O descarte foi rechecado nas duas bases por ter dado o maior sinal em janela na otimizada. Foram três rodadas, cada uma com três replays completos de 24 quadros por instância. Duas instâncias da base, o A/A e o descarte alternaram a ordem no mesmo quadro. A thread principal do renderizador da página ficou fixa na CPU 6, dentro das CPUs 4–11 reservadas ao Chromium.

| Base | Métrica por rodada | A/A med. abs. | A/A máx. abs. | Descarte |
| --- | --- | ---: | ---: | ---: |
| `0741412` | Mediana dos deltas por quadro | 3,0% | 6,2% | −2,8% (0/3) |
| `96ccda2` | Mediana dos deltas por quadro | 0,6% | 2,3% | +0,5% (2/3) |
| `0741412` | Soma das medianas em ms | 4,5% | 10,2% | −0,2% (1/3) |
| `96ccda2` | Soma das medianas em ms | 2,0% | 2,2% | −0,9% (1/3) |

A meta de 3–5% no pior par foi atingida na otimizada com a mediana por quadro. Na v2.7, a mediana do A/A ficou em 3,0%, com um par em 6,2%. A rechecagem combinou afinidade, menor intervalo entre lados e três repetições por pose. O efeito individual de cada mudança permanece indeterminado.

As superfícies simultâneas, a afinidade fixa e a ordem por quadro mudam a pressão de cache. Compare as variantes dentro de cada protocolo. [Amostras da rechecagem](controle-por-quadro.jsonl.gz)

## Provas da combinação

A prova de pixels da F38 foi repetida com as três mudanças juntas. A comparação RGBA usou cada variante contra sua base, com 1.000 bolinhas, DPR 1 e 2, com e sem queda e câmera parada, em zoom e em arrasto. O ensaio em software incluiu Cima1 e Maratona. Na RTX, foi usada a Maratona.

| Base | Software, quadros diferentes | RTX, quadros diferentes |
| --- | ---: | ---: |
| `0741412` | 0 / 688 | 0 / 344 |
| `96ccda2` | 0 / 688 | 0 / 344 |

Cada combinação alterou somente `desenho.js`. O `conferir.mjs` comparou as duas combinações contra `0741412` em quatro corridas de seis segundos, com Cima1 e Maratona, 200 e 1.000 bolinhas e checkpoints a cada 30 passos. As duas preservaram todos os checkpoints e as quatro assinaturas finais. [Provas de pixels e física](provas.json.gz)

## Medição

- **Carga.** Maratona, 1.000 bolinhas, semente `123456789` e posições iniciais espalhadas como na F38. A bancada executa a física a 60 Hz uma vez por série e guarda um estado a cada dois passos. São 24 quadros, com 2 cortes nos passos 12 e 36, 24 quadros com blocos tremendo e 15 com fade em andamento. A câmera passa pelo enquadramento inteiro, zoom e arrasto subpixel em direção ao primeiro corte.
- **Relógios.** Cada chamada recebe o mesmo tempo sintético, inclusive nas consultas internas a `performance.now()` que controlam a fila de ladrilhos. A referência original de `performance.now` mede o tempo de parede da chamada e da sincronização. O replay roda em laço síncrono e não usa rAF. A gravação preserva a identidade das bolinhas no replay, as velocidades consultadas durante voos e a grade do piso após cada corte.
- **Canvas.** Viewport de 1280×720, DPR 1 e alpha padrão. Depois de cada quadro, um canvas 1×1 em software copia e lê o pixel central para forçar a sincronização do desenho necessário para aquela leitura. O Canvas principal mantém a política normal de aceleração. O tempo de parede inclui essa espera, cuja parcela aparece também em `flushMs`. Isso mede um desenho com leitura síncrona, sem abranger a composição e apresentação de um quadro pelo navegador.
- **CPU.** `TaskDuration` do CDP com `timeDomain: threadTicks` é o tempo de CPU das tarefas da thread principal do renderizador durante o lote. Inclui restauração dos estados e sobrecarga do laço. Trabalho em outras threads, inclusive rasterização e compositor, fica fora desse contador.
- **Ambiente.** Surge, Chromium 159.0.8154.6, Node 26.13.1, CPUs 4–11 para o Chromium e CPU 2 para o Node. CDP 4× nos dois perfis, com RTX 4090 Laptop via ANGLE/Vulkan no A e Canvas 2D e rasterização em CPU com SwiftShader no B. `SystemInfo.getInfo` confirma esses estados em janela Xvfb e em headless. Cada navegador roda sob escopo systemd com `MemoryMax=4G`.
- **Pareamento.** Um replay completo aquece cada módulo. Cada rodada abre e fecha com a base, intercala o controle A/A e gira e inverte a ordem dos protótipos. Cada tomada começa com um desenhador novo do mesmo módulo aquecido. A referência de cada posição é a interpolação entre as duas tomadas da base na rodada. O ganho é a redução mediana de tempo. A regra de decisão pede ganho acima do maior desvio absoluto do A/A e vantagem em pelo menos quatro dos cinco pares. As tomadas em janela representam o uso do editor com janela. O headless serve de comparação.
- **Variantes.** Descarte de cópias inteiras fora do clip de tremor, snapshot da sombra entre cortes, máscara da rampa por ladrilho e as três mudanças juntas. Os patches da F38 são montados sobre cada base. Na combinação, a rotina de liberação inclui as duas mudanças dos patches da sombra e da máscara.

## Ruído residual

No pior A/A da v2.7 com RTX em janela, o controle ficou 62,9% mais demorado. O mesmo par variou 69,1% dentro da chamada de desenho, 42,3% na leitura do pixel e 61,9% em `TaskDuration` na thread principal. A sincronização da leitura explica uma parte da oscilação. A maior variação já existe durante a chamada de desenho.

O Chromium roda com carga compartilhada. A coleta de lixo é solicitada antes de cada tomada, e a bancada continua sujeita a coletas durante o desenho, à frequência e ao escalonamento da CPU e a esperas internas do Canvas. A contribuição individual desses fatores permanece indeterminada.

## Reproduzir

A partir da raiz do fork, com os objetos Git locais `0741412`, `96ccda2` e `4a8b7bd`. A bancada carrega arquivos locais pelo loopback. `F34_CHROMIUM` e `PLAYWRIGHT_CORE` permitem indicar os binários usados.

Para medir qualquer patch aplicável a um commit local, passe o commit (ou `v27` ou `opt`), o modo e o perfil. Cada patch informado vira uma candidata independente. Sem arquivos, `v27` e `opt` executam os quatro protótipos da F38.

```bash
systemd-run --user --unit=gude-f40-meu-patch --collect --wait \
  --property=WorkingDirectory="$PWD" \
  /usr/bin/bash -c 'F40_TEMP=/tmp/gude-f40-meu-patch \
    bancada/desenho-deterministico/executar.sh 0741412 janela b /caminho/patch.diff \
    > "$PWD/meu-patch.jsonl"'
python3 bancada/desenho-deterministico/resumir.py meu-patch.jsonl
rm -rf /tmp/gude-f40-meu-patch
```

Use `janela` ou `headless`, perfil `a` ou `b`, e um diretório temporário novo por execução. `F40_PARES` muda o número de rodadas. `F40_PISTA`, `F40_BOLINHAS` e `F40_QUADROS` mudam a carga. `F40_FLUSH=nenhum` desliga a leitura para uma sondagem do custo síncrono. `F40_REFAZER=1` força quatro reconstruções de ladrilhos para sondar o cache de máscara. O resumo aceita `--metrica cpuMs`, `emitirMs` e `flushMs`, além de JSONL comprimido.

`F40_SO_AA=1` roda só os controles. `F40_CPU_RENDERIZADOR=6` fixa a thread principal do renderizador na CPU 6 dentro do conjunto 4–11. `F40_PAREAMENTO=quadro` alterna os desenhadores a cada quadro, usando uma superfície por instância. Para reproduzir a rechecagem da F40, use um patch. A [F43](../repasse-deterministico/README.md) entrelaça os três patches da A8 no mesmo replay com duas cópias do controle.

Com `F40_REPLAYS=3`, a tomada guarda a mediana de três medidas de cada quadro. O resumo `--metrica porQuadro` calcula o delta pareado de cada pose e usa a mediana desses deltas. O resumo padrão também mostra a redução no tempo total estimado pela soma das medianas. A modalidade entrelaçada só atribui tempo de parede a cada variante, pois as mesmas tarefas do renderizador executam todas elas.
