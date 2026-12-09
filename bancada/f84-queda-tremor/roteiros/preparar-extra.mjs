import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [pasta] = process.argv.slice(2);
function gerar(origem, destino, trocas) {
  let texto = readFileSync(join(pasta, origem), "utf8");
  for (const [antes, depois] of trocas) {
    assert(texto.includes(antes), `${origem}: ${antes}`);
    texto = texto.replace(antes, () => depois);
  }
  writeFileSync(join(pasta, destino), texto);
}

const roteiro = `  if (!queda) throw Error("A prova de tremor exige cortes");
  for (let i = 0; i < 3; i++) await quadro("porteira", 70);
  $$("teste-largar").click();
  await esperar(() => teste.sim.largou);
  teste.ultimo = performance.now();
  teste.pausado = false;

  const centros = new Map();
  for (const [i, piso] of teste.pista.pisos.entries()) {
    const id = teste.pista.blocoDoPiso[i];
    if (centros.has(id)) continue;
    centros.set(id, {
      x: piso.reduce((s, p) => s + p[0], 0) / piso.length,
      y: piso.reduce((s, p) => s + p[1], 0) / piso.length,
    });
  }
  const alvos = f69.cortes.map(t => t.id).filter(id => centros.has(id));
  if (new Set(alvos).size < 6) throw Error("São necessários seis blocos com piso");
  const cameraDaCorrida = f69.camera;
  for (const segue of [true, false]) {
    f69.acompanhar = segue;
    const fase = segue ? "seguindo" : "parada";
    for (let i = 0; i < 3; i++) {
      f69.camera = cameraDaCorrida;
      await quadro(fase + "/antes", 16.6667);
      const { x, y } = f69.camaraFinal ?? teste.cam;
      const distancia = id => Math.hypot(centros.get(id).x - x, centros.get(id).y - y);
      const [id] = segue
        ? alvos.filter(id => !teste.sim.blocosCaidos?.has(id)).sort((a, b) => distancia(a) - distancia(b))
        : alvos.filter(id => !teste.sim.blocosCaidos?.has(id));
      const c = centros.get(id);
      if (segue) {
        const vivas = teste.sim.bolinhas.filter(b => b.viva && !b.voo && !b.tubo);
        const moveis = vivas.filter(b => b.x !== b.ax || b.y !== b.ay);
        const [alvo] = (moveis.length ? moveis : vivas).sort((a, b) =>
          Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y));
        if (!alvo) throw Error("Nenhuma bolinha para a câmera seguir");
        const origem = { x: alvo.x, y: alvo.y };
        const limitar = (valor, margem) => Math.max(-margem, Math.min(margem, valor));
        f69.camera = (sim, cam, agora) => {
          const b = sim.bolinhas[alvo.id];
          const zoom = .49 + .12 * Math.sin(agora / 470);
          return {
            x: c.x + 2.4375 + limitar(b.x - origem.x, innerWidth * .35 / zoom),
            y: c.y - 1.0625 + limitar(b.y - origem.y, innerHeight * .35 / zoom),
            zoom,
          };
        };
      } else {
        f69.camaraFinal = null;
        Object.assign(teste.cam, { x: c.x + 2.4375, y: c.y - 1.0625, zoom: [.49, .76, 1.15][i] });
      }
      for (const [estagio, forca] of [["início", .085], ["meio", .50], ["fim", .985]]) {
        for (let j = 0; j < 3; j++) {
          f69.tremendo = [{ id, forca: forca + j * .005, h: (i + Number(segue)) * .618 }];
          await quadro(fase + "/tremor/" + estagio, 16.6667);
          const { cam } = quadros.at(-1), c = centros.get(id);
          const naTela = Math.abs(cam.x - c.x) * cam.zoom < innerWidth / 2 &&
            Math.abs(cam.y - c.y) * cam.zoom < innerHeight / 2;
          if (!naTela) throw Error("O centro do piso do bloco tremendo ficou fora da tela: " + fase + "/" + id);
        }
      }
      f69.tremendo = [];
      await cortar(id);
      for (let j = 0; j < 5; j++) await quadro(fase + "/queda", 33.3333);
    }
  }
  if (cortes.length !== 6 || new Set(cortes.map(t => t.id)).size !== 6) throw Error("Cortes perdidos");
`;

