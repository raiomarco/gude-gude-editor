# F92 · Guarda de 4 canhões e 48 pisos confirmada

Os 120 casos dos dois pares preservaram exatamente os choques e os avisos. Nos dois pares, 3 canhões com 48 pisos e 4 com 47 ficaram na busca direta. Com 4 e 48, houve uma tentativa de indexação e a grade ficou pronta. No caso de piso gigante, a tentativa ocorreu e a função usou a busca direta. Sem cruzamento, o código pulou a construção. [Prova por caso](evidencias/f92-node-prova.jsonl)

A varredura de 20 cenários reproduziu o roteiro que força a grade a partir de 2 canhões e 1 piso para medir o ponto de corte. Com geometrias espalhadas, a redução a partir de 48 pisos foi de 26,8% com 4 canhões, 29,5% com 8 e 35,9% com 16. O A/A correspondente ficou em 3,1%, 2,1% e 9,9%. As geometrias cheias deram ganhos menores ou negativos. Dois canhões e 100 pisos deram +34,6% no espalhado e −11,9% no cheio. Os resultados favorecem a guarda atual como ponto de corte conservador. [Tabela completa](tabela.md) · [Pares brutos](evidencias/f92-node-limiar.jsonl)

Reproduzido em Node no surge, CPU 20, com `avisos.mjs limiar` e `avisos.mjs prova` do diretório `roteiros` da auditoria. A unidade systemd conferiu a carga e liberou a fila ao concluir. [Unidade](evidencias/unidade.log)
