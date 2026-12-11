import { createServer } from "node:http";
import { createReadStream, statSync } from "node:fs";
import { resolve, extname, join, sep } from "node:path";
import { spawn } from "node:child_process";
import { once } from "node:events";
const checkout = resolve(process.argv[2]);
const prefixo = "/gude-gude-editor/";
const mime = {".html":"text/html", ".js":"text/javascript", ".mjs":"text/javascript", ".css":"text/css",
  ".svg":"image/svg+xml", ".woff2":"font/woff2", ".json":"application/json"};
const servidor = createServer((req,res) => {
  try {
    const path = decodeURIComponent(new URL(req.url,"http://localhost").pathname);
    if (!path.startsWith(prefixo)) return res.writeHead(404).end();
    let destino = resolve(checkout,path.slice(prefixo.length));
    if (destino !== checkout && !destino.startsWith(checkout+sep)) return res.writeHead(404).end();
    if (statSync(destino).isDirectory()) destino=join(destino,"index.html");
    res.setHeader("content-type",mime[extname(destino)] ?? "application/octet-stream");
    createReadStream(destino).pipe(res);
  } catch { res.writeHead(404).end(); }
});
await new Promise(ok=>servidor.listen(0,"127.0.0.1",ok));
try {
  const url = "http://127.0.0.1:" + servidor.address().port + prefixo;
  for (const [modo, roteiro] of [
    ["principal", join(checkout,"bancada/pages.mjs")],
    ["worker", new URL("./pages-smoke-worker.mjs",import.meta.url).pathname],
  ]) {
    const env = {...process.env, GUDE_UNIDADE: process.env.GUDE_UNIDADE + "-" + modo};
    const processo = spawn(process.execPath,[roteiro,url],{stdio:"inherit",env});
    const [codigo,sinal] = await once(processo,"exit");
    if (codigo !== 0 || sinal) throw Error(`A prova ${modo} falhou (${sinal ?? codigo})`);
  }
} finally {
  await new Promise(ok=>servidor.close(ok));
}
