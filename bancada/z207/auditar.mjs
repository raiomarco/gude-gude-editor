// Diagnóstico dos defeitos A-F do editor GUDE GUDE (MARCO-2410 / MARCO-2411)
// Chrome real via CDP: toque real (A-D), mouse e teclado reais (E-F), com controles.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const REPO = process.cwd();
const git = (...a) => execFileSync("git", a, { cwd: REPO, maxBuffer: 1 << 28 });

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

function resolverPlaywright() {
  if (process.env.PLAYWRIGHT_CORE && existsSync(process.env.PLAYWRIGHT_CORE)) return process.env.PLAYWRIGHT_CORE;
  for (const c of [
    "/home/raiomarco/.npm/_npx/d6c95a2c1e52845a/node_modules/playwright-core/index.mjs",
    "/home/raiomarco/.npm/_npx/9833c18b2d85bc59/node_modules/playwright-core/index.mjs",
    "/home/raiomarco/.npm/_npx/53b5ca06f5b71ebd/node_modules/playwright-core/index.mjs",
  ]) if (existsSync(c)) return c;
  throw new Error("playwright-core não encontrado");
}

function resolverChromium() {
  if (process.env.CHROMIUM && existsSync(process.env.CHROMIUM)) return process.env.CHROMIUM;
  for (const c of ["/usr/bin/chromium", "/home/raiomarco/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"])
    if (existsSync(c)) return c;
  throw new Error("Chromium não encontrado");
}

// Sonda SOMENTE-LEITURA injetada ao final de editor.js para ler estado interno e achar pontos pegáveis.
const SONDA = `
window.__z207 = {
  estado() {
    return {
      aberto: !!aberto,
      emConstrucao: !$("ed-construcao").hidden,
      blocos: rascunho ? rascunho.blocos.length : 0,
      marcados: [...marcados],
      historico: historico.length,
      refeitos: refeitos.length,
      emGesto: !!emGesto,
      gestoGravado: !!gestoGravado,
      montagemPendente: !!montagemPendente,
      dedos: dedos.size,
      pinca: !!pinca,
      arraste: arraste ? { tipo: arraste.tipo, moveu: !!arraste.moveu, principal: arraste.principal ?? null, ids: arraste.ids ? arraste.ids.length : 0 } : null,
      arrastandoClasse: tela.classList.contains("arrastando"),
      grupoNoToque: !!grupoNoToque,
      ehCelular: ehCelular(),
      cam: { ...cam },
      recados: [...$("ed-recados").children].map((e) => e.textContent.trim()),
    };
  },
  blocoPorTipo(tipo) {
    const b = rascunho?.blocos.find((x) => x.tipo === tipo);
    return b ? b.id : null;
  },
  lugar(id) {
    const b = blocoPorId(id);
    return b ? { x: b.x, y: b.y, giro: b.params.giro || 0 } : null;
  },
  areaLivre() {
    const r = tela.getBoundingClientRect(), a = areaLivre();
    return { x1: a.x1 + r.left, y1: a.y1 + r.top, x2: a.x2 + r.left, y2: a.y2 + r.top, rw: r.width, rh: r.height };
  },
  mirar(id, zoom = 0.45, offsetYFrac = 0) {
    const c = infoDe(id)?.caixa;
    if (!c) return false;
    const r = tela.getBoundingClientRect(), a = areaLivre();
    cam.zoom = zoom;
    const targetX = (a.x1 + a.x2) / 2;
    const targetY = (a.y1 + a.y2) / 2 + offsetYFrac * (a.y2 - a.y1);
    cam.x = (c.x1 + c.x2) / 2 - (targetX - r.width / 2) / cam.zoom;
    cam.y = (c.y1 + c.y2) / 2 - (targetY - r.height / 2) / cam.zoom;
    return true;
  },
  mirarTopoEm(id, zoom, alvoSy, alvoSx = null) {
    const c = infoDe(id)?.caixa;
    if (!c) return false;
    const r = tela.getBoundingClientRect(), a = areaLivre();
    cam.zoom = zoom;
    const targetX = alvoSx !== null ? alvoSx : (a.x1 + a.x2) / 2;
    cam.x = (c.x1 + c.x2) / 2 - (targetX - r.width / 2) / cam.zoom;
    cam.y = c.y1 - (alvoSy - r.height / 2) / cam.zoom;
    return true;
  },
  pegavel(id) {
    const c = infoDe(id)?.caixa;
    if (!c) return null;
    const r = tela.getBoundingClientRect(), a = areaLivre(), n = 24;
    let melhor = null;
    for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) {
      const x = c.x1 + ((c.x2 - c.x1) * i) / n, y = c.y1 + ((c.y2 - c.y1) * j) / n;
      if (blocoEm(x, y) !== id) continue;
      const [sx, sy] = paraTela(x, y);
      if (sx < 6 || sx > r.width - 6 || sy < 6 || sy > r.height - 6) continue;
      if (botaoDoBlocoEm(sx, sy) || juntaEm(sx, sy) || alcaEm(sx, sy) || numeroEm(sx, sy)) continue;
      const gx = sx + r.left, gy = sy + r.top;
      if (document.elementFromPoint(gx, gy) !== tela) continue;
      const folga = document.elementFromPoint(gx - 10, gy - 10) === tela && document.elementFromPoint(gx + 10, gy + 10) === tela
        && document.elementFromPoint(gx - 10, gy + 10) === tela && document.elementFromPoint(gx + 10, gy - 10) === tela;
      const d = (folga ? 0 : 1e6) + (i - n / 2) ** 2 + (j - n / 2) ** 2;
      if (!melhor || d < melhor[0]) melhor = [d, sx + r.left, sy + r.top];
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
  async montarPistaCom(totalBlocos, { incluirBotao = true, incluirPortal = false } = {}) {
    const [{ codificar }, { blocoNovo, encadear }] = await Promise.all([import("./codigo.js"), import("./blocos.js")]);
    const base = encadear([blocoNovo("comeco", 1), blocoNovo("reta", 2), blocoNovo("final", 3)]);
    const r0 = base[1];
    const blocos = [...base];
    let id = 4;
    if (incluirBotao) {
      const bt = blocoNovo("botao", id++, r0.x + 80, r0.y + 80, 0); bt.params.numero = 1;
      const pt = blocoNovo("porta", id++, r0.x + 220, r0.y + 80, 0); pt.params.numero = 1;
      blocos.push(bt, pt);
    }
    if (incluirPortal) {
      const az = blocoNovo("portal", id++, 0, 1200, 0); az.params.canal = 1; az.params.numero = 1;
      const rs = blocoNovo("portal_saida", id++, 300, 1200, 0); rs.params.canal = 1;
      blocos.push(az, rs);
    }
    let col = 0, row = 0;
    while (blocos.length < totalBlocos) {
      blocos.push(blocoNovo("bumper", id++, col * 180, 1600 + row * 180, 0));
      if (++col >= 18) { col = 0; row++; }
    }
    return codificar({ nome: "Pista Teste", modo: "cima", tema: "classico", blocos }, "Bancada");
  },
};
`;

