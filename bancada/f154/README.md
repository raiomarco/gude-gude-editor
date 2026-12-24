# F154 · tocar numa peça monta os controles duas vezes

Código (v2.97, `d0b95eca`): o `pointerdown` chama `comecarAMover` (`editor.js:2264`), que chama `mostrarPainel()`; o `pointerup` chama `mostrarPainel()` de novo em `editor.js:2458`, com ou sem movimento.

## Plano, escrito antes dos números

- Tela de 412 × 915, DPR 2, CPU 4×, toque emulado pelo protocolo de depuração (80 ms encostado, sem mover), sem janela, `nice -n 15`.
- `medir.mjs` instrumenta só a cópia servida da memória; o código do projeto não muda.
- Pistas: `cima1` (16 peças) e `tudo-caro` (200 peças). A peça fica desmarcada antes de cada toque, para o toque sempre escolhê-la.
- Peças: Curva e a com mais parâmetros. Em `cima1` é o Salão (10 parâmetros, 4 barras com o giro). Em `tudo-caro`, a Roleta é a que monta mais barras (5) e vale para a regra; o Salão, com mais parâmetros no total, vai junto.
- 20 toques por peça, em trios intercalados: `a`, `b` (iguais) e `plantado` (+5 ms na `mostrarPainel`). Ruído = mediana de |a − b|.
- `segunda` = duração da chamada feita no `pointerup`. `pintura` = do `pointerup` até logo depois do quadro seguinte; anda em degraus de um quadro (~16,7 ms), então 5 ms podem não aparecer nela.
- Regra: mediana da `segunda` abaixo de 4 ms, ou dentro do ruído, arquiva.

## Resultado: arquivar

| Pista | Peça (barras) | 2ª `mostrarPainel` | Ruído | p90 | `pointerup` → pintura | Ruído | +5 ms plantados |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `cima1` | Curva (4) | 0,85 | 0,40 | 1,20 | 17,9 | 0,9 | +4,90 |
| `cima1` | Salão (4) | 0,80 | 0,30 | 1,00 | 17,9 | 0,5 | +5,00 |
| `tudo-caro` | Curva (4) | 0,80 | 0,30 | 1,30 | 19,2 | 1,2 | +4,90 |
| `tudo-caro` | Roleta (5) | 0,90 | 0,30 | 1,30 | 18,7 | 0,9 | +4,90 |
| `tudo-caro` | Salão (4) | 0,80 | 0,30 | 1,10 | 18,4 | 1,3 | +5,05 |

Medianas em ms, 20 toques por linha. O freio de CPU foi conferido: a mesma conta levou 3,84× e 4,17× mais tempo. Os 5 ms plantados aparecem inteiros na chamada e somem na pintura (−0,5 a +0,65 ms), porque ela espera o quadro. Carga de 1 min: 10,1 a 13,1 em 18 núcleos.
