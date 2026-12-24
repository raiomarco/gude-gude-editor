# P158: a árvore com tudo, em Node (24/12/2026, buck)

- **V** = v2.97, `d0b95eca`.
- **R** = `aud/integracao-28`, `36c9993c`: as `pr/*` da lista, `v297/setas-reuso`, `v297/biblioteca-uma`, `v297/montagem-guardada-2` e `v297/preload`. Sem `lados-perto` e `grade-folga`.
- **T** = `origin/aud/integracao-30`, `0a43d3de`.

R foi mesclada do zero. (As provas rodaram com `8ae27de5`; `36c9993c` é a mesma árvore, só com a linha de coautoria nos merges.) Só houve os dois conflitos previstos (`blocos.js`, `externo.js`). O resultado é byte a byte igual a `3609cf2b`, o ponto da T logo antes de `lados-perto` e `grade-folga`.

Os números saem de `node bancada/p158/resumo.mjs`, que lê `dados-medida/`.

## Repetir

```bash
git archive d0b95eca | tar -x -C <pasta>/V     # idem R e T; ponha {"type":"module"} em package.json
node bancada/p158/lista-fisica.mjs <pasta>/R R lista.json <pasta das partes>
node bancada/p158/correr.mjs lista.json bancada/p158/dados-medida/fisica-R.jsonl    # repita até COMPLETO
for d in f147-reuso f147-v297 f149 f151 memoria; do node bancada/p158/$d/arvores.mjs; done
node bancada/p158/f147-v297/fila.mjs <fumaca|controle|prova|juncao|fisica>           # C2 = R, J = T
node bancada/p158/f149/prova.mjs C cima1 1 12; node bancada/p158/f151/prova.mjs D cima1 1 6
node bancada/p158/codigos/comparar.mjs <pasta>/V <pasta>/R cima1
node --expose-gc bancada/p158/memoria/memoria.mjs <V|R|S> tudo-caro 1
```

## O que mudou nos roteiros

- **F147.** O original compara contra `pr/reuso-editor` (`16e03bc9`), não contra a v2.97. Aqui há duas cópias: `f147-reuso` (essa base) e `f147-v297` (`d0b95eca`). E1 a E7 foram plantados em R; E8, em T.
  - O lote `prova` roda R; o `juncao` roda T.
  - O quadro é pintado pelo editor da candidata nos dois lados, com a análise da base e com a dela. Quem compara a pintura com a da v2.97 são a F149 e a F151.
  - `dirigidos.mjs` encurta o objeto da saída. Sem isso o E5 era acusado com o JSON cortado, e o `fila.mjs` contava 0 de 1. Por isso os `*-controle.jsonl` mostram o E5 sem JSON; a acusação está em `*-E5.txt`.
- **F149 e F151.** R (e depois T) no lugar da candidata, contra a v2.97, com os erros plantados em R.
- **`location`** entrou no DOM de mentira: o `externo.js` agora lê `?worker=1`.
- **`normal.mjs`** filtra dos dois lados o que é interno: `choques[].par` e `chaoDosBlocos`. O `contorno` do choque não é apagado: compara-se o guardado, ou o que a pintura calcularia.
- **`tela.mjs`** troca o hash da lista de comandos por um do que é **pintado**. Era preciso porque R pinta igual por outro caminho:
  - a v2.97 traça e chama `fill()`; R chama `fill(Path2D)` com os mesmos pontos;
  - a v2.97 escreve a etiqueta «Choque no ar» fora da tela; R não.

  O gravador compara, na ordem, cada pintura com caminho, transformação, recorte e estilos. Descarta só o que cai inteiro fora do canvas. X1 a X3 são erros de desenho plantados para provar que ele enxerga.

## Memória presa, Tudo Caro (MiB absolutos, mediana de 5; variação de até 0,2)

| | editor aberto | 1º Testar | 1ª volta | 2º Testar | 2ª volta | 3ª volta |
|---|---|---|---|---|---|---|
| V (v2.97) | 26,0 | 96,5 | 36,0 | 96,7 | 36,1 | 36,1 |
| R | 27,4 | 66,5 | 58,5 | 107,4 | 99,4 | 99,4 |
| R soltando `outra` ao Testar | 27,4 | 66,5 | 58,5 | 66,6 | 58,6 | 58,6 |

Processo com o editor numa pista pequena: 14,5 (V) e 15,3 (R). Entre as voltas, uma peça anda. As pistas com preparo vivas depois da 2ª volta são 2 em R e 1 nas outras duas.
Em 3 das 15 rodadas (R 1, R 2 e S 3) a pista do aquecimento ainda estava presa na foto «base» (56,4). Por isso a tabela usa o valor absoluto, e não a diferença para a base. O «editor aberto» dessas três sai 41 a mais; as fotos seguintes são iguais às das outras.

## Extras, fora do brief

- `f147-v297/corrida.mjs`: a pista que sai do editor de R (ou T), na física da própria árvore, contra a v2.97 montada do zero. Larga do Início e de um checkpoint com a grade adiada, com e sem queda, com o preparo guardado e depois de editar. Compara posição e velocidade exatas a cada meio segundo.
- Erros plantados em códigos (K1 sem a conferência do campo, K2 sem as cascas) e na física (K3, atrito 0,30001).

## Limites

- Sem navegador: nada de pixels, 3D, `index.html` (`preload`) nem Worker de verdade (`?worker=1`).
- A memória é heap do V8 + ArrayBuffers. Não conta `Path2D`, canvas nem GPU.
- A «Tudo Caro» é a única pista medida em memória.