function carregarArvore(ref) {
  const m = new Map();
  if (ref === "WORKTREE") {
    const ls = git("ls-files", "-co", "--exclude-standard").toString("utf8").split("\n").filter(Boolean);
    for (const f of ls) {
      if (f.startsWith("bancada/")) continue;
      let buf = readFileSync(join(REPO, f));
      if (f === "editor.js") buf = Buffer.concat([buf, Buffer.from("\n" + SONDA)]);
      m.set(f, buf);
    }
  } else {
    const ls = git("ls-tree", "-r", "--name-only", ref).toString("utf8").split("\n").filter(Boolean);
    for (const f of ls) {
      if (f.startsWith("bancada/")) continue;
      let buf = git("show", `${ref}:${f}`);
      if (f === "editor.js") buf = Buffer.concat([buf, Buffer.from("\n" + SONDA)]);
      m.set(f, buf);
    }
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
  await page.waitForFunction(() => window.__z207, null, { polling: 30 });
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

// ---------- CASO A: pointercancel no meio do arrasto ----------
async function casoA(browser, url) {
  const rodarUm = async (comCancel) => {
    const s = await abrirContexto(browser, url, { width: 390, height: 844, dpr: 3, mobile: true });
    try {
      // Abre pista de 3 peças pelo código para começar com historico === 0 (como quem abriu uma pista pronta)
      const codigo = await s.page.evaluate(() => __z207.montarPistaCom(3, { incluirBotao: false }));
      await abrirPorCodigo(s.page, s.cdp, codigo, true);
      const id = await s.page.evaluate(() => {
        const id = __z207.blocoPorTipo("reta");
        __z207.mirar(id, 0.35);
        return id;
      });
      await raf2(s.page);
      const p0 = await s.page.evaluate((id) => __z207.pegavel(id), id);
      const antes = await s.page.evaluate((id) => ({ lugar: __z207.lugar(id), est: __z207.estado() }), id);
      const p1 = [p0[0] + 60, p0[1] - 50];
      await arrastarDedo(s.page, s.cdp, p0, p1, 8, { soltar: !comCancel });
      const durante = await s.page.evaluate((id) => ({ lugar: __z207.lugar(id), est: __z207.estado() }), id);
      if (comCancel) {
        await toque(s.cdp, "touchCancel", []);
        await raf2(s.page);
      }
      const depois = await s.page.evaluate((id) => ({ lugar: __z207.lugar(id), est: __z207.estado() }), id);
      // Tenta desfazer pelo botão de toque
      await tocarSel(s.page, s.cdp, "#ed-desfazer-toque");
      await raf2(s.page);
      const aposDesfazer = await s.page.evaluate((id) => ({ lugar: __z207.lugar(id), est: __z207.estado() }), id);
      const moveuAntesDeTerminar = durante.lugar.x !== antes.lugar.x || durante.lugar.y !== antes.lugar.y;
      const deslocadaAposFim = depois.lugar.x !== antes.lugar.x || depois.lugar.y !== antes.lugar.y;
      const voltouNoDesfazer = aposDesfazer.lugar.x === antes.lugar.x && aposDesfazer.lugar.y === antes.lugar.y;
      return {
        antes: { lugar: antes.lugar, blocos: antes.est.blocos, historico: antes.est.historico },
        durante: { lugar: durante.lugar, moveu: moveuAntesDeTerminar, arraste: durante.est.arraste },
        depois: { lugar: depois.lugar, blocos: depois.est.blocos, historico: depois.est.historico, arraste: depois.est.arraste, dedos: depois.est.dedos, deslocada: deslocadaAposFim },
        aposDesfazer: { lugar: aposDesfazer.lugar, blocos: aposDesfazer.est.blocos, historico: aposDesfazer.est.historico, voltou: voltouNoDesfazer, recados: aposDesfazer.est.recados },
        erros: s.erros,
      };
    } finally { await s.ctx.close(); }
  };
  const caso = await rodarUm(true);
  const controle = await rodarUm(false);
  return {
    existe: caso.depois.deslocada && (!caso.aposDesfazer.voltou || caso.aposDesfazer.blocos !== caso.antes.blocos),
    caso,
    controle,
  };
}

// ---------- CASO B: celular deitado com teclado aberto corta #nomes-ok ----------
async function casoB(browser, url, dirImg, sufixo) {
  const rodarUm = async ({ width, height, dpr, tecladoH, tirarFoto }) => {
    const s = await abrirContexto(browser, url, { width, height, dpr, mobile: true });
    try {
      await abrirNovaPista(s.page, s.cdp, true);
      // Fluxo real da v3.0: tocar Gerar código -> abre Falta testar -> Testar -> 8x -> volta sozinho e abre #nomes-externo
      await tocarSel(s.page, s.cdp, "#ed-salvar");
      await s.page.waitForFunction(() => !document.getElementById("falta-testar").hidden);
      await tocarSel(s.page, s.cdp, "#falta-testar-ok");
      await s.page.waitForFunction(() => !document.getElementById("teste-externo").hidden && !document.getElementById("teste-largar").disabled, null, { timeout: 20000 });
      await tocarSel(s.page, s.cdp, '.velocidades button[data-velocidade="8"]');
      await tocarSel(s.page, s.cdp, "#teste-largar");
      // Espera o teste completo terminar e abrir #nomes-externo automaticamente (1s depois da última bolinha)
      await s.page.waitForFunction(() => !document.getElementById("nomes-externo").hidden, null, { timeout: 30000 });
      await raf2(s.page);
      // Toca no campo nome da pista
      await tocarSel(s.page, s.cdp, "#nomes-pista");
      if (tecladoH) {
        await s.page.setViewportSize({ width, height: tecladoH });
        await raf2(s.page);
      }
      await s.cdp.send("Input.insertText", { text: "Pista Teste" });
      await raf2(s.page);
      // Foca autor (pode precisar rolar dentro da janela se houver scroll)
      const autorVis = await s.page.evaluate(() => {
        const e = document.getElementById("nomes-autor");
        e.scrollIntoView({ block: "nearest" });
        const r = e.getBoundingClientRect();
        return { top: r.top, bottom: r.bottom, innerH: window.innerHeight };
      });
      await tocarSel(s.page, s.cdp, "#nomes-autor");
      await s.cdp.send("Input.insertText", { text: "Felps" });
      await raf2(s.page);
      const medAntesScroll = await s.page.evaluate(() => {
        const ok = document.getElementById("nomes-ok");
        const jan = document.querySelector("#nomes-externo .janela-ext");
        const cen = document.getElementById("nomes-externo");
        const ro = ok.getBoundingClientRect();
        const rj = jan.getBoundingClientRect();
        const hit = document.elementFromPoint(ro.left + ro.width / 2, ro.top + ro.height / 2);
        return {
          viewport: { w: window.innerWidth, h: window.innerHeight },
          okRect: { left: Math.round(ro.left), top: Math.round(ro.top), right: Math.round(ro.right), bottom: Math.round(ro.bottom) },
          okDentro: ro.top >= 0 && ro.bottom <= window.innerHeight,
          okHit: !!(hit && ok.contains(hit)),
          okDisabled: ok.disabled,
          janelaRect: { top: Math.round(rj.top), bottom: Math.round(rj.bottom), h: Math.round(rj.height) },
          janelaScroll: { scrollH: jan.scrollHeight, clientH: jan.clientHeight, overflowY: getComputedStyle(jan).overflowY },
          centroScroll: { scrollH: cen.scrollHeight, clientH: cen.clientHeight, overflowY: getComputedStyle(cen).overflowY },
        };
      });
      let foto = null;
      if (tirarFoto && dirImg) {
        mkdirSync(dirImg, { recursive: true });
        foto = join(dirImg, `b-${sufixo}.png`);
        await s.page.screenshot({ path: foto, animations: "disabled" });
      }
      // Tenta rolar com gesto de dedo para cima dentro de .janela-ext para alcançar #nomes-ok com teclado aberto
      const janCentro = await s.page.evaluate(() => {
        const r = document.querySelector("#nomes-externo .janela-ext").getBoundingClientRect();
        return [r.right - 14, r.top + r.height * 0.85, r.top + r.height * 0.15];
      });
      await arrastarDedo(s.page, s.cdp, [janCentro[0], janCentro[1]], [janCentro[0], janCentro[2]], 8);
      await arrastarDedo(s.page, s.cdp, [janCentro[0], janCentro[1]], [janCentro[0], janCentro[2]], 8);
      await raf2(s.page);
      const medAposScroll = await s.page.evaluate(() => {
        const ok = document.getElementById("nomes-ok");
        const jan = document.querySelector("#nomes-externo .janela-ext");
        const ro = ok.getBoundingClientRect();
        const hit = document.elementFromPoint(ro.left + ro.width / 2, ro.top + ro.height / 2);
        return {
          scrollTop: Math.round(jan.scrollTop),
          okRect: { left: Math.round(ro.left), top: Math.round(ro.top), right: Math.round(ro.right), bottom: Math.round(ro.bottom) },
          okDentro: ro.top >= 0 && ro.bottom <= window.innerHeight,
          okHit: !!(hit && ok.contains(hit)),
        };
      });
      let fotoAposScroll = null;
      if (tirarFoto && dirImg && medAposScroll.okDentro && medAposScroll.okHit) {
        fotoAposScroll = join(dirImg, `b-rolado-${sufixo}.png`);
        await s.page.screenshot({ path: fotoAposScroll, animations: "disabled" });
      }
      let gerouComTeclado = false;
      if (medAposScroll.okDentro && medAposScroll.okHit) {
        await tocarSel(s.page, s.cdp, "#nomes-ok");
        await raf2(s.page);
        gerouComTeclado = await s.page.evaluate(() => !document.getElementById("codigo-externo").hidden);
      }
      return { autorVis, medAntesScroll, medAposScroll, gerouComTeclado, foto, fotoAposScroll, erros: s.erros };
    } finally { await s.ctx.close(); }
  };

  const caso = await rodarUm({ width: 844, height: 390, dpr: 3, tecladoH: 210, tirarFoto: true });
  const caso740 = await rodarUm({ width: 740, height: 360, dpr: 2, tecladoH: 195, tirarFoto: false });
  const controle = await rodarUm({ width: 390, height: 844, dpr: 3, tecladoH: 460, tirarFoto: false });
  return {
    existe: (!caso.medAposScroll.okDentro || !caso.medAposScroll.okHit) || (!caso740.medAposScroll.okDentro || !caso740.medAposScroll.okHit),
    caso844: caso,
    caso740,
    controlePe390: controle,
  };
}

// ---------- CASO C: aba escondida no meio do arrasto deixa o gesto aberto ----------
async function casoC(browser, url) {
  const rodarUm = async (modo) => {
    const s = await abrirContexto(browser, url, { width: 390, height: 844, dpr: 3, mobile: true });
    try {
      await abrirNovaPista(s.page, s.cdp, true);
      const id = await s.page.evaluate(() => {
        const id = __z207.blocoPorTipo("reta");
        __z207.mirar(id, 0.35);
        return id;
      });
      await raf2(s.page);
      const p0 = await s.page.evaluate((id) => __z207.pegavel(id), id);
      const p1 = [p0[0] + 65, p0[1] - 40];
      const antes = await s.page.evaluate((id) => ({ lugar: __z207.lugar(id), est: __z207.estado() }), id);
      // Monitora se o navegador disparou visibilitychange / pointercancel / blur
      await s.page.evaluate(() => {
        window.__evs = [];
        document.addEventListener("visibilitychange", () => window.__evs.push("vis:" + document.visibilityState));
        window.addEventListener("blur", () => window.__evs.push("blur"));
        document.getElementById("ed-tela").addEventListener("pointercancel", () => window.__evs.push("pointercancel"));
      });
      await arrastarDedo(s.page, s.cdp, p0, p1, 8, { soltar: modo === "controle" });
      const durante = await s.page.evaluate((id) => ({ lugar: __z207.lugar(id), est: __z207.estado() }), id);
      if (modo === "soVisibility" || modo === "visibilityEBlur") {
        // Simula aba escondida sem sintetizar pointercancel (igual T188 g5)
        await s.page.evaluate((comBlur) => {
          Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
          Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
          document.dispatchEvent(new Event("visibilitychange"));
          if (comBlur) window.dispatchEvent(new Event("blur"));
        }, modo === "visibilityEBlur");
        try { await s.cdp.send("Page.setWebLifecycleState", { state: "frozen" }); } catch {}
        await esperar(100);
        try { await s.cdp.send("Page.setWebLifecycleState", { state: "active" }); } catch {}
        await s.page.evaluate((comBlur) => {
          Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
          Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
          document.dispatchEvent(new Event("visibilitychange"));
          if (comBlur) window.dispatchEvent(new Event("focus"));
        }, modo === "visibilityEBlur");
        await raf2(s.page);
      }
      const aposVolta = await s.page.evaluate((id) => ({
        lugar: __z207.lugar(id),
        est: __z207.estado(),
        evs: window.__evs,
      }), id);
      // Na volta, um toque simples com 1 dedo novo (id=2) em ponto vazio para ver se entra em pinça fantasma
      const pv = await s.page.evaluate(() => __z207.pontoVazio());
      await toque(s.cdp, "touchStart", [{ x: pv[0], y: pv[1], id: 2 }]);
      await raf2(s.page);
      const aposNovoDedo = await s.page.evaluate(() => __z207.estado());
      await toque(s.cdp, "touchEnd", [{ x: pv[0], y: pv[1], id: 2 }]);
      await raf2(s.page);
      return {
        antes: { lugar: antes.lugar },
        durante: { arraste: durante.est.arraste, dedos: durante.est.dedos, emGesto: durante.est.emGesto },
        aposVolta: {
          lugar: aposVolta.lugar,
          arraste: aposVolta.est.arraste,
          dedos: aposVolta.est.dedos,
          pinca: aposVolta.est.pinca,
          emGesto: aposVolta.est.emGesto,
          evs: aposVolta.evs,
        },
        aposNovoDedo: { dedos: aposNovoDedo.dedos, pinca: aposNovoDedo.pinca, arraste: aposNovoDedo.arraste },
        erros: s.erros,
      };
    } finally { await s.ctx.close(); }
  };

  const soVisibility = await rodarUm("soVisibility");
  const visibilityEBlur = await rodarUm("visibilityEBlur");
  const controle = await rodarUm("controle");
  const abertoEmAlgum = !!(soVisibility.aposVolta.arraste || soVisibility.aposVolta.dedos > 0 || visibilityEBlur.aposVolta.arraste || visibilityEBlur.aposVolta.dedos > 0);
  return { existe: abertoEmAlgum, soVisibility, visibilityEBlur, controle };
}

// ---------- CASO D: em tela baixa, o painel da peça cobre os botões de toque ----------
async function casoD(browser, url, dirImg, sufixo) {
  const medirBotoes = async (page) => page.evaluate(() => {
    const ids = ["ed-desfazer-toque", "ed-refazer-toque", "ed-grupo-toque", "ed-checkpoint"];
    const op = document.getElementById("ed-opcoes-lado");
    const slider = document.querySelector("#ed-opcoes-lado .ed-opcao-slider:not([hidden])");
    const retOp = [op && !op.hidden ? op.getBoundingClientRect() : null, slider ? slider.getBoundingClientRect() : null].filter(Boolean);
    const interArea = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    const botoes = {};
    for (const id of ids) {
      const e = document.getElementById(id);
      const r = e.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const hit = document.elementFromPoint(cx, cy);
      const hitTopo = document.elementFromPoint(cx, r.top + 4);
      const areaSobre = Math.round(retOp.reduce((s, o) => s + interArea(r, o), 0));
      const hitBloq = (h) => !!(r.width && r.height && h && e.contains(h));
      const piorHit = !hitBloq(hit) ? hit : (!hitBloq(hitTopo) ? hitTopo : hit);
      botoes[id] = {
        rect: { left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom) },
        livreCentro: hitBloq(hit),
        livre: hitBloq(hit) && hitBloq(hitTopo) && areaSobre === 0,
        areaSobrePx2: areaSobre,
        cobertoPor: piorHit ? `${piorHit.tagName.toLowerCase()}#${piorHit.id}.${piorHit.className}` : null,
        cobertoPorAncestral: piorHit?.closest?.("#ed-opcoes-lado, #ed-painel, #ed-ferramentas, #ed-barra")?.id || null,
      };
    }
    const rectDe = (id) => {
      const e = document.getElementById(id);
      if (!e || e.hidden) return null;
      const r = e.getBoundingClientRect();
      return { left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height), z: getComputedStyle(e).zIndex };
    };
    const sliderRect = slider ? (() => { const r = slider.getBoundingClientRect(); return { left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom) }; })() : null;
    return {
      viewport: { w: window.innerWidth, h: window.innerHeight },
      areaLivre: __z207.areaLivre(),
      barra: rectDe("ed-barra"),
      painel: rectDe("ed-painel"),
      opcoesLado: rectDe("ed-opcoes-lado"),
      opcoesClasses: op ? [...op.classList] : [],
      sliderRect,
      ferramentas: rectDe("ed-ferramentas"),
      biblioteca: rectDe("ed-biblioteca"),
      botoes,
      algumCoberto: Object.values(botoes).some((b) => !b.livre),
      cobertos: Object.entries(botoes).filter(([, v]) => !v.livre).map(([k, v]) => `${k}<-${v.cobertoPorAncestral || v.cobertoPor}(${v.areaSobrePx2}px2)`),
    };
  });

  const rodarUm = async ({ width, height, dpr, alvoSy = null, alvoSx = null, offsetYFrac = 0.35, abrirSlider = false, pecas = ["comeco", "reta", "final"], tipoAlvo = "reta", nomeFoto = null }) => {
    const s = await abrirContexto(browser, url, { width, height, dpr, mobile: true });
    try {
      await abrirNovaPista(s.page, s.cdp, true, { comPecas: pecas });
      const id = await s.page.evaluate(([tipo, off, sy, sx]) => {
        const id = __z207.blocoPorTipo(tipo);
        if (sy !== null) __z207.mirarTopoEm(id, 0.35, sy, sx);
        else __z207.mirar(id, 0.35, off);
        return id;
      }, [tipoAlvo, offsetYFrac, alvoSy, alvoSx]);
      await raf2(s.page);
      const p0 = await s.page.evaluate((id) => __z207.pegavel(id), id);
      if (!p0) throw new Error(`casoD ${width}x${height}: ponto pegável não encontrado`);
      await tocarPonto(s.page, s.cdp, p0);
      await raf2(s.page);
      if (abrirSlider) {
        await tocarSel(s.page, s.cdp, "#ed-opcoes-lado .ed-opcao-botao");
        await raf2(s.page);
      }
      const med = await medirBotoes(s.page);
      let sliderMudou = null;
      if (abrirSlider) {
        sliderMudou = await s.page.evaluate(() => {
          const inp = document.querySelector("#ed-opcoes-lado .ed-opcao-slider:not([hidden]) input[type=range]");
          if (!inp) return false;
          const antes = inp.value;
          inp.value = String(Number(antes) < Number(inp.max) ? Number(antes) + 1 : Number(antes) - 1);
          inp.dispatchEvent(new Event("input", { bubbles: true }));
          inp.dispatchEvent(new Event("change", { bubbles: true }));
          return inp.value !== antes;
        });
        await raf2(s.page);
      }
      let foto = null;
      if (nomeFoto && dirImg) {
        mkdirSync(dirImg, { recursive: true });
        foto = join(dirImg, nomeFoto);
        await s.page.screenshot({ path: foto, animations: "disabled" });
      }
      return { med, sliderMudou, foto, erros: s.erros };
    } finally { await s.ctx.close(); }
  };

  // Cenários reais em celular deitado baixo:
  // 1) 740x360 com peça na faixa inferior e barra de parâmetro aberta (#ed-opcoes-lado.abaixo desce sobre #ed-ferramentas)
  const cel740Slider = await rodarUm({ width: 740, height: 360, dpr: 2, alvoSy: 155, abrirSlider: true, nomeFoto: `d-slider-${sufixo}.png` });
  // 2) 667x320 (celular deitado com barra do navegador) só selecionando a peça na faixa inferior (sem nem abrir slider!)
  const cel667Fechado = await rodarUm({ width: 667, height: 320, dpr: 2, alvoSy: 145, alvoSx: 385, abrirSlider: false, nomeFoto: `d-fechado-${sufixo}.png` });
  // 3) 740x360 com peça sem final (aviso no #ed-painel)
  const cel740Aviso = await rodarUm({ width: 740, height: 360, dpr: 2, alvoSy: 155, abrirSlider: false, pecas: ["comeco", "reta"] });
  // Controle: 390x844 em pé, inclusive com slider aberto e peça baixa
  const controle390 = await rodarUm({ width: 390, height: 844, dpr: 3, alvoSy: 450, abrirSlider: true });
  return {
    existe: cel740Slider.med.algumCoberto || cel667Fechado.med.algumCoberto || cel740Aviso.med.algumCoberto,
    cel740Slider,
    cel667Fechado,
    cel740Aviso,
    controle390,
  };
}

