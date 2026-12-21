set -euo pipefail
cp "$a/editor.mjs" "$v/r5/f131.mjs"
sed -i '1i import {provarEditor} from "./f131.mjs";
 /{ cena: "arena", nomes: editor, custo },/a\  { cena: "choques", nomes: editor, custo },
 /if (cena === "arena") { const q=/i\    if (cena === "choques") { const q=await pagina.evaluate(provarEditor,JSON.parse(readFileSync(process.env.CANHOES))); assert.deepEqual(erros,[]);anotar({tipo:"gestos",id,estados:q.map(({rgba,...x})=>x)});return q; }
' "$v/r5/provar.mjs"
sed -i 's/const pistasDaProva = \[/const pistasDaProva = process.env.CANHOES_SO ? ["canhoes-198"] : [/;s/if (!normal \&\& process.env.R6B3_PISTA/if (!normal \&\& !process.env.CANHOES_SO \&\& process.env.R6B3_PISTA/' "$v/f/provar.mjs"
sed -i 's@"/apoio/pistas-estresse/tudo-caro.json"@"/apoio/pistas-estresse/"+pista+".json"@' "$v/f/pagina-f85.mjs"
# Sem turbo na pista dos 198 canhões. Os três grupos de zoom miram as bocas.
sed -i 's/const quantas = pista === "portal-bumper-v295"/const quantas = pista === "canhoes-198" || pista === "portal-bumper-v295"/;s/const turbos = teste.pista.turbos;/const turbos = teste.pista.turbos.length ? teste.pista.turbos : teste.pista.canhoes.map(c=>({origem:c.de,dir:c.dir,comprimento:0}));/' "$v/f/pagina-f85.mjs"
