from pathlib import Path

raiz=Path(__file__).resolve().parent
p=raiz/"oficial/bancada/rodada-v2.9/pixels.mjs"
s=p.read_text()
antes='    await pagina.goto(url + "/" + id + "/index.html" + (worker ? "?worker=1" : ""));'
depois='''    const endereco = url + "/" + id + "/index.html" + (worker ? "?worker=1" : "");
    for (let tentativa = 0; ; tentativa++) {
      try {
        await pagina.goto(endereco);
        await pagina.waitForFunction(() => Boolean(window.f46 && window.testeDoEditor),
          undefined, {polling:25, timeout:30000});
        break;
      } catch (erro) {
        if (tentativa || erro.name !== "TimeoutError") throw erro;
        anotar({tipo:"retomada-modulo", id, ...caso, worker, erros:[...erros]});
        erros.length = 0;
      }
    }'''
assert s.count(antes)==1
p.write_text(s.replace(antes,depois))

p=raiz/"rodar-browser.sh"
s=p.read_text()
antes='case "$etapa" in'
depois='''rodar_oficial() {
  local nome=$1 tipo=$2 total=$3
  shift 3
  local resultado="$p/log/$nome.jsonl"
  if [[ -s $resultado ]] && jq -e -s --arg tipo "$tipo" --argjson total "$total" --arg sha "$R5B_REF" '
      ([.[] | select(.tipo == $tipo)] | length) == $total and
      ([.[] | select(.tipo == "erro" or (.falta? | length) > 0)] | length) == 0 and
      (if $tipo == "prova" then all(.[] | select(.tipo == "prova"); .sha == $sha)
       else any(.[] | select(.tipo == "ambiente"); .candidata == $sha) end)
    ' "$resultado" >/dev/null; then
    return
  fi
  rodar "$nome" "$@"
}
case "$etapa" in'''
assert s.count(antes)==1
s=s.replace(antes,depois)
s=s.replace('rodar "f73-$perfil-w$worker-$custo" "$p/oficial', 'rodar_oficial "f73-$perfil-w$worker-$custo" tomada 40 "$p/oficial')
s=s.replace('rodar "r5-$perfil-w$worker-$custo-$dpr" "$p/oficial', 'rodar_oficial "r5-$perfil-w$worker-$custo-$dpr" prova 15 "$p/oficial')
p.write_text(s)
