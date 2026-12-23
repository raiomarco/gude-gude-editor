// F145 no arc: o modo «setas» de aud/f145:bancada/f145/medir-chrome.mjs (ligar as setas 6 vezes com CPU 4x; na Maratona, prepararSetas isolada),
// com os arquivos lidos do git, a trava de CPU alheia e a mesma regra e ordem espelhada do n146 (V C C V | C V V C). V = v2.97, a base do roteiro; C = c73eca2c.
// uso: node bancada/n146/f145-arc.mjs <saida.jsonl> [--pistas maratona,tudo-caro,longa] [--rodadas 8] [--minutos 0] [--esperar 1] [--alheia-max 25] [--resumo]
// saídas: como no tempo.mjs (0 terminou, 1 piora, 2 erro, 3 carga, 4 falta rodada)
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { chrome, dormir } from "../f149/navegador.mjs";
import { MIME } from "./arvores.mjs";
import { med, ordem, resumir, rodadas } from "./contas.mjs";
import { alheiaAgora, medidor } from "./cpu-alheia.mjs";
const { values: o, positionals: [saida] } = parseArgs({ allowPositionals: true, options: { pistas: { type: "string", default: "maratona,tudo-caro,longa" }, rodadas: { type: "string", default: "8" }, minutos: { type: "string", default: "0" }, esperar: { type: "string", default: "1" }, "alheia-max": { type: "string", default: "25" }, resumo: { type: "boolean", default: false } } });
const REFS = { V: "d0b95eca", C: "c73eca2c" }, TAXA = 4, inicio = Date.now(), MAX = Number(o["alheia-max"]);
const repo = fileURLToPath(new URL("../../", import.meta.url)), git = (...a) => execFileSync("git", a, { cwd: repo, maxBuffer: 1 << 28, windowsHide: true });
const linhas = () => (existsSync(saida) ? readFileSync(saida, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
const codigo = (p) => readFileSync(new URL(`../pistas-estresse/${p}.txt`, import.meta.url), "utf8").trim();
async function servir(lado) {
  const arquivos = new Map(), ponto = "function prepararSetas() {";
  for (const nome of git("ls-tree", "-r", "--full-tree", "--name-only", REFS[lado]).toString().split("\n").filter((n) => MIME[extname(n)] && !n.startsWith("bancada/"))) arquivos.set("/" + nome, git("show", `${REFS[lado]}:${nome}`));
  const t = arquivos.get("/editor.js").toString("utf8"); if (t.split(ponto).length !== 2) throw new Error("prepararSetas não encontrada");
  arquivos.set("/editor.js", Buffer.from(t.replace(ponto, () => "function prepararSetas() { const __t = performance.now(); try { return __prepararSetas0(); } finally { (window.__setasMs ||= []).push(performance.now() - __t); window.__nsetas = setas.length; } }\nfunction __prepararSetas0() {")));
  arquivos.set("/__vazio.html", Buffer.from("<!doctype html><title>f145</title>"));
  const s = createServer((req, res) => { let u = decodeURIComponent(req.url.split("?")[0]); if (u === "/") u = "/index.html"; const c = arquivos.get(u); if (!c) return res.writeHead(404).end();
    res.writeHead(200, { "Content-Type": MIME[extname(u)], "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp", "Cache-Control": "no-store" }).end(c); });
  await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
  return { origem: `http://127.0.0.1:${s.address().port}`, fechar: () => { s.closeAllConnections(); s.close(); } };
}
async function tomada(b, origem, pista, antesDeFechar) {
  const page = await b.newPage({ viewport: { width: 1280, height: 720 } }), erros = []; page.on("pageerror", (e) => erros.push(e.message));
  try {
    const cdp = await page.context().newCDPSession(page); let ms;
    if (pista === "maratona") {   // (276 blocos: não abre pelo código)
      await page.goto(origem + "/__vazio.html");
      await page.evaluate(async () => {
        const B = await import("/blocos.js"), F = await import("/fisica.js"), txt = await (await fetch("/editor.js")).text(), m = /function __prepararSetas0\(\) \{[\s\S]*?\n\}\n/.exec(txt);
        if (!m) throw new Error("função não achada");
        const analise = B.montarPista(B.PISTAS_OFICIAIS.cima4, { quantas: 1000 });
        const executar = new Function("$", "analise", "dentroDoPoligono", "direcoesDaPista", "direcaoDaZona", `let setas = []; ${m[0]} return () => { __prepararSetas0(); return setas.length; };`)(() => ({ checked: true }), analise, B.dentroDoPoligono, F.direcoesDaPista, F.direcaoDaZona);
        window.__setasMs = []; window.chamar = () => { const t = performance.now(), n = executar(); window.__setasMs.push(performance.now() - t); window.__nsetas = n; };
      });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: TAXA });
      ms = await page.evaluate(() => { for (let i = 0; i < 6; i++) window.chamar(); return window.__setasMs; });
    } else {
      await page.goto(origem + "/"); await page.waitForSelector(".ext-campo"); await page.fill(".ext-campo", codigo(pista)); await page.click(".ext-abrir button"); await page.waitForSelector("#ed-testar", { timeout: 120000 }); await page.waitForTimeout(800);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: TAXA });
      ms = await page.evaluate(() => { const el = document.getElementById("ed-setas"), out = []; for (let i = 0; i < 6; i++) { el.checked = true; const n = window.__setasMs?.length ?? 0; el.dispatchEvent(new Event("change")); out.push(window.__setasMs[n]); window.__nligadas = window.__nsetas; el.checked = false; el.dispatchEvent(new Event("change")); } window.__nsetas = window.__nligadas; return out; });
    }
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    if (erros.length || ms.length !== 6 || !ms.every(Number.isFinite)) throw new Error("tomada com defeito: " + erros.join("; ") + JSON.stringify(ms));
    return { res: { "setas, quente (ms)": med(ms.slice(1)), "setas, frio (ms)": ms[0] }, estados: [String(await page.evaluate(() => window.__nsetas))], cru: ms.map((x) => +x.toFixed(3)), valida: true };
  } finally { await antesDeFechar(); await page.close(); }
}
function mostrar() {
  const r = resumir(linhas(), Number(o.rodadas)); for (const x of r) console.log(`${x.celula} | ${x.metrica}: ${x.base.toFixed(2)} → ${x.candidata.toFixed(2)}, ganho ${x.diferenca.toFixed(2)}, ruído ${x.ruido.toFixed(2)}, favoráveis ${x.favoraveis}/${x.n}, acima do ruído ${x.acima}/${x.n} · ${x.veredito}`);
  if (r.some((x) => x.veredito === "PIORA")) process.exitCode = 1;
}
if (o.resumo) mostrar();
else {
  const srv = { V: await servir("V"), C: await servir("C") };
  try {
    laco: for (const pista of o.pistas.split(",")) for (let rodada = 1; rodada <= Number(o.rodadas); rodada++) {
      const celula = `F145 ${pista} CPU ${TAXA}x`; if (rodadas(linhas()).has(`${celula}|${rodada}`)) continue;
      if (Number(o.minutos) && Date.now() - inicio > Number(o.minutos) * 60000) { console.log("o tempo do bloco acabou"); process.exitCode = 4; break laco; }
      const tentativa = `${Date.now()}`, l = [];
      for (const [i, lado] of ordem(rodada).entries()) {
        for (let x; (x = await alheiaAgora()) > MAX;) { if (Date.now() - inicio > Number(o.esperar) * 60000) { console.log(`RECUSADA: outros processos em ${x}% da CPU`); process.exitCode = 3; break laco; } await dormir(5000); }
        const { b, info } = await chrome("placa");
        try { if (!/RTX/.test(info.renderer)) throw new Error("placa errada: " + info.renderer); const medir = await medidor(b); let c; const r = await tomada(b, srv[lado].origem, pista, async () => { c = await medir(); });
          if (c.cpuAlheia > MAX) { r.valida = false; r.motivo = `CPU alheia ${c.cpuAlheia}%`; }
          const linha = { celula, rodada, tentativa, posicao: i + 1, lado, ...r, ...c, hora: new Date().toISOString(), ...info }; l.push(linha); appendFileSync(saida, JSON.stringify(linha) + "\n"); console.log(celula, `rodada ${rodada}.${i + 1} ${lado} | ${r.cru.join(" ")} | ${r.estados} setas | alheia ${c.cpuAlheia}% ${r.motivo ?? ""}`); } finally { await b.close(); }
      }
      if (new Set(l.map((r) => r.estados.join())).size > 1) { console.log("NÚMERO DE SETAS DIFERENTE entre V e C: pare e avise a liderança"); process.exitCode = 2; break laco; }
      if (!l.every((r) => r.valida)) console.log(`rodada ${rodada}: não conta; rode o mesmo comando de novo para refazê-la`);
    }
  } catch (e) { console.error(e); process.exitCode = 2; } finally { srv.V.fechar(); srv.C.fechar(); }
  if (process.exitCode !== 2) { const antes = process.exitCode; mostrar(); if (antes) process.exitCode = antes; }
}
