// I156: a tela inicial sai em duas versões, na base e na candidata. Conta quantas vezes cada lado cai em cada uma, como ficou e depois de esconder e mostrar a tela inicial, e diz onde diferem.
// uso: node inicial.mjs <saida.jsonl> <dpr> <no-store|max-age=600> [rodadas]
import { appendFileSync } from "node:fs";
import { abrirPagina, chrome, foto, sha, servir } from "./comum.mjs";
import { diferenca } from "./png.mjs";
const [saida, dpr, cache, n = "20"] = process.argv.slice(2), srv = await servir("A", ["V", "C"], cache), { b } = await chrome(), taxa = { "como ficou": {}, redesenhada: {} }, png = {}; let onde = null;
try {
  for (let k = 0; k < +n; k++) for (const lado of k % 2 ? ["C", "V"] : ["V", "C"]) {
    const p = await abrirPagina(b, srv, lado, +dpr), l = []; await foto(p, "inicial", l);
    await p.page.evaluate(async () => { const e = document.getElementById("ed-lista"); e.style.display = "none"; await F.pintar(); e.style.display = ""; await F.pintar(); });
    const de = await p.page.screenshot({ animations: "disabled" });
    for (const [q, h, x] of [["como ficou", l[0].sha, l[0].png], ["redesenhada", sha(de), de]]) { ((taxa[q][h] ??= { V: 0, C: 0 })[lado])++; png[h] ??= x; }
    const hs = Object.keys(png); if (!onde && hs.length > 1) { onde = diferenca(png[hs[0]], png[hs[1]]); const [x, y] = onde.caixa.map((v) => v / +dpr); onde.elemento = await p.page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y), r = e.getBoundingClientRect(); return [e.tagName, e.className, e.textContent.trim().slice(0, 40), r.x, r.y, r.width, r.height, getComputedStyle(e).fontFamily.slice(0, 40)]; }, [x, y]); }
    await p.ctx.close();
  }
} finally { await b.close(); srv.fechar(); }
const x = { prova: "inicial", dpr: +dpr, cache, rodadas: +n, taxa, onde }; appendFileSync(saida, JSON.stringify(x) + "\n"); console.log(JSON.stringify(x));
