set -euo pipefail
v=$PWD/visual
if [[ ! -d $v/natural ]];then cp -rL "$v/f" "$v/natural";fi
sed -i '/    const comeco=Date.now();/,/^    }$/d' "$v/natural/pagina-f85.mjs"
sed 's@\$t/f/@$t/natural/@g' "$v/r/perfil.sh" > "$v/r/natural.sh"
PREFIXO=natural- PROGRAMA=natural bash a/completar.sh
