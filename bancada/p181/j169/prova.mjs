// J169: monta as quatro versões (git archive) numa pasta temporária, troca só o
// desenho e o editor por tocos, roda caso.mjs (um filho por vez) e compara.
// uso (na raiz do repo): node bancada/j169/prova.mjs [prova|controles|tudo]
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, cpSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";

os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
const aqui = dirname(fileURLToPath(import.meta.url)), modo = process.argv[2] || "tudo";
const VERSOES = { base: "d0b95eca", grade: "c7f8fc07", worker: "aee08f36", junta: process.env.J169_JUNTA || "d9377623" };
const raiz = mkdtempSync(join(tmpdir(), "gude-p181-j169-"));

const TOCOS = {
  "marca.js": "",
  "bolinhas.js": "export const CORES = {};\n",
  "desenho.js": "const n = () => {};\nexport const VISUAL_PADRAO = {}; export const paletaDoTema = () => ({ terreno: [0, 0, 0], paredeTopo: [0, 0, 0] });\nexport { n as criarDesenho, n as desenharBandeira, n as desenharBotoesEPortasSimples, n as desenharFaixasDaChegada, n as desenharFunilSimples, n as desenharPortaisSimples, n as desenharQuadro, n as desenharSoltosSimples, n as esquecerDesenhosProntos };\n",
  "editor.js": "const n = () => {};\nexport const fazerCamadas = () => () => null; export const caminhosDaPista = () => ({}); export const temMudancaSemCodigo = () => false;\nexport { n as abrirEditor, n as desenharCanhaoSimples, n as desenharChaoDaPista, n as desenharParedesDaPista };\n",
  "package.json": '{ "type": "module" }',
};
function montar(nome, sha) {
  const d = join(raiz, nome);
  mkdirSync(d);
  execFileSync("git", ["archive", "-o", join(raiz, nome + ".tar"), sha]);
  execFileSync("tar", ["-xf", join("..", nome + ".tar")], { cwd: d });
  for (const [f, t] of Object.entries(TOCOS)) writeFileSync(join(d, f), t);
  const e = join(d, "externo.js");
  writeFileSync(e, readFileSync(e, "utf8") + "\nglobalThis.__ponte = { aoTestar };\n");
  return d;
}
function trocar(d, arquivo, de, para) {
  const f = join(d, arquivo), t = readFileSync(f, "utf8");
  if (!t.includes(de)) throw new Error(`plantio não achou o trecho em ${arquivo}: ${de}`);
  writeFileSync(f, t.replace(de, para));
}
function rodar(nome, dir, worker, grupos) {
  const saida = join(raiz, `${nome}-${worker}.json`), t = Date.now();
  execFileSync(process.execPath, [join(aqui, "caso.mjs"), dir, String(worker), saida, grupos], { stdio: ["ignore", "inherit", "inherit"], timeout: 600_000, windowsHide: true });
  console.error(`  (${nome} worker=${worker} ${grupos}: ${((Date.now() - t) / 1000).toFixed(0)} s)`);
  return JSON.parse(readFileSync(saida, "utf8"));
}

