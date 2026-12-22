// F142 (ii): a imagem do #ed-tela durante o arrasto, ao soltar e depois de estabilizar, byte a byte (SHA-256 do RGBA), base × candidata.
// uso: node imagem.mjs <base> <cand> <saida.jsonl> [--rotulo v2.97] [--raster software|gpu] [--dpr 1] [--tomadas 5] [--casos a,b] [--custos 2,9] [--rgba <pasta>]
// Navegador novo por tomada; relógio, sorteio e custo dos encontros fixos (2 ms: abre no arrasto; 9 ms: não abre). No Linux, GPU pede xvfb-run.
// Retoma: tomada já gravada na saída não repete. Cada quadro diferente do primeiro da base fica guardado em --rgba (RGBA comprimido);
// com --guardar, todos (para comparar os pixels depois).
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { gzipSync } from "node:zlib";
import { ESCOLHER, abrir, agora, navegador, pista, servir } from "./comum.mjs";
import { CASOS } from "./casos.mjs";

const { values: o, positionals: [A, B, saida] } = parseArgs({ allowPositionals: true, options: {
  rotulo: { type: "string", default: "v2.97" }, raster: { type: "string", default: "software" }, dpr: { type: "string", default: "1" }, tomadas: { type: "string", default: "5" },
  guardar: { type: "boolean", default: false }, "paralelo-com": { type: "string" }, casos: { type: "string", default: Object.keys(CASOS).join(",") }, custos: { type: "string", default: "2,9" }, rgba: { type: "string" }, teto: { type: "string", default: "60" } } });
if (!saida) throw new Error("uso: node imagem.mjs <base> <cand> <saida.jsonl> [opções]");
const pastaRgba = o.rgba || saida + ".rgba"; mkdirSync(pastaRgba, { recursive: true });

