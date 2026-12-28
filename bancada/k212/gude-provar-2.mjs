import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { pathToFileURL } from "node:url";

const REPO = process.cwd();
const git = (...a) => execFileSync("git", a, { cwd: REPO, maxBuffer: 1 << 28 });
const BASE = "4c7ba5b6d39065fd809c0df58795f2675fa250b7";
const CHROME = "/usr/bin/google-chrome-stable";
const PLAYWRIGHT = "/home/raiomarco/.bun/install/cache/playwright-core/1.66.1@@@1/index.mjs";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
};

const SONDA = `
window.__k212 = {
  largar(tipo, w) { const l = rascunho.blocos.filter((b) => b.tipo === tipo), b = l.at(-1); b.params.corredor = w; reanalisar(); historico = []; refeitos = []; return { id: b.id, ligado: analise.ligacoes.some((x) => x[1] === b.id) }; },
  estado() {
    return {
      blocos: rascunho ? rascunho.blocos.length : 0,
      marcados: [...marcados],
      historico: historico.length,
      refeitos: refeitos.length,
      emGesto: !!emGesto,
      montagemPendente: !!montagemPendente,
      dedos: dedos.size,
      pinca: !!pinca,
      arraste: arraste ? { tipo: arraste.tipo, moveu: !!arraste.moveu, principal: arraste.principal ?? null, ids: arraste.ids ? arraste.ids.length : 0, ajuste: arraste.ajuste ? { bloco: arraste.ajuste.bloco, antes: arraste.ajuste.antes } : null } : null,
      arrastandoClasse: tela.classList.contains("arrastando"),
      lixo: !!($("ed-biblioteca") && $("ed-biblioteca").classList.contains("ed-lixo")),
      ehCelular: ehCelular(),
      cam: { ...cam },
      recados: [...$("ed-recados").children].map((e) => e.textContent.trim()),
      foto: fotoAtual,
    };
  },
  blocoPorTipo(tipo) {
    const b = rascunho?.blocos.find((x) => x.tipo === tipo);
    return b ? b.id : null;
  },
  lugar(id) {
    const b = blocoPorId(id);
    return b ? { x: b.x, y: b.y, giro: b.params.giro || 0, comprimento: b.params.comprimento ?? null } : null;
  },
  pecas() {
    return (rascunho?.blocos || []).map((b) => ({ id: b.id, tipo: b.tipo, x: b.x, y: b.y, giro: b.params.giro || 0, params: { ...b.params } }));
  },
  mirar(id, zoom = 0.45) {
    const c = infoDe(id)?.caixa;
    if (!c) return false;
    const r = tela.getBoundingClientRect(), a = areaLivre();
    cam.zoom = zoom;
    cam.x = (c.x1 + c.x2) / 2 - ((a.x1 + a.x2) / 2 - r.width / 2) / cam.zoom;
    cam.y = (c.y1 + c.y2) / 2 - ((a.y1 + a.y2) / 2 - r.height / 2) / cam.zoom;
    return true;
  },
  pegavel(id) {
    const c = infoDe(id)?.caixa;
    if (!c) return null;
    const r = tela.getBoundingClientRect(), n = 24;
    let melhor = null;
    for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) {
      const x = c.x1 + ((c.x2 - c.x1) * i) / n, y = c.y1 + ((c.y2 - c.y1) * j) / n;
      if (blocoEm(x, y) !== id) continue;
      const [sx, sy] = paraTela(x, y);
      if (sx < 6 || sx > r.width - 6 || sy < 6 || sy > r.height - 6) continue;
      if (botaoDoBlocoEm(sx, sy) || juntaEm(sx, sy) || alcaEm(sx, sy) || numeroEm(sx, sy)) continue;
      const gx = sx + r.left, gy = sy + r.top;
      if (document.elementFromPoint(gx, gy) !== tela) continue;
      const d = (i - n / 2) ** 2 + (j - n / 2) ** 2;
      if (!melhor || d < melhor[0]) melhor = [d, gx, gy];
    }
    return melhor ? melhor.slice(1) : null;
  },
  pontoVazio() {
    const r = tela.getBoundingClientRect(), a = areaLivre();
    for (let gx = 1; gx <= 9; gx++) for (let gy = 1; gy <= 7; gy++) {
      const sx = a.x1 + ((a.x2 - a.x1) * gx) / 10;
      const sy = a.y1 + ((a.y2 - a.y1) * gy) / 8;
      if (document.elementFromPoint(sx + r.left, sy + r.top) !== tela) continue;
      const [wx, wy] = paraMundo(sx, sy);
      if (blocoEm(wx, wy) !== null) continue;
      if (botaoDoBlocoEm(sx, sy) || juntaEm(sx, sy) || alcaEm(sx, sy) || numeroEm(sx, sy)) continue;
      return [sx + r.left, sy + r.top];
    }
    return null;
  },
  alca(tipo) {
    const a = alcasAgora().find((x) => x.tipo === tipo);
    if (!a) return null;
    const [sx, sy] = paraTela(...a.p);
    const r = tela.getBoundingClientRect();
    return [sx + r.left, sy + r.top];
  },
  telaParaMundo(sx, sy) {
    const r = tela.getBoundingClientRect();
    return paraMundo(sx - r.left, sy - r.top);
  },
  canvasHash() {
    return tela.toDataURL("image/png");
  },
  async montarPistaCom(totalBlocos, extra = []) {
    const [{ codificar }, { blocoNovo, encadear }] = await Promise.all([import("./codigo.js"), import("./blocos.js")]);
    const base = encadear([blocoNovo("comeco", 1), blocoNovo("reta", 2), blocoNovo("final", 3)]);
    const blocos = [...base];
    let id = 4;
    for (const tipo of extra) blocos.push(blocoNovo(tipo, id++, 200, 200, 0));
    while (blocos.length < totalBlocos) blocos.push(blocoNovo("bumper", id++, 400, 400, 0));
    return codificar({ nome: "Pista Teste", modo: "cima", tema: "classico", blocos }, "Bancada");
  },
};
`;

