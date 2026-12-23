// F144, imagem: P contra C, depois de cada edição, com o relógio na mão do roteiro. Chrome novo por tomada.
// uso: node imagem.mjs <saida.jsonl> <pista> <placa|software> [--lados P,C,C,P] [--sitios 4] [--controle]
// Depois de cada edição lê a tela inteira duas vezes (o quadro da edição e outro 1 s depois, com a camada pronta) e o hash da análise.
// O 2D do editor não desenha os lados das paredes: um lado errado só aparece no hash da análise e na rampa do Testar 3D (lido no fim, menos na Cima4).
//   --controle: P,P,Z,X. Z (vizinhas não refeitas) tem de ser acusado na análise; X (1 pixel) tem de ser acusado na imagem.
import { appendFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { BASE_DA_SONDA, REFS, abrir, arrastar, navegador, servir, sitio } from "./comum.mjs";
const { values: o, positionals: [saida, pista, motor] } = parseArgs({ allowPositionals: true, options: { lados: { type: "string" }, sitios: { type: "string", default: "4" }, controle: { type: "boolean", default: false } } });
if (!motor) throw new Error("uso: node imagem.mjs <saida> <pista> <placa|software> [opções]");
const lados = (o.lados || (o.controle ? "P,P,Z,X" : motor === "placa" ? "P,C,P,C,P,P" : "P,C,C,P")).split(","), sitios = Number(o.sitios);
const SONDA = BASE_DA_SONDA + `(() => {
  const depois = window.setTimeout.bind(window); let relogio = 5000, n = 1, rafs = [], tempos = [];
  performance.now = () => relogio; Date.now = () => 1700000000000 + Math.round(relogio);
  window.requestAnimationFrame = (f) => { rafs.push([++n, f]); return n; }; window.cancelAnimationFrame = (id) => { rafs = rafs.filter((x) => x[0] !== id); };
  window.setTimeout = (f, ms = 0, ...a) => { tempos.push({ id: ++n, em: relogio + ms, f: () => f(...a) }); return n; }; window.clearTimeout = (id) => { tempos = tempos.filter((x) => x.id !== id); };
  const quadro = window.umQuadro = () => { relogio += 1000 / 60; const r = rafs; rafs = []; for (const [, f] of r) f(relogio); const t = tempos.filter((x) => x.em <= relogio); tempos = tempos.filter((x) => x.em > relogio); for (const x of t) x.f(); };
  const hex = async (d) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", d))].map((x) => x.toString(16).padStart(2, "0")).join(""), copia = document.createElement("canvas");
  const ler = async (tela, onde) => {
    if (window.pixelPlantado) { const g = tela.getContext("2d"); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#010203"; g.fillRect(tela.width >> 1, tela.height >> 1, 1, 1); g.restore(); }
    copia.width = tela.width; copia.height = tela.height; const g = copia.getContext("2d", { willReadFrequently: true }); g.drawImage(tela, 0, 0); const d = g.getImageData(0, 0, copia.width, copia.height).data;
    const cores = new Set(); for (let i = 0; i < d.length; i += 404) cores.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); if (cores.size < 3) throw new Error("tela vazia: " + onde); return hex(d); };
  const texto = (v) => JSON.stringify(v, (_, x) => x instanceof Set ? [...x] : x instanceof Map ? [...x] : Object.is(x, -0) ? "-0" : typeof x === "number" && !Number.isFinite(x) ? String(x) : x);
  window.fotografar = async (onde) => {
    quadro(); const tela = document.getElementById("ed-tela"), a = bancada.analise, { chaoDosBlocos, ...resto } = a, um = await ler(tela, onde);
    for (let k = 0; k < 60; k++) quadro();
    return { onde, imagem: um, imagem1s: await ler(tela, onde), analise: await hex(new TextEncoder().encode(texto({ ...resto, pista: { ...a.pista, msDosEncontros: 0 } }))), lados: a.pista.ladoDasParedes.length };
  };
  window.fotografarTeste = async () => {
    const teste = window.testeDoEditor, tela = document.getElementById("teste-tela"), l = [];
    for (let k = 0; !teste.sim; k++) { if (k > 6000) throw new Error("a física não carregou"); await new Promise((ok) => depois(ok, 5)); }
    const alvo = teste.sim.bolinhas[0]; teste.cam.x = alvo.x; teste.cam.y = alvo.y; teste.cam.zoom = 0.8;
    for (let q = 1; q <= 40; q++) { if (q === 4) document.getElementById("teste-largar").click(); quadro(); if (q % 10 === 0) l.push({ onde: "testar 3d, quadro " + q, imagem: await ler(tela, "testar"), analise: await hex(new Float64Array(teste.sim.bolinhas.flatMap((b) => [b.x, b.y]))) }); }
    if (teste.erro) throw new Error("erro no Testar"); return l;
  };
})();`;
async function tomada(lado) {
  const n = await navegador(motor), t0 = Date.now(), fotos = [];
  try {
    const { page, erros } = await abrir(n.b, srv.origem, lado, { pista, modo: "3d" }, (lado === "X" ? "window.pixelPlantado = true;" : "") + SONDA);
    const quadro = () => page.evaluate(() => { umQuadro(); umQuadro(); }), foto = async (onde) => fotos.push(await page.evaluate((x) => fotografar(x), onde)), tecla = async (t, onde) => { await page.keyboard.press(t); await foto(onde); };
    await foto("abrir");
    for (let k = 0; k < sitios; k++) {
      const s = await sitio(page, k, sitios), marcar = (ids) => page.evaluate((x) => bancada.marcar(x), ids);
      for (const [nome, ids] of [["soltar", [s.id]], ["soltar grupo", s.grupo]]) { await arrastar(page, { id: s.id, ids }, quadro); await page.mouse.up(); await foto(`${nome} ${k}`); await tecla("Control+z", `desfazer ${nome} ${k}`); await tecla("Control+y", `refazer ${nome} ${k}`); await tecla("Control+z", `desfazer de novo ${nome} ${k}`); }
      for (const [t, nome] of [["e", "girar"], ["Delete", "apagar"]]) { await marcar([s.id]); await tecla(t, `${nome} ${k}`); await tecla("Control+z", `desfazer ${nome} ${k}`); }
    }
    if (pista !== "cima4") { const c = await page.locator("#ed-testar").boundingBox(); await page.mouse.click(c.x + c.width / 2, c.y + c.height / 2); fotos.push(...await page.evaluate(() => fotografarTeste())); }
    if (erros.length) throw new Error(erros.join("; "));
    return { tipo: "tomada", pista, motor, lado, sha: REFS[lado], hora: new Date().toISOString(), ms: Date.now() - t0, ...n.info, fotos };
  } finally { await n.b.close(); }
}
const srv = await servir([...new Set(lados)]), todas = [];
try { for (const lado of lados) { const t = await tomada(lado); appendFileSync(saida, JSON.stringify(t) + "\n"); todas.push(t); } } finally { srv.fechar(); }
// a imagem da candidata tem de estar entre as que a P deu na mesma edição; a análise tem de ser a mesma
const doP = todas.filter((t) => t.lado === "P"), r = { tipo: "caso", pista, motor, controle: o.controle, tomadas: {}, fotos: doP[0].fotos.length, baseInstavel: [], imagemFora: {}, analiseFora: {} };
for (const t of todas) r.tomadas[t.lado] = (r.tomadas[t.lado] || 0) + 1;
doP[0].fotos.forEach((f, i) => {
  const im = (t) => t.fotos[i].imagem + (t.fotos[i].imagem1s || ""), conj = new Set(doP.map(im)); if (conj.size > 1) r.baseInstavel.push(f.onde);
  for (const t of todas) { if (t.lado !== "P" && !conj.has(im(t))) (r.imagemFora[t.lado] ??= []).push(f.onde); if (t.fotos[i].analise !== f.analise || t.fotos[i].onde !== f.onde) (r.analiseFora[t.lado] ??= []).push(f.onde); }
});
r.resultado = o.controle ? (r.analiseFora.Z && r.imagemFora.X && !r.analiseFora.X && !r.analiseFora.P ? "CONTROLES ACUSADOS" : "CONTROLE NÃO ACUSADO") : r.imagemFora.C || r.analiseFora.C || r.analiseFora.P ? "DIFERENTE" : "IGUAL";
appendFileSync(saida, JSON.stringify(r) + "\n");
console.log(`${pista} ${motor}: ${r.resultado}; ${r.fotos} fotos por tomada; ${JSON.stringify(r.tomadas)}; imagem fora ${JSON.stringify(Object.fromEntries(Object.entries(r.imagemFora).map(([k, v]) => [k, v.length])))}; análise fora ${JSON.stringify(Object.fromEntries(Object.entries(r.analiseFora).map(([k, v]) => [k, v.length])))}; base instável em ${r.baseInstavel.length}`);
process.exitCode = r.resultado === "CONTROLE NÃO ACUSADO" ? 1 : 0;
