// P181: orquestrador de todas as provas em Node no surge.
// Regras de máquina cumpridas à risca:
//  - No máximo 4 processos ao mesmo tempo (unidades com 2 filhos contam peso 2).
//  - Cada processo roda em systemd-run --user --slice=app-carga.slice --scope -q.
//  - Nunca lança nada novo com load1 > 60 (espera até baixar).
//  - Cada unidade grava no seu próprio arquivo em dados-medida/partes/<id>.json.
//  - Retomável: unidades já gravadas com status finalizado são puladas.
// uso (na raiz do repo): node bancada/p181/orquestrar.mjs [grupos...]   (sem args = todos)
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(aqui, "../..");
const TMP = "/tmp/gude-p181";
const NOVA_SHA = "d9377623";
const JUNTA_SHA = "a069e373";
const PARTES = path.join(aqui, "dados-medida", "partes");
const MAX_VAGAS = 4;
const MAX_LOAD1 = 60;

mkdirSync(PARTES, { recursive: true });

const PISTAS_22 = readFileSync(path.join(aqui, "f143b", "pistas.txt"), "utf8").trim().split(/\s+/);
const F147_PEQUENAS = ["cima1", "cima2", "cima3", "canhoes-4", "canhoes-8", "canhoes-16", "apocalipse", "botao-e-porta", "bumper-e-caixa", "canhoes-cruzados", "funil-com-pinos", "pecas-v25", "portal-e-encontro"];
const F147_GRANDES = ["tudo-caro", "cima4", "canhoes-198"];
const TECLA_PEQUENAS = ["cima1", "cima2", "cima3", "pecas-v25", "botao-e-porta", "portal-e-encontro", "bumper-e-caixa", "canhoes-cruzados", "apocalipse", "canhoes-8"];
const TECLA_GRANDES = ["tudo-caro", "canhoes-198"];
const CORRIDAS_10 = ["cima1", "cima2", "cima3", "botao-e-porta", "portal-e-encontro", "canhoes-8", "canhoes-cruzados", "apocalipse", "pecas-v25", "tudo-caro"];

