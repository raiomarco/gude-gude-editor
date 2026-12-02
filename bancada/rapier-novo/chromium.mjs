import { writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const dependencia = process.env.PLAYWRIGHT;
const { chromium } = await import(dependencia ? pathToFileURL(dependencia).href : "playwright");
const navegador = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--allow-file-access-from-files"],
  headless: true,
});

try {
  const pagina = await navegador.newPage();
  pagina.on("console", (m) => console.error(m.text()));
  await pagina.goto(new URL("./navegador.html", import.meta.url).href);
  const resultados = await pagina.evaluate(async () => {
    const { sondar } = await import("./sondar.mjs");
    const publicar = (r) => console.log(r.pista, r.bolinhas, r.assinaturas.at(-1));
    return sondar("deterministic", { publicar });
  });
  await writeFile(process.argv[2], JSON.stringify({ versao: navegador.version(), resultados }, null, 2) + "\n");
} finally {
  await navegador.close();
}
