# Teste de ponta a ponta da fila, sem Chrome: roda a fila.ps1 de verdade num clone temporário, com régua e navegador falsos.
#   pwsh -NoProfile -File bancada/arc-2212/teste/testar.ps1           todos os casos, em paralelo
#   pwsh -NoProfile -File bancada/arc-2212/teste/testar.ps1 -Caso X   um só (usado internamente)
param([string]$Caso,[string]$Area=(Join-Path $env:LOCALAPPDATA 'Temp\gude-ima1-teste'))
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$ErrorActionPreference='Stop'; (Get-Process -Id $PID).PriorityClass='BelowNormal'
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$bl35='{"tipo":"bloco","pr":"pr35","serie":"pr35-ganho","pista":"todas","unidades":[1,2],"base":"d0b95eca","candidata":"2f7e1a8"}'
$bl34='{"tipo":"bloco","pr":"pr34","serie":"pr34-canhoes-198","pista":"canhoes-198","unidades":[1,2],"base":"d0b95eca","candidata":"36beffbc"}'
$trio='{"tipo":"trio","pr":"pr34","serie":"pr34-tudo-caro","pista":"tudo-caro","unidades":[7],"base":"d0b95eca","candidata":"36beffbc"}'
# cenario: chave = número da chamada da régua / da tomada, contando desde o começo do caso
$casos=[ordered]@{
 'bom'            =@{fila="[$trio,$bl35,$bl34]";cenario='{}'}
 'carga-durante'  =@{fila="[$bl35]";cenario='{"tomada":{"3":{"carga":true}}}'}
 'carga-entre'    =@{fila="[$bl34]";cenario='{"regua":{"3":{"espera":20}}}'}
 'carga-depois'   =@{fila="[$bl34]";cenario='{"regua":{"5":{"espera":17}}}'}
 'erro-uma-vez'   =@{fila="[$bl34]";cenario='{"tomada":{"2":{"erro":true}}}'}
 'erro-sempre'    =@{fila="[$bl35,$bl34]";cenario='{"tomada":{"1":{"erro":true},"2":{"erro":true},"3":{"erro":true}}}'}
 'chrome-mudou'   =@{fila="[$trio]";cenario='{"tomada":{"1":{"chrome":"160.0.0.1"},"2":{"chrome":"160.0.0.1"},"3":{"chrome":"160.0.0.1"}}}'}
 'corte-retomada' =@{fila="[$bl34]";cenario='{"tomada":{"6":{"trava":true}}}';segundos=30}
 'linha-truncada' =@{fila="[$bl34]";cenario='{"tomada":{"4":{"truncaNoFim":true}}}'}
 'truncada-corte' =@{fila="[$bl34]";cenario='{"tomada":{"3":{"truncaJa":true,"trava":true}}}';segundos=22}
 'hora-invalida'  =@{fila="[$bl34]";cenario='{"regua":{"2":{"hora":"xx"}}}'}
 'motivo-sobrando'=@{fila="[{`"tipo`":`"pr33`",`"plano`":`"p33.json`"},$bl34]";cenario='{"tomada":{"4":{"sobraMotivo":true}}}'}
 'morte-do-pwsh'  =@{fila="[$bl34]";cenario='{"tomada":{"6":{"trava":true}}}'}
 'pr33-falha'     =@{fila='[{"tipo":"pr33","plano":"p33.json"}]';cenario='{"tomada":{"2":{"erro":true},"3":{"erro":true},"8":{"erro":true}},"regua":{"3":{"espera":17}}}'}
 'pr33'           =@{fila='[{"tipo":"pr33","plano":"p33.json"}]';cenario='{"regua":{"3":{"espera":17}}}'}
}
if(-not $Caso){
 if(Test-Path -LiteralPath $Area){throw "A área de teste já existe: $Area"}
 New-Item -ItemType Directory $Area | Out-Null
 $ps=foreach($c in $casos.Keys){Start-Process pwsh -WindowStyle Hidden -PassThru -ArgumentList '-NoProfile','-NonInteractive','-File',"`"$PSCommandPath`"",'-Caso',$c,'-Area',"`"$Area`"" -RedirectStandardOutput "$Area\$c.txt" -RedirectStandardError "$Area\$c.err.txt"}
 $ps | Wait-Process
 foreach($c in $casos.Keys){Get-Content "$Area\$c.txt"; Get-Content "$Area\$c.err.txt" | Select-Object -Last 8}
 exit
}
$clone=Join-Path $Area $Caso; $estado=Join-Path $Area "$Caso-estado"; New-Item -ItemType Directory $estado | Out-Null
& git clone -q --shared --branch aud/ima-1bloco $repo $clone 2>&1 | Out-Null; if($LASTEXITCODE -ne 0){throw 'clone falhou'}
$b="$clone/bancada/arc-2212"
foreach($x in 'fila.ps1','bloco.mjs','unidade.mjs','medir-1bloco.mjs','caso.mjs','analisar.mjs','serie.mjs'){Copy-Item "$repo/bancada/arc-2212/$x" $b -Force}
Copy-Item "$PSScriptRoot/m139/*" "$clone/bancada/arc-2112/m139" -Force
function Edit-Copia([string]$Arq,[string]$De,[string]$Para){ $s=[IO.File]::ReadAllText($Arq); if($s.Split($De).Count -ne 2){throw "Âncora do teste não é única: $De"}; [IO.File]::WriteAllText($Arq,$s.Replace($De,$Para)) }
$k=$casos[$Caso]; [IO.File]::WriteAllText("$b/fila.json",$k.fila); [IO.File]::WriteAllText("$estado/cenario.json",$k.cenario)
[IO.File]::WriteAllText("$b/p33.json",'[{"serie":"t33","semente":1,"rodadas":2,"caso":"tudo-caro:1:sem","lados":["A1=d0b95eca","B=500eea6"]}]')
# Só na cópia: navegador falso, pasta temporária própria, pausa de jogo curta e CPU de terceiros simulada (5% de fundo; 100% no trecho marcado)
Edit-Copia "$b/fila.ps1" "`$env:PLAYWRIGHT_CORE='C:\Users\mbenl\AppData\Local\npm-cache\_npx\9833c18b2d85bc59\node_modules\playwright-core\index.mjs'" "`$env:PLAYWRIGHT_CORE='$PSScriptRoot\navegador-falso.mjs'"
Edit-Copia "$b/fila.ps1" "C:\Users\mbenl\AppData\Local\Temp\gude-ima1-chrome" "$estado\temp"
Edit-Copia "$b/fila.ps1" ' return [pscustomobject]@{Codigo=$codigo;Amostras=$amostras}' @'
 $marca="$env:ARC_TESTE_DIR/carga.json"; $m=if(Test-Path $marca){Get-Content $marca -Raw|ConvertFrom-Json}; $extra=0; $ant=$null
 $amostras=@($amostras | ForEach-Object { if($ant -and $m -and $_[0] -gt $m.de -and $ant[0] -lt $m.ate){$extra+=0.95*($_[1]-$ant[1])}; $ant=$_; ,@($_[0],$_[1],[long](0.05*$_[1]+$extra+$_[3]),$_[3]) })
 if($m){Remove-Item $marca}
 return [pscustomobject]@{Codigo=$codigo;Amostras=$amostras}
