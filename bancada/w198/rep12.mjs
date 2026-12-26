// W198: v2.97 contra v2.97 nas mesmas cenas (12 pares = 24 tomadas), em paralelo com
// c810c65e sem Worker (12 tomadas) e c810c65e com Worker (?worker=1, 12 tomadas).
// Uso: node bancada/w198/rep12.mjs <saida.json> [--n 12]
import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { diferenca, pixels } from "../w186/png.mjs";
import {
  BASE, CAND, abrirNavegador, abrirPagina, abrirPista, clicar,
  foto, lerLado, longe, rodar, servir,
} from "../w186/comum.mjs";

const { values: o, positionals: [saida = "/tmp/rep12.json"] } = parseArgs({
  allowPositionals: true,
  options: { n: { type: "string", default: "12" } },
});
const N = +o.n;

const specs = {
  V: lerLado(BASE),
  C: lerLado(CAND),
  W: lerLado(CAND, { sondaAssinaturaWorker: true }),
};

async function colherCenasAlvo(p, pista, usaWorker) {
  const { page } = p;
  const l = [];
  const f = (nome) => foto(p, nome, l, { usarSondaWorker: usaWorker });
  const ler = (e, a) => page.evaluate(e, a);
  const modo = async (m) => {
    await clicar(p, `[data-modo="${m}"]`);
    await page.mouse.move(...longe);
    await rodar(page, 1);
  };

  await abrirPista(page, pista);
  await clicar(p, "#ed-testar");
  await page.waitForFunction(() => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled, null, { polling: 50, timeout: 60000 });
  await page.mouse.move(...longe);
  await rodar(page, 2);

  await f("largada, 2D");
  await modo("3d");
  await f("largada, 3D");
  await ler(() => {
    const t = testeDoEditor;
    const v = t.sim.bolinhas.filter((b) => b.viva);
    const b = v[v.length >> 1];
    F.cam = { ...t.cam };
    if (b) Object.assign(t.cam, { x: b.x, y: b.y, zoom: 0.8 });
  });
  await f("largada, 3D de perto");

  if (pista === "cima4-corte") {
    await modo("simples");
    await f("largada, 2D de perto");
    await ler(() => { Object.assign(testeDoEditor.cam, F.cam); });
    await clicar(p, "#teste-largar");
    await page.mouse.move(...longe);
    await ler(() => F.ateExato(420));
    await f("passo 420, 2D");
    await modo("3d");
    await f("passo 420, 3D");
  }
  return l;
}

function listarPxs(pngA, pngB) {
  const pa = pixels(pngA), pb = pixels(pngB);
  const out = [];
  for (let i = 0; i < pa.w * pa.h; i++) {
    const dr = pb.s[i * pb.n] - pa.s[i * pa.n];
    const dg = pb.s[i * pb.n + 1] - pa.s[i * pa.n + 1];
    const db = pb.s[i * pb.n + 2] - pa.s[i * pa.n + 2];
    if (dr || dg || db) {
      out.push({ x: i % pa.w, y: (i / pa.w) | 0, A: [pa.s[i * pa.n], pa.s[i * pa.n + 1], pa.s[i * pa.n + 2]], B: [pb.s[i * pb.n], pb.s[i * pb.n + 1], pb.s[i * pb.n + 2]], d: [dr, dg, db] });
    }
  }
  return out;
}

const srv = await servir(specs);
const { b, info } = await abrirNavegador("webkit");
const relatorio = { info, base: BASE, candidata: CAND, repeticoes: N, pistas: {} };

try {
  for (const pista of ["cima4-corte", "tudo-caro"]) {
    const tomadas = { Va: [], Vb: [], C: [], W: [] };
    for (let k = 0; k < N; k++) {
      for (const [chave, lado, query] of [["Va", "V", ""], ["Vb", "V", ""], ["C", "C", ""], ["W", "W", "?worker=1"]]) {
        const p = await abrirPagina(b, srv, lado, { dpr: 1, query });
        const l = await colherCenasAlvo(p, pista, lado === "W");
        await p.ctx.close();
        tomadas[chave].push(l);
      }
    }

    const numCenas = tomadas.Va[0].length;
    const porCena = [];
    for (let c = 0; c < numCenas; c++) {
      const nome = tomadas.Va[0][c].nome;
      const shasTodosV = new Set([...tomadas.Va, ...tomadas.Vb].map((l) => l[c].sha));
      const shasC = new Set(tomadas.C.map((l) => l[c].sha));
      const shasW = new Set(tomadas.W.map((l) => l[c].sha));

      const paresVV = [], paresVC = [], paresVW = [];
      for (let k = 0; k < N; k++) {
        const va = tomadas.Va[k][c], vb = tomadas.Vb[k][c], cc = tomadas.C[k][c], ww = tomadas.W[k][c];
        if (va.sha !== vb.sha) { const d = diferenca(va.png, vb.png); paresVV.push({ par: k, ...d, pxs: d.n <= 20 ? listarPxs(va.png, vb.png) : undefined }); }
        if (va.sha !== cc.sha) { const d = diferenca(va.png, cc.png); paresVC.push({ par: k, ...d, pxs: d.n <= 20 ? listarPxs(va.png, cc.png) : undefined }); }
        if (va.sha !== ww.sha) { const d = diferenca(va.png, ww.png); paresVW.push({ par: k, ...d, pxs: d.n <= 20 ? listarPxs(va.png, ww.png) : undefined }); }
      }
      let difContraVa0 = 0;
      for (const lista of [tomadas.Va, tomadas.Vb]) {
        for (let k = 0; k < N; k++) if (lista[k][c].sha !== tomadas.Va[0][c].sha) difContraVa0++;
      }

      porCena.push({
        idx: c, nome,
        shasDistintosV24: shasTodosV.size,
        shasDistintosC12: shasC.size,
        shasDistintosW12: shasW.size,
        paresVV_diferentes: paresVV.length,
        v24_diferentesDeVa0: difContraVa0,
        paresVC_diferentes: paresVC.length,
        paresVW_diferentes: paresVW.length,
        detalhesVV: paresVV,
        detalhesVC: paresVC,
        detalhesVW: paresVW.slice(0, 4),
      });
    }
    relatorio.pistas[pista] = porCena;
  }
} finally {
  await b.close();
  srv.fechar();
}

writeFileSync(saida, JSON.stringify(relatorio, null, 2) + "\n");
console.log("rep12 concluído:", saida);
