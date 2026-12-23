# A trava de horário dos dois lote.ps1, com hora simulada. Não entra na fila nem abre nada: tira a função do arquivo e troca o relógio dela.
$ErrorActionPreference='Stop'; [Console]::OutputEncoding=[Text.UTF8Encoding]::new($false); $ruins=0
foreach($arq in '../f144-navegador/lote.ps1','../f143b/navegador/lote.ps1','../f144-navegador/executor.ps1','janela.ps1'){
 $caminho=(Resolve-Path (Join-Path $PSScriptRoot $arq)).Path; $erros=$null
 $ast=[Management.Automation.Language.Parser]::ParseFile($caminho,[ref]$null,[ref]$erros)
 if($erros.Count){$ruins++; "FALHA sintaxe $arq`: $($erros[0].Message)"; continue}; "ok    sintaxe $arq"
 if($arq -notlike '*lote.ps1'){continue}
 $f=$ast.Find({param($x) $x -is [Management.Automation.Language.FunctionDefinitionAst] -and $x.Name -eq 'Test-JanelaQuieta'},$true).Extent.Text
 $trocada=$f.Replace('[DateTimeOffset]::UtcNow','$relogio'); if($trocada -eq $f){throw 'relógio não encontrado'}
 . ([scriptblock]::Create($trocada))
 foreach($c in @(
  @('02:00',14,$false,$true),@('01:30',1,$false,$true),@('04:59',1,$false,$true),@('01:20',14,$false,$true),@('23:50',110,$false,$true),
  @('05:00',14,$false,$false),@('16:00',14,$false,$false),@('01:00',14,$false,$false),
  @('02:00',14,$true,$false),@('01:35',14,$true,$false),@('04:50',5,$true,$false))){
  $relogio=[DateTimeOffset]::Parse("2026-12-24T$($c[0]):00-03:00"); $Exclusiva=$c[2]; $r=Test-JanelaQuieta $c[1]
  if($r -ne $c[3]){$ruins++; "FALHA $arq às $($c[0]), $($c[1]) min, exclusiva=$($c[2]): recusa=$r"}
 }
 # -Exclusiva sem hora de parar tem de recusar antes de qualquer coisa (sem -Iniciar: nem chega na fila)
 $texto=$ast.Extent.Text; $i=$texto.IndexOf("if(`$Exclusiva -and `$Ate -notmatch"); if($i -lt 0 -or $i -gt $texto.IndexOf('ssh surge')){$ruins++; "FALHA $arq`: -Exclusiva sem -Ate não é recusada antes da fila"}
 "ok    trava de $arq"
}
$sai=pwsh -NoProfile -NonInteractive -File (Join-Path $PSScriptRoot '../f144-navegador/lote.ps1') -Lote G1 -Exclusiva 2>&1 | Out-String
if($sai -notmatch 'diga a hora de parar'){$ruins++; "FALHA: -Exclusiva sem -Ate passou: $sai"}else{'ok    -Exclusiva sem -Ate recusada'}
if($ruins){"$ruins FALHAS"; exit 1}else{'tudo ok'}
