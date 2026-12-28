# Segunda rodada: pistas para a live

Três pistas novas da v3.0. Nada foi enviado ao formulário.

## Régua

1. Silhueta reconhecível de cima, sem o mesmo caminho reta-curva-salão-curva.
2. Pelo menos três momentos diferentes espalhados na corrida.
3. Contraste: pista e bolinhas visíveis contra o fundo.
4. Ninguém preso; pelo menos 90% chegam; vencedora entre 40 e 90 s; última até 180 s.
5. A pista inteira ocupa o quadro; closes 3D com bolinhas grandes.

## Programa

Reusa o montador e a simulação de `bancada/pistas-live/`. Chrome e playwright-core são os do surge.

```sh
systemd-run --user --slice=app-carga.slice --scope -q nice -n 15 node bancada/pistas-live/rodada2/gude-montar.mjs
systemd-run --user --slice=app-carga.slice --scope -q nice -n 15 node bancada/pistas-live/rodada2/gude-simular.mjs --pistas=serpente --bolinhas=200,500,1000 --sementes=20 --saida=bancada/pistas-live/rodada2/dados/sim-serpente.json
systemd-run --user --slice=app-carga.slice --scope -q nice -n 15 node bancada/pistas-live/rodada2/gude-provar.mjs
systemd-run --user --slice=app-carga.slice --scope -q nice -n 15 node bancada/pistas-live/rodada2/gude-imagens.mjs
```

## As três pistas

| Id | Nome | Tema |
| --- | --- | --- |
| serpente | Serpente | Neon |
| fliperama | Fliperama | Espacial |
| ultima | Última chance | Clássico |
