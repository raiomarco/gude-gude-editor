param([Parameter(Mandatory)][int]$ProcessoInicial,[Parameter(Mandatory)][string]$FimInicial,[Parameter(Mandatory)][string]$LogInicial)
$ErrorActionPreference='Stop'
$p=Get-Process -Id $PID; $p.PriorityClass='BelowNormal'; $p.ProcessorAffinity=[intptr]0xffffff
$dir=$PSScriptRoot; $raiz=(Resolve-Path (Join-Path $dir '../..')).Path; Set-Location $raiz
$logs=Join-Path $dir 'bateria-logs'; $id=[DateTimeOffset]::Now.ToString('yyyyMMdd-HHmmss-fff'); $fimSupervisor=Join-Path $logs "supervisor-$id.FIM"
$falhasDir=Join-Path $dir 'bateria-falhas'; $falhas=@(); $status='ERRO'; $detalhe='Espera interrompida'
function Avisar-ThreadLocal([string]$Texto){
 $shim=(Get-Command t3 -ErrorAction Stop).Source; $linha=@(Get-Content -LiteralPath $shim | Where-Object {$_ -match '^"([^"]+\.exe)"'}) | Select-Object -First 1
 if(-not $linha -or $linha -notmatch '^"([^"]+\.exe)"'){throw 'Executável do T3 não encontrado.'}
 $info=[Diagnostics.ProcessStartInfo]::new();$info.FileName=$Matches[1];$info.UseShellExecute=$false;$info.CreateNoWindow=$true
 foreach($a in @('thread','send','mcp:launch:270d30639969674694dcb4a6c712b306a0ca8b67abd30425a86614a5db5e6f65',$Texto)){[void]$info.ArgumentList.Add($a)}
 $aviso=[Diagnostics.Process]::Start($info);if(-not $aviso.WaitForExit(30000)){Stop-Process -Id $aviso.Id -Force;throw 'Aviso local excedeu 30 segundos.'};if($aviso.ExitCode -ne 0){throw "Aviso local falhou: $($aviso.ExitCode)"}
}
function Contar([string]$Bloco,[string]$Filtro){$c=Join-Path $dir "$Bloco/bateria-unidades";if(-not (Test-Path -LiteralPath $c)){return 0};return @(Get-ChildItem -LiteralPath $c -Filter $Filtro -File).Count}
try {
 New-Item -ItemType Directory -Force $falhasDir | Out-Null
 $pidAtual=$ProcessoInicial; $fimAtual=$FimInicial; $logAtual=$LogInicial; $revisouPrazo=($env:ARC_ALERTA_PRAZO_FEITO -eq '1')
 while($true){
  if(-not $revisouPrazo){
   $alvo=[DateTimeOffset]::Parse('2026-12-22T05:20:00-03:00'); $seg=[int][Math]::Max(0,[Math]::Ceiling(($alvo-[DateTimeOffset]::Now).TotalSeconds))
   if($seg -gt 0){Wait-Process -Id $pidAtual -Timeout $seg -ErrorAction SilentlyContinue}
   if([DateTimeOffset]::Now -ge $alvo -and (Get-Process -Id $pidAtual -ErrorAction SilentlyContinue)){
    $revisouPrazo=$true
    $restantes=@([Math]::Max(0,50-(Contar 'pr33' '01-pr33-*.jsonl')),[Math]::Max(0,29-(Contar 'pr31' '02-pr31-*.jsonl')),[Math]::Max(0,42-(Contar 'f142' '03-f142-*-gpu-*.jsonl')),[Math]::Max(0,20-(Contar 'm139' '04-m139-preparo-*.jsonl')))
    $segundos=$restantes[0]*50+$restantes[1]*55+$restantes[2]*100+$restantes[3]*85
    $disponiveis=([DateTimeOffset]::Parse('2026-12-22T05:59:00-03:00')-[DateTimeOffset]::Now).TotalSeconds
    Write-Output "REVISAO_PRAZO restantes=$($restantes -join ',') estimativa_s=$segundos disponivel_s=$([int]$disponiveis)"
    if($segundos -gt $disponiveis){try{Avisar-ThreadLocal "Às 05h20 a estimativa indica risco de não caberem os itens prioritários antes do corte. Faltam trios PR33=$($restantes[0]), PR31=$($restantes[1]), F142 GPU=$($restantes[2]), M139 preparado=$($restantes[3]). Informe a liderança agora; não interrompa a bateria."}catch{[Console]::Error.WriteLine("Falha no aviso de prazo: $_")}}
   }
  }
  Wait-Process -Id $pidAtual -ErrorAction SilentlyContinue
  if(-not (Test-Path -LiteralPath $fimAtual)){throw "Processo $pidAtual terminou sem FIM: $fimAtual"}
  $linhasFim=@(Get-Content -LiteralPath $fimAtual); $estado=$linhasFim[0]
  if($estado -ne 'ERRO'){$status=if($falhas.Count -and $estado -eq 'COMPLETO'){'COMPLETO_COM_FALHAS'}else{$estado};$detalhe=($linhasFim -join ' | ');break}
  $reinicioLimite=Join-Path $dir 'bateria-ajustes/reiniciar-limite.flag'
  if(Test-Path -LiteralPath $reinicioLimite){
   Remove-Item -LiteralPath $reinicioLimite -Force
   $env:ARC_PULAR_BLOCOS=$falhas -join ','
   $run=[DateTimeOffset]::Now.ToString('yyyyMMdd-HHmmss-fff'); $fimAtual=Join-Path $logs "$run.FIM"; $logAtual=Join-Path $logs "$run.log"
   $worker=Start-Process pwsh -WindowStyle Hidden -PassThru -ArgumentList @('-NoProfile','-NonInteractive','-File',"`"$dir\bateria.ps1`"",'-IdExec',$run,'-Minutos','180') -RedirectStandardOutput $logAtual -RedirectStandardError (Join-Path $logs "$run.erros.log")
   $pidAtual=$worker.Id; Write-Output "REINICIO_LIMITE PID=$pidAtual"; continue
  }
  $linhas=@(Get-Content -LiteralPath $logAtual -ErrorAction SilentlyContinue)
  $abertura=@($linhas | Where-Object {$_ -match '^INICIO\s+'} | Select-Object -Last 1)
  $fecho=@($linhas | Where-Object {$_ -match '^FIM\s+'} | Select-Object -Last 1)
  if(-not $abertura.Count -or $abertura[0] -notmatch '^INICIO\s+(0[1-6]-(m139|pr31|pr33|pr34|pr35|f142)-\S+)'){throw "Falha fora de um bloco identificável: $($linhasFim -join ' | ')"}
  $nome=$Matches[1]; $tipo=$Matches[2]
  $linhaEtapa=@($linhas | Where-Object {$_ -match '^ETAPA\s+[1-6]$'} | Select-Object -Last 1)
  if(-not $linhaEtapa.Count -or $linhaEtapa[0] -notmatch '^ETAPA\s+([1-6])$'){throw 'Etapa atual não identificada.'}; $etapa=[int]$Matches[1]
  if($fecho.Count -and $fecho[0] -match '^FIM\s+(\S+)' -and $Matches[1] -eq $nome){throw "Falha após a conclusão de $nome; não é seguro ignorar o bloco."}
  $chave="${etapa}:$tipo"; if($chave -in $falhas){throw "Bloco já ignorado voltou a falhar: $chave"}; $falhas+= $chave
  $hora=[DateTimeOffset]::Now.ToString('o'); $registro=Join-Path $falhasDir ("etapa-$etapa-$tipo.txt")
  [IO.File]::WriteAllText($registro,"hora=$hora`nunidade=$nome`nestado=$($linhasFim -join ' | ')`npróxima etapa ou bloco será tentado`n")
  & git diff --cached --quiet; if($LASTEXITCODE -ne 0){throw 'Há alterações staged externas; falha preservada sem commit automático.'}
  & git add -- 'bancada/arc-2112/bateria-falhas'; if($LASTEXITCODE -ne 0){throw 'Não foi possível adicionar registro de falha.'}
  & git commit -m "Registra falha da etapa $etapa do arc"; if($LASTEXITCODE -ne 0){throw 'Não foi possível commitar registro de falha.'}
  $controle=Join-Path $dir 'bateria-ajustes/corte-autorizado.txt'; $textoCorte=if(Test-Path -LiteralPath $controle){[IO.File]::ReadAllText($controle).Trim()}else{'2026-12-22T06:00:00-03:00'}; if($textoCorte -notin @('2026-12-22T06:00:00-03:00','2026-12-22T06:30:00-03:00')){throw 'Corte inválido.'}; $brt=[DateTimeOffset]::UtcNow.ToOffset([TimeSpan]::FromHours(-3)); if($brt -ge ([DateTimeOffset]::Parse($textoCorte)).AddMinutes(-6)){$status='PAUSADO_JANELA';$detalhe="Sem tempo para próximo bloco; falhas=$($falhas -join ',')";break}
  $env:ARC_PULAR_BLOCOS=$falhas -join ','
  $run=[DateTimeOffset]::Now.ToString('yyyyMMdd-HHmmss-fff'); $fimAtual=Join-Path $logs "$run.FIM"; $logAtual=Join-Path $logs "$run.log"
  $worker=Start-Process pwsh -WindowStyle Hidden -PassThru -ArgumentList @('-NoProfile','-NonInteractive','-File',"`"$dir\bateria.ps1`"",'-IdExec',$run,'-Minutos','180') -RedirectStandardOutput $logAtual -RedirectStandardError (Join-Path $logs "$run.erros.log")
  $pidAtual=$worker.Id; Write-Output "REINICIO PID=$pidAtual pulando=$($falhas -join ',')"
 }
} catch {$status='ERRO';$detalhe=$_.ToString();[Console]::Error.WriteLine($detalhe)}
[IO.File]::WriteAllText($fimSupervisor,"$status`n$detalhe`nfalhas=$($falhas -join ',')`n")
if($status -ne 'PAUSADO_JOGO'){
 try {
  Avisar-ThreadLocal "A espera da bateria terminou. Leia $fimSupervisor e os dados, gere os resumos e o bundle solicitados pela liderança; não reinicie a medição."
 } catch {[Console]::Error.WriteLine("Falha no aviso: $_");[IO.File]::AppendAllText($fimSupervisor,"aviso_falhou=$_`n")}
}
