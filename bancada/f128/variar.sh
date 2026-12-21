set -eu
v=$PWD/visual
export ALVOS=antes TAMANHOS=1280x720
for x in antes depois filtro piso;do
 uptime
 awk '{exit $1>60}' /proc/loadavg
 case $x in
 antes) inj='ctx.getImageData(0,0,1,1); $&';;
 depois) inj='$& ctx.getImageData(0,0,1,1);';;
 filtro) inj='ctx.imageSmoothingQuality="medium"; $& ctx.imageSmoothingQuality="low";';;
 piso) inj='sb.canvas.getContext("2d").getImageData(0,0,1,1); $&';;
 esac
 INJ="$inj" node --input-type=module <<'JS'
import fs from 'node:fs'
let s=fs.readFileSync('visual/f/provar.mjs','utf8')
fs.writeFileSync('visual/sonda/provar.mjs',s.replace('corpo = instrumentar',()=>`if(arquivo==="desenho.js" && id==="antes") corpo=corpo.toString().replace("ctx.drawImage(sb.canvas, sb.x0, sb.y0, sb.w, sb.h);",${JSON.stringify("if(ctx.getTransform().e===516 && ctx.getTransform().f===4){"+process.env.INJ+"}else{$&}")});
          corpo = instrumentar`))
JS
 bash "$v/r/sonda.sh" "$v" f73 rtx 1 9 0 '^cima4-normal-' >dados/$x.jsonl || [[ $? == 1 ]]
 jq -c 'select(.tipo=="prova")|.quadrosB[1]' dados/$x.jsonl
done
