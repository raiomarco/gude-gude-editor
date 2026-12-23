// N146: a regra de decisão contra dados inventados, sem Chrome. uso: node bancada/n146/conferir.mjs
import assert from "node:assert/strict";
import { montagensErradas, ordem, resumir } from "./contas.mjs";
const fazer = (efeito, { n = 8, falta = 0, regime = false } = {}) => { const l = []; for (let r = 1; r <= n; r++) ordem(r).forEach((lado, i) => { if (r === n && i >= 4 - falta) return; l.push({ celula: "X", rodada: r, tentativa: "1", lado, valida: true, regime: { reta: regime && r < 3 && lado === "C" ? "nunca" : "sempre" }, res: { "reta: evento (ms)": 20 + (i % 3) * 0.5 - (lado === "C" ? efeito : 0) } }); }); return resumir(l)[0]; };
assert.equal(fazer(5).veredito, "GANHO"); assert.equal(fazer(0).veredito, "sem ganho"); assert.equal(fazer(-5).veredito, "PIORA");
assert.equal(fazer(5, { falta: 1 }).n, 7); assert.equal(fazer(5, { falta: 1 }).veredito, "incompleta"); assert.equal(fazer(5, { regime: true }).veredito, "sem ganho");
const g = (girar, resto) => ({ girar: { montagens: girar }, desfazer: { montagens: resto } });
assert.deepEqual(montagensErradas("F147", "C", g([1, 1], [0, 0])), []); assert.deepEqual(montagensErradas("F147", "C", g([0, 1], [0, 0])), ["girar"]); assert.deepEqual(montagensErradas("F147", "V", g([1], [0])), ["desfazer"]);
console.log("regra ok: montagens, ganho, empate, piora, rodada pela metade e encontros diferentes");
