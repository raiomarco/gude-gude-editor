// F151 e F152, imagem parada no Chrome: depois do gesto, a página inteira da candidata tem de ser a da v2.97, pixel a pixel.
// uso: node bancada/f151/imagem.mjs <saida.jsonl> --candidata D|J [--pistas cima1] [--dpr 1] [--motor software]
// Lados: V, C (a candidata), V2 (a v2.97 de novo: o ruído) e X (a candidata com 1 pixel plantado: tem de ser acusado). Os quatro rodam ao mesmo tempo (é imagem, não tempo); --um-por-vez separa.
// Cenas D: (a) Ctrl+Z com 20 repetições; (b) Ctrl+Y com 12; (c) Ctrl+Z com 12 e um E depois da 6ª. Cenas J: o X de uma junta simples, de uma em circuito (se a pista tiver) e de uma bloqueada.
// Tudo contado em eventos, nunca por relógio. Antes da foto, a coluna #ed-opcoes-lado é escondida e mostrada: sem isso o Chrome guarda o desenho antigo dela e 25 a 33 pixels mudam.
import { createHash } from "node:crypto";
import { appendFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { GESTOS, abrir, chrome, clicar, dormir, segurar, servir, toque } from "./navegador.mjs";
const texto = (d) => ({ type: "string", default: d });
const { values: o, positionals: [saida] } = parseArgs({ allowPositionals: true, options: { candidata: texto(""), pistas: texto("cima1"), dpr: texto("1"), motor: texto("software"), "um-por-vez": { type: "boolean", default: false } } });
if (!saida || !["D", "J"].includes(o.candidata)) throw new Error("uso: node imagem.mjs <saida.jsonl> --candidata D|J [opções]");
const srv = await servir(["V", o.candidata]); let ruim = 0;
async function fotografar(lado, pista, dpr) {
  const { b, info } = await chrome(o.motor);
  try {
    const { page, cdp, erros, reabrir } = await abrir(b, srv.origem, lado[0] === "V" ? "V" : o.candidata, { pista, dpr }), fotos = [], cenas = [];
    if (lado === "X") await page.evaluate(() => { F.pixel = true; });
    // (parada: 5,5 s para os recados saírem; depois o relógio dos quadros fica fixo, para turbos, roletas e tiros não andarem)
    const foto = async (cena) => {
      await page.mouse.move(640, 798); await dormir(5500); await page.evaluate(() => { F.relogioFixo = 1e7; document.getElementById("ed-opcoes-lado").style.display = "none"; }); await dormir(300);
      await page.evaluate(() => { document.getElementById("ed-opcoes-lado").style.display = ""; }); await dormir(700);
      const p = await page.screenshot(), e = await page.evaluate(() => { F.relogioFixo = null; return f151.estado(); }); cenas.push(cena); fotos.push(createHash("sha256").update(p).digest("hex").slice(0, 16) + ":" + e.fim + ":" + e.analise);
    };
    if (o.candidata === "D") {
      await page.evaluate(() => { f151.escolher(); f151.preparar(40); });
      await segurar(cdp, GESTOS.desfazer, { vezes: 20 }); await foto("Ctrl+Z");
      await segurar(cdp, GESTOS.refazer, { vezes: 12 }); await foto("Ctrl+Y");
      await segurar(cdp, GESTOS.desfazer, { vezes: 12, aoMandar: (k) => (k === 6 ? toque(cdp, GESTOS.e) : null) }); await foto("Ctrl+Z com E no meio");
    } else for (const caso of ["simples", "circuito", "bloqueada"]) {
      await reabrir(); const onde = await page.evaluate((c) => f151.junta(c), caso); if (!onde) continue;
      await dormir(300); await page.evaluate(() => F.limpar()); await clicar(cdp, onde.x, onde.y);
      if (!(await page.evaluate(() => F.montagens.some((m) => !m.completa)))) throw new Error(`${pista} ${caso}: o clique não soltou a junta`);
      await foto(caso);
    }
    if (erros.length) throw new Error(erros.join("; "));
    appendFileSync(saida, JSON.stringify({ candidata: o.candidata, pista, dpr, motor: o.motor, lado, cenas, fotos, ...info }) + "\n");
    return { fotos, cenas };
  } finally { await b.close(); }
}
try {
  for (const pista of o.pistas.split(",")) for (const dpr of o.dpr.split(",").map(Number)) {
    const lados = ["V", "C", "V2", "X"], r = {};
    if (o["um-por-vez"]) for (const l of lados) r[l] = await fotografar(l, pista, dpr); else (await Promise.all(lados.map((l) => fotografar(l, pista, dpr)))).forEach((x, i) => { r[lados[i]] = x; });
    // (o X difere só no pixel: o estado depois do ":" tem de ser igual)
    const igual = (l) => r.V.fotos.map((x, i) => x === r[l].fotos[i]), ruido = igual("V2"), c = igual("C"), x = igual("X"), passou = r.V.fotos.length > 0 && ruido.every(Boolean) && c.every(Boolean) && x.every((v) => !v); if (!passou) ruim++;
    console.log(o.candidata, pista, "DPR", dpr, "cenas", r.V.cenas.join(" | "), "V=V2", ruido.join(), "V=C", c.join(), "V=X (tem de ser false)", x.join(), passou ? "PASSOU" : "REPROVOU", passou ? "" : JSON.stringify(r));
  }
} finally { srv.fechar(); }
process.exitCode = ruim ? 1 : 0;
