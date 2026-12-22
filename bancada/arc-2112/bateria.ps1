param([Parameter(Mandatory)][ValidatePattern('^[0-9A-Za-z-]+$')][string]$IdExec, [ValidateRange(1,300)][int]$Minutos=180, [switch]$Verificar)
$ErrorActionPreference='Stop'
$p=Get-Process -Id $PID; $p.PriorityClass='BelowNormal'; $p.ProcessorAffinity=[intptr]0xffffff
$unidades=[Collections.Generic.List[object]]::new()
function Acrescentar($Etapa,$Tipo,$Pista,$Modo,$Caso,$Trio) {
 $nome=('{0:D2}-{1}-{2}-{3}-{4:D2}' -f $Etapa,$Tipo,$Pista,$Modo,$Trio) -replace '[^a-zA-Z0-9-]','-'
 if($Tipo -eq 'pr33'){$nome=('{0:D2}-pr33-c{1:D2}-{2:D2}' -f $Etapa,$Caso,$Trio)}
 $unidades.Add([pscustomobject]@{Etapa=$Etapa;Tipo=$Tipo;Pista=$Pista;Modo=$Modo;Caso=$Caso;Trio=$Trio;Nome=$nome})
}
foreach($modo in @('sem-worker','com-worker')){foreach($trio in 1..7){foreach($pista in @('tudo-caro','cima4','canhoes-198')){Acrescentar 1 'm139' $pista $modo -1 $trio}}}
$casos=[Collections.Generic.List[object]]::new()
foreach($pista in @('canhoes-198','cima4','tudo-caro')){foreach($blocos in @(1,20,50)){foreach($encaixe in @($true,$false)){$casos.Add([pscustomobject]@{Pista=$pista;Blocos=$blocos;Encaixe=$encaixe})}}}
foreach($blocos in @(1,5)){foreach($encaixe in @($true,$false)){$casos.Add([pscustomobject]@{Pista='cima1';Blocos=$blocos;Encaixe=$encaixe})}}
for($i=0;$i -lt $casos.Count;$i++){if($casos[$i].Blocos -eq 1){foreach($trio in 1..15){Acrescentar 2 'pr33' $casos[$i].Pista 'um' $i $trio}}}
foreach($trio in 1..15){Acrescentar 3 'pr31' 'cima4' 'ganho' -1 $trio}
foreach($pista in @('tudo-caro','canhoes-198')){foreach($trio in 1..7){Acrescentar 3 'pr31' $pista 'partida' -1 $trio}}
for($i=0;$i -lt $casos.Count;$i++){if($casos[$i].Blocos -ne 1){foreach($trio in 1..7){Acrescentar 4 'pr33' $casos[$i].Pista 'resto' $i $trio}}}
foreach($pista in @('tudo-caro','canhoes-198')){foreach($trio in 1..7){Acrescentar 5 'pr31' $pista 'ganho' -1 $trio}}
foreach($trio in 1..7){Acrescentar 6 'pr35' 'todas' 'ganho' -1 $trio}
foreach($pista in @('tudo-caro','canhoes-198')){foreach($trio in 1..7){Acrescentar 7 'pr34' $pista 'primeira' -1 $trio}}
if($Verificar){
 $esperados=@(42,120,29,98,14,7,14)
 for($e=1;$e -le 7;$e++){ $n=@($unidades | Where-Object Etapa -eq $e).Count; if($n -ne $esperados[$e-1]){throw "Quantidade inválida na etapa $e`: $n"}; [Console]::Out.WriteLine("etapa $e`: $n trios") }
 if(@($unidades.Nome | Select-Object -Unique).Count -ne $unidades.Count){throw 'Nomes de unidades repetidos.'}; exit 0
}
$dirAud=$PSScriptRoot
$raiz=(Resolve-Path (Join-Path $dirAud '../..')).Path
$logs=Join-Path $dirAud 'bateria-logs'; $incompletos=$null
$fim=Join-Path $logs "$IdExec.FIM"
$lock=$null; $podeCommit=$false; $status='ERRO'; $detalhe='Inicialização interrompida'; $inicio=$null; $parcialAtual=$null; $executandoUnidade=$false
function Commit-Dados([string]$Mensagem) {
 foreach($bloco in @('m139','pr31','pr33','pr34','pr35')){foreach($pasta in @('bateria-unidades','bateria-incompletos')){ $caminho="bancada/arc-2112/$bloco/$pasta"; if(Test-Path -LiteralPath (Join-Path $raiz $caminho)){& git add -- $caminho; if($LASTEXITCODE -ne 0){throw 'git add falhou'}} }}
 $staged=@(& git diff --cached --name-only)
 foreach($arq in $staged){if($arq -notmatch '^bancada/arc-2112/(m139|pr31|pr33|pr34|pr35)/bateria-(unidades|incompletos)/'){throw "Arquivo staged fora da bateria: $arq"}}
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
 $tempBase=[IO.Path]::GetTempPath(); $tempUnidades=Join-Path $tempBase 'gude-marc-bateria'; $tempChrome=Join-Path $tempBase 'gude-marc-chrome'
 New-Item -ItemType Directory -Force $tempUnidades,$tempChrome | Out-Null
 $env:TEMP=$tempChrome; $env:TMP=$tempChrome; $env:ARC_ENSAIO='0'
 $env:PLAYWRIGHT_CORE='C:\Users\mbenl\AppData\Local\npm-cache\_npx\9833c18b2d85bc59\node_modules\playwright-core\index.mjs'
 $env:CHROMIUM='C:\Program Files\Google\Chrome\Application\chrome.exe'
 $inicio=[DateTimeOffset]::Now; $env:ARC_INICIO_BATERIA=$inicio.ToString('o'); $env:ARC_FIM_JANELA=$inicio.AddMinutes($Minutos).ToString('o')
 $env:F139_HEADLESS='1'; $env:F139_PERFIL='nativo'; $env:F139_TRIOS='1'; $env:ARC_TRIOS='1'
 $etapaAtual=0
 foreach($u in $unidades){
  if($u.Etapa -ne $etapaAtual){if($etapaAtual -ne 0){Commit-Dados "Registra etapa $etapaAtual da bateria do arc"}; $etapaAtual=$u.Etapa; Write-Output "ETAPA $etapaAtual"}
  $unidadesDir=Join-Path (Join-Path $dirAud $u.Tipo) 'bateria-unidades'; $incompletos=Join-Path (Join-Path $dirAud $u.Tipo) 'bateria-incompletos'
  $destino=Join-Path $unidadesDir "$($u.Nome).jsonl"
  if(([DateTimeOffset]::Now-$inicio).TotalMinutes -ge $Minutos){$status='PAUSADO_JANELA';$detalhe="Janela de $Minutos minutos encerrada antes de $($u.Nome)"; break}
  if(Test-Path -LiteralPath $destino){& node (Join-Path $dirAud 'validar-unidade.mjs') $u.Tipo $destino "$($u.Trio)"; if($LASTEXITCODE -ne 0){throw "Unidade existente inválida: $destino"}; continue}
  New-Item -ItemType Directory -Force $unidadesDir,$incompletos | Out-Null
  $parcial=Join-Path $tempUnidades "$($u.Nome).jsonl.parcial"
  $parcialAtual=$parcial
  if(Test-Path -LiteralPath $parcial){$nomeAntigo="$($u.Nome)-$([DateTime]::Now.ToString('yyyyMMdd-HHmmss-fff')).jsonl"; Move-Item -LiteralPath $parcial -Destination (Join-Path $incompletos $nomeAntigo)}
  foreach($nome in @('ARC_CASO_INDICE','ARC_PULAR_CASOS','ARC_PISTA','F139_PISTAS')){Remove-Item "Env:$nome" -ErrorAction SilentlyContinue}
  $env:ARC_TRIO_INICIO="$($u.Trio)"; $env:ARC_SAIDA=$parcial
  Write-Output "INICIO $($u.Nome) $([DateTimeOffset]::Now.ToString('o'))"
  $executandoUnidade=$true
  switch($u.Tipo){
   'm139' { $env:F139_PISTAS=$u.Pista; & node (Join-Path $dirAud 'm139/navegador.mjs') ganho $parcial $u.Modo 57109e54 d0b95eca 7bf25bcb9138860082cd94c5825d9a6ac21dacce 7653e8c2 }
   'pr33' { $env:ARC_CASO_INDICE="$($u.Caso)"; & node (Join-Path $dirAud 'pr33/medir-ganho.mjs') d0b95eca 500eea6 }
   'pr31' { & node (Join-Path $dirAud 'pr31/prova.mjs') $u.Modo $parcial '1' $u.Pista }
   'pr35' { & node (Join-Path $dirAud 'pr35/provar.mjs') ganho d0b95eca 2f7e1a8 '--perfil=nativo' '--trios=1' "--out=$parcial" }
   'pr34' { $env:ARC_PISTA=$u.Pista; & node (Join-Path $dirAud 'pr34/medir.mjs') $parcial '1' }
  }
  if($LASTEXITCODE -ne 0){throw "Execução falhou em $($u.Nome), código $LASTEXITCODE; parcial preservada em $parcial"}
  & node (Join-Path $dirAud 'validar-unidade.mjs') $u.Tipo $parcial "$($u.Trio)"
  if($LASTEXITCODE -ne 0){throw "Validação falhou em $($u.Nome); parcial preservada em $parcial"}
  Move-Item -LiteralPath $parcial -Destination $destino
  $parcialAtual=$null; $executandoUnidade=$false
  Write-Output "FIM $($u.Nome) $([DateTimeOffset]::Now.ToString('o'))"
 }
 if($status -ne 'PAUSADO_JANELA'){$status='COMPLETO';$detalhe='Todas as sete etapas foram concluídas.'}
 Commit-Dados "Registra dados da etapa $etapaAtual da bateria do arc"
} catch {
 $detalhe=$_.ToString(); [Console]::Error.WriteLine($detalhe)
 $status='ERRO'
 if($executandoUnidade -and $inicio -and ([DateTimeOffset]::Now-$inicio).TotalMinutes -ge $Minutos){$status='PAUSADO_JANELA'}
 if($podeCommit -and $parcialAtual -and (Test-Path -LiteralPath $parcialAtual)){
  try { $nomeParcial="$([IO.Path]::GetFileNameWithoutExtension($parcialAtual))-$([DateTime]::Now.ToString('yyyyMMdd-HHmmss-fff')).jsonl"; Move-Item -LiteralPath $parcialAtual -Destination (Join-Path $incompletos $nomeParcial); $detalhe+="; parcial em $incompletos/$nomeParcial" } catch { $detalhe+="; parcial preservada em ${parcialAtual}: $_" }
 }
 if($lock -and $podeCommit){try{Commit-Dados "Preserva dados parciais da bateria do arc"}catch{$status='ERRO';[Console]::Error.WriteLine("Falha ao registrar dados: $_");$detalhe+="; falha no commit: $_"}}
} finally {
 if($lock){$lock.Dispose()}
 [IO.File]::WriteAllText($fim,"$status`n$detalhe`n")
}
