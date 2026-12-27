# PowerShell 7. A chamada com -Iniciar devolve PID= ao janela.sh.
param(
 [Parameter(Mandatory)][ValidateSet('placa','ensaio','placa2','ensaio2')][string]$Lote,
 [Parameter(Mandatory)][ValidatePattern('^[a-zA-Z0-9_.:-]+$')][string]$Thread,
 [Parameter(Mandatory)][ValidatePattern('^[0-9]{2}:[0-9]{2}$')][string]$Ate,
 [switch]$Iniciar
)
$ErrorActionPreference='Stop'
(Get-Process -Id $PID).PriorityClass='BelowNormal'
$dir=$PSScriptRoot
$raiz=(Resolve-Path (Join-Path $dir '../..')).Path
$ensaio=$Lote -like 'ensaio*'
$dados=Join-Path $dir $(if($ensaio){'ensaio/dados'}else{'dados'})
$base=Join-Path $dados $Lote
$local=Join-Path $dir ".local/$Lote"
New-Item -ItemType Directory -Force $dados,$local | Out-Null
$env:TEMP=$local; $env:TMP=$local
$inicio=[DateTimeOffset]::Now
$minutos=if($ensaio){3}elseif($Lote -eq 'placa2'){6}else{19}
$limite=[DateTimeOffset]::ParseExact($Ate,'HH:mm',[Globalization.CultureInfo]::InvariantCulture)
$limite=($limite.AddSeconds(-5),$inicio.AddSeconds($(if($ensaio){140}else{60*$minutos-10})) | Sort-Object)[0]
$ssh=@('-n','-o','BatchMode=yes','-o','ConnectTimeout=5','-o','ServerAliveInterval=3','-o','ServerAliveCountMax=2','surge')
function Exit-Fila {
 & ssh @ssh "~/busbar/bin/carga-arc sair --thread $Thread"
 if($LASTEXITCODE -ne 0){throw 'Erro ao sair da fila'}
}
function Write-Linha([string]$Texto){
 Add-Content -LiteralPath "$base.log" -Value "$([DateTimeOffset]::Now.ToString('o')) $Texto" -Encoding utf8
}
if($Iniciar){
 if($inicio -ge $limite){throw 'Hora limite já passou'}
 $branch=if($Lote.EndsWith('2')){'aud/v300-placa2'}else{'aud/v300-placa'}
 if((& git -C $raiz branch --show-current) -ne $branch){throw 'Branch incorreta'}
 $vivos=Get-CimInstance Win32_Process -Filter "Name='pwsh.exe'" | Where-Object {
  $_.ProcessId -ne $PID -and $_.CommandLine -match 'v300-placa[\\/]lote\.ps1' -and $_.CommandLine -notmatch '-Iniciar'
 }
 if($vivos){throw 'Já há um lote em execução'}
 & ssh @ssh "~/busbar/bin/carga-arc entrar --lideranca GUDE --thread $Thread --min $minutos --ram 8 --nucleos 4 --descricao 'v3.0 RTX $Lote'"
 if($LASTEXITCODE -ne 0){throw 'A fila do arc não liberou a máquina'}
 $criou=$false
 try {
  if([DateTimeOffset]::Now -ge $limite){throw 'Sem tempo depois da fila'}
  if(Test-Path "$base.FIM"){Remove-Item -LiteralPath "$base.FIM"}
  $linha='"'+(Get-Command pwsh).Source+'" -NoProfile -NonInteractive -File "'+$PSCommandPath+'" -Lote '+$Lote+' -Thread '+$Thread+' -Ate '+$Ate
  $oculto=New-CimInstance -ClassName Win32_ProcessStartup -ClientOnly -Property @{ShowWindow=[uint16]0}
  $r=Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{CommandLine=$linha;CurrentDirectory=$raiz;ProcessStartupInformation=$oculto}
  if($r.ReturnValue -ne 0){throw "WMI devolveu $($r.ReturnValue)"}
  $criou=$true
  "PID=$($r.ProcessId)"
 } finally {if(-not $criou){Exit-Fila}}
 exit
}
$status='OK'; $bons=0; $descartes=0; $falhasPagina=0
try {
 . (Join-Path $dir 'executor.ps1')
 $env:CHROMIUM='C:\Program Files\Google\Chrome\Application\chrome.exe'
 if(-not (Test-Path $env:CHROMIUM)){throw "Falta o Chrome"}
 if(Test-Jogo){throw "JOGO"}
 $site=Join-Path $local "site"
 $plano=& node (Join-Path $dir 'gude-preparar.mjs') $Lote $site | ConvertFrom-Json
 if($LASTEXITCODE -ne 0 -or !$plano){throw 'Plano inválido'}
 Write-Linha "INÍCIO $($plano.Count) blocos, até $($limite.ToString('HH:mm:ss'))"
 foreach($u in $plano){
  $nome=$u.nome
  $destino=Join-Path $dados "$nome.json"
  if(Test-Path -LiteralPath $destino){$bons++; Write-Linha "PULOU $nome"; continue}
  # Uma repetição por carga e até duas por página, inclusive após uma carga.
  $maxCargas=if($Lote -eq 'ensaio'){1}else{2}
  $cargas=0; $paginas=0
  for($i=1;$cargas -lt $maxCargas -and $paginas -lt 3;$i++){
   if([DateTimeOffset]::Now -ge $limite){throw 'LIMITE'}
   if(Test-Jogo){throw 'JOGO'}
   $parcial=Join-Path $local "$nome.tmp"
   if(Test-Path -LiteralPath $parcial){Remove-Item -LiteralPath $parcial}
   $pastaSite=$site
   if($Lote -eq 'ensaio2' -and $u.pr -eq 'canhao-indice' -and $i -eq 1){
    # Entregar o HTML sem o módulo que pediria versoes.json.
    $pastaSite=Join-Path $local 'sem-modulo'
    New-Item -ItemType Directory -Force $pastaSite | Out-Null
    Set-Content -LiteralPath (Join-Path $pastaSite 'gude.html') -Value '<!doctype html><link rel="icon" href="data:,">'
    Write-Linha "FALHA PLANTADA $nome tentativa $i"
   }
   $relogio=[Diagnostics.Stopwatch]::StartNew()
   try {$r=Invoke-Bloco $u $pastaSite}
   catch [FalhaPagina] {
    $falhasPagina++; $paginas++
    Write-Linha "DESCARTE PAGINA $nome tentativa $i, $($_.Exception.Message)"
    continue
   }
   $x=$r.Bloco
   if($x.nome -ne $nome -or $x.tomadas.Count -ne 4){throw "Bloco inválido $nome"}
   $cpu=@(foreach($t in $x.tomadas){Measure-Terceiros $r.Amostras $t.inicio $t.fim})
   $seg=[math]::Round($relogio.Elapsed.TotalSeconds,2)
   $x | Add-Member -NotePropertyMembers @{segundos=$seg;terceiros=$cpu;amostras=$r.Amostras}
   [IO.File]::WriteAllText($parcial,($x | ConvertTo-Json -Compress -Depth 8))
   $carga=($cpu | Measure-Object -Maximum).Maximum
   $info="$nome em $seg s, CPU alheia até $([math]::Round($carga,2))%, $($x.renderer) canvas=$($x.canvas)"
   if($carga -gt 25){
    $descartes++; $cargas++
    $fora=Join-Path $dados "$nome.carga-$([DateTimeOffset]::Now.ToUnixTimeMilliseconds()).json"
    Move-Item -LiteralPath $parcial -Destination $fora
    Write-Linha "DESCARTE $info tentativa $i"
    continue
   }
   Move-Item -LiteralPath $parcial -Destination $destino
   Write-Linha "OK $info"
   $bons++
   break
  }
  if(!(Test-Path -LiteralPath $destino)){Write-Linha "INCOMPLETO $nome após $cargas descartes por carga e $paginas por página"}
 }
 if($bons -ne $plano.Count){$status='PARCIAL'}
} catch {
 $status="INTERROMPIDO: $_"
 Write-Linha "$status $($_.ScriptStackTrace)"
} finally {
 try {Exit-Fila} catch {$status+=" / $_"}
 $fim=[DateTimeOffset]::Now
 [IO.File]::WriteAllText("$base.FIM","$status`n$bons blocos válidos, $descartes descartes por carga, $falhasPagina por página`n$($inicio.ToString('o')) a $($fim.ToString('o'))`n")
}
