// N146, imagem parada em software: depois de cada gesto a página inteira da candidata tem de ser a da base, pixel a pixel (PNG igual), e o estado também.
// uso: node bancada/n146/imagem.mjs <saida.jsonl> [--frentes F146,F147] [--pistas cima1,tudo-caro,canhoes-198] [--dpr 1,2] [--guardar <pasta>] [--fumaca]
// Lados: V (base), C (candidata), V2 (a base de novo: o ruído) e X (a candidata com 1 pixel plantado: tem de ser acusado). --guardar grava os PNGs das cenas que diferem.
// Tudo é contado em eventos, nunca por relógio; e os botões ao lado da peça são escondidos e mostrados antes da foto (guardam o desenho antigo em meio pixel: bancada/f149/botoes.mjs).
import { createHash } from "node:crypto";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { parseArgs } from "node:util";
import { PECAS, abrir, botaoDoTema, chrome, clicar, dormir, hash, mouse, pegar, servir, tecla, temas } from "./comum.mjs";
const { values: o, positionals: [saida] } = parseArgs({ allowPositionals: true, options: { frentes: { type: "string", default: "F146,F147" }, pistas: { type: "string", default: "cima1,tudo-caro,canhoes-198" }, dpr: { type: "string", default: "1,2" }, guardar: { type: "string", default: "" }, fumaca: { type: "boolean", default: false } } });
if (!saida) throw new Error("uso: node imagem.mjs <saida.jsonl> [opções]");
async function foto(page, nome, l) {
  const estado = await page.evaluate(() => { const r = document.getElementById("ed-recados"), t = r.textContent; r.replaceChildren(); return n146.estado() + t; });   // (os recados somem por tempo: o texto entra no estado, e não na foto)
  await dormir(300);
  await page.evaluate(async () => { F.fotos++; F.congelado = true; const c = document.getElementById("ed-opcoes-lado"); await F.quadro(); if (c) { c.style.display = "none"; await F.quadro(); } });
  await dormir(150); await page.evaluate(async () => { const c = document.getElementById("ed-opcoes-lado"); if (c) c.style.display = ""; await F.quadro(); }); await dormir(250);
  const png = await page.screenshot(); await page.evaluate(() => { F.congelado = false; });
  l.push({ nome, png, sha: createHash("sha256").update(png).digest("hex").slice(0, 16), estado: hash(estado) });
}
async function puxar({ page, cdp }, l, curta) {
  for (const tipo of curta ? ["canhao"] : Object.keys(PECAS)) {
    const caminho = await pegar(page, cdp, tipo), n = curta ? 6 : 30;
    for (let i = 0; i < n; i++) { await mouse(cdp, "mouseMoved", caminho(i), 1); await page.evaluate(() => F.quadro()); }
    if (!curta) await foto(page, `${tipo} na mão`, l);
    await mouse(cdp, "mouseReleased", caminho(n - 1)); await mouse(cdp, "mouseMoved", [3, 400]); await foto(page, `${tipo} solto`, l);
    await tecla(cdp, "z"); if (!curta) await foto(page, `${tipo} desfeito`, l);
  }
}
async function editar({ page, cdp }, l, curta) {
  await page.evaluate(() => n146.escolher(0, 1)); await mouse(cdp, "mouseMoved", [3, 400]);
  const passo = async (nome, ...teclas) => { for (const t of teclas) { await tecla(cdp, t); await page.evaluate(() => F.quadro()); } await foto(page, nome, l); };
  await passo("girar", "e"); await passo("desfazer", "z"); if (curta) return;
  await passo("refazer", "y");
  const t = await temas(page, cdp); await clicar(cdp, await botaoDoTema(page, t.outro)); await foto(page, "tema", l);
  await passo("tema desfeito", "z"); await passo("tema refeito", "y"); await page.evaluate(() => { document.getElementById("ed-temas").hidden = true; });
  await passo("3 setas, 2 desfazer, 1 refazer", "ArrowRight", "ArrowRight", "ArrowRight", "z", "z", "y");
  await page.evaluate(() => { const c = document.getElementById("ed-nome"); c.value = "Outro nome"; c.dispatchEvent(new Event("input", { bubbles: true })); });
  await passo("nome, girar e desfazer", "e", "z");
}
const frentes = o.frentes.split(","), srv = await servir(frentes); let ruim = 0; mkdirSync(dirname(saida), { recursive: true });
try {
  let unico = o.fumaca ? await chrome("software") : null;
  try {
    for (const frente of frentes) for (const pista of o.fumaca ? ["cima1"] : o.pistas.split(",")) for (const dpr of o.fumaca ? [1] : o.dpr.split(",").map(Number)) {
      const f = {};
      for (const lado of ["V", "C", "V2", "X"]) {
        const { b, info } = unico || await chrome("software");
        try {
          const p = await abrir(b, srv.origem, frente, lado[0] === "V" ? "V" : "C", { pista, dpr, parado: true }), l = f[lado] = [];
          if (lado === "X") await p.page.evaluate(() => { F.pixel = true; });
          await (frente === "F146" ? puxar : editar)(p, l, o.fumaca);
          if (p.erros.length) throw new Error("erro na página: " + p.erros.join("; "));
          appendFileSync(saida, JSON.stringify({ frente, pista, dpr, lado, fotos: l.map(({ nome, sha, estado }) => ({ nome, sha, estado })), ...info }) + "\n"); await p.ctx.close();
        } finally { if (!unico) await b.close(); }
      }
      let passou = true;
      f.V.forEach(({ nome }, i) => {
        const igual = (l, k) => f.V[i][k] === f[l][i][k], c = { "V=V2": igual("V2", "sha"), "V=C": igual("C", "sha"), "estado V=C": igual("C", "estado"), "pixel acusado": !igual("X", "sha") };
        if (Object.values(c).every(Boolean)) return; passou = false; console.log(`  ${frente} ${pista} DPR ${dpr}, ${nome}: falhou ${Object.keys(c).filter((k) => !c[k]).join(", ")}`);
        if (o.guardar) { mkdirSync(o.guardar, { recursive: true }); for (const l of ["V", "C", "V2", "X"]) writeFileSync(`${o.guardar}/${frente}-${pista}-${dpr}-${i}-${l}.png`, f[l][i].png); }
      });
      const mudou = new Set(f.V.map((x) => x.sha)).size; if (!passou) ruim++;
      console.log(frente, pista, "DPR", dpr, `${f.V.length} cenas, ${mudou} imagens diferentes entre si`, passou ? "PASSOU" : "REPROVOU");
    }
  } finally { await unico?.b.close(); }
} finally { srv.fechar(); }
process.exitCode = ruim ? 1 : 0;
