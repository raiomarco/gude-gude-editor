// Chrome falso para testar.ps1: busca o código servido de verdade, confere as sondas e segue o cenário.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const dir = process.env.ARC_TESTE_DIR, dormir = (ms) => new Promise((r) => setTimeout(r, ms));
export const chromium = { async launch({ args }) {
  const arq = `${dir}/tomada.n`, n = 1 + (existsSync(arq) ? Number(readFileSync(arq, "utf8")) : 0); writeFileSync(arq, String(n));
  const a = JSON.parse(readFileSync(`${dir}/cenario.json`, "utf8")).tomada?.[n] || {}, motor = a.motor || (args.includes("--disable-gpu") ? "software" : "placa");
  const page = { on() {}, async route() {}, async goto(url) {
    for (const nome of ["index.html", "desenho.js", "externo.js", "editor.js", "rapier2d-compat-0.14.0.es.js", "tudo-caro.json"]) {
      const r = await fetch(new URL(nome, url), { headers: { connection: "close" } }), s = await r.text();
      if (!r.ok || (nome === "externo.js" && (s.match(/marca120\('/g) || []).length !== 6) || (nome === "editor.js" && !s.includes("window.abrir120=")) ) throw new Error(`${r.status} em ${nome}`);
    }
  }, async evaluate(f, x) {
    if (typeof x === "string") return;
    if (a.trava) await dormir(120000);
    const r = () => Math.random();
    return { marcas: { entrada: 1, montada: 2, iniciaSim: 3, fimSim: 50, inicia3d: 51, preparado: 60 + r(), fim3d: 100 + r(), lido: 110 + r() }, cam: { x: 1, y: 2, zoom: 0.02 }, bolinhas: 200, pedras: 91, tela: [1280, 720], isolada: true, foraDoCampo: false };
  } };
  return { version: () => "159.0.8154.113", close: async () => {}, newContext: async () => ({ newPage: async () => page, newCDPSession: async () => ({ send: async () => ({}) }) }),
    newBrowserCDPSession: async () => ({ send: async () => ({ gpu: { auxAttributes: { glRenderer: motor === "placa" ? "ANGLE (NVIDIA RTX simulada)" : "ANGLE (SwiftShader simulado)" }, featureStatus: { "2d_canvas": motor === "placa" ? "enabled" : "disabled_software" } } }) }) };
} };
