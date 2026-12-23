# Copiado de aud/ima-1bloco:bancada/arc-2212/fila.ps1; o acréscimo é a parada na hora se um jogo abrir (código -3).
# (n146: além do Roblox, qualquer janela sem moldura que cubra o monitor inteiro. A área de trabalho e a tela de bloqueio não contam)
Add-Type @"
using System; using System.Text; using System.Runtime.InteropServices;
public static class TelaCheia {
 public struct RECT { public int L,T,R,B; }
 [StructLayout(LayoutKind.Sequential)] public struct Monitor { public uint Size; public RECT Tela,Util; public uint Flags; }
 [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h,out RECT r);
 [DllImport("user32.dll")] static extern IntPtr MonitorFromWindow(IntPtr h,uint f);
 [DllImport("user32.dll")] static extern bool GetMonitorInfo(IntPtr m,ref Monitor i);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr h,StringBuilder s,int n);
 [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h,int n);
 [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);
 // "" = não há; senão "classe pid"
 public static string Qual(){ var h=GetForegroundWindow(); if(h==IntPtr.Zero) return ""; RECT r; if(!GetWindowRect(h,out r)) return ""; var m=new Monitor(); m.Size=(uint)Marshal.SizeOf(typeof(Monitor)); if(!GetMonitorInfo(MonitorFromWindow(h,2),ref m)) return "";
  if(r.L>m.Tela.L||r.T>m.Tela.T||r.R<m.Tela.R||r.B<m.Tela.B) return ""; if((GetWindowLong(h,-16)&0xC00000)==0xC00000) return ""; var s=new StringBuilder(256); GetClassName(h,s,256); uint p; GetWindowThreadProcessId(h,out p); return s+" "+p; }
}
"@
function Test-Jogo{
 if(@(Get-Process RobloxPlayerBeta -ErrorAction SilentlyContinue | Where-Object {$_.WorkingSet64 -gt 500MB}).Count){$script:jogo='Roblox';return $true}
 $t=[TelaCheia]::Qual(); if(-not $t){return $false}
 $classe,$id=$t -split ' (?=\d+$)'; $nome=(Get-Process -Id $id -ErrorAction SilentlyContinue).Name
 if($classe -in 'Progman','WorkerW' -or $nome -in 'LockApp','LogonUI','explorer'){return $false}
 $script:jogo="$nome em tela cheia"; return $true
}
# Cada filho roda num Job Object próprio: prioridade baixa, 24 dos 32 processadores, CPU somada e encerramento da árvore
# inteira, inclusive se este pwsh morrer (KILL_ON_JOB_CLOSE: só ele tem o handle)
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
 [DllImport("kernel32.dll",SetLastError=true)] static extern bool CloseHandle(IntPtr h);
 [DllImport("kernel32.dll",SetLastError=true)] static extern bool GetSystemTimes(out long idle,out long kernel,out long user);
 public static IntPtr Criar(){ var h=CreateJobObject(IntPtr.Zero,null); if(h==IntPtr.Zero) throw new Win32Exception(); var i=new Extended(); i.basic.Flags=0x2030; i.basic.Priority=0x4000; i.basic.Affinity=(UIntPtr)0xffffff; if(!SetInformationJobObject(h,9,ref i,(uint)Marshal.SizeOf<Extended>())) throw new Win32Exception(); return h; }
 public static void Por(IntPtr h,IntPtr p){ if(!AssignProcessToJobObject(h,p)) throw new Win32Exception(); }
 // {tudo, uso, uso deste job}, em unidades de 100 ns
 public static long[] Cpu(IntPtr h){ long i,k,u; Conta c; if(!GetSystemTimes(out i,out k,out u)) throw new Win32Exception(); if(!QueryInformationJobObject(h,1,out c,(uint)Marshal.SizeOf<Conta>(),IntPtr.Zero)) throw new Win32Exception(); return new long[]{k+u,k+u-i,c.User+c.Kernel}; }
 public static uint Ativos(IntPtr h){ Conta c; if(!QueryInformationJobObject(h,1,out c,(uint)Marshal.SizeOf<Conta>(),IntPtr.Zero)) throw new Win32Exception(); return c.Active; }
 public static void Encerrar(IntPtr h){ TerminateJobObject(h,1); CloseHandle(h); }
}
'@
function Write-Linha([string]$Texto){ [Console]::Out.WriteLine("$([DateTimeOffset]::Now.ToString('o')) $Texto") }
# Roda um filho até acabar ou até o limite; devolve código (-1 = cortado pelo limite) e as amostras de CPU, uma por segundo
function Invoke-Filho([string]$Exe,[string[]]$Lista,[DateTimeOffset]$Limite,[string]$Registro){
 if($env:ARC_MOTIVO -and (Test-Path -LiteralPath $env:ARC_MOTIVO)){Remove-Item -LiteralPath $env:ARC_MOTIVO}   # (sobra de outro filho)
 $i=[Diagnostics.ProcessStartInfo]::new((Get-Command $Exe).Source); $i.UseShellExecute=$false; $i.CreateNoWindow=$true; $i.WorkingDirectory=$raiz
 $i.RedirectStandardOutput=$true; $i.RedirectStandardError=$true
 foreach($x in $Lista){[void]$i.ArgumentList.Add($x)}
 $job=[ArcFila]::Criar(); $amostras=[Collections.Generic.List[object]]::new()
 $o=[IO.File]::Open("$Registro.out.log",'Append','Write','Read'); $e=[IO.File]::Open("$Registro.err.log",'Append','Write','Read')
 try {
  $f=[Diagnostics.Process]::Start($i); [ArcFila]::Por($job,$f.Handle)
  $to=$f.StandardOutput.BaseStream.CopyToAsync($o); $te=$f.StandardError.BaseStream.CopyToAsync($e); $codigo=$null
  do {
   $amostras.Add(@([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())+[ArcFila]::Cpu($job))
   if([DateTimeOffset]::Now -ge $Limite){$codigo=-1;break}
   if($Pai -and -not (Get-Process -Id $Pai -ErrorAction SilentlyContinue)){$codigo=-4;break}   # (o lançador sumiu)
   if(Test-Jogo){$codigo=-3;break}   # (jogo aberto: sai da frente na hora)
  } while(-not $f.WaitForExit(1000))
  $amostras.Add(@([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())+[ArcFila]::Cpu($job))
  if($null -eq $codigo){
   $codigo=$f.ExitCode; $k=0; while([ArcFila]::Ativos($job) -and $k++ -lt 20){Start-Sleep -Milliseconds 100}
   $script:sobras=[ArcFila]::Ativos($job); if($sobras){Write-Linha "AVISO: $sobras processo(s) sobraram depois do node e foram encerrados"}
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
 return [Math]::Round(100*(($b[2]-$a[2])-($b[3]-$a[3]))/($b[1]-$a[1]),2)
}
