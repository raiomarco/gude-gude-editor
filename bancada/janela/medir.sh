#!/usr/bin/bash
set -euo pipefail

cd "$(dirname "$0")/../.."
raiz=$PWD
: "${PLAYWRIGHT_MODULE:?Aponte para o módulo Playwright já instalado}"
export PLAYWRIGHT="$PLAYWRIGHT_MODULE"
export CHROMIUM="$raiz/bancada/janela/chromium.sh" CHROMIUM_GPU=vulkan

ensaio=${1:-}
modo=${2:-}
if [[ $# != 3 || ! $ensaio =~ ^(trace|navegador|queda|queda-raf|queda-perfil|cache|atlas|gestos|worker-isolado|diagnostico)$ || ! $modo =~ ^(janela|headless)$ ]]; then
  printf 'Uso: %s trace|navegador|queda|queda-raf|queda-perfil|cache|atlas|gestos|worker-isolado|diagnostico janela|headless DIRETÓRIO\n' "$0" >&2
  exit 2
fi
mkdir -p "$3"
saida=$(realpath "$3")
export GUDE_JANELA=0
cmd=(taskset -c 2 node)
if [[ $modo == janela ]]; then
  export GUDE_JANELA=1
  cmd=(xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' "${cmd[@]}")
fi

carga="$HOME/liderancas/carga.tsv"
registro="gude-m3-$$"
servidor=
fechar() {
  if [[ -n $servidor ]]; then
    kill "$servidor" 2>/dev/null || true
    wait "$servidor" 2>/dev/null || true
  fi
  flock -x "$carga.lock" sed -i "/^gude-gude[[:space:]]$registro[[:space:]]/d" "$carga"
}
trap fechar EXIT
flock -x "$carga.lock" bash -c 'printf "%s\n" "$2" >> "$1"' carga "$carga" \
  "$(printf 'gude-gude\t%s\t%s\tM3 %s %s (Chromium 4–11, Node 2)\t20\t%s' "$registro" "$(TZ=America/Maceio date --iso-8601=seconds)" "$ensaio" "$modo" "$$")"

case "$ensaio" in
  trace)
    git archive 877c2cc bancada/spike-bolinhas/{medir,pagina}.mjs | tar -x -C "$saida"
    pasta="$saida/bancada/spike-bolinhas"
    ln -sfn "$CHROMIUM" "$pasta/chromium.sh"
    export GUDE_M3_RAIZ="$raiz"
    sed -i 's@const raiz = fileURLToPath(new URL("../..", import.meta.url));@const raiz = process.env.GUDE_M3_RAIZ;@' "$pasta/medir.mjs"
    janela=()
    if [[ $modo == janela ]]; then janela=(--janela); fi
    for lado in v27 gl6; do
      "${cmd[@]}" "$pasta/medir.mjs" --lado "$lado" --pistas cima4 --bolinhas 1000 --dpr 1,2 \
        --modos simples,3d --cameras toda --quadros 24 --aquecer 20 --gpuQuadros 0 --trace --semFoto \
        "${janela[@]}" --saida "$saida/$modo-$lado" > "$saida/$modo-$lado.jsonl"
    done
    ;;
  navegador|worker-isolado|diagnostico)
    raiz_web="$saida/web-$ensaio"
    mkdir -p "$raiz_web"/{base,otimizado}
    git archive 0741412 | tar -x -C "$raiz_web/base"
    alvo=40fba21
    if [[ $ensaio == worker-isolado ]]; then alvo=5047756; fi
    if [[ $ensaio == diagnostico ]]; then alvo=628d4e0; fi
    git archive "$alvo" | tar -x -C "$raiz_web/otimizado"
    taskset -c 2 python3 -u -m http.server 0 --bind 127.0.0.1 --directory "$raiz_web" > "$saida/servidor.log" 2>&1 &
    servidor=$!
    porta=
    for ((i = 0; i < 50; i++)); do
      if read -r porta < <(sed -n 's/^Serving HTTP on 127.0.0.1 port \([0-9]*\) .*/\1/p' "$saida/servidor.log"); then break; fi
      sleep .1
    done
    : "${porta:?Servidor da bancada não abriu}"
    url="http://127.0.0.1:$porta"
    if [[ $ensaio == diagnostico ]]; then
      "${cmd[@]}" bancada/diagnostico.mjs "$url/base/" "$url/otimizado/" > "$saida/diagnostico-$modo.jsonl"
      exit
    fi
    read -r -a dprs <<< "${DPRS_AB_WORKER:-1 2}"
    if [[ $ensaio == worker-isolado ]]; then
      export PISTAS_AB_WORKER=cima4 QUANTIDADES_AB_WORKER=1000
      dprs=(1)
    fi
    for dpr in "${dprs[@]}"; do
      "${cmd[@]}" bancada/worker.mjs "$url/base/" "$url/otimizado/" quadros 8 3 "$dpr" \
        > "$saida/$ensaio-dpr$dpr-$modo.jsonl"
    done
    ;;
  queda|queda-raf|queda-perfil)
    arquivo="$saida/$ensaio-$modo-dados.jsonl"
    navegador=lotes
    lados=base,sombra-v27,rampa-v27,candidata
    opcoes=()
    if [[ $ensaio == queda-raf ]]; then
      navegador=raf
      lados=base,candidata
      opcoes=(--vistas segue)
    fi
    if [[ $ensaio == queda-perfil ]]; then
      lados=base,candidata,candidata-canvas-padrao
      opcoes=(--vistas segue --perfilLadrilhos)
    fi
    if [[ -e $arquivo ]]; then
      printf 'Use um diretório novo para a queda: %s já existe.\n' "$arquivo" >&2
      exit 2
    fi
    "${cmd[@]}" bancada/queda/cadencia-sombra.mjs --base 0741412 --candidata 40fba21 \
      --pistas cima4 --bolinhas 1000 --quadros 180 --repeticoes 3 \
      --lados "$lados" --fisica-da-candidata --navegador "$navegador" --saida "$arquivo" "${opcoes[@]}"
    ;;
  cache)
    "${cmd[@]}" bancada/desenho.mjs --base 0741412 --alvo c772c8a --acao preparo --raster gpu \
      --pistas cima1,cima4 --bolinhas 1000 --cameras perto --modos 3d --dpr 1 \
      --quadros 20 --aquecer 5 --repeticoes 3 > "$saida/cache-$modo.jsonl"
    ;;
  atlas)
    "${cmd[@]}" bancada/desenho.mjs --base 0741412 --alvo c772c8a --acao medir --zoom-alternado --raster gpu \
      --pistas cima1,cima4 --bolinhas 1000 --cameras perto --modos 3d --dpr 1 \
      --quadros 20 --aquecer 5 --repeticoes 3 > "$saida/atlas-$modo.jsonl"
    ;;
  gestos)
    git archive c798a46 bancada/camera/{gestos,pagina}.mjs bancada/spike-zoom/medir.mjs | tar -x -C "$saida"
    export GUDE_M3_RAIZ="$raiz"
    medidor="$saida/bancada/spike-zoom/medir.mjs"
    sed -i '
      s@cwd: raiz, maxBuffer@cwd: process.env.GUDE_M3_RAIZ, maxBuffer@
      s@join(raiz, "bancada/pistas-estresse/longa.json")@join(process.env.GUDE_M3_RAIZ, "bancada/pistas-estresse/longa.json")@
      s@join(raiz, rota.slice(1))@join(process.env.GUDE_M3_RAIZ, rota.slice(1))@
      s@cpus !== "16-17"@cpus !== "4-11"@
      s@--enable-features=Vulkan"@--enable-features=Vulkan,VulkanFromANGLE"@
      s@browser = await chromium.launch({ executablePath: join(raiz, "bancada/camera/chromium.sh"), args });@const janela = process.env.GUDE_JANELA === "1";\n  if (janela) args.push("--ozone-platform=x11", "--window-size=2600,1550");\n  browser = await chromium.launch({ executablePath: process.env.CHROMIUM, headless: !janela, args });@
    ' "$medidor"
    "${cmd[@]}" "$medidor" --base 0741412 --candidato c798a46 --repeticoes 3 --pausa-tempos 64 \
      > "$saida/zoom-$modo.jsonl"
    ;;
esac
