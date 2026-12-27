// W202 — Confirma se os 16 px de "barreira batendo, 3D de perto" em freio-e-barreira
// (WebKit + ?worker=1) também são reproduzidos na v3.0 pura com pausa assíncrona (setTimeout 25ms).
// Uso: node bancada/w202/gude-webkit-barreira.mjs <saida.json> [--n 3]
import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { diferenca } from "./gude-png.mjs";
import {
  BASE, CAND, abrirNavegador, abrirPagina, abrirPista, clicar, foto, load1,
  longe, mouseMove, rodar, servir,
} from "./gude-comum.mjs";

const { values: o, positionals: [saida] } = parseArgs({
  allowPositionals: true,
  options: { n: { type: "string", default: "3" } },
});
if (!saida) throw new Error("uso: node gude-webkit-barreira.mjs <saida.json> [--n 3]");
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

async function colher(p) {
  const { page } = p;
  const l = [];
  const f = (nome) => foto(p, nome, l);
  await abrirPista(page, "freio-e-barreira");
  await clicar(p, "#ed-testar");
  await page.waitForFunction(
    () => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled,
    null,
    { polling: 50, timeout: 60000 }
  );
  await mouseMove(p, longe);
  await rodar(page, 2);
  await clicar(p, "#teste-largar");
  await mouseMove(p, longe);
  await page.evaluate(() => F.ateExato(420));
  await clicar(p, `[data-modo="3d"]`);
  await mouseMove(p, longe);
  await rodar(page, 1);
  await page.evaluate(() => {
    Object.assign(window.testeDoEditor.cam, { x: 1120, y: 0, zoom: 1.0 });
  });
  await f("barreira batendo, 3D de perto");
  await page.evaluate(() => {
    Object.assign(window.testeDoEditor.cam, { x: 800, y: 120, zoom: 0.45 });
  });
  await f("zoom teste 3D medio");
  return l;
}

const srv = await servir({ V: { ref: BASE }, W: { ref: CAND, sondaWorker: true } });
const { b, info } = await abrirNavegador("webkit");
const out = { prova: "webkit-barreira-perto", base: BASE.slice(0, 8), candidata: CAND.slice(0, 8), ...info, repeticoes: N, load1Inicio: load1(), cenas: [] };

try {
  const G = { V: [], VT: [], W: [] };
  for (let k = 0; k < N; k++) {
    for (const [chave, lado, query, initExtra] of [
      ["V", "V", "", ""],
      ["VT", "V", "", PAUSA_ASYNC],
      ["W", "W", "?worker=1", ""],
    ]) {
      const p = await abrirPagina(b, srv, lado, { dpr: 1, query, initExtra });
      G[chave].push(await colher(p));
      await p.ctx.close();
    }
  }
  for (let c = 0; c < G.V[0].length; c++) {
    const nome = G.V[0][c].nome;
    const cmp = (A, B) => {
      let difImg = 0, difEst = 0, maxPx = 0, maxCanal = 0;
      const exemplos = [];
      for (let k = 0; k < N; k++) {
        if (A[k][c].estado !== B[k][c].estado) difEst++;
        if (A[k][c].sha !== B[k][c].sha) {
          const d = diferenca(A[k][c].png, B[k][c].png, 6);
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
    const shasV = [...new Set(G.V.map((x) => x[c].sha))];
    const shasVT = [...new Set(G.VT.map((x) => x[c].sha))];
    const shasW = [...new Set(G.W.map((x) => x[c].sha))];
    const pura = new Set([...shasV, ...shasVT]);
    out.cenas.push({
      nome,
      shasV, shasVT, shasW,
      todosWNaPura: shasW.every((h) => pura.has(h)),
      V_VT: cmp(G.V, G.VT),
      V_W: cmp(G.V, G.W),
      VT_W: cmp(G.VT, G.W),
    });
  }
  console.log("webkit-barreira:", out.cenas.map((x) => ({
    cena: x.nome,
    V_VT: `${x.V_VT.difImg}/${N}(${x.V_VT.maxPx}px,Δ${x.V_VT.maxCanal})`,
    V_W: `${x.V_W.difImg}/${N}(${x.V_W.maxPx}px,Δ${x.V_W.maxCanal})`,
    VT_W: `${x.VT_W.difImg}/${N}(${x.VT_W.maxPx}px,Δ${x.VT_W.maxCanal})`,
    WNaPura: x.todosWNaPura,
  })));
} finally {
  await b.close();
  srv.fechar();
}

out.load1Fim = load1();
writeFileSync(saida, JSON.stringify(out, null, 2) + "\n");
console.log("salvo em:", saida);
