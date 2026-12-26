// W198: Ablação de camadas e 25 tomadas rápidas na 3ª cena (tudo-caro, "largada, 3D de perto", caixa [608,640,608,643]).
// Uso: node bancada/w198/tc-ablacao.mjs [<saida.json>] [--n 25]
import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { diferenca } from "../w186/png.mjs";
import {
  BASE, CAND, abrirNavegador, abrirPagina, abrirPista, clicar,
  foto, lerLado, longe, rodar, servir,
} from "../w186/comum.mjs";

const { values: o, positionals: [saida = "/tmp/tc-ablacao.json"] } = parseArgs({
  allowPositionals: true,
  options: { n: { type: "string", default: "25" } },
});
const N = +o.n;

const srv = await servir({
  V: lerLado(BASE),
  W: lerLado(CAND, { sondaAssinaturaWorker: true }),
});

const { b, info } = await abrirNavegador("webkit");
const out = { info, base: BASE, candidata: CAND, repeticoes: N };

try {
  const p = await abrirPagina(b, srv, "V", { dpr: 1 });
  const l = [];
  await abrirPista(p.page, "tudo-caro");
  await clicar(p, "#ed-testar");
  await p.page.waitForFunction(() => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled, null, { polling: 50, timeout: 60000 });
  await p.page.mouse.move(...longe);
  await rodar(p.page, 2);
  await foto(p, "largada, 2D", l);
  await clicar(p, '[data-modo="3d"]');
  await p.page.mouse.move(...longe);
  await rodar(p.page, 1);
  await foto(p, "largada, 3D", l);
  await p.page.evaluate(() => {
    const t = testeDoEditor;
    const v = t.sim.bolinhas.filter((b) => b.viva);
    const b = v[v.length >> 1];
    F.cam = { ...t.cam };
    if (b) Object.assign(t.cam, { x: b.x, y: b.y, zoom: 0.8 });
  });
  await foto(p, "largada, 3D de perto", l);

  out.ablacao = await p.page.evaluate(async () => {
    const ler4 = () => {
      const g = document.getElementById("teste-tela").getContext("2d");
      return [640, 641, 642, 643].map((y) => [y, ...g.getImageData(608, y, 1, 1).data]);
    };
    const original = ler4();
    const t = testeDoEditor, d = t.desenho;
    d.pular = new Set(["bolinhas"]);
    await F.rodar(1, 0);
    const semBolinhas = ler4();
    d.pular = new Set();
    const z = t.cam.zoom, alvosBolinhas = [];
    for (const bol of t.sim.bolinhas) {
      if (!bol.viva) continue;
      const sxSombra = 640 + (bol.x - t.cam.x) * z, sySombra = 400 + (bol.y - t.cam.y) * z;
      const sxCorpo = 640 + (bol.x - 0.16 * 14 - t.cam.x) * z, syCorpo = 400 + (bol.y - 0.34 * 14 - t.cam.y) * z;
      if (Math.hypot(sxSombra - 608, sySombra - 641.5) < 30 || Math.hypot(sxCorpo - 608, syCorpo - 641.5) < 30) {
        alvosBolinhas.push({
          id: bol.id, skin: bol.skin,
          telaSombra: [Number(sxSombra.toFixed(2)), Number(sySombra.toFixed(2))],
          telaCorpo: [Number(sxCorpo.toFixed(2)), Number(syCorpo.toFixed(2))],
          raioTela: 14 * z,
        });
      }
    }
    return { original, semBolinhas, alvosBolinhas };
  });
  await p.ctx.close();

  const shasV = new Map(), shasW = new Map();
  let pngRef = null;
  const difsV = [], difsW = [];
  for (let k = 0; k < N; k++) {
    for (const [lado, usaW] of [["V", false], ["W", true]]) {
      const pk = await abrirPagina(b, srv, lado, { dpr: 1, query: usaW ? "?worker=1" : "" });
      const lk = [];
      await abrirPista(pk.page, "tudo-caro");
      await clicar(pk, "#ed-testar");
      await pk.page.waitForFunction(() => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled, null, { polling: 50, timeout: 60000 });
      await pk.page.mouse.move(...longe);
      await rodar(pk.page, 2);
      await foto(pk, "largada, 2D", lk, { usarSondaWorker: usaW });
      await clicar(pk, '[data-modo="3d"]');
      await pk.page.mouse.move(...longe);
      await rodar(pk.page, 1);
      await foto(pk, "largada, 3D", lk, { usarSondaWorker: usaW });
      await pk.page.evaluate(() => {
        const t = testeDoEditor;
        const v = t.sim.bolinhas.filter((b) => b.viva);
        const b = v[v.length >> 1];
        F.cam = { ...t.cam };
        if (b) Object.assign(t.cam, { x: b.x, y: b.y, zoom: 0.8 });
      });
      await foto(pk, "largada, 3D de perto", lk, { usarSondaWorker: usaW });
      const c2 = lk[2];
      if (!pngRef) pngRef = c2.png;
      const mapa = usaW ? shasW : shasV;
      mapa.set(c2.sha, (mapa.get(c2.sha) || 0) + 1);
      const d = diferenca(pngRef, c2.png);
      if (d.n > 0) (usaW ? difsW : difsV).push({ k, ...d });
      await pk.ctx.close();
    }
  }
  out.repeticoes = { shasV: Object.fromEntries(shasV), shasW: Object.fromEntries(shasW), difsV, difsW };
} finally {
  await b.close();
  srv.fechar();
}

writeFileSync(saida, JSON.stringify(out, null, 2) + "\n");
console.log(JSON.stringify(out, null, 2));