function carregarArvore(ref) {
  const m = new Map();
  const ls = ref === "WORKTREE"
    ? git("ls-files", "-co", "--exclude-standard").toString("utf8").split("\n").filter(Boolean)
    : git("ls-tree", "-r", "--name-only", ref).toString("utf8").split("\n").filter(Boolean);
  for (const f of ls) {
    if (f.startsWith("bancada/")) continue;
    let buf = ref === "WORKTREE" ? readFileSync(join(REPO, f)) : git("show", `${ref}:${f}`);
    if (f === "editor.js") buf = Buffer.concat([buf, Buffer.from("\n" + SONDA)]);
    m.set(f, buf);
  }
  return m;
}

async function servir(refs) {
  const arvores = {};
  for (const [k, ref] of Object.entries(refs)) arvores[k] = carregarArvore(ref);
  const srv = createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p === "/favicon.ico") { res.writeHead(204).end(); return; }
    const [, lado, ...resto] = p.split("/");
    const nome = resto.join("/") || "index.html";
    const corpo = arvores[lado]?.get(nome);
    if (!corpo) { res.writeHead(404).end(); return; }
    res.writeHead(200, { "Content-Type": MIME[extname(nome)] || "application/octet-stream", "Cache-Control": "no-store" }).end(corpo);
  });
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  return { origem: `http://127.0.0.1:${srv.address().port}`, fechar: () => { srv.closeAllConnections(); srv.close(); } };
}

const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));
const raf2 = (page) => page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
const normPt = ({ x, y, id = 1 }) => ({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, id, radiusX: 8, radiusY: 8, force: 1 });
const toque = (cdp, type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(normPt) });

async function tocarPonto(page, cdp, [x, y], id = 1) {
  await toque(cdp, "touchStart", [{ x, y, id }]);
  await raf2(page);
  await toque(cdp, "touchEnd", [{ x, y, id }]);
  await raf2(page);
}

async function tocarSel(page, cdp, sel) {
  const pt = await page.evaluate((s) => {
    const e = document.querySelector(s);
    if (!e) throw new Error("Elemento não encontrado: " + s);
    const r = e.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  }, sel);
  await tocarPonto(page, cdp, pt);
  return pt;
}

async function arrastarDedo(page, cdp, de, para, passos = 8, { soltar = true, id = 1 } = {}) {
  await toque(cdp, "touchStart", [{ x: de[0], y: de[1], id }]);
  await raf2(page);
  for (let k = 1; k <= passos; k++) {
    const x = de[0] + ((para[0] - de[0]) * k) / passos;
    const y = de[1] + ((para[1] - de[1]) * k) / passos;
    await toque(cdp, "touchMove", [{ x, y, id }]);
    await raf2(page);
  }
  if (soltar) {
    await toque(cdp, "touchEnd", [{ x: para[0], y: para[1], id }]);
    await raf2(page);
  }
}

async function clicarMouse(page, cdp, [x, y]) {
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "none", buttons: 0 });
  await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 });
  await raf2(page);
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1 });
  await raf2(page);
}

async function arrastarMouse(page, cdp, de, para, passos = 8, { soltar = true } = {}) {
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: de[0], y: de[1], button: "none", buttons: 0 });
  await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x: de[0], y: de[1], button: "left", buttons: 1, clickCount: 1 });
  await raf2(page);
  for (let k = 1; k <= passos; k++) {
    const x = de[0] + ((para[0] - de[0]) * k) / passos;
    const y = de[1] + ((para[1] - de[1]) * k) / passos;
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "left", buttons: 1 });
    await raf2(page);
  }
  if (soltar) {
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: para[0], y: para[1], button: "left", buttons: 0, clickCount: 1 });
    await raf2(page);
  }
}

async function abrirContexto(browser, url, { width, height, dpr = 1, mobile = false }) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: dpr,
    hasTouch: mobile,
    isMobile: mobile,
  });
  const erros = [];
  const page = await ctx.newPage();
  page.on("pageerror", (e) => erros.push(e.message));
  await page.goto(url, { waitUntil: "load" });
  await page.waitForFunction(() => window.__k212, null, { polling: 30 });
  await page.evaluate(() => document.fonts.ready);
  await raf2(page);
  const cdp = await ctx.newCDPSession(page);
  return { ctx, page, cdp, erros };
}

async function adicionarPeca(page, cdp, tipo, mobile) {
  const pt = await page.evaluate((tipo) => {
    let p = document.querySelector(`.ed-peca-h[data-tipo="${tipo}"]`);
    if (!p) throw new Error("Peça não encontrada na biblioteca: " + tipo);
    if (p.hidden) {
      const grupo = p.dataset.grupo;
      const aba = document.querySelector(`.ed-aba[data-grupo="${grupo}"]`);
      if (aba) aba.click();
    }
    p.scrollIntoView({ block: "nearest", inline: "center" });
    const r = p.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  }, tipo);
  if (mobile) await tocarPonto(page, cdp, pt);
  else await clicarMouse(page, cdp, pt);
  await raf2(page);
}

async function abrirNovaPista(page, cdp, mobile, { comPecas = ["comeco", "reta", "final"] } = {}) {
  if (mobile) await tocarSel(page, cdp, ".ext-botoes button.principal");
  else {
    const pt = await page.evaluate(() => {
      const r = document.querySelector(".ext-botoes button.principal").getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    });
    await clicarMouse(page, cdp, pt);
  }
  await page.waitForFunction(() => !document.getElementById("ed-construcao").hidden);
  await raf2(page);
  for (const tipo of comPecas) await adicionarPeca(page, cdp, tipo, mobile);
}

async function abrirPorCodigo(page, cdp, codigo, mobile = false) {
  await page.evaluate((c) => {
    const campo = document.querySelector(".ext-campo");
    campo.value = c;
    const bt = document.querySelector(".ext-abrir button");
    bt.scrollIntoView({ block: "center" });
  }, codigo);
  await raf2(page);
  const btAbrir = await page.evaluate(() => {
    const r = document.querySelector(".ext-abrir button").getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  });
  if (mobile) await tocarPonto(page, cdp, btAbrir);
  else await clicarMouse(page, cdp, btAbrir);
  await raf2(page);
  const abriu = await page.evaluate(() => ({
    aberto: !document.getElementById("ed-construcao").hidden,
    erro: document.querySelector(".ext-erro")?.textContent || "",
  }));
  if (!abriu.aberto) throw new Error(`abrirPorCodigo falhou: erro="${abriu.erro}"`);
}