// ---------- CASO E: Escape no meio do arrasto zera a seleção, mas o arrasto continua ----------
async function casoE(browser, url) {
  const rodarUm = async (modo) => {
    const s = await abrirContexto(browser, url, { width: 1280, height: 800, dpr: 1, mobile: false });
    try {
      await abrirNovaPista(s.page, s.cdp, false);
      const id = await s.page.evaluate(() => {
        const id = __z207.blocoPorTipo("reta");
        __z207.mirar(id, 0.5);
        return id;
      });
      await raf2(s.page);
      const p0 = await s.page.evaluate((id) => __z207.pegavel(id), id);
      const antes = await s.page.evaluate((id) => ({ lugar: __z207.lugar(id), est: __z207.estado() }), id);

      if (modo === "escapeForaArrasto") {
        await clicarMouse(s.page, s.cdp, p0);
        const selAntes = await s.page.evaluate(() => __z207.estado().marcados);
        await s.cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
        await s.cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
        await raf2(s.page);
        const selDepois = await s.page.evaluate(() => __z207.estado().marcados);
        return { selAntes, selDepois, erros: s.erros };
      }

      // Inicia arrasto com mouse real
      await s.cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: p0[0], y: p0[1], button: "none", buttons: 0 });
      await s.cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x: p0[0], y: p0[1], button: "left", buttons: 1, clickCount: 1 });
      await raf2(s.page);
      for (let k = 1; k <= 5; k++) {
        await s.cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: p0[0] + 15 * k, y: p0[1] - 8 * k, button: "left", buttons: 1 });
        await raf2(s.page);
      }
      const meioAntesEsc = await s.page.evaluate((id) => ({ lugar: __z207.lugar(id), est: __z207.estado() }), id);
      if (modo === "escapeDuranteArrasto") {
        await s.cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
        await s.cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
        await raf2(s.page);
      }
      const aposEsc = await s.page.evaluate((id) => ({ lugar: __z207.lugar(id), est: __z207.estado() }), id);
      // Continua arrastando mais 80px para a direita
      for (let k = 1; k <= 5; k++) {
        await s.cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: p0[0] + 75 + 16 * k, y: p0[1] - 40 - 6 * k, button: "left", buttons: 1 });
        await raf2(s.page);
      }
      const depoisMoverMais = await s.page.evaluate((id) => ({ lugar: __z207.lugar(id), est: __z207.estado() }), id);
      await s.cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: p0[0] + 155, y: p0[1] - 70, button: "left", buttons: 0, clickCount: 1 });
      await raf2(s.page);
      const aposSoltar = await s.page.evaluate((id) => ({ lugar: __z207.lugar(id), est: __z207.estado() }), id);
      return {
        id,
        antes: { lugar: antes.lugar, historico: antes.est.historico },
        meioAntesEsc: { lugar: meioAntesEsc.lugar, marcados: meioAntesEsc.est.marcados, arraste: meioAntesEsc.est.arraste },
        aposEsc: { lugar: aposEsc.lugar, marcados: aposEsc.est.marcados, arraste: aposEsc.est.arraste },
        depoisMoverMais: {
          lugar: depoisMoverMais.lugar,
          continuouMovendo: depoisMoverMais.lugar.x !== aposEsc.lugar.x || depoisMoverMais.lugar.y !== aposEsc.lugar.y,
          marcados: depoisMoverMais.est.marcados,
          arraste: depoisMoverMais.est.arraste,
        },
        aposSoltar: { lugar: aposSoltar.lugar, marcados: aposSoltar.est.marcados, historico: aposSoltar.est.historico },
        erros: s.erros,
      };
    } finally { await s.ctx.close(); }
  };

  const caso = await rodarUm("escapeDuranteArrasto");
  const controleArrasto = await rodarUm("controleArrasto");
  const controleEsc = await rodarUm("escapeForaArrasto");
  return {
    existe: caso.aposEsc.marcados.length === 0 && caso.depoisMoverMais.continuouMovendo,
    caso,
    controleArrasto,
    controleEsc,
  };
}

