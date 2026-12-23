# F143b no navegador

Comandos, ordem e leitura: [RODAR.md](../RODAR.md), parte 2. **Nada rodou no Chrome ainda.**

Origem: `aud/f143-navegador` 098cfd8f, copiado do arc. O que mudou:

- `comum.mjs`: braços P, C, D e E; N (D sem folga), S (D sem `requestIdleCallback`), Z e X (controles). A sonda acompanha a folga.
- `tempo.mjs`: braços, bolinhas, espera até Largar e duração por argumento. Mede desde o clique e não espera mais a grade encher.
- `imagem.mjs`: simula `requestIdleCallback`. `pontos.json` tem as pausas por linha de células, contadas em Node na D.
- `pagina.mjs`: gesto por fatia ou por quadro; espera no máximo 5 s pela grade, confere o que há e completa.
- `lote.ps1`: tomadas por lote, parada cedo (`decidir.mjs --parar`), `-Exclusiva` com `-Ate`, thread obrigatória.
- `comparar.mjs`, `decidir.mjs`, `teste-decidir.mjs` e `sondas.mjs` são novos.

`executor.ps1` e `regua/` estão como na origem.
