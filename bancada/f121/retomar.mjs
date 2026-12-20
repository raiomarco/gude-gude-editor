import {readFileSync,writeFileSync} from "node:fs";
import assert from "node:assert/strict";
const nome=process.argv[2];
const linhas=readFileSync(nome,"utf8").trim().split("\n").map(JSON.parse);
assert.equal(linhas.at(-1).tipo,"erro");
assert.match(linhas.at(-1).erro,/O Testar não carregou/);
linhas.at(-1).tipo="interrupcao";
writeFileSync(nome,linhas.map(x=>JSON.stringify(x)).join("\n")+"\n");