// ---------- CASO F: colar Porta com 199 blocos perde a seleção ----------
async function casoF(browser, url) {
  const rodarUm = async ({ totalBlocos, tipoAlvo }) => {
    const s = await abrirContexto(browser, url, { width: 1280, height: 800, dpr: 1, mobile: false });
    try {
      const codigo = await s.page.evaluate(([n, tipo]) => __z207.montarPistaCom(n, {
        incluirBotao: tipo === "porta" || tipo === "botao" || tipo === "reta+porta",
        incluirPortal: tipo === "portal_saida" || tipo === "portal",
      }), [totalBlocos, tipoAlvo]);
      await abrirPorCodigo(s.page, s.cdp, codigo, false);

      let id;
      if (tipoAlvo === "reta+porta") {
        // Seleciona Reta e adiciona Porta com Ctrl+clique (seleção múltipla no editor: [reta, porta, botao])
        const ids = await s.page.evaluate(() => {
          const r = __z207.blocoPorTipo("reta"), p = __z207.blocoPorTipo("porta");
          __z207.mirar(r, 0.55);
          return [r, p];
        });
        await raf2(s.page);
        const ptR = await s.page.evaluate((i) => __z207.pegavel(i), ids[0]);
        await clicarMouse(s.page, s.cdp, ptR);
        const ptP = await s.page.evaluate((i) => __z207.pegavel(i), ids[1]);
        await s.cdp.send("Input.dispatchKeyEvent", { type: "keyDown", modifiers: 2, key: "Control", code: "ControlLeft", windowsVirtualKeyCode: 17 });
        await s.cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: ptP[0], y: ptP[1], modifiers: 2, button: "none", buttons: 0 });
        await s.cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x: ptP[0], y: ptP[1], modifiers: 2, button: "left", buttons: 1, clickCount: 1 });
        await raf2(s.page);
        await s.cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: ptP[0], y: ptP[1], modifiers: 2, button: "left", buttons: 0, clickCount: 1 });
        await s.cdp.send("Input.dispatchKeyEvent", { type: "keyUp", modifiers: 0, key: "Control", code: "ControlLeft", windowsVirtualKeyCode: 17 });
        await raf2(s.page);
        id = ids;
      } else {
        id = await s.page.evaluate((tipo) => {
          const id = __z207.blocoPorTipo(tipo);
          __z207.mirar(id, 0.8);
          return id;
        }, tipoAlvo);
        await raf2(s.page);
        const pt = await s.page.evaluate((id) => __z207.pegavel(id), id);
        if (!pt) throw new Error(`casoF ${totalBlocos}/${tipoAlvo}: sem ponto pegável`);
        await clicarMouse(s.page, s.cdp, pt);
      }
      const aposClique = await s.page.evaluate(() => __z207.estado());

      // Ctrl+C real pelo CDP (modifiers: 2 = Ctrl)
      await s.cdp.send("Input.dispatchKeyEvent", { type: "keyDown", modifiers: 2, key: "c", code: "KeyC", windowsVirtualKeyCode: 67 });
      await s.cdp.send("Input.dispatchKeyEvent", { type: "keyUp", modifiers: 2, key: "c", code: "KeyC", windowsVirtualKeyCode: 67 });
      await raf2(s.page);
      const aposCopiar = await s.page.evaluate(() => __z207.estado());

      // Ctrl+V real pelo CDP
      await s.cdp.send("Input.dispatchKeyEvent", { type: "keyDown", modifiers: 2, key: "v", code: "KeyV", windowsVirtualKeyCode: 86 });
      await s.cdp.send("Input.dispatchKeyEvent", { type: "keyUp", modifiers: 2, key: "v", code: "KeyV", windowsVirtualKeyCode: 86 });
      await raf2(s.page);
      const aposColar = await s.page.evaluate(() => __z207.estado());

      return {
        totalBlocos,
        tipoAlvo,
        idAlvo: id,
        aposClique: { blocos: aposClique.blocos, marcados: aposClique.marcados },
        aposCopiar: { blocos: aposCopiar.blocos, marcados: aposCopiar.marcados, recados: aposCopiar.recados },
        aposColar: { blocos: aposColar.blocos, marcados: aposColar.marcados, historico: aposColar.historico, recados: aposColar.recados },
        erros: s.erros,
      };
    } finally { await s.ctx.close(); }
  };

  const porta199 = await rodarUm({ totalBlocos: 199, tipoAlvo: "porta" });
  const botao199 = await rodarUm({ totalBlocos: 199, tipoAlvo: "botao" });
  const rosa199 = await rodarUm({ totalBlocos: 199, tipoAlvo: "portal_saida" });
  const reta200 = await rodarUm({ totalBlocos: 200, tipoAlvo: "reta" });
  const retaEPorta198 = await rodarUm({ totalBlocos: 198, tipoAlvo: "reta+porta" });
  const controlePorta198 = await rodarUm({ totalBlocos: 198, tipoAlvo: "porta" });
  return {
    existe: porta199.aposColar.marcados.length === 0,
    porta199,
    botao199,
    rosa199,
    reta200,
    retaEPorta198,
    controlePorta198,
  };
}

