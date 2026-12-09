import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [pasta] = process.argv.slice(2);
const arquivo = join(pasta, "bancada/rodada-v2.9/pixels.mjs");
let texto = readFileSync(arquivo, "utf8");
const ambiente = '  anotar({ tipo: "perfil", base: orig, canvas, raster, renderer, limite, cpus: process.env.R5_CPUS, chromium: browser.version() });';
assert(texto.includes(ambiente));
texto = texto.replace(ambiente, () => ambiente + `
  const gravados = new Map();
  if (process.env.F84_R5_CONTROLES) {
    const referencia = join(process.env.F84_R5_CONTROLES, perfil + "-" + dpr + ".jsonl");
    const tomadas = readFileSync(referencia, "utf8").trim().split("\\n").map(JSON.parse);
    for (const t of tomadas.filter(t => t.tipo === "perfil")) {
      assert.equal(t.base, orig);
      assert.equal(t.raster, raster);
      assert.equal(t.dpr, dpr);
      assert.equal(t.chromium, browser.version());
    }
    for (const t of tomadas.filter(t => t.tipo === "prova" && t.controle)) {
      gravados.set(t.caso, t.controles);
    }
  }
`);
const de = texto.indexOf('      const a = await tomar("base", caso), aa = await tomar("base", caso);');
const ate = texto.indexOf("      for (const nome of candidatas)", de);
assert(de > 0 && ate > de);
texto = texto.slice(0, de) + `      const a = await tomar("base", caso);
      let imagens = gravados.get(campo);
      const reaproveitou = !!imagens && imagens.every(t => t.length === a.length) &&
        a.every((q, i) => imagens.some(t => t[i] === imagem(q)));
      let instaveis, controle;
      if (reaproveitou) {
        instaveis = a.flatMap((_, i) => new Set(imagens.map(t => t[i])).size > 1 ? [i] : []);
        controle = instaveis.every(i => i === 0) && (!instaveis.length || imagens.length >= 5);
      } else {
        const aa = await tomar("base", caso);
        assert.equal(a.length, aa.length);
        assert.deepEqual(a.map(estado), aa.map(estado), "A/A divergiu no estado");
        instaveis = a.flatMap((q, i) => imagem(q) === imagem(aa[i]) ? [] : [i]);
        const controles = [a, aa];
        const elegivel = ["f52", "abertura"].includes(caso.cena) && caso.pista === "cima4" && rtx
          && instaveis.every(i => i === 0);
        if (elegivel) {
          for (let i = 0; i < 3; i++) controles.push(await tomar("base", caso));
        }
        controle = controles.every(tomada => tomada.length === a.length && tomada.every((q, i) =>
          estado(q) === estado(a[i]) && (imagem(q) === imagem(a[i]) || (elegivel && i === 0))));
        imagens = controles.map(r => r.map(imagem));
      }
` + texto.slice(ate);
assert(texto.includes("controles.some(r => imagem(r[i]) === imagem(q))"));
texto = texto.replace("controles.some(r => imagem(r[i]) === imagem(q))", "imagens.some(r => r[i] === imagem(q))");
texto = texto.replace("instaveis, rgba, estados, controles: controles.map(r => r.map(imagem)), quadrosB:",
  "instaveis, rgba, estados, controles: imagens, reaproveitou, quadrosB:");
writeFileSync(arquivo, texto);
