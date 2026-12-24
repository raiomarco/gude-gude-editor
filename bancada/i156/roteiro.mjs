// I156: provas de imagem A (modulepreload) e B (setas do sentido). Regra: V=C em imagem e estado em todas as cenas, V=V2 (ruído), X (1 pixel plantado) acusado em todas; na B, M (seta da primeira zona) acusado em alguma.
// uso: node roteiro.mjs <A|B|rede> <saida.jsonl> [--pista cima1] [--dpr 1] [--png <pasta>]   (um Chrome por processo)
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { diferenca } from "./png.mjs";
import { abrirPagina, abrirPista, chrome, clicar, foto, mouse, rodar, servir, tecla } from "./comum.mjs";
const { values: o, positionals: [prova, saida] } = parseArgs({ allowPositionals: true, options: { pista: { type: "string", default: "cima1" }, dpr: { type: "string", default: "1" }, png: { type: "string", default: "" } } });
const dpr = +o.dpr, anotar = (x) => appendFileSync(saida, JSON.stringify({ prova, pista: o.pista, dpr, ...x }) + "\n");
if (o.png) mkdirSync(o.png, { recursive: true });

const redesenhar = (page) => page.evaluate(async () => { const e = document.getElementById("ed-lista"); e.style.display = "none"; await F.pintar(); e.style.display = ""; await F.pintar(); });
async function cenasA(p, l) {
  const { page } = p, f = (nome) => foto(p, nome, l, { pixelNaPagina: true });
  await f("tela inicial");   // (crua: em DPR 1 tem 11 pixels de ruído, nos dois lados; ver inicial.mjs)
  await redesenhar(page); await f("tela inicial, redesenhada");
  await abrirPista(page, o.pista); await f("pista aberta");
  await page.evaluate(() => i156.escolher(0, 1)); await f("peça escolhida");
  await page.evaluate(() => i156.verTudo()); await clicar(p, "#ed-tema"); if (await page.evaluate(() => document.getElementById("ed-temas").hidden)) throw new Error("a lista de temas não abriu"); await f("lista de temas");
  await clicar(p, "#ed-testar"); await page.waitForFunction(() => window.testeDoEditor.sim, null, { polling: 50, timeout: 30000 });
  await rodar(page, 2); await clicar(p, "#teste-largar"); await rodar(page, 90);
  await page.evaluate(() => document.querySelector('[data-teste="pausar"]').click()); const passos = await page.evaluate(() => testeDoEditor.sim.passos);
  await f("Testar 2D, pausado"); await clicar(p, '[data-modo="3d"]'); await rodar(page, 2); await f("Testar 3D, pausado");
  const fim = await page.evaluate(() => [testeDoEditor.sim.passos, testeDoEditor.sim.largou, testeDoEditor.modo, testeDoEditor.pausado]);
  if (fim[0] !== passos || passos < 60 || !fim[1] || fim[2] !== "3d" || !fim[3]) throw new Error("Testar fora do esperado: " + JSON.stringify([passos, fim]));
  await clicar(p, "#teste-voltar"); await rodar(page, 2); await clicar(p, "#ed-sair"); await rodar(page, 2);
  if (await page.evaluate(() => document.getElementById("ed-lista").hidden)) throw new Error("não voltou ao começo");
  await f("de volta ao começo"); return { passos };
}

