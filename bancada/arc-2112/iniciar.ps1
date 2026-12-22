param([Parameter(Mandatory)][ValidateSet('m139','pr31','pr33','pr34','pr35')][string]$Bloco,[string]$Serie='ensaio')
$p=Get-Process -Id $PID; $p.PriorityClass='BelowNormal'; $p.ProcessorAffinity=[intptr]0xffffff
if($Serie -notlike 'ensaio*'){throw 'Este lançador é apenas para ensaios; use iniciar-bateria.ps1 para a série definitiva.'}
$dir=Join-Path $PSScriptRoot $Bloco
foreach($sufixo in @('.log','.erros.log','.FIM','.jsonl','-sem-worker.jsonl','-com-worker.jsonl')) {
 if(Test-Path -LiteralPath (Join-Path $dir "$Serie$sufixo")) { throw "A série $Serie já existe em $Bloco." }
}
$argsProcesso = if ($Bloco -eq 'm139') {
 $trios=if($Serie -like 'ensaio*'){'1'}else{'7'}
 @('-NoProfile','-NonInteractive','-File',"`"$dir\rodar.ps1`"",'-Serie',$Serie,'-Trios',$trios)
} else { @('-NoProfile','-NonInteractive','-File',"`"$PSScriptRoot\processo.ps1`"",'-Bloco',$Bloco,'-Serie',$Serie) }
$processo=Start-Process pwsh -WindowStyle Hidden -PassThru -ArgumentList $argsProcesso -RedirectStandardOutput (Join-Path $dir "$Serie.log") -RedirectStandardError (Join-Path $dir "$Serie.erros.log")
Write-Output "PID=$($processo.Id)"
