// F136 — Prova 2: Hash RGBA do #ed-tela durante e depois do arrasto, nas 3 pistas, software DPR 1, 5 tomadas por caso.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createReadStream, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [baseArg, alvoArg] = process.argv.slice(2);
if (!baseArg || !alvoArg) {
  console.error("Uso: node imagem-arrasto.mjs <pasta-base> <pasta-alvo>");
  process.exit(2);
}
const raizes = [path.resolve(baseArg), path.resolve(alvoArg)];
const dirBancada = path.resolve(new URL("../..", import.meta.url).pathname);

const corePath = process.env.PLAYWRIGHT_CORE ||
  path.join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs");
const { chromium } = await import(pathToFileURL(corePath).href);

const pistasExtras = {
  "tudo-caro": JSON.parse(readFileSync(path.join(dirBancada, "pistas-estresse/tudo-caro.json"), "utf8")),
  "canhoes-198": JSON.parse(readFileSync(path.join(dirBancada, "pistas-estresse/canhoes-198.json"), "utf8")),
};

const server = createServer((req, res) => {
  const [idxStr, ...partes] = new URL(req.url, "http://127.0.0.1").pathname.slice(1).split("/");
  const raiz = raizes[Number(idxStr)], nome = partes.join("/");
  if (!raiz || !nome || nome.includes("..")) { res.writeHead(404).end(); return; }
  const ext = path.extname(nome);
  res.setHeader("Content-Type", ({ ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2" })[ext] || "application/octet-stream");
  const arq = path.join(raiz, nome);
  if (nome === "editor.js") {
    const fonte = readFileSync(arq, "utf8");
    res.end(fonte + "\nwindow.__f136 = { quadro, abrirDefinicao, reanalisar, paraTela, blocoEm };\n");
    return;
  }
  createReadStream(arq).on("error", () => res.writeHead(404).end()).pipe(res);
});

await new Promise((resolve, reject) => server.once("error", reject).listen(0, "127.0.0.1", resolve));
const origem = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROMIUM || path.join(dirBancada, "f136/roteiros/navegador.sh"),
  args: ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"],
});

try {
  const cdpBrowser = await browser.newBrowserCDPSession();
  const { gpu } = await cdpBrowser.send("SystemInfo.getInfo");
  await cdpBrowser.detach();
  assert.notEqual(gpu.featureStatus["2d_canvas"], "enabled", "Esperava rasterização 2D em software");

  async function capturarTomada(lado, nomePista) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    await ctx.route("**/*", (r) => (r.request().url().startsWith(origem + "/") ? r.continue() : r.abort()));
    await ctx.addInitScript({
      content: `
        window.requestAnimationFrame = () => 0;
        let __relogio = 2000;
        performance.now = () => { __relogio += 1; return __relogio; };
        window.__fixarRelogio = (t) => { __relogio = t; };
      `,
    });
    const page = await ctx.newPage();
    try {
      await page.goto(`${origem}/${lado}/index.html`, { waitUntil: "load" });
      const plano = await page.evaluate(async ({ nomePista, extras }) => {
        window.B = await import("./blocos.js");
        window.ed = window.editorDeCima;
        await document.fonts.ready;
        document.querySelector(".ext-botoes button").click();
        document.querySelector("#ed-atalhos").hidden = true;

        const { B, ed, __f136 } = window;
        window.__fixarRelogio(3000);
        const def = nomePista === "cima4" ? B.PISTAS_OFICIAIS.cima4 : extras[nomePista];
        __f136.abrirDefinicao(def);
        document.getElementById("ed-ima").checked = true;
        document.querySelector("#ed-atalhos").hidden = true;

        const r = document.getElementById("ed-tela").getBoundingClientRect();
        const paraClient = (wx, wy) => {
          const [sx, sy] = __f136.paraTela(wx, wy);
          return [r.left + sx, r.top + sy];
        };
        const pontoDePega = (id) => {
          const info = ed.analise.pista.blocos.find((b) => b.id === id);
          for (const f of info.formas) {
            let sx = 0, sy = 0;
            for (const [x, y] of f) { sx += x; sy += y; }
            const cand = [sx / f.length, sy / f.length];
            if (__f136.blocoEm(cand[0], cand[1]) === id) return cand;
          }
          throw new Error(`Não achou ponto clicável no bloco ${id}`);
        };

        if (nomePista === "canhoes-198") {
          const cMov = ed.rascunho.blocos.find((b) => b.tipo === "canhao" && b.id === 12) || ed.rascunho.blocos[5];
          const cAlvo = ed.rascunho.blocos.find((b) => b.tipo === "canhao" && b.id !== cMov.id && Math.hypot(b.x - cMov.x, b.y - cMov.y) < 3500) || ed.rascunho.blocos[6];
          const pega = pontoDePega(cMov.id);
          const conMov = B.conexoesDoBloco(cMov).entrada, conAlvo = B.conexoesDoBloco(cAlvo).saida;
          const dx = conAlvo.p[0] + 18 - conMov.p[0], dy = conAlvo.p[1] - 12 - conMov.p[1];
          const fimW = [pega[0] + dx, pega[1] + dy];
          ed.cam.x = (pega[0] + fimW[0]) / 2;
          ed.cam.y = (pega[1] + fimW[1]) / 2 + 180;
          ed.cam.zoom = 0.25;
          window.__fixarRelogio(3200);
          __f136.quadro(3200);
          return {
            shift: false,
            inicio: paraClient(pega[0], pega[1]),
            durante1: paraClient(pega[0] + 320, pega[1] - 260),
            durante2: paraClient((pega[0] + fimW[0]) / 2 + 140, (pega[1] + fimW[1]) / 2 - 110),
            durante3Ima: paraClient(fimW[0], fimW[1]),
          };
        }

        if (nomePista === "cima4") {
          const comeco = ed.rascunho.blocos[0];
          const reta = ed.rascunho.blocos.find((b, idx) => idx > 3 && b.tipo === "reta");
          const sComeco = B.conexoesDoBloco(comeco).saida;
          ed.rascunho.blocos[1].x += 1800; ed.rascunho.blocos[1].y -= 1800;
          reta.x = comeco.x + 680; reta.y = comeco.y - 340;
          window.__fixarRelogio(3100);
          __f136.reanalisar();
          const pega = pontoDePega(reta.id);
          const eReta = B.conexoesDoBloco(reta).entrada;
          const dx = sComeco.p[0] + 16 - eReta.p[0], dy = sComeco.p[1] - 10 - eReta.p[1];
          const fimW = [pega[0] + dx, pega[1] + dy];
          ed.cam.x = (pega[0] + fimW[0]) / 2; ed.cam.y = (pega[1] + fimW[1]) / 2 + 120; ed.cam.zoom = 0.45;
          window.__fixarRelogio(3200);
          __f136.quadro(3200);
          return {
            shift: true,
            inicio: paraClient(pega[0], pega[1]),
            durante1: paraClient(pega[0] - 210, pega[1] - 120),
            durante2: paraClient((pega[0] + fimW[0]) / 2, (pega[1] + fimW[1]) / 2 - 110),
            durante3Ima: paraClient(fimW[0], fimW[1]),
          };
        }

        const comeco = ed.rascunho.blocos[0];
        const peca = ed.rascunho.blocos[1];
        ed.rascunho.blocos[2].x += 1800; ed.rascunho.blocos[2].y += 1800;
        const alvoS = B.conexoesDoBloco(comeco).saida;
        peca.x = alvoS.p[0] + 560; peca.y = alvoS.p[1] - 340;
        window.__fixarRelogio(3100);
        __f136.reanalisar();
        const pega = pontoDePega(peca.id);
        const ePeca = B.conexoesDoBloco(peca).entrada;
        const dx = alvoS.p[0] - 12 - ePeca.p[0], dy = alvoS.p[1] + 14 - ePeca.p[1];
        const fimW = [pega[0] + dx, pega[1] + dy];
        ed.cam.x = (pega[0] + fimW[0]) / 2; ed.cam.y = (pega[1] + fimW[1]) / 2 + 120; ed.cam.zoom = 0.45;
        window.__fixarRelogio(3200);
        __f136.quadro(3200);
        return {
          shift: true,
          inicio: paraClient(pega[0], pega[1]),
          durante1: paraClient(pega[0] - 160, pega[1] - 110),
          durante2: paraClient((pega[0] + fimW[0]) / 2, (pega[1] + fimW[1]) / 2 - 110),
          durante3Ima: paraClient(fimW[0], fimW[1]),
        };
      }, { nomePista, extras: pistasExtras });

      const hashTela = async (tempo) => {
        const rgbaBase64 = await page.evaluate((t) => {
          window.__fixarRelogio(t);
          window.__f136.quadro(t);
          const tela = document.getElementById("ed-tela");
          const ctx2d = tela.getContext("2d");
          const bytes = ctx2d.getImageData(0, 0, tela.width, tela.height).data;
          // Calcula FNV-1a 64-bit e retorna também buffer para SHA-256 no Node via dataURL sem perda
          return tela.toDataURL("image/png");
        }, tempo);
        // Decodificamos também os bytes RGBA direto num digest SHA-256 dentro do evaluate para evitar tráfego de 4MB × 60
        const shaRgba = await page.evaluate(async () => {
          const tela = document.getElementById("ed-tela");
          const bytes = tela.getContext("2d").getImageData(0, 0, tela.width, tela.height).data;
          const digest = await crypto.subtle.digest("SHA-256", bytes);
          return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
        });
        return { shaRgba, shaPng: createHash("sha256").update(rgbaBase64).digest("hex") };
      };

      if (plano.shift) await page.keyboard.down("Shift");
      await page.mouse.move(...plano.inicio);
      await page.mouse.down();

      await page.mouse.move(...plano.durante1, { steps: 2 });
      const qDurante1 = await hashTela(4000);

      await page.mouse.move(...plano.durante2, { steps: 2 });
      const qDurante2 = await hashTela(4050);

      await page.mouse.move(...plano.durante3Ima, { steps: 2 });
      const qDuranteIma = await hashTela(4100);

      await page.mouse.up();
      if (plano.shift) await page.keyboard.up("Shift");

      const qDepoisSoltar = await hashTela(4150);
      const qDepoisEstavel = await hashTela(4400);

      return {
        durante1: qDurante1.shaRgba,
        durante2: qDurante2.shaRgba,
        duranteIma: qDuranteIma.shaRgba,
        depoisSoltar: qDepoisSoltar.shaRgba,
        depoisEstavel: qDepoisEstavel.shaRgba,
      };
    } finally {
      await ctx.close();
    }
  }

  for (const nomePista of ["tudo-caro", "cima4", "canhoes-198"]) {
    const tomadasBase = [], tomadasAlvo = [];
    for (let t = 1; t <= 5; t++) {
      // Intercala ordem nas tomadas pares/ímpares
      if (t % 2 === 1) {
        tomadasBase.push(await capturarTomada(0, nomePista));
        tomadasAlvo.push(await capturarTomada(1, nomePista));
      } else {
        tomadasAlvo.push(await capturarTomada(1, nomePista));
        tomadasBase.push(await capturarTomada(0, nomePista));
      }
      assert.deepEqual(tomadasBase.at(-1), tomadasBase[0], `Base variou consigo mesma em ${nomePista} tomada ${t}`);
      assert.deepEqual(tomadasAlvo.at(-1), tomadasBase[0], `Imagem RGBA do #ed-tela divergiu em ${nomePista} tomada ${t}`);
    }
    console.log(JSON.stringify({
      prova: "imagem-arrasto",
      pista: nomePista,
      raster: "software",
      dpr: 1,
      tomadas: 5,
      quadrosPorTomada: 5,
      diferencas: 0,
      hashesRgba: tomadasAlvo[0],
    }));
  }
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
