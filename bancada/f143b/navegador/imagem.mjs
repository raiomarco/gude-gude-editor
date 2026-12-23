// F143b, imagem: hash SHA-256 do RGBA, quadro a quadro, P contra a D, com o relógio na mão do roteiro (1 quadro = 1/60 s). Chrome novo por tomada.
// uso: node imagem.mjs <saida.jsonl> <caso> <software|placa> <1|2> [--lados P,D,N,P] [--quadros 600] [--rgba pasta] [--controle]
// N é a D sem folga: a grade nunca enche, só a confirmação escreve nela. É o PC lento.
// Ordem: P,D,N,P em software e P,P,D,P,P,N,P,P com placa, onde a própria P pode variar de tomada para tomada.
//   --controle: P,P,Z,X, sempre com os 600 quadros (na Tudo Caro, o erro de zona só muda a física no passo 262). Z (zona vizinha em 1 de 97 células) e X (1 pixel) têm de ser acusados.
//   hash da D ou da N que a P não deu: repetir com --lados P,P,P,… (≥30; hash raro, ≥300) no mesmo arquivo. Regras em bancada/AGENTS.md.
// Quadros lidos: os 80 primeiros e depois 1 a cada 30, até o fim (600 = 10 s). Larga no quadro 4. A folga é simulada e acaba depois de um
// número fixo de consultas (pausasPorLinha/35), então a grade da D enche em ~35 quadros, com a corrida andando.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { promisify } from "node:util";
import { gzip } from "node:zlib";
import { BASE_DA_SONDA, PONTOS, REFS, abrir, navegador, servir } from "./comum.mjs";
import { CASOS } from "./casos-imagem.mjs";
const { values: o, positionals: [saida, caso, motor, dprArg] } = parseArgs({ allowPositionals: true, options: { lados: { type: "string" }, quadros: { type: "string", default: "600" }, rgba: { type: "string" }, controle: { type: "boolean", default: false }, ensaio: { type: "boolean", default: false } } });
const def = CASOS[caso], dpr = Number(dprArg), total = Number(o.quadros), pasta = o.rgba || saida + ".rgba";
if (!def || !dpr) throw new Error("uso: node imagem.mjs <saida> <caso> <software|placa> <1|2> [opções]");
const lados = (o.lados || (o.controle ? "P,P,Z,X" : motor === "placa" ? "P,P,D,P,P,N,P,P" : "P,D,N,P")).split(","), CANDIDATAS = ["C", "D", "E", "N"];
const consultas = (lado) => Math.ceil(PONTOS[def.pista][lado === "P" || lado === "C" ? "pausas" : "pausasPorLinha"] / 35);