// ---------- dentro da página (no editor.js, com acesso aos internos) ----------
const sonda = (fonte) => fonte + `
const __escolher = ${ESCOLHER};
window.f142 = async (def, id, caso, ref, guardar) => {
  const { PISTAS_OFICIAIS } = await import("./blocos.js");
  const { CASOS } = await import("./f142-casos.js");
  const c = CASOS[caso];
  def = def || PISTAS_OFICIAIS[id];
  if (c.extras) def = { ...def, blocos: [...def.blocos, ...c.extras] };
  abrirDefinicao(def); document.querySelector("#ed-atalhos").hidden = true;
  const quadros = [], leitura = document.createElement("canvas"), lg = () => leitura.getContext("2d", { willReadFrequently: true });
  // (a leitura passa por uma cópia: getImageData direto no #ed-tela faz o Chrome largar o canvas acelerado)
  const ler = (de) => { leitura.width = de.width; leitura.height = de.height; const g = lg(); g.drawImage(de, 0, 0); return g.getImageData(0, 0, de.width, de.height).data; };
  const hex = async (d) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", d))].map((x) => x.toString(16).padStart(2, "0")).join("");
  // sonda de aceleração: o mesmo traço no #ed-tela e num canvas de CPU só sai igual se o #ed-tela estiver na CPU
  const acelerado = async () => {
    const tracar = (g) => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.setLineDash([]); g.lineCap = "butt"; g.lineJoin = "miter"; g.fillStyle = "#123"; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.strokeStyle = "#fe8"; g.lineWidth = 3.3; for (let i = 0; i < 40; i++) { g.beginPath(); g.moveTo(3.1 + i * 4.3, 2.7); g.bezierCurveTo(90, 20 + i, 10, 150, 197 - i * 3.7, 195.5); g.stroke(); } };
    const cpu = document.createElement("canvas"); cpu.width = tela.width; cpu.height = tela.height;
    const gc = cpu.getContext("2d", { willReadFrequently: true }); tracar(gc); ctx.save(); tracar(ctx); ctx.restore();
    const x = ler(tela).slice(), y = gc.getImageData(0, 0, cpu.width, cpu.height).data; let n = 0;
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) n++;
    ultimoDesenho = { chave: "", quando: 0, analise: null };
    return n;
  };
  let analiseAntes = null, formasAntes = new Set();
  const foto = async (nome, passar = 17) => {
    __f142.relogio += passar; ultimoDesenho = { chave: "", quando: 0, analise: null }; quadro(__f142.relogio);
    const d = ler(tela), w = tela.width, h = tela.height;
    let cores = new Set(); for (let i = 0; i < d.length; i += 4004) cores.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); if (cores.size < 3) throw new Error("tela vazia em " + nome);
    const p = analise.pista, estado = JSON.stringify([rascunho.tema, rascunho.blocos, cam.x, cam.y, cam.zoom, [...marcados], arraste && arraste.tipo, p.paredes, p.paredesTiradas, analise.choques, msDosEncontros, analise.ok]);
    // peças que são o MESMO objeto da montagem anterior (o reuso em ação)
    let reuso = null, canhoesParados = null;
    if (analise !== analiseAntes) { if (analiseAntes) { reuso = p.blocos.filter((b) => formasAntes.has(b.formas)).length; canhoesParados = p.blocos.filter((b) => b.tipo === "canhao" && formasAntes.has(b.formas)).length; } analiseAntes = analise; formasAntes = new Set(p.blocos.map((b) => b.formas)); }
    const info = { nome, tiradas: p.paredesTiradas.length, choques: analise.choques.length, visiveis: analise.choques.filter((q) => marcados.has(q.a.bloco) || marcados.has(q.b.bloco)).length, blocos: rascunho.blocos.length, reuso, canhoesParados, camera: [cam.x, cam.y, cam.zoom, w, h] };
    const hash = await hex(d), estadoHash = (await hex(new TextEncoder().encode(estado))).slice(0, 16);
    if (guardar || (ref && hash !== ref[quadros.length])) await fetch("/rgba?h=" + hash + "&w=" + w + "&a=" + h, { method: "POST", body: d });
    quadros.push({ ...info, hash, estado: estadoHash });
  };
  const bloco = (i) => rascunho.blocos.find((b) => b.id === i);
  const centro = (i) => { const q = infoDe(i).caixa; return [(q.x1 + q.x2) / 2, (q.y1 + q.y2) / 2]; };
  const ponteiro = (tipo, wx, wy, extra = {}) => { const r = tela.getBoundingClientRect(), [sx, sy] = paraTela(wx, wy); tela.dispatchEvent(new PointerEvent(tipo, { pointerId: 1, pointerType: "mouse", button: 0, buttons: tipo === "pointerup" ? 0 : 1, bubbles: true, cancelable: true, clientX: r.left + sx, clientY: r.top + sy, ...extra })); };
  const F = {
    foto, centro, bloco, ponteiro, __escolher, zoom: () => cam.zoom,
    get rascunho() { return rascunho; }, get arraste() { return arraste; }, get analise() { return analise; },
    camera(x, y, zoom) { cam.x = x; cam.y = y; cam.zoom = zoom; }, tudo() { verTudo(); },
    marcar(ids) { marcados = new Set(ids); mostrarPainel(); },
    // pega os blocos ids (o 1º é o principal) e devolve mover(dx, dy) e soltar(), em px do mundo
    pegar(ids) {
      const [mx, my] = centro(ids[0]); marcados = new Set(ids); comecarAMover(ids[0], mx, my, true);
      if (!arraste || arraste.tipo !== "mover") throw new Error("não pegou " + ids[0]);
      let ultimo = [mx, my];
      return { mover: (dx, dy) => { ultimo = [mx + dx, my + dy]; ponteiro("pointermove", ...ultimo); if (arraste && !arraste.moveu) throw new Error("não moveu"); },
        ate: (x, y) => { ultimo = [x, y]; ponteiro("pointermove", x, y); if (arraste && !arraste.moveu) throw new Error("não moveu"); },
        soltar: () => ponteiro("pointerup", ...ultimo) };
    },
    // aperta de verdade na alça do tipo pedido (giro | canto) do que está marcado
    alca(tipo, qual = 0) {
      const lista = alcasAgora().filter((a) => a.tipo === tipo), a = lista[qual % lista.length];
      if (!a) throw new Error("sem alça " + tipo);
      ponteiro("pointerdown", ...a.p);
      if (!arraste || arraste.tipo !== "alca") throw new Error("não pegou a alça " + tipo + ": " + (arraste && arraste.tipo));
      let ultimo = a.p;
      return { p: a.p, centro: a.centro, dir: a.dir, ate: (x, y) => { ultimo = [x, y]; ponteiro("pointermove", x, y); }, soltar: () => ponteiro("pointerup", ...ultimo) };
    },
    tema(n = 1) {
      document.querySelector("#ed-tema").click();
      const bs = [...document.querySelectorAll("#ed-temas button")].filter((b) => !b.disabled && b.dataset.tema !== rascunho.tema);
      if (!bs.length) throw new Error("sem outro tema");
      bs[(n - 1) % bs.length].click(); document.querySelector("#ed-temas").hidden = true;
    },
    desfazer() { const antes = JSON.stringify(rascunho.blocos) + rascunho.tema; desfazer(); if (antes === JSON.stringify(rascunho.blocos) + rascunho.tema) throw new Error("desfazer não mudou nada"); },
    girar(g) { girarSelecao(g); }, barra(i, chave, valor, rapido) { mudarParametro(i, chave, valor, rapido); },
    testarEVoltar() {
      document.querySelector("#ed-testar").click();
      if (!document.querySelector("#editor").hidden) throw new Error("não entrou no Testar: " + analise.erros.map((e) => e.texto).join("; "));
      __f142.relogio += 500; document.querySelector("#teste-voltar").click();
      if (document.querySelector("#editor").hidden) throw new Error("não voltou do Testar");
    },
  };
  const acelAntes = await acelerado();
  await c.rodar(F);
  const acelDepois = await acelerado();
  return { tela: [tela.width, tela.height], acel: [acelAntes, acelDepois], quadros };
};
`;
const RELOGIO = `window.__f142 = { relogio: 5000 }; performance.now = () => __f142.relogio; Date.now = () => 1700000000000; Math.random = () => 0.37137; window.requestAnimationFrame = () => 0;`;
const CUSTO = "pista.msDosEncontros = encontros ? performance.now() - t0 : 0;";
let custo = 0;
const blocos = (fonte) => { if (fonte.split(CUSTO).length !== 2) throw new Error("linha do custo dos encontros não achada"); return fonte.replace(CUSTO, "pista.msDosEncontros = encontros ? (globalThis.__custo ?? 0) : 0;"); };
const receber = (url, corpo) => {
  const h = url.searchParams.get("h"), arq = path.join(pastaRgba, `${h}-${url.searchParams.get("w")}x${url.searchParams.get("a")}.rgba.gz`);
  if (!/^[0-9a-f]{64}$/.test(h)) return "nao";
  if (!existsSync(arq)) { writeFileSync(arq + ".tmp", gzipSync(corpo, { level: 1 })); renameSync(arq + ".tmp", arq); }
  return "ok";
};
// (os casos vão para a página como módulo, servido pelo mesmo servidor)
const srv = await servir({ A, B }, sonda, { blocos, receber, extras: { "f142-casos.js": fileURLToPath(new URL("./casos.mjs", import.meta.url)) } });

