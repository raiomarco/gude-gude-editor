import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { definicaoDaPista } from "../pista.mjs";

const [raiz, ...ramos] = process.argv.slice(2);
const ler = f => readFileSync(f, "utf8");
const base = await import(raiz + "/base/codigo.js");
const blocos = await import(raiz + "/base/blocos.js");
const ids = new Set(Object.keys(blocos.PISTAS_OFICIAIS));
for (const dir of ["pistas-teste", "pistas-estresse"]) {
  for (const f of readdirSync("bancada/" + dir)) if (f.endsWith(".json")) ids.add(f.slice(0, -5));
}
for (const f of readdirSync("bancada").filter(f => /^referencia-d0b95ec/.test(f))) {
  const ref = JSON.parse(ler("bancada/" + f));
  if (Array.isArray(ref.casos)) for (const c of ref.casos) ids.add(c.pista);
}
for (const id of ["arena-batalha", "leitura-retida", "leitura-solo"]) ids.add(id);
const pistas = [...ids].map(id => definicaoDaPista(blocos, id));
for (const dir of ["pistas-teste", "pistas-estresse"]) {
  for (const f of readdirSync("bancada/" + dir)) {
    if (f.endsWith(".txt")) pistas.push(base.decodificar(ler("bancada/" + dir + "/" + f)));
  }
}
console.log({ ids: [...ids], pistas: pistas.length });
const modelo = { ...definicaoDaPista(blocos, "bumper-e-caixa"), tema: "classico", jogo: "2.97" };
const bloco = blocos.blocoNovo;
const extras = [
  [bloco("reta", 1, -16000), bloco("reta", 2, 16000)],
  Array.from({ length: 201 }, (_, i) => bloco("reta", i)),
  [bloco("canhao", 1), bloco("canhao", 2, 25, 15, 15)],
  [bloco("reta", 1), bloco("curva", 2, 9000), bloco("reta", 3, 1400)],
  [bloco("reta", 1), bloco("reta", "1"), bloco("reta", 1)],
  [], [bloco("reta", 1, 9999999)], [{ tipo: "desconhecido" }]
].map(blocos => ({ ...modelo, blocos }));
assert(blocos.montarPista(extras[2]).erros.some(e => e.cruza));
let s = 140297;
const sorteio = n => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) % n;
const tipos = Object.keys(blocos.BLOCOS);
const fixos = tipos.filter(t => !blocos.BLOCOS[t].solto);
const sinteticas = Array.from({ length: 500 }, (_, i) => {
  const menu = i % 3 ? tipos : fixos;
  const lista = Array.from({ length: 1 + sorteio(18) }, (_, j) => {
    const b = bloco(menu[sorteio(menu.length)], j + 1, sorteio(6001) - 3000, sorteio(6001) - 3000, sorteio(24) * 15);
    if (i % 7 === 0) delete b.params.giro;
    if (i % 11 === 0) b.x += 0.001;
    if (i % 13 === 0) b.id = j % 2;
    return b;
  });
  return { ...modelo, nome: "Teste " + i, jogo: i % 2 ? "2.9" : "2.97", blocos: lista };
});

function resultado(f) {
  try { return { valor: f() }; }
  catch (e) { return { erro: e.constructor.name, mensagem: e.message }; }
}
// Executa o trecho de produção sem a inicialização da página e conta as chamadas frias.
function janela(dir, codigo, chaveDaMontagem) {
  const fonte = ler(dir + "/externo.js").split("// ---------- Gerar código ----------")[1].split('$("codigo-copiar")')[0];
  const campo = { select() {} };
  let frias = 0;
  const gerar = Function("$", "codificar", "ErroDeCodigo", "chaveDaMontagem", fonte + "\nreturn gerarCodigo;")(
    () => campo, (...args) => { frias++; return codigo.codificar(...args); }, codigo.ErroDeCodigo, chaveDaMontagem);
  return (p, autor, acerto) => {
    const antes = frias;
    const original = resultado(() => base.codificar(structuredClone(p), autor));
    const erro = gerar(p, autor);
    const esperado = original.erro === "ErroDeCodigo" ? original.mensagem : original.erro ? "Não consegui gerar o código." : null;
    assert.equal(erro, esperado);
    if (!erro) assert.equal(campo.value, original.valor);
    if (acerto !== undefined) assert.equal(frias - antes, acerto ? 0 : 1);
    return frias === antes;
  };
}
for (const ramo of ramos) {
  const dir = raiz + "/" + ramo;
  const codigo = await import(dir + "/codigo.js");
  const { chaveDaMontagem } = await import(dir + "/blocos.js");
  const gerar = chaveDaMontagem && janela(dir, codigo, chaveDaMontagem);
  const n = { ramo, textos: 0, erros: 0, leituras: 0, recusas: 0, geracoes: 0, acertos: 0 };
  function conferir(p, autor, acerto) {
    n.geracoes++;
    if (gerar(p, autor, acerto)) n.acertos++;
  }
  function comparar(p, autor) {
    for (const so of [undefined, "antigo", "curto", "aritmetico", "formato9"]) {
      const esperado = resultado(() => base.codificar(structuredClone(p), autor, { so }));
      const atual = resultado(() => codigo.codificar(structuredClone(p), autor, { so }));
      assert.deepStrictEqual(atual, esperado, ramo + " " + p.nome + " " + so);
      if (esperado.erro) { n.erros++; continue; }
      n.textos++;
      const leitura = resultado(() => base.lerPista(esperado.valor).pista);
      assert.deepStrictEqual(resultado(() => codigo.lerPista(atual.valor).pista), leitura);
      if (leitura.erro) n.recusas++; else n.leituras++;
    }
    if (gerar) { conferir(p, autor); conferir(p, autor); }
  }
  for (const p of [...pistas, ...extras]) {
    comparar(p, "Bancada");
    comparar({ ...p, nome: "  Pista de João  " }, "Érica 42");
    comparar({ ...p, nome: "" }, "Ana");
    comparar(p, "X".repeat(26));
  }
  for (const [i, p] of sinteticas.entries()) comparar(p, i % 2 ? "Léo" : "Bia");
  if (gerar) {
    const p = structuredClone(modelo);
    const gerarAqui = (acerto, autor = "Ana") => conferir(p, autor, acerto);
    gerarAqui(false); gerarAqui(true);
    for (const mudar of [
      () => p.blocos[1].x++, () => p.nome += " 2", () => p.tema = "neon", () => p.jogo = "2.9",
      () => p.blocos[1].id = "2", () => p.blocos[1].params.giro = 45, () => p.blocos.reverse(),
      () => p.blocos[1].params.comprimento = 700, () => p.blocos[1].params.giro = null
    ]) {
      const antes = structuredClone(p);
      mudar(); gerarAqui(false); gerarAqui(true);
      Object.assign(p, antes); gerarAqui(false); gerarAqui(true);
    }
    gerarAqui(false, "Bia"); gerarAqui(true, "Bia");
    gerarAqui(false, ""); gerarAqui(false, ""); gerarAqui(true, "Bia");
    for (const valor of [-0, NaN, Infinity, undefined, null, "abc", 0]) {
      p.blocos[1].params.giro = valor;
      gerarAqui(false); gerarAqui(chaveDaMontagem(p) !== null);
    }
  }
  console.log(JSON.stringify(n));
}
