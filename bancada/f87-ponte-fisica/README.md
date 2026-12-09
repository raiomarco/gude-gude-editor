# F87 — O p95 de Tudo Caro melhora na RTX sem Worker

A comparação principal repete a carga da F86 com oito pares por pista. A candidata é `b47d3df` e os dois controles são cópias de `fbe8957`. A piora de p95 antes vista em Tudo Caro fica compatível com a variação entre tomadas. A nova série registra p95 menor em sete dos oito pares, cinco acima do A/A do próprio par. [Tomadas](evidencias/pares-rtx.jsonl.gz) · [Pares e medianas](evidencias/resumo-pares-rtx.jsonl)

## RTX sem Worker

As duas pistas usam 1.000 bolinhas, Chromium 159 em X11 com a RTX e CDP em CPU 4×. Maratona usa DPR 1 sem queda e Tudo Caro usa DPR 2 com cortes. Cada janela é de 8,5 s e aguarda dois cortes quando há queda. O controle por par é a média das duas cópias da base. O A/A é a diferença absoluta entre as cópias, dividida pelo controle, e a régua do cenário é a mediana dos A/A. Os deltas também são medianas de pares. Um delta positivo representa melhora.

O Chromium roda em escopo de 4 GiB, nas CPUs 4–11 na RTX e 20–27 no SwiftShader. O piloto usa a CPU 28. A ordem dos controles se inverte a cada par, com a candidata entre eles. As tomadas registram carga, raster e número de passos. Na F86, o pipeline da Rapier ocupou 71,7% do tempo amostrado dentro de `passo` na Maratona e 56,5% em Tudo Caro. Leituras e impulsos ficaram em 4,9% e 5,0%. As pás ficaram em 3,3% e 4,6%. O protótipo combina leituras e giros em lote, reúne o impulso principal com a leitura subsequente e reaproveita os vetores.

| Pista | Ganho de FPS / A/A | Redução de p95 / A/A |
|---|---:|---:|
| Maratona | −2,84% / 8,53% | −0,04% / 17,79% |
| Tudo Caro | +7,24% / 10,11% | +11,63% / 8,08% |

Em Tudo Caro, recortar todas as tomadas até o passo 67 deixa os mesmos três cortes em cada uma. Nesse recorte, o p95 cai 11,76%, com A/A de 12,28%. Na Maratona, o p95 do recorte até o passo 64 também fica dentro do A/A. Esse recorte controla a extensão da corrida. [Tomadas recortadas](evidencias/pares-rtx-fase-comum.jsonl.gz) · [Comparação](evidencias/resumo-rtx-fase-comum.jsonl)

## Onde ficaram os maiores intervalos

Três pares instrumentados por pista registram separadamente o passo, o pipeline Wasm, as pás, o desenho, os cortes e as tarefas do navegador. São 1.939 intervalos com marcadores que identificam o quadro e o passo. Essas tomadas ficam separadas dos oito pares principais para que o trace não entre na régua de desempenho. [Medições por quadro](evidencias/quadros-trace-rtx.jsonl.gz) · [Recortes dos traces](evidencias/traces-cauda) · [Resumo da cauda](evidencias/resumo-cauda-rtx.jsonl)

O passo 1 produz o maior intervalo nas 18 tomadas com trace. Na Maratona, o maior intervalo varia de 288 a 370 ms nos controles e de 243 a 403 ms na candidata. Em Tudo Caro, varia de 376 a 750 ms nos controles e de 432 a 503 ms na candidata. A maior parte desse intervalo está no passo da física, com o pipeline da Rapier como maior trecho individual. Cada quadro executa um passo ou fica parado nessas tomadas.

Em Tudo Caro, o primeiro corte, bloco 130 no passo 12, entra seguido do quadro do passo 13 nos nove casos de cauda. Os três pares de trace mostram intervalos 3,85%, 8,90% e 1,65% maiores nesse quadro, ante A/A de 23,34%, 28,79% e 10,86%. O intervalo inclui a remoção do bloco, o passo seguinte e o desenho dos ladrilhos e das bolinhas. O zoom efetivo variou entre tomadas, embora a fase física e o corte fossem comuns.

No passo 37 do primeiro par, após o corte do bloco 129, a candidata gastou 140,46 ms no desenho e 65,43 ms na física. Os dois controles gastaram 51,81 e 73,61 ms no desenho e 78,93 e 63,61 ms na física. Foi um pico de desenho nessa tomada. Os outros dois pares nesse passo deram diferenças de intervalo dentro do A/A. [Custos e câmera por passo e par](evidencias/pares-cauda-rtx.jsonl)

## Demais combinações da otimizada

