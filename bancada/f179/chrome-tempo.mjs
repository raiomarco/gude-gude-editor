// F179: tempo só para dimensionar — do soltar a tecla (keyup) até a pista parar de mudar,
// em tudo-caro e cima1, com CPU 1x e 4x, antes (B = 379823d9) e depois (C = v297/tecla-barra).
// Alterna B e C em cada condição (3 tomadas cada) para compensar variação de carga da máquina.
// uso: node bancada/f179/chrome-tempo.mjs [saida.jsonl] [tomadas=3]
import { writeFileSync } from "node:fs";
import { definicaoDaPista } from "./pistas.mjs";
import { abrir, chrome, dormir, load1, segurar, servir } from "./chrome-comum.mjs";

const saida = process.argv[2] || "bancada/f179/dados-medida/chrome-tempo.jsonl";
const tomadas = Number(process.argv[3] || 3);
const B = await import("./arvores/C/blocos.js");

const srv = await servir(["B", "C"]);
const registros = [];

async function medir(lado, pista, cpuRate, repeticoes) {
  const { b, info } = await chrome();
  try {
    const def = structuredClone(definicaoDaPista(B, pista));
    const { page, cdp, erros } = await abrir(b, srv.origem, lado, { def, pista, dpr: 1 });
    await page.evaluate(() => f179.abrirBarra("turbo", "comprimento", 0.1));
    await dormir(200);
    if (cpuRate > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpuRate });

    // Ancora relógio página <-> host antes do gesto para medir exatamente desde o envio do keyUp no host
    await page.evaluate(() => F.limpar());
    const tHostAntes = performance.now();
    const tPagAntes = await page.evaluate(() => performance.now());
    const tHostDepois = performance.now();
    const offset = tPagAntes - (tHostAntes + tHostDepois) / 2;

    const envio = await segurar(cdp, "ArrowRight", { atraso: 300, vezes: repeticoes, passo: 1000 / 30 });
    // Espera 2 rAFs após o último evento processado para o quadro final pintar
    await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
    const dados = await page.evaluate(() => ({
      solta: F.solta,
      teclas: F.teclas.length,
      montagens: F.montagens.length,
      montagensCompletas: F.montagens.filter((m) => m.completa).length,
      ultimaMontagemFim: F.montagens.at(-1)?.fim ?? null,
      ultimoQuadroFim: F.quadros.at(-1)?.fim ?? null,
      quadros: F.quadros.length,
      estado: f179.estado(),
    }));
    if (erros.length) throw new Error(erros.join("; "));
    const soltaPag = envio.soltaHost + offset;
    const fimPag = Math.max(dados.ultimaMontagemFim ?? soltaPag, dados.ultimoQuadroFim ?? soltaPag);
    const aposSoltarMs = +(Math.max(0, fimPag - soltaPag)).toFixed(1);
    const atrasoKeyupMs = dados.solta ? +(Math.max(0, dados.solta.ini - soltaPag)).toFixed(1) : null;
    const reg = {
      lado, pista, cpuRate, repeticoes,
      aposSoltarMs, atrasoKeyupMs,
      montagens: dados.montagens, montagensCompletas: dados.montagensCompletas,
      quadros: dados.quadros, teclas: dados.teclas,
      passos: dados.estado.passos, valor: dados.estado.foco?.value,
      load1: load1(), ...info,
    };
    registros.push(JSON.stringify(reg));
    console.log(JSON.stringify({ lado, pista, cpuRate, aposSoltarMs, atrasoKeyupMs, montagens: dados.montagens, passos: dados.estado.passos, valor: dados.estado.foco?.value, load1: reg.load1 }));
    return reg;
  } finally {
    await b.close();
  }
}

try {
  // 30 repetições (1,0 s segurando a 30/s) em cima1 e tudo-caro, 1x e 4x
  const cenarios = [
    ["cima1", 1, 30],
    ["cima1", 4, 30],
    ["tudo-caro", 1, 30],
    ["tudo-caro", 4, 30],
  ];
  for (const [pista, rate, reps] of cenarios) {
    for (let i = 0; i < tomadas; i++) {
      // Alterna a ordem B/C entre tomadas para reduzir viés de carga
      const ordem = i % 2 === 0 ? ["B", "C"] : ["C", "B"];
      for (const lado of ordem) await medir(lado, pista, rate, reps);
    }
  }
  writeFileSync(saida, registros.join("\n") + "\n");
} finally {
  srv.fechar();
}