const sonda = (lado) => BASE_DA_SONDA + `(() => {
  const real = { depois: window.setTimeout.bind(window) };
  let relogio = 5000, extra = 0, naFatia = false, n = 1, rafs = [], tempos = [], cam = null;
  performance.now = () => relogio + (naFatia ? (extra += 4 / ${consultas(lado)}) : 0);
  Date.now = () => 1700000000000 + Math.round(relogio);
  window.requestAnimationFrame = (f) => { rafs.push([++n, f]); return n; };
  window.cancelAnimationFrame = (id) => { rafs = rafs.filter((x) => x[0] !== id); };
  window.setTimeout = (f, ms = 0, ...a) => { tempos.push({ id: ++n, em: relogio + ms, zero: !ms, f: () => f(...a) }); return n; };
  window.clearTimeout = (id) => { tempos = tempos.filter((x) => x.id !== id); };
  // a folga: 10 ms, e cada consulta gasta um pedaço fixo; na N, nunca sobra nada
  let ociosos = [];
  window.requestIdleCallback = (f) => { ociosos.push([++n, f]); return n; };
  window.cancelIdleCallback = (id) => { ociosos = ociosos.filter((x) => x[0] !== id); };
  const prazo = () => { let gasto = 0; return { didTimeout: false, timeRemaining: () => ${lado === "N" ? "0" : `Math.max(0, 10 - (gasto += 9 / ${consultas(lado)}))`} }; };
  S.camera = (c) => { cam = [c.x, c.y, c.zoom]; };
  S.fatias = 0; S.fatia = () => { S.fatias++; };
  if (window.pixelPlantado) S.fim = (teste, ctx) => { if (teste.sim?.completarCelulas) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = "#010203"; ctx.fillRect(ctx.canvas.width >> 1, ctx.canvas.height >> 1, 1, 1); } };
  const quadro = () => {
    relogio += 1000 / 60;
    const r = rafs; rafs = []; for (const [, f] of r) f(relogio);
    const t = tempos.filter((x) => x.em <= relogio); tempos = tempos.filter((x) => x.em > relogio);
    for (const x of t) { naFatia = x.zero; extra = 0; try { x.f(); } finally { naFatia = false; extra = 0; } }
    const o = ociosos; ociosos = []; for (const [, f] of o) f(prazo());
  };
  const hex = async (d) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", d))].map((x) => x.toString(16).padStart(2, "0")).join("");
  const copia = document.createElement("canvas");
  const ler = (tela) => { copia.width = tela.width; copia.height = tela.height; const g = copia.getContext("2d", { willReadFrequently: true }); g.drawImage(tela, 0, 0); return g.getImageData(0, 0, copia.width, copia.height).data; };
  window.rodar = async ({ total, camera, evento, conhecidos, guardar, rotulo }) => {
    const F = await import("./fisica.js"), teste = window.testeDoEditor, tela = document.getElementById("teste-tela"), quadros = [];
    document.getElementById("ed-testar").click();
    if (!teste.rodando) throw new Error("o editor recusou o teste");
    for (let k = 0; !teste.sim; k++) { if (k > 4000) throw new Error("a física não carregou"); await new Promise((ok) => real.depois(ok, 5)); }
    let feito = false, parcialNoEvento = null, cheiaEm = null;
    for (let q = 1; q <= total; q++) {
      const alvo = teste.sim.bolinhas.find((b) => b.viva && !b.tubo) || teste.sim.bolinhas[0];
      if (camera === "perto") { teste.cam.x = alvo.x; teste.cam.y = alvo.y; teste.cam.zoom = 0.8; }
      if (q === 4) document.getElementById("teste-largar").click();
      if (q === 20 && evento) {
        feito = true; parcialNoEvento = !!teste.sim.completarCelulas;
        if (evento === "queda") { const id = F.blocoEmbaixo(teste.sim, alvo.x, alvo.y); if (id == null) throw new Error("sem bloco embaixo da bolinha"); F.derrubarBlocos(teste.sim, new Set([id])); }
        else { document.getElementById("teste-recomecar").click(); for (let k = 0; !teste.sim || teste.sim.passos; k++) { if (k > 1000) throw new Error("não recomeçou"); await new Promise((ok) => real.depois(ok, 1)); } }
      }
      if (q === 24 && evento === "recomecar") document.getElementById("teste-largar").click();
      quadro();
      const parcial = !!teste.sim.completarCelulas; if (!parcial) cheiaEm ??= q;
      if (q <= 80 || q % 30 === 0 || q === total) {
        const d = ler(tela), hash = await hex(d), s = teste.sim;
        const cores = new Set(); for (let i = 0; i < d.length; i += 4004) cores.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]);
        if (cores.size < 3) throw new Error("tela vazia no quadro " + q);
        const estado = (await hex(new Float64Array([s.passos, s.tempo, s.chegaram.length, s.sairam.length, ...s.bolinhas.flatMap((b) => [+b.viva, b.x, b.y, b.g, b.ax, b.ay, b.voo ? 1 : 0])]))).slice(0, 16);
        const i = quadros.length;
        if (guardar?.includes(q) || (conhecidos && !conhecidos[i].includes(hash))) await fetch("/rgba?q=" + q + "&h=" + hash + "&t=" + tela.width + "x" + tela.height, { method: "POST", body: d });
        quadros.push({ q, hash, estado, cam, parcial, passos: s.passos, voando: s.bolinhas.filter((b) => b.voo).length });
      } else if (q % 10 === 0) await new Promise((ok) => real.depois(ok, 0));
    }
    let confirmadas = 0; for (const f of teste.sim.celulas?.feitas || []) confirmadas += f;
    return { quadros, confirmadas, cheiaEm, fatias: S.fatias, evento: evento || null, parcialNoEvento, bolinhas: teste.sim.bolinhas.length, modo: teste.modo, erro: !!teste.erro, tela: [tela.width, tela.height] };
  };
})();`;
const comprimir = promisify(gzip), gravando = new Map();
const receber = (url, corpo) => { mkdirSync(pasta, { recursive: true }); const g = (k) => url.searchParams.get(k), arq = join(pasta, `${caso}-${motor}-${dpr}-q${g("q")}-${g("h").slice(0, 24)}-${g("t")}.rgba.gz`); if (!existsSync(arq) && !gravando.has(arq)) gravando.set(arq, comprimir(corpo, { level: 1 }).then((z) => writeFileSync(arq, z))); };
const srv = await servir([...new Set(lados)], receber);
// (o conjunto da P vale para o arquivo inteiro: tomadas extras do mesmo caso somam)
const antigas = existsSync(saida) ? readFileSync(saida, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((x) => x.tipo === "tomada" && x.caso === caso && x.motor === motor && x.dpr === dpr && x.quadros.at(-1).q === total) : [];
async function tomada(lado, extra = {}) {
  const n = await navegador(motor);
  try {
    const { page, erros } = await abrir(n.b, srv.origem, lado, { ...def, dpr }, (lado === "X" ? "window.pixelPlantado = true;" : "") + sonda(lado));
    const t0 = Date.now(), r = await page.evaluate((x) => window.rodar(x), { total, camera: def.camera, evento: def.evento, ...extra });
    if (erros.length || r.erro) throw new Error("erro na página: " + erros.join("; "));
    if (r.modo !== (def.modo === "3d" ? "3d" : "simples")) throw new Error("o modo mudou para " + r.modo);
    if (lado === "N" && def.evento !== "queda" && (r.cheiaEm !== null || !r.confirmadas)) throw new Error(`a grade da N devia ficar só com as confirmadas: cheia no ${r.cheiaEm}, ${r.confirmadas} confirmadas`);
    if (CANDIDATAS.includes(lado)) {
      const parciais = r.quadros.filter((q) => q.parcial && q.q >= 4).length;
      if (parciais < 10 || lado !== "N" && (r.cheiaEm ?? 999) >= 80 && def.evento !== "queda") throw new Error(`a grade não ficou parcial como o roteiro pede: ${parciais} quadros, cheia no ${r.cheiaEm}`);
      if (def.evento && !r.parcialNoEvento) throw new Error("a grade já estava cheia no evento");
    }
    return { tipo: "tomada", caso, motor, dpr, lado, sha: REFS[lado], hora: new Date().toISOString(), ms: Date.now() - t0, ...n.info, ...r };
  } finally { await n.b.close(); }
}
let falhou = false;
try {
  const todas = [...antigas];
  for (const lado of lados) {
    const doP = todas.filter((t) => t.lado === "P"), conhecidos = doP.length ? doP[0].quadros.map((_, i) => [...new Set(doP.map((t) => t.quadros[i].hash))]) : null;
    const linha = await tomada(lado, { conhecidos });
    if (o.ensaio) linha.ensaio = true;
    appendFileSync(saida, JSON.stringify(linha) + "\n"); todas.push(linha);
  }
  const doP = todas.filter((t) => t.lado === "P"), ref = doP[0].quadros, resumo = { tipo: "caso", caso, motor, dpr, tomadas: {}, basesDiferentes: [], fora: {}, fisicaOuCamera: {} };
  for (const t of todas) resumo.tomadas[t.lado] = (resumo.tomadas[t.lado] || 0) + 1;
  ref.forEach((r, i) => {
    const conjunto = new Set(doP.map((t) => t.quadros[i].hash)); if (conjunto.size > 1) resumo.basesDiferentes.push({ q: r.q, hashes: conjunto.size });
    for (const t of todas) {
      if (t.lado !== "P" && !conjunto.has(t.quadros[i].hash)) (resumo.fora[t.lado] ??= new Set()).add(r.q);
      if (t.quadros[i].estado !== r.estado || JSON.stringify(t.quadros[i].cam) !== JSON.stringify(r.cam)) (resumo.fisicaOuCamera[t.lado] ??= new Set()).add(r.q);
    }
  });
  for (const k of ["fora", "fisicaOuCamera"]) resumo[k] = Object.fromEntries(Object.entries(resumo[k]).map(([l, s]) => [l, [...s]]));
  // os quadros diferentes da candidata já foram gravados; falta o par da P
  const pares = [...new Set([...CANDIDATAS.flatMap((l) => resumo.fora[l] || []), ...(o.controle ? [resumo.fora.Z?.[0], resumo.fora.X?.[0]].filter(Boolean) : [])])];
  if (pares.length) await tomada("P", { guardar: pares });
  await Promise.all(gravando.values());
  const limpo = !resumo.fisicaOuCamera.P && CANDIDATAS.every((l) => !resumo.fora[l] && !resumo.fisicaOuCamera[l]);
  resumo.resultado = o.controle ? (resumo.fora.Z && resumo.fora.X ? "CONTROLES ACUSADOS" : "CONTROLE NÃO ACUSADO") : limpo ? "IGUAL" : "DIFERENTE";
  falhou = resumo.resultado === "CONTROLE NÃO ACUSADO";
  appendFileSync(saida, JSON.stringify(resumo) + "\n");
  console.log(`${caso} ${motor} DPR ${dpr}: ${resumo.resultado}; ${ref.length} quadros por tomada; tomadas ${JSON.stringify(resumo.tomadas)}; fora ${JSON.stringify(Object.fromEntries(Object.entries(resumo.fora).map(([k, v]) => [k, v.length])))}; base instável em ${resumo.basesDiferentes.length}`);
} finally { srv.fechar(); }
process.exitCode = falhou ? 1 : 0;
