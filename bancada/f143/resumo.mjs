import fs from "node:fs";
const ler = (f) => fs.readFileSync(f, "utf8").trim().split("\n").map(JSON.parse), med = (a) => { a = [...a].sort((x, y) => x - y); return a[a.length >> 1]; }, f = (x) => x.toFixed(2);
const dir = process.argv[2] || ".";
if (fs.existsSync(dir + "/tempo-abrir.jsonl")) { const L = ler(dir + "/tempo-abrir.jsonl");
  console.log("ABRIR (ms): pista | campo | A síncrona | B adiada | A′ | B−A mediana dos trios [mín..máx] | |A−A′| mediana, máx");
  for (const p of ["cima4", "tudo-caro", "longa"]) { const l = L.filter((o) => o.pista === p), T = []; for (let i = 0; i < l.length; i += 3) T.push(l.slice(i, i + 3));
    for (const c of ["mundo", "colocar", "largar", "passo1", "total"]) { const d = T.map(([a, b, z]) => b[c] - (a[c] + z[c]) / 2), r = T.map(([a, , z]) => Math.abs(a[c] - z[c]));
      console.log(p, c, ...[0, 1, 2].map((k) => f(med(T.map((t) => t[k][c])))), `${f(med(d))} [${f(Math.min(...d))}..${f(Math.max(...d))}]`, f(med(r)), f(Math.max(...r)), "trios", T.length); }
    const B = T.map((t) => t[1]); console.log(p, "fatias", med(B.map((o) => o.fatias)), "soma", f(med(B.map((o) => o.fatiasSoma))), "maior mediana", f(med(B.map((o) => o.fatiaMax))), "maior de todas", f(Math.max(...B.map((o) => o.fatiaMax)))); }
}
for (const p of ["cima4", "tudo-caro", "longa"]) { const a = `${dir}/tempo-passos-${p}.jsonl`; if (!fs.existsSync(a)) continue; const L = ler(a);
  for (const n of [200, 1000, 2000]) { const l = L.filter((o) => o.n === n); if (!l.length) continue; const c = (k) => f(med(l.map((o) => o[k]))), d = (k) => { const v = l.map((o) => o[k] - (o.cheia + o.cheia2) / 2); return `${f(med(v))} [${f(Math.min(...v))}..${f(Math.max(...v))}]`; };
    const r = l.map((o) => Math.abs(o.cheia - o.cheia2)); console.log(`PASSO ${p} n=${n} (postas ${l[0].bolinhas}, vivas ${l[0].vivas}) cheia ${c("cheia")} vazia ${c("vazia")} meia ${c("meia")} cheia′ ${c("cheia2")} | vazia−cheia ${d("vazia")} | meia−cheia ${d("meia")} | A/A mediana ${f(med(r))} máx ${f(Math.max(...r))} | tomadas ${l.length} carga ${Math.min(...l.map((o) => o.carga))}–${Math.max(...l.map((o) => o.carga))}`); }
}
