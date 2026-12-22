param([ValidateRange(1,300)][int]$Minutos=180)
$ErrorActionPreference='Stop'
$p=Get-Process -Id $PID; $p.PriorityClass='BelowNormal'; $p.ProcessorAffinity=[intptr]0xffffff
$logs=Join-Path $PSScriptRoot 'bateria-logs'; New-Item -ItemType Directory -Force $logs | Out-Null
$id=[DateTimeOffset]::Now.ToString('yyyyMMdd-HHmmss-fff')
$processo=Start-Process pwsh -WindowStyle Hidden -PassThru -ArgumentList @('-NoProfile','-NonInteractive','-File',"`"$PSScriptRoot\bateria.ps1`"",'-IdExec',$id,'-Minutos',"$Minutos") -RedirectStandardOutput (Join-Path $logs "$id.log") -RedirectStandardError (Join-Path $logs "$id.erros.log")
Write-Output "PID=$($processo.Id); FIM=$(Join-Path $logs "$id.FIM"); LOG=$(Join-Path $logs "$id.log")"
