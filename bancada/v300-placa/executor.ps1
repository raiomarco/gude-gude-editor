# Job Object da n173, com três vagas para o Chrome e uma para o PowerShell, BelowNormal,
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
 // CPU total, ocupada e do job em unidades de 100 ns, depois a quantidade de processos ativos
 public static long[] Cpu(IntPtr h){ long i,k,u; Conta c; if(!GetSystemTimes(out i,out k,out u)) throw new Win32Exception(); if(!QueryInformationJobObject(h,1,out c,(uint)Marshal.SizeOf<Conta>(),IntPtr.Zero)) throw new Win32Exception(); return new long[]{k+u,k+u-i,c.User+c.Kernel,c.Active}; }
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
Add-Type -Path (Join-Path $PSScriptRoot 'gude-local.cs')
class FalhaPagina : System.Exception {
 FalhaPagina([string]$motivo) : base($motivo) {}
}
function Add-Amostra {
 $amostras.Add(@([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())+[ArcFila]::Cpu($job))
 if([DateTimeOffset]::Now -ge $limite){throw 'LIMITE'}
 if(Test-Jogo){throw 'JOGO'}
 if(!$servidor.Iniciou -and $relogio.Elapsed.TotalSeconds -ge 8){throw [FalhaPagina]::new('SEM PAGINA')}
 if($chromeProcess.HasExited){throw [FalhaPagina]::new("Chrome saiu com $($chromeProcess.ExitCode)")}
}
function Wait-Resposta($Tarefa){
 while(-not $Tarefa.IsCompleted){
  Add-Amostra
  if(!$Tarefa.IsCompleted -and $relogio.Elapsed.TotalSeconds -ge 45){throw [FalhaPagina]::new('SEM RESPOSTA')}
  [void][Threading.Tasks.Task]::WaitAny(@($Tarefa),200)
 }
 try {return $Tarefa.GetAwaiter().GetResult()}
 catch [Net.WebSockets.WebSocketException], [IO.IOException] {throw [FalhaPagina]::new("Falha de comunicação: $($_.Exception.Message)")}
}
function Get-Placa {
 $detalhes=Wait-Resposta ($servidor.Cdp('SystemInfo.getInfo','{}')) | ConvertFrom-Json -AsHashtable -Depth 50
 $gpu=$detalhes.gpu
 $renderer=$gpu.auxAttributes.glRenderer; $canvas=$gpu.featureStatus.'2d_canvas'
 if($renderer -notmatch 'RTX 5090' -or $canvas -notmatch '^enabled'){throw "Renderizador inválido: $renderer $canvas"}
 return @{renderer=$renderer;canvas=$canvas}
}
function Invoke-Bloco($u, $pastaSite=$site) {
 $perfil=Join-Path $local ([guid]::NewGuid().ToString())
 $porta=Join-Path $perfil 'DevToolsActivePort'
 $servidor=[GudeLocal]::new($pastaSite)
 $job=[ArcFila]::Criar()
 $amostras=[Collections.Generic.List[object]]::new()
 try {
  $i=[Diagnostics.ProcessStartInfo]::new($env:CHROMIUM)
  $i.UseShellExecute=$false; $i.WindowStyle='Hidden'; $i.WorkingDirectory=$raiz
  # No Chrome oficial do Windows, --single-process internaliza o armazenamento,
  # mas os dois renderizadores continuam em processos próprios.
  foreach($arg in @('--headless','--no-startup-window','--no-first-run','--no-default-browser-check',
    '--disable-background-networking','--disable-extensions','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--disable-component-update','--disable-sync',
    '--no-service-autorun','--disable-breakpad','--disable-crashpad-for-testing','--mute-audio',
    '--disable-features=SpareRendererForSitePerProcess,PaintHolding,MediaRouter,OptimizationHints','--disable-default-apps','--disable-component-extensions-with-background-pages',
    '--enable-gpu','--single-process','--in-process-gpu','--enable-features=NetworkServiceInProcess2','--renderer-process-limit=1',
    '--force-device-scale-factor=1','--window-size=1280,800','--remote-debugging-port=0',"--user-data-dir=$perfil")){
   [void]$i.ArgumentList.Add($arg)
  }
  $chromeProcess=[Diagnostics.Process]::Start($i)
  try {[ArcFila]::Por($job,$chromeProcess.Handle)} catch {if(-not $chromeProcess.HasExited){$chromeProcess.Kill($true)}; throw}
  do {
   Add-Amostra
   Start-Sleep -Milliseconds 100
   $endereco=@(Get-Content -LiteralPath $porta -ErrorAction SilentlyContinue)
  } until($endereco.Count -ge 2 -and $endereco[0] -match '^\d+$' -and $endereco[1] -like '/devtools/browser/*')
  Clear-Auxiliar $job $chromeProcess.Id
  [void](Wait-Resposta ($servidor.Conectar("ws://127.0.0.1:$($endereco[0])$($endereco[1])")))
  $info=Get-Placa
  Write-Linha "$nome $($info.renderer) canvas=$($info.canvas) perfil=$(Split-Path $perfil -Leaf)"
  $versao=(Wait-Resposta ($servidor.Cdp('Browser.getVersion','{}')) | ConvertFrom-Json).product
  $url="$($servidor.Origem)/gude.html?pr=$($u.pr)&pista=$($u.pista)"
  Add-Amostra
  [void](Wait-Resposta ($servidor.Cdp('Target.createTarget',(@{url=$url} | ConvertTo-Json -Compress))))
  $x=Wait-Resposta $servidor.Resultado | ConvertFrom-Json
  Add-Amostra
  if($x.erro){throw [FalhaPagina]::new($x.erro)}
  $depois=Get-Placa
  if($depois.renderer -ne $info.renderer -or $depois.canvas -ne $info.canvas){throw 'Renderizador mudou'}
  foreach($t in $x.tomadas){foreach($k in $u.campos){if(-not ($t.ms.$k -gt 0)){throw "Tempo inválido: $k"}}}
  $x | Add-Member -NotePropertyMembers @{nome=$u.nome;pr=$u.pr;pista=$u.pista;cpu=1;chrome=$versao;renderer=$info.renderer;canvas=$info.canvas}
  try {[void]$servidor.Cdp('Browser.close','{}').Wait(1000)} catch {Write-Linha 'Canal CDP fechado ao sair'}
  [void]$chromeProcess.WaitForExit(1500)
  return [pscustomobject]@{Bloco=$x;Amostras=$amostras}
 } finally {
  try {
   if($chromeProcess -and !$servidor.Resultado.IsCompleted){
    Write-Linha "Último pedido $($servidor.Ultimo), etapa $($servidor.Etapa)"
    foreach($c in Get-CimInstance Win32_Process -Filter "ParentProcessId=$($chromeProcess.Id) AND Name='chrome.exe'"){
     if($c.CommandLine -match "--utility-sub-type=(\S+)" -or $c.CommandLine -match "--type=(\S+)"){Write-Linha "Processo do bloco $($Matches[1])"}
    }
   }
  } finally {[ArcFila]::Encerrar($job)}
  $servidor.Dispose()
  # O encerramento do job é assíncrono. Espere o Chrome soltar o perfil da tentativa.
  if($chromeProcess){[void]$chromeProcess.WaitForExit(1500)}
  if(Test-Path -LiteralPath $perfil){Remove-Item -LiteralPath $perfil -Recurse -Force -ErrorAction SilentlyContinue}
 }
}
# CPU de terceiros (%) entre dois instantes, pelas amostras que os cercam
function Measure-Terceiros($Amostras,[long]$De,[long]$Ate){
 $a=$Amostras | Where-Object {$_[0] -le $De} | Select-Object -Last 1; if(-not $a){$a=$Amostras[0]}
 $b=$Amostras | Where-Object {$_[0] -ge $Ate} | Select-Object -First 1; if(-not $b){$b=$Amostras[$Amostras.Count-1]}
 if($b[1] -le $a[1]){return 999}
 return 100*(($b[2]-$a[2])-($b[3]-$a[3]))/($b[1]-$a[1])
}
