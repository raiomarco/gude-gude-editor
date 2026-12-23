// F149, imagem parada no Chrome: depois de soltar a tecla, a página inteira da candidata tem de ser a da v2.97, pixel a pixel (PNG igual).
// uso: node bancada/f149/imagem.mjs <saida.jsonl> [--pistas ...] [--motor software] [--dpr 1,2]
// Lados: V, C, V2 (a v2.97 de novo: o ruído) e X (a candidata com 1 pixel plantado: tem de ser acusado).
// Cenas: (a) seta 2 s e solta; (b) Ctrl+Z com a seta ainda apertada, mais repetições, e solta; (c) E segurado (não muda na candidata).
import { createHash } from "node:crypto";
import { appendFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { abrir, chrome, dormir, segurar, servir } from "./navegador.mjs";
const { values: o, positionals: [saida] } = parseArgs({ allowPositionals: true, options: { pistas: { type: "string", default: "tudo-caro,cima1,canhoes-198" }, motor: { type: "string", default: "software" }, dpr: { type: "string", default: "1,2" } } });
if (!saida) throw new Error("uso: node imagem.mjs <saida.jsonl> [opções]");
const srv = await servir(["V", "C"]); let ruim = 0;
try {
  for (const pista of o.pistas.split(",")) for (const dpr of o.dpr.split(",").map(Number)) {
    const fotos = {};
    for (const lado of ["V", "C", "V2", "X"]) {
      const { b, info } = await chrome(o.motor);
      try {
        const { page, cdp, erros } = await abrir(b, srv.origem, lado === "V" || lado === "V2" ? "V" : "C", { pista, dpr });
        if (lado === "X") await page.evaluate(() => { F.pixel = true; });
        // (parada: 5,5 s para os recados saírem; depois o relógio dos quadros fica fixo, para turbos, roletas e tiros não andarem)
        const foto = async () => { await dormir(5500); await page.evaluate(() => { F.relogioFixo = 1e7; }); await dormir(800); const p = await page.screenshot(); await page.evaluate(() => { F.relogioFixo = null; }); return createHash("sha256").update(p).digest("hex").slice(0, 16); };
        const f = [], ctrlZ = async () => { await Promise.all(["rawKeyDown", "keyUp"].map((type) => cdp.send("Input.dispatchKeyEvent", { type, key: "z", code: "KeyZ", windowsVirtualKeyCode: 90, modifiers: 2 }))); };
        await segurar(cdp, "ArrowRight"); f.push(await foto());
        await segurar(cdp, "ArrowDown", { duracao: 1000, aoMandar: (k) => k === 7 ? ctrlZ() : null });   // (Ctrl+Z contado em repetições: por tempo, a v2.97 já diferia dela mesma)
         f.push(await foto());
        await segurar(cdp, "e", { duracao: 700 }); f.push(await foto());
        if (erros.length) throw new Error(erros.join("; "));
        fotos[lado] = f; appendFileSync(saida, JSON.stringify({ pista, dpr, motor: o.motor, lado, fotos: f, ...info }) + "\n");
      } finally { await b.close(); }
    }
    const igual = (a, b) => fotos[a].map((x, i) => x === fotos[b][i]), ruido = igual("V", "V2"), c = igual("V", "C"), x = igual("V", "X");
    const passou = ruido.every(Boolean) && c.every(Boolean) && x.every((v) => !v); if (!passou) ruim++;
    console.log(pista, "DPR", dpr, "V=V2", ruido.join(), "V=C", c.join(), "V=X (tem de ser false)", x.join(), passou ? "PASSOU" : "REPROVOU");
  }
} finally { srv.fechar(); }
process.exitCode = ruim ? 1 : 0;