// ---------- CLI ----------
const args = process.argv.slice(2);
const ref = args[0] || "4c7ba5b6d39065fd809c0df58795f2675fa250b7";
const outJson = args[1] || "/tmp/gude-z207-v300.json";
const dirImg = args[2] || "/tmp/gude-z207-imgs";
const sufixo = args[3] || "v300";
const soCasos = args[4] ? args[4].split(",") : ["A", "B", "C", "D", "E", "F"];

const srv = await servir({ alvo: ref });
const { chromium } = await import(pathToFileURL(resolverPlaywright()).href);
const browser = await chromium.launch({
  headless: true,
  executablePath: resolverChromium(),
  args: [
    "--mute-audio",
    "--disable-gpu",
    "--disable-accelerated-2d-canvas",
    "--disable-gpu-rasterization",
    "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1",
  ],
});

const url = `${srv.origem}/alvo/index.html`;
const res = { ref, chrome: browser.version(), casos: {} };
try {
  if (soCasos.includes("A")) res.casos.A = await casoA(browser, url);
  if (soCasos.includes("B")) res.casos.B = await casoB(browser, url, dirImg, sufixo);
  if (soCasos.includes("C")) res.casos.C = await casoC(browser, url);
  if (soCasos.includes("D")) res.casos.D = await casoD(browser, url, dirImg, sufixo);
  if (soCasos.includes("E")) res.casos.E = await casoE(browser, url);
  if (soCasos.includes("F")) res.casos.F = await casoF(browser, url);
} finally {
  await browser.close();
  srv.fechar();
}

writeFileSync(outJson, JSON.stringify(res, null, 2));
for (const [k, v] of Object.entries(res.casos)) {
  console.log(`${k}: existe=${v.existe}`);
}
