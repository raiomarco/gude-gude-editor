# N173: roletas e giro no Chrome do arc, 25/12/2026

- **(a) Roletas:** B = v2.97 `d0b95eca` contra N = `v297/pas-casas` `0099a193`. Só o `fisica.js` muda.
- **(b) Giro da F144, ponto 1:** V = `d0b95eca`, P = `d3f4d27f`, C = `ba4cb599`. É o ponto que piorou no T1 (+17 a +53 ms) e ficou sem conclusão nos 16 blocos de 24/12.
- **A regra de decisão** está no começo do [decidir.mjs](decidir.mjs), escrita antes de medir. Não mude depois de ver dado.

## Comandos, na ordem (PowerShell 7, no arc)

A reserva do arc tem de estar em nome da GUDE; em nome de outra liderança, a fila `carga-arc` recusa. `$t` é a **sua** thread e `$ate` a hora de parar.

`-Exclusiva` libera o horário entre 01h30 e 05h00. Fora dele não muda nada; deixei nos comandos porque foi assim que o ensaio rodou.

**1. Preparar.** A pasta `C:\Users\mbenl\gude-n173` já ficou pronta (ver «Ensaio no arc»). Só atualize e confira:

```powershell
$t='<a sua thread>'; $ate='08:05'
Set-Location C:\Users\mbenl\gude-n173
git pull --ff-only origin aud/n173
node bancada/n173/conferir.mjs          # tem de terminar em PRONTO
node bancada/n173/teste-decidir.mjs     # 15 testes passaram
```

Para refazer a pasta do zero (só as branches que o roteiro usa):

```powershell
git init -b n173-dados C:\Users\mbenl\gude-n173; Set-Location C:\Users\mbenl\gude-n173
git remote add origin https://github.com/raiomarco/gude-gude-editor
git fetch --no-tags origin aud/n173 v297/pas-casas v297/lados-perto aud/f144
git reset --hard origin/aud/n173
```

**Se disparar por SSH** (`ssh arc 'pwsh -Command -' < script.ps1`), os comandos com `-Iniciar` **travam** depois de «registrado»: o `ssh` de dentro do `lote.ps1` fica preso nos canais da sessão. Aconteceu três vezes em 25/12, e o `-n` sozinho não resolveu. Use este formato, que voltou em 1 s:

```powershell
cmd /d /c "pwsh -NoProfile -File bancada/n173/lote.ps1 -Lote parte1 -Thread $t -Exclusiva -Ate $ate -Iniciar < nul > iniciar.tmp 2>&1"
Get-Content iniciar.tmp      # tem de mostrar PID=…
```

Num terminal do próprio arc, os comandos abaixo servem como estão (foi assim em 24/12).

**2. Ensaio curto (~4 min): já passou no arc às 05h14, não precisa repetir.** Não vale como medida; prova Chrome, placa, régua e fila:

```powershell
pwsh -NoProfile -File bancada/n173/lote.ps1 -Lote ensaio -Thread $t -Exclusiva -Ate $ate -Iniciar
Get-Content bancada/n173/ensaio/ensaio.FIM; Get-Content bancada/n173/ensaio/ensaio.log -Tail 5
```

A 1ª linha do `.FIM` tem de ser `OK`. `ensaio-fisica-torta` só passa se a física estragada de propósito for acusada. Falhou? Veja `ensaio/ensaio.erros.log` e não siga.

**3. Primeira parte (~65 min):**

```powershell
pwsh -NoProfile -File bancada/n173/lote.ps1 -Lote parte1 -Thread $t -Exclusiva -Ate $ate -Iniciar
Get-Content bancada/n173/dados/parte1.log -Tail 3      # andamento
Get-Content bancada/n173/dados/parte1.FIM              # só existe no fim
node bancada/n173/decidir.mjs
```

**4. Segunda parte (~45 min), só depois do `parte1.FIM`:**

```powershell
pwsh -NoProfile -File bancada/n173/lote.ps1 -Lote parte2 -Thread $t -Exclusiva -Ate $ate -Iniciar
Get-Content bancada/n173/dados/parte2.FIM
node bancada/n173/decidir.mjs
```

**5. Guardar os dados.** O lote já fez o commit local em `n173-dados`. O push é decisão sua:

```powershell
git push origin HEAD:refs/heads/aud/n173-dados
```

- O comando `-Iniciar` devolve o terminal logo. O lote roda oculto, em prioridade baixa, e para sozinho em `-Ate`.
- **Retomar:** repita o mesmo comando. Unidade gravada sai como `PULOU`.
- `COM FALHA` no `.FIM` diz qual unidade ficou de fora. Três descartes seguidos por carga pulam a unidade; repetir o comando tenta de novo.
- **Controle REPROVADO** (o `decidir.mjs` diz qual): repita uma vez só, antes da parte 2, e a conta passa a usar os 12 blocos:

