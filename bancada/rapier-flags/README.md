# F41 — flags de compilação do Rapier 0.14

O rascunho local `pr/rapier-otimizado` (`8e1dbe2`) usa
`nontrapping-fptoint`. Em Funis com 1.000 bolinhas, o ganho mediano foi
de 9,5% na `otimizado-2.7` e 10,0% na v2.7 pura. As duas bases
passaram nos 43 casos de física.

## De onde veio o WASM

O blob embutido na v2.7 (`0741412`) e na `otimizado-2.7` (`96ccda2`) é igual ao do pacote npm `@dimforge/rapier2d-compat@0.14.0`, tanto ao WASM avulso como ao embutido no JS. A tag corresponde ao commit `112f688a019ba556f67b033e135153aabc10be06`. O lock fixa Rapier 2D 0.22.0, Parry 2D 0.17.0, nalgebra 0.33.0 e wasm-bindgen 0.2.92. O Rapier 2D ativa `enhanced-determinism`, `wasm-bindgen`, `serde-serialize` e `debug-render`. [Pacote npm](https://www.npmjs.com/package/@dimforge/rapier2d-compat/v/0.14.0) · [Cargo.lock](https://github.com/dimforge/rapier.js/blob/v0.14.0/Cargo.lock) · [Manifesto 2D](https://github.com/dimforge/rapier.js/blob/v0.14.0/rapier2d/Cargo.toml)

O release do Cargo usa `opt-level=3` por padrão. O manifesto fixa `debug=false` e `codegen-units=1`, com LTO entre crates desligado. No Rust 1.79, `wasm32-unknown-unknown` já usa `panic=abort` no alvo. O wasm-pack 0.12.1 chama o wasm-bindgen com `--target web --typescript` e depois `wasm-opt -O4 --dce`. O npm do workspace fixa Binaryen 112, e o download automático do wasm-pack trouxe Binaryen 111 neste ensaio. Os dois produziram o mesmo binário local, então o blob publicado não permite distinguir essas duas versões do Binaryen. [Perfil da tag](https://github.com/dimforge/rapier.js/blob/v0.14.0/Cargo.toml) · [Padrões do Cargo](https://doc.rust-lang.org/cargo/reference/profiles.html#release) · [Alvo Rust 1.79](https://github.com/rust-lang/rust/blob/1.79.0/compiler/rustc_target/src/spec/base/wasm.rs) · [Pós-processamento do wasm-pack](https://github.com/rustwasm/wasm-pack/blob/v0.12.1/src/wasm_opt.rs)

A seção `producers` identifica Rust `1.79.0 (129f3b996 2024-06-10)` e wasm-bindgen `0.2.92 (2a4a49362)`. A seção `target_features` lista `mutable-globals` e `sign-ext`. O WABT contou 1.804 `global.set` e 29 extensões de sinal. O binário tem 1.547 funções definidas, 22 imports e 434 exports. Os caminhos de erro da publicação são do macOS. A recompilação de controle no surge tem os mesmos imports, exports e assinaturas WASM, com mais 489 bytes. A receita manual e o fluxo do wasm-pack coincidiram byte a byte no Linux. Explicitar `opt-level=3` e `codegen-units=1` em builds separados produziu o mesmo SHA-256 do controle recompilado. Esses dois casos usam as mesmas provas e medições.

## O que muda em cada build

| Opção | Efeito e relação com a física |
|---|---|
| `opt-level=3` e `codegen-units=1` | São os valores do controle recompilado. A primeira opção seleciona o nível de otimização escalar. A segunda dá ao LLVM uma unidade por crate, sem alterar a semântica das operações de ponto flutuante. |
| `lto="fat"` | O LLVM pode incorporar código e remover chamadas entre crates. A aritmética escalar mantém as mesmas regras de arredondamento. |
| `panic="abort"` | Explicita o comportamento do alvo Rust em caso de pânico. O caminho normal do passo usa a mesma aritmética. |
| Binaryen `-O3/-O4 --dce`, com e sem `--converge` | O nível muda a sequência de passes. `--converge` repete a otimização enquanto o tamanho diminui. Os passes rodam sem `--fast-math`, mantendo as regras de ponto flutuante do WASM. |
| `bulk-memory` | Permite copiar ou preencher memória em bloco. A troca ocorre na movimentação de bytes. |
| `nontrapping-fptoint` | Usa conversões saturantes para os casts que já têm essa semântica no Rust, inclusive NaN virando zero e valores fora do intervalo chegando a um limite. Isso muda a instrução de conversão para inteiro e mantém o resultado do cast. |
| `sign-ext` e `mutable-globals` | Extensão de sinal de inteiros e atualização de globais usadas, por exemplo, no ponteiro de pilha. Ambos já habilitados no oficial e explicitados no build `features`, junto de `bulk-memory` e `nontrapping-fptoint`. |

Os builds mantêm o código-fonte, o lock e `enhanced-determinism`. Nenhum habilita SIMD, relaxed SIMD, fast-math, contração em FMA ou reassociação de somas. A validação do WABT foi feita com SIMD desabilitado. A prova do jogo cobre a trajetória observável e os contadores nos cenários da F39. [Binaryen 112](https://github.com/WebAssembly/binaryen/blob/version_112/src/passes/pass.cpp) · [Conversões saturantes do WebAssembly](https://github.com/WebAssembly/nontrapping-float-to-int-conversions/blob/master/proposals/nontrapping-float-to-int-conversion/Overview.md) · [Casts numéricos em Rust](https://doc.rust-lang.org/reference/expressions/operator-expr.html#numeric-cast)

O build `bulk` emitiu 265 `memory.copy` e 121 `memory.fill`. O build
`nontrap` emitiu 31 conversões `trunc_sat`, e `features` combina os dois
conjuntos. A lista de imports e exports e os tipos das funções coincidiram
nos 12 binários, contando os dois controles duplicados. [Inspeção e SHA-256](binarios.jsonl)

## Como a bancada foi rodada

Em 05/12/2026 no surge (Core i9-13980HX), Node 26.13.1 e V8 14.6.202.34, com o código de `96ccda2` e só o base64 trocado por variante. O controle A/A usa o blob publicado nos dois processos. Cada A/B tem cinco tomadas de 600 passos por pista, sempre com 1.000 bolinhas, passo fixo de 1/60 s e processo novo. A e AA abrem e fecham cada bloco de até quatro variantes. A pista e a posição das variantes giram entre as rodadas. A unidade systemd fixa a CPU E 18, sem SMT. A ocupação da CPU nos 250 ms antes da tomada vem de `/proc/stat` e é registrada mesmo acima de 30%.

A tabela usa a mediana das cinco médias em ms/passo. O `bench.mjs` cronometra depois da criação da pista e das bolinhas. O ganho pareado é a mediana de `100 × (1 − B / média(A, AA))`. A/A usa a mediana e o máximo de `abs(100 × (AA/A − 1))`. As tomadas usam a assinatura rápida da F39 (`b84dcec1`, `872cf73c` e `71a79a48`). A prova independente usa o conferidor, a semente `123456789` e os mesmos quatro arquivos `referencia-d2f2987*.json` da F39, com 8 casos oficiais, 9 extras, 10 de estresse e 16 de queda. Ela compara os checkpoints intermediários, a assinatura final, os contadores e os registros da queda. Os grupos rodam nas CPUs 20–23 com `nice`.

## Resultados na otimizado-2.7

Cada célula mostra ms/passo e, entre parênteses, o ganho mediano contra
os controles do mesmo bloco. A linha do publicado agrega 40 tomadas por
pista. As demais linhas mostram cinco tomadas por pista, com os dois
controles de compilação explícitos repetindo o binário da recompilação.

| Variante | Prova | Maratona | Grande Prêmio | Funis |
| --- | --- | --- | --- | --- |
| Publicado (A/AA) | 43/43 | 10,549 | 8,479 | 10,629 |
| Recompilado, `-O4 --dce` | 43/43 | 11,834 (+4,4%) | 9,912 (−4,6%) | 12,069 (+2,9%) |
| `opt-level=3` explícito | 43/43 | 11,834 (+4,4%) | 9,912 (−4,6%) | 12,069 (+2,9%) |
| `codegen-units=1` explícito | 43/43 | 11,834 (+4,4%) | 9,912 (−4,6%) | 12,069 (+2,9%) |
| `-O3 --dce` | 43/43 | 13,472 (+1,1%) | 10,425 (−8,0%) | 11,929 (−7,0%) |
| `-O3 --dce --converge` | 43/43 | 9,687 (+9,1%) | 9,899 (+8,9%) | 10,025 (+7,4%) |
| `-O4 --dce --converge` | 43/43 | 10,503 (+1,5%) | 8,547 (+7,4%) | 11,570 (+4,1%) |
| `panic=abort` | 43/43 | 11,918 (−0,4%) | 8,562 (+7,1%) | 10,704 (+1,0%) |
| `lto=fat` | 43/43 | 9,013 (−3,5%) | 8,095 (−5,7%) | 9,708 (+6,0%) |
| `bulk-memory` | 43/43 | 9,625 (−1,1%) | 6,994 (+4,0%) | 10,301 (+17,6%) |
| `nontrapping-fptoint` | 43/43 | 10,758 (−7,5%) | 7,306 (+7,2%) | 8,962 (+9,5%) |
| As quatro features WASM | 43/43 | 9,239 (−6,8%) | 7,297 (+3,1%) | 10,160 (+3,2%) |

A/A em diferenças percentuais absolutas (mediana / máximo). O controle
dedicado faz tomadas consecutivas. Nos demais blocos a segunda tomada do
publicado vem depois dos candidatos.

| Série A/A | Maratona | Grande Prêmio | Funis |
| --- | --- | --- | --- |
| aa.jsonl | 10,4% / 25,0% | 5,5% / 8,7% | 2,9% / 9,7% |
| tomadas-1.jsonl | 7,3% / 16,7% | 5,4% / 38,8% | 6,1% / 18,1% |
| tomadas-2.jsonl | 7,9% / 35,0% | 18,5% / 49,3% | 8,5% / 37,7% |
| tomadas-3.jsonl | 6,3% / 22,5% | 4,0% / 24,4% | 5,5% / 17,6% |
| Total | 7,2% / 35,0% | 7,8% / 49,3% | 5,5% / 37,7% |

Houve 65 amostras com mais de 30% de ocupação prévia da CPU entre as 255
tomadas da matriz e do A/A dedicado. Todas as tomadas entraram nos cálculos.
Para indicar candidato à repetição, comparei o ganho mediano com o A/A
mediano da mesma série e procurei pelo menos quatro pares favoráveis em
uma pista. A repetição na v2.7 pura serve para distinguir um ganho
reproduzível de um resultado da carga compartilhada.

[Controle A/A](aa.jsonl) · [Série 1](tomadas-1.jsonl) ·
[Série 2](tomadas-2.jsonl) · [Série 3](tomadas-3.jsonl) ·
[Resumidor](resumir.mjs) · [Conferência de física](provar.mjs)

## Repetição com a v2.7 pura

O candidato `-O3 --dce --converge` passou 43/43 na `otimizado-2.7` e
ganhou em quatro de cinco pares na Maratona, com mediana de 9,1% e A/A de
7,9%. Em Funis, ganhou nos cinco pares, com mediana de 7,4% e A/A de 8,5%.
Por isso ele foi testado outra vez sobre `0741412`, trocando só o base64.

| Pista | A / AA (ms/passo) | Candidato (ms/passo) | Ganho pareado | A/A mediano / máximo |
|---|---:|---:|---:|---:|
| Maratona | 13,398 / 14,555 | 12,968 | +7,2% | 10,2% / 19,3% |
| Grande Prêmio | 10,215 / 11,440 | 13,316 | −15,3% | 13,8% / 28,0% |
| Funis | 13,056 / 15,193 | 12,952 | +8,3% | 16,4% / 29,7% |

Os ganhos da Maratona e de Funis ficaram dentro do A/A da repetição.
O Grande Prêmio ficou mais lento nos cinco pares. O candidato foi
descartado para o rascunho. Na mesma base, ele também passou nos 43 casos. [45 tomadas na v2.7](tomadas-v27.jsonl) · [Prova na v2.7](provas-v27.jsonl)

No terceiro painel, `bulk-memory` ganhou em quatro pares de Funis (mediana de 17,6%, A/A de 5,5%). `nontrapping-fptoint` ganhou em quatro pares tanto de Funis (9,5%, A/A de 5,5%) como do Grande Prêmio (7,2%, A/A de 4,0%). Os dois foram incluídos em um mesmo painel de confirmação sobre `0741412`. [Tomadas do piloto de confirmação](tomadas-v27-piloto.jsonl)

| Pista | A / AA (ms/passo) | `nontrap` (ms/passo · ganho) | `bulk` (ms/passo · ganho) | A/A mediano / máximo |
|---|---:|---:|---:|---:|
| Maratona | 11,715 / 13,766 | 15,585 · −7,5% | 11,598 · +12,3% | 17,5% / 30,2% |
| Grande Prêmio | 11,051 / 11,916 | 11,016 · +0,0% | 13,703 · −12,5% | 10,3% / 62,7% |
| Funis | 15,339 / 15,324 | 13,068 · +10,0% | 15,332 · +13,3% | 5,4% / 24,2% |

Na v2.7 pura, `nontrap` ganhou nos cinco pares de Funis. Em Maratona, a
piora mediana de 7,5% apareceu nas duas bases, com três pares negativos
em cada uma. O A/A foi de 6,3% na série da otimizada e 17,5% na v2.7.
O Grande Prêmio ficou em +0,004% na v2.7, dentro do A/A de 10,3%.
`bulk` ganhou três pares em Funis e perdeu quatro no Grande Prêmio,
onde a piora mediana de 12,5% passou o A/A de 10,3%. A confirmação
registrou ocupação acima de 30% antes de 35 das 60 tomadas.
[Painel na v2.7 pura](tomadas-v27-features.jsonl)

`nontrap` e `bulk` passaram em 43/43 sobre a v2.7 pura e repetiram os
mesmos SHA-256 em uma segunda compilação. O commit
`8e1dbe2886a96a301350810561d86a5589e3ace8` tem pai `0741412` e
altera só o bloco base64 de `rapier2d-compat-0.14.0.es.js`. Autor e
committer são Marco Antonio Leal Lobão <marco.lobao@raio.tech>. O
binário tem SHA-256
`2107a025f101447d02f67cd83c1f71d3a1baec314b34235c37bcf27233224e71`.
[Prova de nontrap na v2.7](provas-v27-nontrap.jsonl) ·
[Prova de bulk na v2.7](provas-v27-bulk.jsonl)

## Reproduzir

A partir da raiz do editor, em Bash. O caminho da raiz temporária entra nas mensagens de erro do WASM. Use o caminho da tomada, `/tmp/gude-f41.SvdmEq`, para tentar repetir os SHA-256. O build baixa ferramentas e dependências de Rapier.js, npm e crates.io.

```bash
set -euo pipefail
raiz=$(mktemp -d /tmp/gude-f41.XXXXXX)
mkdir "$raiz/node" "$raiz/npm"
curl -fsSL https://registry.npmjs.org/node-linux-x64/-/node-linux-x64-16.17.0.tgz \
  | tar -xz --strip-components=1 -C "$raiz/node"
curl -fsSL https://registry.npmjs.org/npm/-/npm-8.15.0.tgz \
  | tar -xz --strip-components=1 -C "$raiz/npm"
ln -s "$raiz/npm/bin/npm-cli.js" "$raiz/node/bin/npm"
RUSTUP_HOME="$raiz/rustup" CARGO_HOME="$raiz/cargo" \
  rustup toolchain install 1.79.0 --profile minimal --target wasm32-unknown-unknown --no-self-update
git clone -b v0.14.0 --depth 1 https://github.com/dimforge/rapier.js.git "$raiz/rapier.js"
PATH="$raiz/node/bin:$PATH" npm --prefix "$raiz/rapier.js" ci \
  --cache "$raiz/npm-cache" --no-audit --no-fund
taskset -c 20-23 nice -n 10 bash bancada/rapier-flags/compilar.sh "$raiz"
```

Para selecionar só um build, passe seu nome depois de `"$raiz"` no último comando. A receita valida que `recompilado` coincide com o fluxo da tag. Para inspecionar o WASM original e os resultados, use WABT 1.0.37 com `wasm-objdump -x`, `wasm-opcodecnt` e `wasm-validate --disable-simd`.

Para reproduzir a primeira série, extraia o editor de `96ccda2` e troque o
base64 só nas cópias de teste. Use o lock de `~/liderancas/carga.tsv.lock` para
registrar os builds, as provas e as medições no surge.

```bash
editor="$PWD"
arvores="$raiz/arvores"
mkdir -p "$arvores/A"
git archive 96ccda2 | tar -x -C "$arvores/A"
for nome in recompilado O3; do
  mkdir "$arvores/$nome"
  cp "$arvores/A/"*.js "$arvores/$nome/"
  node bancada/rapier-flags/embutir.mjs \
    "$arvores/A/rapier2d-compat-0.14.0.es.js" "$raiz/wasm/$nome.wasm" \
    "$arvores/$nome/rapier2d-compat-0.14.0.es.js"
done

systemd-run --user --unit=gude-f41-provas-repeticao --collect \
  -p CPUAffinity=20 -p Nice=10 -p WorkingDirectory="$editor" \
  node bancada/rapier-flags/provar.mjs "$arvores" "$raiz/provas-repeticao.jsonl" A recompilado O3
systemd-run --user --unit=gude-f41-medicao-repeticao --collect \
  -p CPUAffinity=18 -p WorkingDirectory="$editor" \
  node bancada/rapier-flags/medir.mjs "$arvores" "$raiz/tomadas-repeticao.jsonl" recompilado O3
node bancada/rapier-flags/resumir.mjs "$raiz/tomadas-repeticao.jsonl"
```

Sem nomes de variantes, `medir.mjs` roda só A/A. Use um JSONL vazio para
cada repetição. O resumidor lê a série quando as 60 tomadas dessa rodada
estiverem gravadas.
