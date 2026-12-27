// Prepara antes de abrir o Chrome. Durante a medida o servidor roda no próprio pwsh.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { acervo, plano, versoes } from "./lotes.mjs";
import { editor, externo, medir } from "./gude-pagina.mjs";

const [, , lote, dir] = process.argv;
const git = (...args) => execFileSync("git", args, { windowsHide: true, maxBuffer: 8<<20 });
function salvar(nome, bytes) {
  const caminho = join(dir, nome);
  mkdirSync(dirname(caminho), { recursive: true });
  writeFileSync(caminho, bytes);
}
const arquivos = new Map();
for (const [lado, ref] of Object.entries(versoes)) {
  for (const linha of git("ls-tree","-r",ref).toString().trim().split("\n")) {
    const [info, arq] = linha.split("\t");
    if (!/\.(html|js|css|woff2|svg|png)$/.test(arq) || arq.startsWith("bancada/")) continue;
    arquivos.set(lado+"/"+arq, info.split(" ")[2]);
  }
}
const ids = [...new Set(arquivos.values())];
const bytes = execFileSync("git", ["cat-file","--batch"], { windowsHide: true, maxBuffer: 16<<20, input: ids.join("\n")+"\n" });
let i = 0;
const blobs = new Map();
for (const id of ids) {
  const fim = bytes.indexOf(10,i), [sha,tipo,tamanho] = bytes.toString("utf8",i,fim).split(" ");
  assert(sha === id && tipo === "blob");
  i = fim+1;
  blobs.set(id, bytes.subarray(i, i+Number(tamanho)));
  i += Number(tamanho)+1;
}
for (const [nome,id] of arquivos) {
  let s = blobs.get(id);
  if (nome.endsWith("/editor.js")) s = s.toString()+editor;
  if (nome.endsWith("/externo.js")) s = s.toString()+externo+"\nwindow.medir = "+medir.toString()+";\n";
  if (nome.endsWith("/index.html")) s = s.toString().replace(/<head>/i, '<head><script>Math.random=()=>.125;window.erros=[];window.onerror=m=>erros.push(m);<\/script>');
  salvar(nome,s);
}
for (const pista of ["canhoes-198","tudo-caro"]) salvar(pista+".json",git("show",acervo+":bancada/pistas-estresse/"+pista+".json"));
salvar("versoes.json",JSON.stringify(versoes));
copyFileSync(new URL("./gude.html",import.meta.url), join(dir,"gude.html"));
console.log(JSON.stringify(plano(lote)));