```powershell
pwsh -NoProfile -File bancada/n173/lote.ps1 -Lote C4 -Blocos 6 -DeBloco 7 -Thread $t -Exclusiva -Ate $ate -Iniciar      # ou GC, ou C1
```

## Lotes e tempo previsto

| Ordem | Lote | O que mede | Blocos × tomadas | Previsto |
|---|---|---|---|---|
| parte1 | **C4** | controles das roletas, Tudo Caro, 4x: B, igual, atraso | 6 × 6 | 15 min |
| parte1 | **R4** | Tudo Caro e Roletas, 4x, alternadas | 12 × 4 | 21 min |
| parte1 | **GC** | controles do giro: P, igual, atraso | 6 × 6 | 13 min |
| parte1 | **G** | giro no ponto 1: V, P, C | 8 × 6 | 17 min |
| parte2 | **M4** | Maratona (`cima4`), 4x | 6 × 4 | 11 min |
| parte2 | **C1** | controles das roletas, Tudo Caro, 1x | 6 × 6 | 12 min |
| parte2 | **R1** | Tudo Caro e Roletas, 1x | 12 × 4 | 16 min |
| parte2 | **M1** | Maratona, 1x | 6 × 4 | 8 min |

Total: **~109 min, sem descarte nenhum**. Começando às 06h10, acaba perto das 08h00; a folga é de ~5 min. Os tempos vêm do ensaio com outras cargas no arc (16% a 30% de CPU); com a máquina reservada pode ser mais rápido. **Se atrasar, o que cai é o fim da fila:** M1, depois R1. Lote cortado sai INCOMPLETO, nunca com veredito.

De onde saíram os números: ensaio no arc, 25/12, 05h10. Régua, 7 s por bloco; Chrome, montagem e 60 passos, 10,5 s por tomada (81 s para 4 tomadas de 8 s); giro, 20 s por tomada (127 s para 6). Corrida de 13 s a 4x (~325 passos, pelos ~200 passos em 8 s na Roletas) e de 7 s a 1x (~420, a 60 por segundo); o mínimo é 180. **Sem medida no arc:** a Maratona e a Tudo Caro a 4x.

## Como ler

- **Quem decide** é a linha com `*`: física por passo nas roletas, mediana das 6 vezes no giro. GANHO, PIORA, DENTRO DO RUÍDO e INCOMPLETO seguem a regra; SEM VALIDADE quer dizer controle reprovado ou física diferente.
- **Intervalo entre quadros a 4x pode subir com a física mais barata.** O Testar dá passos até gastar ~25 ms e só então desenha: passo mais barato pode fazer caber mais um. O `decidir.mjs` avisa quando a corrida andou mais.
- **A 1x** o quadro deve ficar preso em 60 Hz. Aí «dentro do ruído» no intervalo sai marcado «sem poder»: só a física por passo responde.
- **Os controles são só na Tudo Caro.** Valem para as outras pistas por extensão.
- **1ª vez, no giro:** é a medida do T1 e do G1, com uma leitura por Chrome. O ruído dela foi 23 ms, maior que o atraso plantado (17 ms): deve sair «sem poder».

## O que mudou nos roteiros

**`roletas/`** (de `bancada/f143b/navegador`, `aud/janela-2412-dados`):

- Antes de Largar a simulação também anda, e o número de passos dependia do relógio: cada tomada largava num ponto do giro das roletas e a corrida era outra. Agora são sempre 60 passos.
- A CPU só é freada depois da montagem, que é igual nas duas versões.
- Tempo de cada passo, e não do quadro. A comparação usa o mesmo trecho de passos nas tomadas do bloco.
- Assinatura da física (x, y e giro das 1.000 bolinhas) a cada 60 passos. Diferença para o bloco com erro.
- A tomada da N para com erro se o caminho novo (`casasDasRoletas`) não tiver sido usado.
- Atraso plantado dentro de `varrerPasRapidas`: 2 ms por passo a 4x e 0,4 a 1x. É menos que o ganho esperado na Tudo Caro (0,78 ms em Node, ~3,5 a 4x).

**`giro/`** (de `bancada/f144-navegador`, mesma branch): só os pontos 0 e 1, com 6 voltas no ponto 1; sem o trace do Chrome; V de volta; atraso plantado de 17 ms, a menor piora do T1.

**`lote.ps1`** (do `lote.ps1` da F144, que rodou o G1 e o G2). `executor.ps1` e `regua/` são cópias sem mudança. Linhas mudadas:

