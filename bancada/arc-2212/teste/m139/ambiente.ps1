param([int]$Raiz)
# Régua falsa: conta as chamadas e segue o cenário (espera = carga passou do limite; jogo = JOGO_DETECTADO)
$d=$env:ARC_TESTE_DIR; $c=Get-Content "$d/cenario.json" -Raw | ConvertFrom-Json
$n=1+[int](Get-Content "$d/regua.n" -ErrorAction SilentlyContinue); Set-Content "$d/regua.n" $n
if([DateTimeOffset]::Now -ge [DateTimeOffset]::Parse($env:ARC_FIM_JANELA)){throw 'Janela da bateria encerrada.'}
$x=$c.regua."$n"
if($x.jogo){[IO.File]::WriteAllText($env:ARC_MOTIVO,'JOGO_DETECTADO'); throw 'JOGO_DETECTADO'}
if($x.espera){Start-Sleep $x.espera}
@{hora=$(if($x.hora){$x.hora}else{(Get-Date).ToString('o')});cpuTotalPct=14.5;cpuOutrosPct=14;vmmemWSLNucleos=0.2;limiteCpuPct=20} | ConvertTo-Json -Compress
