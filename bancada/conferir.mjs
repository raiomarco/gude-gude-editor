// Conferidor de determinismo do GUDE GUDE (mais forte que a assinatura() final).
// A referência original resume posições, velocidades, rotações e eventos a cada
// K passos. A extra também resume o estado de voo, cano, bumper e pedaços.
// Use --v29 para incluir o estado dos botões e dos corpos cinemáticos das portas.
//
// uso:
//   node bancada/conferir.mjs gravar   <repo> <saida.json>  [pistas] [bolinhas] [segundos] [K]
//   node bancada/conferir.mjs gravar-extra <repo> <saida.json> pista/bolinhas/segundos[/K][@final] [...]
//   node bancada/conferir.mjs gravar-extra <repo> <saida.json> estresse
//   node bancada/conferir.mjs gravar-queda <repo> <saida.json>
//   node bancada/conferir.mjs comparar <repo> <ref.json>
// padrão: cima1,cima2,cima3,cima4  200,1000  60 s  K=60 (um resumo por segundo de corrida)
import { pathToFileURL } from "node:url";
import path from "node:path";
import fs from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { analisarPistaDaBancada, definicaoDaPista, PISTAS_ESTRESSE, PISTAS_PADRAO, SEMENTE } from "./pista.mjs";
import { sondaV295 } from "./casos-v295.mjs";
import { agendaDaProva, opcoesDaProva, PISTAS_DE_QUEDA } from "./queda/casos.mjs";
import { estadoDasGrades, estadoDoDesenho, prepararSondas, provarIsolamento } from "./queda/estado.mjs";

const [modo, repoArg, arq, ...opcoes] = process.argv.slice(2);
const args = opcoes.filter((arg) => !["--v2", "--v29", "--v30"].includes(arg));
if (!["gravar", "gravar-extra", "gravar-queda", "comparar"].includes(modo) || !repoArg || !arq ||
    (["comparar", "gravar-queda"].includes(modo) && args.length) || (modo === "gravar-extra" && !args.length) ||
    (modo === "gravar" && args.length > 4)) {
  console.error("Uso: node conferir.mjs <gravar|gravar-extra|gravar-queda|comparar> <repo> <arquivo.json> [casos]");
  process.exit(2);
}
const repo = path.resolve(repoArg);
const imp = (f) => import(pathToFileURL(path.join(repo, f)).href);
const ref = modo === "comparar" ? JSON.parse(fs.readFileSync(arq, "utf8")) : null;
if (ref?.versao !== undefined && ![2, 3, 4, 5, 6, 7, 8].includes(ref.versao)) throw new Error(`Versão de referência desconhecida: ${ref.versao}`);
const queda = modo === "gravar-queda" || [4, 6, 8].includes(ref?.versao);
const v30 = ref ? [7, 8].includes(ref.versao) : opcoes.includes("--v30");
const v29 = v30 || (ref ? [5, 6].includes(ref.versao) : opcoes.includes("--v29"));
const v2 = queda || v29 || (ref ? ref.versao === 3 : opcoes.includes("--v2"));
const extra = queda || modo === "gravar-extra" || (ref && Array.isArray(ref.casos));
const [pistasArg = PISTAS_PADRAO, nsArg = "200,1000", segArg = "60", kArg = "60"] = args;
const versao = queda ? (v30 ? 8 : v29 ? 6 : 4) : v30 ? 7 : v29 ? 5 : v2 ? 3 : 2;
const config = extra ? { versao } : {
  ...(v2 ? { versao } : {}),
  pistas: ref?.pistas ?? (pistasArg === "estresse" ? PISTAS_ESTRESSE : pistasArg.split(",")),
  bolinhas: ref?.bolinhas ?? nsArg.split(",").map(Number),
  segundos: ref?.segundos ?? Number(segArg),
  K: ref?.K ?? Number(kArg),
};
const specs = args.length === 1 && pistasArg === "estresse"
  ? PISTAS_ESTRESSE.flatMap((id) => [`${id}/200/60`, `${id}/1000/60`])
  : args;
