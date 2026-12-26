// W198: Experiência pura (~55 linhas de HTML + Canvas 2D padrão, ZERO código ou dado do GUDE GUDE)
// que demonstra a variação do rasterizador Canvas 2D do WebKit 27.2 conforme haja ou não
// uma fronteira assíncrona (requestAnimationFrame ou mensagem de Web Worker vazio) entre dois quadros
// que reutilizam um canvas auxiliar 520x520 com muitos blocos save/clip/darken/stroke/restore.
// No Chromium 159, os mesmos três modos dão 0 pixels de diferença.
// Uso: node bancada/w198/prova-webkit-puro.mjs [<saida.json>]
import { createServer } from "node:http";
import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { diferenca } from "../w186/png.mjs";
import { abrirNavegador } from "../w186/comum.mjs";

const { positionals: [saida = "/tmp/prova-webkit-puro.json"] } = parseArgs({ allowPositionals: true });

const HTML_PURO = `<!doctype html>
<meta charset="utf-8">
<style>html,body{margin:0;background:#000;overflow:hidden}canvas{display:block}</style>
<canvas id="tela" width="1280" height="800"></canvas>
<script>
const tela = document.getElementById("tela");
const ctx = tela.getContext("2d");
let aux = null;

function pintarRampaNoLadrilho(nGrupos, sementeBase, destinoTile) {
  if (!aux) { aux = document.createElement("canvas"); aux.width = aux.height = 520; }
  const g = aux.getContext("2d");
  const S = 1 / 32;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = "source-over";
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, 520, 520);
  g.setTransform(S, 0, 0, S, 4, 4);
  g.lineCap = "round";
  g.lineJoin = "round";

  for (let k = 0; k < nGrupos; k++) {
    const nPts = 14 + (k % 19);
    let x = ((k * 733 + sementeBase * 911) % 14500) + 600;
    let y = ((k * 997 + sementeBase * 577) % 14500) + 600;
    let ang = ((k * 1.13 + sementeBase * 0.7) % 6.2831853);
    const pts = [[x, y]];
    for (let i = 1; i < nPts; i++) {
      ang += Math.sin(i * 0.45 + k) * 0.28;
      x += Math.cos(ang) * 95;
      y += Math.sin(ang) * 95;
      pts.push([x, y]);
    }
    g.save();
    g.beginPath();
    for (let i = 0; i < pts.length; i++) (i ? g.lineTo(pts[i][0], pts[i][1]) : g.moveTo(pts[i][0], pts[i][1]));
    for (let i = pts.length - 1; i >= 0; i--) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1;
      g.lineTo(pts[i][0] - (dy / m) * 48, pts[i][1] + (dx / m) * 48);
    }
    g.closePath();
    g.clip();
    g.globalCompositeOperation = "darken";
    for (let s = 0; s < 12; s++) {
      const w = 80 - s * 5.1, c = Math.round(60 + s * 15);
      g.beginPath();
      for (let i = 0; i < pts.length; i++) (i ? g.lineTo(pts[i][0], pts[i][1]) : g.moveTo(pts[i][0], pts[i][1]));
      g.lineWidth = w;
      g.strokeStyle = "rgb(" + c + "," + (c + 3) + "," + (c + 9) + ")";
      g.stroke();
    }
    g.restore();
  }

  if (destinoTile) {
    const tg = destinoTile.getContext("2d");
    tg.setTransform(1, 0, 0, 1, 0, 0);
    tg.fillStyle = "rgb(83, 149, 225)";
    tg.fillRect(0, 0, 520, 520);
    tg.globalCompositeOperation = "multiply";
    tg.drawImage(aux, 0, 0);
    tg.globalCompositeOperation = "source-over";
    tg.setTransform(S, 0, 0, S, 4, 4);
    tg.strokeStyle = "#e2e8f0";
    tg.lineWidth = 18;
    tg.lineCap = "round";
    tg.beginPath();
    for (let k = 0; k < nGrupos; k++) {
      const x = ((k * 733 + sementeBase * 911) % 14500) + 600;
      const y = ((k * 997 + sementeBase * 577) % 14500) + 600;
      tg.moveTo(x, y); tg.lineTo(x + 220, y + 127);
    }
    tg.stroke();
  }
}

window.executar = async (modo) => {
  aux = null;
  const z = 0.022884810200469785;

  // Quadro A: pinta aux (80 grupos) e atualiza a tela visível
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "rgb(83, 149, 225)";
  ctx.fillRect(0, 0, 1280, 800);
  const tA = document.createElement("canvas"); tA.width = tA.height = 520;
  pintarRampaNoLadrilho(80, 1, tA);
  ctx.setTransform(z, 0, 0, z, 200, 90);
  ctx.drawImage(tA, 3, 3, 514, 514, 0, 0, 16384, 16384);

  // Fronteira entre Quadro A e Quadro B: lote síncrono vs requestAnimationFrame vs Worker de 1 linha
  if (modo === "raf") {
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
  } else if (modo === "worker") {
    const blob = new Blob(["onmessage=e=>postMessage(e.data)"], { type: "text/javascript" });
    const w = new Worker(URL.createObjectURL(blob));
    await new Promise((ok) => { w.onmessage = () => { w.terminate(); ok(); }; w.postMessage(1); });
  }

  // Quadro B: reutiliza aux (240 grupos, exatamente os mesmos números nos 3 modos!)
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "rgb(83, 149, 225)";
  ctx.fillRect(0, 0, 1280, 800);
  const tB = document.createElement("canvas"); tB.width = tB.height = 520;
  pintarRampaNoLadrilho(240, 2, tB);
  ctx.setTransform(z, 0, 0, z, 575.1376625456442, 91.28280660672061);
  ctx.drawImage(tB, 3, 3, 514, 514, 0, 0, 16384, 16384);

  await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
  const d = tB.getContext("2d").getImageData(0, 0, 520, 520).data;
  let h = 0x811c9dc5;
  for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 0x01000193);
  return (h >>> 0).toString(16);
};
</script>
`;

const srv = createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
  res.end(HTML_PURO);
});
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
const url = `http://127.0.0.1:${srv.address().port}/`;

const resultado = {};
try {
  for (const motor of ["webkit", "chromium"]) {
    const { b, info } = await abrirNavegador(motor);
    try {
      const cap = {};
      for (const modo of ["sincrono", "sincrono2", "raf", "worker"]) {
        const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
        const page = await ctx.newPage();
        await page.goto(url, { waitUntil: "load" });
        const m = modo === "sincrono2" ? "sincrono" : modo;
        const hashTile = await page.evaluate((m) => window.executar(m), m);
        const png = await page.screenshot({ animations: "disabled" });
        cap[modo] = { hashTile, png };
        await ctx.close();
      }
      resultado[motor] = {
        versao: info.versao,
        hashesTileB: Object.fromEntries(Object.entries(cap).map(([k, v]) => [k, v.hashTile])),
        sincrono_vs_sincrono2: diferenca(cap.sincrono.png, cap.sincrono2.png),
        sincrono_vs_raf: diferenca(cap.sincrono.png, cap.raf.png),
        sincrono_vs_worker: diferenca(cap.sincrono.png, cap.worker.png),
        raf_vs_worker: diferenca(cap.raf.png, cap.worker.png),
      };
    } finally {
      await b.close();
    }
  }
} finally {
  srv.closeAllConnections();
  srv.close();
}

writeFileSync(saida, JSON.stringify(resultado, null, 2) + "\n");
console.log(JSON.stringify(resultado, null, 2));
