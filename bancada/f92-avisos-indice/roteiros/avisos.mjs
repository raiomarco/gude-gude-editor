import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { performance } from "node:perf_hooks";

const [modo, pastaArg] = process.argv.slice(2);
assert(["prova", "ganho", "limiar"].includes(modo));
const pasta = resolve(pastaArg);
const ref = join(pasta, "bancada");
const importar = (lado, nome) => import(pathToFileURL(join(pasta, lado, nome)));
const fonte = lado => readFileSync(join(pasta, lado, "editor.js"), "utf8");
const regexGuarda = /indexarPisos = canhoes.length >= (\d+) && pisos.length >= (\d+)/;
function compilar(blocos, fisica, texto) {
  const inicio = texto.indexOf("function contornoDeGosma");
  const fim = texto.indexOf("// a faixa por onde o tiro voa", inicio);
  const inicioAvisos = texto.indexOf("let choquesDoArrasto");
  const fimAvisos = texto.indexOf("// O CONTADOR DE PEÇAS", inicioAvisos);
  assert(inicio >= 0 && fim > inicio && inicioAvisos >= fim && fimAvisos > inicioAvisos);
  let trecho = texto.slice(inicio, fim);
  if (modo === "prova") trecho = trecho
    .replace("function gradeDePisosDosChoques(pisos) {", "$& contarGrade(false);")
    .replace("return grade;", "contarGrade(true); return grade;");
  trecho += texto.slice(inicioAvisos, fimAvisos);
  const f = new Function("dentroDoPoligono", "RAIO", "ELEVACAO_DO_CANHAO", "contarGrade",
    trecho + "\nreturn {executar: choquesDosCanhoes, avisar: avisarChoquesNoAr};");
  let tentativas = 0, grades = 0;
  return { ...f(blocos.dentroDoPoligono, fisica.RAIO, fisica.ELEVACAO_DO_CANHAO, pronta => {
    if (pronta) grades++; else tentativas++;
  }), get tentativas() { return tentativas; }, get grades() { return grades; } };
}
const ret = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
function sintetica(n, p, perfil = "espalhado") {
  const canhoes = Array.from({ length: n }, (_, i) => {
    const y = perfil === "separados" ? i * 500 : (i % 3) * 7, x = 256 + (i % 2) * 5;
    return { bloco: i + 1, gatilho: [x, y, x, y + 56], de: [x, y + 28],
      dir: [1, 0], altura: 120, area: { perto: 180, longe: 440, lado: 60 } };
  });
  const pisos = Array.from({ length: p }, (_, i) => {
    if (perfil === "cheio") return ret(0, -200, 1400, 500);
    if (i !== p - 1) return ret(600 + (i % 12) * 380, 500 + Math.floor(i / 12) * 440, 180, 80);
    if (perfil === "gigante") return ret(-1e8, -1e8, 2e8, 2e8);
    if (perfil === "amplo") return ret(-1024, -1024, 2048, 1100);
    if (perfil === "borda") return ret(-256, 0, 256, 60);
    return ret(496, 5, 300, 90);
  });
  if (perfil === "borda") for (const c of canhoes) {
    c.gatilho = [-256, 0, -256, 0]; c.de = [-256, 0];
  }
  return { canhoes, pisos };
}
function medir(f, pista, repeticoes) {
  const inicio = performance.now();
  for (let i = 0; i < repeticoes; i++) f.executar(pista);
  return (performance.now() - inicio) / repeticoes;
}
const mediana = xs => {
  const s = [...xs].sort((a, b) => a - b);
  return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2;
};
function parear(fs, pista, rodadas, repeticoes) {
  for (const f of fs) medir(f, pista, repeticoes);
  const amostras = [];
  for (let i = 0; i < rodadas; i++) {
    const ordem = i % 2 ? [2, 1, 0] : [0, 1, 2], ms = [];
    for (const j of ordem) ms[j] = medir(fs[j], pista, repeticoes);
    amostras.push(ms);
  }
  const controles = amostras.map(([a, aa]) => (a + aa) / 2);
  const ruido = amostras.map(([a, aa], i) => 100 * Math.abs(a - aa) / controles[i]);
  return { base: mediana(controles), candidata: mediana(amostras.map(ms => ms[2])),
    ganho: mediana(amostras.map((ms, i) => 100 * (1 - ms[2] / controles[i]))),
    aa: mediana(ruido), aaMax: Math.max(...ruido), amostras };
}
const log = o => console.log(JSON.stringify(o));
for (const [a, b] of [["a", "b"], ["c", "d"]]) {
  const B = await importar(a, "blocos.js"), F = await importar(a, "fisica.js");
  const base = () => compilar(B, F, fonte(a));
  const tc = modo === "limiar" ? fonte(b).replace(regexGuarda, "indexarPisos = canhoes.length >= 2 && pisos.length >= 1") : fonte(b);
  const candidata = () => compilar(B, F, tc);
  const montar = def => {
    const an = B.montarPista(def, {quantas: 1000});
    assert(an.pista, def.nome);
    return an.pista;
  };
  const ler = (dir, nome) => montar(JSON.parse(readFileSync(join(ref, dir, nome + ".json"))));
  if (modo === "limiar") {
    assert.equal(a, "a");
    for (const n of [2, 4, 8, 16]) for (const p of [8, 24, 48, 100]) {
      log({n, p, perfil:"espalhado", ...parear([base(), base(), candidata()], sintetica(n, p), 7, n < 16 ? 7 : 3)});
    }
    for (const [n, p] of [[2, 100], [4, 48], [8, 48], [16, 48]]) {
      log({n, p, perfil:"cheio", ...parear([base(), base(), candidata()], sintetica(n, p, "cheio"), 7, 5)});
    }
    break;
  }
  if (modo === "ganho") {
    for (const [dir, nome] of [["pistas-teste", "canhoes-cruzados"], ["pistas-estresse", "canhoes-16"], ["pistas-estresse", "canhoes-198"]]) {
      const pista = ler(dir, nome);
      log({a, b, nome, n:pista.canhoes.length, p:pista.pisos.length,
        ...parear([base(), base(), candidata()], pista, 7, pista.canhoes.length > 100 ? 1 : 12)});
    }
    continue;
  }

  const f = base(), g = candidata();
  function comparar(nome, pista, esperado, detalhe, fallback = false) {
    const antes = g.tentativas, prontasAntes = g.grades;
    const original = {pista, avisos: [{texto: "Aviso anterior"}]};
    const modificada = {pista, avisos: [{texto: "Aviso anterior"}]};
    f.avisar(original); g.avisar(modificada);
    // deepStrictEqual usa Object.is nos números, preservando o sinal do zero.
    assert.deepStrictEqual(modificada.avisos, original.avisos, nome);
    assert.deepStrictEqual(modificada.choques, original.choques, nome);
    const tentativas = g.tentativas - antes, grades = g.grades - prontasAntes;
    if (esperado !== undefined) {
      assert.equal(tentativas, +esperado, nome);
      assert.equal(grades, +(esperado && !fallback), nome);
    }
    if (detalhe) detalhe(original.choques);
    log({a, b, nome, choques: original.choques.length, canhoes:pista.canhoes.length, pisos:pista.pisos.length, tentativas, grades});
  }
  const {decodificar} = await importar(a, "codigo.js");
  for (const [id, def] of Object.entries(B.PISTAS_OFICIAIS)) comparar(id, montar(def));
  for (const dir of ["pistas-teste", "pistas-estresse"]) for (const nome of readdirSync(join(ref, dir)).sort()) {
    if (nome.endsWith(".json")) comparar(dir + "/" + nome, ler(dir, nome.slice(0, -5)));
    if (nome.endsWith(".txt")) comparar(dir + "/" + nome, montar(decodificar(readFileSync(join(ref, dir, nome), "utf8"))));
  }
  const [minC, minP] = fonte(b).match(regexGuarda).slice(1).map(Number);
  for (const n of new Set([0, 1, 2, minC - 1, minC, minC + 1, 24])) for (const p of [minP - 1, minP, minP + 1]) {
    comparar(`sintetica-${n}-${p}`, sintetica(n, p), n >= minC && p >= minP);
  }
  comparar("caixas-inclusive-bordas", sintetica(minC, minP, "borda"), true,
    choques => assert(choques.some(c => c.pontos.some(([x, y]) => Object.is(x, -256) && Object.is(y, 0)))));
  comparar("piso-amplo-de-varias-celulas", sintetica(minC, minP, "amplo"), true);
  comparar("piso-gigante-fallback", sintetica(minC, minP, "gigante"), true, undefined, true);
  comparar("voos-sem-choque", sintetica(minC, minP, "separados"), false);
  for (const [nome, piso, depois] of [
    ["borda-esquerda-e-inferior", ret(-256, 0, 256, 60), "continuam"],
    ["borda-direita", ret(-512, -60, 256, 120), "caem da pista"],
    ["borda-superior", ret(-300, -60, 100, 60), "caem da pista"],
  ]) {
    const pista = sintetica(minC, minP, "borda");
    pista.pisos[pista.pisos.length - 1] = piso;
    for (const canhao of pista.canhoes) canhao.area = {perto: 0, longe: 0, lado: 0};
    comparar(nome, pista, true, choques => {
      assert(choques.length);
      for (const q of choques) {
        assert.equal(q.depois, depois);
        assert.deepStrictEqual(q.pontos, [[-256, 0]]);
      }
    });
  }
}
