# Rapier 2D 0.14.0 com leitura em lote

O editor carrega `rapier2d-compat-0.14.0.es.js` diretamente, com o WASM em
base64. A única alteração upstream está em
[`estado-em-lote.patch`](estado-em-lote.patch). A licença é [Apache 2.0](LICENSE).

## Origem e versões

- [`@dimforge/rapier2d-compat` 0.14.0](https://www.npmjs.com/package/@dimforge/rapier2d-compat/v/0.14.0), tag [`v0.14.0`](https://github.com/dimforge/rapier.js/releases/tag/v0.14.0), commit `112f688a019ba556f67b033e135153aabc10be06`. O JS do npm tem o mesmo SHA-256 do JS do editor em `c0bf620`.
- O [`Cargo.lock`](https://github.com/dimforge/rapier.js/blob/v0.14.0/Cargo.lock) fixa `rapier2d 0.22.0`, `parry2d 0.17.0`, `nalgebra 0.33.0` e `wasm-bindgen 0.2.92`. A configuração 2D ativa `enhanced-determinism`, `wasm-bindgen`, `serde-serialize` e `debug-render`. [Configuração da tag](https://raw.githubusercontent.com/dimforge/rapier.js/v0.14.0/rapier2d/Cargo.toml)
- O WASM publicado registra Rust `1.79.0 (129f3b996 2024-06-10)` e wasm-bindgen `0.2.92 (2a4a49362)` na seção `producers`. O Rust usado no Linux inclui LLVM `18.1.7` e o alvo `wasm32-unknown-unknown`.
- O `npm ci` da tag instala wasm-pack `0.12.1`, que baixa o wasm-bindgen da versão do lock. O wasm-pack encontra o `wasm-opt` do pacote npm `1.4.0` (Binaryen `112`) e usa `-O4 --dce`. O bundle usa Node `16.17.0`, npm `8.15.0`, Rollup `3.2.5` e Terser `5.15.1`.

## Recompilar no Linux x86_64

Rode a partir da raiz do editor, em Bash. O caminho de `CARGO_HOME` entra nas
mensagens de erro do WASM. Use o mesmo caminho da medição para conferir o
SHA-256 desta compilação. Os toolchains, caches e `target/` ficam na pasta de
trabalho temporária.

```bash
set -euo pipefail
editor="$PWD"
raiz=/tmp/gude-f1b-ba9c5eb7
mkdir "$raiz"
mkdir "$raiz/node" "$raiz/npm"
curl -fsSL https://registry.npmjs.org/node-linux-x64/-/node-linux-x64-16.17.0.tgz \
  | tar -xz --strip-components=1 -C "$raiz/node"
curl -fsSL https://registry.npmjs.org/npm/-/npm-8.15.0.tgz \
  | tar -xz --strip-components=1 -C "$raiz/npm"
ln -s "$raiz/npm/bin/npm-cli.js" "$raiz/node/bin/npm"
export PATH="$raiz/node/bin:$PATH"
export RUSTUP_HOME="$raiz/rustup" CARGO_HOME="$raiz/cargo" XDG_CACHE_HOME="$raiz/cache"
rustup toolchain install 1.79.0 --profile minimal --target wasm32-unknown-unknown --no-self-update
export RUSTUP_TOOLCHAIN=1.79.0 CARGO_BUILD_JOBS=8

git clone --depth 1 --branch v0.14.0 https://github.com/dimforge/rapier.js.git "$raiz/rapier.js"
cd "$raiz/rapier.js"
test "$(git rev-parse HEAD)" = 112f688a019ba556f67b033e135153aabc10be06
npm ci --cache "$raiz/npm-cache" --no-audit --no-fund
cd rapier-compat
npm ci --cache "$raiz/npm-cache" --no-audit --no-fund

# No surge, registre início e fim dos builds em ~/liderancas/carga.tsv
# sob flock exclusivo de ~/liderancas/carga.tsv.lock.
taskset -c 24-31 nice -n 10 npm run build
git diff --exit-code -- ../Cargo.lock
cp pkg2d/rapier.es.js "$raiz/modulo-recompilado.es.js"
cp pkg2d/rapier_wasm2d_bg.wasm "$raiz/recompilado.wasm"

git -C .. apply --check "$editor/bancada/rapier-build/estado-em-lote.patch"
git -C .. apply "$editor/bancada/rapier-build/estado-em-lote.patch"
taskset -c 24-31 nice -n 10 npm run build-rust-2d
taskset -c 24-31 node "$editor/bancada/rapier-build/ordenar-enums.mjs" wasm-build2d/rapier_wasm2d.js
taskset -c 24-31 nice -n 10 bash -c \
  'npm run build-genjs && npm run build-js && npm run fix-raw-file'
git diff --exit-code -- ../Cargo.lock
{
  printf '%s\n' '/*! Rapier.js 0.14.0 (Dimforge), com leitura em lote para GUDE GUDE. Apache-2.0, ver bancada/rapier-build/LICENSE. */'
  sed '/^\/\/# sourceMappingURL=rapier\.es\.js\.map$/d' pkg2d/rapier.es.js
} > "$raiz/rapier2d-compat-0.14.0.es.js"
sha256sum "$raiz/recompilado.wasm" pkg2d/rapier_wasm2d_bg.wasm "$raiz/rapier2d-compat-0.14.0.es.js"
cmp "$raiz/rapier2d-compat-0.14.0.es.js" "$editor/rapier2d-compat-0.14.0.es.js"
```

O script compat da tag gera 2D e 3D em conjunto. A segunda compilação
reaproveita o 3D gerado na primeira. O wasm-bindgen variou a ordem dos enums
no JS entre duas compilações com o mesmo WASM. `ordenar-enums.mjs` fixa a
ordem usada no bundle conferido para reproduzir também o hash do JS. O
arquivo distribuído tem um aviso de modificação e licença e sai sem
referência ao sourcemap, que fica no build.

A repetição partiu de um `target/` vazio. O SHA-256 do WASM se repetiu e,
depois da ordenação dos enums, `cmp` confirmou igualdade byte a byte do
módulo ES produzido com o arquivo entregue.

## O que foi comparado

Em outro terminal, a partir da raiz do editor com o lote, use Node `26.13.1`
para medir a recompilação pura e o lote contra a mesma referência.

```bash
raiz=/tmp/gude-f1b-ba9c5eb7
mkdir "$raiz/repo-recompilado"
git archive c482f3f | tar -x -C "$raiz/repo-recompilado"
cp "$raiz/modulo-recompilado.es.js" "$raiz/repo-recompilado/rapier2d-compat-0.14.0.es.js"
taskset -c 20 node bancada/conferir.mjs comparar "$raiz/repo-recompilado" bancada/referencia-c0bf620.json
taskset -c 20 node bancada/conferir.mjs comparar . bancada/referencia-c0bf620.json
```

O build sem alterações e o lote passaram com `OK: tudo idêntico ao original`
nas quatro pistas oficiais com 200 e 1000 bolinhas, em 480 resumos e oito
assinaturas cada.
O WASM recompilado manteve a mesma lista de 22 imports e 434 exports do
embutido. O SHA-256 do binário difere. As mensagens de erro do original
contêm caminhos de macOS e as da recompilação, caminhos de Linux. Uma
recompilação com `--remap-path-prefix` para o prefixo do original reduziu
a diferença de 777 para 49 bytes. As seções de funções, elementos, código
e dados continuaram com hashes diferentes.

| WASM | Bytes | SHA-256 |
|---|---:|---|
| Embutido e publicado | 1.069.893 | `17b4bbcbeaea3908df5d4ac39cd287d7e37f2587838ca39ff58a799cc875cfe3` |
| Recompilado da tag | 1.070.670 | `89137b6243383a85da955ca205de8c6d0700d8112c23a79884d565bb5ed88920` |
| Recompilado com caminhos remapeados | 1.069.942 | `6c95b92c8dd53f9c546c6108351cf7d721c6031239dfddc0e36d79175d6635ba` |
| Com leitura em lote | 1.071.126 | `6728eeeaad5196cce04ea052206650f3d1a7b2de3d75eaf2728bac4d39cae85a` |

| Módulo ES | Bytes | SHA-256 |
|---|---:|---|
| Embutido e publicado | 1.545.053 | `88f2c1af8d4d7185c49ce3139129d5da8edbc59217eb1bdbb67791c4f99cb699` |
| Recompilado da tag | 1.546.089 | `0b3ef97c931632b727e04137a78db359d88e3ac7e61be183be4ba18d2e577092` |
| Com leitura em lote | 1.546.991 | `c053b6b5d00aa55a1ffefa4a96a1fbb58240dffd8feeda99f4bb90ba739011cc` |

Para a referência extra, use o `conferir.mjs` de `exp/bancada-v2` com as
pistas de teste e `referencia-c0bf620-extra.json` de `395c6fc`. O teste
executado usa a referência de SHA-256
`803820f2ceee954b3f8fa9d780801e38a2f32ddbd88c846ef0b7dca1da3238ce`.
A recompilação pura e o lote também passaram nos seis cenários extras, com
2.225 resumos, seis assinaturas finais e os contadores de atividade cada.

## Leitura no jogo

`RawRigidBodySet.rbCopiarEstados` recebe os handles em `Float64Array`, que
preserva o `FlatHandle` com índice e geração. Escreve seis `f32` por corpo no
`Float32Array` de saída, na ordem `x`, `y`, ângulo, `vx`, `vy`, `ω`. Esses
são os valores que os getters escalares devolvem. O JS reaproveita os
buffers e preenche os handles vivos na ordem do laço da simulação.
O teste direto dos getters conferiu os seis valores com igualdade exata,
incluindo um handle com geração diferente de zero, um handle repetido,
uma saída com deslocamento e um lote vazio.

A coleta ocorre depois do passo do Rapier e das correções das pás e dos
pedaços. Cada bolinha recebe a posição no mesmo ponto do fluxo original,
inclusive para as consultas de ocupação da boca do cano. O laço reaproveita
`vx` e `vy` na leitura comum depois dos eventos, relendo quando o pino
alterou a velocidade. As próximas bolinhas chegam à sua vez no laço com a
mesma posição e velocidade que tinham na coleta. Módulos sem a exportação
continuam pelos getters.
Se um efeito novo alterar outra bolinha dentro desse laço, a captura em
lote precisa ser revista para que a leitura reflita esse efeito.

Os impulsos seguem pelas chamadas originais. O turbo pode alterar a
velocidade que o atrito de lado lê, e o impulso principal altera a
velocidade que o anti-travamento lê. A reordenação dessas operações fugiria
do escopo desta mudança. Atualizações do Rapier exigem reaplicar o patch,
recompilar o módulo e repetir a conferência.

## Medir na CPU 20

`A` é `c482f3f` e `B` é o editor com o lote. No surge (i9-13980HX), cada caso
usa cinco pares `A/B` intercalados, processo Node `26.13.1` novo a cada rodada
e 20 segundos simulados (1.200 passos). A mediana e a faixa são calculadas
separadamente para os cinco p50 e os cinco p99. As assinaturas de chegada ao
passo 1.200 também são comparadas entre todas as rodadas do caso.

```bash
raiz=/tmp/gude-f1b-ba9c5eb7
mkdir "$raiz/repo-original"
git archive c482f3f | tar -x -C "$raiz/repo-original"
for pista in cima1 cima2 cima3 cima4; do
  for bolinhas in 200 1000; do
    for par in 1 2 3 4 5; do
      taskset -c 20 node bancada/bench.mjs "$raiz/repo-original" "$pista" "$bolinhas" 20
      taskset -c 20 node bancada/bench.mjs . "$pista" "$bolinhas" 20
    done
  done
done
```

Para o perfil, rode o `bench.mjs` com `--cpu-prof` e `--cpu-prof-dir` em um
diretório `prof/` por variante, em `cima4 1000 20`. Execute `top.mjs` a partir
do diretório pai de cada `prof/` para resumir o tempo próprio das funções.

Mediana [mínimo–máximo], em ms/passo, na sessão de 02/12/2026.

| Pista | Bolinhas | p50 A | p50 B | p99 A | p99 B |
|---|---:|---:|---:|---:|---:|
| cima1 | 200 | 1,315 [1,214–1,425] | 1,090 [0,927–1,174] | 17,180 [15,975–24,691] | 14,424 [11,475–15,556] |
| cima1 | 1000 | 7,077 [6,030–8,797] | 5,731 [5,192–5,964] | 42,706 [36,296–49,439] | 40,543 [39,009–47,867] |
| cima2 | 200 | 1,278 [1,176–1,416] | 1,185 [1,030–1,208] | 17,378 [16,315–19,239] | 15,299 [13,482–15,552] |
| cima2 | 1000 | 8,509 [8,027–8,739] | 6,846 [6,237–8,094] | 43,664 [40,426–50,355] | 39,633 [24,843–48,850] |
| cima3 | 200 | 1,263 [1,218–1,422] | 1,164 [1,091–1,246] | 16,655 [15,449–17,685] | 14,623 [12,364–16,101] |
| cima3 | 1000 | 8,313 [7,855–8,527] | 7,369 [6,884–7,705] | 42,777 [39,175–46,721] | 43,723 [43,115–48,453] |
| cima4 | 200 | 2,653 [2,577–3,021] | 2,580 [2,379–2,724] | 14,938 [12,320–18,060] | 16,309 [14,428–16,886] |
| cima4 | 1000 | 14,416 [13,494–15,436] | 13,824 [12,367–14,613] | 47,207 [45,647–60,731] | 41,873 [41,017–48,791] |

O p50 caiu nos oito casos. O p99 subiu em `cima3/1000` e `cima4/200`,
com sobreposição das faixas nos dois casos. As 80 rodadas repetiram a
assinatura correspondente de cada cenário.

Em `cima4/1000`, o perfil de uma execução por variante, com 20 segundos
simulados, mostrou a seguinte parcela de tempo próprio amostrado.

| Trecho | A | B |
|---|---:|---:|
| JS do módulo Rapier, agrupado pela URL do frame | 25,9% | 23,4% |
| `__wrap` | 15,8% | 15,1% |
| `__destroy_into_raw` | 5,4% | 5,7% |
| Coletor de lixo | 1,5% | 1,9% |

O perfil ainda mostra custo relevante das chamadas escalares antes do passo
e na varredura das pás. As execuções com perfil levaram 20,688 s e 21,285 s
de relógio, respectivamente. A tabela A/B acima usa as rodadas sem o profiler.
