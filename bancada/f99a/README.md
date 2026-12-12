# F99a · comentários dos portes da v2.95

Cada porte tem um commit sobre `b340a53`, com os comentários de 12/12 já incorporados. Os nomes locais foram mantidos.

- [SHAs dos portes e da base](evidencias/refs.tsv)
- [Diff stat contra a base e contra o porte anterior](evidencias/diff-stat.txt)
- [Tokens e árvores sintáticas](evidencias/tokens.tsv) e [checagem de sintaxe](evidencias/sintaxe.txt)
- [Contagem por bateria de física](evidencias/fisica.tsv) e logs de [codificar](evidencias/fisica-codificar.log), [grade fina](evidencias/fisica-grade-fina.log) e [preparar pista](evidencias/fisica-preparar-pista.log)
- [50 códigos iguais em 9.684 bytes e leitura igual de três códigos legados](evidencias/codigos.jsonl)

O Acorn 8.15.0 comparou o tipo e o texto de cada token, sem comentários. Também comparou as árvores sintáticas sem as posições no arquivo. As duas comparações deram igualdade nos três arquivos. A igualdade dos tokens dispensou a rodada de imagem e o registro de carga da R5.

A física usou as seis referências de `origin/bancada-2.95` em `6b8e269178c0d11cf5f60b6f604ec5ffe0d4e9a0`. As cinco primeiras têm 44 casos ao todo. A referência `-v295` tem seis sondas para bumper espelho, portal em S, parede em pedaços e CCD.

A prova de códigos usa os mesmos casos da R6b-1. Gera códigos na v2.95 e no porte novo a partir de cinco pistas, dois valores de `jogo` e cinco modos de escrita. Compara os bytes UTF-8 e a leitura dos códigos de cada par. Os 53 registros de caso e leitura também foram conferidos com `origin/aud/r6b1` em `5a25273`.

## Como repetir a partir de `aud/f99a`

```bash
set -euo pipefail
raiz=$(mktemp -d /tmp/gude-f99a-XXXXXXXX)
cp bancada/f99a/roteiros/*.mjs "$raiz/"
npm --cache "$raiz/npm-cache" install --prefix "$raiz" --no-save \
  --no-package-lock --ignore-scripts --no-audit --no-fund acorn@8.15.0

mkdir -p "$raiz"/{base,bancada295,anteriores}
git archive b340a53 | tar -xf - -C "$raiz/base"
git archive 6b8e269178c0d11cf5f60b6f604ec5ffe0d4e9a0 bancada | tar -xf - -C "$raiz/bancada295"

tail -n +2 bancada/f99a/evidencias/refs.tsv |
while IFS=$'\t' read -r ramo base anterior novo arquivo; do
  nome=${ramo#v295/}
  nome=${nome%-2}
  test "$(git rev-parse "$novo^")" = "$base"
  mkdir -p "$raiz/$nome" "$raiz/anteriores/$nome"
  git archive "$novo" | tar -xf - -C "$raiz/$nome"
  git show "$anterior:$arquivo" > "$raiz/anteriores/$nome/$arquivo"
  node "$raiz/tokens.mjs" "$raiz/anteriores/$nome/$arquivo" "$raiz/$nome/$arquivo"
  node --check "$raiz/anteriores/$nome/$arquivo"
  node --check "$raiz/$nome/$arquivo"
  for sufixo in '' -extra -estresse -queda -botao-e-porta -v295; do
    node --no-warnings "$raiz/bancada295/bancada/conferir.mjs" comparar "$raiz/$nome" \
      "$raiz/bancada295/bancada/referencia-b340a53$sufixo.json"
  done
done

node "$raiz/codigos.mjs" "$raiz"
```
