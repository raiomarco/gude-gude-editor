# F87 — O p95 de Tudo Caro melhora na RTX sem Worker

A comparação principal repete a carga da F86 com oito pares por pista. A candidata é `b47d3df` e os dois controles são cópias de `fbe8957`. A piora de p95 antes vista em Tudo Caro fica compatível com a variação entre tomadas. A nova série registra p95 menor em sete dos oito pares, cinco acima do A/A do próprio par. [Tomadas](evidencias/pares-rtx.jsonl.gz) · [Pares e medianas](evidencias/resumo-pares-rtx.jsonl)

## RTX sem Worker

As duas pistas usam 1.000 bolinhas, Chromium 159 em X11 com a RTX e CDP em CPU 4×. Maratona usa DPR 1 sem queda e Tudo Caro usa DPR 2 com cortes. Cada janela é de 8,5 s e aguarda dois cortes quando há queda. O controle por par é a média das duas cópias da base. O A/A é a diferença absoluta entre as cópias, dividida pelo controle, e a régua do cenário é a mediana dos A/A. Os deltas também são medianas de pares. Um delta positivo representa melhora.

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
