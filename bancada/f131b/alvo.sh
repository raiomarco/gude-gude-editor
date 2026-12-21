set -eu
mkdir -p "$t/b/fb"; cp -r "$v/f/." "$t/b/fb"
sed '/^cd .*aud/d;/repinturas.mjs/d;s@gude-f131-@gude-f131b-@g;s@^export PAGINAS@export RGBA="$a/dados"\nexport PAGINAS@;s@"$t/f/\$programa.mjs"@"$t/../b/fb/provar.mjs"@' "$v/r/perfil.sh" > "$t/b/perfil.sh"
cd "$t/b/fb"
sed -i 's/"bancada-2.9"/"origin\/bancada-2.9"/;s/id !== "base"/id === "treze"/;s/const copias = {/const copias = { local:alvos.treze, /;s/porteira ? 3 : normal ? caso.queda ? 90 : 75 : 93/10/;s/porteira ? 0 : normal ? caso.queda ? 4 : 0 : 6/0/;/emitir({ tipo: "fita"/,+2d' provar.mjs
sed -i '/await quadro("segue a frente da corrida"/a\    if(quadros.length===10)return {quadros,cortes,abertura:f69.rgbaAbertura,cameraAbertura:f69.cameraAbertura,camerasPintadas};' pagina-f85.mjs
cp "$a/trios.mjs" comparar-imagem.mjs
cd "$OLDPWD"
export ALVOS=treze CANHOES_SO=1 TAMANHOS=1280x720
bash "$t/b/perfil.sh" "$v" f73 rtx 1 2 1 queda >> "$a/dados/alvo.jsonl"
