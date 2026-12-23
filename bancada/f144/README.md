# F144 • Lados só perto do que mudou

Candidata: `v297/lados-perto` (sobre `pr/lados-faixas` + `pr/reuso-editor`, base d0b95eca). A = as duas branches mescladas, sem o patch. V = v2.97.

Um lado é copiado quando, em relação à montagem completa anterior: (1) o bloco (pelo id) tem as mesmas paredes, com os mesmos valores e na mesma ordem, já depois dos encontros; (2) os pisos e miolos dele têm os mesmos valores; (3) nenhuma das células de 64 px dos dois pontos testados teve parede de bloco mudado, no lugar novo ou no antigo (ou a parede está fora da caixa das mudanças, longe demais para contar). O resto é refeito na hora: nada é adiado. Sem anterior, ou com anterior sem lados, a conta é a completa.

## Reproduzir

Na raiz da `aud/f144`, extraia `arvores/{V,A,C}` com `git archive` (d0b95eca, `v297/lados-perto~1`, `v297/lados-perto`), copie C em I, E e TC, e A em TA (com o cronômetro em volta de `ladosDasParedes`, como o `sed` de TC). Depois `(cd arvores && bash ../bancada/f144/arvores.sh)` e `bash bancada/f144/fila.sh`.

- `prova.mjs`: edições sorteadas com semente, anterior em cadeia, comparadas com V por `Object.is`. A árvore I só tem um contador a mais; a E tem o erro plantado (não refaz as vizinhas).
- `dirigidos.mjs`: casos escolhidos (uma pista como anterior de outra, NaN, −0, ids iguais ou ausentes, `quantas`, `campo`, encostar aos poucos).
- `fisica.sh`: os 57 casos de `conferir.mjs`.
- `tempo.mjs`/`trios.sh`: 9 trios A/B/A′, processo novo por tomada, mediana de 7 (21 no desfazer), coleta de lixo antes de cada montagem, 2 pistas por vez, load1 < 50 antes de cada tomada. `dados/trios-load-alto/` é a rodada anterior do mesmo patch, com 4 pistas em paralelo e load1 de até 73: fica como registro, não como medida.
- `fria.mjs`/`fria.sh`: só a primeira montagem de um processo novo, 30 rodadas.
- `memoria.mjs`: o que `chaoDosBlocos` acrescenta à montagem guardada.
- `resumo.mjs` e `resumo-fria.mjs`: as tabelas, a partir de `dados/`.

`dados/prototipo/` é a rodada da primeira versão do código (8eaf06a6), que percorria a grade por uma função auxiliar. Nela, `fria-*` compara B (o protótipo) e D (o laço original, que virou o patch final).
`dados/prototipo2/` é a rodada de 0865f2a0, igual ao patch final menos o atalho que vai à conta completa quando mais da metade muda. Os trios dela foram interrompidos ao achar a piora de ~1 ms no grupo da cima1. O patch final é ba4cb599, e só os arquivos direto em `dados/` são dele.
