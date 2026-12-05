#!/usr/bin/env bash
# Requer o checkout e a toolchain fixados no README. A saída fica em RAIZ/wasm.
set -euo pipefail
raiz=$(realpath -- "${1:?Informe a raiz temporária}")
shift
if (( $# == 0 )); then
  set -- recompilado O3 O3-converge O4-converge abort fat bulk nontrap features opt3 cgu1
fi
export CARGO_HOME="$raiz/cargo" RUSTUP_HOME="$raiz/rustup"
export XDG_CACHE_HOME="$raiz/cache" CARGO_TARGET_DIR="$raiz/rapier.js/target"
export RUSTUP_TOOLCHAIN=1.79.0 CARGO_BUILD_JOBS=4
cd "$raiz/rapier.js"
test "$(git rev-parse HEAD)" = 112f688a019ba556f67b033e135153aabc10be06
export PATH="$raiz/node/bin:$PWD/node_modules/.bin:$PATH"
unset RUSTFLAGS CARGO_ENCODED_RUSTFLAGS
test "$(wasm-opt --version | head -1)" = 'wasm-opt version 112 (version_112)'
mkdir -p "$raiz/wasm" "$raiz/bindgen"

# Use wasm-pack para obter o bindgen exato do Cargo.lock e conferir o fluxo da tag.
if [[ ! -f "$raiz/tag/rapier_wasm2d_bg.wasm" ]]; then
  wasm-pack build --release --target web --out-dir "$raiz/tag" rapier2d
fi
bindgen=$(find "$XDG_CACHE_HOME" -type f -name wasm-bindgen -print -quit)
test "$("$bindgen" --version)" = 'wasm-bindgen 0.2.92 (2a4a49362)'

gerar() {
  local nome=$1
  shift
  cargo build --locked --release --target wasm32-unknown-unknown -p dimforge_rapier2d "$@"
  "$bindgen" "$CARGO_TARGET_DIR/wasm32-unknown-unknown/release/rapier_wasm2d.wasm" \
    --out-dir "$raiz/bindgen/$nome" --typescript --target web
}

gerar base
for nome in "$@"; do
  entrada=base
  flags=(-O4 --dce)
  case "$nome" in
    recompilado) ;;
    opt3)
      entrada=opt3
      CARGO_PROFILE_RELEASE_OPT_LEVEL=3 gerar "$entrada"
      ;;
    cgu1)
      entrada=cgu1
      CARGO_PROFILE_RELEASE_CODEGEN_UNITS=1 gerar "$entrada"
      ;;
    O3) flags=(-O3 --dce) ;;
    O3-converge) flags=(-O3 --dce --converge) ;;
    O4-converge) flags+=(--converge) ;;
    abort)
      entrada=abort
      CARGO_PROFILE_RELEASE_PANIC=abort gerar "$entrada"
      ;;
    fat)
      entrada=fat
      CARGO_PROFILE_RELEASE_LTO=fat gerar "$entrada"
      ;;
    bulk)
      entrada=bulk
      RUSTFLAGS='-C target-feature=+bulk-memory' gerar "$entrada"
      flags+=(--enable-bulk-memory)
      ;;
    nontrap)
      entrada=nontrap
      RUSTFLAGS='-C target-feature=+nontrapping-fptoint' gerar "$entrada"
      flags+=(--enable-nontrapping-float-to-int)
      ;;
    features)
      entrada=features
      RUSTFLAGS='-C target-feature=+bulk-memory,+nontrapping-fptoint,+sign-ext,+mutable-globals' gerar "$entrada"
      flags+=(--enable-bulk-memory --enable-nontrapping-float-to-int --enable-sign-ext --enable-mutable-globals)
      ;;
    *) printf 'Variante inválida: %s\n' "$nome" >&2; exit 1 ;;
  esac
  tmp="$raiz/wasm/$nome.parcial"
  wasm-opt "$raiz/bindgen/$entrada/rapier_wasm2d_bg.wasm" -o "$tmp" "${flags[@]}"
  if [[ $nome == recompilado ]]; then
    cmp "$tmp" "$raiz/tag/rapier_wasm2d_bg.wasm"
  fi
  mv "$tmp" "$raiz/wasm/$nome.wasm"
  sha256sum "$raiz/wasm/$nome.wasm"
done
git diff --exit-code -- Cargo.lock
