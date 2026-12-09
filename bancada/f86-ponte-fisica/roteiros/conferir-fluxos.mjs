import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const [pasta, referencias, sha, paginaSha, controles] = process.argv.slice(2);
assert(pasta && referencias && sha && paginaSha);

function ler(diretorio, nome) {
  const arquivo = join(diretorio, nome);
  if (existsSync(arquivo)) return readFileSync(arquivo, "utf8");
  return gunzipSync(readFileSync(arquivo + ".gz")).toString();
}
function jsonl(texto) {
  return texto.trim().split("\n").filter(Boolean).map(linha => JSON.parse(linha));
}
const lerProva = nome => jsonl(ler(pasta, nome));
const chavesF73 = ({ nome, w, h }) => `${nome}:${w}x${h}`;
const conferencias = [];
function conferir(nome, verificar) {
  try {
    const dados = verificar();
    conferencias.push({ nome, passou: true, ...dados });
  } catch (erro) {
    conferencias.push({ nome, passou: false, erro: erro.message });
  }
}

function conferirRaster(ambiente, raster) {
  const rtx = raster === "rtx";
  assert.match(ambiente.renderer, rtx ? /NVIDIA/i : /SwiftShader/i);
  assert.equal(ambiente.canvas, rtx ? "enabled" : "disabled_software");
  assert.equal(ambiente.raster, ambiente.canvas);
  assert.equal(ambiente.memory ?? ambiente.memoryMax ?? ambiente.limite, "4294967296");
}

function conferirR5(raster, dpr) {
  const nome = `r5-${raster}-${dpr}.jsonl`;
  const dados = lerProva(nome);
  const ambiente = dados.find(t => t.tipo === "perfil");
  conferirRaster(ambiente, raster);
  assert(ambiente.base.startsWith("a174470") && ambiente.dpr === dpr);
  const tomadas = dados.filter(t => t.tipo === "prova" || t.tipo === "erro");
  const casos = new Set();
  let quadros = 0;
  for (const t of tomadas) {
    assert.equal(t.tipo, "prova", t.erro);
    assert(t.sha.startsWith(sha) && t.controle && !t.rgba.length && !t.estados.length, t.caso);
    assert(!casos.has(t.caso + ":" + t.worker), "Caso duplicado: " + t.caso);
    casos.add(t.caso + ":" + t.worker);
    assert.equal(t.quadrosB.length, t.quadros);
    for (const [i, hash] of t.quadrosB.entries()) {
      const originais = new Set(t.controles.map(q => q[i]));
      if (originais.size > 1) assert(i === 0 && t.controles.length >= 5, t.caso);
      assert(originais.has(hash), t.caso + ":" + i);
    }
    quadros += t.quadros;
  }
  assert.equal(quadros, 540);
  assert.equal(casos.size, 21);
  return { quadros, casos: casos.size };
}

function abrirReferencia(raster) {
  return new Map(lerProvaReferencia(raster).filter(t => t.tipo === "tomada").map(t => [chavesF73(t.caso), t]));
}
function lerProvaReferencia(raster) {
  return jsonl(ler(referencias, `ref-${raster}.jsonl`));
}
function conferirF73(raster, worker, ref) {
  const linhas = lerProva(`f73-${raster}-${worker}.jsonl`);
  const ambiente = linhas.find(t => t.tipo === "ambiente");
  conferirRaster(ambiente, raster);
  assert(ambiente.candidata.startsWith(sha) && ambiente.base.startsWith("a174470"));
  assert.equal(ref.size, 40);
  const tomadas = linhas.filter(t => !["ambiente", "repeticao"].includes(t.tipo));
  assert.equal(tomadas.length, 40);
  const casos = new Set();
  let quadros = 0;
  for (const t of tomadas) {
    assert.equal(t.tipo, "revalidacao", t.erro);
    const chave = chavesF73(t.caso);
    assert(!casos.has(chave));
    casos.add(chave);
    const original = ref.get(chave);
    assert.deepEqual(t.hashes, original.hashes.v27, chave);
    assert(original.variantesPrimeiro.includes(t.abertura), "Abertura: " + chave + " " + t.abertura);
    quadros += t.hashes.length;
  }
  assert.equal(quadros, 3300);
  return { quadros, aberturas: casos.size };
}

function conferirAberturas(tamanho, dpr, ref) {
  const linhas = lerProva(`abertura-${tamanho}-dpr${dpr}.jsonl`);
  const ambiente = linhas.find(t => t.tipo === "ambiente");
  conferirRaster(ambiente, "rtx");
  assert(ambiente.candidata.startsWith(sha) && ambiente.base.startsWith("a174470"));
  const tomadas = linhas.filter(t => t.tipo === "tomada");
  assert(tomadas.length >= 300);
  const chave = `tudo-caro-normal-${dpr}:${tamanho}`;
  const [hash] = ref.get(chave).variantesPrimeiro;
  assert.equal(ref.get(chave).variantesPrimeiro.length, 1);
  let divergencias = 0;
  for (const t of tomadas) {
    assert.equal(t.id, "candidata");
    assert.equal(chavesF73(t.caso), chave);
    assert.equal(t.caso.dpr, dpr);
    if (t.rgba !== hash) divergencias++;
  }
  assert.equal(divergencias, 0);
  assert.equal(new Set(tomadas.map(t => t.repeticao)).size, tomadas.length);
  return { aberturas: tomadas.length, hash };
}

