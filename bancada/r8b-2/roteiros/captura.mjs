import { writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import assert from "node:assert/strict";
const imagens = new Map();
export function novaCena() { imagens.clear(); }
export async function instalar(pagina) {
  await pagina.exposeFunction("receberRGBA", (hash, w, h, dados) => {
    const gz = Buffer.from(dados, "base64");
    imagens.set(hash, { gz, w, h });
  });
  await pagina.addInitScript(conhecidas => {
    const dimensoes = new WeakMap(), salvas = new Set(conhecidas);
    for (const ctx of [CanvasRenderingContext2D, OffscreenCanvasRenderingContext2D]) {
      const ler = ctx.prototype.getImageData;
      ctx.prototype.getImageData = function(...args) {
        const im = ler.apply(this, args);
        dimensoes.set(im.data, [im.width, im.height]);
        return im;
      };
    }
    const digest = crypto.subtle.digest.bind(crypto.subtle);
    crypto.subtle.digest = async (alg, dados) => {
      const resultado = await digest(alg, dados);
      if (dimensoes.has(dados)) {
        const hash = new Uint8Array(resultado).toHex();
        if (!salvas.has(hash)) {
          salvas.add(hash);
          const bytes = new Blob([dados]).stream().pipeThrough(new CompressionStream("gzip"));
          await window.receberRGBA(hash, ...dimensoes.get(dados), new Uint8Array(await new Response(bytes).arrayBuffer()).toBase64());
        }
      }
      return resultado;
    };
  }, [...imagens.keys()]);
}
export function conferir(hash, gravar = false) {
  const imagem = imagens.get(hash);
  assert(imagem, "RGBA ausente " + hash);
  if (!gravar) return;
  if(imagem.png){writeFileSync(process.env.RGBA+"/"+hash+"-"+imagem.w+"x"+imagem.h+".png",imagem.png);return;}
  const { gz, w, h } = imagem, bytes = gunzipSync(gz);
  assert.equal(bytes.length, w*h*4);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), hash);
  writeFileSync(process.env.RGBA + "/" + hash + "-" + w + "x" + h + ".rgba.gz", gz);
}
export function guardarJanela(png,{width:w,height:h,data}) {
  const hash=createHash('sha256').update(data).digest('hex');
  imagens.set(hash,{png,w,h});
  return hash;
}
