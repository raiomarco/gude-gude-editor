// F142 (ii): a imagem do #ed-tela durante e depois do arrasto, byte a byte (SHA-256 do RGBA), base × candidata.
// uso: node imagem.mjs <base> <cand> <saida.jsonl> [--raster software|gpu] [--dpr 1] [--tomadas 5] [--pistas tudo-caro,cima4,canhoes-198,botao-e-porta,portal-e-encontro]
// Navegador novo por tomada; relógio fixo. Cada tomada: 8 quadros durante (perto e pista toda), 1 ao soltar e 1 com a camada pronta.
import { appendFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { ESCOLHER, abrir, agora, navegador, pista, servir } from "./comum.mjs";
const { values: o, positionals: [A, B, saida] } = parseArgs({ allowPositionals: true, options: { raster: { type: "string", default: "software" }, dpr: { type: "string", default: "1" }, tomadas: { type: "string", default: "5" }, pistas: { type: "string", default: "tudo-caro,cima4,canhoes-198,botao-e-porta,portal-e-encontro" } } });
if (!saida) throw new Error("uso: node imagem.mjs <base> <cand> <saida.jsonl> [opções]");
const sonda = (fonte) => fonte + `
const __escolher = ${ESCOLHER};
window.f142 = async (def, id) => {
  const { PISTAS_OFICIAIS } = await import("./blocos.js");
  window.requestAnimationFrame = () => 0; let relogio = 5000; performance.now = () => relogio; Math.random = () => 0.37137;
  abrirDefinicao(def || PISTAS_OFICIAIS[id]); document.querySelector("#ed-atalhos").hidden = true;
  const hashes = [], sha = async (nome, passar = 17) => { relogio += passar; ultimoDesenho = { chave: "", quando: 0, analise: null }; quadro(relogio); const d = ctx.getImageData(0, 0, tela.width, tela.height).data; let cores = new Set(); for (let i = 0; i < d.length; i += 4004) cores.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); if (cores.size < 3) throw new Error("tela vazia em " + nome); hashes.push(nome + ":" + [...new Uint8Array(await crypto.subtle.digest("SHA-256", d))].map((x) => x.toString(16).padStart(2, "0")).join("")); };
  const ids = __escolher(rascunho.blocos, Math.min(3, rascunho.blocos.length - 2)), r = tela.getBoundingClientRect();
  for (const vista of ["perto", "tudo"]) {
    const q = infoDe(ids[0]).caixa, meio = [(q.x1 + q.x2) / 2, (q.y1 + q.y2) / 2];
    if (vista === "tudo") verTudo(); else { cam.zoom = 0.45; cam.x = meio[0]; cam.y = meio[1]; }
    marcados = new Set(ids); const [x0, y0] = paraTela(...meio); comecarAMover(ids[0], ...meio, true);
    for (const [k, [dx, dy]] of [[30, -20], [90, 40], [-60, 70], [140, -90]].entries()) { tela.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, pointerType: "mouse", buttons: 1, bubbles: true, clientX: r.left + x0 + dx, clientY: r.top + y0 + dy })); if (!arraste.moveu) throw new Error("não moveu"); await sha(vista + k, k === 2 ? 130 : 17); }
    montagemPendente = false; arraste = null; reanalisar();   // (o que o pointerup faz com a pista)
    await sha(vista + " soltou"); await sha(vista + " camada", 400);
  }
  return { tela: [tela.width, tela.height], hashes };
};
`;
const srv = await servir({ A, B }, sonda); let comparacoes = 0, diferentes = 0, ruido = 0;
try {
  for (const id of o.pistas.split(",")) { let ref = null;
    for (let t = 1; t <= Number(o.tomadas); t++) for (const lado of t % 2 ? ["A", "B"] : ["B", "A"]) {
      const { b, info } = await navegador(o.raster);
      try { const page = await abrir(b, srv.origem, lado, Number(o.dpr)), r = await page.evaluate((x) => window.f142(...x), [pista(id), id]);
        if (t === 1 && lado === "A") ref = r.hashes;
        let d = 0; r.hashes.forEach((h, i) => { comparacoes++; if (h !== ref[i]) d++; }); if (lado === "A") ruido += d; else diferentes += d;
        appendFileSync(saida, JSON.stringify({ pista: id, raster: o.raster, dpr: Number(o.dpr), tomada: t, lado, hora: agora(), ...info, diferentes: d, ...r }) + "\n");
      } finally { await b.close(); }
    }
    console.log(agora(), id, "comparações", comparacoes, "diferentes na candidata", diferentes, "base contra base", ruido);
  }
} finally { await srv.fechar(); }
process.exitCode = diferentes ? 1 : 0;
