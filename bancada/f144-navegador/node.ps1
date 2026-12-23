# Provas de Node da junção, pela fila do arc: fumaça, prova, controle e o editor de verdade em Node. Repetir refaz tudo.
#   pwsh -NoProfile -File bancada/f144-navegador/node.ps1 -Limite 06:00            entra na fila, roda e sai da fila
#   … -JaNaFila                                                                    quando a vez já foi tomada por fora (também não sai dela)
param([Parameter(Mandatory)][string]$Limite,[string[]]$Modos=@('fumaca','prova','controle','editor'),[int]$Minutos=25,[int]$Esperar=60,[switch]$JaNaFila,
 [string]$Thread='mcp:launch:f26e9a501f5add97550a80966370046cad1639f108e52e2681ac83773eff31c2')
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
function Test-Quieta([double]$Mais){ $d=[DateTimeOffset]::UtcNow.ToOffset([TimeSpan]::FromHours(-3)).TimeOfDay.TotalMinutes; return ($d -ge 90 -and $d -lt 300) -or ($d -lt 90 -and $d+$Mais -ge 90) }
if(Test-Quieta 1){throw 'Janela quieta (01h30 às 05h00): nada roda.'}
$p=Get-Process -Id $PID; $p.PriorityClass='BelowNormal'; $p.ProcessorAffinity=[intptr]0xffffff   # (24 dos 32 processadores)
if(-not $JaNaFila){
 ssh surge "~/busbar/bin/carga-arc entrar --lideranca GUDE --thread $Thread --min $Minutos --esperar $Esperar --descricao 'F144 juncao em Node'"
 if($LASTEXITCODE -ne 0){"Fila do arc: não entrou (código $LASTEXITCODE). Nada rodou."; exit $LASTEXITCODE}
}
try { foreach($m in $Modos){ if(Test-Quieta 1){'Janela quieta: parei.'; break}; "== $m"; & node (Join-Path $PSScriptRoot 'fila-node.mjs') $m $Limite } }
finally { if(-not $JaNaFila){ssh surge "~/busbar/bin/carga-arc sair --thread $Thread"} }