async function esconderAba(page, cdp) {
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  try { await cdp.send("Page.setWebLifecycleState", { state: "frozen" }); } catch {}
  await esperar(80);
  try { await cdp.send("Page.setWebLifecycleState", { state: "active" }); } catch {}
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await raf2(page);
}

function igualLugar(a, b) {
  return a && b && a.x === b.x && a.y === b.y && a.giro === b.giro;
}

async function casoA(browser, url) {
  const s = await abrirContexto(browser, url, { width: 390, height: 844, dpr: 3, mobile: true });
  try {
    const codigo = await s.page.evaluate(() => __k212.montarPistaCom(3));
    await abrirPorCodigo(s.page, s.cdp, codigo, true);
    const id = await s.page.evaluate(() => { const id = __k212.blocoPorTipo("reta"); __k212.mirar(id, 0.35); return id; });
    await raf2(s.page);
    const p0 = await s.page.evaluate((id) => __k212.pegavel(id), id);
    const antes = await s.page.evaluate((id) => ({ lugar: __k212.lugar(id), est: __k212.estado() }), id);
    await arrastarDedo(s.page, s.cdp, p0, [p0[0] + 60, p0[1] - 50], 8, { soltar: false });
    const durante = await s.page.evaluate((id) => ({ lugar: __k212.lugar(id), est: __k212.estado() }), id);
    await toque(s.cdp, "touchCancel", []);
    await raf2(s.page);
    await s.page.evaluate(() => {
      document.getElementById("ed-tela").dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId: 1, pointerType: "touch" }));
    });
    await raf2(s.page);
    await raf2(s.page);
    const depois = await s.page.evaluate((id) => ({ lugar: __k212.lugar(id), est: __k212.estado(), pecas: __k212.pecas() }), id);
    await tocarSel(s.page, s.cdp, "#ed-desfazer-toque");
    const aposDesfazer = await s.page.evaluate((id) => ({ lugar: __k212.lugar(id), est: __k212.estado() }), id);
    return {
      moveu: !igualLugar(durante.lugar, antes.lugar),
      voltou: igualLugar(depois.lugar, antes.lugar),
      historico: depois.est.historico,
      arraste: depois.est.arraste,
      montagemPendente: depois.est.montagemPendente,
      lixo: depois.est.lixo,
      desfazerNada: aposDesfazer.est.recados.some((t) => t.includes("Nada para desfazer")),
      erros: s.erros,
    };
  } finally { await s.ctx.close(); }
}

async function casoAControleSoltar(browser, url) {
  const s = await abrirContexto(browser, url, { width: 390, height: 844, dpr: 3, mobile: true });
  try {
    const codigo = await s.page.evaluate(() => __k212.montarPistaCom(3));
    await abrirPorCodigo(s.page, s.cdp, codigo, true);
    const id = await s.page.evaluate(() => { const id = __k212.blocoPorTipo("reta"); __k212.mirar(id, 0.35); return id; });
    await raf2(s.page);
    const p0 = await s.page.evaluate((id) => __k212.pegavel(id), id);
    const antes = await s.page.evaluate((id) => ({ lugar: __k212.lugar(id), est: __k212.estado(), pecas: __k212.pecas(), hash: __k212.canvasHash() }), id);
    await arrastarDedo(s.page, s.cdp, p0, [p0[0] + 60, p0[1] - 50], 8, { soltar: true });
    const depois = await s.page.evaluate((id) => ({ lugar: __k212.lugar(id), est: __k212.estado(), pecas: __k212.pecas(), hash: __k212.canvasHash() }), id);
    await tocarSel(s.page, s.cdp, "#ed-desfazer-toque");
    const undo = await s.page.evaluate((id) => ({ lugar: __k212.lugar(id), est: __k212.estado(), pecas: __k212.pecas() }), id);
    return { antes, depois, undo, deslocou: !igualLugar(depois.lugar, antes.lugar), historico: depois.est.historico, voltou: igualLugar(undo.lugar, antes.lugar), erros: s.erros };
  } finally { await s.ctx.close(); }
}

async function casoBiblioteca(browser, url, modo) {
  const s = await abrirContexto(browser, url, { width: 390, height: 844, dpr: 3, mobile: true });
  try {
    await abrirNovaPista(s.page, s.cdp, true);
    const antes = await s.page.evaluate(() => __k212.estado());
    const origem = await s.page.evaluate(() => {
      const p = document.querySelector('.ed-peca-h[data-tipo="bumper"]');
      if (p.hidden) {
        const aba = document.querySelector(`.ed-aba[data-grupo="${p.dataset.grupo}"]`);
        if (aba) aba.click();
      }
      p.scrollIntoView({ block: "nearest", inline: "center" });
      const r = p.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    });
    const vazio = await s.page.evaluate(() => __k212.pontoVazio());
    await arrastarDedo(s.page, s.cdp, origem, vazio, 10, { soltar: false });
    const durante = await s.page.evaluate(() => ({ ...__k212.estado(), soltando: document.body.classList.contains("ed-soltando") }));
    if (modo === "cancel") {
      await toque(s.cdp, "touchCancel", []);
      await raf2(s.page);
    } else if (modo === "esconder") {
      await esconderAba(s.page, s.cdp);
    } else {
      await toque(s.cdp, "touchEnd", [{ x: vazio[0], y: vazio[1], id: 1 }]);
      await raf2(s.page);
    }
    const depois = await s.page.evaluate(() => __k212.estado());
    return { antes: antes.blocos, durante: durante.blocos, depois: depois.blocos, historico: depois.historico, soltando: durante.soltando, origem, vazio, erros: s.erros };
  } finally { await s.ctx.close(); }
}

