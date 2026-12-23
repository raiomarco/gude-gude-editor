# Um lote da F143b no navegador, no arc: entra na fila carga-arc, roda fora da árvore do T3 (WMI), grava, faz o commit local e sai da fila.
#   pwsh -NoProfile -File bancada/f143b/navegador/lote.ps1 -Lote T1 -Thread <a sua> -Iniciar      os blocos do lotes.mjs
#   … -Lote T4 -Blocos 5 -DeBloco 4 -Thread <a sua> -Iniciar                                 completa os 8 blocos
#   … -Lote ensaio -Thread <a sua> -Iniciar                                                 funcionamento, ~4 min
# -Exclusiva: só dentro da janela exclusiva combinada com a liderança; libera o horário entre 01h30 e 05h00. -Ate HH:mm é a hora de parar.
# Repetir o comando retoma: unidade já gravada em dados/ não roda de novo. Andamento em dados/<lote>.log; resultado em dados/<lote>.FIM.
param([Parameter(Mandatory)][string]$Lote,[int]$Blocos=0,[int]$DeBloco=1,[string]$Filtro='',[int]$Esperar=60,[switch]$Iniciar,
 [Parameter(Mandatory)][string]$Thread,[switch]$Exclusiva,[string]$Ate='')
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$dir=$PSScriptRoot; $raiz=(Resolve-Path (Join-Path $dir '../../..')).Path; $ensaio=$Lote -eq 'ensaio'
$dados=Join-Path $dir $(if($ensaio){'ensaio'}else{'dados'}); $base=Join-Path $dados $Lote; $fora=Join-Path $dados 'descartados'
New-Item -ItemType Directory -Force $dados,$fora | Out-Null
if($ensaio){$plano=Get-Content -LiteralPath (Join-Path $dir 'ensaio.json') -Raw | ConvertFrom-Json}
else{ $txt=& node (Join-Path $dir 'lotes.mjs') $Lote $Blocos $DeBloco $Filtro; if($LASTEXITCODE -ne 0){throw "Lote inválido: $Lote"}; $plano=$txt | ConvertFrom-Json }
if(-not @($plano.unidades).Count){throw 'Nenhuma unidade com esse filtro.'}
# Entre 01h30 e 05h00 (Brasília) nada roda; e nada começa se puder entrar nessa janela
function Test-JanelaQuieta([double]$Minutos){
 if($Exclusiva){return $false}
 $h=[DateTimeOffset]::UtcNow.ToOffset([TimeSpan]::FromHours(-3)); $d=$h.TimeOfDay.TotalMinutes
 return ($d -ge 90 -and $d -lt 300) -or ($d -lt 90 -and $d+$Minutos -ge 90) -or ($d+$Minutos -ge 1530)
}
if($Exclusiva -and $Ate -notmatch '^\d{2}:\d{2}$'){throw 'Com -Exclusiva, diga a hora de parar: -Ate HH:mm'}
$fimDaJanela=$null
if($Ate){ $fimDaJanela=[DateTimeOffset]::ParseExact($Ate,'HH:mm',[Globalization.CultureInfo]::InvariantCulture); if($fimDaJanela -le [DateTimeOffset]::Now){$fimDaJanela=$fimDaJanela.AddDays(1)} }
if($Iniciar){
 if($fimDaJanela -and ($fimDaJanela-[DateTimeOffset]::Now).TotalHours -gt 12){throw "-Ate $Ate já passou."}
 if(Test-JanelaQuieta $plano.minutos){throw 'Janela quieta (01h30 às 05h00): este lote não cabe agora.'}
 $vivos=@(Get-CimInstance Win32_Process -Filter "Name='pwsh.exe'" | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -match 'f143(-|b[\\/])navegador[\\/]lote\.ps1' -and $_.CommandLine -notmatch '-Iniciar' })
 if($vivos.Count){throw "Já há um lote da F143 ou da F143b vivo: $($vivos.ProcessId -join ', ')"}
 ssh surge "~/busbar/bin/carga-arc entrar --lideranca GUDE --thread $Thread --min $($plano.minutos) --esperar $Esperar --descricao 'F143b navegador, lote $Lote'"
 if($LASTEXITCODE -ne 0){"Fila do arc: não entrou (código $LASTEXITCODE). Nada rodou."; exit $LASTEXITCODE}
 $criou=$false
 try {
  if(Test-JanelaQuieta $plano.minutos){throw 'A vez chegou perto demais da janela quieta: nada rodou.'}
  if(Test-Path -LiteralPath "$base.FIM"){Remove-Item -LiteralPath "$base.FIM"}
  $linha="cmd.exe /d /s /c `"pwsh -NoProfile -NonInteractive -File `"$PSCommandPath`" -Lote $Lote -Blocos $Blocos -DeBloco $DeBloco$(if($Filtro){" -Filtro $Filtro"})$(if($Exclusiva){' -Exclusiva'})$(if($Ate){" -Ate $Ate"}) -Thread $Thread >> `"$base.log`" 2>> `"$base.erros.log`"`""
  $oculto=New-CimInstance -ClassName Win32_ProcessStartup -ClientOnly -Property @{ShowWindow=[uint16]0}
  $r=Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{CommandLine=$linha;CurrentDirectory=$dir;ProcessStartupInformation=$oculto}
  if($r.ReturnValue -ne 0){throw "WMI não criou o processo: $($r.ReturnValue)"}
  $criou=$true; "PID=$($r.ProcessId); $(@($plano.unidades).Count) unidades, ~$($plano.minutos) min; resultado em $base.FIM"
 } finally { if(-not $criou){ssh surge "~/busbar/bin/carga-arc sair --thread $Thread"} }
 exit
}
$p=Get-Process -Id $PID; $p.PriorityClass='BelowNormal'; $p.ProcessorAffinity=[intptr]0xffffff   # (24 dos 32 processadores)
. (Join-Path $dir 'executor.ps1')
function Save-Marco([string]$Texto){
 & git -C $raiz -c core.safecrlf=false add -- bancada/f143b/navegador
 & git -C $raiz diff --cached --quiet -- bancada/f143b/navegador; if($LASTEXITCODE -eq 0){return}
 & git -C $raiz commit -q -m $Texto -m 'Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>' -- bancada/f143b/navegador
 if($LASTEXITCODE -ne 0){[Console]::Error.WriteLine("Commit falhou: $Texto")}
}
$resumo=[Collections.Generic.List[string]]::new(); $falhou=$false; $parou=$false; $inicio=[DateTimeOffset]::Now
# Teto: 1,6 vez a estimativa (no ensaio, 2,9 min), e nunca dentro da janela quieta
$limite=$inicio.AddMinutes($(if($ensaio){6}else{1.6*$plano.minutos})); while(Test-JanelaQuieta ($limite-[DateTimeOffset]::Now).TotalMinutes){$limite=$limite.AddMinutes(-1); if($limite -le $inicio){break}}
if($fimDaJanela -and $fimDaJanela -lt $limite){$limite=$fimDaJanela}
try {
 if((& git -C $raiz branch --show-current) -notin 'aud/f143b','aud/janela-2412','janela-local'){throw 'A branch ativa precisa ser aud/f143b, aud/janela-2412 ou janela-local.'}
 $env:PLAYWRIGHT_CORE='C:\Users\mbenl\AppData\Local\npm-cache\_npx\9833c18b2d85bc59\node_modules\playwright-core\index.mjs'
 $env:CHROMIUM='C:\Program Files\Google\Chrome\Application\chrome.exe'
 $env:TEMP='C:\Users\mbenl\AppData\Local\Temp\gude-f143b-chrome'; $env:TMP=$env:TEMP; New-Item -ItemType Directory -Force $env:TEMP | Out-Null
 $env:ARC_MOTIVO=Join-Path $env:TEMP 'motivo.txt'; $env:ARC_ENSAIO=if($ensaio){'1'}else{'0'}
 $env:ARC_INICIO_BATERIA=$inicio.ToString('o'); $env:ARC_FIM_JANELA=$limite.ToString('o')
 Write-Linha "INÍCIO lote $Lote, $(@($plano.unidades).Count) unidades, teto $($limite.ToString('HH:mm'))"
 foreach($u in $plano.unidades){
  if($parou){break}
  $destino=Join-Path $dados "$($u.nome).jsonl"; $erros=0
  if(-not $ensaio -and (Test-Path -LiteralPath $destino)){Write-Linha "PULOU $($u.nome)"; continue}
  while($true){
   if([DateTimeOffset]::Now -ge $limite){throw 'LIMITE'}
   $marca=[DateTime]::Now.ToString('yyyyMMdd-HHmmss'); $parcial=Join-Path $env:TEMP "$($u.nome)-$marca.jsonl"; $reg=Join-Path $env:TEMP $u.nome
   $extra=if($u.tipo -in 'imagem','controle'){@('--rgba',(Join-Path $dados 'rgba'))}else{@()}
   $r=Invoke-Filho 'node' (@((Join-Path $dir $u.roteiro),$parcial)+@($u.args)+$extra) $limite $reg
   $motivo=$null; $cpu=@(); $jogo=Test-Path -LiteralPath $env:ARC_MOTIVO; if($jogo){Remove-Item -LiteralPath $env:ARC_MOTIVO}
   $tomadas=@(if(Test-Path -LiteralPath $parcial){Get-Content -LiteralPath $parcial | ForEach-Object {$_ | ConvertFrom-Json} | Where-Object tipo -eq 'tomada'})
   if($r.Codigo -eq -1){$motivo='LIMITE'} elseif($r.Codigo -eq -3 -or $jogo){$motivo='JOGO'} elseif($r.Codigo -ne 0){$motivo="ERRO: node terminou com código $($r.Codigo)"}
   elseif($u.tipo -eq 'tempo'){
    if($tomadas.Count -ne $u.tomadas){$motivo="ERRO: $($tomadas.Count) tomadas em vez de $($u.tomadas)"}
    else {
     $cpu=@(foreach($x in $tomadas){Measure-Terceiros $r.Amostras $x.inicioMedida $x.fimMedida})
     if(-not $ensaio){for($k=0;$k -lt $u.tomadas;$k++){if($cpu[$k] -gt 25){$motivo="CPU de terceiros na tomada $($k+1): $($cpu[$k])%";break}}}
    }
   }
   $guarda=if($motivo){Join-Path $fora "$($u.nome)-$marca"}else{Join-Path $dados $u.nome}
   $seg=[Math]::Round(($r.Amostras[-1][0]-$r.Amostras[0][0])/1000,1)
   [IO.File]::WriteAllText("$guarda.carga.json",(@{unidade=$u.nome;hora=[DateTimeOffset]::Now.ToString('o');ensaio=$ensaio;motivo=$motivo;segundos=$seg;cpuTerceirosDurante=$cpu;amostras=$r.Amostras} | ConvertTo-Json -Compress -Depth 4))
   if(Test-Path -LiteralPath $parcial){Move-Item -LiteralPath $parcial -Destination "$guarda.jsonl" -Force}
   if(-not $motivo){Write-Linha "OK $($u.nome) em $seg s$(if($cpu.Count){"; terceiros: $($cpu -join ', ')%"})"; if($sobras){Write-Linha "  sobraram $sobras processos"}
    # (parada cedo: a regra de arquivar já está decidida; ver decidir.mjs)
    if($plano.parar){ $d=@(& node (Join-Path $dir 'decidir.mjs') $dados '--parar'); $cod=$LASTEXITCODE; if($cod -eq 10){$parou=$true; $resumo.Add("PAROU CEDO: $($d[0])"); Write-Linha "PAROU CEDO: $($d[0])"}elseif($cod -ne 0){Write-Linha "AVISO: decidir.mjs saiu com $cod"} }
    break}
   Write-Linha "DESCARTADO $($u.nome): $motivo"
   if($motivo -eq 'LIMITE'){throw 'LIMITE'}
   if($motivo -eq 'JOGO'){Start-Sleep -Seconds ([Math]::Max(1,[Math]::Min(120,($limite-[DateTimeOffset]::Now).TotalSeconds)))}
   if($motivo -like 'ERRO*'){
    if(Test-Path -LiteralPath "$reg.err.log"){Get-Content -LiteralPath "$reg.err.log" -Tail 12 | ForEach-Object {[Console]::Error.WriteLine($_)}}
    if($ensaio -or ++$erros -ge 2){$falhou=$true; $resumo.Add("$($u.nome): $motivo"); break}
   }
  }
 }
} catch { if("$_" -eq 'LIMITE'){$resumo.Add('PARCIAL: tempo esgotado; repetir o comando retoma')}else{$resumo.Add("ERRO: $_")}; $falhou=$true; [Console]::Error.WriteLine("$_") }
finally {
 ssh surge "~/busbar/bin/carga-arc sair --thread $Thread"
 $resumo.Add("fila do arc: sair devolveu $LASTEXITCODE")
 [IO.File]::WriteAllText("$base.FIM","$(if($falhou){'COM FALHA'}else{'OK'})`nde $($inicio.ToString('HH:mm:ss')) a $([DateTimeOffset]::Now.ToString('HH:mm:ss'))`n$($resumo -join "`n")`n")
 Save-Marco "F143b no navegador: $(if($ensaio){'ensaio de funcionamento'}else{"lote $Lote ($($plano.desc))"})"
}
