// F179: imagem parada no Chrome sem janela — compara a página inteira (painel aberto + valor + foco + pista)
// entre V (v2.97), C (v297/tecla-barra), V2 (ruído) e X (1 pixel plantado na C: tem de acusar).
// uso: node bancada/f179/chrome-imagem.mjs [saida.jsonl] [pistas=cima1,tudo-caro]
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { definicaoDaPista } from "./pistas.mjs";
import { abrir, chrome, dormir, load1, segurar, servir } from "./chrome-comum.mjs";

const saida = process.argv[2] || "bancada/f179/dados-medida/chrome-imagem.jsonl";
const pistas = (process.argv[3] || "cima1,tudo-caro").split(",");
const B = await import("./arvores/C/blocos.js");

const srv = await servir(["V", "C"]);
const registros = [];
let ruim = 0;

async function fotografar(lado, pista) {
  const { b, info } = await chrome();
  try {
    const def = structuredClone(definicaoDaPista(B, pista));
    const { page, cdp, erros } = await abrir(b, srv.origem, lado[0] === "V" ? "V" : "C", { def, pista, dpr: 1 });
    if (lado === "X") await page.evaluate(() => { F.pixel = true; });
    const fotos = [], cenas = [], estados = [];

    const foto = async (cena) => {
      await page.mouse.move(640, 798);
      await dormir(5200);   // recados somem em 4,6 s
      await page.evaluate(() => {
        F.relogioFixo = 1e7;
        const col = document.getElementById("ed-opcoes-lado");
        if (col) col.style.display = "none";
      });
      await dormir(250);
      await page.evaluate(() => {
        const col = document.getElementById("ed-opcoes-lado");
        if (col) col.style.display = "";
      });
      await dormir(500);
      const png = await page.screenshot();
      const e = await page.evaluate(() => { F.relogioFixo = null; return f179.estado(); });
      cenas.push(cena);
      estados.push(e);
      fotos.push(createHash("sha256").update(png).digest("hex").slice(0, 16) + ":" + e.fim + ":" + e.analise + ":" + JSON.stringify(e.foco) + ":" + e.valorTexto);
    };

    // Cena 1: barra não-giro (turbo.comprimento) — segurar ArrowRight, PageUp, ArrowLeft
    await page.evaluate(() => f179.abrirBarra("turbo", "comprimento", 0.15));
    await segurar(cdp, "ArrowRight", { atraso: 200, vezes: 20, passo: 1000 / 30 });
    await segurar(cdp, "PageUp", { atraso: 150, vezes: 2, passo: 50 });
    await segurar(cdp, "ArrowLeft", { atraso: 150, vezes: 3, passo: 1000 / 30 });
    await foto("turbo.comprimento");

    // Cena 2: barra giro (curva.giro) — segurar ArrowRight
    await page.evaluate(() => f179.abrirBarra("curva", "giro", 0.5));
    await segurar(cdp, "ArrowRight", { atraso: 200, vezes: 12, passo: 1000 / 30 });
    await foto("curva.giro");

    if (erros.length) throw new Error(erros.join("; "));
    const reg = { pista, lado, cenas, fotos, estados, ...info, load1: load1() };
    registros.push(JSON.stringify(reg));
    return { cenas, fotos, estados };
  } finally {
    await b.close();
  }
}

try {
  for (const pista of pistas) {
    const lados = ["V", "C", "V2", "X"];
    const r = {};
    for (const l of lados) r[l] = await fotografar(l, pista);
    const igual = (l) => r.V.fotos.map((x, i) => x === r[l].fotos[i]);
    const ruido = igual("V2"), c = igual("C"), x = igual("X");
    const passou = r.V.fotos.length > 0 && ruido.every(Boolean) && c.every(Boolean) && x.every((v) => !v);
    if (!passou) ruim++;
    console.log(JSON.stringify({ pista, cenas: r.V.cenas, V_V2: ruido, V_C: c, V_X_esperado_false: x, focoC: r.C.estados.map((e) => e.foco), valorC: r.C.estados.map((e) => e.valorTexto), passou }));
  }
  writeFileSync(saida, registros.join("\n") + "\n");
} finally {
  srv.fechar();
}
process.exit(ruim ? 1 : 0);