| Linha | Mudança |
|---|---|
| `param` | `-Blocos` 0 (o lote decide), `-Ate` 08:05 por padrão, `-Thread` obrigatória |
| `-Ate já passou` | saiu de dentro do `-Iniciar`: vale também para o processo do lote, que antes ganharia mais 24 h se nascesse depois da hora |
| `A vez chegou depois de` | **nova**: se a fila só liberar depois de `-Ate`, sai da fila sem rodar |
| `$vivos` | recusa se houver lote vivo da N173, da F144 ou da F143b |
| fila, `Save-Marco`, branch aceita, pasta temporária | só nomes: `N173`, `bancada/n173`, `aud/n173` ou `n173-dados`, `gude-n173-chrome` |
| `ssh surge` (3 chamadas) | `ssh -n surge` |
| `$limite` | teto do ensaio: 8 min |
| `$cheias` | **nova**: 3 descartes por CPU na mesma unidade passam para a próxima |

## Ensaio no arc (25/12, 05h10 às 05h14): OK, 3 de 3 unidades

Chrome e RTX 5090 de verdade, sem janela, `BelowNormal`, com outras cargas na máquina. Dados em [ensaio/](ensaio/). **Não valem como medida.**

- **Roletas, 4x, 8 s:** B N N B, 186 a 221 passos, a mesma física nas quatro; a N usou o caminho novo.
- **Física torta, 1x:** acusada também no Windows. O quadro a 1x ficou preso em 60 Hz, como esperado.
- **Giro:** V P C C P V, o mesmo estado do editor nas seis.
- **PowerShell:** fila `carga-arc` (entrar e sair), processo pelo WMI, Job Object, CPU de terceiros, régua, `.FIM` e commit local. Nenhum Chrome ou node sobrou.
- **Defeito achado:** o `-Iniciar` trava quando disparado por SSH; a saída está no começo desta página.
- **Mudou depois do ensaio:** só a duração das corridas no `lotes.mjs` (15 → 13 s e 10 → 7 s) e os tempos previstos.

## O que foi ensaiado (surge, Linux, 25/12, madrugada)

Chromium 159 sem janela, em software, com a máquina dividida com outras cargas. **Os tempos não valem como resultado.** O atraso plantado foi maior que o do arc (4 ms por passo e 400 ms por giro), porque o ruído do surge engoliria o de verdade. **Se os 2 ms, 0,4 ms e 17 ms bastam no arc, só o C4, o C1 e o GC vão dizer.**

- **Física torta:** acusada até o passo 60.
- **Controle das roletas a 1x (C1), 6 de 6 blocos: APROVADO.** Igual contra igual, 18,11 → 18,13 ms por passo, dentro do ruído nas cinco medidas. Atraso de 4 ms: +3,92 ms, 6 de 6 blocos, PIORA.
- **Controle das roletas a 4x (C4):** só 1 bloco, com atraso de 6 ms; abre, mede e grava, sem veredito.
- **Controle do giro (GC), 6 de 6 blocos: APROVADO.** Igual contra igual dentro do ruído nas três medidas; atraso de 400 ms acusado nas três.
- **Mesma corrida:** nenhuma assinatura diferente em 62 tomadas de B, N, igual e atraso (46 na Tudo Caro, 8 na Roletas, 8 na Maratona, a partir do passo 60, com 1x e 4x misturados). A N usou o caminho novo em todas as dela.
- **Giro com V, P e C:** 1 bloco, o mesmo estado do editor nas três versões.
- **Retomada:** unidade gravada saiu como `PULOU`.
- **Defeito achado e consertado:** um bloco com poucos passos era gravado como bom, ficava sem a medida que decide, e o controle saía «reprovado». Agora a tomada com menos de 180 passos é erro na hora, e medida faltando é INCOMPLETO.

**`lote.ps1`:** rodou inteiro no PowerShell 7.7.1 portátil para Linux, com `ssh`, WMI e `executor.ps1` de mentira. Passaram: descarte por CPU, 3 descartes e segue, erro 2 vezes e segue, tomadas a menos, retomada, commit local, saída da fila, `-Ate` no passado, a vez que chega depois de `-Ate` e a linha de comando do `Win32_Process Create`.

**Sem ensaio no arc:** nenhum lote de medida; se os atrasos de verdade (2 ms, 0,4 ms e 17 ms) são acusados; a Tudo Caro a 4x e a Maratona; o descarte por carga e a retomada (só na imitação); a espera da régua com CPU acima de 25% e o corte em `-Ate` (as cópias rodaram em 24/12).

`ensaio-linux.mjs` é o que rodou aqui; no arc ele não entra.