function conferirPagina(raster) {
  const tomadas = [...lerProva(`iframes-${raster}.jsonl`), ...lerProva(`iframes-${raster}-9.jsonl`)];
  assert.equal(tomadas.length, 64);
  assert(tomadas.every(t => t.ref.startsWith(paginaSha) && t.erros.length === 0));
  for (const tomada of tomadas) conferirRaster(tomada, raster);
  const quadros = tomadas.flatMap(t => t.tomadas);
  assert.equal(quadros.length, 1024);
  assert(quadros.every(t => t.pixels === 0 && t.hashes[0] === t.hashes[1] && t.poseIgual));
  return { quadros: quadros.length, casos: tomadas.length };
}

function conferirEditor(raster) {
  const perfil = raster === "rtx" ? "a" : "b";
  const linhas = lerProva(`editor-f82-${perfil}.jsonl`);
  const ambiente = linhas.find(t => t.tipo === "ambiente");
  conferirRaster(ambiente, raster);
  assert(ambiente.candidata.startsWith(sha) && ambiente.base.startsWith("a174470"));
  const tomadas = linhas.filter(t => t.tipo !== "ambiente");
  assert.equal(tomadas.length, 8);
  const fases = {};
  for (const t of tomadas) {
    assert.equal(t.tipo, "imagem", t.erro);
    assert.equal(t.candidato.length, 162);
    assert(t.controles.length >= 2 && !t.diffs.length);
    for (const [i, quadro] of t.candidato.entries()) {
      const originais = new Set(t.controles.map(q => JSON.stringify(q[i])));
      if (originais.size > 1) {
        assert.equal(quadro.fase, "testar-carregando-simples");
        assert(t.controles.length >= 5);
      }
      assert(originais.has(JSON.stringify(quadro)));
      fases[quadro.fase] = (fases[quadro.fase] ?? 0) + 1;
    }
  }
  return { quadros: 1296, fases };
}


function conferirExtra(raster, worker, custo) {
  const linhas = lerProva(`extra-${raster}-${worker}-${custo}.jsonl`);
  const ambiente = linhas.find(t => t.tipo === "ambiente");
  conferirRaster(ambiente, raster);
  assert(ambiente.candidata.startsWith(sha) && ambiente.base.startsWith("a174470"));
  const tomadas = linhas.filter(t => !["ambiente", "repeticao"].includes(t.tipo));
  assert.equal(tomadas.length, 4);
  const casos = new Set();
  const ref = new Map(jsonl(ler(controles, "extra-" + raster + "-w0-" + custo + ".jsonl")).filter(t => t.tipo === "tomada").map(t => [chavesF73(t.caso), t]));
  let quadros = 0;
  for (const t of tomadas) {
    assert(["tomada", "revalidacao"].includes(t.tipo), t.erro);
    assert.equal(t.custo, custo);
    assert.equal(t.quadros, 93);
    assert.equal(t.cortes.length, 6);
    assert.equal(new Set(t.cortes.map(c => c.id)).size, 6);
    if (t.tipo === "tomada") {
      assert(t.variantesPrimeiro.includes(t.candidata.primeira));
      assert(t.aa.every(a => !a.rgba.length && !a.estados.length && a.aberturaIgual));
      assert(!t.candidata.rgba.length && !t.candidata.estados.length);
      assert.deepEqual(t.hashes.candidata, t.hashes.v27);
    } else {
      const original = ref.get(chavesF73(t.caso));
      assert(t.aberturaIgual && original.variantesPrimeiro.includes(t.abertura));
      assert(!t.rgba.length && !t.fisica.length);
      assert.deepEqual(t.hashes, original.hashes.v27);
      assert.deepEqual(t.cortes, original.cortes);
    }
    const fases = Object.groupBy(t.fases, ([fase]) => fase);
    assert.equal(fases.porteira.length, 3);
    for (const camera of ["seguindo", "parada"]) {
      assert.equal(fases[camera + "/antes"].length, 3);
      assert.equal(fases[camera + "/queda"].length, 15);
      for (const parte of ["início", "meio", "fim"]) {
        assert.equal(fases[camera + "/tremor/" + parte].length, 9);
      }
    }
    casos.add(t.caso.pista + ":" + t.caso.dpr);
    quadros += t.quadros;
  }
  assert.deepEqual([...casos].sort(), ["cima4:1", "cima4:2", "tudo-caro:1", "tudo-caro:2"]);
  return { casos: casos.size, quadros, aberturas: casos.size, cortes: casos.size * 6 };
}

conferir("fisica", () => {
  const linhas = ler(pasta, "fisica.log").trim().split("\n");
  const casos = linhas.filter(linha => linha.startsWith("IGUAL "));
  assert.equal(casos.length, 44);
  assert.equal(new Set(casos.map(linha => linha.split(" assinatura ")[0])).size, 44);
  assert.equal(linhas.filter(linha => linha === "OK: tudo idêntico ao original").length, 5);
  return { casos: casos.length };
});
for (const raster of ["b", "rtx"]) {
  const ref = abrirReferencia(raster);
  conferir(`editor-${raster}`, () => conferirEditor(raster));
  for (const dpr of [1, 2]) conferir(`r5-${raster}-${dpr}`, () => conferirR5(raster, dpr));
  for (const worker of ["w0", "w1"]) conferir(`f73-${raster}-${worker}`, () => conferirF73(raster, worker, ref));
  conferir(`pagina-${raster}`, () => conferirPagina(raster));
  for (const worker of ["w0", "w1"]) for (const custo of [2, 9]) {
    conferir(`extra-${raster}-${worker}-${custo}`, () => conferirExtra(raster, worker, custo));
  }
}

for (const item of conferencias) console.log(JSON.stringify(item));
if (conferencias.some(item => !item.passou)) process.exitCode = 1;
