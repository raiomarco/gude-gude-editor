# Teste do lançador da etapa extra, sem Chrome: clones temporários, com a régua falsa de ../teste e um navegador falso daqui.
#   pwsh -NoProfile -File bancada/arc-2212/sombras/testar.ps1
param([string]$Caso,[string]$Area=(Join-Path $env:LOCALAPPDATA 'Temp\gude-ima1-teste-sombras'))
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false); $ErrorActionPreference='Stop'; (Get-Process -Id $PID).PriorityClass='BelowNormal'
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$c1='{"serie":"s1","motor":"software","cpu":1,"pista":"cima4","blocos":2}'; $c2='{"serie":"s2","motor":"placa","cpu":1,"pista":"tudo-caro","blocos":2}'
$casos=[ordered]@{
 'espera-e-roda'=@{cen="[$c1,$c2]";cenario='{}'}
 'cede-a-vez'   =@{cen="[$c1]";cenario='{"tomada":{"6":{"trava":true}}}'}
 'fila-nao-acaba'=@{cen="[$c1]";cenario='{}';segundos=12}
 'fim-antigo'   =@{cen="[$c1]";cenario='{}';segundos=12}
 'perfil-errado'=@{cen="[$c1,$c2]";cenario='{"tomada":{"1":{"motor":"placa"},"2":{"motor":"placa"},"3":{"motor":"placa"}}}'}
 'carga-e-corte'=@{cen="[$c1]";cenario='{"regua":{"3":{"espera":20}},"tomada":{"9":{"trava":true}}}';segundos=50}
}
if(-not $Caso){
 if(Test-Path -LiteralPath $Area){throw "A área de teste já existe: $Area"}; New-Item -ItemType Directory $Area | Out-Null
 $ps=foreach($c in $casos.Keys){Start-Process pwsh -WindowStyle Hidden -PassThru -ArgumentList '-NoProfile','-NonInteractive','-File',"`"$PSCommandPath`"",'-Caso',$c,'-Area',"`"$Area`"" -RedirectStandardOutput "$Area\$c.txt" -RedirectStandardError "$Area\$c.err.txt"}
 $ps | Wait-Process; foreach($c in $casos.Keys){Get-Content "$Area\$c.txt"; Get-Content "$Area\$c.err.txt" | Select-Object -Last 6}; exit
}
$k=$casos[$Caso]; $clone=Join-Path $Area $Caso; $estado="$clone-estado"; New-Item -ItemType Directory $estado | Out-Null
& git clone -q --shared --branch aud/ima-1bloco $repo $clone 2>&1 | Out-Null; if($LASTEXITCODE -ne 0){throw 'clone falhou'}
$b="$clone/bancada/arc-2212"; $s="$b/sombras"; Copy-Item "$PSScriptRoot/*.mjs","$PSScriptRoot/sombras.ps1" $s -Force; Copy-Item "$b/teste/m139/*" "$clone/bancada/arc-2112/m139" -Force
Remove-Item "$b/fila.FIM" -ErrorAction SilentlyContinue
[IO.File]::WriteAllText("$s/cenarios.json",$k.cen); [IO.File]::WriteAllText("$estado/cenario.json",$k.cenario)
function Edit-Copia([string]$De,[string]$Para){ $x=[IO.File]::ReadAllText("$s/sombras.ps1"); if($x.Split($De).Count -ne 2){throw "Âncora não é única: $De"}; [IO.File]::WriteAllText("$s/sombras.ps1",$x.Replace($De,$Para)) }
Edit-Copia 'C:\Users\mbenl\AppData\Local\npm-cache\_npx\9833c18b2d85bc59\node_modules\playwright-core\index.mjs' "$PSScriptRoot\navegador-falso.mjs"
Edit-Copia 'C:\Users\mbenl\AppData\Local\Temp\gude-ima1-sombras' "$estado\temp"
Edit-Copia ' return [pscustomobject]@{Codigo=$codigo;Amostras=$amostras}' ' $amostras=@($amostras|ForEach-Object{,@($_[0],$_[1],[long](0.05*$_[1]+$_[3]),$_[3])}); return [pscustomobject]@{Codigo=$codigo;Amostras=$amostras}'
# (a fila deste teste é a do clone; uma fila de verdade ou de outro teste não conta)
Edit-Copia "'arc-2212[\\/](fila|rodar)\.ps1'" "'$([regex]::Escape((Split-Path $clone -Leaf)))[\\/]bancada[\\/]arc-2212[\\/](fila|rodar)\.ps1'"
$env:ARC_TESTE_DIR=$estado; $falhas=@(); function Confirm-Que([bool]$Ok,[string]$O){ if(-not $Ok){$script:falhas+=$O} }
$agora=[DateTimeOffset]::Now; $seg=if($k.segundos){$k.segundos}else{300}
if($Caso -eq 'fim-antigo'){[IO.File]::WriteAllText("$b/fila.FIM",'OK'); (Get-Item "$b/fila.FIM").LastWriteTime=(Get-Date).AddHours(-3)}
$p=Start-Process pwsh -WindowStyle Hidden -PassThru -ArgumentList '-NoProfile','-NonInteractive','-File',"`"$s/sombras.ps1`"",'-Abertura',$agora.AddMinutes(-1).ToString('o'),'-Fim',$agora.AddSeconds($seg).ToString('o') -RedirectStandardOutput "$estado/s.txt" -RedirectStandardError "$estado/s.err.txt"
function Get-N{ [int](Get-Content "$estado/tomada.n" -ErrorAction SilentlyContinue) }
if($Caso -notin 'fila-nao-acaba','fim-antigo'){ Start-Sleep 8; Confirm-Que ((Get-N) -eq 0) 'não pode medir antes da fila.FIM'; [IO.File]::WriteAllText("$b/fila.FIM",'OK') }
if($Caso -eq 'cede-a-vez'){
 $n=0; while((Get-N) -lt 6 -and $n++ -lt 120){Start-Sleep -Milliseconds 500}; Start-Sleep 1
 Remove-Item "$b/fila.FIM"; Start-Sleep 4   # (é o que a fila faz ao ser relançada)
 $vivos=@(Get-CimInstance Win32_Process | Where-Object {$_.ParentProcessId -eq $p.Id -and $_.Name -eq 'node.exe'}).Count; $antes=Get-N; Start-Sleep 7
 Confirm-Que ($vivos -eq 0 -and (Get-N) -eq $antes) 'encerra o que abriu e não mede com a fila de volta'; [IO.File]::WriteAllText("$b/fila.FIM",'OK')
}
$p | Wait-Process; $fim=[IO.File]::ReadAllText("$s/sombras.FIM").Trim()
$u=@(Get-ChildItem "$s/blocos/*.jsonl" -ErrorAction SilentlyContinue).Count; $f=@(Get-ChildItem "$s/blocos/descartados/*.carga.json" -ErrorAction SilentlyContinue | ForEach-Object {(Get-Content $_ -Raw|ConvertFrom-Json).motivo})
$commits=[int](& git -C $clone rev-list --count 'origin/aud/ima-1bloco..HEAD'); $resumo=(& node "$s/dados.mjs" resumir 2>&1) -join "`n"; $rc=$LASTEXITCODE
switch($Caso){
 'espera-e-roda' { Confirm-Que ($u -eq 4 -and -not $f.Count -and $fim -like 'OK*' -and $commits -ge 2) '4 blocos, commit por cenário'; Confirm-Que ($rc -eq 0 -and $resumo -match 's1: 2 de 2' -and $resumo -match 's2: 2 de 2' -and $resumo -match 'PRINCIPAL') 'resumo' }
 'cede-a-vez' { Confirm-Que ($u -eq 2 -and $f.Count -eq 1 -and $f[0] -eq 'FILA VOLTOU' -and $fim -like 'OK*') 'bloco 2 descartado e refeito depois' }
 'fila-nao-acaba' { Confirm-Que ($u -eq 0 -and (Get-N) -eq 0 -and $fim -match 'SEM BLOCO' -and $commits -eq 0) 'nada medido e nenhum commit' }
 'fim-antigo' { Confirm-Que ($u -eq 0 -and (Get-N) -eq 0 -and $fim -match 'SEM BLOCO') 'fila.FIM de antes da abertura não vale' }
 'perfil-errado' { Confirm-Que ($u -eq 2 -and $f.Count -eq 3 -and $fim -match 's1: FALHOU' -and $fim -match 's2: COMPLETO') 'renderizador errado falha e o próximo cenário segue' }
 'carga-e-corte' { Confirm-Que ($u -eq 1 -and $f.Count -eq 2 -and $f[0] -like 'carga entre as tomadas 2 e 3*' -and $f[1] -eq 'LIMITE' -and $fim -match 'PARCIAL, 1 blocos') 'descarte por carga e corte por horário' }
}
"$(if($falhas){'FALHOU'}else{'PASSOU'}) $Caso | úteis: $u | descartes: $($f -join ' ; ') | commits: $commits$(if($falhas){" | falta: $($falhas -join ' ; ')"})"
if($falhas){$fim; Get-Content "$estado/s.txt","$estado/s.err.txt" -Tail 12}