async function casoAlca(browser, url, tipoAlca, larga = false, tocar = false) {
  const s = await abrirContexto(browser, url, { width: 1280, height: 800, dpr: 1, mobile: false });
  try {
    const codigo = await s.page.evaluate(() => __k212.montarPistaCom(3));
    await abrirPorCodigo(s.page, s.cdp, codigo, false);
    if (tipoAlca === "ponta") await adicionarPeca(s.page, s.cdp, "ligacao", false);
    let ligado = null;
    if (larga) { await adicionarPeca(s.page, s.cdp, "reta", false); ligado = await s.page.evaluate(() => __k212.largar("reta", 400)); await raf2(s.page); }
    const id = await s.page.evaluate((tipoAlca) => {
      const id = tipoAlca === "ponta" ? __k212.blocoPorTipo("ligacao") : __k212.blocoPorTipo("reta");
      __k212.mirar(id, 0.55);
      return id;
    }, tipoAlca);
    await raf2(s.page);
    const pPeca = await s.page.evaluate((id) => __k212.pegavel(id), id);
    await clicarMouse(s.page, s.cdp, pPeca);
    await raf2(s.page);
    const alca = await s.page.evaluate((tipoAlca) => __k212.alca(tipoAlca), tipoAlca);
    if (!alca) return { achou: false, pPeca, erros: s.erros };
    const antes = await s.page.evaluate((id) => ({ lugar: __k212.lugar(id), pecas: __k212.pecas(), est: __k212.estado() }), id);
    await arrastarMouse(s.page, s.cdp, alca, [alca[0] + 120, alca[1] + 80], 12, { soltar: false });
    const durante = await s.page.evaluate((id) => ({ lugar: __k212.lugar(id), pecas: __k212.pecas(), est: __k212.estado() }), id);
    if (tocar) await esconderAba(s.page, s.cdp);
    else await s.page.evaluate(() => {
      const tela = document.getElementById("ed-tela");
      tela.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId: 1, pointerType: "mouse" }));
    });
    await raf2(s.page);
    const depois = await s.page.evaluate((id) => ({ lugar: __k212.lugar(id), pecas: __k212.pecas(), est: __k212.estado() }), id);
    return {
      achou: true, ligado,
      pPeca,
      alca,
      arrasteDurante: durante.est.arraste,
      antesPecas: antes.pecas,
      durantePecas: durante.pecas,
      mudou: JSON.stringify(durante.pecas) !== JSON.stringify(antes.pecas),
      voltou: JSON.stringify(depois.pecas) === JSON.stringify(antes.pecas),
      historico: depois.est.historico,
      arraste: depois.est.arraste,
      erros: s.erros,
    };
  } finally { await s.ctx.close(); }
}

async function casoRetangulo(browser, url) {
  const s = await abrirContexto(browser, url, { width: 1280, height: 800, dpr: 1, mobile: false });
  try {
    const codigo = await s.page.evaluate(() => __k212.montarPistaCom(3));
    await abrirPorCodigo(s.page, s.cdp, codigo, false);
    await raf2(s.page);
    const vazio = await s.page.evaluate(() => __k212.pontoVazio());
    const antes = await s.page.evaluate(() => __k212.estado());
    await arrastarMouse(s.page, s.cdp, vazio, [vazio[0] + 180, vazio[1] + 120], 8, { soltar: false });
    const durante = await s.page.evaluate(() => __k212.estado());
    await s.page.evaluate(() => {
      document.getElementById("ed-tela").dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId: 1, pointerType: "mouse" }));
    });
    await raf2(s.page);
    const depois = await s.page.evaluate(() => __k212.estado());
    return { antes: antes.marcados, durante: durante.marcados, depois: depois.marcados, arraste: depois.arraste, erros: s.erros };
  } finally { await s.ctx.close(); }
}

async function casoPinca(browser, url) {
  const s = await abrirContexto(browser, url, { width: 390, height: 844, dpr: 3, mobile: true });
  try {
    const codigo = await s.page.evaluate(() => __k212.montarPistaCom(3));
    await abrirPorCodigo(s.page, s.cdp, codigo, true);
    const id = await s.page.evaluate(() => { const id = __k212.blocoPorTipo("reta"); __k212.mirar(id, 0.35); return id; });
    await raf2(s.page);
    const p0 = await s.page.evaluate((id) => __k212.pegavel(id), id);
    const antes = await s.page.evaluate((id) => ({ lugar: __k212.lugar(id), est: __k212.estado(), pecas: __k212.pecas() }), id);
    await arrastarDedo(s.page, s.cdp, p0, [p0[0] + 40, p0[1] - 20], 6, { soltar: false, id: 1 });
    await toque(s.cdp, "touchStart", [{ x: p0[0] + 40, y: p0[1] - 20, id: 1 }, { x: p0[0] + 120, y: p0[1] + 40, id: 2 }]);
    await raf2(s.page);
    await toque(s.cdp, "touchMove", [{ x: p0[0] + 10, y: p0[1] - 40, id: 1 }, { x: p0[0] + 160, y: p0[1] + 70, id: 2 }]);
    await raf2(s.page);
    const durante = await s.page.evaluate(() => __k212.estado());
    await toque(s.cdp, "touchEnd", [{ x: p0[0] + 10, y: p0[1] - 40, id: 1 }, { x: p0[0] + 160, y: p0[1] + 70, id: 2 }]);
    await raf2(s.page);
    const depois = await s.page.evaluate((id) => ({ lugar: __k212.lugar(id), est: __k212.estado(), pecas: __k212.pecas() }), id);
    return {
      pecaVoltou: igualLugar(depois.lugar, antes.lugar),
      zoomMudou: durante.cam.zoom !== antes.est.cam.zoom || depois.est.cam.zoom !== antes.est.cam.zoom,
      historico: depois.est.historico,
      pecas: depois.pecas,
      cam: depois.est.cam,
      erros: s.erros,
    };
  } finally { await s.ctx.close(); }
}

