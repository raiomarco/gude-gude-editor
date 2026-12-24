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
