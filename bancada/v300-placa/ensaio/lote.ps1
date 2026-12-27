# O janela.sh procura o FIM na subpasta dados do diretório que recebeu.
# A medição roda pelo mesmo lote.ps1 da série oficial.
param(
 [Parameter(Mandatory)][ValidateSet('ensaio','ensaio2')][string]$Lote,
 [Parameter(Mandatory)][string]$Thread,
 [Parameter(Mandatory)][string]$Ate,
 [switch]$Iniciar
)
& (Join-Path $PSScriptRoot '../lote.ps1') @PSBoundParameters