function montarUnidades() {
  const us = [];
  let seq = 0;
  const add = (grupo, nome, args, { peso = 1, env = {}, esperado = 0 } = {}) => {
    const id = `${String(++seq).padStart(4, "0")}-${grupo}-${nome.replace(/[^a-zA-Z0-9._-]+/g, "_")}`;
    us.push({ id, grupo, nome, args, peso, env, esperado });
  };

  // 1. Física: 57 casos das 8 referências (usando conferir-cache.mjs --refazer, 17 unidades)
  const listaFis = JSON.parse(readFileSync(path.join(TMP, "lista-fisica.json"), "utf8"));
  for (const u of listaFis) {
    add("fisica", u.nome, [path.join(repo, "bancada", "conferir-cache.mjs"), u.args[2], u.args[3], "--refazer"], { peso: 1, esperado: 0 });
  }
  add("fisica-controle", "K3 botao-e-porta", [path.join(repo, "bancada", "conferir.mjs"), "comparar", path.join(TMP, "N-K3"), path.join(repo, "bancada", "referencia-d0b95ec-botao-e-porta.json")], { peso: 1, esperado: 1 });

  // 2. Física: 22 pistas de ciclos nos modos cheia, sorteio e nunca (E177) + controles na árvore final
  const longas = ["diagonal-602", "diagonal-200", "diagonal", "tudo-caro", "cima4", "longa"];
  const ordem22 = [...longas, ...PISTAS_22.filter((p) => !longas.includes(p))];
  for (const modo of ["cheia", "sorteio", "nunca"]) {
    for (const p of ordem22) {
      add(`ciclos-${modo}`, `${modo} ${p}`, [path.join(aqui, "ciclos.mjs"), repo, path.join(TMP, "V"), path.join(TMP, "N"), p, "1", modo], { peso: 1, esperado: 0 });
    }
  }
  add("ciclos-controle", "m-preencher cheia cima1", [path.join(aqui, "ciclos.mjs"), repo, path.join(TMP, "V"), path.join(TMP, "N-m-preencher"), "cima1", "1", "cheia"], { peso: 1, esperado: 1 });
  add("ciclos-controle", "m-preencher sorteio cima1", [path.join(aqui, "ciclos.mjs"), repo, path.join(TMP, "V"), path.join(TMP, "N-m-preencher"), "cima1", "1", "sorteio"], { peso: 1, esperado: 1 });
  add("ciclos-controle", "m-zona sorteio cima1", [path.join(aqui, "ciclos.mjs"), repo, path.join(TMP, "V"), path.join(TMP, "N-m-zona"), "cima1", "1", "sorteio"], { peso: 1, esperado: 1 });
  add("ciclos-controle", "m-zona nunca cima1", [path.join(aqui, "ciclos.mjs"), repo, path.join(TMP, "V"), path.join(TMP, "N-m-zona"), "cima1", "1", "nunca"], { peso: 1, esperado: 1 });

  // 3. Célula a célula nas 22 pistas (E177) + 5 mutantes na árvore final
  for (const p of ordem22) {
    add("celulas", `celulas N ${p}`, [path.join(aqui, "celulas.mjs"), repo, TMP, "N", p], { peso: 1, esperado: 0 });
  }
  for (const m of ["m-zona", "m-piso", "m-vizinha", "m-preencher", "m-linha"]) {
    add("celulas-controle", `celulas ${m} cima1`, [path.join(aqui, "celulas.mjs"), repo, TMP, m, "cima1"], { peso: 1, esperado: 1 });
  }

  // 4. Roletas: pas-sorteio (4.000 cenas) + 2 controles na árvore final
  add("pas-sorteio", "pas-sorteio 4000", [path.join(aqui, "pas-sorteio.mjs"), path.join(TMP, "V"), path.join(TMP, "N"), "4000"], { peso: 1, esperado: 0 });
  add("pas-sorteio-controle", "pas-sorteio --sem-novas", [path.join(aqui, "pas-sorteio.mjs"), path.join(TMP, "V"), path.join(TMP, "N"), "4000", "--sem-novas"], { peso: 1, esperado: 1 });
  add("pas-sorteio-controle", "pas-sorteio MUT=borda", [path.join(aqui, "pas-sorteio.mjs"), path.join(TMP, "V"), path.join(TMP, "N"), "4000"], { peso: 1, env: { MUT: "borda" }, esperado: 1 });

  // 5. Worker: J169 na junção isolada (v297/junta-magra-worker) e na árvore final (aud/integracao-32)
  add("j169-junta", "j169 junta prova", [path.join(aqui, "j169", "prova.mjs"), "prova"], { peso: 2, env: { J169_JUNTA: JUNTA_SHA }, esperado: 0 });
  add("j169-junta-controle", "j169 junta controles", [path.join(aqui, "j169", "prova.mjs"), "controles"], { peso: 2, env: { J169_JUNTA: JUNTA_SHA }, esperado: 0 });
  add("j169", "j169 final prova", [path.join(aqui, "j169", "prova.mjs"), "prova"], { peso: 2, env: { J169_JUNTA: NOVA_SHA }, esperado: 0 });
  add("j169-controle", "j169 final controles", [path.join(aqui, "j169", "prova.mjs"), "controles"], { peso: 2, env: { J169_JUNTA: NOVA_SHA }, esperado: 0 });

  // 6. Editor: F147 sequências (85 unidades = 1.002 sequências), física (4), dirigidos (1), controles (14)
  for (let s = 1; s <= 11; s++) for (const p of F147_GRANDES) {
    add("f147-prova", `prova C2 ${p} ${s} 2`, [path.join(aqui, "f147-v297", "prova.mjs"), "C2", p, String(s), "2"], { peso: 1, esperado: 0 });
  }
  for (let s = 1; s <= 4; s++) for (const p of F147_PEQUENAS) {
    add("f147-prova", `prova C2 ${p} ${s} 18`, [path.join(aqui, "f147-v297", "prova.mjs"), "C2", p, String(s), "18"], { peso: 1, esperado: 0 });
  }
  for (const p of ["cima1", "cima3", "botao-e-porta", "canhoes-8"]) {
    add("f147-fisica", `fisica C2 ${p}`, [path.join(aqui, "f147-v297", "fisica.mjs"), "C2", p], { peso: 1, esperado: 0 });
  }
  add("f147-dirigidos", "dirigidos C2 cima1", [path.join(aqui, "f147-v297", "dirigidos.mjs"), "C2", "cima1"], { peso: 1, esperado: 0 });
  for (const e of ["E1", "E2", "E3", "E6", "E7"]) for (const p of ["cima1", "pecas-v25"]) {
    add("f147-controle", `prova ${e} ${p} 1 ${e === "E7" ? 15 : 6}`, [path.join(aqui, "f147-v297", "prova.mjs"), e, p, "1", String(e === "E7" ? 15 : 6)], { peso: 1, esperado: 1 });
  }
  for (const p of ["canhoes-cruzados", "canhoes-8"]) {
    add("f147-controle", `prova E4 ${p} 1 6`, [path.join(aqui, "f147-v297", "prova.mjs"), "E4", p, "1", "6"], { peso: 1, esperado: 1 });
  }
  add("f147-controle", "dirigidos E5", [path.join(aqui, "f147-v297", "dirigidos.mjs"), "E5"], { peso: 1, esperado: 1 });
  add("f147-controle", "fisica E7 cima1", [path.join(aqui, "f147-v297", "fisica.mjs"), "E7", "cima1"], { peso: 1, esperado: 1 });

  // 7. Editor: Corridas (10 pistas × 24 = 240 corridas) + controle K3
  for (const p of CORRIDAS_10) {
    add("corridas", `corrida C2 ${p}`, [path.join(aqui, "f147-v297", "corrida.mjs"), "C2", p], { peso: 1, esperado: 0 });
  }
  add("corridas-controle", "corrida K3 cima1", [path.join(aqui, "f147-v297", "corrida.mjs"), "K3", "cima1"], { peso: 1, esperado: 1 });

  // 8. Editor: Tecla segurada (81 unidades: 28 f149 + 52 f151 + 1 dirigido) + 19 controles
  for (let s = 1; s <= 2; s++) for (const p of TECLA_PEQUENAS) {
    add("tecla", `f149 C ${p} ${s} 12`, [path.join(aqui, "f149", "prova.mjs"), "C", p, String(s), "12"], { peso: 2, esperado: 0 });
  }
  for (let s = 1; s <= 4; s++) for (const p of TECLA_GRANDES) {
    add("tecla", `f149 C ${p} ${s} 1`, [path.join(aqui, "f149", "prova.mjs"), "C", p, String(s), "1"], { peso: 2, esperado: 0 });
  }
  for (let s = 1; s <= 4; s++) for (const p of TECLA_PEQUENAS) {
    add("tecla", `f151 D ${p} ${s} 6`, [path.join(aqui, "f151", "prova.mjs"), "D", p, String(s), "6"], { peso: 2, esperado: 0 });
  }
  for (let s = 1; s <= 6; s++) for (const p of TECLA_GRANDES) {
    add("tecla", `f151 D ${p} ${s} 1`, [path.join(aqui, "f151", "prova.mjs"), "D", p, String(s), "1"], { peso: 2, esperado: 0 });
  }
  add("tecla", "dirigido C", [path.join(aqui, "f149", "dirigido.mjs"), "C"], { peso: 1, esperado: 0 });

  for (const e of ["E1", "E2", "E3", "E4", "E5", "E6"]) {
    add("tecla-controle", `f149 ${e} cima1 1 6`, [path.join(aqui, "f149", "prova.mjs"), e, "cima1", "1", "6"], { peso: 2, esperado: 1 });
  }
  for (const x of ["X1", "X2", "X3"]) {
    add("tecla-controle", `f149 ${x} canhoes-8 1 2`, [path.join(aqui, "f149", "prova.mjs"), x, "canhoes-8", "1", "2"], { peso: 2, esperado: 1 });
  }
  for (const d of ["D1", "D2", "D3", "D5", "D6", "D7", "D8", "D9"]) {
    add("tecla-controle", `f151 ${d} cima1 1 2`, [path.join(aqui, "f151", "prova.mjs"), d, "cima1", "1", "2"], { peso: 2, esperado: 1 });
  }
  add("tecla-controle", "f149 V cima1 1 3", [path.join(aqui, "f149", "prova.mjs"), "V", "cima1", "1", "3"], { peso: 2, esperado: 0 });
  add("tecla-controle", "f151 V cima1 1 2", [path.join(aqui, "f151", "prova.mjs"), "V", "cima1", "1", "2"], { peso: 2, esperado: 0 });

  // 9. Editor: Códigos (22 inteiras + 3 aparadas = 25) + 3 controles (K1, K2×2)
  for (const p of PISTAS_22) {
    add("codigos", `codigos N ${p}`, [path.join(aqui, "codigos", "comparar.mjs"), path.join(TMP, "V"), path.join(TMP, "N"), p], { peso: 2, esperado: 0 });
  }
  for (const p of ["cima4+", "diagonal-602+", "funil-com-pinos+"]) {
    add("codigos-aparadas", `codigos N ${p}`, [path.join(aqui, "codigos", "comparar.mjs"), path.join(TMP, "V"), path.join(TMP, "N"), p], { peso: 2, esperado: 0 });
  }
  add("codigos-controle", "codigos K1 diagonal-200", [path.join(aqui, "codigos", "comparar.mjs"), path.join(TMP, "V"), path.join(TMP, "N-K1"), "diagonal-200"], { peso: 2, esperado: 1 });
  add("codigos-controle", "codigos K2 portal-e-encontro", [path.join(aqui, "codigos", "comparar.mjs"), path.join(TMP, "V"), path.join(TMP, "N-K2"), "portal-e-encontro"], { peso: 2, esperado: 1 });
  add("codigos-controle", "codigos K2 tudo-caro", [path.join(aqui, "codigos", "comparar.mjs"), path.join(TMP, "V"), path.join(TMP, "N-K2"), "tudo-caro"], { peso: 2, esperado: 1 });

  return us;
}

