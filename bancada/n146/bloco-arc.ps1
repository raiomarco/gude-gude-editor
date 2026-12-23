# Um bloco do madrugada.mjs: o node do pedido dentro de um Job (BelowNormal, 24 processadores, morre junto), com limite de hora, parada por jogo ou tela cheia e parada se o lançador sumir.
param([Parameter(Mandatory)][string]$Registro,[Parameter(Mandatory)][string]$Limite,[Parameter(Mandatory)][int]$Pai)
$ErrorActionPreference='Stop'; [Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$raiz=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path; (Get-Process -Id $PID).PriorityClass='BelowNormal'
. (Join-Path $PSScriptRoot 'executor-arc.ps1')
$ate=[DateTimeOffset]::Parse($Limite,[Globalization.CultureInfo]::InvariantCulture); $lista=[string[]](Get-Content -LiteralPath "$Registro.pedido.json" -Raw | ConvertFrom-Json)
if(Test-Jogo){$r=[pscustomobject]@{Codigo=-3;Amostras=@()}}else{$r=Invoke-Filho 'node' $lista $ate $Registro}
[IO.File]::WriteAllText("$Registro.carga.json",(ConvertTo-Json -Compress -Depth 4 @{codigo=$r.Codigo;jogo=$jogo;sessao=(Get-Process -Id $PID).SessionId;amostras=$r.Amostras}))
