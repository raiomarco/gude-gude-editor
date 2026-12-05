#!/usr/bin/bash
# Rode com a toolchain e o checkout da receita F1b. Use um CARGO_HOME próprio.
set -euo pipefail
spike=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
rapier=$(realpath -- "${1:?Informe o clone temporário do Rapier.js v0.14.0}")
saida=$(realpath -m -- "${2:?Informe o destino do módulo WASM}")
: "${CARGO_HOME:?Aponte CARGO_HOME para o cache temporário da bancada}"
cd "$rapier"
test "$(git rev-parse HEAD)" = 112f688a019ba556f67b033e135153aabc10be06
test "$(rustc --version | cut -d ' ' -f2)" = 1.79.0
cargo fetch --locked --target wasm32-unknown-unknown

fontes=("$CARGO_HOME"/registry/src/*/rapier2d-0.22.0)
test "${#fontes[@]}" -eq 1
libs=${fontes[0]}
sed -i 's/\r$//' "$libs/src/geometry/narrow_phase.rs" "$libs/src/geometry/contact_pair.rs" "$libs/src/data/graph.rs"
patch --forward --fuzz=0 -d "$libs" -p1 < "$spike/rapier.patch"
# O Cargo considera imutáveis as fontes do registry.
cargo clean --release --target wasm32-unknown-unknown -p rapier2d
./node_modules/.bin/wasm-pack build --target web --out-dir "$saida" rapier2d
git diff --exit-code -- Cargo.lock
sha256sum "$saida/rapier_wasm2d_bg.wasm"
