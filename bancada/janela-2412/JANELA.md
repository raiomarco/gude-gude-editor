# Janela do arc: 24/12/2026, 02h00 às 04h00 (Brasília)

**Estado em 23/12, 15h50: tudo escrito, nada rodou no Chrome.** Passaram só os testes lógicos, com hora simulada. O condutor nunca lançou um lote de verdade.

Um comando lança tudo. O condutor espera as 02h00, roda um lote por vez e deixa `dados/RELATORIO.md` pronto.

## Antes das 02h00

**1. Trocar a reserva do arc (bloqueia tudo).** Ela está em nome do `busbar`, e a `carga-arc` trata a GUDE como outra liderança. Conferido em 23/12 com uma fila de mentira: com a reserva atual, recusada (saída 3); em nome da GUDE, aceita. No surge, a primeira linha é do Busbar:

```bash
cd ~/busbar && python3 -I ~/busbar/bin/frota-escolher --soltar arc
cd ~/ext/github/gude-gude-editor && python3 -I ~/busbar/bin/frota-escolher --reservar arc 02:00 04:00 'GUDE: janela de medidas F144 e F143b'
```

**2. Criar a worktree** (no arc, PowerShell 7; `$t` = a thread de quem lança):

```powershell
git -C C:\Users\mbenl\ext\github\gude-gude-editor worktree add C:\Users\mbenl\gude-fase2\janela aud/janela-2412
Set-Location C:\Users\mbenl\gude-fase2\janela
$t='<a sua thread>'
node bancada/janela-2412/teste-condutor.mjs
pwsh -NoProfile -File bancada/janela-2412/teste-trava.ps1
```

**3. Rodar os dois ensaios antes da 01h30**, pela fila normal. São a primeira vez dos dois roteiros no Chrome: um erro à tarde se conserta, às 02h00 não. Um de cada vez; o segundo só depois do `.FIM` do primeiro. Ensaio que terminou OK não se repete na janela, e sobram 7 minutos.

```powershell
pwsh -NoProfile -File bancada/f144-navegador/lote.ps1 -Lote ensaio-giro -Thread $t -Iniciar     # 2 min; bancada/f144-navegador/ensaio/ensaio-giro.FIM
pwsh -NoProfile -File bancada/f143b/navegador/lote.ps1 -Lote ensaio -Thread $t -Iniciar         # 5 min; bancada/f143b/navegador/ensaio/ensaio.FIM
```

**4. Decidir se a F143b entra.** Se a prova em Node dela (fase 2) achar diferença de física, ponha `"F143b": false` em `plano.json` e faça o commit. Os roteiros dela são cópia de `aud/f143b` 34b482d7, com uma linha trocada (a branch aceita): conserto feito depois lá precisa ser trazido para cá.

**5. Lançar**, a partir das 16h00:

```powershell
pwsh -NoProfile -File bancada/janela-2412/janela.ps1 -Conferir     # tem de dizer PRONTO; com -Regua, junta jogo, CPU e as sondas (~15 s)
pwsh -NoProfile -File bancada/janela-2412/janela.ps1 -Thread $t
```

Caiu? O último comando de novo, com a mesma `$t`: ele espera o lote que ainda estiver vivo e segue de onde parou.

## Ordem e duração

| # | Lote | Minutos | De onde saiu |
|---|---|---|---|
| 1 | F144 `ensaio-giro` | 2 | conta do G1, 1 bloco |
| 2 | **F144 G1**, giro, 8 blocos | 14 | nunca rodou: 7 s de régua + 4 tomadas de 18 s (3,4 de Chrome, 12,6 de gestos pelo ritmo do T1, 2 de trace), +15% |
| 3 | F143b `ensaio` | 5 | RODAR.md da F143b |
| 4 | **F143b T1** | 18 (7 se parar cedo) | idem: ensaio de 22/12, 84,9 s por 6 tomadas |
| 5 | F143b B0 | 3 | idem; tempo da imagem sem medida |
| 6 | F143b B1 | 7 | idem |
| 7 | F143b T2 | 11 | idem |
| 8 | F143b T3 | 8 | idem; CPU 1× sem medida |
| 9 | **F144 T2**, Cima4, 3 blocos | 12 | ensaio de 23/12: 175 s por bloco |
| 10 | F143b T4 | 9 | RODAR.md da F143b |
| 11 | F144 G2, mais 8 blocos | 14 | só se o G1 der INCONCLUSIVO |

