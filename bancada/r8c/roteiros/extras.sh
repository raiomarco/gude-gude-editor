set -euo pipefail
t=$1
cd "$t/aud"
dest=$t/ensaio
mkdir -p "$dest"/{editor,editor-dados,checkpoints/{scripts,refs,fontes}}
for a in editor-dados checkpoints; do
  ln -sfn "$t/base" "$dest/$a/c"
  ln -sfn "$t/opt" "$dest/$a/d"
done
ln -sfn "$t/base" "$dest/checkpoints/fontes/a"
ln -sfn "$t/aud/bancada" "$dest/checkpoints/refs/bancada"
ln -sfn "$t/aud/bancada" "$dest/editor-dados/bancada"
for a in editor.mjs perfil.mjs;do git show "5093620:bancada/f94/roteiros/editor/$a" > "$dest/editor/$a"; done
for a in perfil.mjs pistas.mjs;do git show "c7fc845:bancada/f91-checkpoint-grades/rtx/janela/roteiros/$a" > "$dest/checkpoints/scripts/$a"; done
for a in navegador.sh chromium.sh;do git show "885435e:bancada/r6c/roteiros/$a" | sed 's/gude-r6c/gude-r8c/g;s/b340a53/d0b95ec/g' > "$dest/$a";done
chmod +x "$dest/chromium.sh"
ln -sfn "$dest/chromium.sh" "$dest/checkpoints/scripts/chromium.sh"
ln -sfn "$dest/chromium.sh" "$dest/editor/chromium.sh"
git show 885435e:bancada/r6c/roteiros/extras/browser-checkpoints.mjs > "$dest/checkpoints/scripts/browser-f94.mjs"
git show 885435e:bancada/r6c/roteiros/extras/pagina-checkpoints.mjs > "$dest/checkpoints/scripts/pagina.mjs"
cp "$t/opt.sha" "$dest/candidata.sha"
python3 -I "$t/r/extras.py" "$dest"
