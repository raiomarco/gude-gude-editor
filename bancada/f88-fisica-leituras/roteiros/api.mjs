import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const raiz = process.argv[2];
const nome = 'rapier2d-compat-0.14.0.es.js';
const fonte = readFileSync(join(raiz, 'base', nome), 'utf8');
const incorporado = s => Buffer.from(s.match(/OA\(Gg\.toByteArray\("(AGFzbQ[A-Za-z0-9+/=]+)"\)/)[1], 'base64');
const wasm = incorporado(fonte);
const otimizada = execFileSync('git', ['show', `fbe8957:${nome}`], { encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 });
assert(wasm.equals(incorporado(otimizada)));
const sha256 = s => createHash('sha256').update(s).digest('hex');
const modulo = await import(pathToFileURL(join(raiz, 'base', nome)));
const inicializado = await modulo.init();
const R = modulo.default;
const w = new R.World({ x: 0, y: 0 });
const b = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(2, 3).setLinvel(4, 5));
const adormecida = w.createRigidBody(R.RigidBodyDesc.dynamic().setSleeping(true));
w.createCollider(R.ColliderDesc.ball(0.25), b);
w.createCollider(R.ColliderDesc.ball(0.25), adormecida);
w.step();
const destino = { x: -30, y: -30 };
const a = b.linvel(destino), c = b.linvel(destino);
const p = b.translation(destino), q = b.translation(destino);
const corpos = [];
const ativos = [];
w.forEachRigidBody(corpo => corpos.push(corpo.handle));
w.forEachActiveRigidBody(corpo => ativos.push(corpo.handle));
assert(corpos.includes(adormecida.handle) && !ativos.includes(adormecida.handle));
assert(ativos.includes(b.handle));
assert.notEqual(a,c);
assert.notEqual(p,q);
assert.deepEqual(destino, {x:-30,y:-30});
const exportsWasm = WebAssembly.Module.exports(new WebAssembly.Module(wasm));
console.log(JSON.stringify({ versao: R.version(),
  bundlePuro: sha256(fonte), bundleOtimizado:sha256(otimizada), wasmIgualNasDuasBases:sha256(wasm),
  initDevolveValor: inicializado !== undefined,
  exportsJsDeMemoria: Object.keys(modulo).filter(k=>/memory|wasm/i.test(k)),
  exportsWasmDeMemoria: exportsWasm.filter(e=>e.kind==='memory').map(e=>e.name),
  exportsWasmDeLeituraDeCorpos: exportsWasm.filter(e=>/rawrigidbodyset_(rbTranslation|rbRotation|rbLinvel|forEach)/.test(e.name)).map(e=>e.name),
  destinoInalterado: destino, vetoresNovos: a!==c && p!==q, mapTodos: corpos, mapAtivos: ativos,
  corpoAdormecido: adormecida.handle,
}));
w.free();