async function cenasB(p, l) {
  const { page, cdp } = p, f = (nome, extra) => foto(p, nome, l, { extra }), longe = [3, 400];
  await abrirPista(page, o.pista); await mouse(cdp, "mouseMoved", longe);
  if (await page.evaluate(() => document.getElementById("ed-setas").checked)) throw new Error("a caixa já veio marcada");
  await f("setas desligadas"); await clicar(p, "#ed-setas"); await mouse(cdp, "mouseMoved", longe);
  if (!(await page.evaluate(() => document.getElementById("ed-setas").checked && i156.setas().length))) throw new Error("sem setas");
  await f("parada, pista toda");
  // perto da borda de uma zona, e onde duas zonas de direções diferentes se cruzam num ponto da grade das setas
  const lugar = await page.evaluate(async () => {
    const { direcoesDaPista } = await import("./fisica.js"), zs = i156.zonas(), um = zs.map((z) => direcoesDaPista({ zonas: [z] })), dentro = (x, y, q) => { let d = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > y) !== (q[j][1] > y) && x < ((q[j][0] - q[i][0]) * (y - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) d = !d; return d; };
    const caixas = zs.map((z) => { const xs = z.poligono.map((q) => q[0]), ys = z.poligono.map((q) => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; });
    const cruz = []; let comDuas = 0;
    for (const [x, y, , , turbo] of i156.setas()) { if (turbo) continue; const d = []; zs.forEach((z, i) => { const c = caixas[i]; if (x >= c[0] && x <= c[2] && y >= c[1] && y <= c[3] && dentro(x, y, z.poligono)) d.push(um[i](x, y)); });
      if (d.length > 1) { comDuas++; const a = d[0], b = d.at(-1); if (Math.hypot(a.ux - b.ux, a.uy - b.uy) > 0.2) cruz.push([x, y]); } }
    const q = zs[zs.length >> 1].poligono[0]; return { borda: q, cruz: cruz.slice(0, 3), quantasCruzam: cruz.length, comDuas, setas: i156.setas().length, zonas: zs.length };
  });
  await page.evaluate((q) => i156.olhar(...q, 1.5), lugar.borda); await f("zoom na borda de uma zona");
  await page.evaluate((q) => i156.olhar(...q, 0.35), lugar.borda); await f("zoom médio na borda");
  for (const [i, c] of lugar.cruz.entries()) { await page.evaluate((q) => i156.olhar(...q, 0.9), c); await f(`cruzamento de zonas ${i + 1}`); }

  async function arrastar(rotulo, id, zoom, alvos, minimo) {
    const p0 = await page.evaluate((id) => i156.pegavel(id), id); if (!p0) throw new Error(`${rotulo}: sem ponto para pegar`);
    await mouse(cdp, "mouseMoved", p0); await rodar(page, 1); await mouse(cdp, "mousePressed", p0, 1);
    const antes = l.length; let ult = p0;
    for (const [i, [dx, dy]] of alvos.entries()) { const de = ult, para = [p0[0] + dx, p0[1] + dy]; for (let k = 1; k <= 4; k++) { await mouse(cdp, "mouseMoved", [de[0] + ((para[0] - de[0]) * k) / 4, de[1] + ((para[1] - de[1]) * k) / 4], 1); await rodar(page, 1); } ult = para;
      const a = await page.evaluate(() => i156.arraste()); if (!a || a.tipo !== "mover" || !a.moveu || a.ids < minimo) throw new Error(`${rotulo}: o arrasto não vale: ${JSON.stringify(a)}`);
      await f(`${rotulo}, momento ${i + 1}`); }
    if (new Set(l.slice(antes).map((x) => x.sha)).size !== alvos.length) throw new Error(`${rotulo}: momentos com a mesma imagem`);
    await mouse(cdp, "mouseReleased", ult); await mouse(cdp, "mouseMoved", longe); await rodar(page, 2); await f(`${rotulo}, solta`);
    await tecla(p, "z"); await f(`${rotulo}, desfeito`);
  }
  let id = await page.evaluate(() => { const id = i156.escolher(0, 1, 0.35); i156.soltarEscolha(); return id; }); await rodar(page, 2);
  await arrastar("peça", id, 0.35, [[37, 21], [-64, 58], [-120, -47], [83, -90], [150, 33]], 1);
  await page.evaluate(() => i156.escolher(1, 3, 0.35)); await tecla(p, "e"); await f("girada"); await tecla(p, "z"); await f("giro desfeito");
  id = await page.evaluate(() => i156.grupo(0, 2, 4, 0.35)); await rodar(page, 2);
  await arrastar("grupo", id, 0.35, [[45, -30], [-90, 66], [128, 71]], 2);
  // só estado: a pista inteira deslocada, para as bordas das caixas caírem em cima (e a um fio) das colunas da grade de 110
  const varredura = await page.evaluate(async (pista) => {
    const n = pista.startsWith("cima") ? 110 : 11, passo = 110 / n; let h = 5381, total = 0, x0 = 0;
    const somar = (s) => { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) + s.charCodeAt(i)) | 0; }, medir = () => { const s = i156.setas(); total += s.length; somar(JSON.stringify(s)); };
    for (let k = 0; k < n; k++) { i156.deslocar(passo, passo); x0 += passo; medir(); }
    const zs = i156.zonas(), v = [0, zs.length >> 2, zs.length >> 1, zs.length - 1]; let andou = 0;
    for (const i of v) for (const lado of [Math.min, Math.max]) for (const e of [-1e-9, 0, 1e-9]) { const x = lado(...i156.zonas()[i].poligono.map((q) => q[0])), dx = Math.round(x / 110) * 110 - x + e; i156.deslocar(dx, 0); medir(); }
    return { deslocamentos: n + v.length * 6, setas: total, hash: (h >>> 0).toString(16) };
  }, o.pista);
  await page.evaluate(() => i156.verTudo()); await f("depois da varredura", JSON.stringify(varredura));
  return { ...lugar, varredura };
}

