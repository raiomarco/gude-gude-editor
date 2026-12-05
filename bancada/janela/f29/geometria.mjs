import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [, , medidas, copiaBase, pastaA7] = process.argv;
const base = resolve(copiaBase);
const B = await import(pathToFileURL(join(base, "blocos.js")).href);
const fonte = readFileSync(join(base, "desenho.js"), "utf8");
const visual = Object.fromEntries(["camera", "lateral", "poste"].map(k => [k, Number(fonte.match(new RegExp(`  ${k}: ([0-9.]+),`))[1])]));

const dados = readFileSync(medidas, "utf8").trim().split("\n").map(JSON.parse);
const pistas = new Map();
console.log("Cenário, topos no recorte v2.7, topos omitidos, canhões e pousos fora (mínimos e máximos)");
for (const id of ["cima4", "tudo-caro"]) {
  const def = B.PISTAS_OFICIAIS[id] ?? JSON.parse(readFileSync(join(pastaA7, "bancada/pistas-estresse", `${id}.json`), "utf8"));
  const montagem = B.montarPista(def, { quantas: 1000 });
  if (!montagem.ok) throw Error(id);
  pistas.set(id, montagem.pista);
}
for (const caso of dados.filter(d => d.lado === "base" && d.r === 0 && !d.queda)) {
  const { postes, canhoes } = pistas.get(caso.pista);
  const { x, y, zoom } = caso.camera === "toda" ? caso.estado.poseToda : caso.estado.pose;
  const f = n => Math.floor(n / 1024) * 1024;
  const z = zoom * caso.dpr, folga = 2 / z;
  const contagens = [];
  for (let i = 0; i < (caso.camera === "arrasto" ? 30 : 1); i++) {
    const dx = i * 21, dy = i * -12, x1 = x + dx - 640 / zoom, x2 = x + dx + 640 / zoom;
    const y1 = y + dy - 360 / zoom, y2 = y + dy + 360 / zoom;
    const fx = f(x1 - 500), fy = f(y1 - 500), ex = f(x2 + 500) + 1024, ey = f(y2 + 500) + 1024;
    const inclui = (a, b, r) => a + r >= fx && b + r >= fy && a - r <= ex && b - r <= ey;
    const dentro = postes.filter(([a, b, r]) => inclui(a, b, r));
    const cortaria = dentro.filter(([a, b, r]) => {
      const X = a - visual.lateral * visual.poste, Y = b - visual.camera * visual.poste, R = r + 1 + folga;
      return X - R > x2 || Y - R > y2 || X + R < x1 || Y + R < y1;
    });
    const canhoesFora = canhoes.filter(c => !inclui(...c.de, 500)).length;
    const pousosFora = canhoes.filter(c => {
      const L = c.velocidade * 30 * c.duracao;
      return !inclui(c.de[0] + c.dir[0] * L, c.de[1] + c.dir[1] * L, 400);
    }).length;
    contagens.push([dentro.length, cortaria.length, canhoesFora, pousosFora]);
  }
  console.log(caso.id, JSON.stringify(contagens[0].map((_, j) => {
    const v = contagens.map(q => q[j]);
    return [Math.min(...v), Math.max(...v)];
  })));
}
