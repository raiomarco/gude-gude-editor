param([int]$Raiz)
$ErrorActionPreference = 'Stop'
$p = Get-Process -Id $PID; $p.PriorityClass = 'BelowNormal'; $p.ProcessorAffinity = [intptr]0xffffff
$todos = @(Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,Name)
$proprios = [System.Collections.Generic.HashSet[int]]::new(); [void]$proprios.Add($Raiz)
do { $mudou = $false; foreach ($x in $todos) { if ($proprios.Contains([int]$x.ParentProcessId) -and $proprios.Add([int]$x.ProcessId)) { $mudou = $true } } } while ($mudou)
$chromes = @($todos | Where-Object { $_.Name -eq 'chrome.exe' -and $proprios.Contains([int]$_.ProcessId) })
if (-not $chromes.Count) { throw 'Nenhum Chrome descendente encontrado.' }
foreach ($c in $chromes) {
  $proc = Get-Process -Id $c.ProcessId -ErrorAction SilentlyContinue
  if (-not $proc) { continue }
  if ($proc.PriorityClass -ne 'BelowNormal' -or (([long]$proc.ProcessorAffinity -band (-bnot 0xffffff)) -ne 0)) { throw "Chrome $($c.ProcessId): prioridade $($proc.PriorityClass), afinidade $($proc.ProcessorAffinity)" }
}
