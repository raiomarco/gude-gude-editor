import assert from "node:assert/strict";
import {readFileSync, writeFileSync} from "node:fs";
import {performance} from "node:perf_hooks";
import {setTimeout as esperar} from "node:timers/promises";

const t = process.argv[2];
const {B, defs, ler} = await import(t + "/comum.mjs");
const cpu = readFileSync("/proc/self/status", "utf8").match(/Cpus_allowed_list:\s+(\S+)/)[1];
assert.match(cpu, /^\d+$/, "Fixar o processo em uma CPU com taskset");
const lerNumero = arq => Number(readFileSync(arq, "utf8").split(" ")[0]);
const carga = () => lerNumero("/proc/loadavg");
const amostra = () => ({
  tempo: new Date().toISOString(), load1: carga(),
  kHz: lerNumero("/sys/devices/system/cpu/cpu" + cpu + "/cpufreq/cpuinfo_avg_freq")
});
const blocos = Array.from({length: 200}, (_, i) =>
  B.blocoNovo(i === 0 ? "comeco" : i === 199 ? "final" : "reta", i + 1,
    i % 20 * 1400 - 14000, Math.floor(i / 20) * 1400, 0));
defs.soltas = {nome: "Soltas", tema: "classico", blocos};
const lados = ["base", "base", "codificar"];
const ordens = [[0,1,2], [2,1,0], [1,2,0], [0,2,1], [2,0,1], [1,0,2]];
const casos = ["ligacao", "funis", "tudo-caro", "soltas", "cima3", "cima4"];

for (const etapa of ["codigo", "geometria"]) {
  const mods = await Promise.all(lados.map(async (id, i) => {
    if (etapa === "codigo") return import(t + "/" + id + "/codigo.js?" + i);
    const arquivo = t + "/tmp/geo" + i + ".mjs";
    writeFileSync(arquivo, ler(id, "codigo").replaceAll('from "./', 'from "../' + id + '/') +
      "\nexport {cascasDosBlocos, paresQueSeEncostam};\n");
    return import(arquivo);
  }));
  for (const nome of casos) {
    const def = {...defs[nome], jogo: "2.96"};
    const bs = B.emSequencia(def.blocos) ? B.encadear(def.blocos) : def.blocos;
    if (etapa === "codigo" && bs.length > mods[0].MAXIMO_DE_BLOCOS) {
      for (const m of mods) assert.throws(() => m.codificar(def, "Bancada"), /No máximo 200 blocos/);
      continue;
    }
    const executar = etapa === "codigo" ? m => m.codificar(def, "Bancada") : m => {
      const cascas = m.cascasDosBlocos(bs);
      return {cascas, pares: m.paresQueSeEncostam(cascas)};
    };
    const n = etapa === "codigo" ? (nome === "cima3" ? 10 : nome === "soltas" ? 2 : 1)
      : (nome === "cima3" ? 20 : ["ligacao", "soltas"].includes(nome) ? 6 : 2);
    let esperado;
    for (let rodada = -3; rodada < 12;) {
      while (carga() >= 10) await esperar(5000);
      const ordem = ordens[(rodada + 6) % 6];
      const ms = [], ambiente = [];
      for (const i of ordem) {
        const antes = amostra();
        if (antes.load1 >= 10) break;
        const resultados = new Array(n);
        const inicio = performance.now();
        for (let k = 0; k < n; k++) resultados[k] = executar(mods[i]);
        ms[i] = (performance.now() - inicio) / n;
        const depois = amostra();
        ambiente[i] = {antes, depois};
        esperado ??= resultados[0];
        for (const resultado of resultados) assert.deepEqual(resultado, esperado);
        if (depois.load1 >= 10) break;
      }
      if (ambiente.filter(x => x && x.depois.load1 < 10).length !== 3) {
        console.error(JSON.stringify({nome, etapa, rodada, descartada: true, ambiente}));
        continue;
      }
      console.log(JSON.stringify({etapa, nome, blocos: bs.length, ligacoes: bs.filter(b => b.tipo === "ligacao").length,
        cpu, rodada, n, ordem, ms, ambiente}));
      rodada++;
    }
  }
}
