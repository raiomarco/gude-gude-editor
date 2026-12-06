# F60 — editor integrado à otimizada v2.7

Em 06/12/2026 no surge, `6e8594b` integra sobre `316d0cf` as marcas visíveis (`9183ca2`) e o índice de seleção (`230f10b`). A página `3801628` parte de `ca84af3` e contém o mesmo `editor.js`. Não houve push.

## Desempenho

Fita determinística da F42, 200 peças, DPR 1, cinco pares com duas instâncias de controle A/A e três replays por posição, janela Xvfb. Os números são redução mediana pareada de tempo de emissão e leitura; o A/A é o maior desvio mediano dos controles entre as cinco rodadas. B usa CPU 4× e Canvas em software; RTX usa CPU 1× e Canvas acelerado.

| Gesto | B: ganho (maior A/A) | RTX: ganho (maior A/A) |
| --- | ---: | ---: |
| Câmera perto | 22,4% (5,8%) | 42,9% (13,3%) |
| Câmera longe | 6,7% (3,1%) | 12,9% (12,5%) |
| Zoom perto | 14,3% (4,8%) | 16,8% (14,4%) |
| Seleção longe | 6,5% (5,5%) | 6,6% (11,8%) |

Todas as séries tiveram 5/5 pares positivos; a seleção RTX ficou dentro do A/A. O ganho da câmera longe na RTX supera o A/A por 0,4 ponto percentual, portanto é marginal. [Dados B](evidencias/medidas-b.jsonl) · [dados RTX](evidencias/medidas-rtx.jsonl).

## Página — Testar

`3801628`: 256/256 quadros idênticos por perfil, software e RTX; em cada DPR e estado do Worker, 64/64. Simples e 3D, com e sem queda; RGBA e pose, com passo e relógio controlados. [Software](evidencias/software-testar.jsonl) · [RTX](evidencias/rtx-testar.jsonl). O ensaio lê os iframes da página; é uma prova determinística, não uma medição de cadência.

## Física

O conferidor da F55 comparou a candidata com as quatro referências da bancada: **43/43 casos iguais**, incluindo 16 com queda. [Registro](evidencias/fisica.log). O ensaio usa as referências empregadas na auditoria anterior da v2.7; o código de física e blocos é idêntico ao de `316d0cf`.

## Editor isolado em software e RTX

Em cada perfil, A/A da v2.7 e candidata: 1.200/1.200 quadros por DPR em cada lado, somando Worker desligado e opção ligada, custos fixos de 2 e 9 ms. A matriz inclui arrasto, câmera, zoom, seleção, geração, colagem e desfazer. [Software](evidencias/app-software.tar.gz) · [RTX](evidencias/app-rtx.tar.gz).

As provas solicitadas terminaram sem divergências; a publicação fica com a liderança.

## Editor da página em software e RTX

Em cada perfil, os iframes `original/` e `otimizado/` da página `3801628` coincidiram em 223/223 quadros para cada combinação de DPR 1 e 2, custo de 2 e 9 ms e opção de Worker desligada ou ligada. O roteiro da F55 cobre arrasto, zoom e geração. [Software](evidencias/pagina-editor-software.tar.gz) · [RTX](evidencias/pagina-editor-rtx.tar.gz). Os iframes do editor foram criados pela bancada em contextos separados; o Testar acima foi exercitado na página de comparação.
