# Lança o madrugada.mjs fora da árvore do T3 (WMI), sem janela e em BelowNormal. Prova sem Chrome: node teste-madrugada.mjs e -Ensaio.
#   pwsh -NoProfile -File bancada/n146/madrugada.ps1 -Armar [-IgualVezes 2]      24/12, 04h05 às 06h00
#   pwsh -NoProfile -File bancada/n146/madrugada.ps1 -Ensaio completo|reprovado|cego|prazo|condutor|fila|erro|morte [-Segundos 60]
param([switch]$Armar,[string]$Ensaio='',[int]$Segundos=60,[int]$IgualVezes=1)
$ErrorActionPreference='Stop'; [Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
if($Armar -eq [bool]$Ensaio){throw 'Escolha -Armar ou -Ensaio <cenário>.'}
if($Ensaio -and $Ensaio -notin 'completo','reprovado','cego','prazo','condutor','fila','erro','morte'){throw 'Cenário desconhecido.'}
$roteiro=Join-Path $PSScriptRoot 'madrugada.mjs'
if($Armar){
 $de='2026-12-24T04:05:00-03:00'; $ate='2026-12-24T06:00:00-03:00'; $thread='m147'; $dados=Join-Path $PSScriptRoot 'dados-medida-arc/madrugada'
 if([DateTimeOffset]::Now -ge [DateTimeOffset]$ate){throw 'A hora já passou.'}
 $vivo=@(Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object {$_.CommandLine -match 'madrugada\.mjs' -and $_.CommandLine -notmatch '--ensaio'}); if($vivo.Count){throw "Já há um lançador vivo: $($vivo.ProcessId -join ', ')"}
}else{ $de=[DateTimeOffset]::Now.AddSeconds(2).ToString('o'); $ate=[DateTimeOffset]::Now.AddSeconds(120+$Segundos).ToString('o'); $thread='m147-ensaio'; $dados="C:\Users\mbenl\AppData\Local\Temp\gude-m147-ensaio\$Ensaio" }
New-Item -ItemType Directory -Force $dados | Out-Null
$node=(Get-Command node).Source; $dados=(Resolve-Path $dados).Path
# (o «&» do cmd: a fila é liberada mesmo se o node for morto)
$linha="cmd.exe /d /s /c `"`"$node`" `"$roteiro`" --de $de --ate $ate --igual-vezes $IgualVezes$(if($Ensaio){" --ensaio $Ensaio"}) >> `"$dados\saida.log`" 2>> `"$dados\erros.log`" & ssh -o BatchMode=yes -o ConnectTimeout=15 surge ~/busbar/bin/carga-arc sair --thread $thread >> `"$dados\saida-da-fila.log`" 2>&1`""
$oculto=New-CimInstance -ClassName Win32_ProcessStartup -ClientOnly -Property @{ShowWindow=[uint16]0;PriorityClass=[uint32]16384}
$r=Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{CommandLine=$linha;CurrentDirectory=$PSScriptRoot;ProcessStartupInformation=$oculto}
if($r.ReturnValue -ne 0){throw "WMI não criou o processo: $($r.ReturnValue)"}
Start-Sleep 3; $filho=Get-CimInstance Win32_Process -Filter "ParentProcessId=$($r.ProcessId) AND Name='node.exe'"
"cmd PID $($r.ProcessId); lançador (node) PID $($filho.ProcessId); log em $dados\madrugada.log"