async function casoMouseNormal(browser, url) {
  const s = await abrirContexto(browser, url, { width: 1280, height: 800, dpr: 1, mobile: false });
  try {
    const codigo = await s.page.evaluate(() => __k212.montarPistaCom(3));
    await abrirPorCodigo(s.page, s.cdp, codigo, false);
    const id = await s.page.evaluate(() => { const id = __k212.blocoPorTipo("reta"); __k212.mirar(id, 0.45); return id; });
    await raf2(s.page);
    const p0 = await s.page.evaluate((id) => __k212.pegavel(id), id);
    const antes = await s.page.evaluate(() => ({ pecas: __k212.pecas(), est: __k212.estado(), hash: __k212.canvasHash() }));
    await arrastarMouse(s.page, s.cdp, p0, [p0[0] + 70, p0[1] - 40], 8, { soltar: true });
    const depois = await s.page.evaluate(() => ({ pecas: __k212.pecas(), est: __k212.estado(), hash: __k212.canvasHash() }));
    await s.cdp.send("Input.dispatchKeyEvent", { type: "keyDown", modifiers: 2, key: "z", code: "KeyZ", windowsVirtualKeyCode: 90 });
    await s.cdp.send("Input.dispatchKeyEvent", { type: "keyUp", modifiers: 2, key: "z", code: "KeyZ", windowsVirtualKeyCode: 90 });
    await raf2(s.page);
    const undo = await s.page.evaluate(() => ({ pecas: __k212.pecas(), est: __k212.estado() }));
    return { antes, depois, undo, erros: s.erros };
  } finally { await s.ctx.close(); }
}

async function casoBlurMouse(browser, url) {
  const s = await abrirContexto(browser, url, { width: 1280, height: 800, dpr: 1, mobile: false });
  try {
    const codigo = await s.page.evaluate(() => __k212.montarPistaCom(3));
    await abrirPorCodigo(s.page, s.cdp, codigo, false);
    const id = await s.page.evaluate(() => { const id = __k212.blocoPorTipo("reta"); __k212.mirar(id, 0.45); return id; });
    await raf2(s.page);
    const p0 = await s.page.evaluate((id) => __k212.pegavel(id), id);
    await arrastarMouse(s.page, s.cdp, p0, [p0[0] + 50, p0[1] - 30], 6, { soltar: false });
    const durante = await s.page.evaluate((id) => ({ lugar: __k212.lugar(id), est: __k212.estado() }), id);
    await s.page.evaluate(() => window.dispatchEvent(new Event("blur")));
    await raf2(s.page);
    const depois = await s.page.evaluate((id) => ({ lugar: __k212.lugar(id), est: __k212.estado() }), id);
    await arrastarMouse(s.page, s.cdp, [p0[0] + 50, p0[1] - 30], [p0[0] + 80, p0[1] - 50], 4, { soltar: true });
    const fim = await s.page.evaluate((id) => ({ lugar: __k212.lugar(id), est: __k212.estado() }), id);
    return {
      arrasteSeguiu: !!depois.est.arraste,
      pecaContinuou: !igualLugar(depois.lugar, durante.lugar) || !!depois.est.arraste,
      historicoFim: fim.est.historico,
      erros: s.erros,
    };
  } finally { await s.ctx.close(); }
}

async function casoC(browser, url) {
  const s = await abrirContexto(browser, url, { width: 390, height: 844, dpr: 3, mobile: true });
  try {
    await abrirNovaPista(s.page, s.cdp, true);
    const id = await s.page.evaluate(() => { const id = __k212.blocoPorTipo("reta"); __k212.mirar(id, 0.35); return id; });
    await raf2(s.page);
    const p0 = await s.page.evaluate((id) => __k212.pegavel(id), id);
    const antes = await s.page.evaluate((id) => ({ lugar: __k212.lugar(id), est: __k212.estado() }), id);
    await arrastarDedo(s.page, s.cdp, p0, [p0[0] + 65, p0[1] - 40], 8, { soltar: false });
    const durante = await s.page.evaluate((id) => ({ lugar: __k212.lugar(id), est: __k212.estado() }), id);
    await esconderAba(s.page, s.cdp);
    const apos = await s.page.evaluate((id) => ({ lugar: __k212.lugar(id), est: __k212.estado() }), id);
    const pv = await s.page.evaluate(() => __k212.pontoVazio());
    await toque(s.cdp, "touchStart", [{ x: pv[0], y: pv[1], id: 2 }]);
    await raf2(s.page);
    const novo = await s.page.evaluate(() => __k212.estado());
    await toque(s.cdp, "touchEnd", [{ x: pv[0], y: pv[1], id: 2 }]);
    await raf2(s.page);
    return {
      moveu: !igualLugar(durante.lugar, antes.lugar),
      voltou: igualLugar(apos.lugar, antes.lugar),
      arraste: apos.est.arraste,
      dedos: apos.est.dedos,
      emGesto: apos.est.emGesto,
      pincaFantasma: !!novo.pinca,
      erros: s.erros,
    };
  } finally { await s.ctx.close(); }
}

async function abrirJanelaNomes(page, cdp, mobile) {
  if (mobile) await tocarSel(page, cdp, "#ed-salvar");
  else {
    const pt = await page.evaluate(() => {
      const r = document.getElementById("ed-salvar").getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    });
    await clicarMouse(page, cdp, pt);
  }
  await page.waitForFunction(() => !document.getElementById("falta-testar").hidden || !document.getElementById("nomes-externo").hidden, null, { timeout: 10000 });
  const falta = await page.evaluate(() => !document.getElementById("falta-testar").hidden);
  if (falta) {
    if (mobile) await tocarSel(page, cdp, "#falta-testar-ok");
    else {
      const pt = await page.evaluate(() => {
        const r = document.getElementById("falta-testar-ok").getBoundingClientRect();
        return [r.left + r.width / 2, r.top + r.height / 2];
      });
      await clicarMouse(page, cdp, pt);
    }
    await page.waitForFunction(() => !document.getElementById("teste-externo").hidden && !document.getElementById("teste-largar").disabled, null, { timeout: 20000 });
    if (mobile) {
      await tocarSel(page, cdp, '.velocidades button[data-velocidade="8"]');
      await tocarSel(page, cdp, "#teste-largar");
    } else {
      const v = await page.evaluate(() => {
        const r = document.querySelector('.velocidades button[data-velocidade="8"]').getBoundingClientRect();
        return [r.left + r.width / 2, r.top + r.height / 2];
      });
      await clicarMouse(page, cdp, v);
      const l = await page.evaluate(() => {
        const r = document.getElementById("teste-largar").getBoundingClientRect();
        return [r.left + r.width / 2, r.top + r.height / 2];
      });
      await clicarMouse(page, cdp, l);
    }
    await page.waitForFunction(() => !document.getElementById("nomes-externo").hidden, null, { timeout: 45000 });
  }
  await raf2(page);
}