// ---------- comparação ----------
function diferenca(a, b, ate) {
  for (let p = 1; p <= ate; p++) {
    if (!a.vis[p] || !b.vis[p]) return `falta o passo ${p}`;
    if (a.vis[p] !== b.vis[p]) return `retrato difere no passo ${p}`;
    if (a.fis[p] && b.fis[p] && a.fis[p] !== b.fis[p]) return `assinatura difere no passo ${p}`;
  }
  return null;
}
const TOTAL = +(process.env.J169_PASSOS || 600);
// Devolve os problemas de UM caso da junção (lista vazia = passou)
// gradeRef = grade cheia de um código SEM plantio (o PR da grade sozinho); a da
// própria versão erraria junto com ela.
function julgar(nome, r, refs, comGrade, gradeRef) {
  const erros = [];
  if (!r) return ["não rodou"];
  if (r.falhou) return ["falhou: " + r.falhou];
  if (nome.startsWith("d-")) {
    if (r.vivosDaAntiga) erros.push(`${r.vivosDaAntiga} pedido(s) da simulação antiga vivo(s): ${r.velhos}`);
    if (nome.includes("-sair-") && (r.pedidosAoFim || r.rafsAoSair || r.ociososAoSair || r.temposZeroAoSair)) erros.push("sobrou pedido ao sair");
    if (nome.includes("-recomecar-") && !r.novoEncheu) erros.push("a grade nova não encheu certa");
    return erros;
  }
  const [grupo] = nome.split("-");
  const chave = grupo === "c" ? "a-" + nome.split("-").slice(2, 4).join("-") : "a-" + nome.split("-").slice(1).join("-");
  for (const [ref, dados] of Object.entries(refs)) {
    const x = dados.resultados[chave];
    if (!x?.traco) { erros.push(`${ref}: sem referência`); continue; }
    const dif = diferenca(r.traco, x.traco, r.noWorker ? TOTAL : TOTAL + 8);
    if (dif) erros.push(`${ref}: ${dif}`);
    if (r.tracoAntes) { const d2 = diferenca(r.tracoAntes, x.traco, 200); if (d2) erros.push(`${ref} (antes da falha): ${d2}`); }
    if (r.doWorker && x.traco.fis[r.doWorker.passos] !== r.doWorker.assinatura) erros.push(`${ref}: assinatura do mundo do Worker difere no passo ${r.doWorker.passos}`);
  }
  if (r.pulos) erros.push("mais de um passo num quadro");
  if (grupo === "b") {
    if (!r.noWorker) erros.push("não usou o Worker");
    if (r.criarComAdiar) erros.push("o Worker recebeu adiarCelulas");
    if (r.pedidosDePreenchimento) erros.push("há preenchimento na página com o Worker ligado");
  } else {
    if (r.noWorker) erros.push("usou o Worker sem querer");
    if (r.gradeNoFim !== (gradeRef ? gradeRef[nome.match(/cima\d/)[0]] : r.gradeCheia) || r.pendente) erros.push("grade final diferente da cheia (ou pela metade)");
    if (comGrade && !(r.pendenteNaLargada && r.encheuNoPasso > 0 && r.encheuNoPasso < TOTAL)) erros.push(`a grade não encheu no meio da corrida (pendente na largada=${r.pendenteNaLargada}, encheu no passo ${r.encheuNoPasso})`);
  }
  return erros;
}