Soma sem o G2: 89 min de 120. Cada troca de lote gasta ainda ~15 s de conferência e fila (estimativa).
O mesmo lote à mão, se o condutor falhar: `lote.ps1 -Lote <nome> -Thread $t -Exclusiva -Ate 04:00 -Iniciar`, na pasta de cada frente.

## Se atrasar

O condutor corta sozinho: não começa lote que não caiba até 04h00. O T4 é o último da fila e só entra no tempo que não serve para mais nada. Simulado com as durações acima (`node teste-condutor.mjs --tabela`):

| A máquina libera às | Fica de fora |
|---|---|
| até 02h30 | nada |
| 02h40 | F144 T2 (faltam poucos minutos; o T4 cabe no resto) |
| 03h00 | F143b T2 e T4, F144 T2 |
| 03h15 | B1, T2, T3 e T4 da F143b, F144 T2 |
| 03h30 | tudo, menos o giro e o ensaio da F143b |

## O que o condutor decide

- **Teste de entrada, antes de cada lote:** outro lote do GUDE vivo; reserva em nome de outra liderança; jogo, tela cheia ou GPU de fora acima de 30%; CPU acima de 25% ou WSL acima de 1 núcleo. Com qualquer um, espera 1 minuto e testa de novo, sem gastar tentativa; o log diz quem usa a CPU.
- **Fila:** cada lote entra e sai da `carga-arc`. Ocupada, tenta de novo até não caber.
- **F143b:** T1 com «PAROU CEDO», ou completo com ARQUIVAR, tira o resto da F143b. `LIDERANÇA` não tira. O B1 só roda se o B0 acusar os controles.
- **Parcial ou com erro:** mais uma tentativa. Na hora, para os ensaios, o G1 e o T1; no fim da fila, para os outros.
- **04h00:** cada lote se corta na hora e fecha só o que abriu. O condutor não encerra processo nenhum. O commit do último lote sai segundos depois.

Resultado: `dados/condutor.log`, `dados/estado.json`, `dados/RELATORIO.md` e o bundle `C:\Users\mbenl\gude-janela-dados.bundle`.

## O lote do giro (F144 G1)

`bancada/f144-navegador/giro.mjs`: Tudo Caro, placa, CPU 4×, P (d3f4d27f) contra C (ba4cb599), 4 tomadas espelhadas por bloco. A ordem dos sítios é a mesma dentro do bloco e está gravada em `ordem-giro.json` (semente 20261224). O sorteio é restrito: em 8 blocos, cada sítio passa 2 vezes por cada posição.

**A regra foi escrita antes, no topo de `decidir-giro.mjs`:** SEGUE O SÍTIO 1, SEGUE A POSIÇÃO, OS DOIS, NÃO HÁ PIORA ou INCONCLUSIVO. Os cortes são o ruído do bloco e 7 de 8 blocos no mesmo sentido.

- **SEGUE A POSIÇÃO:** a piora do T1 é da ordem do roteiro, não do sítio.
- **SEGUE O SÍTIO 1:** a piora é da C. As colunas `lados`, `ladosQueFicaram` e coleta de lixo dizem onde ela está.
- **NÃO HÁ PIORA:** vale para o giro sozinho. No T1, cada giro vinha depois de soltar e desfazer no mesmo sítio, e essa parte não é repetida aqui.

## F132: não entra, falta o roteiro

`aud/f132` guarda só os resultados. O programa que mediu o intervalo entre quadros (`f132/e/ganho.log`) não apareceu nas branches do fork nem nas pastas do GUDE no surge. Falta:

1. **O roteiro:** Testar 2D, base v2.97 (d0b95eca) contra `v297/recorte-2d` b753ae86. O `tempo.mjs` da F143b mede intervalo, mas as sondas dele procuram trechos da `pr/grade-adiada` e não servem na v2.97.
2. **Sair do limite de 16,7 ms:** quase todas as medidas antigas batem nele. Precisa de Chrome sem vsync ou de CPU mais lenta, escolhido e escrito antes.
3. **A regra de decisão**, com blocos espelhados. A medida antiga tem 1 trio por caso.

**O sinal antigo é mais fraco do que parece.** Em software, vista perto: na Tudo Caro, 30,7 → 17,0 ms, mas a segunda tomada da própria base deu 25,9. Na Cima4, 19,7 → 16,5 ms, e a segunda da base deu 16,7, igual à candidata.
