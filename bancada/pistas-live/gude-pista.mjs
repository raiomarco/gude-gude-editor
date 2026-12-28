import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const AQUI = dirname(fileURLToPath(import.meta.url));
export const RAIZ = join(AQUI, "../..");
export const AUTOR = "Marco";
export const SEMENTE_BASE = 1000;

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

let cacheMods = null;
export async function carregarMotor(raiz = RAIZ) {
  if (cacheMods && cacheMods.raiz === raiz) return cacheMods;
  const imp = (f) => import(pathToFileURL(join(raiz, f)).href);
  const RAPIER = (await imp("rapier2d-compat-0.14.0.es.js")).default;
  await RAPIER.init();
  const blocos = await imp("blocos.js");
  const fisica = await imp("fisica.js");
  const codigo = await imp("codigo.js");
  cacheMods = { raiz, RAPIER, blocos, fisica, codigo };
  return cacheMods;
}

const peca = (tipo, params = {}) => ({ tipo, ...params });

function aplicarParams(bloco, extra, blocosMod) {
  const p = blocosMod.parametrosDoBloco(bloco.tipo, { ...bloco.params, ...extra });
  bloco.params = p;
}

function novoBloco(tipo, id, blocosMod, extra = {}) {
  const b = blocosMod.blocoNovo(tipo, id, 0, 0, 0);
  aplicarParams(b, extra, blocosMod);
  return b;
}

function encaixarCadeia(pecas, saida, id0, blocosMod, quantas) {
  const blocos = [];
  let id = id0, k = saida;
  for (const item of pecas) {
    const extra = { ...item };
    delete extra.tipo;
    const b = novoBloco(item.tipo, id++, blocosMod, extra);
    blocosMod.encaixar(b, "entrada", extra.entradaNaSequencia || 0, k, quantas);
    blocos.push(b);
    const c = blocosMod.conexoesDoBloco(b, quantas);
    if (c.saida) k = c.saida;
  }
  return { blocos, id, saida: k };
}