'@
Edit-Copia "$b/medir-1bloco.mjs" 'const lerCpu = () => cpus()' 'let tique = 0; const lerCpu = () => (tique++, { uso: 5 * tique, tudo: 100 * tique }); const lerCpuReal = () => cpus()'
$env:ARC_TESTE_DIR=$estado
function Invoke-FilaTeste([int]$Segundos){ $agora=[DateTimeOffset]::Now; & pwsh -NoProfile -NonInteractive -File "$b/fila.ps1" -Abertura $agora.AddMinutes(-1).ToString('o') -Fim $agora.AddSeconds(60+$Segundos).ToString('o') *>> "$estado/fila.txt" }
if($Caso -eq 'morte-do-pwsh'){
 # Mata, pelo PID, o pwsh que este teste abriu, no meio do bloco 2; tudo o que ele abriu tem de morrer junto
 $agora=[DateTimeOffset]::Now
 $vitima=Start-Process pwsh -WindowStyle Hidden -PassThru -ArgumentList '-NoProfile','-NonInteractive','-File',"`"$b/fila.ps1`"",'-Abertura',$agora.AddMinutes(-1).ToString('o'),'-Fim',$agora.AddMinutes(6).ToString('o') -RedirectStandardOutput "$estado/fila.txt" -RedirectStandardError "$estado/fila.err.txt"
 $n=0; while([int](Get-Content "$estado/tomada.n" -ErrorAction SilentlyContinue) -lt 6 -and $n++ -lt 100){Start-Sleep -Milliseconds 500}; Start-Sleep 2
 $todos=Get-CimInstance Win32_Process; $ids=@($vitima.Id); do{$q=$ids.Count; $ids=@($ids+@($todos|Where-Object{$_.ParentProcessId -in $ids}).ProcessId|Where-Object{$_}|Select-Object -Unique)}while($ids.Count -gt $q)
 $filhos=@($ids|Where-Object{$_ -ne $vitima.Id}); $nodes=@($todos|Where-Object{$_.ProcessId -in $filhos -and $_.Name -eq 'node.exe'}).Count
 Stop-Process -Id $vitima.Id -Force; Start-Sleep 2
 $daFila=@($todos|Where-Object{$_.ProcessId -in $filhos -and $_.Name -ne 'conhost.exe'}); $vivos=@($daFila|Where-Object{$x=$_; Get-CimInstance Win32_Process -Filter "ProcessId=$($x.ProcessId)"|Where-Object CreationDate -eq $x.CreationDate})
 [IO.File]::WriteAllText("$b/fila.FIM","morto com $nodes node; vivos depois: $($vivos.Count)")
} else { $seg=if($k.segundos){$k.segundos}else{300}; Invoke-FilaTeste $seg }
$fim1=[IO.File]::ReadAllText("$b/fila.FIM").Trim()
function Get-Uteis{ @(Get-ChildItem "$b/pr34","$b/pr35" -Filter *.jsonl -File -ErrorAction SilentlyContinue | ForEach-Object BaseName) }
function Get-Fora{ @(Get-ChildItem "$b/pr34/descartados","$b/pr35/descartados" -Filter *.carga.json -ErrorAction SilentlyContinue | ForEach-Object { (Get-Content $_ -Raw | ConvertFrom-Json).motivo }) }
$u1=@(Get-Uteis); $f1=@(Get-Fora); $falhas=@()
function Confirm-Que([bool]$Ok,[string]$O){ if(-not $Ok){$script:falhas+=$O} }
$resumo=(& node "$b/unidade.mjs" resumir 2>&1) -join "`n"; $rc=$LASTEXITCODE
switch($Caso){
 'bom' { Confirm-Que ($u1.Count -eq 5 -and $f1.Count -eq 0 -and $fim1 -like 'OK*') 'esperava 5 úteis e 0 descartes'
   $l=Get-Content "$b/pr35/pr35-ganho-02.jsonl" | ConvertFrom-Json; Confirm-Que ((($l|Where-Object tipo -eq tomada).tomada -join '') -eq 'B1A1A2B2') 'ordem do bloco 2'
   $l=Get-Content "$b/pr35/pr35-ganho-01.jsonl" | ConvertFrom-Json; Confirm-Que ((($l|Where-Object tipo -eq tomada).tomada -join '') -eq 'A1B1B2A2') 'ordem do bloco 1'
   $l=Get-Content "$b/pr34/pr34-tudo-caro-07.jsonl" | ConvertFrom-Json; Confirm-Que (@($l|Where-Object {$_.outroDia -and $_.monitorPwsh -eq $false}).Count -eq 3 -and ($l.lado -join ',') -eq 'A,B,Ap') 'marca ou ordem do trio 7'
   Confirm-Que ($rc -eq 0 -and $resumo -match 'com 6 trios' -and $resumo -match 'com 7 trios') 'resumo com 6 e com 7' }
 'carga-durante' { Confirm-Que ($u1.Count -eq 2 -and $f1.Count -eq 1 -and $f1[0] -like 'CPU de terceiros durante a tomada 3*') 'descarte por CPU na tomada 3 e refeito' }
 'carga-entre'   { Confirm-Que ($u1.Count -eq 2 -and $f1.Count -eq 1 -and $f1[0] -like 'carga entre as tomadas 2 e 3*') 'descarte por espera no meio e refeito' }
 'carga-depois'  { Confirm-Que ($u1.Count -eq 2 -and $f1.Count -eq 1 -and $f1[0] -like 'carga depois da unidade*') 'descarte por carga no fim e refeito' }
 'erro-uma-vez'  { Confirm-Que ($u1.Count -eq 2 -and $f1.Count -eq 1 -and $f1[0] -like 'ERRO*' -and $fim1 -like 'OK*') 'erro descartado e refeito' }
 'erro-sempre'   { Confirm-Que ($u1.Count -eq 2 -and -not ($u1 -like 'pr35*') -and $f1.Count -eq 3 -and $fim1 -match 'pr35-ganho: FALHOU' -and $fim1 -match 'pr34-canhoes-198: COMPLETA') 'a série falha e a próxima continua' }
 'chrome-mudou'  { Confirm-Que ($rc -eq 0 -and $resumo -match 'NÃO juntado' -and $resumo -notmatch 'com 7 trios') 'trio 7 não juntado' }
 'corte-retomada'{ Confirm-Que ($u1.Count -eq 1 -and $f1.Count -eq 1 -and $f1[0] -eq 'LIMITE' -and $fim1 -match 'PARCIAL') 'corte no meio do bloco 2'
   $h=(Get-FileHash "$b/pr34/pr34-canhoes-198-01.jsonl").Hash; Invoke-FilaTeste 300; $u2=@(Get-Uteis)
   Confirm-Que ($u2.Count -eq 2 -and [IO.File]::ReadAllText("$b/fila.FIM") -like 'OK*' -and (Get-FileHash "$b/pr34/pr34-canhoes-198-01.jsonl").Hash -eq $h) 'a retomada pula o bloco 1 e refaz o 2' }
 'linha-truncada' { Confirm-Que ($u1.Count -eq 2 -and $f1.Count -eq 1 -and $f1[0] -match 'linha 5 do jsonl truncada' -and $fim1 -like 'OK*' -and @(Get-ChildItem "$b/pr34/descartados" -Filter *.jsonl).Count -eq 1) 'descartado com motivo, parcial arquivado e refeito' }
 'truncada-corte' { Confirm-Que ($u1.Count -eq 0 -and $f1.Count -eq 1 -and $f1[0] -eq 'LIMITE' -and $fim1 -match 'PARCIAL' -and @(Get-ChildItem "$b/pr34/descartados" -Filter *.jsonl).Count -eq 1) 'corte com linha truncada vira LIMITE'
   Invoke-FilaTeste 300; Confirm-Que (@(Get-Uteis).Count -eq 2 -and [IO.File]::ReadAllText("$b/fila.FIM") -like 'OK*') 'retomada depois do corte' }
 'hora-invalida' { Confirm-Que ($u1.Count -eq 2 -and $f1.Count -eq 1 -and $f1[0] -like 'ERRO: hora ou fimMedida inválida*' -and $fim1 -like 'OK*') 'hora inválida vira descarte e é refeita' }
 'motivo-sobrando' { Confirm-Que ($u1.Count -eq 2 -and $f1.Count -eq 0 -and $fim1 -like 'OK*' -and @(Get-Content "$b/t33.jsonl"|ConvertFrom-Json|Where-Object tipo -eq rodada).Count -eq 2) 'o motivo velho não pode descartar o bloco 1' }
 'morte-do-pwsh' { Confirm-Que ($fim1 -match '^morto com [1-9]\d* node; vivos depois: 0$' -and $u1.Count -eq 1) 'nada vivo depois da morte'
   Invoke-FilaTeste 300; Confirm-Que (@(Get-Uteis).Count -eq 2 -and [IO.File]::ReadAllText("$b/fila.FIM") -like 'OK*') 'retomada depois da morte' }
 'pr33-falha' { $l=@(Get-Content "$b/t33.jsonl"|ConvertFrom-Json); $q=@($l|Where-Object tipo -eq falha); $dd=@($l|Where-Object tipo -eq descartada)
   Confirm-Que ($q.Count -eq 3 -and @($l|Where-Object tipo -eq rodada).Count -eq 2) '3 falhas e 2 rodadas úteis'
   Confirm-Que ($dd.Count -eq 1 -and $dd[0].motivo -like 'carga acima do limite ao repetir a tomada 2*') 'carga na repetição descarta a rodada'
   for($n=0;$n -lt $l.Count;$n++){ if($l[$n].tipo -eq 'falha'){ $prox=$l[($n+1)..($l.Count-1)]|Where-Object tipo -eq tomada|Select-Object -First 1; Confirm-Que ($prox.hora.ToUniversalTime() -gt $l[$n].hora.ToUniversalTime()) 'a carga da repetição é lida depois da falha' } } }
 'pr33' { $l=@(Get-Content "$b/t33.jsonl" | ConvertFrom-Json); Confirm-Que (@($l|Where-Object tipo -eq rodada).Count -eq 2 -and @($l|Where-Object tipo -eq descartada).Count -eq 1) 'PR 33: 1 descarte e 2 rodadas úteis'
   $n=$l.Count; Invoke-FilaTeste 300; Confirm-Que (@(Get-Content "$b/t33.jsonl").Count -eq $n) 'PR 33: retomada não repete rodada útil'
   $a=(& node "$b/analisar.mjs" "$b/t33.jsonl" 2>&1) -join "`n"; Confirm-Que ($LASTEXITCODE -eq 0 -and $a -match '2 rodadas úteis') 'PR 33: análise'
   # Linha final truncada: corta o registro da rodada 2 no meio; a retomada avisa, refaz só a rodada 2 e não mexe no que já estava lá
   $txt=[IO.File]::ReadAllText("$b/t33.jsonl").TrimEnd(); $txt=$txt.Substring(0,$txt.Length-12); [IO.File]::WriteAllText("$b/t33.jsonl",$txt); Remove-Item "$estado/cenario.json"; [IO.File]::WriteAllText("$estado/cenario.json",'{}')
   Invoke-FilaTeste 300; $novo=[IO.File]::ReadAllText("$b/t33.jsonl"); Confirm-Que ([IO.File]::ReadAllText("$b/fila.FIM") -like 'OK*' -and $novo.StartsWith($txt+"`n{`"tipo`":`"truncada`"")) 'PR 33: retomada com linha truncada'
   $a=(& node "$b/analisar.mjs" "$b/t33.jsonl" 2>&1) -join "`n"; Confirm-Que ($LASTEXITCODE -eq 0 -and $a -match 'truncada, ignorada' -and $a -match '2 rodadas úteis') 'PR 33: análise com linha truncada'
   $antes=$novo; Invoke-FilaTeste 300; Confirm-Que ([IO.File]::ReadAllText("$b/t33.jsonl") -eq $antes) 'PR 33: segunda retomada não muda nada' }
}
$commits=[int](& git -C $clone rev-list --count 'origin/aud/ima-1bloco..HEAD'); Confirm-Que ($commits -ge 1) 'commit por série'
"$(if($falhas){'FALHOU'}else{'PASSOU'}) $Caso | úteis: $($u1.Count) | descartes: $($f1 -join ' ; ') | commits no clone: $commits$(if($falhas){" | falta: $($falhas -join ' ; ')"})"
if($falhas){$fim1; Get-Content "$estado/fila.txt" -Tail 12}