async function casoB(browser, url, { width, height, tecladoH, mobile, dirImg, nomeFoto }) {
  const s = await abrirContexto(browser, url, { width, height, dpr: mobile ? 2 : 1, mobile });
  try {
    await abrirNovaPista(s.page, s.cdp, mobile);
    await abrirJanelaNomes(s.page, s.cdp, mobile);
    if (mobile) await tocarSel(s.page, s.cdp, "#nomes-pista");
    else {
      const pt = await s.page.evaluate(() => {
        const r = document.getElementById("nomes-pista").getBoundingClientRect();
        return [r.left + r.width / 2, r.top + r.height / 2];
      });
      await clicarMouse(s.page, s.cdp, pt);
    }
    if (tecladoH) {
      await s.page.setViewportSize({ width, height: tecladoH });
      await raf2(s.page);
    }
    await s.cdp.send("Input.insertText", { text: "Pista Teste" });
    await raf2(s.page);
    await s.page.evaluate(() => document.getElementById("nomes-autor").scrollIntoView({ block: "nearest" }));
    if (mobile) await tocarSel(s.page, s.cdp, "#nomes-autor");
    else {
      const pt = await s.page.evaluate(() => {
        const r = document.getElementById("nomes-autor").getBoundingClientRect();
        return [r.left + r.width / 2, r.top + r.height / 2];
      });
      await clicarMouse(s.page, s.cdp, pt);
    }
    await s.cdp.send("Input.insertText", { text: "Felps" });
    await raf2(s.page);
    const antes = await s.page.evaluate(() => {
      const ok = document.getElementById("nomes-ok");
      const jan = document.querySelector("#nomes-externo .janela-ext");
      const ro = ok.getBoundingClientRect();
      const hit = document.elementFromPoint(ro.left + ro.width / 2, ro.top + ro.height / 2);
      return {
        viewport: { w: window.innerWidth, h: window.innerHeight },
        okRect: { top: ro.top, bottom: ro.bottom },
        okDentro: ro.top >= 0 && ro.bottom <= window.innerHeight,
        okHit: !!(hit && ok.contains(hit)),
        overflowY: getComputedStyle(jan).overflowY,
        scrollH: jan.scrollHeight,
        clientH: jan.clientHeight,
        scrollTop: jan.scrollTop,
      };
    });
    if (nomeFoto && dirImg) await s.page.screenshot({ path: join(dirImg, nomeFoto), animations: "disabled" });
    await s.page.evaluate(() => {
      const jan = document.querySelector("#nomes-externo .janela-ext");
      jan.scrollTop = jan.scrollHeight;
      document.getElementById("nomes-ok").scrollIntoView({ block: "nearest" });
    });
    if (mobile) {
      const janela = await s.page.evaluate(() => {
        const r = document.querySelector("#nomes-externo .janela-ext").getBoundingClientRect();
        return { x: r.left + r.width / 2, y: Math.min(window.innerHeight - 20, r.top + r.height / 2) };
      });
      await toque(s.cdp, "touchStart", [{ x: janela.x, y: janela.y, id: 1 }]);
      await toque(s.cdp, "touchMove", [{ x: janela.x, y: janela.y - 80, id: 1 }]);
      await toque(s.cdp, "touchEnd", [{ x: janela.x, y: janela.y - 80, id: 1 }]);
      await raf2(s.page);
    }
    const depois = await s.page.evaluate(() => {
      const ok = document.getElementById("nomes-ok");
      const jan = document.querySelector("#nomes-externo .janela-ext");
      const ro = ok.getBoundingClientRect();
      const hit = document.elementFromPoint(Math.max(0, Math.min(window.innerWidth - 1, ro.left + ro.width / 2)), Math.max(0, Math.min(window.innerHeight - 1, ro.top + ro.height / 2)));
      return {
        scrollTop: jan.scrollTop,
        okRect: { top: ro.top, bottom: ro.bottom },
        okDentro: ro.top >= 0 && ro.bottom <= window.innerHeight,
        okHit: !!(hit && (ok === hit || ok.contains(hit))),
      };
    });
    if (nomeFoto && dirImg) await s.page.screenshot({ path: join(dirImg, nomeFoto.replace(".png", "-rolado.png")), animations: "disabled" });
    let gerou = false;
    if (depois.okDentro && depois.okHit) {
      if (mobile) await tocarSel(s.page, s.cdp, "#nomes-ok");
      else {
        const pt = await s.page.evaluate(() => {
          const r = document.getElementById("nomes-ok").getBoundingClientRect();
          return [r.left + r.width / 2, r.top + r.height / 2];
        });
        await clicarMouse(s.page, s.cdp, pt);
      }
      await raf2(s.page);
      gerou = await s.page.evaluate(() => !document.getElementById("codigo-externo").hidden);
    }
    return { antes, depois, gerou, erros: s.erros };
  } finally { await s.ctx.close(); }
}

