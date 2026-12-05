# Reusa o recorte e o traço entre as fases dos turbos

## Rodada v2.7

O turbo guarda as peças que entram no recorte e só consulta essa seleção quando precisa gerar uma fase. Os traços da sombra usam o mesmo caminho das paredes. A foto da queda tem telas temporárias próprias, e o relevo, o piso e a máscara da rampa reaproveitam o mesmo contorno quando os ladrilhos são refeitos após um corte.

**Perfil em janela.** De `0741412` a `5334890`, gerar a fase dos 18 turbos de Tudo Caro inteira, DPR 2, caiu de 8,5 → 1,1 ms sem queda e de 12,0 → 0,5 ms com queda no quadro 7. No quadro 29, foi de 12,7 → 2,0 ms sem queda e de 11,6 → 0,7 ms com queda, com 17 turbos ativos. Os canvases das fases mantiveram as mesmas dimensões. [Perfil por quadro](../janela/f33/dados/perfil-turbos-final.jsonl.gz).

**A/B em janela.** A matriz usou três pares alternados em cada cenário, incluindo os controles sem turbo e o zoom centrado no primeiro turbo. Tudo Caro inteira sem queda em DPR 2 empatou nos intervalos de rAF acima de 20 ms. Com queda, o p95 da principal foi de 32,6 → 31,0 ms na sonda e de 36,6 → 39,4 ms com pares mistos na matriz. Considerando as duas séries, a mediana dos seis p95 foi de 34,6 → 31,9 ms. O primeiro corte também ficou misto na matriz. [Matriz](../janela/f33/matriz.md) · [Roteiro e dados](../janela/f33/README.md).

**Prova.** Os 1.008 quadros de 24 cenários coincidiram com a v2.7, incluindo as trocas de fase, o zoom em movimento, o zoom estabilizado e o controle sem turbo. As assinaturas e os estados intermediários coincidiram nos 24 casos de física. [Pixels](../janela/f33/prova-turbos.log) · [Física](../janela/f33/dados/fisica.log.gz).

**Conflitos.** `pr/camera-ladrilhos`, `pr/queda-piso` e `pr/queda-rampa` conflitam em `desenho.js`. A mesclagem com a proposta dos caminhos do simples é limpa. [Branches e SHAs conferidos](../janela/f33/conflitos.tsv).
