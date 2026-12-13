# Reprodução da F107

A pasta de trabalho fica fora do checkout principal. Use as revisões de produto indicadas no relatório, o Git com merge-tree --write-tree, Node 26, Acorn 8.15.0, Python 3, jq, Chromium 159 do Playwright e o ambiente X11 da bancada. Os scripts usam o systemd do usuário, os núcleos da máquina de medição e o arquivo de carga em ~/liderancas.

A partir da branch aud/f107, crie uma pasta temporária com as cópias dos produtos e as referências. As variáveis CODIFICAR, DESENHO e WORKER identificam os três commits do relatório.

```bash
set -euo pipefail
CODIFICAR=342e31427f7d3d320ea381c5fb3977fe7bd552c2
DESENHO=bb34b60e43be5d7045738a10e5315281fad0358d
WORKER=97eb88f477843a942b434c2fd9c52ca579350f21
t=$(mktemp -d /tmp/gude-f107-XXXXXXXX)
mkdir "$t"/evidencias
cp -R bancada/f107/roteiros "$t/"
# A série usa o Git do repositório ao servir os fontes.
git worktree add --detach "$t/aud" HEAD
for par in base:b340a53 anterior:f96512a grade-fina:782cf6a codificar:$CODIFICAR desenho-cache:$DESENHO worker-testar:$WORKER; do
  mkdir "$t/${par%:*}"
  git archive "${par#*:}" | tar xf - -C "$t/${par%:*}"
done
ln -s worker-testar "$t/worker-testar-a4"
bash "$t/roteiros/preparar.sh" "$t"
npm --cache "$t/tmp/npm" install --prefix "$t" --no-save --no-package-lock --ignore-scripts --no-audit --no-fund acorn@8.15.0
git show b14b3d7:fisica.js > "$t/antes.js"
node "$t/refs/bancada/f99a/roteiros/tokens.mjs" "$t/antes.js" "$t/grade-fina/fisica.js"
bash "$t/roteiros/identidade-fisica.sh" "$CODIFICAR" "$DESENHO" "$WORKER"
python3 -I "$t/roteiros/mesclas.py" 4:$CODIFICAR 13:$DESENHO 17:$WORKER
bash "$t/roteiros/lancar.sh" "$t" fisica-grade-fina codigos ganho lru identidade fisica-codificar fisica-worker checkpoint-sync checkpoint-worker
```

Depois que a unidade terminar com sucesso, execute a matriz. O registro em evidencias/etapas.tsv permite retomar perfis completos. Se uma execução divergir, preserve os logs e investigue as variantes antes de repetir. Ao final, rode o verificador.

```bash
bash "$t/roteiros/lancar.sh" "$t" matriz
# Depois que o último perfil terminar
node "$t/roteiros/verificar.mjs" "$t/evidencias"
git worktree remove "$t/aud"
```

O roteiro preparar.sh fixa os commits dos adaptadores. A F85 fornece os seis cortes. A R6b-2 e a F100 preparam o acesso à v2.95 e ao transporte do Worker. A F106 acrescenta o ciclo real de abrir, voltar e reabrir. A F107 reúne os quatro braços por perfil, conservando os controles da base síncrona. O Testar usa o parâmetro worker=1 nos braços desenho-worker e worker-testar-a4. O desenho com Worker combina temporariamente a candidata de desenho com 6ff4580 pela árvore de merge. O Worker é avaliado separadamente sobre o próprio head, tanto ligado quanto desligado.

Cada tomada registra os hashes SHA-256 de RGBA. As comparações internas incluem a câmera passada ao desenho, os cortes e os estados da fita. O verificador também reconstrói o conjunto de hashes permitido por quadro e confere as câmeras gravadas no fluxo e nos cortes. No caso de uma imagem inédita na RTX, o comparador executa 30 tomadas extras da base e prossegue até 300 se ela não aparecer. Para a abertura da Maratona há pelo menos cinco controles de abertura na RTX.
