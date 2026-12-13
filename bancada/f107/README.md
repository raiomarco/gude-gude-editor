# F107 · ajustes sobre a v2.95

Base de produto `b340a53`. A auditoria parte de `f20e2f8` da bancada. Cada candidata parte do head indicado na revisão. Os ramos de PR e o upstream ficam intactos.

## Grade fina · PR 8

A F99a já entregou os pedidos da A12 em `782cf6a84e2d4d3a759a0cb30d856f2d4a2e7841`. O [diff de comentários](evidencias/grade-fina.diff) contra `b14b3d7` inclui as duas remissões entre montarCelulas e refazerCelula, as datas do porte, os números da A12 e da R6b-1, 7,6 MiB incluindo o Map e a correção do valor de borda. As medições históricas do upstream sobre o parcelamento da queda conservam as datas originais. Nenhum pedido de comentário remanescente foi localizado. Não foi criada uma branch redundante.

Nova conferência com [Acorn 8.15.0](evidencias/tokens.json) encontrou os mesmos 23.772 tokens, em tipo e texto, e a mesma árvore sem posições. A [física](evidencias/fisica-grade-fina.log) repetiu 44/44 casos e 6/6 sondas. Não há ganho novo a medir.

[Instruções de reprodução](REPRODUZIR.md) · [Execuções](evidencias/etapas.tsv)
