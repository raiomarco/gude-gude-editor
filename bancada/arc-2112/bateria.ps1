param([Parameter(Mandatory)][ValidatePattern('^[0-9A-Za-z-]+$')][string]$IdExec, [ValidateRange(1,300)][int]$Minutos=180, [switch]$Verificar, [switch]$EnsaioRetomada, [ValidateSet('gpu','software')][string]$RasterEnsaio='gpu', [ValidateRange(1,2)][int]$TriosEnsaio=2, [ValidateSet('tudo-caro','cima4','canhoes-198')][string]$PistaEnsaio='tudo-caro', [ValidateSet(1,20)][int]$BlocosEnsaio=1, [ValidateRange(0,300)][int]$SegundosEnsaio=0, [ValidateRange(2,240)][int]$IntervaloJogoEnsaio=240, [string]$ArquivoCorteTeste='')
$ErrorActionPreference='Stop'
$p=Get-Process -Id $PID; $p.PriorityClass='BelowNormal'; $p.ProcessorAffinity=[intptr]0xffffff
function Ler-Corte([string]$Arquivo){
 $valor=if(Test-Path -LiteralPath $Arquivo){[IO.File]::ReadAllText($Arquivo).Trim()}else{'2026-12-22T06:00:00-03:00'}
 if($valor -notin @('2026-12-22T06:00:00-03:00','2026-12-22T06:30:00-03:00')){throw 'Corte não autorizado ou inválido.'}
 return [DateTimeOffset]::Parse($valor)
}
$unidades=[Collections.Generic.List[object]]::new()
function Acrescentar($Etapa,$Tipo,$Pista,$Modo,$Caso,$Trio) {
 $nome=('{0:D2}-{1}-{2}-{3}-{4:D2}' -f $Etapa,$Tipo,$Pista,$Modo,$Trio) -replace '[^a-zA-Z0-9-]','-'
 if($Tipo -eq 'pr33'){$nome=('{0:D2}-pr33-c{1:D2}-{2:D2}' -f $Etapa,$Caso,$Trio);if($Modo -eq 'repeticao'){$nome+='-repeticao'}}
 if($Tipo -eq 'f142'){$nome=('{0:D2}-f142-{1}-{2}-{3}-{4:D2}' -f $Etapa,$Pista,$Caso,$Modo,$Trio)}
 $preparo=($Tipo -eq 'm139' -and $Caso -eq 1)
 if($Tipo -eq 'm139'){$nome=if($preparo){('04-m139-preparo-{0}-{1}-{2:D2}' -f $Pista,$Modo,$Trio)}else{('01-m139-{0}-{1}-{2:D2}' -f $Pista,$Modo,$Trio)}}
 $unidades.Add([pscustomobject]@{Etapa=$Etapa;Tipo=$Tipo;Pista=$Pista;Modo=$Modo;Caso=$Caso;Trio=$Trio;Nome=$nome;Preparo=$preparo})
}
$casos=[Collections.Generic.List[object]]::new()
foreach($pista in @('canhoes-198','cima4','tudo-caro')){foreach($blocos in @(1,20,50)){foreach($encaixe in @($true,$false)){$casos.Add([pscustomobject]@{Pista=$pista;Blocos=$blocos;Encaixe=$encaixe})}}}
foreach($blocos in @(1,5)){foreach($encaixe in @($true,$false)){$casos.Add([pscustomobject]@{Pista='cima1';Blocos=$blocos;Encaixe=$encaixe})}}
foreach($i in @(6,13,19)){foreach($trio in 1..15){Acrescentar 1 'pr33' $casos[$i].Pista 'suspeito' $i $trio}}
foreach($trio in @(7,8,9,10,11)){Acrescentar 1 'pr33' $casos[6].Pista 'repeticao' 6 $trio}
foreach($trio in 1..15){Acrescentar 2 'pr31' 'cima4' 'ganho' -1 $trio}
foreach($pista in @('tudo-caro','canhoes-198')){foreach($trio in 1..7){Acrescentar 2 'pr31' $pista 'partida' -1 $trio}}
foreach($pista in @('tudo-caro','cima4','canhoes-198')){foreach($blocos in @(1,20)){foreach($trio in 1..7){Acrescentar 3 'f142' $pista 'gpu' $blocos $trio}}}
foreach($pista in @('tudo-caro','cima4')){foreach($modo in @('sem-worker','com-worker')){foreach($trio in 1..5){Acrescentar 4 'm139' $pista $modo 1 $trio}}}
foreach($pista in @('tudo-caro','canhoes-198')){foreach($trio in 1..7){Acrescentar 5 'pr34' $pista 'primeira' -1 $trio}}
foreach($trio in 1..7){Acrescentar 5 'pr35' 'todas' 'ganho' -1 $trio}
foreach($pista in @('tudo-caro','cima4','canhoes-198')){foreach($blocos in @(1,20)){foreach($trio in 1..7){Acrescentar 6 'f142' $pista 'software' $blocos $trio}}}
for($i=0;$i -lt $casos.Count;$i++){if($i -notin @(6,13,19)){foreach($trio in 1..7){Acrescentar 6 'pr33' $casos[$i].Pista 'resto' $i $trio}}}
foreach($pista in @('tudo-caro','canhoes-198')){foreach($trio in 1..7){Acrescentar 6 'pr31' $pista 'ganho' -1 $trio}}
foreach($modo in @('sem-worker','com-worker')){foreach($trio in 1..7){foreach($pista in @('tudo-caro','cima4','canhoes-198')){Acrescentar 6 'm139' $pista $modo -1 $trio}}}
if($Verificar){
 $esperados=@(50,29,42,20,21,231)
 for($e=1;$e -le 6;$e++){ $n=@($unidades | Where-Object Etapa -eq $e).Count; if($n -ne $esperados[$e-1]){throw "Quantidade inválida na etapa $e`: $n"}; [Console]::Out.WriteLine("etapa $e`: $n trios") }
 if($casos[6].Pista -ne 'cima4' -or $casos[6].Blocos -ne 1 -or -not $casos[6].Encaixe -or $casos[13].Pista -ne 'tudo-caro' -or $casos[13].Blocos -ne 1 -or $casos[13].Encaixe -or $casos[19].Pista -ne 'cima1' -or $casos[19].Blocos -ne 1 -or $casos[19].Encaixe){throw 'Matriz dos casos suspeitos divergente.'}
 $m139=@($unidades | Where-Object Etapa -eq 4); if(@($m139[0..9] | Where-Object Pista -ne 'tudo-caro').Count -or @($m139[10..19] | Where-Object Pista -ne 'cima4').Count){throw 'Ordem do M139 empilhado divergente.'}
 if($ArquivoCorteTeste){[Console]::Out.WriteLine("corte_lido=$((Ler-Corte $ArquivoCorteTeste).ToString('o'))")}
 if(@($unidades.Nome | Select-Object -Unique).Count -ne $unidades.Count){throw 'Nomes de unidades repetidos.'}; exit 0
}
if($EnsaioRetomada){$unidades.Clear();foreach($trio in 1..$TriosEnsaio){Acrescentar 1 'f142' $PistaEnsaio $RasterEnsaio $BlocosEnsaio $trio}}
$pulos=@(); if(-not $EnsaioRetomada -and $env:ARC_PULAR_BLOCOS){$pulos=@($env:ARC_PULAR_BLOCOS -split ',' | Where-Object {$_ -match '^[1-6]:(m139|pr31|pr33|pr34|pr35|f142)$'})}
$dirAud=$PSScriptRoot
$raiz=(Resolve-Path (Join-Path $dirAud '../..')).Path
$logs=if($EnsaioRetomada){Join-Path $dirAud 'f142/ensaio-retomada-logs'}else{Join-Path $dirAud 'bateria-logs'}; $incompletos=$null
$fim=Join-Path $logs "$IdExec.FIM"
$lock=$null; $podeCommit=$false; $status='ERRO'; $detalhe='Inicialização interrompida'; $inicio=$null; $parcialAtual=$null; $executandoUnidade=$false; $motivoAtual=$null; $monitorAtual=$null; $monitorProcesso=$null; $monitorParar=$null; $cortouPrazo=$false; $filho=$null; $tempChrome=$null; $captura=$null; $nodeOut=$null; $nodeErr=$null
function Parar-ArvorePropria([int]$IdRaiz,[object[]]$Snapshot,[string]$Perfil) {
 $ids=[Collections.Generic.HashSet[int]]::new(); [void]$ids.Add($IdRaiz)
 do {$mudou=$false;foreach($x in $Snapshot){if($ids.Contains([int]$x.ParentProcessId) -and $ids.Add([int]$x.ProcessId)){$mudou=$true}}}while($mudou)
 $proprios=@($Snapshot | Where-Object {$ids.Contains([int]$_.ProcessId)})
 $principal=$proprios | Where-Object ProcessId -eq $IdRaiz | Select-Object -First 1
 if($principal){$agoraProc=Get-CimInstance Win32_Process -Filter "ProcessId=$IdRaiz" -ErrorAction SilentlyContinue; if($agoraProc -and $agoraProc.CreationDate -eq $principal.CreationDate){Stop-Process -Id $IdRaiz -Force -ErrorAction SilentlyContinue}}
 foreach($x in $proprios | Where-Object ProcessId -ne $IdRaiz){$atual=Get-CimInstance Win32_Process -Filter "ProcessId=$($x.ProcessId)" -ErrorAction SilentlyContinue;if($atual -and $atual.CreationDate -eq $x.CreationDate){Stop-Process -Id $x.ProcessId -Force -ErrorAction SilentlyContinue}}
 $chromesProprios=@(Get-CimInstance Win32_Process | Where-Object {$_.Name -eq 'chrome.exe' -and $_.CommandLine -and $_.CommandLine.ToLowerInvariant().Contains($Perfil.ToLowerInvariant())})
 foreach($x in $chromesProprios){$atual=Get-CimInstance Win32_Process -Filter "ProcessId=$($x.ProcessId)" -ErrorAction SilentlyContinue;if($atual -and $atual.CreationDate -eq $x.CreationDate){Stop-Process -Id $x.ProcessId -Force -ErrorAction SilentlyContinue}}
 $padraoRaiz='(?i)-Raiz\s+'+[Regex]::Escape("$IdRaiz")+'(?:\s|$)'
 $ajudantes=@(Get-CimInstance Win32_Process | Where-Object {$_.Name -eq 'pwsh.exe' -and $_.CommandLine -and $_.CommandLine -match $padraoRaiz -and ($_.CommandLine -like '*m139\ambiente.ps1*' -or $_.CommandLine -like '*m139\verificar-processos.ps1*')})
 foreach($x in $ajudantes){$atual=Get-CimInstance Win32_Process -Filter "ProcessId=$($x.ProcessId)" -ErrorAction SilentlyContinue;if($atual -and $atual.CreationDate -eq $x.CreationDate){Stop-Process -Id $x.ProcessId -Force -ErrorAction SilentlyContinue}}
}
function Iniciar-Filho([string]$Executavel,[string[]]$Argumentos) {
 $info=[Diagnostics.ProcessStartInfo]::new(); $info.FileName=$Executavel; $info.UseShellExecute=$false; $info.CreateNoWindow=$true
 foreach($argumento in $Argumentos){[void]$info.ArgumentList.Add($argumento)}
 return [Diagnostics.Process]::Start($info)
}
function Iniciar-Node([string]$Executavel,[string[]]$Argumentos,[string]$Saida,[string]$Erro) {
 $info=[Diagnostics.ProcessStartInfo]::new(); $info.FileName=$Executavel; $info.UseShellExecute=$false; $info.CreateNoWindow=$true; $info.RedirectStandardOutput=$true; $info.RedirectStandardError=$true
 foreach($argumento in $Argumentos){[void]$info.ArgumentList.Add($argumento)}
 $out=[IO.FileStream]::new($Saida,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::Read,1)
 $err=[IO.FileStream]::new($Erro,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::Read,1)
 try {$proc=[Diagnostics.Process]::Start($info); return [pscustomobject]@{Processo=$proc;Out=$out;Err=$err;OutTask=$proc.StandardOutput.BaseStream.CopyToAsync($out);ErrTask=$proc.StandardError.BaseStream.CopyToAsync($err)}} catch {$out.Dispose();$err.Dispose();throw}
}
function Fechar-Captura($Captura) {
 if(-not $Captura){return}; try {[void]$Captura.OutTask.GetAwaiter().GetResult(); [void]$Captura.ErrTask.GetAwaiter().GetResult()} finally {$Captura.Out.Dispose();$Captura.Err.Dispose()}
}
function Commit-Dados([string]$Mensagem) {
 if($EnsaioRetomada){return}
 foreach($bloco in @('m139','pr31','pr33','pr34','pr35','f142')){foreach($pasta in @('bateria-unidades','bateria-incompletos','bateria-monitoramento','bateria-contaminados')){ $caminho="bancada/arc-2112/$bloco/$pasta"; if(Test-Path -LiteralPath (Join-Path $raiz $caminho)){& git add -- $caminho; if($LASTEXITCODE -ne 0){throw 'git add falhou'}} }}
 $staged=@(& git diff --cached --name-only)
 foreach($arq in $staged){if($arq -notmatch '^bancada/arc-2112/(m139|pr31|pr33|pr34|pr35|f142)/bateria-(unidades|incompletos|monitoramento|contaminados)/'){throw "Arquivo staged fora da bateria: $arq"}}
 & git diff --cached --quiet
 if($LASTEXITCODE -eq 1){& git commit -m $Mensagem; if($LASTEXITCODE -ne 0){throw 'git commit falhou'}} elseif($LASTEXITCODE -ne 0){throw 'git diff falhou'}
}
try {
 New-Item -ItemType Directory -Force $logs | Out-Null
 $lock=[IO.File]::Open((Join-Path $dirAud 'bateria.lock'),[IO.FileMode]::OpenOrCreate,[IO.FileAccess]::ReadWrite,[IO.FileShare]::None)
 Set-Location $raiz
 if((& git branch --show-current) -ne 'aud/arc-ganhos'){throw 'A branch ativa precisa ser aud/arc-ganhos.'}
 & git diff --cached --quiet; if($LASTEXITCODE -ne 0){throw 'Há mudanças já staged; preserve-as antes de iniciar.'}
 $podeCommit=$true
 $anteriores=@(Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'node.exe' -and $_.CommandLine -and $_.CommandLine.ToLowerInvariant().Contains($dirAud.ToLowerInvariant()) })
 if($anteriores.Count){throw "Ainda há processos Node desta bancada: $($anteriores.ProcessId -join ', '). Não serão encerrados automaticamente."}
 $perfilAntigo=(Join-Path ([IO.Path]::GetTempPath()) 'gude-marc-chrome').ToLowerInvariant()
 $chromes=@(Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'chrome.exe' -and $_.CommandLine -and $_.CommandLine.ToLowerInvariant().Contains($perfilAntigo) })
 if($chromes.Count){throw "Ainda há processos Chrome deste perfil: $($chromes.ProcessId -join ', '). Não serão encerrados automaticamente."}
 Add-Type @'
