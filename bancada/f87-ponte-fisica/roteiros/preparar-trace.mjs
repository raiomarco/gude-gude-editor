import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
const raiz = process.argv[2];
function editar(nome, fn) {
  const arquivo = path.join(raiz, nome);
  fs.writeFileSync(arquivo, fn(fs.readFileSync(arquivo, "utf8")));
}
function trocar(s, antes, depois) {
  assert(s.includes(antes), "Marcador ausente: " + antes);
  return s.replace(antes, depois);
}
editar("medir.mjs", s => {
  s = trocar(s, 'const base = process.env.F79_BASE', 'const amostrar = process.env.F87_TRACE === "1";\nconst base = process.env.F79_BASE');
  s = trocar(s, '"teste-worker.js", "bolinhas.js"].includes', '"teste-worker.js", "bolinhas.js", "fisica.js"].includes');
  s = trocar(s, "corpo.toString(), modo, sonda", 'corpo.toString(), amostrar ? "perfil" : modo, sonda');
  s = trocar(s, "async function emPagina(browser, id, caso, medir)", "async function emPagina(browser, id, caso, medir, par)");
  s = trocar(s, 'if (modo === "perfil") {\n      completo', 'if (amostrar || modo === "perfil") {\n      completo');
  s = trocar(s, 'perfil: modo === "perfil",', 'perfil: amostrar || modo === "perfil",');
  s = trocar(s, '`trace-${perfil}-${caso.nome}.json`', '`trace-${perfil}-${caso.nome}-${par}-${id}.json`');
  return trocar(s, '...await emPagina(browser, id, caso, janela)', '...await emPagina(browser, id, caso, janela, par)');
});
editar("instrumentar.mjs", s => {
  s = trocar(s, '    texto = texto.replace(/(\\s+)(desenharQuadro', `    if (!texto.includes("function pintarQuadroDoTeste")) {
      texto = texto.replace("desenharQuadro(teste.desenho, ctx, teste.cam,",
        "desenharQuadro(teste.desenho, ctx, window.f69.acompanhar ? (window.f69.camaraFinal = window.f69.camera(sim, teste.cam, agora)) : teste.cam,");
    }
    texto = texto.replace(/(\\s+)(desenharQuadro`);
  s = trocar(s, '    if (modo === "perfil") {\n      texto = antes(texto, "const { sim', `    if (modo === "perfil") {
      texto = texto.replace("if (sim.largou || !noCheckpoint()) passo(sim);", \`if (sim.largou || !noCheckpoint()) {
        console.timeStamp("f87-passoI:" + (sim.passos + 1));
        passo(sim);
        console.timeStamp("f87-passoF:" + sim.passos);
      }\`);
      texto = texto.replace("if (performance.now() - inicio > 25) { teste.acumulado = 0; break; }",
        'if (performance.now() - inicio > 25) { console.timeStamp("f87-limite:" + sim.passos); teste.acumulado = 0; break; }');
      texto = texto.replace(/(desenharQuadro\\(teste.desenho, ctx, .*?\\);)/, 'console.timeStamp("f87-desenhoI"); $1 console.timeStamp("f87-desenhoF");');
      texto = antes(texto, "const { sim`);
  s = trocar(s, '  } else if (arquivo === "desenho.js") {', `  } else if (arquivo === "fisica.js" && modo === "perfil") {
    texto = texto.replace(/^(  mundo.physicsPipeline.step\\([\\s\\S]*?;)/m,
      '  console.timeStamp("f87-motorI");\\n$1\\n  console.timeStamp("f87-motorF");');
    texto = texto.replace(/^(  if \\(PAS_RAPIDAS.ligado .*varrerPasRapidas\\(.*?\\);)/m,
      '  console.timeStamp("f87-pasI");\\n$1\\n  console.timeStamp("f87-pasF");');
  } else if (arquivo === "desenho.js") {`);
  return s;
});
editar("pagina.mjs", s => {
  s = trocar(s, '    const fim = nativo();', '    if (perfil) console.timeStamp("f87-quadro:" + quadros.length + ":" + sim.passos);\n    const fim = nativo();');
  return trocar(s, '        f69.F.derrubarBlocos(sim, ids);', `        if (perfil) console.timeStamp("f87-corteI:" + id + ":" + sim.passos);
        f69.F.derrubarBlocos(sim, ids);
        if (perfil) console.timeStamp("f87-corteF:" + id + ":" + sim.passos);`);
});