const chave = (x) => [x.base, x.raster, x.dpr, x.caso, x.custo, x.tomada, x.lado].join("|");
const feitas = new Map();
if (existsSync(saida)) for (const l of readFileSync(saida, "utf8").split("\n")) if (l) { try { const x = JSON.parse(l); if (!x.erro) feitas.set(chave(x), x); } catch {} }
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
let falhas = 0;
// (tomada por fora: se o tempo acabar, todos os casos já têm as primeiras tomadas)
const soma = new Map(), ativa = (u) => { try { execFileSync("systemctl", ["--user", "is-active", "-q", u]); return true; } catch { return false; } };
const hashesDe = (id) => feitas.get(chave(id))?.quadros.map((q) => q.hash) || null;
try {
  for (let t = 1; t <= Number(o.tomadas); t++) for (const caso of o.casos.split(",")) for (const c of o.custos.split(",").map(Number)) {
    const def = CASOS[caso]; if (!def) throw new Error("caso desconhecido: " + caso);
    const k = caso + " " + c + "ms"; if (!soma.has(k)) soma.set(k, [0, 0, 0]);
    for (const lado of t % 2 ? ["A", "B"] : ["B", "A"]) {
      const id = { base: o.rotulo, raster: o.raster, dpr: Number(o.dpr), caso, custo: c, tomada: t, lado };
      const ref = hashesDe({ ...id, tomada: 1, lado: "A" });
      let linha = feitas.get(chave(id));
      if (!linha) {
        // (em paralelo com a outra fila só com a máquina folgada: load1 < 20)
        while (os.loadavg()[0] > (o["paralelo-com"] && ativa(o["paralelo-com"]) ? 20 : Number(o.teto))) await dormir(15000);
        let b;
        try {
          const n = await navegador(o.raster); b = n.b;
          const page = await abrir(b, srv.origem, lado, Number(o.dpr), RELOGIO + ` window.__custo = ${c};`), erros = [];
          page.on("pageerror", (e) => erros.push(e.message));
          await page.waitForTimeout(/^21/.test(o.rotulo) ? 1300 : 100);   // (os 21 refazem os desenhos 1 s depois das fontes)
          const r = await page.evaluate((x) => window.f142(...x), [pista(def.pista), def.pista, caso, ref, o.guardar]);
          if (erros.length) throw new Error("erro na página: " + erros.join("; "));
          linha = { ...id, hora: agora(), load: +os.loadavg()[0].toFixed(1), ...n.info, ...r };
          feitas.set(chave(id), linha);
        } catch (e) {
          linha = { ...id, hora: agora(), erro: String(e.message || e).slice(0, 600) }; falhas++; console.log(agora(), "ERRO", chave(id), linha.erro);
        } finally { await b?.close(); }
        appendFileSync(saida, JSON.stringify(linha) + "\n");
      }
      if (linha.erro) continue;
      const com = hashesDe({ ...id, tomada: 1, lado: "A" }), s = soma.get(k);
      if (com) linha.quadros.forEach((q, i) => { s[0]++; if (q.hash !== com[i]) { s[lado === "A" ? 2 : 1]++; if (lado === "B") falhas++; } });
      if (lado === "A" && t % 2 === 0) { const s2 = soma.get(k); console.log(agora(), o.rotulo, o.raster, o.dpr, "tomada", t, k, "quadros", s2[0], "diferentes na candidata", s2[1], "base contra base", s2[2]); }
    }
    if (t % 2) { const s = soma.get(k); console.log(agora(), o.rotulo, o.raster, o.dpr, "tomada", t, k, "quadros", s[0], "diferentes na candidata", s[1], "base contra base", s[2]); }
  }
} finally { await srv.fechar(); }
process.exitCode = falhas ? 1 : 0;
