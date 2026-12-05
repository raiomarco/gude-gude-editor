# Poupa o trabalho no cano dos funis

Quando a boca enche, centenas de bolinhas ficam no mesmo lugar embaixo dela. Seus colisores continuam no Rapier com grupo zero. O motor guarda os pares e já recusa o contato pelo grupo. A mudança evita repetir esse cálculo até um dos grupos mudar e usa os elos do grafo para remover pares diretamente, mantendo a ordem de resolução da v2.7.

O funil guarda os pinos, o buraco e as vizinhas da boca por célula. A boca confere a fila no mesmo instante e sorteia a mesma posição e saída de antes.

## Rascunho local

- Branch `pr/funis`, commit `938af14e80c35180e0357de03477ac61c5ad2443`.
- Um commit sobre `0741412b3718c35160bdf19aa8605f431ff12896`, autor Marco Antonio Leal Lobão.
- A física reproduziu as 43 referências de `bancada-2.7`, incluindo extras, estresse e queda. A variante integrada reproduziu 14 snapshots do Rapier em dois mapas congestionados. As duas variantes reproduziram 112 quadros cada, com câmera de perto e pista toda, incluindo deslocamento e zoom.

## Medições

Cinco pares na base otimizada, CPU 20 do surge, 30 s de corrida e 1.000 bolinhas. Funis passou de 19,08 para 12,19 ms/passo, com 688 → 319 passos acima de 16,7 ms. Funil com pinos passou de 12,38 para 10,55 ms/passo, com 461 → 329 passos acima do limite e p99 de 59,47 → 70,82 ms.

A tomada de confirmação abaixo é um par separado sobre a v2.7 pura, com 1.000 bolinhas. Tempos em ms.

| Pista | Média | p95 | p99 | Pico | Passos > 16,7 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Funis | 28,51 → 19,86 | 63,47 → 41,97 | 119,55 → 63,19 | 276,78 → 213,25 | 1.304 → 740 |
| Funil com pinos | 19,11 → 16,86 | 81,84 → 49,96 | 197,36 → 104,47 | 464,87 → 431,45 | 396 → 609 |

A [receita do spike](../spike-funis/README.md) lista os comandos e as referências. Código dos instrumentos em [conferir.mjs](../conferir.mjs), [ab.mjs](../ab.mjs), [sondar.mjs](../spike-funis/sondar.mjs), [snapshots.mjs](../spike-funis/snapshots.mjs) e [compilar-rapier.sh](../spike-funis/compilar-rapier.sh).

## Encaixe com as outras branches locais

Conferi 18 heads distintos com `git merge-tree`, incluindo os heads do fork já disponíveis localmente.

| Branch | Arquivo | Resultado |
| --- | --- | --- |
| `pr/leituras-rapier` | `rapier2d-compat-0.14.0.es.js` | Conflito novo. O blob muda no mesmo arquivo em que entram os getters. O empacotador permite trocar só o WASM na cola daquela branch. |
| `pr/pas-rapidas` | `fisica.js` | Conflito já presente ao simular merge da própria v2.7 com essa branch. A candidata sobre a otimizada já exercita os dois caminhos juntos. |
| `pr/queda-ladrilhos` | `desenho.js` | Conflito já presente com a v2.7. O commit de funis preserva esse arquivo. |

Os outros 15 heads passaram no merge simulado. Os heads conferidos estão no [recibo de conflitos](../spike-funis/conflitos.json).
