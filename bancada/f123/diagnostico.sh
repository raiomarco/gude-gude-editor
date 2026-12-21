source a/perfil.sh
p=sw
trap 'cp a/worker/sombras.js cand/sombras.js' EXIT
cp a/diagnostico.mjs cand/diagnostico.js
sed 's/new OffscreenCanvas(1, 1)/(self.destino || new OffscreenCanvas(1, 1))/' a/worker/sombras.js >cand/sombras.js
rodar a/origem.mjs base sw cima1 |tee -a /dev/stderr|tail -1 > dados/origem.json
