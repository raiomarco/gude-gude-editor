# Pistas para a live

Três pistas da v3.0 para o Marco olhar e escolher. Nada foi enviado ao formulário.

## Programa

Entrada: lista de peças. Saída: erros, avisos, resultado da corrida e código.

```js
import { montarECodificar, simularCorrida } from "./gude-pista.mjs";
import { PISTAS } from "./gude-catalogo.mjs";

const montada = await montarECodificar(PISTAS.reviravoltas);
console.log(montada.erros, montada.avisos, montada.codigo);
const corrida = await simularCorrida(montada.analise.pista, { quantas: 200, semente: 1001 });
console.log(corrida.chegaram, corrida.tempoVencedora, corrida.tempoUltima);
```

Montar as três:

```sh
nice -n 15 node bancada/pistas-live/gude-montar.mjs
```

Simular:

```sh
nice -n 15 node bancada/pistas-live/gude-simular.mjs --pistas=reviravoltas --bolinhas=200,500,1000 --sementes=20
```

Prova no Chrome (headless) e imagens:

```sh
nice -n 15 node bancada/pistas-live/gude-provar.mjs
nice -n 15 node bancada/pistas-live/gude-imagens.mjs
```

Códigos em `codigos/`. Imagens em `imagens/`. Medidas em `dados/`.

## As três pistas

| Id | Nome | Peças | Tema |
| --- | --- | ---: | --- |
| reviravoltas | Serpente de Neon | 25 | Neon |
| suspense | Gelo no Último Metro | 26 | Neve |
| caos | Caldeirão | 38 | Vulcânico |

Códigos (autor Marco), gerados no editor depois do teste completo com 300 bolinhas:

- Serpente de Neon: `codigos/reviravoltas.txt`
- Gelo no Último Metro: `codigos/suspense.txt`
- Caldeirão: `codigos/caos.txt`

Medida de 27/12/2026, 20 sementes, 200/500/1000 bolinhas: ninguém ficou preso. A última chega entre ~73 s e ~121 s, na faixa da Grande Prêmio (~104–133 s) e acima do Circuito Espacial (~57–76 s). Régua completa em `dados/resumo.json`.
