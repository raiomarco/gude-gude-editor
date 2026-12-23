# F143b · Fase 2: rodar

**Nada daqui rodou ainda.** Na fase de escrita só passaram `node --check`, o `preparar.sh`, `sondas.mjs`, `teste-decidir.mjs` e o conferidor de sintaxe do PowerShell.

Braços: **P** = `pr/grade-adiada` 48c5c539, **C** = F143 3d067854, **E** = só a folga 7f104c5c, **D** = E + confirmação sob demanda 8cb63297. **V** = v2.97 d0b95eca.

## 1. Node

Na worktree de `aud/f143b`, com `git fetch origin` feito. Tudo fica em `/tmp/gude-f143b` (mude com `T=`). No surge, cada comando dentro de `systemd-run --user --slice=app-carga.slice --scope`, nada novo com load1 acima de 60.

```bash
cd "$(git rev-parse --show-toplevel)/bancada/f143b" && bash preparar.sh && cd /tmp/gude-f143b     # 1 s
```

Cada linha abaixo é independente. **Teto: 4 processos ao todo.** `fisica.sh` e `ciclos.sh` já usam 4: um por vez, ou dois com 2 processos cada (último argumento).

### 1a. Célula a célula, 22 pistas: decide se a D existe

As quatro linhas podem ir juntas (1 processo cada).

```bash
node --no-warnings celulas.mjs $PWD D diagonal-602 | tee dados/celulas-D-1.jsonl
node --no-warnings celulas.mjs $PWD D diagonal-200,diagonal | tee dados/celulas-D-2.jsonl
node --no-warnings celulas.mjs $PWD D tudo-caro,cima4,longa | tee dados/celulas-D-3.jsonl
node --no-warnings celulas.mjs $PWD D cima1,cima2,cima3,canhoes-16,canhoes-198,canhoes-4,canhoes-8,funis,roletas,apocalipse,botao-e-porta,bumper-e-caixa,canhoes-cruzados,funil-com-pinos,pecas-v25,portal-e-encontro | tee dados/celulas-D-4.jsonl
```

Repetir com `E` no lugar de `D`. **Esperado:** 22 linhas `IGUAL`, `dif` todo em 0 e, na D, `confirmadas` = `celulas`. **Reprova:** qualquer `DIFERENTE`. `dif.confirmada` derruba só a D; `deUmaVez`, `emFatias` ou `v297` derrubam as duas.

### 1b. Erros plantados: rodar ANTES de confiar no resto

```bash
for m in m-zona m-piso m-vizinha m-linha; do node --no-warnings celulas.mjs $PWD $m cima1 > dados/mut-celulas-$m.jsonl && echo "$m PASSOU: PROVA CEGA" || echo "$m acusado"; done
bash fisica.sh m-zona nunca 1 1/3
bash fisica.sh m-piso nunca 1 1/3
bash fisica.sh m-vizinha nunca 1 1/3
PISTAS="cima1 cima3 canhoes-cruzados tudo-caro" bash ciclos.sh m-zona nunca 1 1/1
```

**Esperado:** os quatro acusados em `celulas.mjs`; `diferentes` ≥ 1 em cada `fisica.sh` (se der 0, rodar as partes 2/3 e 3/3); 4 de 4 diferentes em `ciclos.sh`. Olhe se são `diferentes`, não `erros`: processo que quebrou não conta como acusação.
`m-linha` não muda a física, de propósito (célula em 0 faz a conta exata): só `celulas.mjs` o enxerga.

### 1c. Física: 57 casos contra a referência da v2.97

```bash
for i in 1 2 3; do bash fisica.sh D nunca 1 $i/3; done        # a principal: só a confirmação preenche. 3 comandos separados
for i in 1 2 3; do bash fisica.sh D cheia 1 $i/3; done        # é o conferir.mjs 57/57
for i in 1 2 3; do bash fisica.sh D sorteio 41 $i/3; done     # fatias sorteadas, uma linha de células por pausa; repetir com 42
for i in 1 2 3; do bash fisica.sh E cheia 1 $i/3; done
for i in 1 2 3; do bash fisica.sh E sorteio 41 $i/3; done
```

