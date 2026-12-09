import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [pasta] = process.argv.slice(2);
const arquivo = join(pasta, "rodar-pagina.sh");
let texto = readFileSync(arquivo, "utf8");
function trocar(antes, depois) {
  assert(texto.includes(antes), antes);
  texto = texto.replace(antes, () => depois);
}
trocar('for perfil in rtx b; do', `for perfil in rtx b; do
  : > "$saida/iframes-$perfil$sufixo.jsonl"
  : > "$saida/pagina-$perfil$sufixo.log"
done
ordem=(rtx:ambos b:ambos)
if [[ ${'\${F84_PAGINA_CUSTOS:-2}'} == 9 ]]; then ordem=(rtx:1 b:1 rtx:2 b:2); fi
for etapa in "${'\${ordem[@]}'}"; do
  perfil=${'\${etapa%:*}'}
  dpr=${'\${etapa#*:}'}`);
trocar('  export F45_SCOPE="$R5B_UNIDADE-$perfil-pagina"', `  export F45_SCOPE="$R5B_UNIDADE-$perfil-pagina-$dpr"
  ids=("$id-1" "$id-2")
  if [[ $dpr != ambos ]]; then ids=("$id-$dpr"); fi`);
const pos = texto.lastIndexOf('  : > "$saida/iframes-$perfil$sufixo.jsonl"');
assert(pos > texto.indexOf("for etapa"));
texto = texto.slice(0, pos) + texto.slice(texto.indexOf("\n", pos) + 1);
trocar(' "$id-1" "$id-2" \\', ' "${ids[@]}" \\');
trocar('    > "$saida/pagina-$perfil$sufixo.log"', '    >> "$saida/pagina-$perfil$sufixo.log"');
writeFileSync(arquivo, texto);
