import { pathToFileURL } from "node:url"; import { readFileSync, writeFileSync } from "node:fs";
const C = await import(pathToFileURL("/tmp/gude-a23/codigo.js").href), B = await import(pathToFileURL("/tmp/gude-a23/blocos.js").href);
for (const id of ["cima4", "tudo-caro", "canhoes-198"]) {
  const def = B.ehOficial(id) ? B.PISTAS_OFICIAIS[id] : JSON.parse(readFileSync(new URL(`./estresse/${id}.json`, import.meta.url), "utf8"));
  try { const cod = C.codificar({ ...def, nome: def.nome || id }, "a23"); const volta = C.lerPista(cod, { paraEditar: true }); writeFileSync(`codigo-${id}.txt`, cod); console.log(id, cod.length, "blocos", volta.pista.blocos.length); } catch (e) { console.log(id, "erro", e.message); }
}