**Esperado:** `iguais=19 diferentes=0 erros=0 de 19` em cada parte. A D em `nunca` tem de mostrar `confirmadas` > 0; se for 0, o roteiro sai com «PROVA VAZIA».

### 1d. Ciclos: checkpoint, Recomeçar, duas simulações, queda, canhões

```bash
for i in 1 2 3 4; do bash ciclos.sh D nunca 1 $i/4; done
for i in 1 2 3 4; do bash ciclos.sh D sorteio 1 $i/4; done    # e com a semente 2
for i in 1 2 3 4; do bash ciclos.sh E sorteio 1 $i/4; done
```

**Esperado:** tudo `iguais`; `celulasDeBolinhaProntas` > 0. Além do estado a cada passo, confere a célula embaixo de cada bolinha.

**Qualquer diferença em 1a, 1c ou 1d: PARE** e entregue pista, semente e passo (`saida/…log` ou `saida-c/…txt`).

### 1e. Tempo por passo (máquina quieta, nada em paralelo)

```bash
for t in 1 2 3 4 5 6; do bash passos.sh $t tudo-caro; bash passos.sh $t cima4; done     # 12 comandos separados
node resumo-passos.mjs dados/passos.jsonl
```

Braços no mesmo processo, com a ordem girando: grade cheia, vazia (E que nunca enche), vazia com confirmação (D que nunca enche) e cheia de novo (ruído). 30 bolinhas saem do checkpoint; 200 e 1.000, do Início. Lança erro se as assinaturas diferirem. **Leitura:** se D − E não for negativo além do ruído em nenhuma janela, a confirmação não se paga em Node e a E é a favorita. Acima de load1 ~10, é só dimensionamento.

### Duração

| Parte | Comandos | Estimativa por comando | Origem |
|---|---|---|---|
| 1a, 1b | 8 + 5 | até 1 min | sem medida; o maior risco é a `diagonal-602`, pela caixa enorme. Se passar de 2 min, deixe terminar |
| 1c | 15 (mais 3) | 0,5 a 1 min | F143: 22 modos × 57 casos e ciclos em ~8 min com 14 processos no M5; dobrei para o surge |
| 1d | 12 (mais 4) | 1 a 1,5 min | F143: 48 ciclos, 16 min de CPU no M5; dobrei |
| 1e | 12 | 0,5 min | F143: ~2,5 ms por passo com 1.000 bolinhas no M5, × 4 braços × 1.200 passos; dobrei |

Total: **~45 min no surge, ~20 no buck.**

## 2. Navegador (arc)

Worktree própria no arc, na branch `aud/f143b`, com `git fetch origin`. PowerShell 7. `$t` = a SUA thread do T3 (sem valor padrão, para não usar a de outra). Confira antes, sem Chrome: `node bancada/f143b/navegador/sondas.mjs; node bancada/f143b/navegador/teste-decidir.mjs`.

```powershell
$l='bancada/f143b/navegador/lote.ps1'
pwsh -NoProfile -File $l -Lote ensaio -Thread $t -Exclusiva -Ate 05:00 -Iniciar     # ~5 min, obrigatório: os roteiros mudaram e nunca abriram o Chrome
pwsh -NoProfile -File $l -Lote T1 -Thread $t -Exclusiva -Ate 05:00 -Iniciar         # 18 min (7 se parar cedo)
pwsh -NoProfile -File $l -Lote B0 -Thread $t -Exclusiva -Ate 05:00 -Iniciar         # 3 min
pwsh -NoProfile -File $l -Lote B1 -Thread $t -Exclusiva -Ate 05:00 -Iniciar         # 7 min
pwsh -NoProfile -File $l -Lote T2 -Thread $t -Exclusiva -Ate 05:00 -Iniciar         # 11 min
pwsh -NoProfile -File $l -Lote T3 -Thread $t -Exclusiva -Ate 05:00 -Iniciar         # 8 min
pwsh -NoProfile -File $l -Lote T4 -Thread $t -Exclusiva -Ate 05:00 -Iniciar         # 9 min
node bancada/f143b/navegador/decidir.mjs; node bancada/f143b/navegador/resumo.mjs
```

