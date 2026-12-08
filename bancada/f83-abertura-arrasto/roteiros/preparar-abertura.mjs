import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const pasta = process.argv[2];
let fonte = readFileSync(join(pasta, "editor-f81.mjs"), "utf8");
function trocar(alvo, novo) {
  assert(fonte.includes(alvo), alvo);
  fonte = fonte.replace(alvo, novo);
}

trocar('const base = process.env.F81_BASE ?? "9bd8c4e"',
       'const base = process.env.F81_BASE ?? "0e88584"');
trocar('const flags = gpu', `// Retira as leituras de objetos Git da janela cronometrada. O navegador ainda abre um contexto frio.
for (const lado of ["base", "candidata"]) {
  for (const modulo of ["rapier2d-compat-0.14.0.es.js", "teste-no-worker.js", "teste-worker.js"]) {
    const resposta = await fetch(origem + "/" + lado + "/" + modulo);
    assert(resposta.ok, modulo);
    await resposta.arrayBuffer();
  }
}
const flags = gpu`);
trocar('if (arquivo === "editor.js") fonte +=', `if (arquivo === "externo.js") {
          const marcador = 'desenharBandeirasDoTeste(SIM_VAZIO, dpr);';
          assert(fonte.includes(marcador));
          fonte = fonte.replace(marcador, marcador + ' window.f83PrimeiroSimples?.();');
        }
        if (arquivo === "editor.js") fonte +=`);
const inicio = fonte.indexOf("async function medir(");
const fim = fonte.indexOf("async function tomada(", inicio);
assert(inicio > 0 && fim > inicio);
fonte = fonte.slice(0, inicio) + `
async function medir({ worker, visual }) {
  const $ = id => document.getElementById(id);
  const teste = window.testeDoEditor;
  const agora = () => performance.now();
  let primeiro, apresentado, emCarregamento;
  const observar = () => {
    if (primeiro !== undefined || teste.modo !== visual) return;
    if (visual === "3d" && (!teste.sim || !teste.desenho)) return;
    primeiro = agora();
    emCarregamento = !teste.sim;
    // O próximo RAF delimita a oportunidade de apresentar o quadro inteiro.
    requestAnimationFrame(() => { apresentado = agora(); });
  };
  window.f83PrimeiroSimples = observar;
  window.f69.quadro = observar;
  $("teste-quantas").value = 1000;
  const inicio = agora();
  $("ed-testar").click();
  if ($("teste-externo").hidden) throw Error("O clique não abriu o Testar");
  if (visual === "3d") document.querySelector('[data-modo="3d"]').click();
  while (apresentado === undefined || !teste.sim) {
    if (teste.erro || agora() - inicio > 90000) throw Error($("teste-situacao").textContent || "A abertura expirou");
    await new Promise(resolve => setTimeout(resolve, 5));
  }
  if (!!teste.motor !== worker || teste.def.blocos.length !== 200 ||
      teste.sim.bolinhas.length !== 1000 || teste.modo !== visual) {
    throw Error("Modo, pista, bolinhas ou Worker inesperados");
  }
  return { primeiro: primeiro - inicio, apresentado: apresentado - inicio, emCarregamento };
}

` + fonte.slice(fim);
trocar('for (const custo of pixels ? [2, 9] : [null]) {',
       'for (const custo of pixels ? [2, 9] : [null]) for (const visual of ["simples", "3d"]) {');
trocar(' + "-" + custo;', ' + "-" + visual;');
trocar('const caso = { nome, w, h, dpr, worker, custo };',
       'const caso = { nome, w, h, dpr, worker, custo, visual };');
writeFileSync(join(pasta, "abertura-f83.mjs"), fonte);
