# Etapa EXTRA da janela: F121 (sombras-direita) no primeiro quadro 3D. Só roda depois de a fila principal terminar.
#   pwsh -NoProfile -File bancada/arc-2212/sombras/sombras.ps1 -Iniciar           lança fora da árvore do T3 e ESPERA a fila.FIM
#   pwsh -NoProfile -File bancada/arc-2212/sombras/sombras.ps1 -Ensaio -Iniciar   1 bloco dos cenários 1 e 3, só funcionamento
# Se a fila for relançada no meio, esta etapa encerra o que abriu, descarta o bloco e volta a esperar. Resultado em sombras.FIM.
# As funções são cópia das de fila.ps1 (20a46177), com o acréscimo de ceder a vez.
param([switch]$Iniciar,[switch]$Ensaio,[string]$Abertura='2026-12-23T02:00:00-03:00',[string]$Fim='2026-12-23T04:54:00-03:00')
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$dir=$PSScriptRoot; $antigo=Join-Path $dir '../../arc-2112'; $raiz=(Resolve-Path (Join-Path $dir '../../..')).Path
$fimDaFila=Join-Path $dir '../fila.FIM'; $base=Join-Path $dir $(if($Ensaio){'sombras-ensaio'}else{'sombras'})
$abre=[DateTimeOffset]::Parse($Abertura); $fecha=[DateTimeOffset]::Parse($Fim)
if($Iniciar){
 if(-not $Ensaio -and ([DateTimeOffset]::Now -lt $abre -or [DateTimeOffset]::Now -ge $fecha)){throw "Fora da janela: $Abertura a $Fim."}
 $vivos=@(Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and $_.Name -eq 'pwsh.exe' -and $_.CommandLine -match 'sombras[\\/]sombras\.ps1' -and $_.CommandLine -notmatch '-Iniciar' })
 if($vivos.Count){throw "A etapa extra já está viva: $($vivos.ProcessId -join ', ')"}
 if(Test-Path -LiteralPath "$base.FIM"){Remove-Item -LiteralPath "$base.FIM"}
 $linha="cmd.exe /d /s /c `"pwsh -NoProfile -NonInteractive -File `"$PSCommandPath`" -Abertura $Abertura -Fim $Fim$(if($Ensaio){' -Ensaio'}) >> `"$base.log`" 2>> `"$base.erros.log`"`""
 $oculto=New-CimInstance -ClassName Win32_ProcessStartup -ClientOnly -Property @{ShowWindow=[uint16]0}
 $r=Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{CommandLine=$linha;CurrentDirectory=$dir;ProcessStartupInformation=$oculto}
 if($r.ReturnValue -ne 0){throw "WMI não criou o processo: $($r.ReturnValue)"}
 "PID=$($r.ProcessId)"; exit
}
$p=Get-Process -Id $PID; $p.PriorityClass='BelowNormal'; $p.ProcessorAffinity=[intptr]0xffffff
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
# Roda um filho até acabar ou até o limite; devolve código (-1 = cortado pelo limite, -2 = a fila voltou) e as amostras de CPU, uma por segundo
function Invoke-Filho([string]$Exe,[string[]]$Lista,[DateTimeOffset]$Limite,[string]$Registro,[bool]$CederVez=$true){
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
   if($CederVez -and -not (Test-Path -LiteralPath $fimDaFila)){$codigo=-2;break}   # (a fila foi relançada: sai da frente)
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
function Get-Instante($Valor){ if($Valor -isnot [datetime]){throw "instante inválido: $Valor"}; return [DateTimeOffset]::new(([datetime]$Valor).ToUniversalTime()).ToUnixTimeMilliseconds() }
function Save-Marco([string]$Texto){
 & git add -- bancada/arc-2212/sombras
 & git diff --cached --quiet -- bancada/arc-2212/sombras; if($LASTEXITCODE -eq 0){return}
 & git commit -q -m $Texto -m 'Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>' -- bancada/arc-2212/sombras
 if($LASTEXITCODE -ne 0){[Console]::Error.WriteLine("Commit falhou: $Texto")}
}
# Só volta com a fila terminada NESTA janela: fila.FIM gravado depois da abertura e nenhum processo da fila vivo (ela ainda faz o último commit)
function Test-FilaViva{ @(Get-CimInstance Win32_Process -Filter "Name='pwsh.exe'" | Where-Object { $_.CommandLine -match 'arc-2212[\\/](fila|rodar)\.ps1' }).Count -gt 0 }
function Wait-Fila([DateTimeOffset]$Limite){
 $avisou=$false
 while($true){
  if([DateTimeOffset]::Now -ge $Limite){throw 'LIMITE'}
  if((Test-Path -LiteralPath $fimDaFila) -and [DateTimeOffset](Get-Item -LiteralPath $fimDaFila).LastWriteTime -ge $abre -and -not (Test-FilaViva)){ if($avisou){Write-Linha 'a fila terminou: começando'}; return }
  if(-not $avisou){Write-Linha 'esperando a fila terminar'; $avisou=$true}
  Start-Sleep -Seconds 5
 }
}
function Invoke-Bloco($S,[int]$Numero,[DateTimeOffset]$Limite){
 $pasta=Join-Path $dir 'blocos'; $fora=Join-Path $pasta 'descartados'; New-Item -ItemType Directory -Force $pasta,$fora | Out-Null
 $nome='{0}-{1:D2}' -f $S.serie,$Numero; $destino=Join-Path $pasta "$nome.jsonl"
 if(Test-Path -LiteralPath $destino){Write-Linha "PULOU $nome"; return}
 $erros=0
 while($true){
  Wait-Fila $Limite
  $marca=[DateTime]::Now.ToString('yyyyMMdd-HHmmss'); $parcial=Join-Path $env:TEMP "$nome-$marca.jsonl"; $reg=Join-Path $env:TEMP $nome
  $lista=@("$dir/bloco.mjs",$parcial,$S.serie,"$Numero",$S.motor,"$($S.cpu)",$S.pista)
  $r=Invoke-Filho 'node' $lista $Limite $reg
  $motivo=$null; $tomadas=@(); $cpu=@(); $invalida=0
  if(Test-Path -LiteralPath $parcial){$n=0; $tomadas=@(foreach($l in Get-Content -LiteralPath $parcial){$n++; if($l){try{$x=$l|ConvertFrom-Json -ErrorAction Stop; if($x.tipo -eq 'tomada'){$x}}catch{if(-not $invalida){$invalida=$n}}}})}
  if($r.Codigo -eq -1){$motivo='LIMITE'}
  elseif($r.Codigo -eq -2){$motivo='FILA VOLTOU'}
  elseif(Test-Path -LiteralPath $env:ARC_MOTIVO){$motivo='JOGO'; Remove-Item -LiteralPath $env:ARC_MOTIVO}
  elseif($r.Codigo -ne 0){$motivo="ERRO: node terminou com código $($r.Codigo)"}
  elseif($invalida){$motivo="ERRO: linha $invalida do jsonl truncada ou inválida"}
  else {
   & node "$dir/dados.mjs" validar $parcial "$Numero" 2>> "$reg.err.log"
   if($LASTEXITCODE -ne 0){$motivo='ERRO: validação da unidade'}
   if(-not $motivo){
    try{ $cpu=@(foreach($x in $tomadas){ $de=Get-Instante $x.hora; $ate=Get-Instante $x.fimMedida; if($ate -lt $de){throw 'fimMedida antes de hora'}; Measure-Terceiros $r.Amostras $de $ate }) }
    catch{ $motivo="ERRO: hora ou fimMedida inválida ($_)" }
   }
   if(-not $motivo){
    for($k=0;$k -lt $tomadas.Count;$k++){
     if($tomadas[$k].cpuTotalPct -gt 20 -or $tomadas[$k].vmmemWSLNucleos -gt 1){$motivo="carga antes da tomada $($k+1)";break}
     if($cpu[$k] -gt 20){$motivo="CPU de terceiros durante a tomada $($k+1): $($cpu[$k])%";break}
     if($k -gt 0){$vao=((Get-Instante $tomadas[$k].hora)-(Get-Instante $tomadas[$k-1].fimMedida))/1000; if($vao -gt 18){$motivo="carga entre as tomadas $k e $($k+1): $([Math]::Round($vao)) s de vão (normal ~10)";break}}
    }
   }
   if(-not $motivo){
    $t=[Diagnostics.Stopwatch]::StartNew(); $d=Invoke-Filho 'pwsh' @('-NoProfile','-NonInteractive','-File',"$antigo/m139/ambiente.ps1",'-Raiz',"$PID") $Limite $reg
    if(Test-Path -LiteralPath $env:ARC_MOTIVO){$motivo='JOGO'; Remove-Item -LiteralPath $env:ARC_MOTIVO}
    elseif($d.Codigo -eq -2){$motivo='FILA VOLTOU'}
    elseif($d.Codigo -ne 0){$motivo=if([DateTimeOffset]::Now -ge $Limite){'LIMITE'}else{"ERRO: régua terminou com código $($d.Codigo)"}}
    elseif($t.Elapsed.TotalSeconds -gt 16){$motivo="carga depois da unidade: a régua esperou $([int]$t.Elapsed.TotalSeconds) s"}
   }
  }
  $ficha=@{serie=$S.serie;unidade=$Numero;hora=[DateTimeOffset]::Now.ToString('o');util=(-not $motivo);motivo=$motivo;cpuTerceirosDurante=$cpu;amostras=$r.Amostras} | ConvertTo-Json -Compress -Depth 4
  $guarda=if($motivo){Join-Path $fora "$nome-$marca"}else{Join-Path $pasta $nome}
  [IO.File]::WriteAllText("$guarda.carga.json",$ficha)
  if(Test-Path -LiteralPath $parcial){Move-Item -LiteralPath $parcial -Destination "$guarda.jsonl"}
  if(-not $motivo){Write-Linha "OK $nome (terceiros durante: $($cpu -join ', ')%)"; return}
  Write-Linha "DESCARTADO $nome`: $motivo"
  if($motivo -eq 'LIMITE'){throw 'LIMITE'}
  if($motivo -eq 'JOGO'){Start-Sleep -Seconds ([Math]::Max(1,[Math]::Min(120,($Limite-[DateTimeOffset]::Now).TotalSeconds)))}
  if($motivo -like 'ERRO*'){ if(Test-Path -LiteralPath "$reg.err.log"){Get-Content -LiteralPath "$reg.err.log" -Tail 6 | ForEach-Object {[Console]::Error.WriteLine($_)}}; if(++$erros -ge 3){throw "$nome falhou 3 vezes: $motivo"} }
 }
}

