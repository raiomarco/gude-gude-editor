import assert from "node:assert/strict";

export function trocar(fonte, de, para) {
  assert(fonte.includes(de), "Trecho ausente: " + de);
  return fonte.replace(de, para);
}

export function variar(fonte, lado) {
  if (lado === "alfa") {
    fonte = trocar(fonte, "  for (const [b, x0, y0, esc, hq] of vivas) {", "  let alfaDoCorpo;\n$&");
    fonte = trocar(fonte, `      ctx.globalAlpha = 1;
    }
    ctx.globalAlpha = volta;
    let a = 0;`, `      alfaDoCorpo = undefined;
    }
    if (alfaDoCorpo !== volta) ctx.globalAlpha = alfaDoCorpo = volta;
    let a = 0;`);
    return trocar(fonte, '  ctx.globalAlpha = 1;\n  // QUEM CHEGOU', '  if (alfaDoCorpo !== 1) ctx.globalAlpha = 1;\n  // QUEM CHEGOU');
  }
  if (lado === "matriz") {
    fonte = trocar(fonte, "  for (const [b, x0, y0, esc, hq] of vivas) {",
      "  const matrizDoCorpo = !atlas && v.giro === \"motor\" ? ctx.getTransform() : null;\n$&");
    fonte = trocar(fonte, `      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.drawImage(adesivo, -R, -R, R * 2, R * 2);
      ctx.restore();`, `      const c = z * Math.cos(a), s = z * Math.sin(a);
      ctx.setTransform(c, s, -s, c, matrizDoCorpo.e + x * z, matrizDoCorpo.f + y * z);
      ctx.drawImage(adesivo, -R, -R, R * 2, R * 2);
      ctx.setTransform(z, 0, 0, z, matrizDoCorpo.e, matrizDoCorpo.f);`);
    const rotacionar = /ctx\.save\(\); ctx\.translate\(([^;]+)\); (if \([^)]+\) )?ctx\.rotate\(([^;]+)\);(\s*ctx\.drawImage\(a(?:desivo(?:DaSkin\(b\.skin\))?)[^;]+;)\s*ctx\.restore\(\);/g;
    return fonte.replace(rotacionar, (_, xy, condicao, angulo, desenho) => {
      const [x, y] = xy.split(", ");
      return `{
      const m = ctx.getTransform(), dx = ${x}, dy = ${y};
      const anguloLocal = ${condicao ? condicao.slice(4, -2) + " ? (" + angulo + ") : 0" : angulo};
      const c = Math.cos(anguloLocal), s = Math.sin(anguloLocal);
      ctx.setTransform(m.a * c + m.c * s, m.b * c + m.d * s,
                       m.c * c - m.a * s, m.d * c - m.b * s,
                       m.a * dx + m.c * dy + m.e, m.b * dx + m.d * dy + m.f);
      ${desenho.trim()}
      ctx.setTransform(m);
    }`;
    });
  }
  if (lado === "recorte") {
    fonte = trocar(fonte, "  for (const [bs, x, y, esc] of vivas) {", `  const margem = 2 / z;
  const xMin = vis.x1 - margem, yMin = vis.y1 - margem;
  const xMax = vis.x2 + margem, yMax = vis.y2 + margem;
  for (const [bs, x, y, esc] of vivas) {`);
    fonte = trocar(fonte, `    if (esc === 1) ctx.drawImage(sc.canvas, x + sc.x0, y + sc.y0, sc.w, sc.h);
    else ctx.drawImage(sc.canvas, x + sc.x0 * esc, y + sc.y0 * esc, sc.w * esc, sc.h * esc);`, `    const sx = x + sc.x0 * esc, sy = y + sc.y0 * esc, sw = sc.w * esc, sh = sc.h * esc;
    if (sx > xMax || sy > yMax || sx + sw < xMin || sy + sh < yMin) continue;
    ctx.drawImage(sc.canvas, sx, sy, sw, sh);`);
    return trocar(fonte, "    if (b.skin === 5) {", `    const alcance = Math.max(R * (v.giro === "motor" ? Math.SQRT2 : 1),
                            atlas ? atlas.meio * esc : 0, b.skin === 5 ? R * RAIO_DO_BRILHO : 0);
    if (x - alcance > xMax || x + alcance < xMin || y - alcance > yMax || y + alcance < yMin) continue;
    if (b.skin === 5) {`);
  }
  return fonte;
}