async function casoIma(browser, url) {
  const s = await abrirContexto(browser, url, { width: 390, height: 844, dpr: 3, mobile: true });
  try {
    const codigo = await s.page.evaluate(() => __k212.montarPistaCom(3));
    await abrirPorCodigo(s.page, s.cdp, codigo, true);
    const ids = await s.page.evaluate(() => {
      const reta = __k212.blocoPorTipo("reta");
      __k212.mirar(reta, 0.4);
      return { reta, pecas: __k212.pecas() };
    });
    await raf2(s.page);
    const p0 = await s.page.evaluate((id) => __k212.pegavel(id), ids.reta);
    const alvo = await s.page.evaluate(() => {
      const f = __k212.blocoPorTipo("final");
      return __k212.pegavel(f);
    });
    const antes = await s.page.evaluate(() => ({ pecas: __k212.pecas(), est: __k212.estado() }));
    await arrastarDedo(s.page, s.cdp, p0, [alvo[0] - 10, alvo[1]], 12, { soltar: false });
    const durante = await s.page.evaluate(() => ({ pecas: __k212.pecas(), est: __k212.estado() }));
    await toque(s.cdp, "touchCancel", []);
    await raf2(s.page);
    const depois = await s.page.evaluate(() => ({ pecas: __k212.pecas(), est: __k212.estado() }));
    return {
      ajusteDurante: durante.est.arraste && durante.est.arraste.ajuste,
      pecasIguais: JSON.stringify(depois.pecas) === JSON.stringify(antes.pecas),
      historico: depois.est.historico,
      erros: s.erros,
    };
  } finally { await s.ctx.close(); }
}

function plantar(nome, passouQuandoDeveriaFalhar) {
  return { nome, acusado: !passouQuandoDeveriaFalhar };
}

const args = process.argv.slice(2);
const outJson = args[0] || "/tmp/gude-k212/prova.json";
const dirImg = args[1] || "/tmp/gude-k212/imagens";
mkdirSync(dirImg, { recursive: true });

if (!existsSync(CHROME)) throw new Error("Chrome instalado não encontrado");
if (!existsSync(PLAYWRIGHT)) throw new Error("playwright-core já presente não encontrado");

const srv = await servir({ v300: BASE, fix: "WORKTREE", velho: "1e266fcefd81612b34c5fe973e8542f12ff3999f" });
const { chromium } = await import(pathToFileURL(PLAYWRIGHT).href);
const browser = await chromium.launch({
  headless: true,
  executablePath: CHROME,
  args: [
    "--mute-audio",
    "--disable-gpu",
    "--disable-accelerated-2d-canvas",
    "--disable-gpu-rasterization",
    "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1",
  ],
});

const urlV = `${srv.origem}/v300/index.html`;
const urlF = `${srv.origem}/fix/index.html`;
const res = { chrome: browser.version(), base: BASE, casos: {}, plantados: [], controles: {}, normal: {}, defeitos: [] };

try {
  for (const [n, u] of [["v300", urlV], ["velho", `${srv.origem}/velho/index.html`], ["fix", urlF]]) for (const [m, tocar] of [["cancel", false], ["aba", true]]) {
    const r = await casoAlca(browser, u, "ponta", true, tocar); res.casos[`larga_${m}_${n}`] = r;
    console.log("LARGA", n, m, "ligado", JSON.stringify(r.ligado), "mudou", r.mudou, "voltou", r.voltou, "historico", r.historico, "erros", r.erros?.length);
  }
  res.casos.A_v300 = await casoA(browser, urlV);
  res.casos.A_fix = await casoA(browser, urlF);
  res.casos.A_soltar_v300 = await casoAControleSoltar(browser, urlV);
  res.casos.A_soltar_fix = await casoAControleSoltar(browser, urlF);
  res.casos.lib_cancel_v300 = await casoBiblioteca(browser, urlV, "cancel");
  res.casos.lib_cancel_fix = await casoBiblioteca(browser, urlF, "cancel");
  res.casos.lib_esconder_v300 = await casoBiblioteca(browser, urlV, "esconder");
  res.casos.lib_esconder_fix = await casoBiblioteca(browser, urlF, "esconder");
  res.casos.lib_soltar_v300 = await casoBiblioteca(browser, urlV, "soltar");
  res.casos.lib_soltar_fix = await casoBiblioteca(browser, urlF, "soltar");
  res.casos.giro_v300 = await casoAlca(browser, urlV, "giro");
  res.casos.giro_fix = await casoAlca(browser, urlF, "giro");
  res.casos.ponta_v300 = await casoAlca(browser, urlV, "ponta");
  res.casos.ponta_fix = await casoAlca(browser, urlF, "ponta");
  res.casos.ret_v300 = await casoRetangulo(browser, urlV);
  res.casos.ret_fix = await casoRetangulo(browser, urlF);
  res.casos.pinca_v300 = await casoPinca(browser, urlV);
  res.casos.pinca_fix = await casoPinca(browser, urlF);
  res.casos.mouse_v300 = await casoMouseNormal(browser, urlV);
  res.casos.mouse_fix = await casoMouseNormal(browser, urlF);
  res.casos.blur_v300 = await casoBlurMouse(browser, urlV);
  res.casos.blur_fix = await casoBlurMouse(browser, urlF);
  res.casos.C_v300 = await casoC(browser, urlV);
  res.casos.C_fix = await casoC(browser, urlF);
  res.casos.ima_v300 = await casoIma(browser, urlV);
  res.casos.ima_fix = await casoIma(browser, urlF);
  res.casos.B_v300 = await casoB(browser, urlV, { width: 844, height: 390, tecladoH: 210, mobile: true, dirImg, nomeFoto: "b-v300.png" });
  res.casos.B_fix = await casoB(browser, urlF, { width: 844, height: 390, tecladoH: 210, mobile: true, dirImg, nomeFoto: "b-fix.png" });
  res.casos.B_grande_v300 = await casoB(browser, urlV, { width: 1280, height: 800, tecladoH: 0, mobile: false, dirImg, nomeFoto: "b-grande-v300.png" });
  res.casos.B_grande_fix = await casoB(browser, urlF, { width: 1280, height: 800, tecladoH: 0, mobile: false, dirImg, nomeFoto: "b-grande-fix.png" });
} finally {
  await browser.close();
  srv.fechar();
}

