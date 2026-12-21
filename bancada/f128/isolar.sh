set -eu
v=$PWD/visual
export ALVOS=antes TAMANHOS=1280x720
cp -rL "$v/f" "$v/sonda"
sed 's@\$t/f/@$t/sonda/@g' "$v/r/perfil.sh" > "$v/r/sonda.sh"
sed -i '/corpo = instrumentar/i\          if(arquivo==="desenho.js" && id==="antes") corpo=corpo.toString().replace("function pintarLadrilho(d, k, i, j, dpr) {","$& if(k===-8 && i===-1 && j===0){const c=document.createElement(\\"canvas\\");c.width=c.height=520;c.getContext(\\"2d\\",{willReadFrequently:true});(d.telasLivres??=[]).push(c);}");' "$v/sonda/provar.mjs"
sed -i 's/await serie(3,300);/\/\/ Apenas diagnóstico, sem aprovação./' "$v/sonda/comparar-imagem.mjs"
bash "$v/r/sonda.sh" "$v" f73 rtx 1 9 0 '^cima4-normal-' >dados/sonda.jsonl || [[ $? == 1 ]]
