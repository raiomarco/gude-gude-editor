/* A saída fica no JS mesmo se o Rapier aumentar a memória durante o passo. */
let memoriaDoPasso = 0, tamanhoDoPasso = 0, velocidadeDoImpulso;
function reservarMemoriaDoPasso(bytes) {
  if (bytes > tamanhoDoPasso) {
    if (memoriaDoPasso) A.__wbindgen_free(memoriaDoPasso, tamanhoDoPasso, 8);
    memoriaDoPasso = A.__wbindgen_malloc(bytes, 8) >>> 0;
    tamanhoDoPasso = bytes;
  }
  return memoriaDoPasso;
}
YA.prototype.copiarMovimento = function (ids, saida, pose) {
  const bytes = ids.byteLength, n = ids.length * (pose ? 5 : 2);
  if (!n) return;
  const ptr = reservarMemoriaDoPasso(bytes + n * 4), out = ptr + bytes;
  new Float64Array(A.memory.buffer, ptr, ids.length).set(ids);
  A.rawrigidbodyset_rbMovimento(this.__wbg_ptr, ptr, out, ids.length, pose);
  saida.set(new Float32Array(A.memory.buffer, out, n));
};
YA.prototype.girarEmLote = function (giros, n) {
  if (!n) return;
  const ptr = reservarMemoriaDoPasso(giros.byteLength);
  new Float64Array(A.memory.buffer, ptr, giros.length).set(giros);
  A.rawrigidbodyset_rbGiros(this.__wbg_ptr, ptr, n);
};
CI.prototype.impulsoEm = function (x, y, velocidade) {
  const ptr = velocidade ? reservarMemoriaDoPasso(8) : 0;
  A.rawrigidbodyset_rbImpulso(this.rawSet.__wbg_ptr, this.handle, x, y, ptr);
  if (velocidade) {
    const buffer = A.memory.buffer;
    if (velocidadeDoImpulso?.buffer !== buffer || velocidadeDoImpulso.byteOffset !== ptr)
      velocidadeDoImpulso = new Float32Array(buffer, ptr, 2);
    velocidade.x = velocidadeDoImpulso[0]; velocidade.y = velocidadeDoImpulso[1];
  }
};
