// Serve uma revisão do git direto da memória, com atraso por resposta, sem compactação e sem cache.
import { createServer } from "node:http";
import { createSecureServer } from "node:http2";
import { execFileSync } from "node:child_process";
import { extname } from "node:path";

const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".woff2": "font/woff2" };
export function arquivosDe(rev) {
  const nomes = execFileSync("git", ["ls-tree", "-r", "--name-only", rev], { encoding: "utf8" }).trim().split("\n");
  return new Map(nomes.map((n) => [n, execFileSync("git", ["cat-file", "blob", `${rev}:${n}`], { maxBuffer: 1 << 26 })]));
}
// tls: { key, cert } = HTTP/2 (como o GitHub Pages); sem ele, HTTP/1.1 (como a F96)
export async function servir({ tls } = {}) {
  let estado = null;
  const atender = (req, res) => {
    const nome = new URL(req.url, "http://x").pathname.slice(1) || "index.html";
    const e = estado;
    e.pedidos[nome] = (e.pedidos[nome] || 0) + 1;
    e.ordem.push([nome, +(performance.now() - e.t0).toFixed(1)]);
    const corpo = e.arquivos.get(nome);
    setTimeout(() => {
      if (!corpo) { res.writeHead(404, { "Cache-Control": "no-store" }); res.end(); return; }
      res.writeHead(200, { "Content-Type": TIPOS[extname(nome)] || "application/octet-stream", "Content-Length": corpo.length, "Cache-Control": "no-store" });
      res.end(corpo);
    }, e.atraso + (e.plantado?.[nome] || 0));
  };
  const s = tls ? createSecureServer(tls, atender) : createServer(atender);
  await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
  return { url: `http${tls ? "s" : ""}://127.0.0.1:${s.address().port}/`,
    preparar(arquivos, atraso, plantado) { return (estado = { arquivos, atraso, plantado, pedidos: {}, ordem: [], t0: performance.now() }); },
    fechar: () => { s.closeAllConnections?.(); s.close(); } };
}