const original = readFileSync(join(pasta, "pagina.mjs"), "utf8");
const inicio = original.indexOf('  for (let i = 0; i < 3; i++) await quadro("porteira"');
const fim = original.indexOf("  return { quadros, cortes, abertura:", inicio);
assert(inicio > 0 && fim > inicio);
gerar("pagina.mjs", "pagina-extra.mjs", [
  [".sort((a, b) => distancia(a) - distancia(b)).slice(0, 6)", ".sort((a, b) => distancia(a) - distancia(b))"],
  ["f69.gastoDosLadrilhos = quadros.length % 16 < 8 ? 2 : 9;", "f69.gastoDosLadrilhos = dtF84;"],
  ["corteOcupado, dt, capturar })", "corteOcupado, dt, capturar, dtF84 })"],
  ["    quadros.push({ fase, ...retrato,", "    quadros.push({ fase, tremendo: f69.tremendo ?? [], custo: f69.gastoDosLadrilhos, ...retrato,"],
  [original.slice(inicio, fim), roteiro],
]);
gerar("medir-paralelo.mjs", "medir-extra.mjs", [
  ['from "./pagina.mjs"', 'from "./pagina-extra.mjs"'],
  ["capturar: process.env.F73_CAPTURAR", "dtF84: Number(process.env.F84_CUSTO), capturar: process.env.F73_CAPTURAR"],
  ["variantesPrimeiro: [...variantesPrimeiro], aa,", "variantesPrimeiro: [...variantesPrimeiro], custo: Number(process.env.F84_CUSTO), fases: alvo.quadros.map(q => [q.fase, q.tremendo, q.cam]), aa,"],
  ['emitir({ tipo: "revalidacao", caso, quadros: hashes.length, abertura: alvo.abertura, aberturaIgual, rgba, fisica, hashes });',
    'emitir({ tipo: "revalidacao", caso, quadros: hashes.length, abertura: alvo.abertura, aberturaIgual, rgba, fisica, hashes, custo: Number(process.env.F84_CUSTO), cortes: alvo.cortes, fases: alvo.quadros.map(q => [q.fase, q.tremendo, q.cam]), contagem: alvo.contagem });'],
]);

// Contagem opcional em uma rodada de diagnóstico, fora dos tempos pareados.
const medirExtra = join(pasta, "medir-extra.mjs");
const paginaExtra = join(pasta, "pagina-extra.mjs");
const codigoMedir = readFileSync(medirExtra, "utf8");
const gancho = '          if (arquivo === "desenho.js" && process.env.F73_OMITIR_CANHAO) {';
assert(codigoMedir.includes(gancho));
writeFileSync(medirExtra, codigoMedir.replace(gancho, `          if (id === "candidata" && arquivo === "desenho.js" && process.env.F84_CONTAGEM) {
            const contador = (ponto, nome) => {
              assert(corpo.includes(ponto), nome);
              const contar = '(window.f84Contagem ??= {}).' + nome +
                ' = (window.f84Contagem.' + nome + ' ?? 0) + 1;';
              corpo = corpo.replace(ponto, contar + "\\n" + ponto);
            };
            if (process.env.F84_CONTAGEM === "rampa") {
              contador("comporRampa(ctx, cache.canvas);", "reusos");
              contador("if (cache) cache.rampa = { piso: cache.piso, indices };", "pinturas");
            }
            if (process.env.F84_CONTAGEM === "sombra-precisa") {
              contador("const eixo = (origem, tamanho, pixels, inicio, fim) => {", "tentativas");
              const trecho = "else ctx.drawImage(canvas, x, y, largura, altura, dx, dy, dw, dh);";
              assert(corpo.includes(trecho));
              corpo = corpo.replace(trecho, 'else { (window.f84Contagem ??= {}).recortes = (window.f84Contagem.recortes ?? 0) + 1; ctx.drawImage(canvas, x, y, largura, altura, dx, dy, dw, dh); }');
            }
          }
${gancho}`)
  .replace("candidata: cand, cortes: alvo.cortes,", "candidata: cand, cortes: alvo.cortes, contagem: alvo.contagem,"));
const codigoPagina = readFileSync(paginaExtra, "utf8");
const retorno = "return { quadros, cortes, abertura: f69.rgbaAbertura, captura, canhao };";
assert(codigoPagina.includes(retorno));
writeFileSync(paginaExtra, codigoPagina.replace(retorno,
  "return { quadros, cortes, abertura: f69.rgbaAbertura, captura, canhao, contagem: window.f84Contagem };"));
