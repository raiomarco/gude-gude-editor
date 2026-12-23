# A janela de 24/12 no arc. Comandos e ordem: JANELA.md.
#   pwsh -NoProfile -File bancada/janela-2412/janela.ps1 -Conferir               o que impede a janela (sem abrir nada); -Regua junta jogo, CPU e as sondas da F143b, ~15 s
#   pwsh -NoProfile -File bancada/janela-2412/janela.ps1 -Thread <a sua>         lança o condutor fora da árvore do T3, sem janela, e devolve o terminal
# Lançado antes das 02h00, ele espera. Repetir o comando depois de uma queda continua de onde parou.
param([switch]$Conferir,[switch]$Regua,[string]$Thread='')
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$condutor=Join-Path $PSScriptRoot 'condutor.mjs'; $dados=Join-Path $PSScriptRoot 'dados'
$extra=@(if($Regua){'--regua'}); & node $condutor --conferir @extra; $impede=$LASTEXITCODE
if($Conferir){exit $impede}
if($Thread -notmatch '^[\w:.-]+$'){throw 'Diga -Thread <a sua thread do T3>.'}
$plano=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'plano.json') -Raw | ConvertFrom-Json; $ate=[DateTimeOffset]$plano.ate
if([DateTimeOffset]::Now -ge $ate){throw "A janela já acabou ($ate)."}
if(($ate-[DateTimeOffset]::Now).TotalHours -gt 12){throw 'Cedo demais: lance a partir das 16h00 da véspera.'}
if($impede){'AVISO: há bloqueio acima. O condutor começa assim mesmo e espera cada um sair; resolva antes das 02h00.'}
New-Item -ItemType Directory -Force $dados | Out-Null
$node=(Get-Command node).Source
$linha="cmd.exe /d /s /c `"`"$node`" `"$condutor`" --thread $Thread >> `"$dados\saida.log`" 2>> `"$dados\erros.log`"`""
$oculto=New-CimInstance -ClassName Win32_ProcessStartup -ClientOnly -Property @{ShowWindow=[uint16]0;PriorityClass=[uint32]16384}
$r=Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{CommandLine=$linha;CurrentDirectory=$PSScriptRoot;ProcessStartupInformation=$oculto}
if($r.ReturnValue -ne 0){throw "WMI não criou o processo: $($r.ReturnValue)"}
"Condutor lançado (PID $($r.ProcessId) do cmd). Andamento: $dados\condutor.log; no fim: $dados\RELATORIO.md"
