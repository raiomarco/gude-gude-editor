# Worker na otimizada v2.7 — F55

Em 06/12/2026, no surge, a candidata partiu de `c346370` e recebeu o Worker de `b1aacce`. A branch `otimizado-2.7-worker` está em `316d0cf`; `pages-2.7-worker` está em `ca84af3`. A publicação depende das provas abaixo.

## Reabertura do Testar

Na primeira sonda em software, Cima1 com 200 bolinhas e DPR 1 divergiu da v2.7 em 6 dos 66 quadros, todos depois de voltar e abrir o Testar de novo; o A/A foi igual. O resultado foi igual com o Worker ligado e desligado. A própria otimizada anterior `c346370` repetiu as mesmas seis diferenças e os mesmos hashes. Ao invalidar a pista montada ao sair do Testar, a candidata `316d0cf` passou nos 66 quadros com Worker ligado e desligado. As três tomadas estão em `evidencias/`.

## Física

O conferidor passou em 43/43 casos, dos quais 16 com queda, contra as referências da v2.7. A execução usou `c8ea9c0`; o commit seguinte `316d0cf` só altera a invalidação da pista ao sair do Testar, sem alterar os arquivos de física.

## Provas concluídas

- Testar em software e na RTX, matriz F52: em cada perfil e DPR, 1.056/1.056 quadros iguais no A/A e com Worker ligado e desligado. Os dados de software estão em `evidencias/software.jsonl` e `evidencias/software-restante.jsonl`; a primeira unidade foi interrompida após 22 casos para antecipar a prova da página, registrou falhas de navegador fechado nos dez restantes e a segunda concluiu esses dez. Na RTX, a pausa real foi de 200 ms por quadro (`evidencias/rtx.jsonl`).
- Editor com relógio fixo, matriz F50: em software e na RTX, 220/220 quadros iguais em cada DPR; custos fixos de montagem de 2 e 9 ms.
- Página em software e na RTX: modos simples e 3D, Worker ligado e desligado, assinaturas iguais entre as pontas; o roteiro também verificou modo ao vivo. São provas funcionais, não medições pareadas de ganho.

## Desempenho com janela

Maratona com 1.000 bolinhas, cinco pares A/B e cinco pares A/A de 20 s por modo, com ordem alternada e contextos novos. O perfil B usa Canvas em software e CPU 4× via CDP. A coluna de ganho é a mediana das diferenças de FPS dentro dos pares; o A/A é a maior diferença absoluta entre os controles. FPS e ritmo de cada lado são medianas.

| Perfil | Modo | DPR | FPS sem → com Worker | Ganho pareado | Maior A/A | Pares acima do A/A | Ritmo sem → com |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| B | Simples | 1 | 11,69 → 23,00 | +11,21 FPS (+95,8%) | 2,38 FPS | 5/5 | 24,7% → 99,4% |
| B | 3D | 1 | 6,89 → 9,25 | +2,39 FPS (+34,5%) | 0,50 FPS | 5/5 | 18,2% → 61,7% |
| RTX | Simples | 1 | 59,70 → 60,00 | +0,30 FPS (+0,5%) | 1,45 FPS | 0/5 | 99,8% → 99,9% |
| RTX | 3D | 1 | 50,00 → 47,57 | −1,23 FPS (−2,1%) | 11,21 FPS | 1/5 | 99,0% → 97,6% |
| RTX | 3D | 2 | 43,10 → 45,50 | +2,40 FPS (+5,6%) | 17,39 FPS | 1/5 | 94,4% → 98,0% |

As diferenças medianas na RTX ficaram dentro da variação observada nos controles A/A, portanto não demonstram ganho nessa máquina. Os dados brutos estão em `evidencias/tempo-software.jsonl` e `evidencias/tempo-rtx.jsonl`. A carga de um minuto variou de 3,82 a 11,13 no perfil B e de 3,90 a 20,91 na RTX. O Chromium usou janela Xvfb, CPUs 20–27 em software ou 4–11 na RTX, Node na CPU 2 e escopo de 4 GiB.

As provas RGBA acima foram executadas nos aplicativos isolados. A prova da página verificou funcionamento e assinaturas nas duas pontas, mas não comparou diretamente os bytes RGBA dos iframes com o gancho da demo. Essa prova específica fica pendente antes de declarar a página pronta para publicação. Nenhum push foi feito.
