import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {writeFileSync} from "node:fs";

const t = process.argv[2];
const {B, defs, ler} = await import(t + "/comum.mjs");
await import(t + "/gerar.mjs");
const {pistas} = await import(t + "/pistas.mjs");
for (const p of pistas(B).slice(1)) defs[p.nome] = {...p, jogo: "2.96"};

// Só na cópia de teste, escolha uma ordem por chamada, inclusive sem Ligação.
async function abrir(id) {
  const ponto = "const modosDaOrdem = (blocos) =>";
  const original = ler(id, "codigo");
  assert.equal(original.split(ponto).length, 2);
  const fonte = original.replace(ponto,
    "export let modo; export function forcar(i) { modo = i; }\n" +
    ponto + " modo != null ? [modo] :");
  const arq = t + "/tmp/modos-" + id + ".mjs";
  writeFileSync(arq, fonte.replaceAll('from "./', 'from "../' + id + '/'));
  return import(arq);
}
const mods = await Promise.all(["base", "pr", "codificar"].map(abrir));
function obter(m, pista, modo) {
  m.forcar(typeof modo === "number" ? modo : null);
  let codigo;
  try {
    codigo = m.codificar(pista, "Bancada", {so: m.modo == null ? modo : "formato9"});
  } catch (e) {
    return {erro: e.message, tipo: e.name};
  }
  return {codigo: Buffer.from(codigo), leitura: Buffer.from(JSON.stringify(m.decodificar(codigo)))};
}
const sha = b => createHash("sha256").update(b).digest("hex");
const modos = [0, 1, 2, 3, "antigo", "curto", "aritmetico"];
const totais = Object.fromEntries(modos.map(m => [m, {aceitas: 0, comLigacao: 0, recusas: 0, bytes: 0}]));
let quatro = 0, comLigacao = 0;
for (const [nome, pista] of Object.entries(defs)) {
  const ligacao = pista.blocos.some(b => b.tipo === "ligacao");
  let aceitos = 0;
  for (const modo of modos) {
    const [a, b, c] = mods.map(m => obter(m, pista, modo));
    assert.deepEqual(b, a, nome + " " + modo);
    assert.deepEqual(c, a, nome + " " + modo);
    const q = totais[modo];
    if (a.erro) q.recusas++;
    else {
      if (typeof modo === "number") aceitos++;
      q.aceitas++;
      q.comLigacao += +ligacao;
      q.bytes += a.codigo.length;
    }
    const dados = a.erro ? a : {bytes: a.codigo.length, codigo: sha(a.codigo), leitura: sha(a.leitura)};
    console.log(JSON.stringify({nome, modo, ligacao, ...dados}));
  }
  if (aceitos === 4) {
    quatro++;
    comLigacao += +ligacao;
  }
}
console.log(JSON.stringify({quatro, comLigacao, totais}));
assert(quatro >= 149 && comLigacao >= 67);
