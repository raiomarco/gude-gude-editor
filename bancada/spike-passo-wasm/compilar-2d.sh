#!/usr/bin/bash
# Use o clone e a toolchain isolada da receita F1b, após o npm ci.
set -euo pipefail
spike=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
rapier=$(realpath -- "${1:?Informe o caminho do clone temporário do Rapier}")
saida=$(realpath -- "${2:?Informe o caminho do módulo ES de saída}")
cd "$rapier"
test "$(git rev-parse HEAD)" = 112f688a019ba556f67b033e135153aabc10be06

mod=src/dynamics/mod.rs
if ! rg -q '^mod passo_das_forcas;$' "$mod"; then
  printf '\n#[cfg(feature = "dim2")]\nmod passo_das_forcas;\n' >> "$mod"
fi
cp "$spike/passo_das_forcas.rs" src/dynamics/
# Usa a mesma configuração da F1b, sem regenerar o pacote 3D.
compat="$rapier/compat-spike"
mkdir -p "$compat"
cp -a rapier-compat/{src2d,rollup.config.js,tsconfig.common.json,tsconfig.pkg2d.json,gen_src.sh} "$compat"
ln -sfn ../rapier-compat/node_modules "$compat/node_modules"
sed -i 's/\[config("2d"), config("3d")\]/[config("2d")]/' "$compat/rollup.config.js"
sed -i '/^gen_js "3d"$/d; /find gen3d\//d; /wasm-build3d/d; /sed -i.bak.*pkg3d/d; /find pkg3d/d' "$compat/gen_src.sh"

cd "$compat"
../node_modules/.bin/wasm-pack build --target web --out-dir ../compat-spike/wasm-build2d ../rapier2d
sh gen_src.sh
node "$spike/colar.mjs" "$compat"
./node_modules/.bin/rollup --config rollup.config.js --bundleConfigAsCjs
git diff --exit-code -- ../Cargo.lock
{
  printf '%s\n' '/*! Rapier.js 0.14.0 (Dimforge), com forças em lote para GUDE GUDE. Apache-2.0, ver bancada/spike-passo-wasm/LICENSE. */'
  sed '/^\/\/# sourceMappingURL=rapier\.es\.js\.map$/d' pkg2d/rapier.es.js
} > "$saida"
sha256sum pkg2d/rapier_wasm2d_bg.wasm "$saida"
