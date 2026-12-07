# F74 · A espera entre quadros muda a composição do 3D na RTX

Em 07/12/2026 no surge, a F74 reproduziu o desvio de `b1aacce` e preparou a correção local `7a0ea65f4b08f72fd6600c863e7e259fdea5eb2f` em `fix/pr-worker-testar-v27-2`.

## A sequência até o quadro 78

Tudo Caro, 1.000 bolinhas, 3D, câmera seguindo e depois zoom 0,04, com cortes, 1.280 × 720 CSS, DPR 2, RTX. A fita avança 29,125 ms por quadro na fase de seguir e fixa o custo dos ladrilhos em 2 e 9 ms. A numeração começa em zero. A abertura em Simples é medida à parte, enquanto a física carrega.

| Medida | v2.7 `0741412` | `b1aacce` com Worker | `b1aacce` sem Worker |
| --- | ---: | ---: | ---: |
| Abertura e quadros 3D até o 78 | 1 + 79 | 1 + 79 | 1 + 79 |
| Comandos no Canvas 3D até o 78 | 832.960 | 832.960 | 832.960 |
| Comandos no quadro 78 | 9.081 | 9.081 | 9.081 |
| `clearRect` no Canvas 3D até o 78 | 0 | 0 | 0 |
| Desenhos retomados fora do RAF original até o 78 | 0 | 75 | 0 |
| RGBA igual à v2.7 na fita completa | 90/90 | 89/90 | 90/90 |

O Canvas da tela fica em 2.560 × 1.440 desde a abertura. Os hashes dos comandos de cada quadro, a ordem das fontes de `drawImage` e as identidades e o reuso dos ladrilhos, fotos e atlas coincidem ao longo dos 90 quadros. A assinatura da física, as poses e a transição de câmera também coincidem. O quadro 78 usa o passo 125 e as mesmas 25 fontes. A F73b mediu 288 pixels de diferença, de um nível por canal, para os mesmos hashes RGBA reproduzidos aqui. [Histórico](evidencias-f74/historico-rtx.jsonl.gz)

| Bloco cortado | Passo no corte | Primeiro quadro após o corte | Passo desenhado |
| ---: | ---: | ---: | ---: |
| 130 | 13 | 11 | 15 |
| 129 | 36 | 24 | 38 |
| 73 | 59 | 37 | 61 |
| 131 | 119 | 72 | 120 |

**Causa observada.** A v2.7 síncrona reproduz exatamente o hash divergente do Worker no quadro 78 se ceder uma tarefa com `setTimeout(1)` antes da pintura após Largar, mesmo com o relógio da fita fixo. Adiar a pintura do Worker para um RAF nativo também mantém esse hash. A janela de tempo real entre desenhos altera a composição acelerada. O ponto interno do raster que muda o arredondamento segue indeterminado. [Sondas de agendamento](evidencias-f74/sondas-ritmo-rtx.jsonl.gz)

## Correção

Em `externo.js`, o caminho 3D com Worker limpa o Canvas da tela em coordenadas de pixel antes de chamar o desenho existente. A limpeza começa no primeiro quadro 3D e se repete em todos, inclusive durante pausa e após cortes. A F73b mostrou que limpar só no quadro divergente não resolve.

O PR continua com três arquivos sobre a v2.7. A F74 mexe só no caminho com Worker de `externo.js`. A sequência de passos, cortes e quadros permanece a mesma da fita de referência, com a limpeza explícita do destino antes do fundo opaco.

## Conflitos nos heads locais

Simulação com `git merge-tree --write-tree` nos 15 outros PRs abertos no snapshot local de 05/12/2026 às 03h48. Onze combinam. Os PRs 1, 6 e 15 já conflitam com a v2.7, em `editor.js`, `fisica.js` e `desenho.js`, respectivamente. O PR 16 combina com a v2.7 e conflita em `externo.js` com `b1aacce` e com a F74. [Heads e resultado](evidencias-f74/conflitos.txt)