export function montarDefinicao(receita, blocosMod, quantas = 1000) {
  const lista = [];
  let id = 1;
  let k = { p: [0, 0], t: 0, W: 160 };
  const porNome = new Map();
  let pontasDoRamo = null;
  for (const item of receita.pecas) {
    if (item.ramo) {
      const div = lista[lista.length - 1];
      if (!div || div.tipo !== "divisao") throw new Error("ramo precisa vir logo depois da Divisão");
      const saidas = blocosMod.conexoesDoBloco(div, quantas).saidas;
      if (saidas.length < 2) throw new Error("Divisão sem duas saídas");
      const a = encaixarCadeia(item.ramo[0] || [], saidas[0], id, blocosMod, quantas);
      const b = encaixarCadeia(item.ramo[1] || [], saidas[1], a.id, blocosMod, quantas);
      lista.push(...a.blocos, ...b.blocos);
      id = b.id;
      pontasDoRamo = [
        a.blocos.length ? a.saida : saidas[0],
        b.blocos.length ? b.saida : saidas[1],
      ];
      k = pontasDoRamo[0];
      continue;
    }
    if (item.pousar) {
      k = null;
      continue;
    }
    if (item.noChao) {
      const extra = { ...item };
      delete extra.noChao;
      delete extra.tipo;
      delete extra.nome;
      const b = novoBloco(item.tipo, id++, blocosMod, extra);
      b.x = item.x ?? 0;
      b.y = item.y ?? 0;
      b.params.giro = blocosMod.normalizarGiro(item.giro ?? 0);
      lista.push(b);
      if (item.nome) porNome.set(item.nome, b);
      const c = blocosMod.conexoesDoBloco(b, quantas);
      k = c.saida || null;
      continue;
    }
    if (item.solto) {
      const extra = { ...item };
      delete extra.solto;
      delete extra.em;
      delete extra.aoLongo;
      delete extra.desvio;
      delete extra.dx;
      delete extra.dy;
      const tipo = item.solto;
      const b = novoBloco(tipo, id++, blocosMod, extra);
      const alvo = typeof item.em === "number" ? lista[item.em] : porNome.get(item.em) || lista[lista.length - 1];
      if (!alvo) throw new Error(`Solto sem peça de apoio: ${tipo}`);
      const g = blocosMod.geometriaDoBloco(alvo.tipo, alvo.params, quantas);
      const cam = g.caminho && g.caminho.length >= 2 ? g.caminho : [[0, 0], [80, 0]];
      const t = Math.max(0, Math.min(1, item.aoLongo ?? 0.5));
      const i = Math.max(0, Math.min(cam.length - 2, Math.floor(t * (cam.length - 1))));
      const u = t * (cam.length - 1) - i;
      const p0 = cam[i], p1 = cam[i + 1];
      const lx = p0[0] + (p1[0] - p0[0]) * u, ly = p0[1] + (p1[1] - p0[1]) * u;
      const ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
      const lado = item.desvio ?? 0;
      const nx = -Math.sin(ang), ny = Math.cos(ang);
      const T = blocosMod.transformacao(alvo);
      const mundo = T.ponto([lx + nx * lado + (item.dx || 0), ly + ny * lado + (item.dy || 0)]);
      b.x = Math.round(mundo[0] * 1000) / 1000;
      b.y = Math.round(mundo[1] * 1000) / 1000;
      const giro = item.giro ?? blocosMod.normalizarGiro((T.angulo + ang) * 180 / Math.PI);
      b.params.giro = giro;
      lista.push(b);
      if (item.nome) porNome.set(item.nome, b);
      continue;
    }
    const extra = { ...item };
    delete extra.tipo;
    delete extra.nome;
    const b = novoBloco(item.tipo, id++, blocosMod, extra);
    if (blocosMod.ehComeco(b.tipo)) {
      b.x = 0; b.y = 0; b.params.giro = blocosMod.GIRO_PADRAO;
    } else if (item.tipo === "juncao") {
      if (!pontasDoRamo) {
        const div = [...lista].reverse().find((x) => x.tipo === "divisao");
        if (!div) throw new Error("Junção sem dois caminhos");
        pontasDoRamo = blocosMod.conexoesDoBloco(div, quantas).saidas;
      }
      blocosMod.encaixar(b, "entrada", 1, pontasDoRamo[0], quantas);
      pontasDoRamo = null;
    } else {
      if (!k) throw new Error(`Peça ${item.tipo} sem saída anterior; use pousar/noChao depois do portal`);
      const entrada = extra.entradaNaSequencia || 0;
      blocosMod.encaixar(b, "entrada", entrada, k, quantas);
    }
    lista.push(b);
    if (item.nome) porNome.set(item.nome, b);
    const c = blocosMod.conexoesDoBloco(b, quantas);
    k = c.saida || null;
  }
  return {
    nome: receita.nome,
    tema: receita.tema,
    modo: "cima",
    jogo: "3.0",
    blocos: lista,
  };
}

export function avisosDeEncaixe(analise) {
  return (analise.avisos || []).filter((a) => a.livre || /solta|encaix|dentro do outro|sobrepost/i.test(a.texto));
}

export function mesmaPista(a, b) {
  if (!a || !b) return false;
  if ((a.nome || "") !== (b.nome || "")) return false;
  if ((a.tema || "") !== (b.tema || "")) return false;
  if (a.jogo && b.jogo && a.jogo !== b.jogo) return false;
  if ((a.blocos || []).length !== (b.blocos || []).length) return false;
  const chave = (x) => JSON.stringify({
    tipo: x.tipo,
    x: Math.round((x.x || 0) * 10) / 10,
    y: Math.round((x.y || 0) * 10) / 10,
    espelhado: !!x.espelhado,
    params: x.params,
  });
  const aa = [...a.blocos].map(chave).sort();
  const bb = [...b.blocos].map(chave).sort();
  return aa.every((v, i) => v === bb[i]);
}

