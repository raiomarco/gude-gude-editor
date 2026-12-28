# Segunda rodada: pistas para a live

Três pistas da v3.0. Nada foi enviado ao formulário. SHA desta entrega: ver o commit em `aud/pistas-live-2`.

## Régua

1. Silhueta reconhecível de cima, sem o mesmo caminho reta-curva-salão-curva.
2. Pelo menos três momentos diferentes espalhados na corrida.
3. Contraste: pista e bolinhas visíveis contra o fundo.
4. Ninguém preso; pelo menos 90% chegam; vencedora entre 40 e 90 s; última até 180 s.
5. A pista inteira ocupa o quadro; closes 3D com bolinhas grandes.

## Programa

Reusa o montador e a simulação de `bancada/pistas-live/`. Chrome e playwright-core são os do surge.

## As três pistas

| Id | Nome | Peças | Tema |
| --- | --- | ---: | --- |
| serpente | Serpente | 84 | Neon |
| fliperama | Fliperama | 79 | Espacial |
| ultima | Última chance | 80 | Clássico |

Medida de 27–28/12/2026, 20 sementes, 200/500/1000: ninguém preso nas três baterias gravadas. Chrome: teste completo e código relido igual.

Códigos em `codigos/`. Imagens em `imagens/`. Números em `dados/resumo.json`.