const casos = queda
  ? ref?.casos ?? PISTAS_DE_QUEDA.flatMap(pista => [200, 1000].map(n => ({ pista, n, K: 60 })))
  : extra
  ? ref?.casos ?? specs.map((spec) => {
    const m = /^([a-z0-9-]+)\/(\d+)\/(\d+)(?:\/(\d+))?(?:@(final))?$/.exec(spec);
    if (!m) throw new Error(`Caso inválido: ${spec} (use pista/bolinhas/segundos[/K][@final])`);
    const [, pista, n, s, K = "60", checkpoint] = m;
    return { pista, n: Number(n), segundos: Number(s), K: Number(K), checkpoint };
  })
  : config.pistas.flatMap((pista) => config.bolinhas.map((n) => ({ pista, n, segundos: config.segundos, K: config.K })));
if (!casos.length || (ref && ref.semente !== SEMENTE)) throw new Error("Referência sem casos ou com semente incompatível.");

const RAPIER = (await imp("rapier2d-compat-0.14.0.es.js")).default; await RAPIER.init();
const blocos = await imp("blocos.js"), F = await imp("fisica.js");

const f64 = new Float64Array(1), u8 = new Uint8Array(f64.buffer);
function hasher() {
  let h = 2166136261 >>> 0;
  return {
    n(v) { f64[0] = v === undefined || v === null ? NaN : +v; for (let i = 0; i < 8; i++) { h ^= u8[i]; h = Math.imul(h, 16777619) >>> 0; } },
    get() { return h.toString(16).padStart(8, "0"); },
  };
}
const tam = (a) => (a ? a.length : 0);
const totalDeChoques = (sim) => sim.totalDeChoques ?? tam(sim.choques);
function resumirCorpo(H, corpo) {
  const v = corpo.linvel(); H.n(v.x); H.n(v.y); H.n(corpo.angvel());
  const t = corpo.translation(); H.n(t.x); H.n(t.y); H.n(corpo.rotation());
}

