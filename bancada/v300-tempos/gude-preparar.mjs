import {execFileSync} from "node:child_process";
import fs from "node:fs";
import assert from "node:assert/strict";
import versoes from "./versoes.json" with {type:"json"};
const git = (...args) => execFileSync("git",["-C","../..",...args],{maxBuffer:64<<20});
const antigo = arq => git("show","c882651ea451998439ade5702f07a908e7607a01:bancada/"+arq);
fs.mkdirSync(".local",{recursive:true});
for(const pista of ["tudo-caro","canhoes-198","roletas","longa"])
  fs.writeFileSync(".local/"+pista+".json",antigo("pistas-estresse/"+pista+".json"));
fs.writeFileSync(".local/gude-dom.mjs",antigo("p181/f147-v297/dom.mjs"));
for(const [nome,sha] of Object.entries(versoes)){
  const dir = ".local/"+nome;
  fs.mkdirSync(dir,{recursive:true});
  execFileSync("tar",["-xf","-","-C",dir],{input:git("archive",sha)});
  fs.writeFileSync(dir+"/package.json",'{"type":"module"}');
  const alterar = (arq, fn) => {
    const f=dir+"/"+arq+".js", s=fs.readFileSync(f,"utf8"), t=fn(s);
    assert.notEqual(s,t,arq);
    fs.writeFileSync(f,t);
  };
  alterar("fisica", s=>s+"\nexport {montarGrade, BEIRADA as borda};\n");
  alterar("blocos", s=>s.replace("function ladosDasParedes(","function ladosDasParedes(...args){const t=performance.now();const r=original(...args);globalThis.tempoLados=performance.now()-t;return r;}\nfunction original("));
}
fs.writeFileSync(".local/cima4-corte.json",git("show","1b7a4c86e1c5a81069a2ca5826543ee29d97cc4b:bancada/i184/cima4-corte.json"));
