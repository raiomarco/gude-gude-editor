# Arrasto com 1 bloco: a v2.97 (d0b95eca) contra a 500eea6, no arc

Pergunta: a `pr/ima-grade` deixa mesmo mais lento o quadro de arrasto na tudo-caro, com 1 bloco e sem encaixe?

## Retomar

Na raiz da worktree, no PowerShell 7, só dentro da janela avisada pela liderança (`-Minutos` é a duração dela):

```powershell
pwsh -NoProfile -File bancada/arc-2212/rodar.ps1 -Plano bancada/arc-2212/bateria-plano.json -Iniciar -Minutos 90
```

Rodada validada é pulada; as outras são refeitas inteiras. O processo é criado pelo WMI, fora da árvore do T3, e termina gravando `bateria-plano.FIM` (`OK`, `PAUSADO_JANELA` ou `ERRO`) e um commit local. Não lance duas vezes ao mesmo tempo: confira antes se não há `medir-1bloco.mjs` vivo.

Análise: `node bancada/arc-2212/analisar.mjs bancada/arc-2212/<serie>.jsonl --bruto`

## Duração

Uma tomada limpa leva ~17,5 s (10 s são a leitura de carga). Rodada de 4 lados: ~1 min 10 s. Rodada de 5 lados: ~1 min 30 s. A bateria inteira, sem nenhum descarte: ~43 min.

## Séries, nesta ordem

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