function resumo(sim, extra, atividade) {
  const H = hasher();
  for (const b of sim.bolinhas) {
    H.n(b.id); H.n(b.viva ? 1 : 0); H.n(b.chegou ? 1 : 0); H.n(b.caiu ? 1 : 0); H.n(b.tempo);
    H.n(b.x); H.n(b.y); H.n(b.g); H.n(b.ax); H.n(b.ay); H.n(b.ag);
    H.n(b.voo ? b.voo.fim ?? 1 : 0); H.n(b.tubo ? b.tubo.fim ?? 1 : 0); H.n(b.lenta); H.n(b.parada);
    if (b.viva && b.corpo) resumirCorpo(H, b.corpo);
    if (v2) {
      H.n(b.voo?.portal?.bloco); H.n(b.voo?.azul?.bloco);
      H.n(b.voo?.inicio); H.n(b.voo?.altura); H.n(b.voo?.de?.[0]); H.n(b.voo?.de?.[1]);
      H.n(b.voo?.livre?.antes); H.n(b.voo?.livre?.desde); H.n(b.voo?.livre?.f0);
      H.n(b.quique?.passo); H.n(b.quique?.altura);
    }
    if (extra) {
      H.n(b.bumper); H.n(b.passoDoBumper);
      H.n(b.semGiro?.ate); H.n(b.semGiro?.pino?.[0]); H.n(b.semGiro?.pino?.[1]);
      H.n(b.tubo?.esperando === true); H.n(b.saiuDoCano);
      H.n(b.voo?.livre?.h); H.n(b.voo?.livre?.vz); H.n(b.voo?.livre?.g);
    }
    if (v30) {
      H.n(b.barreira);
      H.n(b.noFreio ? sim.pista.freios.indexOf(b.noFreio) : -1);
    }
  }
  H.n(sim.passos); H.n(sim.tempo);
  for (const k of ["quedas", "chegaram", "sairam", "saltos"]) H.n(tam(sim[k]));
  H.n(totalDeChoques(sim));
  for (const k of ["toquesNoPino", "mortes", "pedacos"]) H.n(tam(sim[k]));
  for (const q of sim.quedas || []) { H.n(q.id); H.n(q.passo); H.n(q.x); H.n(q.y); }
  for (const c of sim.caixas || []) H.n(c.quebrou);
  for (const r of sim.rotores || []) H.n(r.angulo);
  if (v2) {
    H.n(sim.blocosCaidos?.size ?? 0);
    for (const id of sim.blocosCaidos || []) H.n(id);
    for (const p of sim.pecas) {
      H.n(!!p.caida);
      if (p.partes) {
        H.n(p.partes.length);
        for (const parte of p.partes) H.n(parte.colisor.isEnabled());
      } else H.n(p.colisor.isEnabled());
    }
    for (const u of sim.bumpers) H.n(!!u.caiu);
    for (const c of sim.caixas) H.n(!!c.caiu);
    for (const r of sim.rotores) { H.n(!!r.caiu); H.n(r.anterior); }
    H.n(tam(sim.portadas));
    for (const n of sim.portadas || []) H.n(n);
    H.n(tam(sim.batidas));
    for (const n of sim.batidas || []) H.n(n);
  }
  if (v29) {
    H.n(sim.botoes.length);
    for (const b of sim.botoes) {
      H.n(b.bloco); H.n(b.porta); H.n(b.apertado); H.n(!!b.caiu);
    }
    H.n(sim.portas.length);
    for (const p of sim.portas) {
      H.n(p.bloco); H.n(p.botao); H.n(p.inicio); H.n(p.parou);
      H.n(p.deslize); H.n(p.anterior); H.n(!!p.caiu); H.n(p.corpo.isEnabled());
      resumirCorpo(H, p.corpo);
    }
  }
  if (v30) {
    H.n(sim.grupoNormal);
    H.n(sim.barreiras?.length ?? 0);
    for (const q of sim.barreiras || []) {
      H.n(q.bloco); H.n(!!q.caiu); H.n(q.colisor.isEnabled());
      H.n(q.batidas.length);
      for (const bt of q.batidas) { H.n(bt.passo); H.n(bt.lado); }
    }
  }
  if (extra) {
    H.n(atividade.canhoesDisparados.size); H.n(atividade.esperaramNaBoca.size);
    for (const u of sim.bumpers) H.n(u.batida);
    for (const c of sim.caixas) H.n(c.quem);
    for (const p of sim.pedacos) {
      H.n(p.caixa); H.n(p.x); H.n(p.y); H.n(p.g); H.n(p.ax); H.n(p.ay); H.n(p.ag);
      H.n(p.inicio); H.n(p.cai); H.n(p.fim); H.n(p.caiu); H.n(p.sumiu);
      for (const [x, y] of p.forma) { H.n(x); H.n(y); }
      if (p.corpo) resumirCorpo(H, p.corpo);
    }
    for (const c of (sim.totalDeChoques === undefined ? sim.choques ?? [] : atividade.choques)) {
      H.n(c.passo); H.n(c.x); H.n(c.y); H.n(c.h); H.n(c.ids[0]); H.n(c.ids[1]);
    }
    for (const p of sim.toquesNoPino ?? []) { H.n(p.id); H.n(p.passo); }
  }
  return H.get();
}

function lugaresPertoDoFinal(pista, n) {
  const { entrada } = pista.blocos.find((b) => blocos.BLOCOS[b.tipo].final);
  const [x, y] = entrada.p;
  // O Testar do editor também usa lugaresNoCheckpoint para posicionar a fila.
  return F.lugaresNoCheckpoint(pista, [x - 100 * Math.cos(entrada.t), y - 100 * Math.sin(entrada.t)], n);
}

