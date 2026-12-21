set -euo pipefail
cd "$t/bancada/f138"
sed '/^async function rodarImagem()/,$d
s@/index.html`@/index.html?worker=${lado==="B" ? worker : 0}`@
/if (nome === "editor.js")/a\    if (nome === "externo.js") corpo = corpo.toString()+"\\nwindow.bTeste={aoTestar,quadro};";
s@join(audRaiz, "bancada/f138/chromium.sh")@process.env.R5_LAUNCHER@
' provar.mjs > matriz.mjs
cat "$a/matriz.mjs" >> matriz.mjs
export R5_LAUNCHER=$v/r5/navegador.sh R5_TMP=$v/tmp R5_CHROMIUM=$t/chrome-linux64/chrome
export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json
for versao in ${VERSOES:-recorte vinte}; do
 export R5_SCOPE=gude-f131b-chrome-$$
 xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 8-15 node matriz.mjs imagem "$t/base" "$t/$versao" >> "$a/dados/$versao.jsonl"
done