// Sem a versão, o jogo trata a pista como antiga: bumper "de lado" e portal sem o S inteiro
export async function definir(receita, blocos, raiz = RAIZ) {
  const { VERSAO_DO_JOGO } = await import(pathToFileURL(join(raiz, "versao.js")).href);
  return { modo: "cima", ...(receita.blocos ? receita : montarDefinicao(receita, blocos)), jogo: receita.jogo || VERSAO_DO_JOGO };
}

export async function montarECodificar(receita, { autor = AUTOR, raiz = RAIZ } = {}) {
  const { blocos, codigo } = await carregarMotor(raiz);
  const definicao = await definir(receita, blocos, raiz);
  const analise = blocos.montarPista(definicao, { quantas: 1000, campo: blocos.TAMANHO_DO_CAMPO });
  const soltas = avisosDeEncaixe(analise);
  let texto = null, volta = null, igual = false, erroCodigo = null;
  if (analise.ok && !soltas.length) {
    try {
      texto = codigo.codificar(definicao, autor);
      volta = codigo.lerPista(texto);
      igual = mesmaPista(definicao, volta.pista) || mesmaPista(
        { ...definicao, blocos: definicao.blocos.map((b) => ({ ...b, params: blocos.parametrosDoBloco(b.tipo, b.params) })) },
        volta.pista,
      );
    } catch (e) {
      erroCodigo = e.message || String(e);
    }
  }
  return {
    ok: analise.ok && soltas.length === 0 && !!texto && igual,
    definicao,
    analise,
    erros: analise.erros,
    avisos: analise.avisos,
    avisosDeEncaixe: soltas,
    pecas: definicao.blocos.length,
    codigo: texto,
    voltaIgual: igual,
    erroCodigo,
  };
}

function blocoMaisPerto(pista, x, y) {
  let melhor = null, d = Infinity;
  for (const b of pista.blocos) {
    const c = b.caixa;
    if (!c) continue;
    const cx = (c.x1 + c.x2) / 2, cy = (c.y1 + c.y2) / 2;
    const dd = (x - cx) ** 2 + (y - cy) ** 2;
    if (dd < d) { d = dd; melhor = b; }
  }
  return melhor ? { id: melhor.id, tipo: melhor.tipo } : null;
}

function progresso(pista, blocosMod, b) {
  return blocosMod.distanciaNoCaminho(pista, [b.x, b.y]);
}

export async function simularCorrida(pista, { quantas = 200, semente = 1, tetoSegundos = 240, raiz = RAIZ } = {}) {
  const { RAPIER, blocos, fisica } = await carregarMotor(raiz);
  const sim = fisica.criarSimulacao(RAPIER, pista, { quantas, semente });
  if (sim.faltaram) {
    fisica.liberar(sim);
    throw new Error(`faltaram ${sim.faltaram} lugares na largada`);
  }
  fisica.largar(sim);
  const teto = Math.round(tetoSegundos / fisica.PASSO);
  const amostra = Math.max(1, Math.round(0.5 / fisica.PASSO));
  let lider0 = null, lider5 = null, vencedora = null, trocas = 0, ultimoLider = null;
  const distancias = [];
  const visto = new Map();
  for (let k = 0; k < teto; k++) {
    fisica.passo(sim);
    if (sim.passos % amostra === 0) {
      const vivos = sim.bolinhas.filter((b) => b.viva);
      if (vivos.length) {
        const ordem = vivos.map((b) => ({ id: b.id, d: progresso(pista, blocos, b) })).sort((a, b) => b.d - a.d);
        const lider = ordem[0].id;
        if (ultimoLider !== null && lider !== ultimoLider) trocas++;
        ultimoLider = lider;
        if (sim.tempo < 1 && lider0 === null) lider0 = lider;
        if (lider5 === null && sim.tempo >= 5) lider5 = lider;
        if (ordem.length > 1) distancias.push(ordem[0].d - ordem[1].d);
      }
    }
    const ainda = sim.chegaram.length + sim.sairam.length < sim.bolinhas.length;
    if (!ainda) break;
    if (sim.passos % 60 === 0 && fisica.ninguemSaiDoLugar(sim)) break;
  }
  if (sim.chegaram.length) vencedora = sim.chegaram[0];
  const presas = [], pendentes = [];
  for (const b of sim.bolinhas) {
    if (!b.viva) continue;
    const presa = sim.passos - b.presaDesde >= fisica.PRESAS.passos;
    (presa ? presas : pendentes).push({
      id: b.id,
      x: Math.round(b.x),
      y: Math.round(b.y),
      peca: blocoMaisPerto(pista, b.x, b.y),
    });
  }
  const tempos = sim.chegaram.map((b) => b.tempo).filter((t) => t != null);
  const resultado = {
    quantas,
    semente,
    chegaram: sim.chegaram.length,
    cairam: sim.sairam.length,
    vivasNoFim: sim.bolinhas.filter((b) => b.viva).length,
    tempoVencedora: tempos.length ? Math.min(...tempos) : null,
    tempoUltima: tempos.length ? Math.max(...tempos) : null,
    tempoCorrida: sim.tempo,
    presas, pendentes,
    presaParaSempre: presas.length > 0,
    trocasDeLider: trocas,
    liderNaLargada: lider0,
    liderAos5s: lider5,
    vencedora: vencedora ? vencedora.id : null,
    liderDaLargadaGanhou: vencedora && lider0 !== null ? vencedora.id === lider0 : null,
    distanciaMediaTop2: distancias.length ? distancias.reduce((s, x) => s + x, 0) / distancias.length : null,
    distanciaMaxTop2: distancias.length ? Math.max(...distancias) : null,
  };
  fisica.liberar(sim);
  return resultado;
}

