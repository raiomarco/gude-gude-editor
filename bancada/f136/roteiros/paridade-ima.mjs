// F136 — Prova 1: Paridade determinística de imaPara (>= 600 cenários) + 3 arrastos reais no Chromium.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createReadStream, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createServer } from "node:http";
import { homedir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [baseArg, ...alvosArgs] = process.argv.slice(2);
if (!baseArg || !alvosArgs.length) {
  console.error("Uso: node paridade-ima.mjs <pasta-base> <pasta-alvo> [<pasta-alvo2>...]");
  process.exit(2);
}
const raizes = [baseArg, ...alvosArgs].map((p) => path.resolve(p));
const dirBancada = path.resolve(new URL("../..", import.meta.url).pathname);
const sha256 = (s) => createHash("sha256").update(s).digest("hex");

function serializarIma(r) {
  if (r === null) return "null";
  const norm = (v) => (typeof v === "number" && Object.is(v, -0) ? "-0" : v);
  return JSON.stringify(
    { giro: r.giro, de: r.de, para: r.para, W: r.W, ajuste: r.ajuste, falta: r.falta },
    (_, v) => norm(v)
  );
}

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
    res.end(fonte + "\nwindow.__f136 = { quadro, abrirDefinicao, reanalisar, reanalisarRapido, paraTela, paraMundo, blocoEm, areaLivre, marcar: (ids) => { marcados = new Set(ids); } };\n");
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
  async function abrirPagina(lado) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    await ctx.route("**/*", (r) => (r.request().url().startsWith(origem + "/") ? r.continue() : r.abort()));
    await ctx.addInitScript({
      content: `
        window.requestAnimationFrame = () => 0;
        let __relogio = 1000;
        performance.now = () => __relogio;
        window.__setRelogio = (t) => { __relogio = t; };
        window.__avancarRelogio = (dt) => { __relogio += dt; return __relogio; };
      `,
    });
    const page = await ctx.newPage();
    await page.goto(`${origem}/${lado}/index.html`, { waitUntil: "load" });
    await page.evaluate(async () => {
      window.B = await import("./blocos.js");
      window.C = await import("./codigo.js");
      window.ed = window.editorDeCima;
      await document.fonts.ready;
      document.querySelector(".ext-botoes button").click();
      document.querySelector("#ed-atalhos").hidden = true;
    });
    return page;
  }

  // Roda a bateria completa de cenários determinísticos na página de um lado
  async function rodarCenariosIma(page) {
    return await page.evaluate((extras) => {
      const { B, ed, __f136 } = window;
      const resultados = [];

      // PRNG determinístico Mulberry32
      let seed = 136297;
      const rnd = () => {
        seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };

      const registrar = (categoria, nome, movendoIds, zoom, imaLigado = true) => {
        document.getElementById("ed-ima").checked = imaLigado;
        ed.cam.zoom = zoom;
        const r = ed.imaPara(new Set(movendoIds));
        const bruto = JSON.stringify(r, (_, v) => (typeof v === "number" && Object.is(v, -0) ? "-0" : v));
        const campos = r === null ? "null" : JSON.stringify(
          { giro: r.giro, de: r.de, para: r.para, W: r.W, ajuste: r.ajuste, falta: r.falta },
          (_, v) => (typeof v === "number" && Object.is(v, -0) ? "-0" : v)
        );
        resultados.push({
          categoria,
          nome,
          bruto,
          campos,
          encaixou: r !== null,
          temAjuste: !!(r && r.ajuste),
          temFalta: !!(r && r.falta),
        });
      };

      const carregar = (def) => {
        __f136.abrirDefinicao(def);
        document.getElementById("ed-ima").checked = true;
      };

      const todasPistas = [
        ["cima1", B.PISTAS_OFICIAIS.cima1],
        ["cima2", B.PISTAS_OFICIAIS.cima2],
        ["cima3", B.PISTAS_OFICIAIS.cima3],
        ["cima4", B.PISTAS_OFICIAIS.cima4],
        ["tudo-caro", extras["tudo-caro"]],
        ["canhoes-198", extras["canhoes-198"]],
      ];

      const zooms = [0.08, 0.15, 0.3, 0.55, 0.7, 1.0];
      const tamanhosGrupo = [1, 5, 20, 50];

      // 1) Cenários nas 6 pistas (3 pedidas + oficiais), grupos 1/5/20/50, zooms 0.08..1.0, perto e longe
      for (const [idPista, defOrig] of todasPistas) {
        for (const variante of ["original", "semi-solta"]) {
          carregar(defOrig);
          if (variante === "semi-solta") {
            // Desloca 1 a cada 4 blocos para criar dezenas de pontas livres reais na pista
            ed.rascunho.blocos.forEach((b, k) => {
              if (k > 0 && k % 4 === 0) {
                b.x += 260 + (k % 5) * 45;
                b.y -= 210 + (k % 3) * 55;
              }
            });
            __f136.reanalisarRapido();
          }
          const estadoBase = ed.rascunho.blocos.map((b) => ({ id: b.id, x: b.x, y: b.y, giro: b.params.giro || 0 }));
          const restaurar = () => {
            for (let i = 0; i < estadoBase.length; i++) {
              const b = ed.rascunho.blocos[i], s = estadoBase[i];
              b.x = s.x; b.y = s.y; b.params.giro = s.giro;
            }
          };
          const N = ed.rascunho.blocos.length;

          for (const tam of tamanhosGrupo) {
            if (tam >= N) continue;
            // Escolhe 2 grupos distintos desse tamanho (um contíguo, um salteado)
            const inicio = Math.max(1, Math.floor(rnd() * (N - tam)));
            const contiguo = ed.rascunho.blocos.slice(inicio, inicio + tam).map((b) => b.id);
            const salteado = [];
            const passo = Math.max(1, Math.floor((N - 1) / tam));
            for (let k = 0; k < tam; k++) salteado.push(ed.rascunho.blocos[(1 + k * passo) % N].id);

            for (const [rotuloGrupo, ids] of [["cont", contiguo], ["salt", salteado]]) {
              const setMov = new Set(ids);
              // Acha uma ponta parada livre de referência para posicionar perto
              const ocup = new Set();
              for (const [a, b, i, j] of ed.analise.ligacoes || []) {
                if (!setMov.has(a) && !setMov.has(b)) { ocup.add(`${a}:s${i}`); ocup.add(`${b}:e${j}`); }
              }
              let alvoSaida = null, alvoEntrada = null;
              for (const q of ed.rascunho.blocos) {
                if (setMov.has(q.id)) continue;
                const kc = B.conexoesDoBloco(q);
                kc.saidas.forEach((s, i) => { if (!alvoSaida && !ocup.has(`${q.id}:s${i}`)) alvoSaida = s; });
                kc.entradas.forEach((e, j) => { if (!alvoEntrada && !ocup.has(`${q.id}:e${j}`)) alvoEntrada = e; });
                if (alvoSaida && alvoEntrada) break;
              }
              const b0 = ed.rascunho.blocos.find((b) => b.id === ids[0]);
              const c0 = B.conexoesDoBloco(b0);
              const minhaRef = c0.entrada || c0.saida;

              for (let zi = 0; zi < zooms.length; zi++) {
                const z = zooms[zi];
                // Subcaso A: perto de ponta livre (distância dentro do alcance)
                restaurar();
                const alvo = (c0.entrada && alvoSaida) ? alvoSaida : (c0.saida && alvoEntrada) ? alvoEntrada : null;
                if (minhaRef && alvo) {
                  const folga = (12 + (zi * 9) % 52) / z;
                  const ang = (zi * 1.1) + (tam * 0.3);
                  const dx = alvo.p[0] - minhaRef.p[0] + Math.cos(ang) * folga;
                  const dy = alvo.p[1] - minhaRef.p[1] + Math.sin(ang) * folga;
                  for (const b of ed.rascunho.blocos) if (setMov.has(b.id)) { b.x += dx; b.y += dy; }
                } else {
                  const dx = (rnd() - 0.5) * 40 / z, dy = (rnd() - 0.5) * 40 / z;
                  for (const b of ed.rascunho.blocos) if (setMov.has(b.id)) { b.x += dx; b.y += dy; }
                }
                registrar("pistas-perto", `${idPista}/${variante}/g${tam}-${rotuloGrupo}/z${z}`, ids, z);

                // Subcaso B: longe (no vazio, fora de alcance) — em metade dos zooms para variar bem
                if (zi % 2 === 0) {
                  restaurar();
                  for (const b of ed.rascunho.blocos) if (setMov.has(b.id)) { b.x += 45000; b.y -= 45000; }
                  registrar("pistas-longe", `${idPista}/${variante}/g${tam}-${rotuloGrupo}/z${z}/longe`, ids, z);
                }
              }
            }
          }
          restaurar();
        }
      }

      // Helper para criar blocos sintéticos com coordenadas exatas
      const retaEm = (id, x, y, giro = 0, comprimento = 300, corredor = 160) => {
        const b = B.blocoNovo("reta", id, 0, 0, giro);
        b.params.comprimento = comprimento;
        b.params.corredor = corredor;
        // Na reta com giro=0, geometriaDoBloco põe entrada em (-comp/2, 0)? Vamos alinhar entrada exata em (x, y)!
        B.encaixar(b, "entrada", 0, { p: [x, y], t: (giro * Math.PI) / 180, W: corredor });
        return b;
      };
      // Reta com SAÍDA exatamente em (sx, sy) e direção giro°
      const retaComSaidaEm = (id, sx, sy, giro = 0, comprimento = 300, corredor = 160) => {
        const b = B.blocoNovo("reta", id, 0, 0, giro);
        b.params.comprimento = comprimento;
        b.params.corredor = corredor;
        B.encaixar(b, "saida", 0, { p: [sx, sy], t: (giro * Math.PI) / 180, W: corredor });
        return b;
      };
      // Enchimento de blocos parados longe (para ativar grade >= 16 pontas sem interferir perto da origem)
      const enchimentoLonge = (idInicial, quantos) => {
        const arr = [];
        for (let k = 0; k < quantos; k++) {
          arr.push(retaEm(idInicial + k, 12000 + k * 500, 12000 + (k % 5) * 500, 0, 200));
        }
        return arr;
      };

      // 2) EMPATES CONSTRUÍDOS DE PROPÓSITO: todos os 5 níveis de (mIdx, qi, ordLado, mi, idx), com <16 e >=16 pontas!
      for (const nExtras of [0, 15, 20]) {
        // 2a) Empate exato em qi (duas saídas paradas equidistantes em células opostas da grade)
        for (const inverterParados of [false, true]) {
          // Entrada movida em (0, 0); saída A em (+30, +40) [d=50], saída B em (-40, -30) [d=50]
          const mov = retaEm(1, 0, 0, 0, 300);
          const qA = retaComSaidaEm(2, 30, 40, 0, 300);
          const qB = retaComSaidaEm(3, -40, -30, 90, 300);
          const parados = inverterParados ? [qB, qA] : [qA, qB];
          carregar({ nome: "Empate qi", tema: "classico", blocos: [mov, ...parados, ...enchimentoLonge(100, nExtras)] });
          for (const z of [0.2, 0.7, 1.0]) {
            registrar("empate-qi", `qi/inv-${inverterParados}/ext-${nExtras}/z${z}`, [1], z);
          }
        }

        // 2b) Empate exato em mIdx (dois blocos movidos soltos equidistantes de duas saídas paradas)
        for (const ordemMov of [[1, 2], [2, 1]]) {
          const m1 = retaEm(1, 0, 0, 0, 300);         // entrada em (0,0) -> d=25 de (15,20)
          const m2 = retaEm(2, 2000, 2000, 0, 300);   // entrada em (2000,2000) -> d=25 de (1980,1985)
          const q1 = retaComSaidaEm(3, 15, 20, 0, 300);
          const q2 = retaComSaidaEm(4, 1980, 1985, 45, 300);
          carregar({ nome: "Empate mIdx", tema: "classico", blocos: [m1, m2, q2, q1, ...enchimentoLonge(100, nExtras)] });
          for (const z of [0.1, 0.8, 1.0]) {
            registrar("empate-mIdx", `mIdx/${ordemMov.join("-")}/ext-${nExtras}/z${z}`, ordemMov, z);
          }
        }

        // 2c) Empate exato em ordLado vs qi!
        // Bloco movido: entrada em (0,0), saída em (300,0).
        // qSaida tem saída em (0, 24) [d=24, ordLado=0]. qEntrada tem entrada em (300, -24) [d=24, ordLado=1].
        // Quando qEntrada vem ANTES de qSaida em parados (qi=0 < qi=1), qEntrada DEVE vencer apesar de ordLado=1 > 0!
        // E quando são o MESMO bloco parado (mesmo qi), ordLado=0 DEVE vencer ordLado=1!
        for (const ordemQ of ["saida-primeiro", "entrada-primeiro", "mesmo-bloco"]) {
          const mov = retaEm(1, 0, 0, 0, 300);
          let blocos;
          if (ordemQ === "mesmo-bloco") {
            // Reta parada de comprimento 300 invertida (180°): entrada em (300, 25), saída em (0, 25)!
            // Distância de mov.entrada(0,0) a q.saida(0,25) = 25 (ordLado=0)
            // Distância de mov.saida(300,0) a q.entrada(300,25) = 25 (ordLado=1)
            const qMesmo = retaEm(2, 300, 25, 180, 300);
            blocos = [mov, qMesmo, ...enchimentoLonge(100, nExtras)];
          } else {
            const qS = retaComSaidaEm(2, 0, 24, 0, 300);
            const qE = retaEm(3, 300, -24, 0, 300);
            blocos = [mov, ...(ordemQ === "saida-primeiro" ? [qS, qE] : [qE, qS]), ...enchimentoLonge(100, nExtras)];
          }
          carregar({ nome: "Empate ordLado", tema: "classico", blocos });
          for (const z of [0.15, 0.7, 1.0]) {
            registrar("empate-ordLado", `ordLado/${ordemQ}/ext-${nExtras}/z${z}`, [1], z);
          }
        }

        // 2d) Empate exato em mi (Divisão movida tem 2 saídas mi=0 e mi=1; Junção movida tem 2 entradas mi=0 e mi=1)
        for (const tipoMov of ["divisao", "juncao"]) {
          const mov = B.blocoNovo(tipoMov, 1, 0, 0, 0);
          const cm = B.conexoesDoBloco(mov);
          if (tipoMov === "divisao") {
            // cm.saidas[0] e cm.saidas[1]: põe uma entrada parada no ponto médio exato entre as duas saídas!
            const s0 = cm.saidas[0].p, s1 = cm.saidas[1].p;
            const mx = (s0[0] + s1[0]) / 2, my = (s0[1] + s1[1]) / 2;
            const qAlvo = retaEm(2, mx, my, 0, 300);
            carregar({ nome: "Empate mi divisao", tema: "classico", blocos: [mov, qAlvo, ...enchimentoLonge(100, nExtras)] });
            for (const z of [0.08, 0.3, 0.6]) {
              registrar("empate-mi", `mi/divisao/ext-${nExtras}/z${z}`, [1], z);
            }
          } else {
            const e0 = cm.entradas[0].p, e1 = cm.entradas[1].p;
            const mx = (e0[0] + e1[0]) / 2, my = (e0[1] + e1[1]) / 2;
            const qAlvo = retaComSaidaEm(2, mx, my, 0, 300);
            carregar({ nome: "Empate mi juncao", tema: "classico", blocos: [mov, qAlvo, ...enchimentoLonge(100, nExtras)] });
            for (const z of [0.08, 0.3, 0.6]) {
              registrar("empate-mi", `mi/juncao/ext-${nExtras}/z${z}`, [1], z);
            }
          }
        }

        // 2e) Empate exato em idx (Divisão parada com 2 saídas idx=0,1 e Junção parada com 2 entradas idx=0,1, em 4 giros)
        for (const giroParado of [0, 90, 180, 270]) {
          const divParada = B.blocoNovo("divisao", 2, 0, 0, giroParado);
          const cd = B.conexoesDoBloco(divParada);
          const mx = (cd.saidas[0].p[0] + cd.saidas[1].p[0]) / 2, my = (cd.saidas[0].p[1] + cd.saidas[1].p[1]) / 2;
          const movE = retaEm(1, mx, my, 0, 300);
          carregar({ nome: "Empate idx saidas", tema: "classico", blocos: [movE, divParada, ...enchimentoLonge(100, nExtras)] });
          registrar("empate-idx", `idx/divisao-g${giroParado}/ext-${nExtras}`, [1], 0.15);

          const junParada = B.blocoNovo("juncao", 2, 0, 0, giroParado);
          const cj = B.conexoesDoBloco(junParada);
          const jx = (cj.entradas[0].p[0] + cj.entradas[1].p[0]) / 2, jy = (cj.entradas[0].p[1] + cj.entradas[1].p[1]) / 2;
          const movS = retaComSaidaEm(1, jx, jy, 0, 300);
          carregar({ nome: "Empate idx entradas", tema: "classico", blocos: [movS, junParada, ...enchimentoLonge(100, nExtras)] });
          registrar("empate-idx", `idx/juncao-g${giroParado}/ext-${nExtras}`, [1], 0.15);
        }

        // 2f) Empate onde o 1º candidato tem ponta bloqueadora a 39.99 px (tomada=true) vs 40.0 px vs 40.01 px (tomada=false)
        for (const distBloq of [39.99, 40.0, 40.01]) {
          const mov = retaEm(1, 0, 0, 0, 300);
          const q1 = retaComSaidaEm(2, 0, 30, 0, 300);
          const q2 = retaComSaidaEm(3, 0, -30, 0, 300);
          const bloq = retaEm(4, distBloq, 30, 0, 300); // entrada em (distBloq, 30), a distBloq de q1.saida(0, 30)!
          carregar({ nome: "Empate com tomada", tema: "classico", blocos: [mov, q1, q2, bloq, ...enchimentoLonge(100, nExtras)] });
          registrar("empate-tomada", `tomada/d${distBloq}/ext-${nExtras}`, [1], 1.0);
        }
      }

      // 3) ENCAIXE DUPLO: ajuste (esticar/encolher reta + todas as fronteiras), falta, empates na 2ª passagem, e caso da mesma ponta minha!
      for (const nExtras of [0, 20]) {
        // 3a) Variações de frente (esticar, encolher, fronteiras 60 e 3000, |frente|<=0.5), lado e ângulo
        for (const [compBase, frente, desvioLado, giro2] of [
          [400, 35, 0, 0],       // ajuste estica
          [400, -80, 0, 0],      // ajuste encolhe
          [100, -39.5, 0, 0],    // novo = 60.5 -> ajuste
          [100, -40.5, 0, 0],    // novo = 59.5 -> falta!
          [2950, 49.5, 0, 0],    // novo = 2999.5 -> ajuste
          [2950, 50.5, 0, 0],    // novo = 3000.5 -> falta!
          [400, 0.4, 0, 0],      // |frente| <= 0.5 e d < 1.5 -> nem ajuste nem falta
          [400, 1.8, 1.4, 1.4],  // dentro de angulo < 1.5 e |lado| < 1.5 -> ajuste
          [400, 20, 1.6, 0],     // |lado| >= 1.5 -> falta
          [400, 20, 0, 1.6],     // angulo >= 1.5 -> falta
        ]) {
          // Grupo movido: duas retas paralelas (1 e 2) em y=0 e y=280, entradas em (10, 0) e (10, 280)
          const m1 = retaEm(1, 10, 0, 0, 300);
          const m2 = retaEm(2, 10, 280, 0, 300);
          // Reta parada 3 com saída em (0, 0) -> m1 encaixa em (0, 0) com giro=0, levando m2.entrada para (0, 280)
          const q1 = retaComSaidaEm(3, 0, 0, 0, 400);
          // Reta parada 4 com saída deslocada para que m - deles.p tenha frente e desvioLado desejados
          const q2 = retaComSaidaEm(4, -frente, 280 - desvioLado, giro2, compBase);
          carregar({ nome: "Encaixe duplo fronteiras", tema: "classico", blocos: [m1, m2, q1, q2, ...enchimentoLonge(100, nExtras)] });
          registrar("encaixe-duplo", `duplo/c${compBase}-f${frente}-l${desvioLado}-g${giro2}/ext-${nExtras}`, [1, 2], 0.7);
        }

        // 3b) Caso crítico da mesma ponta `minha` da 1ª passagem com 2ª ponta parada livre entre 40 e 260 px!
        for (const dist2 of [45, 90, 200, 255]) {
          const m1 = retaEm(1, 8, 0, 0, 400);
          const q1 = retaComSaidaEm(2, 0, 0, 0, 300);
          const q2 = retaComSaidaEm(3, 0, dist2, 15, 300);
          carregar({ nome: "Mesma ponta 2a passagem", tema: "classico", blocos: [m1, q1, q2, ...enchimentoLonge(100, nExtras)] });
          registrar("encaixe-duplo-mesma-minha", `mesma-minha/d${dist2}/ext-${nExtras}`, [1], 1.0);
        }

        // 3c) Empate de distância na 2ª passagem (qi=1 vs qi=2 equidistantes de leva(m2.entrada))
        for (const inv of [false, true]) {
          const m1 = retaEm(1, 5, 0, 0, 300);
          const m2 = retaEm(2, 5, 300, 0, 300);
          const q1 = retaComSaidaEm(3, 0, 0, 0, 300);
          const q2A = retaComSaidaEm(4, -60, 380, 0, 300);  // dist de (0, 300) = hypot(60, -80) = 100
          const q2B = retaComSaidaEm(5, 80, 240, 0, 300);   // dist de (0, 300) = hypot(-80, 60) = 100
          const ord = inv ? [q2B, q2A] : [q2A, q2B];
          carregar({ nome: "Empate 2a passagem", tema: "classico", blocos: [m1, m2, q1, ...ord, ...enchimentoLonge(100, nExtras)] });
          registrar("empate-2a-passagem", `empate2/inv-${inv}/ext-${nExtras}`, [1, 2], 0.8);
        }
      }

      // 4) PONTAS SOBREPOSTAS E GRADES DE BORDA
      // 4a) Pontas sobrepostas (paradas sobrepostas, movidas sobrepostas, próprio bloco com pontas próximas)
      {
        // Duas paradas sobrepostas em (0,0) e uma terceira livre em (0, 50)
        const mov = retaEm(1, 0, 5, 0, 300);
        const qSob1 = retaComSaidaEm(2, 0, 0, 0, 300);
        const qSob2 = retaComSaidaEm(3, 0, 0, 45, 300);
        const qLivre = retaComSaidaEm(4, 0, 50, 0, 300);
        carregar({ nome: "Paradas sobrepostas", tema: "classico", blocos: [mov, qSob1, qSob2, qLivre, ...enchimentoLonge(100, 20)] });
        registrar("sobrepostas", "paradas-sobrepostas", [1], 0.8);

        // Duas movidas soltas sobrepostas em (0,0), com duas saídas da MESMA divisão parada
        const mA = retaEm(1, 5, 0, 0, 300);
        const mB = retaEm(2, 5, 0, 10, 300);
        const div = B.blocoNovo("divisao", 3, -200, 0, 0);
        const cDiv = B.conexoesDoBloco(div);
        B.encaixar(mA, "entrada", 0, { p: [cDiv.saidas[0].p[0] + 6, cDiv.saidas[0].p[1]], t: 0, W: 160 });
        B.encaixar(mB, "entrada", 0, { p: [cDiv.saidas[0].p[0] + 6, cDiv.saidas[0].p[1]], t: 0.2, W: 160 });
        carregar({ nome: "Movidas sobrepostas", tema: "classico", blocos: [mA, mB, div, ...enchimentoLonge(100, 20)] });
        registrar("sobrepostas", "movidas-sobrepostas", [1, 2], 0.5);
      }

      // 4b) Limiar exato da grade (14, 15, 16, 17, 32 pontas livres) e bordas de célula (-128, -40, 0, 40, 128, fallback > 16384 células)
      for (const qtd of [14, 15, 16, 17, 32]) {
        for (const baseX of [-256, -128, -40, -0.0001, 0, 0.0001, 40, 128, 256, 700000]) {
          for (const delta of [39.999, 40.0, 40.001, 69.999, 70.0, 70.001, 127.999, 128.0]) {
            if (qtd !== 16 && Math.abs(baseX) > 128) continue; // mantém total enxuto (~150 casos de borda cirúrgicos)
            const mov = retaEm(1, baseX + delta, baseX, 0, 300);
            const qAlvo = retaComSaidaEm(2, baseX, baseX, 0, 300);
            const outros = [];
            for (let k = 0; k < qtd - 1; k++) {
              outros.push(retaComSaidaEm(10 + k, baseX - 600 - k * 220, baseX + 600, 0, 200));
            }
            carregar({ nome: "Bordas de grade", tema: "classico", blocos: [mov, qAlvo, ...outros] });
            const z = delta > 100 ? 0.5 : 1.0;
            registrar("grade-borda", `borda/n${qtd}/x${baseX}/d${delta}/z${z}`, [1], z);
          }
        }
      }

      // 4c) Casos de guarda: ímã desligado e conjunto movendo vazio
      registrar("guardas", "ima-desligado", [1], 1.0, false);
      registrar("guardas", "movendo-vazio", [], 1.0, true);

      return resultados;
    }, pistasExtras);
  }

  // Arrasto real no Chromium (pointerdown / pointermove / pointerup) em 3 casos
  async function rodarArrastosReais(page) {
    const casos = ["canhoes-198", "cima4", "tudo-caro"];
    const saida = [];

    for (const nomeCaso of casos) {
      // Prepara pista, câmera e calcula coordenadas de tela do gesto real
      const plano = await page.evaluate(({ nomeCaso, extras }) => {
        const { B, ed, __f136 } = window;
        window.__setRelogio(5000);
        const def = nomeCaso === "cima4" ? B.PISTAS_OFICIAIS.cima4 : extras[nomeCaso];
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

        if (nomeCaso === "canhoes-198") {
          const cMov = ed.rascunho.blocos.find((b) => b.tipo === "canhao" && b.id === 10) || ed.rascunho.blocos[5];
          const cAlvo = ed.rascunho.blocos.find((b) => b.tipo === "canhao" && b.id !== cMov.id && Math.hypot(b.x - cMov.x, b.y - cMov.y) < 3500) || ed.rascunho.blocos[6];
          const pega = pontoDePega(cMov.id);
          const conMov = B.conexoesDoBloco(cMov).entrada;
          const conAlvo = B.conexoesDoBloco(cAlvo).saida;
          const dx = conAlvo.p[0] + 18 - conMov.p[0], dy = conAlvo.p[1] - 12 - conMov.p[1];
          const fimW = [pega[0] + dx, pega[1] + dy];
          ed.cam.x = (pega[0] + fimW[0]) / 2;
          ed.cam.y = (pega[1] + fimW[1]) / 2 + 180;
          ed.cam.zoom = 0.25;
          __f136.quadro(5100);
          return {
            shift: false,
            inicio: paraClient(pega[0], pega[1]),
            meio: paraClient((pega[0] + fimW[0]) / 2 + 220, (pega[1] + fimW[1]) / 2 - 180),
            fim: paraClient(fimW[0], fimW[1]),
          };
        }

        if (nomeCaso === "cima4") {
          const comeco = ed.rascunho.blocos[0];
          const reta = ed.rascunho.blocos.find((b, idx) => idx > 3 && b.tipo === "reta");
          const sComeco = B.conexoesDoBloco(comeco).saida;
          const b1 = ed.rascunho.blocos[1];
          b1.x += 1800; b1.y -= 1800;
          reta.x = comeco.x + 700; reta.y = comeco.y - 350;
          __f136.reanalisar();
          const pega = pontoDePega(reta.id);
          const eReta = B.conexoesDoBloco(reta).entrada;
          const dx = sComeco.p[0] + 16 - eReta.p[0], dy = sComeco.p[1] - 10 - eReta.p[1];
          const fimW = [pega[0] + dx, pega[1] + dy];
          ed.cam.x = (pega[0] + fimW[0]) / 2;
          ed.cam.y = (pega[1] + fimW[1]) / 2 + 120;
          ed.cam.zoom = 0.45;
          __f136.quadro(5100);
          return {
            shift: true,
            inicio: paraClient(pega[0], pega[1]),
            meio: paraClient((pega[0] + fimW[0]) / 2, (pega[1] + fimW[1]) / 2 - 140),
            fim: paraClient(fimW[0], fimW[1]),
          };
        }

        const comeco = ed.rascunho.blocos[0];
        const peca = ed.rascunho.blocos[1];
        const seguidor = ed.rascunho.blocos[2];
        seguidor.x += 1800; seguidor.y += 1800;
        const alvoS = B.conexoesDoBloco(comeco).saida;
        peca.x = alvoS.p[0] + 550;
        peca.y = alvoS.p[1] - 350;
        __f136.reanalisar();
        const pega = pontoDePega(peca.id);
        const ePeca = B.conexoesDoBloco(peca).entrada;
        const dx = alvoS.p[0] - 14 - ePeca.p[0], dy = alvoS.p[1] + 12 - ePeca.p[1];
        const fimW = [pega[0] + dx, pega[1] + dy];
        ed.cam.x = (pega[0] + fimW[0]) / 2;
        ed.cam.y = (pega[1] + fimW[1]) / 2 + 120;
        ed.cam.zoom = 0.45;
        __f136.quadro(5100);
        return {
          shift: true,
          inicio: paraClient(pega[0], pega[1]),
          meio: paraClient((pega[0] + fimW[0]) / 2, (pega[1] + fimW[1]) / 2 - 120),
          fim: paraClient(fimW[0], fimW[1]),
        };
      }, { nomeCaso, extras: pistasExtras });

      if (plano.shift) await page.keyboard.down("Shift");
      await page.mouse.move(...plano.inicio);
      await page.mouse.down();
      await page.mouse.move(...plano.meio, { steps: 4 });
      await page.evaluate(() => window.__f136.quadro(window.__avancarRelogio(16)));
      await page.mouse.move(...plano.fim, { steps: 4 });
      const imaDurante = await page.evaluate(() => {
        window.__f136.quadro(window.__avancarRelogio(16));
        return document.getElementById("ed-recados")?.lastElementChild?.textContent?.trim() || "";
      });
      await page.mouse.up();
      if (plano.shift) await page.keyboard.up("Shift");

      const estadoFinal = await page.evaluate(() => {
        window.__f136.quadro(window.__avancarRelogio(200));
        return {
          rascunho: JSON.stringify(window.ed.rascunho),
          ligacoes: JSON.stringify(window.ed.analise.ligacoes),
          recado: document.getElementById("ed-recados")?.lastElementChild?.textContent?.trim() || "",
        };
      });
      assert.equal(estadoFinal.recado, "Encaixou.", `Arrasto real em ${nomeCaso} deveria encaixar pelo ímã (obteve '${estadoFinal.recado}')`);
      saida.push({ caso: nomeCaso, ...estadoFinal, imaDurante });
    }
    return saida;
  }

  const pagBase = await abrirPagina(0);
  const refIma = await rodarCenariosIma(pagBase);
  const refArrasto = await rodarArrastosReais(pagBase);
  await pagBase.context().close();

  assert(refIma.length >= 600, `Esperava >= 600 cenários, gerou ${refIma.length}`);

  const resumoCategorias = {};
  let comEncaixe = 0, comAjuste = 0, comFalta = 0, semEncaixe = 0;
  for (const item of refIma) {
    resumoCategorias[item.categoria] = (resumoCategorias[item.categoria] || 0) + 1;
    if (item.encaixou) comEncaixe++; else semEncaixe++;
    if (item.temAjuste) comAjuste++;
    if (item.temFalta) comFalta++;
  }

  for (let lado = 1; lado < raizes.length; lado++) {
    const pag = await abrirPagina(lado);
    const candIma = await rodarCenariosIma(pag);
    const candArrasto = await rodarArrastosReais(pag);
    await pag.context().close();

    assert.equal(candIma.length, refIma.length);
    for (let i = 0; i < refIma.length; i++) {
      if (candIma[i].campos !== refIma[i].campos || candIma[i].bruto !== refIma[i].bruto) {
        throw new Error(
          `Divergência no lado ${lado} (${raizes[lado]}), cenário #${i} (${refIma[i].categoria} / ${refIma[i].nome}):\n` +
          `  base: ${refIma[i].campos}\n  cand: ${candIma[i].campos}`
        );
      }
    }

    assert.equal(candArrasto.length, refArrasto.length);
    for (let i = 0; i < refArrasto.length; i++) {
      assert.equal(candArrasto[i].rascunho, refArrasto[i].rascunho, `rascunho divergiu no arrasto real ${refArrasto[i].caso} (lado ${lado})`);
      assert.equal(candArrasto[i].ligacoes, refArrasto[i].ligacoes, `ligacoes divergiram no arrasto real ${refArrasto[i].caso} (lado ${lado})`);
    }

    console.log(JSON.stringify({
      prova: "paridade-ima",
      alvo: path.basename(raizes[lado]),
      cenarios: refIma.length,
      iguais: refIma.length,
      comEncaixe,
      semEncaixe,
      comAjuste,
      comFalta,
      categorias: resumoCategorias,
      arrastosReais: candArrasto.map((a) => ({
        caso: a.caso,
        recado: a.recado,
        hashRascunho: sha256(a.rascunho).slice(0, 16),
        hashLigacoes: sha256(a.ligacoes).slice(0, 16),
      })),
    }));
  }
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
