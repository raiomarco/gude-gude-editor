// Infraestrutura comum da bancada x204 (Firefox, WebKit e Chromium no contêiner Playwright).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const REPO = fileURLToPath(new URL("../../", import.meta.url));
export const git = (...a) => execFileSync("git", ["-c", "safe.directory=*", ...a], { cwd: REPO, maxBuffer: 1 << 28 });

export const REF_PURA = "4c7ba5b6d39065fd809c0df58795f2675fa250b7";
export const REF_CHECKPOINT = "d3aa3dfe60200629ddda97fa826b5dead70a26d8";
export const REF_LIMITE = "5760c51859cbb76acef86fb9716982b37c2585e0";

export const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
};

export const sha = (buf) => createHash("sha256").update(buf).digest("hex");

export function load1() {
  try {
    return Number(readFileSync("/proc/loadavg", "utf8").split(/\s+/)[0]);
  } catch {
    return null;
  }
}

export function dataBrt() {
  return new Date().toLocaleString("sv-SE", { timeZone: "America/Maceio" });
}

// Erros plantados (controles) específicos dos dois PRs.
export const MUTANTES = {
  // PR checkpoint-onda (fisica.js)
  C1_obstaculo: [
    "fisica.js",
    "const gradeDosObstaculos = montarGrade(obstaculos.map((poligono) => ({ poligono })), RAIO + 3);",
    "const gradeDosObstaculos = montarGrade([], RAIO + 3);",
  ],
  C2_redondo: [
    "fisica.js",
    "const gradeDosRedondos = montarGrade(redondos.map(([x, y, r]) => ({ poligono: [[x - r, y - r], [x + r, y + r]] })), RAIO + 3);",
    "const gradeDosRedondos = montarGrade([], RAIO + 3);",
  ],
  C3_vizinha: [
    "fisica.js",
    "const lugares = [], ocupados = new Map(), lado = Math.ceil(RAIO * 2.2);",
    "const lugares = [], ocupados = new Map(), lado = Math.ceil(RAIO * 0.5);",
  ],
  // PR limite-par (editor.js)
  L1_botao_sem_reserva: [
    "editor.js",
    "ehBotao(b) && !numerosDeBotao.has(b.params.numero)",
    "false && !numerosDeBotao.has(b.params.numero)",
  ],
  L2_azul_sem_reserva: [
    "editor.js",
    "ehAzul(b) && !canais.has(b.params.canal)",
    "false && !canais.has(b.params.canal)",
  ],
  L3_par_cobrado_duas_vezes: [
    "editor.js",
    "paresQueVem--;",
    "paresQueVem += 0;",
  ],
  L4_off_by_one: [
    "editor.js",
    "(comPar ? 2 : 1) > MAXIMO_DE_BLOCOS",
    "(comPar ? 2 : 1) >= MAXIMO_DE_BLOCOS",
  ],
};

function trocarExato(texto, de, para, rotulo) {
  const partes = texto.split(de);
  assert.equal(partes.length, 2, `âncora ausente ou duplicada (${rotulo}): ${de}`);
  return partes[0] + para + partes[1];
}

const SONDA_EDITOR = `
window.x204Ed = {
  abrirDefinicao,
  paraTela,
  cam,
  selecionar(ids) { marcados = new Set(ids); mostrarPainel(); },
  get blocos() { return rascunho.blocos; },
  get ids() { return [...marcados]; },
  get erros() { return analise.erros.map((e) => e.texto); },
  aviso() { return document.querySelector(".ed-recado:last-child")?.textContent ?? null; },
};
`;

const SONDA_EXTERNO = `
window.x204Ex = {
  aoTestar,
  carregarRapier,
  escolherModoDoTeste,
  t: teste,
  tela,
  naTelaDoTeste,
  bandeiraNoTeste,
  desenharQuadroDoTeste,
  assinatura,
  largar,
  passo,
  quantasPorLugar,
  mostrarQuantas,
  lerQuantas,
};
`;

export function lerLado(ref, { mutantes = [], sonda = true } = {}) {
  const m = new Map();
  const arquivos = git("ls-tree", "-r", "--full-tree", "--name-only", ref)
    .toString()
    .split("\n")
    .filter((n) => MIME[extname(n)] && !n.startsWith("bancada/"));
  for (const nome of arquivos) {
    let corpo = git("show", `${ref}:${nome}`);
    if (nome.endsWith(".js") || nome.endsWith(".html")) {
      let t = corpo.toString("utf8");
      for (const k of mutantes) {
        const [arq, de, para] = MUTANTES[k];
        if (arq !== nome) continue;
        t = trocarExato(t, de, para, `mutante ${k}`);
      }
      if (sonda && nome === "editor.js") {
        t += SONDA_EDITOR;
      }
      if (sonda && nome === "externo.js") {
        t = trocarExato(
          t,
          "import { PASSO, RAIO, alturaDoQuique, alturaNoAr, criarSimulacao, largar, liberar, lugaresNoCheckpoint, medidorDeVelocidade, mostrarVelocidade, ninguemSaiDoLugar, passo, TEMPO_DO_TESTE } from \"./fisica.js\";",
          "import { PASSO, RAIO, alturaDoQuique, alturaNoAr, assinatura, criarSimulacao, largar, liberar, lugaresNoCheckpoint, medidorDeVelocidade, mostrarVelocidade, ninguemSaiDoLugar, passo, TEMPO_DO_TESTE } from \"./fisica.js\";",
          "sonda-externo-import"
        );
        t = trocarExato(
          t,
          "  const lugares = noCheckpoint() ? lugaresNoCheckpoint(teste.pista, teste.checkpoints[teste.comeco], quantas) : null;",
          "  const lugares = noCheckpoint() ? lugaresNoCheckpoint(teste.pista, teste.checkpoints[teste.comeco], quantas) : null;\n  window.__x204UltimosLugares = lugares; window.__x204UltimaSemente = semente;",
          "sonda-externo-lugares"
        );
        t += SONDA_EXTERNO;
      }
      corpo = Buffer.from(t);
    }
    m.set(nome, corpo);
  }
  return m;
}

