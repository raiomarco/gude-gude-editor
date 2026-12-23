# N146 no arc: repete cada comando do passo em blocos curtos (um Chrome por vez) até completar as rodadas. Quem chama já está na fila carga-arc.
#   pwsh -NoProfile -File bancada/n146/lote-arc.ps1 -Passo controles|F147|F146|F145 -Ate 22:30
# Saída: 0 completo; 2 erro ou estado diferente; 3 máquina ocupada por 20 min seguidos; 5 chegou a hora de parar
param([Parameter(Mandatory)][ValidateSet('fumaca','controles','F147','F146','F145')][string]$Passo,[Parameter(Mandatory)][string]$Ate,[string]$AlheiaMax='25',[string]$Sufixo='')
$ErrorActionPreference='Stop'; [Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$dir=$PSScriptRoot; $raiz=(Resolve-Path (Join-Path $dir '../..')).Path; $dados=Join-Path $dir 'dados-medida-arc'
$limite=[DateTimeOffset]::ParseExact($Ate,'HH:mm',[Globalization.CultureInfo]::InvariantCulture); if($limite -lt [DateTimeOffset]::Now.AddHours(-6)){$limite=$limite.AddDays(1)}
$p=Get-Process -Id $PID; $p.PriorityClass='BelowNormal'
. (Join-Path $dir 'executor-arc.ps1')
$env:PLAYWRIGHT_CORE='C:\Users\mbenl\AppData\Local\npm-cache\_npx\9833c18b2d85bc59\node_modules\playwright-core\index.mjs'
$env:CHROMIUM='C:\Program Files\Google\Chrome\Application\chrome.exe'; $env:ARGS_DO_CHROME=''
$env:TEMP='C:\Users\mbenl\AppData\Local\Temp\gude-m147'; $env:TMP=$env:TEMP; New-Item -ItemType Directory -Force $env:TEMP | Out-Null
$t=Join-Path $dir 'tempo.mjs'; $tempo=Join-Path $dados "tempo$Sufixo.jsonl"; $trava=@('--alheia-max',$AlheiaMax,'--esperar','1','--minutos','1.8')
$comandos=@(switch($Passo){
 'fumaca'    { ,@($t,(Join-Path $env:TEMP 'fumaca.jsonl'),'--fumaca') }
 'controles' { ,(@($t,(Join-Path $dados "igual$Sufixo.jsonl"),'--controle','igual','--pistas','cima1','--rodadas','4')+$trava); ,(@($t,(Join-Path $dados "atraso$Sufixo.jsonl"),'--controle','atraso','--pistas','cima1','--rodadas','2')+$trava) }
 'F147'      { foreach($x in @('cima1','4'),@('cima1','1'),@('tudo-caro','4'),@('canhoes-198','4')){ ,(@($t,$tempo,'--frentes','F147','--pistas',$x[0],'--cpu',$x[1])+$trava) } }
 'F146'      { foreach($x in 'cima1','tudo-caro','canhoes-198'){ ,(@($t,$tempo,'--frentes','F146','--pistas',$x)+$trava) } }
 'F145'      { foreach($x in 'maratona','tudo-caro','longa'){ ,(@((Join-Path $dir 'f145-arc.mjs'),(Join-Path $dados "f145$Sufixo.jsonl"),'--pistas',$x)+$trava) } }
})
$ocupadaDesde=$null; $n=0
foreach($c in $comandos){
 Write-Linha "COMANDO $($c -join ' ')"
 while($true){
  if([DateTimeOffset]::Now.AddMinutes(4) -ge $limite){Write-Linha 'PAROU: chegou a hora'; exit 5}
  if(Test-Jogo){Write-Linha "ESPERANDO: $jogo"; Start-Sleep -Seconds 60; continue}
  $n++; $reg=Join-Path $dados "bloco-$Passo$Sufixo-$([DateTime]::Now.ToString('HHmmss'))"
  $r=Invoke-Filho 'node' $c ([DateTimeOffset]::Now.AddMinutes(4)) $reg
  $txt=[IO.File]::ReadAllText("$reg.out.log"); $err=[IO.File]::ReadAllText("$reg.err.log")
  [IO.File]::WriteAllText("$reg.carga.json",(ConvertTo-Json -Compress -Depth 4 @{codigo=$r.Codigo;jogo=$jogo;amostras=$r.Amostras}))
  $seg=[Math]::Round(($r.Amostras[-1][0]-$r.Amostras[0][0])/1000); $refazer=$txt -match 'não conta; rode'
  Write-Linha "bloco ${seg}s, código $($r.Codigo)$(if($refazer){', com rodada inválida'}): $(($txt.Trim() -split "`n" | Where-Object {$_ -match 'rodada \d|RECUSADA|fumaça|estados V'} | Select-Object -Last 1))"
  if($r.Codigo -eq 2 -or $r.Codigo -notin -3,-1,0,1,3,4){Write-Host $txt; Write-Host $err; Write-Linha 'PAROU: erro'; exit 2}
  if($r.Codigo -eq -3){Write-Linha "INTERROMPIDO: $jogo"; Start-Sleep -Seconds 60; continue}
  if($r.Codigo -eq 3){if($null -eq $ocupadaDesde){$ocupadaDesde=[DateTimeOffset]::Now}; if(([DateTimeOffset]::Now-$ocupadaDesde).TotalMinutes -ge 20){Write-Linha 'PAROU: máquina ocupada há 20 min'; exit 3}; Start-Sleep -Seconds 20; continue}
  $ocupadaDesde=$null
  if($r.Codigo -in 0,1 -and -not $refazer){Write-Host (($txt -split "`n" | Where-Object {$_ -match 'ganho -?\d|^GANHO|^PIORA|rodadas\)$'}) -join "`n"); break}
 }
}
Write-Linha "FIM do passo $Passo"; exit 0