using System; using System.ComponentModel; using System.Runtime.InteropServices;
public static class ArcJobBateria {
 [StructLayout(LayoutKind.Sequential)] public struct Basic { public long ProcessTime,JobTime; public uint Flags; public UIntPtr Min,Max; public uint Active; public UIntPtr Affinity; public uint Priority,Scheduling; }
 [StructLayout(LayoutKind.Sequential)] public struct IO { public ulong a,b,c,d,e,f; }
 [StructLayout(LayoutKind.Sequential)] public struct Extended { public Basic basic; public IO io; public UIntPtr ProcessMemory,JobMemory,PeakProcess,PeakJob; }
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern IntPtr CreateJobObject(IntPtr a,string n);
 [DllImport("kernel32.dll",SetLastError=true)] static extern bool SetInformationJobObject(IntPtr h,int k,ref Extended i,uint s);
 [DllImport("kernel32.dll",SetLastError=true)] static extern bool AssignProcessToJobObject(IntPtr h,IntPtr p);
 [DllImport("kernel32.dll")] static extern IntPtr GetCurrentProcess();
 public static void Aplicar(){var h=CreateJobObject(IntPtr.Zero,null);if(h==IntPtr.Zero)throw new Win32Exception();var i=new Extended();i.basic.Flags=0x30;i.basic.Priority=0x4000;i.basic.Affinity=(UIntPtr)0xffffff;if(!SetInformationJobObject(h,9,ref i,(uint)Marshal.SizeOf<Extended>()))throw new Win32Exception();if(!AssignProcessToJobObject(h,GetCurrentProcess()))throw new Win32Exception();}
}
'@
 [ArcJobBateria]::Aplicar()
 $tempBase=[IO.Path]::GetTempPath(); $tempUnidades=Join-Path $tempBase $(if($EnsaioRetomada){'gude-marc-ensaio-retomada'}else{'gude-marc-bateria'}); $tempChrome=Join-Path $tempBase 'gude-marc-chrome'
 New-Item -ItemType Directory -Force $tempUnidades,$tempChrome | Out-Null
 $env:TEMP=$tempChrome; $env:TMP=$tempChrome; $env:ARC_ENSAIO=if($EnsaioRetomada){'1'}else{'0'}
 $env:PLAYWRIGHT_CORE='C:\Users\mbenl\AppData\Local\npm-cache\_npx\9833c18b2d85bc59\node_modules\playwright-core\index.mjs'
 $env:CHROMIUM='C:\Program Files\Google\Chrome\Application\chrome.exe'
 $inicio=[DateTimeOffset]::Now; $fimJanela=$inicio.AddMinutes($Minutos)
 if($EnsaioRetomada -and $SegundosEnsaio -gt 0){$fimJanela=$inicio.AddSeconds($SegundosEnsaio)}
 if(-not $EnsaioRetomada){
  $brt=[DateTimeOffset]::UtcNow.ToOffset([TimeSpan]::FromHours(-3)); $dia='2026-12-22'
  $abertura=[DateTimeOffset]::Parse("${dia}T03:00:00-03:00"); $corte=Ler-Corte (Join-Path $dirAud 'bateria-ajustes/corte-autorizado.txt')
  if($brt -lt $abertura -or $brt -ge $corte){throw 'Fora da janela confirmada de 03h00 a 06h00 BRT.'}
  # Reserva um minuto para fechar, salvar, commitar e escrever o FIM antes das 06h.
  $fimMedicao=$corte.AddMinutes(-1)
  if($fimMedicao -lt $fimJanela){$fimJanela=$fimMedicao}
 }
 $env:ARC_INICIO_BATERIA=$inicio.ToString('o'); $env:ARC_FIM_JANELA=$fimJanela.ToString('o')
 $env:F139_HEADLESS='1'; $env:F139_PERFIL='nativo'; $env:F139_TRIOS='1'; $env:ARC_TRIOS='1'
 $etapaAtual=0
 foreach($u in $unidades){
  if("$($u.Etapa):$($u.Tipo)" -in $pulos){continue}
  if(-not $EnsaioRetomada){$corte=Ler-Corte (Join-Path $dirAud 'bateria-ajustes/corte-autorizado.txt');$fimMedicao=$corte.AddMinutes(-1);$limiteDuracao=$inicio.AddMinutes($Minutos);$fimJanela=if($fimMedicao -lt $limiteDuracao){$fimMedicao}else{$limiteDuracao};$env:ARC_FIM_JANELA=$fimJanela.ToString('o')}
  if($u.Etapa -eq 2){$pendente=Join-Path $dirAud 'pr33/repeticao-pendente.flag';if(Test-Path -LiteralPath $pendente){$completas=$true;foreach($t in @(7,8,9,10,11)){$rf=Join-Path $dirAud ('pr33/bateria-unidades/01-pr33-c06-{0:D2}-repeticao.jsonl' -f $t);if(-not (Test-Path -LiteralPath $rf)){$completas=$false}};if($completas -or '1:pr33' -in $pulos){Remove-Item -LiteralPath $pendente -Force}else{throw 'Repetições contaminadas ainda incompletas.'}}}
  if($u.Etapa -ne $etapaAtual){if($etapaAtual -ne 0){Commit-Dados "Registra etapa $etapaAtual da bateria do arc"}; $etapaAtual=$u.Etapa; Write-Output "ETAPA $etapaAtual"}
  $unidadesDir=Join-Path (Join-Path $dirAud $u.Tipo) $(if($EnsaioRetomada){'ensaio-retomada-unidades'}else{'bateria-unidades'}); $incompletos=Join-Path (Join-Path $dirAud $u.Tipo) $(if($EnsaioRetomada){'ensaio-retomada-incompletos'}else{'bateria-incompletos'})
  $pastaMonitor=Join-Path (Join-Path $dirAud $u.Tipo) $(if($EnsaioRetomada){'ensaio-retomada-monitoramento'}else{'bateria-monitoramento'})
  $destino=Join-Path $unidadesDir "$($u.Nome).jsonl"
  if([DateTimeOffset]::Now -ge $fimJanela){$status='PAUSADO_JANELA';$detalhe="Janela encerrada antes de $($u.Nome)"; break}
  if(Test-Path -LiteralPath $destino){$vargs=@($u.Tipo,$destino,"$($u.Trio)");if($EnsaioRetomada){$vargs+='--ensaio'};if($u.Tipo -eq 'm139'){$vargs+=if($u.Preparo){'--preparo=1'}else{'--preparo=0'}}; & node (Join-Path $dirAud 'validar-unidade.mjs') @vargs; if($LASTEXITCODE -ne 0){throw "Unidade existente inválida: $destino"}; if(-not $EnsaioRetomada -and -not (Test-Path -LiteralPath (Join-Path $pastaMonitor "$($u.Nome).jsonl"))){throw "Monitoramento ausente para $destino"}; Write-Output "PULOU $($u.Nome)"; continue}
  if(-not $EnsaioRetomada -and [DateTimeOffset]::Now.AddMinutes(5) -ge $fimJanela){$status='PAUSADO_JANELA';$detalhe="Reserva de cinco minutos insuficiente para iniciar $($u.Nome)"; break}
  New-Item -ItemType Directory -Force $unidadesDir,$incompletos,$pastaMonitor | Out-Null
  foreach($sufixo in @('.jsonl','.node.out.log','.node.err.log')){$antigo=Join-Path $pastaMonitor "$($u.Nome)$sufixo"; if(Test-Path -LiteralPath $antigo){$nomeRecuperado="$($u.Nome)-$([DateTime]::Now.ToString('yyyyMMdd-HHmmss-fff'))$sufixo"; Move-Item -LiteralPath $antigo -Destination (Join-Path $incompletos $nomeRecuperado)}}
  $parcial=Join-Path $tempUnidades "$($u.Nome).jsonl.parcial"
  $monitorAtual=Join-Path $tempUnidades "$($u.Nome).monitor.jsonl"
  $monitorPronto=Join-Path $tempUnidades "$($u.Nome)-$IdExec.pronto"
  $monitorParar=Join-Path $tempUnidades "$($u.Nome)-$IdExec.parar"
  $motivoAtual=Join-Path $tempUnidades "$($u.Nome)-$IdExec.motivo"; $env:ARC_MOTIVO=$motivoAtual
  $nodeOut=Join-Path $tempUnidades "$($u.Nome)-$IdExec.node.out.log"; $nodeErr=Join-Path $tempUnidades "$($u.Nome)-$IdExec.node.err.log"
  $parcialAtual=$parcial
  if(Test-Path -LiteralPath $parcial){
   $nomeAntigo="$($u.Nome)-$([DateTime]::Now.ToString('yyyyMMdd-HHmmss-fff')).jsonl"
   if(Test-Path -LiteralPath $monitorAtual){& node (Join-Path $dirAud 'anotar-pwsh.mjs') $u.Tipo $parcial $monitorAtual; if($LASTEXITCODE -ne 0){Write-Output 'Parcial anterior preservada sem anotação completa.'}}
   Move-Item -LiteralPath $parcial -Destination (Join-Path $incompletos $nomeAntigo)
   if(Test-Path -LiteralPath $monitorAtual){Move-Item -LiteralPath $monitorAtual -Destination (Join-Path $incompletos "$nomeAntigo.monitor.jsonl")}
  } elseif(Test-Path -LiteralPath $monitorAtual){Move-Item -LiteralPath $monitorAtual -Destination (Join-Path $incompletos "$($u.Nome)-$IdExec.monitor.jsonl")}
  foreach($antigo in @(Get-ChildItem -LiteralPath $tempUnidades -Filter "$($u.Nome)-*.node.*.log" -File)){Move-Item -LiteralPath $antigo.FullName -Destination (Join-Path $incompletos $antigo.Name)}
  foreach($nome in @('ARC_CASO_INDICE','ARC_PULAR_CASOS','ARC_PISTA','F139_PISTAS')){Remove-Item "Env:$nome" -ErrorAction SilentlyContinue}
  $env:ARC_TRIO_INICIO="$($u.Trio)"; $env:ARC_SAIDA=$parcial
  Write-Output "INICIO $($u.Nome) $([DateTimeOffset]::Now.ToString('o'))"
  Write-Output "LOGS_NODE $nodeOut $nodeErr"
  $executandoUnidade=$true
  $pwshExe=(Get-Command pwsh).Source; $nodeExe=(Get-Command node).Source
  $intervaloJogo=if($EnsaioRetomada){$IntervaloJogoEnsaio}else{240}
  $monitorProcesso=Iniciar-Filho $pwshExe @('-NoProfile','-NonInteractive','-File',(Join-Path $dirAud 'monitor-pwsh.ps1'),'-Raiz',"$PID",'-Saida',$monitorAtual,'-Pronto',$monitorPronto,'-Parar',$monitorParar,'-IntervaloJogoSegundos',"$intervaloJogo")
  $esperaMonitor=[Diagnostics.Stopwatch]::StartNew()
  while(-not (Test-Path -LiteralPath $monitorPronto)){if($monitorProcesso.HasExited -or $esperaMonitor.Elapsed.TotalSeconds -gt 20){throw 'Monitor de PowerShell não iniciou.'}; Start-Sleep -Milliseconds 100}
  switch($u.Tipo){
   'm139' { $env:F139_PISTAS=$u.Pista; $env:F139_EMPILHAR_PREPARO=if($u.Preparo){'1'}else{'0'}; $argumentos=@((Join-Path $dirAud 'm139/navegador.mjs'),'ganho',$parcial,$u.Modo,'57109e54','d0b95eca','7bf25bcb9138860082cd94c5825d9a6ac21dacce','7653e8c2') }
   'pr33' { $env:ARC_CASO_INDICE="$($u.Caso)"; $argumentos=@((Join-Path $dirAud 'pr33/medir-ganho.mjs'),'d0b95eca','500eea6') }
   'pr31' { $argumentos=@((Join-Path $dirAud 'pr31/prova.mjs'),$u.Modo,$parcial,'1',$u.Pista) }
   'pr35' { $argumentos=@((Join-Path $dirAud 'pr35/provar.mjs'),'ganho','d0b95eca','2f7e1a8','--perfil=nativo','--trios=1',"--out=$parcial") }
   'pr34' { $env:ARC_PISTA=$u.Pista; $argumentos=@((Join-Path $dirAud 'pr34/medir.mjs'),$parcial,'1') }
   'f142' { $argumentos=@((Join-Path $dirAud 'f142/tempo.mjs'),'d0b95eca','44d0da98',$parcial,'--trios','1','--raster',$u.Modo,'--casos',"$($u.Pista):$($u.Caso)") }
  }
  $captura=Iniciar-Node $nodeExe $argumentos $nodeOut $nodeErr; $filho=$captura.Processo; $snapshot=@(); $cortouPrazo=$false; $interrompeuJogo=$false; $monitorFalhou=$false
  while(-not $filho.HasExited){
   $restante=($fimJanela-[DateTimeOffset]::Now).TotalMilliseconds
   if($restante -le 0){$cortouPrazo=$true;break}
   if(Test-Path -LiteralPath $motivoAtual){$interrompeuJogo=$true;break}
   if($monitorProcesso.HasExited){$monitorFalhou=$true;break}
   if($restante -le 15000 -and -not $snapshot.Count){$snapshot=@(Get-CimInstance Win32_Process)}
   [void]$filho.WaitForExit([int][Math]::Max(1,[Math]::Min(5000,[Math]::Ceiling($restante))))
  }
  if($cortouPrazo){Write-Output "CORTE $([DateTimeOffset]::Now.ToString('o')) PID=$($filho.Id)";if(-not $snapshot.Count){$snapshot=@(Get-CimInstance Win32_Process)}; Parar-ArvorePropria $filho.Id $snapshot $tempChrome; [void]$filho.WaitForExit(5000)}
  if($interrompeuJogo){Write-Output "MONITOR_JOGO $([DateTimeOffset]::Now.ToString('o')) PID=$($filho.Id)"; Parar-ArvorePropria $filho.Id @(Get-CimInstance Win32_Process) $tempChrome; [void]$filho.WaitForExit(5000)}
  if($monitorFalhou){Parar-ArvorePropria $filho.Id @(Get-CimInstance Win32_Process) $tempChrome; [void]$filho.WaitForExit(5000); throw 'Monitor de PowerShell terminou durante a medição.'}
  Fechar-Captura $captura; $captura=$null
  [IO.File]::WriteAllText($monitorParar,'1')
  if(-not $monitorProcesso.WaitForExit(10000)){Stop-Process -Id $monitorProcesso.Id -Force; throw 'Monitor de PowerShell não encerrou.'}
  if($monitorProcesso.ExitCode -ne 0){throw "Monitor de PowerShell falhou: $($monitorProcesso.ExitCode)"}
  $monitorProcesso=$null
  if((Test-Path -LiteralPath $parcial) -and (Get-Item -LiteralPath $parcial).Length -gt 0){& node (Join-Path $dirAud 'anotar-pwsh.mjs') $u.Tipo $parcial $monitorAtual; if($LASTEXITCODE -ne 0){throw "Anotação de PowerShell falhou em $($u.Nome)."}}
  if($cortouPrazo){throw 'CORTE_JANELA: limite absoluto atingido; encerrado pelo PID.'}
  if($interrompeuJogo){throw "MONITOR_JOGO: $([IO.File]::ReadAllText($motivoAtual).Trim())"}
  if($filho.ExitCode -ne 0){throw "Execução falhou em $($u.Nome), código $($filho.ExitCode); parcial preservada em $parcial"}
  $vargs=@($u.Tipo,$parcial,"$($u.Trio)");if($EnsaioRetomada){$vargs+='--ensaio'};if($u.Tipo -eq 'm139'){$vargs+=if($u.Preparo){'--preparo=1'}else{'--preparo=0'}}; & node (Join-Path $dirAud 'validar-unidade.mjs') @vargs
  if($LASTEXITCODE -ne 0){throw "Validação falhou em $($u.Nome); parcial preservada em $parcial"}
  Move-Item -LiteralPath $monitorAtual -Destination (Join-Path $pastaMonitor "$($u.Nome).jsonl")
  Move-Item -LiteralPath $nodeOut -Destination (Join-Path $pastaMonitor "$($u.Nome).node.out.log")
  Move-Item -LiteralPath $nodeErr -Destination (Join-Path $pastaMonitor "$($u.Nome).node.err.log")
  Move-Item -LiteralPath $parcial -Destination $destino
  $parcialAtual=$null; $monitorAtual=$null; $executandoUnidade=$false
  Write-Output "FIM $($u.Nome) $([DateTimeOffset]::Now.ToString('o'))"
 }
 if($status -ne 'PAUSADO_JANELA'){$status='COMPLETO';$detalhe='Todas as etapas foram concluídas.'}
 Commit-Dados "Registra dados da etapa $etapaAtual da bateria do arc"
} catch {
 $detalhe=$_.ToString(); [Console]::Error.WriteLine($detalhe)
 $status='ERRO'
 if($filho -and -not $filho.HasExited -and $tempChrome){try{Parar-ArvorePropria $filho.Id @(Get-CimInstance Win32_Process) $tempChrome}catch{[Console]::Error.WriteLine("Falha ao encerrar processo próprio: $_")}}
 if($captura){try{Fechar-Captura $captura;$captura=$null}catch{[Console]::Error.WriteLine("Falha ao fechar logs próprios: $_")}}
 if($monitorProcesso -and -not $monitorProcesso.HasExited){try{if($monitorParar){[IO.File]::WriteAllText($monitorParar,'1')};if(-not $monitorProcesso.WaitForExit(10000)){Stop-Process -Id $monitorProcesso.Id -Force -ErrorAction SilentlyContinue}}catch{[Console]::Error.WriteLine("Falha ao encerrar monitor próprio: $_")}}
 if($executandoUnidade -and $inicio -and [DateTimeOffset]::Now -ge $fimJanela){$status='PAUSADO_JANELA'}
 if($motivoAtual -and (Test-Path -LiteralPath $motivoAtual) -and [IO.File]::ReadAllText($motivoAtual).Trim() -eq 'JOGO_DETECTADO'){$status='PAUSADO_JOGO';$detalhe+='; jogo ou tela cheia detectado'}
 if($podeCommit -and $parcialAtual -and (Test-Path -LiteralPath $parcialAtual)){
  try { $nomeParcial="$([IO.Path]::GetFileNameWithoutExtension($parcialAtual))-$([DateTime]::Now.ToString('yyyyMMdd-HHmmss-fff')).jsonl"; if($monitorAtual -and (Test-Path -LiteralPath $monitorAtual) -and (Get-Item -LiteralPath $parcialAtual).Length -gt 0){& node (Join-Path $dirAud 'anotar-pwsh.mjs') $u.Tipo $parcialAtual $monitorAtual}; Move-Item -LiteralPath $parcialAtual -Destination (Join-Path $incompletos $nomeParcial); $detalhe+="; parcial em $incompletos/$nomeParcial" } catch { $detalhe+="; parcial preservada em ${parcialAtual}: $_" }
 }
 if($podeCommit -and $monitorAtual -and (Test-Path -LiteralPath $monitorAtual) -and $incompletos){try{Move-Item -LiteralPath $monitorAtual -Destination (Join-Path $incompletos "$($u.Nome)-$IdExec.monitor.jsonl")}catch{$detalhe+="; monitor preservado em $monitorAtual"}}
 foreach($arqLog in @($nodeOut,$nodeErr)){if($podeCommit -and $arqLog -and (Test-Path -LiteralPath $arqLog) -and $incompletos){try{Move-Item -LiteralPath $arqLog -Destination (Join-Path $incompletos ([IO.Path]::GetFileName($arqLog)))}catch{$detalhe+="; log preservado em $arqLog"}}}
 if($lock -and $podeCommit){try{Commit-Dados "Preserva dados parciais da bateria do arc"}catch{$status='ERRO';[Console]::Error.WriteLine("Falha ao registrar dados: $_");$detalhe+="; falha no commit: $_"}}
} finally {
 if($lock){$lock.Dispose()}
 [IO.File]::WriteAllText($fim,"$status`n$detalhe`n")
 if($status -eq 'PAUSADO_JOGO' -and -not $EnsaioRetomada){
  try {
   $shim=(Get-Command t3 -ErrorAction Stop).Source
   $linha=@(Get-Content -LiteralPath $shim | Where-Object {$_ -match '^"([^"]+\.exe)"'}) | Select-Object -First 1
   if(-not $linha -or $linha -notmatch '^"([^"]+\.exe)"'){throw 'Executável do T3 não encontrado no lançador local.'}
   $executavelT3=$Matches[1]
   $texto="A bateria do arc parou por jogo ou tela cheia. Leia o FIM em $fim, informe a liderança no ambiente vinculado e encerre; não reinicie a medição."
   $aviso=Iniciar-Node $executavelT3 @('thread','send','mcp:launch:270d30639969674694dcb4a6c712b306a0ca8b67abd30425a86614a5db5e6f65',$texto) (Join-Path $logs "$IdExec.aviso.out.log") (Join-Path $logs "$IdExec.aviso.err.log")
   if(-not $aviso.Processo.WaitForExit(30000)){Stop-Process -Id $aviso.Processo.Id -Force; [void]$aviso.Processo.WaitForExit(5000); throw 'Aviso local excedeu 30 segundos.'}
   Fechar-Captura $aviso
   if($aviso.Processo.ExitCode -ne 0){throw "Aviso local falhou com código $($aviso.Processo.ExitCode)."}
  } catch {[Console]::Error.WriteLine("Falha ao acordar esta thread: $_"); [IO.File]::AppendAllText($fim,"Aviso automático falhou: $_`n")}
 }
}