try {
  const dirs = Object.fromEntries(Object.entries(VERSOES).map(([n, s]) => [n, montar(n, s)]));
  const base = rodar("base", dirs.base, 0, "a");
  if (modo !== "controles") {
    const grade = rodar("grade", dirs.grade, 0, "aed");
    const worker0 = rodar("worker", dirs.worker, 0, "ae");
    const worker1 = rodar("worker", dirs.worker, 1, "bc");
    const junta0 = rodar("junta", dirs.junta, 0, "aed");
    const junta1 = rodar("junta", dirs.junta, 1, "bcd");
    const junta = { ...junta0.resultados };
    for (const [k, v] of Object.entries(junta1.resultados)) junta[k.startsWith("d-") ? k : k] = v;
    const tabela = [];
    for (const [nome, r] of Object.entries(junta)) {
      // referências: v2.97 e cada PR, no caso "a" (grade cheia ou adiada na página)
      const refs = { "v2.97": base, grade, worker: worker0 };
      const erros = julgar(nome, r, refs, junta0.temGrade, grade.gradeCheia);
      tabela.push({ nome, ok: !erros.length, erros, encheu: r.encheuNoPasso, bolinhas: r.bolinhas, velhos: r.velhos });
    }
    // os PRs sozinhos, contra a v2.97 (achado = defeito do PR, não da junção)
    const sozinhos = [];
    for (const [pr, dados, comGrade] of [["grade", grade, true], ["worker", worker0, false], ["worker", worker1, false]]) {
      for (const [nome, r] of Object.entries(dados.resultados)) {
        const erros = julgar(nome, r, { "v2.97": base }, comGrade);
        if (erros.length) sozinhos.push({ pr, nome, erros });
      }
    }
    for (const t of tabela) console.log(`${t.ok ? "igual " : "DIFERE"} ${t.nome}${t.encheu ? " (grade cheia no passo " + t.encheu + ")" : ""}${t.velhos ? " pendentes=" + t.velhos : ""}${t.bolinhas ? " n=" + t.bolinhas : ""} ${t.erros.join("; ")}`);
    console.log(`JUNTA: ${tabela.filter((t) => t.ok).length}/${tabela.length}`);
    console.log("PRs SOZINHOS contra v2.97:", sozinhos.length ? JSON.stringify(sozinhos, null, 1) : "nenhuma diferença");
    console.log("avisos junta:", JSON.stringify([...junta0.avisos, ...junta1.avisos].slice(0, 4)));
    if (tabela.some((t) => !t.ok) || sozinhos.length) process.exitCode = 1;
  }
  if (modo !== "prova") {
    // CONTROLES: cada plantio numa cópia da junção; a prova TEM de acusar
    const E = "externo.js";
    const CANCELA = `  pararDePreencher = () => {
    if (quadro) cancelAnimationFrame(quadro);
    if (espera) clearTimeout(espera);
    if (folga) cancelIdleCallback(folga);
    quadro = espera = folga = 0;
    pararDePreencher = null;
  };`;
    const controles = [
      ["celula-errada", "a", 0, (d) => trocar(d, "fisica.js", "valores[base + deslocamento + i - i0] = ((achada + 1) << 1) | temPiso;", "valores[base + deslocamento + i - i0] = !c.plantada && (c.plantada = true) ? ((achada + 2) << 1) | 1 : ((achada + 1) << 1) | temPiso;")],
      ["celulas-erradas-na-largada", "a", 0, (d) => trocar(d, "fisica.js", "valores[base + deslocamento + i - i0] = ((achada + 1) << 1) | temPiso;", "valores[base + deslocamento + i - i0] = achada >= 0 ? (1 << 1) | temPiso : temPiso;")],
      ["sem-cancelamento", "d", 0, (d) => trocar(d, E, CANCELA, "  pararDePreencher = () => { pararDePreencher = null; };")],
      ["sem-cancelAnimationFrame", "d", 0, (d) => trocar(d, E, CANCELA, CANCELA.replace("    if (quadro) cancelAnimationFrame(quadro);\n", ""))],
      ["sem-cancelIdleCallback", "d", 0, (d) => trocar(d, E, CANCELA, CANCELA.replace("    if (folga) cancelIdleCallback(folga);\n", ""))],
      ["sem-clearTimeout", "d", 0, (d) => trocar(d, E, CANCELA, CANCELA.replace("    if (espera) clearTimeout(espera);\n", ""))],
      ["sem-parar-na-remontagem", "d", 0, (d) => trocar(d, E, "  pararDePreencher?.();\n  if (teste.sim)", "  if (teste.sim)")],
      ["sem-parar-na-saida", "d", 0, (d) => trocar(d, E, "  pararDePreencher?.();\n  const campo", "  const campo")],
      ["sem-preencherNaFolga", "a", 0, (d) => trocar(d, E, "if (sim.completarCelulas) preencherNaFolga(sim);", "")],
      ["worker-desvia-1-bolinha", "b", 1, (d) => trocar(d, "teste-worker.js", "passo(sim);\n        retrato", "passo(sim);\n        if (sim.passos === 300) sim.bolinhas[7].x += 1e-9;\n        retrato")],
      ["worker-adia-grade", "b", 1, (d) => trocar(d, E, "const motor = abrirMotorDoTeste(teste.pista, opcoes,", "const motor = abrirMotorDoTeste(teste.pista, { ...opcoes, adiarCelulas: true },")],
      ["falha-volta-pro-worker", "c", 1, (d) => trocar(d, E, "    teste.workerIndisponivel = true;\n    teste.erro = false;", "    teste.erro = false;")],
      ["reserva-muda-semente", "c", 1, (d) => trocar(d, E, "{ ...opcoes, adiarCelulas: true }", "{ ...opcoes, semente: opcoes.semente + 1, adiarCelulas: true }")],
    ];
    const refGrade = rodar("grade", dirs.grade, 0, "-").gradeCheia;
    for (const [nome, grupos, w, plantar] of controles) {
      const d = join(raiz, "ctl-" + nome);
      cpSync(dirs.junta, d, { recursive: true });
      plantar(d);
      const r = rodar(nome, d, w, grupos);
      const ruins = Object.entries(r.resultados).map(([n, x]) => [n, julgar(n, x, { "v2.97": base }, true, refGrade)]).filter(([, e]) => e.length);
      if (!ruins.length) process.exitCode = 1;
      console.log(`${ruins.length ? "ACUSOU   " : "NÃO ACUSOU"} ${nome}: ${ruins.length}/${Object.keys(r.resultados).length} casos${ruins.length ? " — ex.: " + ruins[0][0] + ": " + ruins[0][1].join("; ").slice(0, 200) : ""}`);
    }
  }
} finally {
  rmSync(raiz, { recursive: true, force: true });
}
