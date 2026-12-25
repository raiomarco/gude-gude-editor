# N173: roletas e giro no Chrome do arc, 25/12/2026

- **(a) Roletas:** B = v2.97 `d0b95eca` contra N = `v297/pas-casas` `0099a193`. Só o `fisica.js` muda.
- **(b) Giro da F144, ponto 1:** V = `d0b95eca`, P = `d3f4d27f`, C = `ba4cb599`. É o ponto que piorou no T1 (+17 a +53 ms) e ficou sem conclusão nos 16 blocos de 24/12.
- **A regra de decisão** está no começo do [decidir.mjs](decidir.mjs), escrita antes de medir. Não mude depois de ver dado.

## Comandos, na ordem (PowerShell 7, no arc)

A reserva do arc tem de estar em nome da GUDE; em nome de outra liderança, a fila `carga-arc` recusa. `$t` é a **sua** thread e `$ate` a hora de parar.

**Entre 01h30 e 05h00 o roteiro só roda com `-Exclusiva`** (é a janela quieta de sempre). Se começar depois das 05h00, tire `-Exclusiva` dos comandos. Sem `-Ate`, para às 08h05.

**1. Preparar.** A pasta `C:\Users\mbenl\gude-n173` já ficou pronta (ver «Ensaio no arc»). Só atualize e confira:

```powershell
$t='<a sua thread>'; $ate='05:15'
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

**2. Ensaio curto (~4 min).** Não vale como medida; prova Chrome, placa, régua e fila:

```powershell
pwsh -NoProfile -File bancada/n173/lote.ps1 -Lote ensaio -Thread $t -Exclusiva -Ate $ate -Iniciar
Get-Content bancada/n173/ensaio/ensaio.FIM; Get-Content bancada/n173/ensaio/ensaio.log -Tail 5
```

A 1ª linha do `.FIM` tem de ser `OK`. `ensaio-fisica-torta` só passa se a física estragada de propósito for acusada. Falhou? Veja `ensaio/ensaio.erros.log` e não siga.

**3. Primeira parte (~55 min):**

```powershell
pwsh -NoProfile -File bancada/n173/lote.ps1 -Lote parte1 -Thread $t -Exclusiva -Ate $ate -Iniciar
Get-Content bancada/n173/dados/parte1.log -Tail 3      # andamento
Get-Content bancada/n173/dados/parte1.FIM              # só existe no fim
node bancada/n173/decidir.mjs
```

**4. Segunda parte (~47 min), só depois do `parte1.FIM`:**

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
| parte1 | **GC** | controles do giro: P, igual, atraso | 6 × 6 | 9 min |
| parte1 | **G** | giro no ponto 1: V, P, C | 8 × 6 | 12 min |
| parte2 | **M4** | Maratona (`cima4`), 4x | 6 × 4 | 11 min |
| parte2 | **C1** | controles das roletas, Tudo Caro, 1x | 6 × 6 | 12 min |
| parte2 | **R1** | Tudo Caro e Roletas, 1x | 12 × 4 | 17 min |
| parte2 | **M1** | Maratona, 1x | 6 × 4 | 9 min |

Preparo ~1 min, parte 1 ~55, parte 2 ~47: **~103 min**, sem descarte nenhum (mais ~4 se repetir o ensaio). Reserve 2 h. **Se atrasar, o que cai é o fim da fila:** M1, depois R1. Lote cortado sai INCOMPLETO, nunca com veredito.

De onde saíram os números: 7 s de régua por bloco e 3,4 s por Chrome (ensaio de 22/12); 3,2 s de montagem da v2.97 na Tudo Caro (13 s a 4x no mesmo ensaio, dividido por 4, porque aqui a CPU só é freada depois da montagem); 1,7 s dos 60 passos, da pausa e do fecho; corrida de 15 s a 4x e 10 s a 1x. Giro: 13 s por tomada, dos 6,05 s por 10 ações do G1 e G2 mais 3 s por Chrome. **Sem medida no arc:** a montagem da Maratona e da Roletas.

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
| `$limite` | teto do ensaio: 8 min |
| `$cheias` | **nova**: 3 descartes por CPU na mesma unidade passam para a próxima |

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

**Sem ensaio nenhum:** `executor.ps1` (Job Object, CPU de terceiros) e `regua/` com estes roteiros, embora sejam as cópias que rodaram em 24/12; a criação do processo pelo WMI; a fila `carga-arc` de verdade; a RTX (`placa`); e todos os tempos previstos.

`ensaio-linux.mjs` é o que rodou aqui; no arc ele não entra.