export async function servir(specs) {
  const arvores = {};
  for (const [lado, cfg] of Object.entries(specs)) {
    arvores[lado] = lerLado(cfg.ref, cfg);
  }
  const pedidos = [];
  const s = createServer((req, res) => {
    const caminho = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (caminho === "/favicon.ico") { res.writeHead(204).end(); return; }
    const [, lado, ...resto] = caminho.split("/");
    const nome = resto.join("/") || "index.html";
    const corpo = arvores[lado]?.get(nome);
    pedidos.push([caminho, corpo ? 200 : 404]);
    if (!corpo) { res.writeHead(404).end(); return; }
    res.writeHead(200, { "Content-Type": MIME[extname(nome)], "Cache-Control": "no-store" }).end(corpo);
  });
  await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
  return {
    origem: `http://127.0.0.1:${s.address().port}`,
    pedidos,
    fechar: () => { s.closeAllConnections(); s.close(); },
  };
}

export function resolverPlaywright() {
  if (process.env.PLAYWRIGHT_CORE && existsSync(process.env.PLAYWRIGHT_CORE)) return process.env.PLAYWRIGHT_CORE;
  for (const c of [
    "/pw/index.mjs",
    "/home/raiomarco/.npm/_npx/d6c95a2c1e52845a/node_modules/playwright-core/index.mjs",
  ]) if (existsSync(c)) return c;
  throw new Error("playwright-core não encontrado; defina PLAYWRIGHT_CORE");
}

function resolverBinario(envKey, candidatos) {
  if (process.env[envKey] && existsSync(process.env[envKey])) return process.env[envKey];
  for (const c of candidatos) if (existsSync(c)) return c;
  return undefined;
}

export async function abrirNavegador(motor) {
  const pw = await import(pathToFileURL(resolverPlaywright()).href);
  if (motor === "firefox") {
    const executablePath = resolverBinario("FIREFOX_BIN", [
      "/ms-playwright/firefox-1572/firefox/firefox",
    ]);
    const b = await pw.firefox.launch({
      headless: true,
      ...(executablePath ? { executablePath } : {}),
      firefoxUserPrefs: {
        "media.volume_scale": "0.0",
        "gfx.canvas.accelerated": false,
        "layers.acceleration.disabled": true,
        "gfx.webrender.software": true,
      },
    });
    return { b, info: { navegador: "firefox", versao: b.version() } };
  }
  if (motor === "webkit") {
    const executablePath = resolverBinario("WEBKIT_BIN", [
      "/ms-playwright/webkit-2388/pw_run.sh",
    ]);
    const b = await pw.webkit.launch({
      headless: true,
      ...(executablePath ? { executablePath } : {}),
    });
    return { b, info: { navegador: "webkit", versao: b.version() } };
  }
  if (motor === "chromium") {
    const executablePath = resolverBinario("CHROMIUM", [
      "/ms-playwright/chromium-1255/chrome-linux64/chrome",
      "/usr/bin/chromium",
    ]);
    const b = await pw.chromium.launch({
      headless: true,
      ...(executablePath ? { executablePath } : {}),
      args: [
        "--mute-audio",
        "--disable-gpu",
        "--disable-accelerated-2d-canvas",
        "--disable-gpu-rasterization",
        "--disable-background-timer-throttling",
        "--disable-renderer-backgrounding",
      ],
    });
    return { b, info: { navegador: "chromium", versao: b.version() } };
  }
  throw new Error(`navegador desconhecido: ${motor}`);
}

export function diffRgba(bufA, bufB, w, h, listarAte = 8) {
  if (bufA.length !== bufB.length) return { n: -1, lenA: bufA.length, lenB: bufB.length };
  let n = 0, maior = 0, x1 = 1e9, y1 = 1e9, x2 = -1, y2 = -1;
  const pxs = [];
  const total = w * h;
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    const dr = Math.abs(bufA[o] - bufB[o]);
    const dg = Math.abs(bufA[o + 1] - bufB[o + 1]);
    const db = Math.abs(bufA[o + 2] - bufB[o + 2]);
    const da = Math.abs(bufA[o + 3] - bufB[o + 3]);
    const m = Math.max(dr, dg, db, da);
    if (m > 0) {
      n++;
      if (m > maior) maior = m;
      const x = i % w, y = (i / w) | 0;
      if (x < x1) x1 = x;
      if (x > x2) x2 = x;
      if (y < y1) y1 = y;
      if (y > y2) y2 = y;
      if (pxs.length < listarAte) {
        pxs.push({
          x, y,
          A: [bufA[o], bufA[o + 1], bufA[o + 2], bufA[o + 3]],
          B: [bufB[o], bufB[o + 1], bufB[o + 2], bufB[o + 3]],
        });
      }
    }
  }
  return { n, maior, caixa: n ? [x1, y1, x2, y2] : null, pxs };
}