function lugaresDasPecasV25(pista, n) {
  const reta = pista.blocos.find(b => b.tipo === "reta" && b.entrada.W === 40);
  const { p, u } = pista.zonas.find(z => z.nariz).nariz;
  const salao = pista.blocos.find(b => b.tipo === "salao");
  const [x, y, r] = pista.postes[pista.blocoDoPoste.indexOf(salao.id)];
  const angulo = salao.entrada.t, toque = r + F.RAIO + 1;
  const sondas = [
    [(reta.entrada.p[0] + reta.saida.p[0]) / 2, reta.entrada.p[1] + 3],
    p.map((v, i) => v - u[i] * F.NARIZ_DA_DIVISAO.alcance / 2),
    [x - Math.cos(angulo) * toque, y - Math.sin(angulo) * toque],
    pista.funis[0].centro,
  ];
  if (n < sondas.length) throw new Error("pecas-v25 precisa de pelo menos quatro bolinhas");
  return [...sondas, ...F.lugaresDaLargada(pista, n, SEMENTE).slice(sondas.length)];
}

const saida = { ...config, semente: SEMENTE, casos: extra ? [] : {} };
let falhas = 0;
for (const [i, { pista: id, n, segundos, K, checkpoint }] of casos.entries()) {
  const caso = `${id}/${n}${queda ? " com queda" : "/" + segundos + "s"}${checkpoint ? ` @${checkpoint}` : ""}`;
  const analise = analisarPistaDaBancada(blocos, id);
  const p = analise.pista;
  const agenda = queda ? agendaDaProva(analise, blocos, F) : null;
  const total = agenda ? agenda.total + 60 : Math.round(segundos / F.PASSO);
  if (!Number.isInteger(n) || n < 1 || n > 1000 || !Number.isSafeInteger(total) || total < 1 ||
      !Number.isInteger(K) || K < 1 || (checkpoint && checkpoint !== "final")) {
    throw new Error(`Configuração inválida: ${caso}, K=${K}`);
  }
  const derrubar = (sim, caem) => {
    try {
      F.derrubarBlocos(sim, caem);
    } catch (erro) {
      throw new Error(`${caso}: queda dos blocos ${[...caem]} no passo ${sim.passos}: ${erro}`, { cause: erro });
    }
  };
  const sondas = agenda && prepararSondas(p, F);
  const isolamento = agenda && n === 200
    ? provarIsolamento(F, RAPIER, p, agenda.cortes[0].id, derrubar) : undefined;
  const usaSondasV25 = id === "pecas-v25";
  const eventos = v2 && extra && !agenda ? definicaoDaPista(blocos, id).bancada : null;
  const sonda = eventos?.sondaV295 && sondaV295(eventos.sondaV295, p, F);
  const lugares = sonda ? sonda.lugares : usaSondasV25 ? lugaresDasPecasV25(p, n) : checkpoint ? lugaresPertoDoFinal(p, n) : null;
  const sim = F.criarSimulacao(RAPIER, p, agenda ? opcoesDaProva(id, p, F, n, SEMENTE) : { quantas: n, semente: SEMENTE, lugares });
  if (v2 && extra) { sim.anotarPortais = true; sim.batidas = []; }
  if (sim.faltaram) throw new Error(`${caso}: faltaram ${sim.faltaram} lugares para as bolinhas`);
  if (usaSondasV25) {
    sim.bolinhas[0].corpo.setLinvel({ x: 3, y: 0.2 }, true);
    sim.bolinhas[2].parada = F.ESCORREGAR_NO_PINO.espera;
  }
  F.largar(sim);
  sonda?.preparar(sim);
  let observacao;
  const resumos = [];
  const cortes = [], desenho = [];
  let proximo = 0;
  const atividade = { canhoesDisparados: new Set(), esperaramNaBoca: new Set(), choques: [], entrouNoFunil: false, bolinhasNoFreio: 0, barreirasPassadas: new Set(), barreirasBatidas: 0 };
  // (02/12) A referência extra inclui todos os choques em ordem. Só quem
  // confere guarda o histórico inteiro; a corrida conserva os clarões vivos.
  if (extra) sim.aoChoque = (choque) => atividade.choques.push(choque);
  for (let k = 1; k <= total; k++) {
    const caem = eventos?.quedas?.[k];
    if (caem) F.derrubarBlocos(sim, new Set(caem));
    F.passo(sim);
    if (sonda && !observacao) observacao = sonda.observar(sim);
    const cortou = agenda?.avancar(sim, { derrubarBlocos: derrubar }, k, true);
    if (cortou) {
      const { id } = agenda.cortes[proximo++];
      cortes.push({ id, passo: k, grades: estadoDasGrades(sim, sondas(id)) });
    }
    if (extra && (p.canhoes.length || p.funis.length)) for (const b of sim.bolinhas) {
      if (b.voo?.canhao) atividade.canhoesDisparados.add(b.voo.canhao.bloco);
      if (b.tubo) atividade.entrouNoFunil = true;
      if (b.tubo?.esperando) atividade.esperaramNaBoca.add(b.id);
    }
    if (v30) {
      if (p.freios?.length) for (const b of sim.bolinhas) if (b.viva && b.noFreio) atividade.bolinhasNoFreio++;
      if (p.barreiras?.length) {
        for (const b of sim.bolinhas) if (b.viva && b.barreira >= 0) atividade.barreirasPassadas.add(`${b.id}:${b.barreira}`);
        for (const q of sim.barreiras || []) for (const bt of q.batidas) if (bt.passo === sim.passos) atividade.barreirasBatidas++;
      }
    }
    if (k % K === 0 || (extra && k === total)) resumos.push(resumo(sim, extra, atividade));
    if (agenda && (cortou || k % K === 0 || k === total)) {
      desenho.push([k, estadoDoDesenho(sim, agenda.quadro(sim, k))]);
    }
  }
  const uso = { canhoes: tam(p.canhoes), funis: tam(p.funis), rotores: tam(p.rotores), bumpers: tam(p.bumpers), caixas: tam(p.caixas), turbos: tam(p.turbos),
    saltos: tam(sim.saltos), choques: totalDeChoques(sim), toquesNoPino: tam(sim.toquesNoPino), quedas: tam(sim.quedas), chegaram: tam(sim.chegaram) };
  if (extra) Object.assign(uso, {
    foraDosLimites: sim.sairam.length - uso.quedas,
    canhoesDisparados: atividade.canhoesDisparados.size,
    bumpersTocados: sim.bumpers.filter((u) => u.batida > 0).length,
    caixasQuebradas: sim.caixas.filter((c) => c.quebrou !== null).length,
    pedacos: sim.pedacos.length,
    pedacosCaidos: sim.pedacos.filter((p) => p.caiu !== null).length,
    pedacosExpirados: sim.pedacos.filter((p) => p.sumiu !== null).length,
    sairamDoCano: sim.bolinhas.filter((b) => b.saiuDoCano !== undefined).length,
    esperaramNaBoca: atividade.esperaramNaBoca.size,
  });
  if (v2) Object.assign(uso, {
    portais: tam(p.portais),
    paredesTiradas: tam(p.paredesTiradas),
    blocosCaidos: sim.blocosCaidos?.size ?? 0,
    pecasCaidas: sim.pecas.filter((p) => p.caida).length,
    portadas: tam(sim.portadas) / 3,
    batidasRaras: (sim.batidas || []).filter((v, j, a) => j % 2 === 0 && a[j + 1] === 0 && v < F.SALTO_DA_PAREDE.limite).length,
    batidasFortes: (sim.batidas || []).filter((v, j, a) => j % 2 === 0 && v >= (a[j + 1] ? F.SALTO_DA_PAREDE.limiteDaRoleta : F.SALTO_DA_PAREDE.limite)).length,
  });
  if (v29) Object.assign(uso, {
    botoes: sim.botoes.length,
    botoesApertados: sim.botoes.filter(b => b.apertado !== null).length,
    portas: sim.portas.length,
    portasAbertas: sim.portas.filter(p => p.parou !== undefined).length,
    portasCaidas: sim.portas.filter(p => p.caiu && !p.corpo.isEnabled()).length,
  });
  if (v30) Object.assign(uso, {
    freios: tam(p.freios),
    bolinhasNoFreio: atividade.bolinhasNoFreio,
    barreiras: tam(p.barreiras),
    barreirasPassadas: atividade.barreirasPassadas.size,
    barreirasBatidas: atividade.barreirasBatidas,
    barreirasCaidas: (sim.barreiras || []).filter(q => q.caiu && !q.colisor.isEnabled()).length,
  });
  if (!checkpoint) for (const k of eventos?.exigir || []) {
    if (!uso[k]) throw new Error(`${caso}: o caminho ${k} não foi exercitado`);
  }
  if (agenda && (cortes.length !== agenda.cortes.length || !uso.pecasCaidas ||
      !isDeepStrictEqual([...sim.blocosCaidos], agenda.cortes.map(c => c.id)))) {
    throw new Error(`${caso}: o agendador não derrubou todos os blocos e suas peças na ordem prevista`);
  }
  if (agenda) {
    uso.entrouNoFunil = atividade.entrouNoFunil;
    const exercitou = {
      "portal-e-encontro": uso.portadas > 0,
      "canhoes-cruzados": uso.canhoesDisparados === p.canhoes.length,
      "funil-com-pinos": uso.entrouNoFunil,
      apocalipse: sim.rotores.every(r => r.caiu) && sim.caixas.every(c => c.caiu) && sim.bumpers.every(u => u.caiu),
      "freio-e-barreira": uso.freios > 0 && uso.barreiras > 0 && (sim.barreiras || []).every(q => q.caiu),
    };
    if (exercitou[id] === false) throw new Error(`${caso}: a peça que motiva o caso não foi exercitada`);
  }
  const assinatura = F.assinatura(sim);
  if (sonda && !observacao) throw new Error(`${caso}: a sonda não registrou o evento esperado`);
  const resultado = { assinatura, resumos, uso, ...(sonda && { observacao }), ...(agenda && {
    blocosCaidos: [...sim.blocosCaidos], cortes, desenho, isolamento,
  }) };
  if (extra) saida.casos.push({ pista: id, n, segundos, K, checkpoint, ...resultado });
  else saida.casos[`${id}/${n}`] = resultado;
  F.liberar(sim);
  if (ref) {
    const r = extra ? ref.casos[i] : ref.casos[`${id}/${n}`];
    if (!r) throw new Error(`Caso ausente na referência: ${caso}`);
    const primeira = r.resumos.findIndex((h, i) => h !== resumos[i]);
    const contadoresDiferentes = Object.keys(uso).filter((k) => r.uso[k] !== uso[k]);
    const camposDeProva = agenda ? ["blocosCaidos", "cortes", "desenho", "isolamento"] : sonda ? ["observacao"] : [];
    const diferentes = camposDeProva.flatMap(campo => {
      if (isDeepStrictEqual(r[campo], resultado[campo])) return [];
      const item = Array.isArray(r[campo]) && r[campo].findIndex((v, j) => !isDeepStrictEqual(v, resultado[campo][j]));
      const passo = typeof item === "number" && item >= 0 && (r[campo][item]?.passo ?? r[campo][item]?.[0]);
      return [passo ? `${campo} no passo ${passo}` : campo];
    });
    const ok = primeira < 0 && r.resumos.length === resumos.length && r.assinatura === assinatura &&
      !contadoresDiferentes.length && !diferentes.length;
    if (!ok) falhas++;
    console.log(`${ok ? "IGUAL    " : "DIFERENTE"} ${caso} assinatura ${assinatura} (ref ${r.assinatura})` +
      (primeira >= 0 ? ` — primeiro resumo diferente no passo ${Math.min(total, (primeira + 1) * K)}` : "") +
      (diferentes.length ? ` — ${agenda ? "queda" : "prova"}: ${diferentes.join(", ")}` : "") +
      (contadoresDiferentes.length ? ` — contadores: ${contadoresDiferentes.join(", ")}` : "") +
      (r.resumos.length !== resumos.length ? " — quantidade de resumos diferente" : ""));
  } else console.log(caso, assinatura, JSON.stringify(uso));
}
if (ref) { console.log(falhas ? `FALHOU: ${falhas} caso(s) diferente(s)` : "OK: tudo idêntico ao original"); process.exit(falhas ? 1 : 0); }
fs.writeFileSync(arq, JSON.stringify(saida));
console.log("gravado em", arq);