Um lote por vez; o próximo só depois do `dados/<lote>.FIM`. O comando devolve o terminal logo: o lote roda fora da árvore do T3 e se retoma repetindo o comando.

**`-Exclusiva` é da liderança.** O roteiro herdado recusa rodar entre 01h30 e 05h00, e a janela exclusiva começa às 02h00. A chave libera esse horário e exige a hora de parar. Troque `05:00` pelo fim real da janela. Fora dela, tire `-Exclusiva` e `-Ate`.

| Lote | O que decide | Para |
|---|---|---|
| T1 | Início 2D, 200 bolinhas, CPU 4×, Tudo Caro e Cima4 alternadas, 8 blocos P D E E D P | cedo, a partir do 3º bloco, se a regra do Início já não puder ser cumprida |
| B0, B1 | imagem em software: controles, depois 3 casos de P, D, N e P. N = D sem folga nenhuma, o PC lento | B0 tem de dizer «CONTROLES ACUSADOS»; B1, «IGUAL» |
| T2 | o caso do ensaio de 22/12 (checkpoint, 3D, CPU 4×), com a C junto | — |
| T3 | CPU 1×, Início | — |
| T4 | 1.000 bolinhas, 20 s, 3 blocos. Para os 8: `-Lote T4 -Blocos 5 -DeBloco 4` (+15 min) | — |

Soma: 61 min, ou ~50 se o T1 parar cedo e a liderança quiser o resto mesmo assim. Se o T1 disser «PAROU CEDO», a frente está arquivada: **não rode os outros.** Se faltar tempo, corte o T4 primeiro. Depois, só se a frente continuar: T5, T6, T7, B2 a B5 e C1 (`node bancada/f143b/navegador/lotes.mjs` lista tudo).

Origem das estimativas: ensaio de 22/12 (84,9 s para 6 tomadas) = 7 s de régua + 3,4 s por Chrome + a tomada; +10%. O tempo até Largar com CPU 1× e os 120 s dos casos de imagem não foram medidos.

### Como ler

- **O «maior intervalo» do roteiro antigo não servia para o Início.** Ele contava a partir de Largar, e no Início a P trava antes, ao montar a pista. Agora há «maior intervalo desde o clique», que é o da regra, e «intervalo da montagem», que é a causa. O `longtask` também não serve: no ensaio ele não registrou os 13 s de montagem da v2.97.
- **`LIDERANÇA`** no `decidir.mjs`: a trava da montagem cai, mas outro intervalo igual ou maior a esconde. Pela letra da regra arquiva; pela causa, não. Por isso o T1 é em 2D: em 3D, o primeiro desenho levou ~0,8 s no ensaio e pode esconder.
- **Folgas:** «oferecidas» são as chamadas do navegador na corrida; «usadas», as que preencheram algo. Com CPU 4× espero poucas usadas. Muitas usadas com o mediano alto = a folga do navegador não protege o quadro.
- A pausa por lentidão do Testar fica dispensada em todos os braços; o `resumo.mjs` avisa onde ela teria aparecido.
- Hash da candidata que a P não deu: `-Lote P30_<caso>_<software|placa>_<1|2>` (`P300_…` se for raro).

## 3. O que estas provas não cobrem

Imagem com placa e DPR 2 (B3 a B5), Safari de verdade (só a alternativa sem `requestIdleCallback`, no Chrome, no ensaio e no C1), celular e memória. O «até 1 nível em 82 quadros» da F143, com placa, continua em aberto.
