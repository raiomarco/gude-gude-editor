import { readFileSync, appendFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { homedir, loadavg } from "node:os";
import { setTimeout as esperar } from "node:timers/promises";
import assert from "node:assert/strict";
const {chromium} = await import(process.env.PLAYWRIGHT_CORE ??
  homedir()+"/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs");
const [modo, arquivo, rodadas, filtro] = process.argv.slice(2);
assert(["imagem","ganho"].includes(modo) && arquivo);
const refs = {A:"d0b95eca", "A'":"d0b95eca", a:"dd4bd869", ab:"638a44b9"};
const ler = caminho => readFileSync(new URL(caminho,import.meta.url),"utf8");
const pistas = ["tudo-caro","cima4","canhoes-198"].filter(id => !filtro || filtro === id);
const recursos = new Map();
function obter(ref,nome) {
  const chave = (nome==="editor.js" ? ref : refs.A)+":"+nome;
  if (!recursos.has(chave)) {
    let body = execFileSync("git",["show",chave],{maxBuffer:32*1024*1024,stdio:["ignore","pipe","ignore"]});
    if (nome==="editor.js") body = body+"\n"+ler("./editor-prova.js");
    recursos.set(chave,body);
  }
  return recursos.get(chave);
}
async function tomada(id,lado,grupo,trio) {
  while(loadavg()[0]>60) await esperar(15000);
  const carga = loadavg()[0];
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || "/usr/bin/chromium",
    args:["--disable-gpu","--disable-accelerated-2d-canvas","--disable-gpu-rasterization"]});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:900},deviceScaleFactor:1});
    page.on("pageerror",e=>console.error(e));
    await page.route("**/*",route=>{
      const u = new URL(route.request().url());
      if (u.origin!=="http://localhost") return route.abort();
      const nome = u.pathname.slice(1);
      try {
        const body = obter(refs[lado],nome);
        const contentType = ({html:"text/html",js:"text/javascript",css:"text/css",woff2:"font/woff2"})[nome.split(".").pop()];
        return route.fulfill({body,contentType});
      } catch { return route.fulfill({status:404}); }
    });
    await page.addInitScript(()=>{ Math.random=()=>0.37137; });
    await page.goto("http://localhost/index.html");
    const def = id==="cima4" ? null : JSON.parse(ler("../pistas-estresse/"+id+".json"));
    const resultado = await page.evaluate(async ({def,imagem})=>{
      const B = await import("./blocos.js");
      await document.fonts.ready;
      return window.f137(def || B.PISTAS_OFICIAIS.cima4,imagem);
    },{def,imagem:modo==="imagem"});
    appendFileSync(arquivo,JSON.stringify({id,lado,grupo,trio,carga,resultado})+"\n");
    console.log(id,lado,grupo,trio,carga,modo==="imagem"?[resultado.length,resultado[0].n]:resultado);
  } finally { await browser.close(); }
}
for(let t=1;t<=Number(rodadas || (modo==="imagem"?5:7));t++) for(const id of pistas) {
  if(modo==="imagem") for(const lado of ["A","a","ab"]) await tomada(id,lado,modo,t);
  else for(const g of (t%2?["a","ab"]:["ab","a"]))
    for(const lado of (t%2?["A",g,"A'"]:["A'",g,"A"])) await tomada(id,lado,g,t);
}
