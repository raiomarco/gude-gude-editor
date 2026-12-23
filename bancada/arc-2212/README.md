# Arrasto com 1 bloco: a v2.97 (d0b95eca) contra a 500eea6, no arc

Pergunta: a `pr/ima-grade` deixa mesmo mais lento o quadro de arrasto na tudo-caro, com 1 bloco e sem encaixe?

## Janela de 23/12/2026, 02h00 às 04h55: a fila inteira

Na raiz da worktree, no PowerShell 7, só depois do aviso da liderança:

```powershell
pwsh -NoProfile -File bancada/arc-2212/fila.ps1 -Iniciar
```

Roda em ordem, num processo criado pelo WMI (fora da árvore do T3), o que está em `fila.json`: as três séries do PR 33 (teto de 90 min somadas), o trio 7 do PR 34 na tudo-caro, 8 blocos do PR 35 e 8 blocos do PR 34 na canhoes-198. Se uma série falhar, a próxima continua. A medição para às 04h54 e o minuto final fica para gravar e fazer o commit. Repetir o comando dentro da janela retoma; fora dela, ele recusa. Resultado por série em `fila.FIM`, andamento em `fila.log`.

`fila.ps1 -Verificar` confere o plano, os SHAs e o executor, sem abrir Chrome.

- **Blocos** (`bloco.mjs`): 4 tomadas, A/B/B/A nos ímpares e B/A/A/B nos pares. Ganho = 100×(média dos A − média dos B)/média dos A; ruído = 100×|A1−A2|/média dos A; `ruidoB` e `difB` guardam |B1−B2| em % e em ms. O resumo é a mediana dos ganhos por bloco.
- **Trio 7 do PR 34**: A/B/A′ com o roteiro antigo, para casar com os seis de 22/12. Cada linha leva `outroDia: true` e `monitorPwsh: false`. O resumo mostra com 6 e com 7 e não junta se a versão do Chrome mudou.
- **Carga**: a unidade só vale com a régua no limite antes de cada tomada, CPU de terceiros até 20% durante cada uma, nenhuma espera no meio e a régua limpa logo depois. Senão vai inteira para `descartados/`, com o motivo e as amostras de CPU, e é refeita.

Resumo dos PRs 34 e 35: `node bancada/arc-2212/unidade.mjs resumir`

Teste sem Chrome (régua e navegador falsos, em clones temporários): `pwsh -NoProfile -File bancada/arc-2212/teste/testar.ps1`
Teste da análise, com a conta feita à mão: `node bancada/arc-2212/teste/analise.mjs`

Se o `pwsh` da fila morrer, o que ele abriu morre junto e basta repetir o comando. O parcial da unidade em curso fica em `%TEMP%\gude-ima1-chrome`, fora de `descartados/`.

Só o PR 33, sem a fila: `pwsh -NoProfile -File bancada/arc-2212/rodar.ps1 -Plano bancada/arc-2212/bateria-plano.json -Iniciar -Minutos 90`. Não rode os dois ao mesmo tempo.

Análise do PR 33: `node bancada/arc-2212/analisar.mjs bancada/arc-2212/<serie>.jsonl --bruto`

Regras da análise do PR 33, fixadas em 22/12/2026, antes de haver dado:

- **Resultado principal:** a média dos 4 quadros da curta, na `tudo-caro-1-sem`, no recorte (a), com todas as rodadas úteis e sem filtrar o portão. Com menos de 10 rodadas, sem veredito.
- **Para explicar:** (b) só rodadas com o portão fechado em todos os quadros medidos de todos os lados e (c) só com ele aberto. Rodada mista só entra em (a).
- Os 2 quadros de aquecimento não filtram nada; o estado deles sai à parte.
- Só o `ensaio.jsonl` é aceito sem registro de rodada validada.

## Duração

Uma tomada limpa leva ~17,5 s (10 s são a leitura de carga). Rodada de 4 lados: ~1 min 10 s. Rodada de 5 lados: ~1 min 30 s. A bateria inteira, sem nenhum descarte: ~43 min.

## Séries do PR 33, nesta ordem

1. `tudo-caro-1-sem`: 16 rodadas, portão livre, A1/A2/A3 = v2.97 e B = 500eea6.
2. `tudo-caro-1-sem-aberto`: 10 rodadas, portão forçado aberto; o lado F é a v2.97 com o portão fechado, para medir quanto o portão aberto custa.
3. `cima4-1-sem`: 8 rodadas, portão livre.

A ordem dos lados é um quadrado latino embaralhado com a semente do plano.

## O portão dos encontros

`reanalisarRapido` só abre os encontros se `msDosEncontros < 8`. Quando um quadro passa de 8 ms, o valor deixa de ser atualizado e o portão fica fechado até `reanalisar()` (ao soltar a peça). Cada quadro grava o estado e o tempo.

## Carga

Limite: 20% de CPU total e 1 núcleo de WSL antes de cada tomada e no fim da rodada; 20% de CPU de terceiros durante a tomada. Passou, a rodada é descartada e refeita. As tomadas e o motivo ficam no jsonl (`tipo: "descartada"`) só como registro: não entram na análise.

## Histórico

- `ensaio.jsonl`: 2 rodadas em 22/12/2026, 06h47-06h52, com o roteiro antes do controle de carga durante a tomada. Não serve para veredito.
- O T3 reiniciou às 06h50m01s (derrubou o ensaio, que era filho dele; a rodada foi refeita) e às 09h56m59s (a bateria não foi afetada).
