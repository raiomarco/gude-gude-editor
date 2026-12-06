#!/usr/bin/bash
set -euo pipefail
perfil=${1:?Informe software ou rtx}
etapa=${2:?Informe testar ou editor}
saida=${3:?Informe diretório exclusivo}
export F63_PAGINA=${4:?Informe a revisão local da página}

mkdir -p "$saida"
saida=$(realpath "$saida")
roteiros="$saida/roteiros"
mkdir -p "$roteiros"
git archive f78a16f bancada/worker-otimizado/pagina-direta bancada/arrasto2-rtx/pagina.sh | tar -x -C "$roteiros"
export F65C_PAGINA_ROTEIROS="$roteiros/bancada/worker-otimizado/pagina-direta"
sed -i 's|^aqui=.*|aqui="${F65C_PAGINA_ROTEIROS:?}"|; s/gude-f63/gude-f65c/g; s/F63 página/F65c página/g' \
  "$roteiros/bancada/arrasto2-rtx/pagina.sh"
exec /usr/bin/bash "$roteiros/bancada/arrasto2-rtx/pagina.sh" "$perfil" "$etapa" "$saida"
