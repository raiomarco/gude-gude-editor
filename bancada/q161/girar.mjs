// Q161, piora 2: o giro na cima1, com o número de montagens ANTES dele controlado.
// uso: PLAYWRIGHT_CORE=… CHROMIUM=… node bancada/q161/girar.mjs <saida.jsonl> [--modos n146,igualado,so-giros] [--lados V,C] [--cpu 4] [--vezes 2] [--voltas 6]
// n146: a sequência da medida (girar, desfazer, refazer, desfazer, tema, tema). igualado: idem, e depois de cada ação que NÃO montou o lado monta 1 vez à toa, fora da medida. so-giros: só girar, sempre numa peça ou giro novo.
// esquece: a sequência do n146, mas a montagem guardada é jogada fora antes de desfazer, refazer e tema: a candidata monta DENTRO da ação, como a base. aquecido: 60 montagens à toa antes de começar, nos dois lados.
// esquece-preso: igual ao esquece, mas as duas últimas montagens continuam presas na memória (separa «montar menos» de «guardar duas»).
// Para desligar o JIT: ARGS_DO_CHROME="… --js-flags=--no-opt,--no-maglev,--no-sparkplug" (e --rotulo sem-jit)
import { appendFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { REFS } from "../n146/arvores.mjs";
import { abrir, botaoDoTema, chrome, clicar, dormir, load1, servir, tecla, temas } from "../n146/comum.mjs";
const { values: o, positionals: [saida] } = parseArgs({ allowPositionals: true, options: { modos: { type: "string", default: "n146,igualado,so-giros" }, lados: { type: "string", default: "V,C" }, cpu: { type: "string", default: "4" }, vezes: { type: "string", default: "2" }, voltas: { type: "string", default: "6" }, pista: { type: "string", default: "cima1" }, espera: { type: "string", default: "250" }, rotulo: { type: "string", default: "" } } });
REFS.F147.C4 = "6381b853"; REFS.F147.V2 = REFS.F147.V;
const srv = await servir(["F147"]), lados = o.lados.split(","), voltas = Number(o.voltas), med = (l) => { const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
try {
  for (let v = 0; v < Number(o.vezes); v++) for (const modo of o.modos.split(",")) for (const lado of v % 2 ? [...lados].reverse() : lados) {
    const { b, info } = await chrome("placa");
    try {
      const p = await abrir(b, srv.origem, "F147", lado, { pista: o.pista }), { page, cdp } = p; await cdp.send("Emulation.setCPUThrottlingRate", { rate: Number(o.cpu) });
      const giros = []; if (modo === "aquecido") for (let i = 0; i < 60; i++) await page.evaluate(() => n146.montarAToa());
      const acao = async (nome, k, tipo, gesto) => {
        await dormir(Number(o.espera)); const antes = await page.evaluate(async (t) => { await F.quadro(); F.armar(t); return F.montagens; }, tipo);
        if (modo.startsWith("esquece") && nome !== "girar") await page.evaluate((g) => n146.esquecer(g), modo === "esquece-preso");
        await gesto(); const r = await page.evaluate(async () => ({ ...(await F.medida), montar: F.msMontar })); if (r.vezes !== 1) throw new Error(`${nome}: ${r.vezes} análises`);
        if (nome === "girar") { if (r.montagens !== 1) throw new Error("o giro não montou"); if (k >= 0) giros.push({ k, antes, montar: +r.montar.toFixed(3), analise: +r.analise.toFixed(3), total: +r.total.toFixed(2) }); }
        if (modo === "igualado" && r.montagens === 0) await page.evaluate(() => n146.montarAToa());
      };
      for (let k = -1; k < voltas; k++) {
        await page.evaluate(([i, n]) => n146.escolher(i, n), [k + 1, voltas + 1]);
        if (modo === "so-giros") { await acao("girar", k, "keydown", () => tecla(cdp, "e")); continue; }
        for (const [nome, t] of [["girar", "e"], ["desfazer", "z"], ["refazer", "y"], ["desfazer", "z"]]) await acao(nome, k, "keydown", () => tecla(cdp, t));
        const t = await temas(page, cdp); for (const id of [t.outro, t.atual]) { const q = await botaoDoTema(page, id); await acao("tema", k, "click", () => clicar(cdp, q)); }
        await page.evaluate(() => { document.getElementById("ed-temas").hidden = true; });
      }
      if (p.erros.length) throw new Error(p.erros.join("; "));
      const linha = { modo: modo + o.rotulo, montar: +med(giros.map((g) => g.montar)).toFixed(3), lado, cpu: Number(o.cpu), pista: o.pista, voltas, analise: +med(giros.map((g) => g.analise)).toFixed(3), total: +med(giros.map((g) => g.total)).toFixed(2), giros, load: load1(), hora: new Date().toISOString(), chrome: info.chrome };
      if (saida) appendFileSync(saida, JSON.stringify(linha) + "\n"); console.log(linha.modo.padEnd(9), lado, `${o.cpu}x`, "análise", linha.analise, "(montar", linha.montar + ")", "até o quadro", linha.total, "| montagens antes de cada giro", giros.map((g) => g.antes).join(" "), "|", giros.map((g) => g.analise.toFixed(1)).join(" "));
    } finally { await b.close(); }
  }
} finally { srv.fechar(); }
