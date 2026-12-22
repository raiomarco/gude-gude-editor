# F142: reaproveitar, no arrasto, as peças dos blocos que não mudaram

Código em `v297/arrasto-reuso`, direto sobre a v2.97 (`d0b95eca`), em dois commits:

1. `1db5206f` (b): a caixa da pista sai das caixas dos blocos e das paredes, sem juntar todos os pontos numa lista. Serve sozinho.
2. `44d0da98` (a): `montarPista(..., { reuso: true })`, que só `reanalisarRapido` usa.

Não depende de nenhum dos 21 PRs. O `ate` do protótipo da A29 vinha do `codificar-rapido` e não faz falta.

## Mescla

Limpa com 20 dos 21. Com o `codificar-rapido`, e portanto com a árvore dos 21, há um conflito de uma linha: a assinatura de
`montarPista`. Ficam os dois parâmetros (`ate = null, reuso = false`). `resolver-mescla.py <blocos.js>` faz isso. O commit (b) mescla limpo com todos.

## O que pode quebrar

| Risco | Resultado |
|---|---|
| Alguém escreve numa peça compartilhada | Só `desenharCanhao` (desenho da corrida) escreve: `c.ateAsParedes2`, que depende das paredes em volta. O editor usa `desenharCanhaoDeCima` e o Testar recebe a montagem completa. **Se um dia o editor passar a usar `desenharCanhao`, essa conta fica velha.** |
| `abrirEncontros` recorta paredes | Troca os arrays `pista.paredes` e `pista.blocoDaParede` e só altera cópias (`[...q.w]`). |
| Cache que passa a acertar | Nos 21, o único com uma peça como chave é `voosDasFaixas` (quadro-recorte), que só depende do canhão. Os outros usam a pista, a análise ou os arrays, sempre novos. |
| Vizinho muda a largura que chega | Entra na chave do cache da geometria: muda o `g`, e a peça é refeita. Dono e ordem: `id` é conferido, e as listas são remontadas na ordem atual. |
| Bloco que vira Portal, Botão etc. | O tipo faz parte da chave do `g`, e o teste de exclusão olha o próprio `g`. Nenhum parâmetro muda isso; o fuzz também troca `tipo` no mesmo objeto. |
| Cache de geometria cheio (mais de 400) | É esvaziado, e todos os `g` são novos: perde o ganho, não o acerto. |
| Memória | As peças ficam presas ao bloco do rascunho (`WeakMap`) até ele sumir. |

## Roteiros

Precisam das pastas extraídas (`git archive`) da base e da candidata. `PLAYWRIGHT_CORE` e `CHROME` são opcionais no Windows.

- `caixa.mjs <base> <cand>`: a conta da caixa em pistas que `montarPista` não produz.
- `fuzz.mjs <base> <cand> <semente> [--dirigido]`: montagem rápida e completa, peças congeladas.
- `editor-node.mjs <base> <cand> <semente>`: o caminho real do editor, com DOM e canvas de mentira. Compara também os comandos do canvas.
- `mutantes.mjs <cand> <saída>`: cópias com um erro de propósito, para provar que as provas acusam.
- `tempo.mjs`: o quadro inteiro no Chrome (falta a bateria).
- `imagem.mjs`: a imagem no Chrome (falta a bateria).

```powershell
# (i) tempo: 7 trios por caso
node bancada/f142/tempo.mjs <base> <cand> tempo-sw.jsonl --trios 7
node bancada/f142/tempo.mjs <base> <cand> tempo-gpu.jsonl --trios 7 --raster gpu
node bancada/f142/tempo.mjs <base> <cand> tempo-tudo.jsonl --trios 7 --raster gpu --vista tudo
# (ii) imagem: 5 tomadas
foreach ($r in 'software','gpu') { foreach ($d in 1,2) { node bancada/f142/imagem.mjs <base> <cand> imagem.jsonl --raster $r --dpr $d } }
```

Repita (i) com a árvore dos 21 e a dos 21 + este.

Cuidado com o relógio: a v2.97 desliga a abertura dos encontros no arrasto quando ela passa de 8 ms, e aí o trabalho do quadro muda.
`comEncontros`, em cada tomada, diz em que estado ela terminou; compare só tomadas no mesmo estado.
