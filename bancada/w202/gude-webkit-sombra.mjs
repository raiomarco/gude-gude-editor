// W202 — Prova de taxa no WebKit (sombra das rampas em 3D):
// Repete a v3.0 pura contra ela mesma (síncrona V vs V2 e com pausa/rAF entre quadros VP vs VP2),
// compara V vs VP (efeito da pausa na própria pura), V vs C (candidata na página),
// V vs W (candidata com ?worker=1) e VP vs W (pura com pausa vs Worker).
// Conta todas as taxas e registra hashes, pixels e assinaturas físicas.
// Uso: node bancada/w202/gude-webkit-sombra.mjs <saida.json> [--n 10] [--pistas freio-e-barreira,cima4-corte,tudo-caro]
import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { diferenca } from "./gude-png.mjs";
import {
  BASE, CAND, abrirNavegador, abrirPagina, abrirPista, clicar, foto, load1,
  longe, mouseMove, rodar, servir,
} from "./gude-comum.mjs";

const { values: o, positionals: [saida] } = parseArgs({
  allowPositionals: true,
  options: {
    n: { type: "string", default: "10" },
    pistas: { type: "string", default: "freio-e-barreira,cima4-corte,tudo-caro" },
  },
});
if (!saida) throw new Error("uso: node gude-webkit-sombra.mjs <saida.json> [--n 10]");

const N = +o.n;
const pistas = o.pistas.split(",").map((s) => s.trim()).filter(Boolean);

async function colherCenas(p, pista) {
  const { page } = p;
  const l = [];
  const f = (nome) => foto(p, nome, l);
  const ler = (e, a) => page.evaluate(e, a);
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
  await modo("3d");
  await f("largada, 3D");
  await ler(() => {
    const t = testeDoEditor;
    const v = t.sim.bolinhas.filter((b) => b.viva);
    const b = v[v.length >> 1];
    F.cam = { ...t.cam };
    if (b) Object.assign(t.cam, { x: b.x, y: b.y, zoom: 0.85 });
  });
  await f("largada, 3D de perto");
  await modo("simples");
  await ler(() => { Object.assign(testeDoEditor.cam, F.cam); });

  await clicar(p, "#teste-largar");
  await mouseMove(p, longe);
  const passoAlvo = pista === "freio-e-barreira" ? 220 : 420;
  await ler((alvo) => F.ateExato(alvo), passoAlvo);
  await f(`passo ${passoAlvo}, 2D`);
  await modo("3d");
  await f(`passo ${passoAlvo}, 3D`);

  return l;
}

const specs = {
  V: { ref: BASE },
  C: { ref: CAND },
  W: { ref: CAND, sondaWorker: true },
};

const srv = await servir(specs);
const { b, info } = await abrirNavegador("webkit");
const relatorio = {
  prova: "webkit-sombra-taxas",
  base: BASE.slice(0, 8),
  candidata: CAND.slice(0, 8),
  ...info,
  repeticoes: N,
  load1Inicio: load1(),
  pistas: {},
};

try {
  for (const pista of pistas) {
    const tomadas = { Va: [], Vb: [], VPa: [], VPb: [], C: [], W: [] };
    for (let k = 0; k < N; k++) {
      for (const [chave, lado, query, pausa] of [
        ["Va", "V", "", false],
        ["Vb", "V", "", false],
        ["VPa", "V", "", true],
        ["VPb", "V", "", true],
        ["C", "C", "", false],
        ["W", "W", "?worker=1", false],
      ]) {
        const p = await abrirPagina(b, srv, lado, {
          dpr: 1,
          query,
          initExtra: pausa ? "window.F.pausaEntreQuadros = true;" : "",
        });
        const l = await colherCenas(p, pista);
        await p.ctx.close();
        tomadas[chave].push(l);
      }
    }

    const numCenas = tomadas.Va[0].length;
    const porCena = [];
    for (let c = 0; c < numCenas; c++) {
      const nome = tomadas.Va[0][c].nome;
      const comparar = (listaA, listaB) => {
        let difImg = 0, difEst = 0, maxPx = 0, maxCanal = 0;
        const exemplos = [];
        for (let k = 0; k < N; k++) {
          const a = listaA[k][c], bb = listaB[k][c];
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

      const shas = (lista) => [...new Set(lista.map((l) => l[c].sha))];
      const shasV = new Set([...shas(tomadas.Va), ...shas(tomadas.Vb)]);
      const shasVP = new Set([...shas(tomadas.VPa), ...shas(tomadas.VPb)]);
      const shasPuraTodos = new Set([...shasV, ...shasVP]);
      const shasC = shas(tomadas.C);
      const shasW = shas(tomadas.W);

      porCena.push({
        idx: c,
        nome,
        shasV: [...shasV],
        shasVP: [...shasVP],
        shasC,
        shasW,
        todosCNaPura: shasC.every((h) => shasPuraTodos.has(h)),
        todosWNaPura: shasW.every((h) => shasPuraTodos.has(h)),
        VV: comparar(tomadas.Va, tomadas.Vb),
        VPVP: comparar(tomadas.VPa, tomadas.VPb),
        V_vs_VP: comparar(tomadas.Va, tomadas.VPa),
        V_vs_C: comparar(tomadas.Va, tomadas.C),
        V_vs_W: comparar(tomadas.Va, tomadas.W),
        VP_vs_W: comparar(tomadas.VPa, tomadas.W),
      });
    }
    relatorio.pistas[pista] = porCena;
    console.log(
      "webkit-sombra",
      pista,
      porCena.map((x) => ({
        cena: x.nome,
        VV: `${x.VV.difImg}/${N}`,
        VPVP: `${x.VPVP.difImg}/${N}`,
        V_VP: `${x.V_vs_VP.difImg}/${N}(${x.V_vs_VP.maxPx}px)`,
        V_C: `${x.V_vs_C.difImg}/${N}(${x.V_vs_C.maxPx}px)`,
        V_W: `${x.V_vs_W.difImg}/${N}(${x.V_vs_W.maxPx}px)`,
        VP_W: `${x.VP_vs_W.difImg}/${N}(${x.VP_vs_W.maxPx}px)`,
        estOk: x.V_vs_C.difEst === 0 && x.V_vs_W.difEst === 0,
        WNaPura: x.todosWNaPura,
      }))
    );
  }
} finally {
  await b.close();
  srv.fechar();
}

relatorio.load1Fim = load1();
writeFileSync(saida, JSON.stringify(relatorio, null, 2) + "\n");
console.log("webkit-sombra salvo em:", saida);
