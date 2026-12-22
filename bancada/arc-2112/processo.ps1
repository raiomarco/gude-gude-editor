param([Parameter(Mandatory)][ValidateSet('pr31','pr33','pr34','pr35')][string]$Bloco, [string]$Serie='ensaio')
$ErrorActionPreference='Stop'
$dir=Join-Path $PSScriptRoot $Bloco
trap { [Console]::Error.WriteLine($_.ToString()); [IO.File]::WriteAllText((Join-Path $dir "$Serie.FIM"),"ERRO: $_"); exit 1 }
$p=Get-Process -Id $PID; $p.PriorityClass='BelowNormal'; $p.ProcessorAffinity=[intptr]0xffffff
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
 public static void Aplicar() { var h=CreateJobObject(IntPtr.Zero,null); if(h==IntPtr.Zero) throw new Win32Exception(); var i=new Extended(); i.basic.Flags=0x30; i.basic.Priority=0x4000; i.basic.Affinity=(UIntPtr)0xffffff; if(!SetInformationJobObject(h,9,ref i,(uint)Marshal.SizeOf<Extended>())) throw new Win32Exception(); if(!AssignProcessToJobObject(h,GetCurrentProcess())) throw new Win32Exception(); }
}
'@
[ArcJob]::Aplicar()
Set-Location (Resolve-Path (Join-Path $PSScriptRoot '../..'))
$env:PLAYWRIGHT_CORE='C:\Users\mbenl\AppData\Local\npm-cache\_npx\9833c18b2d85bc59\node_modules\playwright-core\index.mjs'
$env:CHROMIUM='C:\Program Files\Google\Chrome\Application\chrome.exe'
$env:TEMP='C:\Users\mbenl\AppData\Local\Temp\gude-marc-chrome'; $env:TMP=$env:TEMP
$env:ARC_ENSAIO=if($Serie -like 'ensaio*'){'1'}else{'0'}
if($env:ARC_ENSAIO -eq '0') {
 Remove-Item Env:ARC_PULAR_CASOS -ErrorAction SilentlyContinue
 $inicioArquivo=Join-Path $PSScriptRoot 'bateria-inicio.txt'
 if(-not (Test-Path -LiteralPath $inicioArquivo)){[IO.File]::WriteAllText($inicioArquivo,[DateTimeOffset]::Now.ToString('o'))}
 $env:ARC_INICIO_BATERIA=[IO.File]::ReadAllText($inicioArquivo).Trim()
}
New-Item -ItemType Directory -Force $env:TEMP | Out-Null
$env:ARC_SAIDA=Join-Path $dir "$Serie.jsonl"
$fim=Join-Path $dir "$Serie.FIM"
try {
 if(Test-Path -LiteralPath $env:ARC_SAIDA){throw 'Saída já existe.'}
 switch($Bloco){
  'pr31' { $trios=if($env:ARC_ENSAIO -eq '1'){'1'}else{''}; & node (Join-Path $dir 'prova.mjs') ganho $env:ARC_SAIDA $trios; if($LASTEXITCODE -ne 0){throw "Ensaio de edição terminou com código $LASTEXITCODE"}; & node (Join-Path $dir 'prova.mjs') partida $env:ARC_SAIDA $trios }
  'pr33' { if($env:ARC_ENSAIO -eq '1'){$env:ARC_TRIOS='1'}else{Remove-Item Env:ARC_TRIOS -ErrorAction SilentlyContinue}; & node (Join-Path $dir 'medir-ganho.mjs') d0b95eca 500eea6 }
  'pr34' { $trios=if($env:ARC_ENSAIO -eq '1'){'1'}else{'7'}; & node (Join-Path $dir 'medir.mjs') $env:ARC_SAIDA $trios }
  'pr35' { $trios=if($env:ARC_ENSAIO -eq '1'){'1'}else{'7'}; & node (Join-Path $dir 'provar.mjs') ganho d0b95eca 2f7e1a8 '--perfil=nativo' "--trios=$trios" "--out=$env:ARC_SAIDA" }
 }
 if($LASTEXITCODE -ne 0){throw "Node terminou com código $LASTEXITCODE"}
 [IO.File]::WriteAllText($fim,'OK')
} catch { [Console]::Error.WriteLine($_.ToString()); [IO.File]::WriteAllText($fim,"ERRO: $_"); exit 1 }
