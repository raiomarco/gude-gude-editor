set -eu
v=$PWD/visual
export ALVOS=fatias TAMANHOS=1280x720
echo 4161c8005daf54f7a3228f0c0b9a4f2de22f3c48 > "$v/fatias.sha"
sed -i '/if(arquivo==="desenho.js" .*getTransform().e/d;s/id==="antes"/id==="fatias"/;s/fatias:r.fatias/camadas:r.camadas, hash1:r.quadros[0].rgba, fatias:r.fatias/' "$v/sonda/provar.mjs"
sed -i '/^  if (porteira) return {fatias:/i\  const camadas={};\n  const d=teste.desenho;\n  for(const [nome,t] of [["piso",d.sombrasDoPiso],["plataforma",d.sombraDaPlataforma],...d.ladrilhos]){\n    const c=t.canvas;camadas[nome]=await hash(c.getContext("2d").getImageData(0,0,c.width,c.height).data);\n  }' "$v/sonda/pagina-f85.mjs"
sed -i 's/return {fatias:f69/return {camadas,fatias:f69/g' "$v/sonda/pagina-f85.mjs"
for i in {1..12};do
 uptime
 while ! awk '{exit $1>60}' /proc/loadavg;do sleep 30;uptime;done
 arq=dados/repetir-$i.jsonl
 bash "$v/r/sonda.sh" "$v" f73 rtx 1 9 0 '^cima4-normal-' >"$arq" || [[ $? == 1 ]]
 jq -es 'any(.[];.tipo=="fita" and .id=="fatias" and .fatias==13 and .camadas["-8|-1|0"]!=null)' "$arq"
 if grep -q 'a9888de71451' "$arq";then break;fi
done
