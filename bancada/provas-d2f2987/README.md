# Provas da Rodada 3 — v2.5

A base é `d2f2987800b86149ab638f4e2e736eccfd47c3fb`, do Felps. A [bancada](../README.md#rodada-3--v25) descreve como recriar as cinco referências a partir de um `git archive` da base. O [quadro dos PRs](prs.tsv) registra os SHAs candidatos, os SHAs confirmados no fork e o A/B. O [arquivo de amostras](resultados.json.gz) reúne as medições brutas, as cargas e as saídas dos conferidores. A relação entre as mudanças do Felps e cada PR também está nas descrições da `prs/descricoes`.

## Como ler a medição

- Os A/B usam a v2.5 pura do lado A e um PR isolado do lado B, exceto os explicitamente identificados como integração. Os testes curtos de queda usam 180 quadros e 20 quadros de aquecimento, duas rodadas por câmera. São medições da Maratona com 1.000 bolinhas em 1.280 × 720, DPR 1. A queda nesse roteiro representa uma hipótese sobre o `corrida.js` fechado da live.
- Os processos de Node 26.13.1 rodaram na CPU 2. Chromium 157.0.8103.38 rodou nas CPUs 4–11, com ANGLE/Vulkan na RTX 4090 Laptop e limite de 4 GiB por escopo systemd. As amostras registram as cargas de 1, 5 e 15 minutos. A primeira tomada do #13 oscilou no 3D e foi refeita em três pares alternados.
- A v2.5 já faz o reaproveitamento das posições das pás proposto pelo #6. No rebase, sobrou a margem de arredondamento da caixa. O ganho residual mediano foi de 1,3%, dentro da variação. O #15 passou nas provas visuais, mas o A/B curto foi misto, com ganho pequeno seguindo a frente e piora na vista inteira. Os dois permanecem abertos, com seus heads anteriores no fork.

## Integração I4

A integração reproduziu as 43 referências de física. A matriz de queda tem 714 cortes, 850 estados do desenho e oito ensaios de isolamento. Os snapshots do Rapier, as grades de início e os descritores dos corpos coincidiram na Maratona, na pista de peças da v2.5 e na pista de portal. As duas recuperações do Worker foram exercitadas.

O Chromium conferiu 384 quadros sem queda, 162 com queda, 16 miniaturas, 84 quadros no Worker com queda e 24 quadros na prova de pista guardada. A prova de fechamento liberou os ladrilhos fixos, um atlas e quatro rampas na configuração integrada. A bancada do editor também conferiu três PNGs do arrasto e os fluxos de abrir, gerar, testar, mudar e reabrir, incluindo o código legado fora do campo e uma alça laranja.

| Caso | v2.5 | I4 v2.5 |
| --- | ---: | ---: |
| Tempo médio por passo, Cima1 | 5,035 ms | 4,187 ms |
| Tempo médio por passo, Maratona | 5,484 ms | 4,612 ms |
| Primeiro mundo da Maratona, mediana | 3.692 ms | 246 ms |
| Segundo mundo da mesma Maratona, mediana | 3.517 ms | 35 ms |
| p95 de desenho com queda, pista toda | 298,2 ms | 52,4 ms |
| p95 de desenho com queda, seguindo | 273,8 ms | 67,1 ms |

O ensaio de queda da integração usa física e desenho da própria versão em cada lado. Os dois lados deram assinatura `e5e38cd7` com treze cortes no trecho. O load1 variou de 5,23 a 6,33.

O A/B de física acima usa a repetição com cinco pares de 480 passos, 1.000 bolinhas e processos novos. A primeira tomada de três pares teve oscilação na Maratona. As duas tomadas ficaram no arquivo de amostras.

## Pages

O original tem 17 dos 18 arquivos iguais ao `d2f2987`. A diferença é o gancho em `original/externo.js`. O otimizado tem os ganchos da demo e de coleta de assinaturas no Worker. A cópia local passou nos quatro ensaios com Maratona e 1.000 bolinhas, nos dois motores ao vivo e em 24 quadros do Apocalipse com Worker.
