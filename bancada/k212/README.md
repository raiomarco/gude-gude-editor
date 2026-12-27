# K212 — gesto interrompido no celular

Segunda leitura dos três defeitos da v3.0 pura (`4c7ba5b6`). A branch de conserto é `v300/gesto-interrompido` (`d9eb1690`).

## Consertos

| Caso | Commit | Linhas |
| --- | --- | --- |
| A. `pointercancel` no arrasto devolve a peça | `c4e0af3d` | `editor.js` +12/−2 |
| B. janela do nome rola com o teclado | `212fd369` | `index.html` +1/−1 |
| C. aba escondida encerra o gesto | `d9eb1690` | `editor.js` +22/−0 |

No C só entra `visibilitychange`. O `blur` continua só limpando as teclas da câmera.

## O que o protótipo errou

- `8147b207` ligava o mesmo cancelamento no `blur`. Isso cortaria arrasto de mouse no computador.
- O protótipo não encerrava o arrasto de peça nova da biblioteca quando a aba sumia. Na v3.0 a peça fica (3→4 blocos). Na branch some.
- `ecee7c39` não devolvia a seleção por retângulo. A branch devolve.

## Prova

Chrome instalado `159.0.8154.113`, headless, toque por CDP.

```bash
nice -n 15 node bancada/k212/gude-provar.mjs bancada/k212/prova.json bancada/k212/imagens
```

Os três defeitos existem na v3.0 e somem na branch. Arrastar e soltar, desfazer, pinça, mouse e janela em tela grande ficaram iguais à v3.0 (pista, histórico e, no toque, a imagem do canvas). Três erros plantados foram acusados.

Imagens: `imagens/b-v300.png` (OK fora da tela), `imagens/b-fix-rolado.png` (OK depois de rolar), `imagens/b-grande-fix.png` (tela grande).

## Não provado

Celular de verdade, teclado virtual do sistema, troca real de aplicativo, Safari, GPU.
