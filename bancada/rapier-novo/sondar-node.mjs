import { writeFile } from "node:fs/promises";
import { sondar } from "./sondar.mjs";

const [variante, destino] = process.argv.slice(2);
const publicar = (r) => console.error(variante, r.pista, r.bolinhas, r.assinaturas.at(-1), r.cruzamentos.total);
const resultados = await sondar(variante, { paredes: true, publicar });
await writeFile(destino, JSON.stringify({ versao: process.version, resultados }, null, 2) + "\n");