async function comparar(lados, cenas, extraDoLado) {
  const srv = await servir(prova, [...new Set(lados.map((l) => (l === "V2" ? "V" : l === "X" ? "C" : l)))]), { b, info } = await chrome(), r = {};
  try {
    console.log(JSON.stringify(srv.paginas)); if (prova === "A" && (srv.paginas.V.preloads !== 0 || srv.paginas.C.preloads !== 12)) throw new Error("index.html errado");
    for (const lado of lados) {
      const de = lado === "V2" ? "V" : lado === "X" ? "C" : lado, t0 = Date.now(), p = await abrirPagina(b, srv, de, dpr), l = [];
      if (lado === "X") await p.page.evaluate(() => { F.pixel = true; });
      const dados = await cenas(p, l), js = srv.pedidos[de].filter(([n]) => n.endsWith(".js")).map(([n]) => n), exec = await p.page.evaluate(() => __exec);
      if (p.erros.length) throw new Error(`${lado}: erro na página: ${p.erros.join("; ")}`);
      r[lado] = { l, dados };
      anotar({ lado, ...info, index: srv.paginas[de], segundos: Math.round((Date.now() - t0) / 1000), dados, console: p.console, modulosPedidos: js.length, repetidos: js.filter((n, i) => js.indexOf(n) !== i), executados: exec, fotos: l.map(({ nome, sha, estado }) => ({ nome, sha, estado })) });
      await p.ctx.close();
    }
  } finally { await b.close(); srv.fechar(); }
  const V = r.V.l, c = { cenas: V.length, iguais: 0, estado: 0, ruido: 0, pixel: 0, mutanteImagem: 0, mutanteEstado: 0 }, ruins = [];
  if (Object.values(r).some((x) => x.l.length !== V.length)) throw new Error("lados com números de cenas diferentes");
  V.forEach((v, i) => {
    const q = (l) => r[l].l[i], im = q("C").sha === v.sha, es = q("C").estado === v.estado, ru = q("V2").sha === v.sha && q("V2").estado === v.estado, px = q("X").sha !== q("C").sha;
    c.iguais += im; c.estado += es; c.ruido += ru; c.pixel += px; if (r.M) { c.mutanteImagem += q("M").sha !== q("C").sha; c.mutanteEstado += q("M").estado !== q("C").estado; }
    if (!(im && es && ru && px)) ruins.push({ nome: v.nome, imagem: im, estado: es, ruido: ru, pixel: px, VC: im ? null : diferenca(v.png, q("C").png), VV2: q("V2").sha === v.sha ? null : diferenca(v.png, q("V2").png) });
    if (o.png) for (const l of im && ru && px ? ["V"] : lados) writeFileSync(`${o.png}/${prova}-${o.pista}-${dpr}-${String(i).padStart(2, "0")}-${l}.png`, q(l).png);
  });
  c.imagensDistintas = new Set(V.map((x) => x.sha)).size;
  c.pixelsDoControle = V.map((_, i) => diferenca(r.C.l[i].png, r.X.l[i].png).n);
  const passou = !ruins.length && (!r.M || c.mutanteImagem > 0); anotar({ resumo: c, ruins, passou });
  console.log(prova, o.pista, "DPR", dpr, JSON.stringify(c), JSON.stringify(r.V.dados), passou ? "PASSOU" : "REPROVOU", ruins.length ? JSON.stringify(ruins) : ""); process.exitCode = passou ? 0 : 1;
}

// Rede e console: V, C e E (C com um modulepreload para arquivo que não existe), sem guardar e com o cache do GitHub Pages (max-age=600)
async function rede() {
  for (const cache of ["no-store", "max-age=600"]) {
    const srv = await servir("A", ["V", "C", "E"], cache), { b } = await chrome(), fim = {};
    try {
      for (const lado of ["V", "C", "E"]) {
        const p = await abrirPagina(b, srv, lado, dpr), l = []; await redesenhar(p.page); await foto(p, "tela inicial, redesenhada", l); await abrirPista(p.page, "cima1"); await foto(p, "pista aberta", l); await new Promise((ok) => setTimeout(ok, 4000));   // (o aviso de «preload não usado» sai ~3 s depois do load)
        const ped = srv.pedidos[lado], js = ped.filter(([n]) => n.endsWith(".js")).map(([n]) => n), x = { cache, lado, index: srv.paginas[lado], pedidosJs: js, repetidos: js.filter((n, i) => js.indexOf(n) !== i), falhas: ped.filter(([, s]) => s !== 200), executados: await p.page.evaluate(() => __exec), console: p.console, erros: p.erros, fotos: l.map(({ nome, sha, estado }) => ({ nome, sha, estado })) };
        fim[lado] = x; anotar(x); console.log(cache, lado, "js", js.length, "repetidos", x.repetidos.length, "falhas", JSON.stringify(x.falhas), "executados", JSON.stringify(x.executados), "console", JSON.stringify(x.console), "erros", JSON.stringify(x.erros)); await p.ctx.close();
      }
      for (const l of ["C", "E"]) console.log(cache, `V=${l}`, fim.V.fotos.every((v, i) => v.sha === fim[l].fotos[i].sha && v.estado === fim[l].fotos[i].estado));
    } finally { await b.close(); srv.fechar(); }
  }
}
if (prova === "A") await comparar(["V", "C", "V2", "X"], cenasA); else if (prova === "B") await comparar(["V", "C", "V2", "X", "M"], cenasB); else await rede();
