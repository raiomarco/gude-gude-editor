# Medidas de tempo, uma por vez. uso: pwsh -File tempo.ps1 <f143b|f147|f146>
# No Windows os.loadavg() e 0: a CPU total (%) e a maior carga alheia vao para saida/carga-<tarefa>.txt, antes de cada comando.
param([string]$Tarefa)
(Get-Process -Id $PID).PriorityClass = 'BelowNormal'
$G = 'C:/Users/mbenl/gude-fase2'; $T = "$G/t-f143b"; $A = "$G/t-f146"; $env:T = $T
$carga = "$G/saida/carga-$Tarefa.txt"
function Write-Carga([string]$nome) {
  $c = (Get-CimInstance Win32_PerfFormattedData_PerfOS_Processor -Filter "Name='_Total'").PercentProcessorTime
  $m149 = @(Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -match 'bancada|m149' }).Count
  $jogo = (Get-ItemProperty HKCU:\Software\Valve\Steam).RunningAppID
  "$(Get-Date -Format HH:mm:ss) cpu=$c% nodes_de_bancada=$m149 jogo=$jogo antes de: $nome" | Tee-Object -Append $carga
  if ($jogo) { 'JOGO ABERTO: parei'; exit 3 }
}
if ($Tarefa -eq 'f143b') {
  Set-Location $T
  foreach ($tomada in 1..6) { foreach ($p in 'tudo-caro', 'cima4') { foreach ($n in 30, 200, 1000) {
    Write-Carga "passos $p $n tomada $tomada"
    node --no-warnings passos.mjs $T $p $n $tomada >> "$G/saida/passos.jsonl"; if ($LASTEXITCODE) { "ERRO $LASTEXITCODE"; exit 1 }
  } } }
  node resumo-passos.mjs "$G/saida/passos.jsonl"
} elseif ($Tarefa -eq 'f147') {
  Set-Location "$G/f147"
  foreach ($x in @(@('R','R','cima1','15'), @('R','R','tudo-caro','8'), @('R','R','cima4','8'), @('R','C2','cima1','15'), @('R','C1','cima1','15'), @('R','C2','tudo-caro','8'), @('R','C1','tudo-caro','8'), @('R','C2','cima4','8'), @('R','C1','cima4','8'), @('R','C2','canhoes-198','8'), @('R','C1','canhoes-198','8'))) {
    Write-Carga "tempo $x"; node bancada/f147/tempo.mjs @x | Out-Null; if ($LASTEXITCODE) { "ERRO $LASTEXITCODE" }
  }
  Get-Content bancada/f147/dados/tempo.jsonl
} else {
  Set-Location "$G/f146"
  foreach ($par in @(@('base','cand'), @('reuso','reuso-cand'))) { foreach ($p in 'tudo-caro', 'cima4', 'canhoes-198') {
    Write-Carga "tempo $par $p"; node bancada/f146/tempo.mjs "$A/$($par[0])" "$A/$($par[1])" --pistas $p | ForEach-Object { "$($par -join '>') $_" } | Tee-Object -Append "$G/saida/tempo-f146.txt"
  } }
  Write-Carga 'tempo sem encontros'; node bancada/f146/tempo.mjs "$A/base" "$A/cand" --pistas tudo-caro --encontros nao | ForEach-Object { "base>cand $_" } | Tee-Object -Append "$G/saida/tempo-f146.txt"
}
Write-Carga 'fim'
