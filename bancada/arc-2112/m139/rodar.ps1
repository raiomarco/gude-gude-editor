param([string]$Serie = 'ensaio', [int]$Trios = 1)
$ErrorActionPreference = 'Stop'
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
trap { [Console]::Error.WriteLine($_.ToString()); [IO.File]::WriteAllText((Join-Path $dir "$Serie.FIM"),"ERRO: $_"); exit 1 }
$p = Get-Process -Id $PID; $p.PriorityClass = 'BelowNormal'; $p.ProcessorAffinity = [intptr]0xffffff
Add-Type @'
using System;
using System.ComponentModel;
using System.Runtime.InteropServices;
public static class ArcJob {
 [StructLayout(LayoutKind.Sequential)] public struct Basic { public long ProcessTime,JobTime; public uint Flags; public UIntPtr Min,Max; public uint Active; public UIntPtr Affinity; public uint Priority,Scheduling; }
 [StructLayout(LayoutKind.Sequential)] public struct IO { public ulong a,b,c,d,e,f; }
 [StructLayout(LayoutKind.Sequential)] public struct Extended { public Basic basic; public IO io; public UIntPtr ProcessMemory,JobMemory,PeakProcess,PeakJob; }
 [DllImport("kernel32.dll", CharSet=CharSet.Unicode, SetLastError=true)] static extern IntPtr CreateJobObject(IntPtr a,string name);
 [DllImport("kernel32.dll", SetLastError=true)] static extern bool SetInformationJobObject(IntPtr h,int k,ref Extended info,uint size);
 [DllImport("kernel32.dll", SetLastError=true)] static extern bool AssignProcessToJobObject(IntPtr h,IntPtr process);
 [DllImport("kernel32.dll")] static extern IntPtr GetCurrentProcess();
 public static void Aplicar() {
   var h=CreateJobObject(IntPtr.Zero,null); if(h==IntPtr.Zero) throw new Win32Exception();
   var info=new Extended(); info.basic.Flags=0x30; info.basic.Priority=0x4000; info.basic.Affinity=(UIntPtr)0xffffff;
   if(!SetInformationJobObject(h,9,ref info,(uint)Marshal.SizeOf<Extended>())) throw new Win32Exception();
   if(!AssignProcessToJobObject(h,GetCurrentProcess())) throw new Win32Exception();
 }
}
'@
[ArcJob]::Aplicar()
$raiz = Resolve-Path (Join-Path $dir '../../..')
Set-Location $raiz
$env:PLAYWRIGHT_CORE = 'C:\Users\mbenl\AppData\Local\npm-cache\_npx\9833c18b2d85bc59\node_modules\playwright-core\index.mjs'
$env:CHROMIUM = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$env:F139_HEADLESS = '1'; $env:F139_PERFIL = 'nativo'; $env:F139_TRIOS = "$Trios"
$env:ARC_ENSAIO = if ($Serie -like 'ensaio*') { '1' } else { '0' }
if ($env:ARC_ENSAIO -eq '0') {
 $inicioArquivo=Join-Path (Split-Path $dir -Parent) 'bateria-inicio.txt'
 if (-not (Test-Path -LiteralPath $inicioArquivo)) { [IO.File]::WriteAllText($inicioArquivo,[DateTimeOffset]::Now.ToString('o')) }
 $env:ARC_INICIO_BATERIA=[IO.File]::ReadAllText($inicioArquivo).Trim()
}
$env:TEMP = 'C:\Users\mbenl\AppData\Local\Temp\gude-marc-chrome'
$env:TMP = $env:TEMP
New-Item -ItemType Directory -Force $env:TEMP | Out-Null
$fim = Join-Path $dir "$Serie.FIM"
try {
 foreach ($motor in @('sem-worker','com-worker')) {
   $saida = Join-Path $dir "$Serie-$motor.jsonl"
   if (Test-Path -LiteralPath $saida) { throw "Arquivo já existe: $saida" }
   & node (Join-Path $dir 'navegador.mjs') ganho $saida $motor 57109e54 d0b95eca origin/pr/worker-testar 7653e8c2
   if ($LASTEXITCODE -ne 0) { throw "Node terminou com código $LASTEXITCODE" }
 }
 [IO.File]::WriteAllText($fim, 'OK')
} catch {
 [Console]::Error.WriteLine($_.ToString())
 [IO.File]::WriteAllText($fim, "ERRO: $_")
 exit 1
}
