param([int]$Raiz)
$ErrorActionPreference = 'Stop'
$self = Get-Process -Id $PID
$self.PriorityClass = 'BelowNormal'
$self.ProcessorAffinity = [intptr]0xffffff
Add-Type @'
using System;
using System.Runtime.InteropServices;
public class ArcJanela {
 [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
 [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
 [DllImport("user32.dll")] public static extern int GetSystemMetrics(int n);
 [DllImport("kernel32.dll", SetLastError=true)] static extern bool GetSystemTimes(out long idle, out long kernel, out long user);
 public static long[] Cpu() { long i,k,u; if (!GetSystemTimes(out i,out k,out u)) throw new Exception("GetSystemTimes falhou"); return new long[] {i,k,u}; }
 public struct RECT { public int Left, Top, Right, Bottom; }
}
'@
$inicio = Get-Date
$inicioCarga = $null
$inicioJogo = $null
$ensaio = $env:ARC_ENSAIO -ne '0'
$logicos = (Get-CimInstance Win32_ComputerSystem).NumberOfLogicalProcessors
if (-not $logicos) { throw 'Número de processadores lógicos indisponível.' }
while ($true) {
  if (-not $ensaio) {
    if (-not $env:ARC_INICIO_BATERIA) { throw 'Início da bateria definitiva não informado.' }
    if ([DateTimeOffset]::Now - [DateTimeOffset]::Parse($env:ARC_INICIO_BATERIA) -gt [TimeSpan]::FromHours(5)) { throw 'Teto de cinco horas da bateria atingido.' }
  }
  $tempos1 = [ArcJanela]::Cpu(); $cronometro = [Diagnostics.Stopwatch]::StartNew()
  $wsl1 = @(Get-CimInstance Win32_PerfRawData_PerfProc_Process | Where-Object Name -eq 'vmmemWSL')
  $cpuProprio1 = (Get-Process -Id $Raiz,$PID -ErrorAction SilentlyContinue | Measure-Object CPU -Sum).Sum
  $antes = @(Get-Process RobloxPlayerBeta -ErrorAction SilentlyContinue)
  Start-Sleep -Seconds 5
  $tempos2 = [ArcJanela]::Cpu(); $segundos = $cronometro.Elapsed.TotalSeconds
  $wsl2 = @(Get-CimInstance Win32_PerfRawData_PerfProc_Process | Where-Object Name -eq 'vmmemWSL')
  $cpuProprio2 = (Get-Process -Id $Raiz,$PID -ErrorAction SilentlyContinue | Measure-Object CPU -Sum).Sum
  $vmmemNucleos = 0.0
  foreach ($b in $wsl2) {
    $a = $wsl1 | Where-Object IDProcess -eq $b.IDProcess | Select-Object -First 1
    if (-not $a -or $b.Timestamp_Sys100NS -le $a.Timestamp_Sys100NS -or $b.PercentProcessorTime -lt $a.PercentProcessorTime) { $vmmemNucleos = 999; continue }
    $vmmemNucleos += ($b.PercentProcessorTime - $a.PercentProcessorTime) / ($b.Timestamp_Sys100NS - $a.Timestamp_Sys100NS)
  }
  $totalTicks = ($tempos2[1]-$tempos1[1])+($tempos2[2]-$tempos1[2])
  if ($totalTicks -le 0) { throw 'CPU total indisponível.' }
  $cpu = 100 * (1 - ($tempos2[0]-$tempos1[0])/$totalTicks)
  $proprio = 100 * [Math]::Max(0, $cpuProprio2-$cpuProprio1) / ($segundos * $logicos)
  $cpuOutros = [Math]::Max(0, $cpu-$proprio)
  $depois = @(Get-Process RobloxPlayerBeta -ErrorAction SilentlyContinue)
  $jogo = $false
  foreach ($b in $depois) {
    $a = $antes | Where-Object Id -eq $b.Id | Select-Object -First 1
    if ($b.WorkingSet64 -gt 500MB -or ($a -and ($b.CPU - $a.CPU) -gt 0.5)) { $jogo = $true }
  }
  $todos = @(Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId)
  $proprios = [System.Collections.Generic.HashSet[int]]::new()
  [void]$proprios.Add($Raiz); [void]$proprios.Add($PID)
  do { $mudou = $false; foreach ($x in $todos) { if ($proprios.Contains([int]$x.ParentProcessId) -and $proprios.Add([int]$x.ProcessId)) { $mudou = $true } } } while ($mudou)
  $gpu = Get-Counter '\GPU Engine(*)\Utilization Percentage' -SampleInterval 1 -MaxSamples 1
  $porPid = @{}
  foreach ($c in $gpu.CounterSamples) { if ($c.Path -match 'pid_(\d+)' -and -not $proprios.Contains([int]$Matches[1])) { $idGpu=$Matches[1]; if (-not $porPid.ContainsKey($idGpu)) { $porPid[$idGpu]=0 }; $porPid[$idGpu]+=$c.CookedValue } }
  if (@($porPid.Values | Where-Object { $_ -gt 30 }).Count) { $jogo = $true }
  $h = [ArcJanela]::GetForegroundWindow(); $pidJanela = [uint32]0
  [void][ArcJanela]::GetWindowThreadProcessId($h, [ref]$pidJanela)
  $ret = New-Object ArcJanela+RECT; [void][ArcJanela]::GetWindowRect($h, [ref]$ret)
  if (-not $proprios.Contains([int]$pidJanela) -and ($ret.Right - $ret.Left) -ge [ArcJanela]::GetSystemMetrics(0) -and ($ret.Bottom - $ret.Top) -ge [ArcJanela]::GetSystemMetrics(1)) { $jogo = $true }
  if ($jogo) {
    [Console]::Error.WriteLine('Jogo ou janela em tela cheia: aguardando.')
    if ($null -eq $inicioJogo) { $inicioJogo = Get-Date }
    if (-not $ensaio -and (Get-Date) - $inicioJogo -gt [TimeSpan]::FromHours(1)) { throw 'Jogo permaneceu ativo por mais de uma hora.' }
    Start-Sleep -Seconds 15; continue
  }
  $inicioJogo = $null
  # CPU total é limite conservador para CPU de terceiros; a estimativa é registrada.
  $cargaAlta = if ($ensaio) { $cpu -gt 40 } else { $cpu -gt 15 -or $vmmemNucleos -gt 1 }
  if ($cargaAlta) {
    if ($null -eq $inicioCarga) { $inicioCarga = Get-Date }
    if (-not $ensaio -and (Get-Date) - $inicioCarga -gt [TimeSpan]::FromMinutes(5)) { throw 'Carga acima do limite por cinco minutos.' }
    Start-Sleep -Seconds 10; continue
  }
  @{ hora = (Get-Date).ToString('o'); cpuTotalPct = [Math]::Round($cpu,2); cpuOutrosPct = [Math]::Round($cpuOutros,2); vmmemWSLNucleos = [Math]::Round($vmmemNucleos,3) } | ConvertTo-Json -Compress
  break
}
