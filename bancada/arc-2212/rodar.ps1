# Roda uma lista de séries em sequência, num processo próprio e oculto. Repetir o mesmo comando retoma.
# Uso: pwsh -NoProfile -File bancada/arc-2212/rodar.ps1 -Plano <plano.json> [-Iniciar]
# plano.json: [{"serie":"nome","semente":1,"rodadas":16,"caso":"tudo-caro:1:sem","lados":["A1=ref",...]}]
param([Parameter(Mandatory)][string]$Plano,[switch]$Iniciar,[int]$Minutos=90,[switch]$Ensaio)
$ErrorActionPreference='Stop'
$Plano=(Resolve-Path $Plano).Path
$base=Join-Path (Split-Path $Plano) ([IO.Path]::GetFileNameWithoutExtension($Plano))
if($Iniciar){
 if(Test-Path -LiteralPath "$base.FIM"){Remove-Item -LiteralPath "$base.FIM"}
 # (criado pelo WMI: fora da árvore do T3, que pode reiniciar sem derrubar a medição)
 $linha="cmd.exe /d /s /c `"pwsh -NoProfile -NonInteractive -File `"$PSCommandPath`" -Plano `"$Plano`" -Minutos $Minutos$(if($Ensaio){' -Ensaio'}) >> `"$base.log`" 2>> `"$base.erros.log`"`""
 $oculto=New-CimInstance -ClassName Win32_ProcessStartup -ClientOnly -Property @{ShowWindow=[uint16]0}
 $r=Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{CommandLine=$linha;CurrentDirectory=(Split-Path $Plano);ProcessStartupInformation=$oculto}
 if($r.ReturnValue -ne 0){throw "WMI não criou o processo: $($r.ReturnValue)"}
 "PID=$($r.ProcessId)"; exit
}
$p=Get-Process -Id $PID; $p.PriorityClass='BelowNormal'; $p.ProcessorAffinity=[intptr]0xffffff
# (o Job Object faz o Chrome herdar prioridade baixa e 24 dos 32 processadores)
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
$env:TEMP='C:\Users\mbenl\AppData\Local\Temp\gude-ima1-chrome'; $env:TMP=$env:TEMP
New-Item -ItemType Directory -Force $env:TEMP | Out-Null
$env:ARC_MOTIVO=Join-Path $env:TEMP 'motivo.txt'
$env:ARC_ENSAIO=if($Ensaio){'1'}else{'0'}
$env:ARC_INICIO_BATERIA=[DateTimeOffset]::Now.ToString('o')
$env:ARC_FIM_JANELA=[DateTimeOffset]::Now.AddMinutes($Minutos).ToString('o')
$fim='OK'
function Save-Marco([string]$Texto){
 if((Split-Path $Plano) -ne $PSScriptRoot){return}   # (plano de teste, fora da bancada)
 git add -- bancada/arc-2212
 git commit -q -m $Texto -m 'Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>' -- bancada/arc-2212
}
try {
 foreach($s in (Get-Content -LiteralPath $Plano -Raw | ConvertFrom-Json)){
  $lados=@($s.lados)
  $env:ARC_PORTAO=if($s.portao){$s.portao}else{'natural'}
  & node (Join-Path $PSScriptRoot 'medir-1bloco.mjs') (Join-Path (Split-Path $Plano) "$($s.serie).jsonl") $s.semente $s.rodadas $s.caso @lados
  if($LASTEXITCODE -ne 0){throw "Série $($s.serie): node terminou com código $LASTEXITCODE"}
  Save-Marco "Registra a série $($s.serie) completa"
 }
} catch { $fim=if([DateTimeOffset]::Now -ge [DateTimeOffset]::Parse($env:ARC_FIM_JANELA)){'PAUSADO_JANELA'}else{"ERRO: $_"}; [Console]::Error.WriteLine($fim) }
[IO.File]::WriteAllText("$base.FIM",$fim)
Save-Marco "Registra a bateria até aqui: $fim"
