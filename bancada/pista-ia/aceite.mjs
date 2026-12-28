import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const dist = process.env.GUDE_MCP_DIST || join(homedir(), ".local/share/busbar-mcp/node_modules/@modelcontextprotocol/client/dist");
const { Client } = await import(pathToFileURL(join(dist, "index.mjs")));
const { StdioClientTransport } = await import(pathToFileURL(join(dist, "stdio.mjs")));
const aqui = fileURLToPath(new URL(".", import.meta.url));
const destino = process.argv[2] || join(aqui, "prova");
mkdirSync(destino, { recursive: true });
const cliente = new Client({ name: "aceite-gude", version: "1.0.0" });
const transporte = new StdioClientTransport({
  command: process.execPath, args: [join(aqui, "servidor.mjs")],
  env: Object.fromEntries(Object.entries(process.env).filter(([k]) => ["GUDE_CHROME", "GUDE_PLAYWRIGHT"].includes(k))),
});

async function chamar(name, args, falha = false) {
  const r = await cliente.callTool({ name, arguments: args }, undefined, { timeout: 300000 });
  const [item] = r.content;
  assert.equal(!!r.isError, falha, item.text);
  if (item.type === "text") return JSON.parse(item.text);
  assert.equal(item.type, "image");
  assert.equal(item.mimeType, "image/png");
  const png = Buffer.from(item.data, "base64");
  assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(png.readUInt32BE(16), args.largura ?? 1280);
  return png;
}

async function criar() {
  const pecas = [{ tipo: "comeco" }];
  for (let i = 0; i < 4; i++) {
    pecas.push({ tipo: "reta", comprimento: 480 },
      { tipo: "turbo", comprimento: 200, forca: 12 },
      { tipo: "reta", comprimento: 360 },
      { tipo: "curva", angulo: 180, raio: 260, lado: i % 2 });
  }
  pecas.push({ tipo: "reta", comprimento: 520 }, { tipo: "reta", comprimento: 440 }, { tipo: "comeco" });
  const pista = { nome: "Zigue de Alagoas", jogo: "3.0", tema: "neon", autor: "Marco", pecas };
  const ruim = await chamar("montar", pista);
  assert.equal(ruim.ok, false);
  console.log(ruim.erros[0]);
  pecas[19] = { tipo: "final" };
  const boa = await chamar("montar", pista);
  assert.ok(boa.ok && boa.pecas === 20, JSON.stringify(boa));
  const { codigo, conferenciaOk } = await chamar("codigo", { pista });
  assert.ok(conferenciaOk);
  writeFileSync(join(destino, "zigue.txt"), codigo + "\n");
  const solta = await chamar("codigo", { codigo });
  solta.blocos.find(b => b.tipo === "final").x += 300;
  assert.equal((await chamar("montar", { blocos: solta.blocos })).ok, false);
  await chamar("codigo", { pista: solta }, true);
  await chamar("simular", { codigo, bolinhas: 1001 }, true);
  await chamar("simular", { codigo, sementes: [1, 2, 3, 4, 5, 6] }, true);
  const sim = await chamar("simular", { codigo, bolinhas: 200, sementes: [1, 2] });
  assert.equal(sim.jogo, "3.0");
  for (const c of sim.corridas) {
    assert.equal(c.chegaram + c.quedas + c.presas.length + c.pendentes.length, 200);
    assert.equal(c.chegaram, 200);
    console.log(c.semente, c.chegaram, c.quedas, c.presas.length, c.pendentes.length);
  }
  return { codigo, pista };
}

try {
  await cliente.connect(transporte);
  console.log((await cliente.listTools()).tools.map(t => t.name));
  assert.match((await chamar("montar", { pecas: [{ ramo: [[{ tipo: "x" }], []] }] }, true)).erro, /ramo 1/);
  assert.match((await chamar("montar", { pecas: Array(201).fill({ tipo: "reta" }) }, true)).erro, /200/);
  await chamar("imagem", { codigo: "invalido" }, true);
  await chamar("testar_no_editor", { codigo: "invalido" }, true);
  await chamar("imagem", { largura: 1921 }, true);
  const nova = await criar();
  for (const id of ["zigue", "serpente", "fliperama", "ultima"]) {
    const codigo = id === "zigue" ? nova.codigo :
      readFileSync(join(aqui, "../pistas-live/rodada2/codigos", id + ".txt"), "utf8").trim();
    assert.equal((await chamar("codigo", { codigo })).jogo, "3.0");
    for (const segundo of [undefined, 5]) {
      const entrada = id === "zigue" && segundo === undefined ? { pista: nova.pista } : { codigo };
      const png = await chamar("imagem", { ...entrada, segundo });
      writeFileSync(join(destino, id + (segundo ? "-3d" : "") + ".png"), png);
      console.log(id, segundo ?? "cima", png.length);
    }
    const teste = await chamar("testar_no_editor", { codigo });
    console.log(id, teste.fim, teste.erros, teste.codigoIgual);
    assert.ok(teste.passou && teste.codigoIgual && teste.gerado === codigo);
  }
} finally {
  await cliente.close();
}
