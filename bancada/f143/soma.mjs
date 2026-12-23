import fs from "node:fs";
for (const f of process.argv.slice(2)) { const t = {}; let ig = 0, n = 0;
  for (const l of fs.readFileSync(f, "utf8").trim().split("\n")) { const o = JSON.parse(l); n++; if (o.resultado === "IGUAL") ig++; for (const [k, v] of Object.entries(o)) if (typeof v === "number" && k !== "semente") t[k] = (t[k] || 0) + v; }
  console.log(f, `IGUAL ${ig} de ${n}`, JSON.stringify(t)); }
