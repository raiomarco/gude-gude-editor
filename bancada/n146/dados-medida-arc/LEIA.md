# Medida no arc: o que há aqui

- `igual-noite-2312.jsonl`: controle `igual` de 23/12, 20h16 às 20h53. **Nenhuma rodada completa e válida; não use os tempos.** A tomada acima de 25% de CPU alheia tem `valida: false` e o `motivo`. A que tem `valida: true` está numa rodada incompleta ou com outra tomada inválida, e também não conta.
- `bloco-*`: saída e amostras de CPU de cada bloco dessa noite. A CPU alheia calculada pelo roteiro bate com a do Job do Windows, com diferença de até 2,7 pontos (40 tomadas).
- `madrugada/`: o que o `madrugada.mjs` gravar em 24/12 (`madrugada.log`, `RESUMO.md` e os brutos). Começa vazio e não usa nada da noite de 23/12.
