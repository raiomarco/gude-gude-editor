# F143b · Grade fina só na folga do quadro, com confirmação sob demanda

**Escrito, não testado (23/12/2026).** Comandos, resultado esperado e durações em [RODAR.md](RODAR.md).

Código em `v297/grade-folga`, sobre `v297/grade-vazia` 3d067854:

| Commit | O que faz | Linhas |
|---|---|---|
| E, 7f104c5c | enche a grade só na folga (`requestIdleCallback`), com pausa a cada linha de células | +20/−21 |
| D, 8cb63297 | a primeira bolinha que chega numa célula guarda nela a resposta do preenchimento | +17/−2 |

O desenho veio da D143. Diferenças para o patch dela: a contagem por passo virou `porConfirmar`, que já é 0 quando a grade está cheia, e o comentário do `externo.js` muda junto com cada commit.

## Peças

- `celulas.mjs`: todas as células, contra a P e a v2.97. `fisica.sh`: 57 casos. `ciclos.sh`: 22 pistas, a cada passo. `passos.sh`: tempo por passo.
- `mutantes.mjs`: quatro erros plantados. `montar.mjs`: árvores derivadas. `modo/fisica.js` e `ciclos.mjs` vêm de `aud/f143`, com a contagem de confirmadas e o modo `nunca` nos ciclos.
- `navegador/`: vem de `aud/f143-navegador` 098cfd8f (só no arc). `decidir.mjs` aplica a regra de arquivar; `teste-decidir.mjs` e `sondas.mjs` conferem os roteiros sem Chrome.

## Mescla (`git merge-tree`, 23/12)

51 ramos `origin/pr/*`: 31 limpos e 20 com conflito, os mesmos 20 da F143. Muda um: `pr/funis` passa a conflitar também em `fisica.js` (antes, só no Rapier). `v297/checkpoint-curto` e `v297/arrasto-reuso` mesclam limpo. Lista em `dados/mescla.txt`.