const filtro = process.argv.slice(2);
const todas = montarUnidades();
const alvo = filtro.length ? todas.filter((u) => filtro.includes(u.grupo)) : todas;
if (!alvo.length) { console.error("Nenhuma unidade selecionada. Grupos:", [...new Set(todas.map((u) => u.grupo))].join(", ")); process.exit(2); }

const arqDe = (u) => path.join(PARTES, u.id + ".json");
const fila = alvo.filter((u) => !existsSync(arqDe(u)));
console.log(`[p181] total=${alvo.length} jaFeitas=${alvo.length - fila.length} pendentes=${fila.length} load1=${os.loadavg()[0].toFixed(1)}`);

let emUso = 0, feitas = alvo.length - fila.length, inesperadas = 0;
const vivos = new Set();
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
let ultimoAvisoLoad = 0;

function rodarUm(u) {
  return new Promise((ok) => {
    const t0 = Date.now();
    const loadInicio = +os.loadavg()[0].toFixed(2);
    const cmd = ["systemd-run", "--user", "--slice=app-carga.slice", "--scope", "-q", process.execPath, ...u.args];
    const f = spawn(cmd[0], cmd.slice(1), { cwd: repo, env: { ...process.env, ...u.env } });
    vivos.add(f);
    let out = "", err = "";
    f.stdout.setEncoding("utf8").on("data", (d) => { out += d; });
    f.stderr.setEncoding("utf8").on("data", (d) => { err += d; });
    f.on("close", (codigo, sinal) => {
      vivos.delete(f);
      if (sinal) { console.log(`[CORTADA] ${u.grupo} ${u.nome} sinal=${sinal}`); return ok(); }
      const seg = +((Date.now() - t0) / 1000).toFixed(1);
      const reg = {
        id: u.id, grupo: u.grupo, nome: u.nome, codigo, esperado: u.esperado,
        ok: codigo === u.esperado,
        segundos: seg, hora: new Date().toISOString(),
        load1Inicio: loadInicio, load1Fim: +os.loadavg()[0].toFixed(2),
        texto: out.trim(), erro: err.trim().slice(-2000) || undefined,
      };
      const tmp = arqDe(u) + `.${process.pid}.tmp`;
      writeFileSync(tmp, JSON.stringify(reg) + "\n");
      renameSync(tmp, arqDe(u));
      feitas++;
      if (!reg.ok) {
        inesperadas++;
        console.log(`[INESPERADO] (${feitas}/${alvo.length}) ${u.grupo} | ${u.nome} -> codigo=${codigo} (esp=${u.esperado}) ${seg}s | ${(out + " " + err).trim().slice(-280)}`);
      } else if (feitas % 10 === 0 || seg >= 15 || u.grupo.includes("j169") || u.grupo.includes("pas-sorteio") || u.grupo === "fisica" || u.grupo === "celulas-controle") {
        console.log(`[OK] (${feitas}/${alvo.length}) ${u.grupo} | ${u.nome} -> ${codigo} (${seg}s, load1=${reg.load1Fim})`);
      }
      ok();
    });
  });
}

async function loop() {
  const rodando = new Set();
  while (fila.length || rodando.size) {
    while (fila.length) {
      const l1 = os.loadavg()[0];
      if (l1 > MAX_LOAD1) {
        const agora = Date.now();
        if (agora - ultimoAvisoLoad >= 30000) {
          console.log(`[ESPERA] load1=${l1.toFixed(1)} > ${MAX_LOAD1}; pendentes=${fila.length} rodando=${rodando.size} (vagas=${emUso}/${MAX_VAGAS})`);
          ultimoAvisoLoad = agora;
        }
        break;
      }
      const idx = fila.findIndex((u) => emUso + u.peso <= MAX_VAGAS);
      if (idx < 0) break;
      const [u] = fila.splice(idx, 1);
      emUso += u.peso;
      const p = rodarUm(u).finally(() => { emUso -= u.peso; rodando.delete(p); });
      rodando.add(p);
    }
    if (rodando.size) {
      await Promise.race([...rodando, dormir(5000)]);
    } else if (fila.length) {
      await dormir(5000);
    }
  }
}

await loop();
console.log(`[FIM] feitas=${feitas}/${alvo.length} inesperadas=${inesperadas}`);
process.exit(inesperadas ? 1 : 0);
