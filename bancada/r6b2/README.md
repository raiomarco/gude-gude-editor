# R6b-2 · Portes para a v2.95

Base `b340a533a79563364de8735aaa85bf66395daf67`. As quatro branches são independentes. [Refs e SHAs](evidencias/refs.tsv) · [Diff stat](evidencias/diff-stat.txt) · [Merge-tree](evidencias/merge-tree.txt)

- PR 7 · Leituras do Rapier. O porte preserva o CCD acima de 16 m/s e a busca de portais da v2.95. Cada leitura reutiliza o vetor do passo até copiar seus números. O turbo invalida a leitura anterior.
- PR 11 · Montagem do editor. Cherry-pick limpo.
- PR 14 · Reuso do editor. A abertura e o Testar preservam `jogo`, que também entra na chave de montagem. Salvar e gerar código mantêm o fluxo v2.95. O Testar remonta se a análise guardada tiver um erro de campo, pois sua montagem usa as próprias opções.
- F92b · Índice de avisos. Dois cherry-picks limpos preservam o limiar de 4 canhões e 48 pisos, a ordem da busca e o retorno à busca direta se o piso exceder o limite da grade.

A janela Xvfb confirmou o Canvas e raster acelerados na RTX 4090, com ANGLE e Vulkan. [Sonda](evidencias/rtx.jsonl)
