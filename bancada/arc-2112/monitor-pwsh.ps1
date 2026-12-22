param([Parameter(Mandatory)][int]$Raiz,[Parameter(Mandatory)][string]$Saida,[Parameter(Mandatory)][string]$Pronto,[Parameter(Mandatory)][string]$Parar,[ValidateRange(2,240)][int]$IntervaloJogoSegundos=240)
$ErrorActionPreference='Stop'
$p=Get-Process -Id $PID; $p.PriorityClass='BelowNormal'; $p.ProcessorAffinity=[intptr]0xffffff
$pai=[Diagnostics.Process]::GetProcessById($Raiz)
$env:ARC_ENSAIO='1'
$proximaVerificacao=[DateTimeOffset]::UtcNow.AddSeconds($IntervaloJogoSegundos); $provaJogo=$null
$stream=[IO.StreamWriter]::new($Saida,$false,[Text.UTF8Encoding]::new($false))
try {
 $primeiro=$true; $contagem=0
 do {
  $evento=$null
  if($provaJogo -and $provaJogo.HasExited){
   if($provaJogo.ExitCode -ne 0 -and $env:ARC_MOTIVO -and -not (Test-Path -LiteralPath $env:ARC_MOTIVO)){[IO.File]::WriteAllText($env:ARC_MOTIVO,'MONITOR_JOGO_ERRO')}
   $evento='verificacao_jogo_concluida'; $provaJogo.Dispose(); $provaJogo=$null; $proximaVerificacao=[DateTimeOffset]::UtcNow.AddSeconds($IntervaloJogoSegundos)
  }
  if(-not $provaJogo -and [DateTimeOffset]::UtcNow -ge $proximaVerificacao){
   $info=[Diagnostics.ProcessStartInfo]::new(); $info.FileName=(Get-Command pwsh).Source; $info.UseShellExecute=$false; $info.CreateNoWindow=$true
   foreach($arg in @('-NoProfile','-NonInteractive','-File',(Join-Path $PSScriptRoot 'm139/ambiente.ps1'),'-Raiz',"$Raiz")){[void]$info.ArgumentList.Add($arg)}
   $provaJogo=[Diagnostics.Process]::Start($info)
   $evento='verificacao_jogo_iniciada'
  }
  $processos=@([Diagnostics.Process]::GetProcessesByName('pwsh'))
  try { $ids=@($processos | Where-Object { $_.Id -ne $PID -and $_.Id -ne $Raiz -and (-not $provaJogo -or $_.Id -ne $provaJogo.Id) } | ForEach-Object { $_.Id } | Sort-Object) }
  finally { foreach($proc in $processos){$proc.Dispose()} }
  $stream.WriteLine((@{hora=[DateTimeOffset]::UtcNow.ToString('o');pids=$ids;evento=$evento} | ConvertTo-Json -Compress)); $contagem++
  if($primeiro -or $contagem % 10 -eq 0){$stream.Flush()}
  if($primeiro){[IO.File]::WriteAllText($Pronto,'OK');$primeiro=$false}
  if(Test-Path -LiteralPath $Parar){break}
  if($pai.HasExited){break}
  Start-Sleep -Milliseconds 100
 } while($true)
} finally { if($provaJogo -and -not $provaJogo.HasExited){Stop-Process -Id $provaJogo.Id -Force -ErrorAction SilentlyContinue}; if($provaJogo){$provaJogo.Dispose()}; $pai.Dispose(); $stream.Dispose() }
