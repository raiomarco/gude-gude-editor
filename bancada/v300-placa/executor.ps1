# Job Object da n173, com limite de três processos além deste pwsh, BelowNormal,
# sem limitar afinidade, e encerramento ao fechar o handle. Jogos de frota-medir.
function Test-Jogo {
 if(Get-Process RobloxPlayerBeta -ErrorAction SilentlyContinue | Where-Object WorkingSet64 -ge 500MB){return $true}
 if(Get-Process Minecraft.Windows -ErrorAction SilentlyContinue){return $true}
 if((Get-Process steam -ErrorAction SilentlyContinue) -and (Get-ItemProperty 'HKCU:\Software\Valve\Steam' -ErrorAction SilentlyContinue).RunningAppID){return $true}
 if(Get-Process javaw,java -ErrorAction SilentlyContinue){
  if(Get-CimInstance Win32_Process -Filter "Name='javaw.exe' or Name='java.exe'" | Where-Object {
   $_.CommandLine -match 'prismlauncher|minecraft|modrinth|curseforge|lunarclient|fabricmc' -and $_.CommandLine -notmatch 'nogui|server\S*\.jar'
  }){return $true}
 }
 return $false
}
Add-Type @'
using System;
using System.ComponentModel;
using System.Runtime.InteropServices;
public static class ArcFila {
 [StructLayout(LayoutKind.Sequential)] struct Basic { public long ProcessTime,JobTime; public uint Flags; public UIntPtr Min,Max; public uint Active; public UIntPtr Affinity; public uint Priority,Scheduling; }
 [StructLayout(LayoutKind.Sequential)] struct IO { public ulong a,b,c,d,e,f; }
 [StructLayout(LayoutKind.Sequential)] struct Extended { public Basic basic; public IO io; public UIntPtr ProcessMemory,JobMemory,PeakProcess,PeakJob; }
 [StructLayout(LayoutKind.Sequential)] struct Conta { public long User,Kernel,PeriodUser,PeriodKernel; public uint Faults,Total,Active,Terminated; }
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern IntPtr CreateJobObject(IntPtr a,string n);
 [DllImport("kernel32.dll",SetLastError=true)] static extern bool SetInformationJobObject(IntPtr h,int k,ref Extended i,uint s);
 [DllImport("kernel32.dll",SetLastError=true)] static extern bool QueryInformationJobObject(IntPtr h,int k,out Conta c,uint s,IntPtr r);
 [DllImport("kernel32.dll",SetLastError=true)] static extern bool AssignProcessToJobObject(IntPtr h,IntPtr p);
 [DllImport("kernel32.dll",SetLastError=true)] static extern bool TerminateJobObject(IntPtr h,uint c);
 [DllImport("kernel32.dll",SetLastError=true)] static extern bool IsProcessInJob(IntPtr p,IntPtr h,out bool dentro);
 public static bool Nosso(IntPtr h,IntPtr p){ return IsProcessInJob(p,h,out var dentro) && dentro; }
 [DllImport("kernel32.dll",SetLastError=true)] static extern bool CloseHandle(IntPtr h);
 [DllImport("kernel32.dll",SetLastError=true)] static extern bool GetSystemTimes(out long idle,out long kernel,out long user);
 public static IntPtr Criar(){ var h=CreateJobObject(IntPtr.Zero,null); if(h==IntPtr.Zero) throw new Win32Exception(); var i=new Extended(); i.basic.Flags=0x2028; i.basic.Priority=0x4000; i.basic.Active=3; if(!SetInformationJobObject(h,9,ref i,(uint)Marshal.SizeOf<Extended>())) throw new Win32Exception(); return h; }
 public static void Por(IntPtr h,IntPtr p){ if(!AssignProcessToJobObject(h,p)) throw new Win32Exception(); }
 // {tudo, uso, uso deste job}, em unidades de 100 ns
 public static long[] Cpu(IntPtr h){ long i,k,u; Conta c; if(!GetSystemTimes(out i,out k,out u)) throw new Win32Exception(); if(!QueryInformationJobObject(h,1,out c,(uint)Marshal.SizeOf<Conta>(),IntPtr.Zero)) throw new Win32Exception(); return new long[]{k+u,k+u-i,c.User+c.Kernel}; }
 public static uint Ativos(IntPtr h){ Conta c; if(!QueryInformationJobObject(h,1,out c,(uint)Marshal.SizeOf<Conta>(),IntPtr.Zero)) throw new Win32Exception(); return c.Active; }
 public static void Encerrar(IntPtr h){ TerminateJobObject(h,1); CloseHandle(h); }
}
'@
# O Chrome instalado no Windows abre o Crashpad mesmo com --disable-crashpad-for-testing.
# Antes de criar a página, liberar a vaga ocupada pelo auxiliar só deste Chrome.
function Clear-Auxiliar([intptr]$Job,[int]$Navegador){
 $chrome=Get-Process -Id $Navegador
 if($chrome.Name -ne 'chrome' -or -not [ArcFila]::Nosso($Job,$chrome.Handle)){throw 'Chrome fora do job'}
 foreach($x in Get-CimInstance Win32_Process -Filter "ParentProcessId=$Navegador AND Name='chrome.exe'"){
  if($x.CommandLine -notmatch '(?:^|\s)--type=crashpad-handler(?:\s|$)'){continue}
  $aux=Get-Process -Id $x.ProcessId -ErrorAction SilentlyContinue
  if($aux -and [ArcFila]::Nosso($Job,$aux.Handle)){
   $aux.Kill(); $aux.WaitForExit()
   Write-Linha "Crashpad do Chrome $Navegador encerrado, PID $($aux.Id)"
  }
 }
}
# Roda um filho até acabar ou até o limite; devolve código (-1 = cortado pelo limite) e as amostras de CPU, a cada 250 ms
function Invoke-Filho([string]$Exe,[string[]]$Lista,[DateTimeOffset]$Limite,[string]$Registro){
 $i=[Diagnostics.ProcessStartInfo]::new((Get-Command $Exe).Source); $i.UseShellExecute=$false; $i.CreateNoWindow=$true; $i.WorkingDirectory=$raiz
 $i.RedirectStandardOutput=$true; $i.RedirectStandardError=$true
 foreach($x in $Lista){[void]$i.ArgumentList.Add($x)}
 $job=[ArcFila]::Criar(); $amostras=[Collections.Generic.List[object]]::new()
 $o=[IO.File]::Open("$Registro.out.log",'Append','Write','Read'); $e=[IO.File]::Open("$Registro.err.log",'Append','Write','Read')
 try {
  $sinal=$Lista[-1]+'.pid'
  if(Test-Path $sinal){Remove-Item -LiteralPath $sinal}
  $f=[Diagnostics.Process]::Start($i)
  try {[ArcFila]::Por($job,$f.Handle)} catch {if(-not $f.HasExited){$f.Kill($true); $f.WaitForExit()}; throw}
  $to=$f.StandardOutput.BaseStream.CopyToAsync($o); $te=$f.StandardError.BaseStream.CopyToAsync($e); $codigo=$null
  do {
   $amostras.Add(@([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())+[ArcFila]::Cpu($job))
   if([DateTimeOffset]::Now -ge $Limite){$codigo=-1;break}
   if(Test-Jogo){$codigo=-3;break}   # (jogo aberto: sai da frente na hora)
   if(Test-Path -LiteralPath $sinal){
    Clear-Auxiliar $job ([int][IO.File]::ReadAllText($sinal))
    Remove-Item -LiteralPath $sinal
   }
  } while(-not $f.WaitForExit(250))
  $amostras.Add(@([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())+[ArcFila]::Cpu($job))
  if($null -eq $codigo){
   $codigo=$f.ExitCode; $k=0; while([ArcFila]::Ativos($job) -and $k++ -lt 20){Start-Sleep -Milliseconds 100}
   $script:sobras=[ArcFila]::Ativos($job); if($sobras){Write-Linha "Encerrados pelo Job Object: $sobras"}
  }
 } finally {
  [ArcFila]::Encerrar($job)   # (só o que este filho abriu)
  if($to){[void][Threading.Tasks.Task]::WaitAll(@($to,$te),5000)}
  $o.Dispose(); $e.Dispose()
 }
 return [pscustomobject]@{Codigo=$codigo;Amostras=$amostras}
}
# CPU de terceiros (%) entre dois instantes, pelas amostras que os cercam
function Measure-Terceiros($Amostras,[long]$De,[long]$Ate){
 $a=$Amostras | Where-Object {$_[0] -le $De} | Select-Object -Last 1; if(-not $a){$a=$Amostras[0]}
 $b=$Amostras | Where-Object {$_[0] -ge $Ate} | Select-Object -First 1; if(-not $b){$b=$Amostras[$Amostras.Count-1]}
 if($b[1] -le $a[1]){return 999}
 return 100*(($b[2]-$a[2])-($b[3]-$a[3]))/($b[1]-$a[1])
}
