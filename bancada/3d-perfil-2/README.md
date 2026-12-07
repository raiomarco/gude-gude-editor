# F75 · Ladrilhos custam de 36,5% a 39,3% no Testar 3D

O recorte ficou em `fix/otimizado-3d-perfil-2` (`4e07459)). Na fita, quatro das oito medianas superaram o A/A, com ganhos de 3,7% a 9,6%. Em janela, as medianas ficaram dentro do A/A. O código do ramo de correção tem o mesmo `desenho.js` do protótipo `c7d8e5e`, provado em 6.600 quadros.

Bancada de 07/12/2026 no surge. A versão medida foi `3d3cd1d` (`otimizado-2.7`), com `?worker=1`, 1.000 bolinhas, câmera seguindo a frente da corrida, DPR 1 e 1.280 × 720 CSS. O controle visual e físico foi a v2.7 (`0741412`).

## Perfil B

| Custo retirado por sonda | Maratona | Maratona com queda | Tudo Caro | Tudo Caro com queda |
| --- | ---: | ---: | ---: | ---: |
| Ladrilhos principais | **39,3%** | **36,5%** | **37,6%** | **36,6%** |
| Só a cópia dos ladrilhos | 29,3% | 28,0% | 29,1% | 28,2% |
| Textura do cenário | 28,2% | 26,3% | 23,7% | 21,4% |
| Cópia da sombra da plataforma | 22,9% | 28,4% | 20,2% | 23,1% |
| Rampa junto das paredes | 5,8% | 7,4% | 4,7% | 6,6% |
| Montagem do atlas parcial | 0,7% | 2,7% | 3,0% | 4,1% |
| A/A máximo | 2,9% | 1,9% | 3,3% | 4,3% |
| Base, ms por quadro | 68,9 | 76,3 | 100,3 | 98,2 |

[Tomadas dos três pares](evidencias/sondas-b-principais.jsonl.gz) · [Resumo das sondas](evidencias/sondas-b-principais-resumo.jsonl)

Doze sondas complementares, com dois pares por caso, detalharam a plataforma, a queda, as bolinhas e as peças soltas. Retirar só a pintura nos ladrilhos novos economizou de 7,6% a 10,2%. O borrado que restou nos quadros com cortes respondeu por 8,9% na Maratona e 5,9% na Tudo Caro. Todas as sondas complementares ficaram abaixo de 15%. [Grupo 1](evidencias/sondas-b-grupo-2.jsonl.gz) · [Grupo 2](evidencias/sondas-b-grupo-3.jsonl.gz) · [Resumo](evidencias/sondas-b-complementares-resumo.jsonl)

### Trace em janela

O trace descreve onde a CPU trabalhou em uma tomada em janela por cenário, com pelo menos 8,5 s de coleta no perfil B. O denominador inclui renderizador, composição e raster. O Worker tem uma coluna de tempo própria.

| Trecho ou métrica | Maratona | Maratona com queda | Tudo Caro | Tudo Caro com queda |
| --- | ---: | ---: | ---: | ---: |
| Ladrilhos, CPU | 49,8% | 28,0% | 9,6% | 12,1% |
| Sombra da plataforma, CPU | 0,1% | **43,4%** | 0,1% | **47,2%** |
| Commit do renderizador, CPU | 28,2% | 8,2% | 33,0% | 6,2% |
| Eventos da categoria Skia, CPU inclusiva | 27,8% | 20,6% | 28,1% | 17,8% |
| Worker, CPU por quadro | 30,5 ms | 95,1 ms | 48,6 ms | 128,0 ms |
| Quadros completos | 98 | 28 | 83 | 22 |

Com cortes, o trace concentra o custo síncrono na sombra da plataforma. A chamada de cópia pode sincronizar o borrado pendente. A janela rastreada passou por cinco cortes na Maratona e quatro na Tudo Caro. A fita passou por dois e três, respectivamente. [Resumo](evidencias/perfil-janela-b-resumo.jsonl) · [Tomadas](evidencias/perfil-janela-b.jsonl.gz)

## Como os custos foram atribuídos

A fita reaplica a física gravada pelo Worker. Cada par roda a mesma sequência de 24 quadros medidos, com um intervalo de 100 ms no relógio do desenho. A câmera projeta as bolinhas no caminho da pista, acompanha a mais adiantada e passa por vários zooms. As cenas com queda aplicam cortes pelo Worker.

Cada sonda remove um grupo de comandos. O percentual é a mediana da economia relativa à média das duas tomadas de controle de cada par. O A/A máximo é a maior diferença relativa entre esses dois controles. A leitura de um pixel força o Canvas a terminar a pintura. Uma cópia pode pagar pela pintura pendente na tela de origem. Por isso, os percentuais se sobrepõem.

A parte cronometrada do perfil B usa CDP a 4×. A montagem e a liberação dos grupos ocorrem com taxa 1×. O Node fica na CPU 28. O Chromium em janela X11 roda no Xvfb, com 4 GiB de limite, CPUs 20–27 em software e CPUs 4–11 na RTX.

## Protótipos

As três ideias foram recortar a cópia pelo alfa lido do ladrilho, delimitar o ladrilho pela geometria e recortar a cópia da sombra por faixas. Todos os caminhos de produção experimentais usaram a sonda `usaRasterDeCobertura` para restringir a mudança ao raster de software conhecido.

O primeiro piloto comparou cada variante com a v2.7 em 330 quadros, sempre a 1.280 × 720 CSS. Usou DPR 1 sem queda e DPR 2 com queda nas duas pistas. As assinaturas e poses da física e as aberturas coincidiram em todas as variantes.

| Variante | SHA | Quadros com RGBA diferente | Redução na fita B, dois pares |
| --- | --- | ---: | ---: |
| Recorte na cópia do ladrilho pelo alfa | `a64f462` | 39 | — |
| Recorte na cópia pela geometria | `4bc05c3` | 6 | 6,7% a 11,8% |
| Recorte da pintura no canvas de origem | `ed4172d` | 41 | −2,1% a 4,5% |
| Recorte por faixas na cópia da sombra | `d9b14b4` | 129 | 5,0% a 10,3% |
| Criação e cópia só dos ladrilhos com cobertura | `941700c` | 1 | −1,5% a 1,7% |
| Recorte da pintura mantendo a origem do canvas | `82c9224` | 17 | −0,3% a 1,7% |
| **Recorte da cópia mantendo a origem do canvas** | `9e6e6a4` | **0** | **3,5% a 11,7%** |

[Prova com alfa](evidencias/piloto-alfa.jsonl.gz) · [Primeira série de RGBA](evidencias/pilotos-prova.jsonl.gz) · [Segunda série de RGBA](evidencias/pilotos-2-prova.jsonl.gz) · [Primeira fita](evidencias/pilotos-fita-b-resumo.jsonl) · [Segunda fita](evidencias/pilotos-2-fita-b-resumo.jsonl)

A variante selecionada calcula os limites direito e inferior da geometria do ladrilho com folga para a amostragem. Aplica um recorte em pixels inteiros desde `(0, 0)` e conserva a transformação e o `drawImage` original, inclusive a borda que cobre as emendas. A revisão `d384fc1` remove o cálculo dos dois limites que essa cópia já dispensava.

A primeira matriz de `d384fc1` passou nos 3.300 quadros da RTX e em 3.299 dos 3.300 quadros em software. A diferença reapareceu no quadro 8 da Tudo Caro com cortes, em 1.920 × 1.080 CSS e DPR 2. O quadro ficou no passo 10, antes do primeiro corte no passo 13.

A v2.7 repetiu o RGBA em duas corridas novas. `3d3cd1d` coincidiu com as duas. Na candidata, um pixel em `(1971, 1270)` mudou de 97 para 98 no canal azul. O pixel ficou a 171 px ou mais dos limites verticais dos recortes e a 203 px ou mais dos horizontais. As assinaturas e as poses da física coincidiram. [Primeira matriz](evidencias/matriz-d384fc1-resumo.jsonl) · [Corridas de isolamento](evidencias/isola-quadro8.jsonl.gz) · [Pixel](evidencias/quadro-8-pixels.json)

A revisão `c7d8e5e` aplica o recorte somente em software com DPR 1. Todo ladrilho é pintado por inteiro. Assim, o cache também pode abastecer a cópia integral quando a janela muda de densidade.

Um piloto adicional em software, a 1.280 × 720 e DPR 1, comparou duas variantes. Encurtar os argumentos de `drawImage` (`882f425`) mudou 51 dos 330 quadros. Recortar só quando a área visível cai mais de um quinto (`3d4ea98`) repetiu os 330 quadros. Em dois pares de fita B, esse limiar ganhou 2,7 pontos percentuais sobre `c7d8e5e` na Tudo Caro com queda. Nos outros três cenários o ganho variou em até 0,5 ponto percentual. O ramo local ficou com `c7d8e5e`, que tem a matriz completa e cinco pares por cenário. [RGBA do piloto](evidencias/alternativas-prova.jsonl.gz) · [Fita do piloto](evidencias/alternativas-fita-b-resumo.jsonl)

## Prova de RGBA e física

A matriz usa 320 × 239, 585 × 464, 911 × 697, 1.280 × 720 e 1.920 × 1.080 CSS, DPR 1 e 2, com e sem cortes nas duas pistas. Cada caso inclui a porteira, 48 quadros seguindo a 29,125 ms, 12 quadros de câmera parada e 12 enquadramentos de turbos. As cenas com cortes acrescentam 15 quadros após o corte de um piso ocupado. A decisão interna de pintar ladrilhos alterna custos fixos de 2 e 9 ms.

Cada quadro compara o SHA-256 de todo o RGBA, o SHA-256 das poses e a assinatura da simulação. Também compara os passos e IDs dos cortes. A v2.7 roda a física na página. A candidata usa `?worker=1`. A referência contém duas corridas concordantes da v2.7 por caso e pelo menos cinco aberturas da Maratona por caso na RTX.

| Raster | Casos | RGBA igual | Física igual | Aberturas iguais | Cortes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Software | 40 | 3.300/3.300 | 3.300/3.300 | 40/40 | 80 |
| RTX 4090 Laptop | 40 | 3.300/3.300 | 3.300/3.300 | 40/40 | 80 |

A RTX confirmou o Canvas 2D e o raster acelerados. A Tudo Caro com cortes passou nos 900 quadros das dez configurações nesse backend. O patch de aplicação ficou em `desenho.js`. [Software](evidencias/prova-b.jsonl.gz) · [RTX](evidencias/prova-rtx.jsonl.gz) · [Resumo](evidencias/prova-resumo.jsonl)

A bateria longa na CPU 28 repetiu as 43 referências históricas de física em Node, incluindo pistas de estresse e quedas. [Assinaturas](evidencias/fisica-node.log.gz)

## Desempenho contra `3d3cd1d`

Os ensaios usam `?worker=1`, 1.000 bolinhas, câmera seguindo, DPR 1 e 1.280 × 720 CSS. O perfil C usa CDP a 6×. A fita reaplica 18 quadros e mede o desenho mais a sincronização por leitura de um pixel.

Cada tomada em janela roda o Testar por pelo menos 6,2 s depois do aquecimento. Com queda, a coleta espera pelo menos dois cortes. Na janela B, cada um dos cinco pares abre dois controles novos. Na C, seis controles intercalam cinco candidatas e os controles internos participam de dois pares.

O ganho é a mediana dos cinco deltas relativos à média dos controles de cada par. O negrito indica magnitude acima do maior A/A daquele caso. Os tempos e FPS brutos das tabelas são medianas calculadas por coluna.

### Fita, tempo por quadro

| Perfil | Cenário | Base → candidata (ms) | Redução mediana | A/A máximo | Pares melhores |
| --- | --- | ---: | ---: | ---: | ---: |
| B | Maratona | 67,0 → 59,1 | **+9,5%** | 5,0% | 5/5 |
| B | Maratona com queda | 99,3 → 93,9 | +10,0% | 13,7% | 5/5 |
| B | Tudo Caro | 101,1 → 97,7 | **+3,7%** | 2,4% | 5/5 |
| B | Tudo Caro com queda | 109,6 → 104,4 | +4,7% | 7,0% | 5/5 |
| C | Maratona | 123,9 → 112,3 | **+9,4%** | 2,7% | 5/5 |
| C | Maratona com queda | 120,9 → 109,5 | **+9,6%** | 3,9% | 5/5 |
| C | Tudo Caro | 206,2 → 207,6 | +2,7% | 4,6% | 4/5 |
| C | Tudo Caro com queda | 173,2 → 167,2 | +4,3% | 5,6% | 5/5 |

### Janela, FPS e p95 do intervalo

| Perfil | Cenário | FPS, base → candidata | Ganho de FPS | A/A de FPS | p95, base → candidata (ms) | Redução do p95 | A/A do p95 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| B | Maratona | 11,8 → 10,6 | −13,4% | 40,3% | 124,6 → 170,8 | −38,9% | 45,3% |
| B | Maratona com queda | 3,0 → 2,9 | +2,7% | 19,4% | 1551,2 → 1614,1 | −4,6% | 20,5% |
| B | Tudo Caro | 10,2 → 10,3 | +7,2% | 18,1% | 139,5 → 119,2 | +5,6% | 63,0% |
| B | Tudo Caro com queda | 2,7 → 2,7 | +1,6% | 27,9% | 1870,0 → 1820,3 | +1,8% | 42,3% |
| C | Maratona | 8,6 → 8,9 | +3,1% | 4,2% | 157,8 → 130,8 | +16,3% | 30,3% |
| C | Maratona com queda | 2,5 → 2,7 | +9,5% | 21,5% | 1810,3 → 1725,5 | +3,6% | 36,4% |
| C | Tudo Caro | 7,3 → 7,5 | +3,4% | 24,6% | 208,2 → 156,9 | +23,9% | 54,2% |
| C | Tudo Caro com queda | 2,1 → 2,2 | +15,4% | 39,7% | 2397,2 → 2238,9 | +2,9% | 43,5% |

A fita teve 39 de 40 pares mais rápidos. Quatro das oito medianas passaram o A/A máximo. Na janela, todas as medianas de FPS e p95 ficaram dentro do A/A. A maior queda de FPS ocorreu na Maratona sem cortes em B, com −13,4% diante de A/A de 40,3%. O maior aumento de FPS ocorreu na Tudo Caro com cortes em C, com +15,4% diante de A/A de 39,7%.

[Fita B](evidencias/fita-b.jsonl.gz) · [Fita C](evidencias/fita-c.jsonl.gz) · [Janela B](evidencias/janela-b.jsonl.gz) · [Janela C](evidencias/janela-c.jsonl.gz) · [Resumo](evidencias/tempo-resumo.jsonl)

## Reproduzir

Os ensaios servem as árvores Git pelo loopback. O Chromium cobre software, ou a RTX via ANGLE/Vulkan. O script valida o backend, registra o PID da tomada com `flock` e bloqueia outra unidade do GUDE ou `load1` acima de 60.

```bash
tmp_f75=$(mktemp -d /tmp/gude-f75-repetir.XXXXXXXX)
alvo_f75=c7d8e5e
rodar_f75() {
  local nome=$1 modo=$2 perfil=$3 ref=$4
  shift 4
  systemd-run --user --wait --collect --unit="gude-f75-repetir-$nome" \
    --working-directory="$PWD" "$@" \
    -p "StandardOutput=append:$tmp_f75/$nome.jsonl" \
    /usr/bin/bash bancada/3d-perfil-2/executar.sh "$modo" "$perfil" "$tmp_f75" "$ref"
}

rodar_f75 sondas fita b 3d3cd1d --setenv=F75_PARES=3 \
  --setenv=F75_SONDAS=cenario,sombra-plataforma,ladrilhos,copia,rampa,montagem-atlas
rodar_f75 sondas-2 fita b 3d3cd1d --setenv=F75_PARES=2 \
  --setenv=F75_SONDAS=plataforma,sombra-piso,borrado-queda,queda,pintar-bolinhas,sombra-bolinhas,topos-postes
rodar_f75 sondas-3 fita b 3d3cd1d --setenv=F75_PARES=2 \
  --setenv=F75_SONDAS=turbos,portais,rotores,canhoes-corpo,bolinhas-caindo
rodar_f75 trace perfil b 3d3cd1d --setenv=F75_SKIA=1 --setenv=F75_MS=8500
for perfil_f75 in b rtx; do
  git show "9b17200:bancada/3d-atlas/evidencias/prova-$perfil_f75.jsonl.gz" |
    gzip -dc > "$tmp_f75/referencia-$perfil_f75.jsonl"
  rodar_f75 "prova-$perfil_f75" prova "$perfil_f75" "$alvo_f75" \
    --setenv="F75_REFERENCIA=$tmp_f75/referencia-$perfil_f75.jsonl" \
    --setenv=F75_PROVA_PISO_OCUPADO=1 --setenv=F75_PROVA_DT=29.125 \
    --setenv=F75_TAMANHOS=320x239,585x464,911x697,1280x720,1920x1080
done
for modo_f75 in fita janela; do
  for perfil_f75 in b c; do
    rodar_f75 "$modo_f75-$perfil_f75" "$modo_f75" "$perfil_f75" "$alvo_f75" \
      --setenv=F75_PARES=5 --setenv=F75_QUADROS=18 --setenv=F75_MS=6200
  done
done

rodar_f75 fisica fisica b HEAD

python3 -I bancada/3d-perfil-2/resumir.py sondas "$tmp_f75"/sondas{,-2,-3}.jsonl
python3 -I bancada/3d-perfil-2/resumir.py perfil "$tmp_f75/trace.jsonl"
python3 -I bancada/3d-perfil-2/resumir.py prova "$tmp_f75"/prova-{b,rtx}.jsonl
python3 -I bancada/3d-perfil-2/resumir.py tempo "$tmp_f75"/{fita,janela}-{b,c}.jsonl
```