$cenarios=@(Get-Content -LiteralPath (Join-Path $dir 'cenarios.json') -Raw | ConvertFrom-Json)
$resumo=[Collections.Generic.List[string]]::new(); $falhou=$false; $mediu=$false
try {
 Set-Location $raiz
 $env:PLAYWRIGHT_CORE='C:\Users\mbenl\AppData\Local\npm-cache\_npx\9833c18b2d85bc59\node_modules\playwright-core\index.mjs'
 $env:CHROMIUM='C:\Program Files\Google\Chrome\Application\chrome.exe'
 $env:TEMP='C:\Users\mbenl\AppData\Local\Temp\gude-ima1-sombras'; $env:TMP=$env:TEMP; New-Item -ItemType Directory -Force $env:TEMP | Out-Null
 $env:ARC_MOTIVO=Join-Path $env:TEMP 'motivo.txt'
 if((& git branch --show-current) -ne 'aud/ima-1bloco'){throw 'A branch ativa precisa ser aud/ima-1bloco.'}
 foreach($x in 'd0b95eca','217e8843'){& git cat-file -e "$x^{commit}"; if($LASTEXITCODE -ne 0){throw "Commit ausente: $x"}}
 if($Ensaio){
  # Só funcionamento: não exige o limite de carga (mas espera CPU <= 75% e jogo fechado), grava em ensaio/, fora do resumo
  if(Test-FilaViva){throw 'A fila principal está viva: nada de ensaio agora.'}
  $limite=[DateTimeOffset]::Now.AddMinutes(20); $env:ARC_ENSAIO='1'; $pasta=Join-Path $dir 'ensaio'; New-Item -ItemType Directory -Force $pasta | Out-Null
  foreach($s in $cenarios[0],$cenarios[2]){
   $nome="ensaio-$($s.serie)-$([DateTime]::Now.ToString('HHmmss'))"; $arq=Join-Path $pasta "$nome.jsonl"; $reg=Join-Path $env:TEMP $nome
   while($true){
    if([DateTimeOffset]::Now -ge $limite){throw 'Ensaio: a CPU ficou acima de 75% ou havia jogo por 20 min.'}
    $q=[ArcFila]::Criar(); $a=[ArcFila]::Cpu($q); Start-Sleep 5; $b=[ArcFila]::Cpu($q); [ArcFila]::Encerrar($q); $cpu=100*($b[1]-$a[1])/($b[0]-$a[0])
    if($cpu -gt 75){Write-Linha "espera: CPU em $([int]$cpu)%"; Start-Sleep 10; continue}
    Write-Linha "ENSAIO $($s.serie), CPU em $([int]$cpu)%"
    $r=Invoke-Filho 'node' @("$dir/bloco.mjs",$arq,$s.serie,'1',$s.motor,"$($s.cpu)",$s.pista) $limite $reg $false
    if(Test-Path -LiteralPath $env:ARC_MOTIVO){Remove-Item -LiteralPath $env:ARC_MOTIVO; if(Test-Path -LiteralPath $arq){Move-Item -LiteralPath $arq "$arq.jogo"}; Write-Linha 'espera: jogo aberto'; Start-Sleep 60; continue}
    break
   }
   if($r.Codigo -ne 0){Get-Content -LiteralPath "$reg.err.log" -Tail 12 | ForEach-Object {[Console]::Error.WriteLine($_)}; $falhou=$true; $resumo.Add("$($s.serie): FALHOU, código $($r.Codigo)"); continue}
   & node "$dir/dados.mjs" validar $arq 1; $ok=$LASTEXITCODE -eq 0
   $t=@(Get-Content -LiteralPath $arq | ForEach-Object {$_|ConvertFrom-Json} | Where-Object tipo -eq 'tomada')
   foreach($x in $t){ $certo=$x.desenho -eq (& git rev-parse "$($x.sha):desenho.js"); if(-not $certo){$ok=$false}
    $de=Get-Instante $x.hora; $ate=Get-Instante $x.fimMedida
    Write-Linha "  $($x.posicao)ª $($x.tomada) sha=$($x.sha) desenho.js certo=$certo pedras=$($x.pedras) bolinhas=$($x.bolinhas) tela=$($x.tela -join 'x') canvas=$($x.canvas) raster=$($x.raster) renderizador=$($x.renderer) chrome=$($x.chrome) terceiros durante=$(Measure-Terceiros $r.Amostras $de $ate)% da leitura de carga ao fim=$([Math]::Round(($ate-$de)/1000,1)) s" }
   & node "$dir/dados.mjs" marcar $arq
   $seg=[int](($r.Amostras[-1][0]-$r.Amostras[0][0])/1000); if($sobras){$ok=$false}; if(-not $ok){$falhou=$true}
   $resumo.Add("$($s.serie): $(if($ok){'FUNCIONOU'}else{'PROBLEMA'}); $seg s; processos que sobraram: $sobras")
  }
  $mediu=$true
 } else {
  $env:ARC_ENSAIO='0'; $env:ARC_INICIO_BATERIA=[DateTimeOffset]::Now.ToString('o'); $env:ARC_FIM_JANELA=$fecha.ToString('o')
  if([DateTimeOffset]::Now -lt $abre){throw "Antes da abertura: $Abertura."}
  foreach($s in $cenarios){
   $estado='COMPLETO'; $feitos=0
   try { Wait-Fila $fecha; $mediu=$true; Write-Linha "INÍCIO $($s.serie)"; foreach($n in 1..$s.blocos){Invoke-Bloco $s $n $fecha; $feitos++} }
   catch { if("$_" -eq 'LIMITE'){$estado=if($feitos){"PARCIAL, $feitos blocos (tempo esgotado)"}else{'SEM BLOCO ÚTIL (tempo esgotado)'}}else{$estado="FALHOU com $feitos blocos: $_";$falhou=$true;[Console]::Error.WriteLine("$($s.serie): $_")} }
   Write-Linha "$($s.serie): $estado"; $resumo.Add("$($s.serie): $estado")
   if($mediu -and -not (Test-FilaViva)){Save-Marco "Registra o cenário $($s.serie) da etapa extra"}
   if([DateTimeOffset]::Now -ge $fecha){break}
  }
 }
} catch { $falhou=$true; $resumo.Add("ERRO: $_"); [Console]::Error.WriteLine("$_") }
[IO.File]::WriteAllText("$base.FIM","$(if($falhou){'COM FALHA'}else{'OK'})`n$($resumo -join "`n")`n")
# (sem medição ou com a fila viva, nada de commit: não disputa o git com ela)
if($mediu -and -not (Test-FilaViva)){Save-Marco $(if($Ensaio){'Registra o ensaio da etapa extra das sombras'}else{'Fecha a etapa extra das sombras'})}