export function resumirCorridas(lista) {
  const n = lista.length || 1;
  const nums = (k) => lista.map((x) => x[k]).filter((v) => v != null);
  const media = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
  const presas = lista.flatMap((x) => x.presas);
  const porPeca = {};
  for (const p of presas) {
    const k = p.peca ? `${p.peca.tipo}#${p.peca.id}` : "?";
    porPeca[k] = (porPeca[k] || 0) + 1;
  }
  return {
    corridas: lista.length,
    chegaramMedia: media(lista.map((x) => x.chegaram)),
    chegaramMin: Math.min(...lista.map((x) => x.chegaram)),
    chegaramMax: Math.max(...lista.map((x) => x.chegaram)),
    cairamMedia: media(lista.map((x) => x.cairam)),
    tempoVencedoraMedia: media(nums("tempoVencedora")),
    tempoUltimaMedia: media(nums("tempoUltima")),
    tempoCorridaMedia: media(nums("tempoCorrida")),
    trocasMedia: media(lista.map((x) => x.trocasDeLider)),
    distanciaMediaTop2: media(nums("distanciaMediaTop2")),
    liderDaLargadaGanhou: lista.filter((x) => x.liderDaLargadaGanhou).length,
    algumaPresa: lista.some((x) => x.presaParaSempre),
    presasPorPeca: porPeca,
    fracaoChegaram: media(lista.map((x) => x.chegaram / x.quantas)),
  };
}

export async function servirEditor(raiz = RAIZ, porta = 0) {
  const srv = createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p === "/favicon.ico") { res.writeHead(204).end(); return; }
    const nome = (p === "/" ? "/index.html" : p).replace(/^\//, "");
    const arq = join(raiz, nome);
    if (!arq.startsWith(raiz) || !existsSync(arq)) { res.writeHead(404).end(); return; }
    res.writeHead(200, { "Content-Type": MIME[extname(nome)] || "application/octet-stream", "Cache-Control": "no-store" }).end(readFileSync(arq));
  });
  await new Promise((ok) => srv.listen(porta, "127.0.0.1", ok));
  return { origem: `http://127.0.0.1:${srv.address().port}`, fechar: () => { srv.closeAllConnections(); srv.close(); } };
}

export function gravarJson(caminho, dados) {
  mkdirSync(dirname(caminho), { recursive: true });
  writeFileSync(caminho, JSON.stringify(dados, null, 2));
}

export { peca };
