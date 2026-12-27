// W202 — Diagnóstico de pausa real e não-determinismo no WebKit:
// Compara v3.0 pura síncrona (Va/Vb), v3.0 pura com espera assíncrona (setTimeout 25ms)
// antes de cada quadro (VTa/VTb, simulando a ida-e-volta do Worker sem mudar o jogo),
// e candidata com ?worker=1 contra ela mesma (Wa/Wb) e contra a pura.
// Também verifica se b.ax/b.ay/b.x/b.y/acumulado/fracao são bit-a-bit idênticos em V e W.
// Uso: node bancada/w202/gude-webkit-diag.mjs <saida.json> [--n 10]
import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { diferenca } from "./gude-png.mjs";
import {
  BASE, CAND, abrirNavegador, abrirPagina, abrirPista, clicar, foto, load1,
  longe, mouseMove, rodar, servir,
} from "./gude-comum.mjs";

const { values: o, positionals: [saida] } = parseArgs({
  allowPositionals: true,
  options: { n: { type: "string", default: "10" } },
});
if (!saida) throw new Error("uso: node gude-webkit-diag.mjs <saida.json> [--n 10]");
const N = +o.n;

const PAUSA_ASYNC = `
{
  const orig = F.quadro;
  const stReal = window.setTimeout.bind(window);
  F.quadro = async (ms) => {
    await new Promise((ok) => stReal(ok, 25));
    return orig(ms);
  };
}
`;

async function lerBolinhas(page) {
  return page.evaluate(() => {
    const t = window.testeDoEditor, s = t.sim;
    const arr = [];
    for (const b of s.bolinhas) arr.push(b.ax, b.ay, b.x, b.y, b.g, b.ag, b.skin, b.viva ? 1 : 0);
    return {
      passos: s.passos,
      acumulado: t.acumulado,
      cam: { ...t.cam },
      largou: s.largou,
      dados: arr,
    };
  });
}

async function colher(p, pista) {
  const { page } = p;
  const l = [];
  const f = (nome) => foto(p, nome, l);
  const modo = async (m) => {
    await clicar(p, `[data-modo="${m}"]`);
    await mouseMove(p, longe);
    await rodar(page, 1);
  };
  await abrirPista(page, pista);
  await clicar(p, "#ed-testar");
  await page.waitForFunction(
    () => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled,
    null,
    { polling: 50, timeout: 60000 }
  );
  await mouseMove(p, longe);
  await rodar(page, 2);
  await f("largada, 2D");
  const snap2d = await lerBolinhas(page);
  await modo("3d");
  await f("largada, 3D");
  await clicar(p, "#teste-largar");
  await mouseMove(p, longe);
  await page.evaluate(() => F.ateExato(220));
  await f("passo 220, 3D");
  return { l, snap2d };
}

const srv = await servir({ V: { ref: BASE }, W: { ref: CAND, sondaWorker: true } });
const { b, info } = await abrirNavegador("webkit");
const out = { prova: "webkit-diag-pausa", base: BASE.slice(0, 8), candidata: CAND.slice(0, 8), ...info, repeticoes: N, load1Inicio: load1(), pistas: {} };

try {
  for (const pista of ["freio-e-barreira", "cima4-corte", "freio-barreira-queda"]) {
    const grupos = { Va: [], Vb: [], VTa: [], VTb: [], Wa: [], Wb: [] };
    let snapV = null, snapW = null;
    for (let k = 0; k < N; k++) {
      for (const [chave, lado, query, initExtra] of [
        ["Va", "V", "", ""],
        ["Vb", "V", "", ""],
        ["VTa", "V", "", PAUSA_ASYNC],
        ["VTb", "V", "", PAUSA_ASYNC],
        ["Wa", "W", "?worker=1", ""],
        ["Wb", "W", "?worker=1", ""],
      ]) {
        const p = await abrirPagina(b, srv, lado, { dpr: 1, query, initExtra });
        const { l, snap2d } = await colher(p, pista);
        await p.ctx.close();
        grupos[chave].push(l);
        if (k === 0 && chave === "Va") snapV = snap2d;
        if (k === 0 && chave === "Wa") snapW = snap2d;
      }
    }

    let difBolinhas = 0;
    for (let i = 0; i < snapV.dados.length; i++) {
      if (!Object.is(snapV.dados[i], snapW.dados[i])) difBolinhas++;
    }
    const snapCmp = {
      passosIguais: snapV.passos === snapW.passos,
      acumuladoIgual: Object.is(snapV.acumulado, snapW.acumulado),
      acumuladoV: snapV.acumulado,
      acumuladoW: snapW.acumulado,
      camIgual: JSON.stringify(snapV.cam) === JSON.stringify(snapW.cam),
      difBolinhas,
    };

    const cenas = [];
    for (let c = 0; c < grupos.Va[0].length; c++) {
      const nome = grupos.Va[0][c].nome;
      const cmp = (A, B) => {
        let difImg = 0, difEst = 0, maxPx = 0, maxCanal = 0;
        const exemplos = [];
        for (let k = 0; k < N; k++) {
          const a = A[k][c], bb = B[k][c];
          if (a.estado !== bb.estado) difEst++;
          if (a.sha !== bb.sha) {
            const d = diferenca(a.png, bb.png, 6);
            if (d.n > 0) {
              difImg++;
              if (d.n > maxPx) maxPx = d.n;
              if (d.maior > maxCanal) maxCanal = d.maior;
              if (exemplos.length < 2) exemplos.push({ par: k, ...d });
            }
          }
        }
        return { difImg, difEst, total: N, maxPx, maxCanal, exemplos };
      };
      const shas = (G) => [...new Set(G.map((l) => l[c].sha))];
      const puraTodos = new Set([...shas(grupos.Va), ...shas(grupos.Vb), ...shas(grupos.VTa), ...shas(grupos.VTb)]);
      const shasW = [...new Set([...shas(grupos.Wa), ...shas(grupos.Wb)])];
      cenas.push({
        nome,
        shasV: [...new Set([...shas(grupos.Va), ...shas(grupos.Vb)])],
        shasVT: [...new Set([...shas(grupos.VTa), ...shas(grupos.VTb)])],
        shasW,
        todosWNaPura: shasW.every((h) => puraTodos.has(h)),
        VV: cmp(grupos.Va, grupos.Vb),
        VTVT: cmp(grupos.VTa, grupos.VTb),
        WW: cmp(grupos.Wa, grupos.Wb),
        V_VT: cmp(grupos.Va, grupos.VTa),
        V_W: cmp(grupos.Va, grupos.Wa),
        VT_W: cmp(grupos.VTa, grupos.Wa),
      });
    }
    out.pistas[pista] = { snapCmp, cenas };
    console.log("webkit-diag", pista, snapCmp, cenas.map((x) => ({
      cena: x.nome,
      VV: `${x.VV.difImg}/${N}`,
      VTVT: `${x.VTVT.difImg}/${N}(${x.VTVT.maxPx}px)`,
      V_VT: `${x.V_VT.difImg}/${N}(${x.V_VT.maxPx}px)`,
      WW: `${x.WW.difImg}/${N}(${x.WW.maxPx}px)`,
      V_W: `${x.V_W.difImg}/${N}(${x.V_W.maxPx}px)`,
      VT_W: `${x.VT_W.difImg}/${N}(${x.VT_W.maxPx}px)`,
      WNaPura: x.todosWNaPura,
    })));
  }
} finally {
  await b.close();
  srv.fechar();
}

out.load1Fim = load1();
writeFileSync(saida, JSON.stringify(out, null, 2) + "\n");
console.log("webkit-diag salvo em:", saida);