| Raster | Pista | Worker | Pares | Ganho de FPS / A/A | Redução de p95 / A/A |
|---|---|---|---:|---:|---:|
| RTX | Maratona | Ligado | 6 | −0,91% / 6,62% | −2,22% / 6,75% |
| RTX | Tudo Caro | Ligado | 6 | +4,06% / 12,40% | +13,84% / 23,65% |
| SwiftShader | Maratona | Desligado | 4 | −11,53% / 11,92% | **−28,88% / 13,50%** |
| SwiftShader | Maratona | Ligado | 4 | −1,29% / 28,61% | **−24,77% / 19,73%** |
| SwiftShader | Tudo Caro | Desligado | 4 | −1,11% / 2,84% | +6,26% / 21,26% |
| SwiftShader | Tudo Caro | Ligado | 4 | +10,05% / 25,19% | **+12,52% / 12,08%** |

Na primeira série SwiftShader da Maratona sem Worker, limitar todas as tomadas ao mesmo número de passos mede FPS 10,54% menor, com A/A de 7,50%, e p95 36,31% maior, com A/A de 28,41%. [RTX com Worker](evidencias/resumo-otimizada-rtx-worker.jsonl) · [SwiftShader](evidencias/resumo-otimizada-software.jsonl) · [SwiftShader em passos comuns](evidencias/resumo-otimizada-software-mar-comum.jsonl)

## Porte sobre a v2.9 pura

Os quatro pares por pista e raster comparam `1df7bee` a `a174470` no Testar original. O roteiro aplica a câmera diretamente ao argumento de `desenharQuadro`. A v2.9 pura roda sem Worker no navegador. FPS e p95 ficam dentro do A/A nas quatro combinações. [RTX](evidencias/resumo-v29-a.jsonl) · [SwiftShader](evidencias/resumo-v29-b.jsonl)

| Raster | Pista | Ganho de FPS / A/A | Redução de p95 / A/A |
|---|---|---:|---:|
| RTX | Maratona | +11,20% / 17,99% | +2,80% / 13,42% |
| RTX | Tudo Caro | +11,52% / 17,35% | +11,20% / 27,45% |
| SwiftShader | Maratona | −2,64% / 21,99% | −0,03% / 18,23% |
| SwiftShader | Tudo Caro | +2,77% / 16,75% | +3,93% / 70,70% |

No Node, as três cópias alternam blocos de 12 passos na CPU 18. Cada tomada simula 25 segundos com 1.000 bolinhas e mede 1.380 passos após o aquecimento. A unidade chegou ao limite de 65 minutos depois de registrar quatro dos seis pares programados por pista. As três assinaturas de cada par completo coincidem. A mediana do tempo médio de `passo` cai de 12,20 para 9,83 ms na Maratona e de 15,56 para 13,46 ms em Tudo Caro. O tempo de CPU acompanha a queda. [Pares do Node](evidencias/ganho-node-v29.jsonl) · [Medianas](evidencias/resumo-ganho-node-v29.jsonl) · [Log da unidade](evidencias/unidade-qualificar.log)

| Pista | Redução média / A/A | Redução do tempo de CPU / A/A | Redução de p95 / A/A |
|---|---:|---:|---:|
| Maratona | +19,38% / 2,00% | +20,10% / 1,27% | +18,22% / 4,10% |
| Tudo Caro | +12,39% / 1,36% | +12,80% / 2,03% | +0,31% / 7,12% |

## Provas das revisões da F86

Os SHAs examinados nesta rodada são `b47d3df` na otimizada, `1df7bee` no porte sobre a v2.9 e `8e16ae4` na página. A página tem os mesmos blobs de física e Rapier da otimizada, em `otimizado/`. A auditoria `072c36c` registra 44/44 assinaturas na otimizada em Node e 44/44 no porte em Worker do Node. As tomadas com Worker no Chromium verificam a assinatura do próprio Worker do Testar. A F87 confere os registros desses mesmos SHAs. [Otimizada](evidencias/f86-fisica-otimizada.log) · [v2.9 em Worker](evidencias/f86-fisica-v29-worker.log) · [Referências](evidencias/f86-referencias-a174470-sha256.txt)

Todos os fluxos abaixo têm zero diferença RGBA na RTX e no SwiftShader. Nos seis cortes, os registros também conferem a câmera entregue a `desenharQuadro` e a pose. As aberturas da F73 usam as variantes produzidas pelos controles da v2.9. [Câmera](evidencias/f86-conferencia-camera.jsonl) · [Fluxos](evidencias/f86-conferencia-fluxos.jsonl)

| Fluxo | Quadros por raster sem Worker | Quadros por raster com Worker |
|---|---:|---:|
| F73 | 3.300 e 40 aberturas | 3.300 e 40 aberturas |
| Seis cortes, custos de 2 e 9 ms | 744 e 8 aberturas | 744 e 8 aberturas |
| Editor | 648 | 648 |
| R5 | 780 | 300 |
| Página lado a lado, custos de 2 e 9 ms | 512 | 512 |
| Recorte da página com câmera efetiva | 186 | — |