const Aexiste = res.casos.A_v300.moveu && !res.casos.A_v300.voltou;
const Afix = res.casos.A_fix.moveu && res.casos.A_fix.voltou && res.casos.A_fix.historico === 0 && !res.casos.A_fix.arraste;
const Cexiste = res.casos.C_v300.moveu && (!res.casos.C_v300.voltou || res.casos.C_v300.arraste || res.casos.C_v300.dedos > 0 || res.casos.C_v300.pincaFantasma);
const Cfix = res.casos.C_fix.moveu && res.casos.C_fix.voltou && !res.casos.C_fix.arraste && res.casos.C_fix.dedos === 0 && !res.casos.C_fix.pincaFantasma;
const Bexiste = !res.casos.B_v300.depois.okDentro || !res.casos.B_v300.gerou;
const Bfix = res.casos.B_fix.depois.okDentro && res.casos.B_fix.gerou;
const BgrandeIgual = res.casos.B_grande_v300.gerou && res.casos.B_grande_fix.gerou
  && res.casos.B_grande_v300.antes.okDentro && res.casos.B_grande_fix.antes.okDentro
  && Math.round(res.casos.B_grande_v300.antes.okRect.top) === Math.round(res.casos.B_grande_fix.antes.okRect.top);
const soltarIgual = JSON.stringify(res.casos.A_soltar_v300.depois.pecas) === JSON.stringify(res.casos.A_soltar_fix.depois.pecas)
  && res.casos.A_soltar_v300.historico === res.casos.A_soltar_fix.historico
  && res.casos.A_soltar_v300.depois.hash === res.casos.A_soltar_fix.depois.hash;
const mouseIgual = JSON.stringify(res.casos.mouse_v300.depois.pecas) === JSON.stringify(res.casos.mouse_fix.depois.pecas)
  && res.casos.mouse_v300.depois.est.historico === res.casos.mouse_fix.depois.est.historico
  && JSON.stringify(res.casos.mouse_v300.undo.pecas) === JSON.stringify(res.casos.mouse_fix.undo.pecas);
const pincaIgual = JSON.stringify(res.casos.pinca_v300.pecas) === JSON.stringify(res.casos.pinca_fix.pecas)
  && res.casos.pinca_v300.historico === res.casos.pinca_fix.historico
  && res.casos.pinca_v300.pecaVoltou && res.casos.pinca_fix.pecaVoltou;
const blurNaoCancela = res.casos.blur_fix.arrasteSeguiu && res.casos.blur_v300.arrasteSeguiu;

res.plantados = [
  plantar("A-v300-peca-deveria-voltar", res.casos.A_v300.voltou),
  plantar("B-v300-ok-deveria-caber", res.casos.B_v300.antes.okDentro && res.casos.B_v300.gerou),
  plantar("C-v300-gesto-deveria-encerrar", !res.casos.C_v300.arraste && res.casos.C_v300.dedos === 0 && res.casos.C_v300.voltou),
];

res.controles = {
  Aexiste, Afix, Cexiste, Cfix, Bexiste, Bfix, BgrandeIgual, soltarIgual, mouseIgual, pincaIgual, blurNaoCancela,
  libCancelJaOkV300: res.casos.lib_cancel_v300.durante > res.casos.lib_cancel_v300.antes && res.casos.lib_cancel_v300.depois === res.casos.lib_cancel_v300.antes,
  libCancelFix: res.casos.lib_cancel_fix.durante > res.casos.lib_cancel_fix.antes && res.casos.lib_cancel_fix.depois === res.casos.lib_cancel_fix.antes,
  libEsconderV300: res.casos.lib_esconder_v300.durante > res.casos.lib_esconder_v300.antes && res.casos.lib_esconder_v300.depois === res.casos.lib_esconder_v300.antes,
  libEsconderFix: res.casos.lib_esconder_fix.durante > res.casos.lib_esconder_fix.antes && res.casos.lib_esconder_fix.depois === res.casos.lib_esconder_fix.antes,
  giroFixVoltou: res.casos.giro_fix.mudou && res.casos.giro_fix.voltou,
  pontaFixVoltou: res.casos.ponta_fix.mudou && res.casos.ponta_fix.voltou,
  retFixVoltou: JSON.stringify(res.casos.ret_fix.depois) === JSON.stringify(res.casos.ret_fix.antes),
  imaFixVoltou: res.casos.ima_fix.pecasIguais,
};

if (!Aexiste) res.defeitos.push("A não apareceu na v3.0");
if (!Afix) res.defeitos.push("A não sumiu na branch");
if (!Cexiste) res.defeitos.push("C não apareceu na v3.0");
if (!Cfix) res.defeitos.push("C não sumiu na branch");
if (!Bexiste) res.defeitos.push("B não apareceu na v3.0");
if (!Bfix) res.defeitos.push("B não sumiu na branch");
if (!soltarIgual) res.defeitos.push("uso normal de toque divergiu da v3.0");
if (!mouseIgual) res.defeitos.push("arrasto com mouse divergiu da v3.0");
if (!pincaIgual) res.defeitos.push("pinça divergiu da v3.0");
if (!BgrandeIgual) res.defeitos.push("janela em tela grande divergiu");
if (!blurNaoCancela) res.defeitos.push("blur cancelou arrasto de mouse");
if (!res.controles.libCancelFix) res.defeitos.push("cancelar peça nova da biblioteca falhou");
if (!res.controles.libEsconderFix) res.defeitos.push("esconder aba no arrasto da biblioteca falhou");
if (!res.controles.giroFixVoltou) res.defeitos.push("giro cancelado não voltou");
if (!res.controles.pontaFixVoltou) res.defeitos.push("ponta cancelada não voltou");
if (!res.controles.retFixVoltou) res.defeitos.push("retângulo cancelado não voltou");
if (!res.controles.imaFixVoltou) res.defeitos.push("encaixe cancelado não voltou");
if (res.plantados.some((p) => !p.acusado)) res.defeitos.push("controle plantado não acusou");

writeFileSync(outJson, JSON.stringify(res, null, 2));
console.log(JSON.stringify({ controles: res.controles, plantados: res.plantados, defeitos: res.defeitos }, null, 2));
if (res.defeitos.length) process.exit(1);
