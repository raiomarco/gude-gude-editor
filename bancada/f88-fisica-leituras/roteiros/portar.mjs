import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [raiz, modo] = process.argv.slice(2);
assert(['cache', 'vetor', 'combinada'].includes(modo));
const arq = join(raiz, 'fisica.js');
let texto = readFileSync(arq, 'utf8');
function trocar(antes, depois) {
  assert(texto.includes(antes), antes);
  texto = texto.replace(antes, depois);
}
if (modo !== 'vetor') {
  trocar('viva: true, chegou: false, tempo: null, parada: 0, lenta: 0 });',
    'viva: true, chegou: false, tempo: null, parada: 0, lenta: 0, velocidadeDoPasso: null });');
  trocar('  for (const b of sim.bolinhas) b.corpo.wakeUp();', `  for (const b of sim.bolinhas) {
    b.velocidadeDoPasso = null;
    b.corpo.wakeUp();
  }`);
  trocar('v0 = velocidadeEm(b.corpo, leitura); b.vx0 = v0.x;', 'v0 = b.velocidadeDoPasso ?? b.corpo.linvel(); b.vx0 = v0.x;');
  trocar('    if (pos && !b.voo && !b.tubo)', '    b.velocidadeDoPasso = null;\n    if (pos && !b.voo && !b.tubo)');
  trocar('    const v = velocidadeEm(b.corpo, leitura);\n    if (sim.largou && sim.bumpers.length)',
    '    const v = b.corpo.linvel();\n    if (sim.largou && sim.bumpers.length)');
  trocar('    if (SALTO_DA_PAREDE.ligado && sim.largou) talvezPularAParede(sim, b);', `    if (SALTO_DA_PAREDE.ligado && sim.largou) talvezPularAParede(sim, b);
    // No começo do próximo passo ainda vale a última leitura, se a bolinha
    // ficou no chão e o bumper não mudou a velocidade depois dela.
    if (!b.voo && b.passoDoBumper !== sim.passos) b.velocidadeDoPasso = v;`);
}
if (modo !== 'cache') {
  trocar('  const leitura = sim.leituraDoPasso ??= { x: 0, y: 0 };',
    '  const leitura = sim.leituraDoPasso ??= { x: 0, y: 0 };\n  const impulso = sim.impulsoDoPasso ??= { x: 0, y: 0 };');
  trocar('if (dentroDoPoligono(b.x, b.y, t.poligono)) { const kt = t.forca * b.massa * PASSO; b.corpo.applyImpulse({ x: t.dir[0] * kt, y: t.dir[1] * kt }, true); v0 = null; break; }', `if (dentroDoPoligono(b.x, b.y, t.poligono)) {
          const kt = t.forca * b.massa * PASSO;
          impulso.x = t.dir[0] * kt; impulso.y = t.dir[1] * kt;
          b.corpo.applyImpulse(impulso, true); v0 = null; break;
        }`);
  trocar('    }    b.corpo.applyImpulse({ x: d.ux * k + ex, y: d.uy * k + ey }, true);',
    '    }\n    impulso.x = d.ux * k + ex; impulso.y = d.uy * k + ey;\n    b.corpo.applyImpulse(impulso, true);');
  trocar('        b.corpo.applyImpulse({ x: ux * k, y: uy * k }, true);',
    '        impulso.x = ux * k; impulso.y = uy * k;\n        b.corpo.applyImpulse(impulso, true);');
  trocar('    if (b.voo) {\n      if (b.voo.livre)', '    let velocidade = null;\n    if (b.voo) {\n      if (b.voo.livre)');
  trocar('          let v0;\n          if (!noFundo)', '          if (!noFundo)');
  trocar('            v0 = velocidadeEm(b.corpo, leitura);\n            if (v0.x * a.dir[0] + v0.y * a.dir[1] <= 0) continue;',
    '            velocidade ??= b.corpo.linvel();\n            if (velocidade.x * a.dir[0] + velocidade.y * a.dir[1] <= 0) continue;');
  trocar('          atravessarPortal(sim, b, a, pista.saidasDePortal[a.saida], v0 ?? velocidadeEm(b.corpo, leitura));',
    '          atravessarPortal(sim, b, a, pista.saidasDePortal[a.saida], velocidade ?? b.corpo.linvel());');
  trocar('        const v0 = velocidadeEm(b.corpo, leitura);\n        if (v0.x * c.dir[0] + v0.y * c.dir[1] <= 0) continue;',
    '        velocidade ??= b.corpo.linvel();\n        if (velocidade.x * c.dir[0] + velocidade.y * c.dir[1] <= 0) continue;');
  trocar(modo === 'combinada' ? '    const v = b.corpo.linvel();\n    if (sim.largou && sim.bumpers.length)'
    : '    const v = velocidadeEm(b.corpo, leitura);\n    if (sim.largou && sim.bumpers.length)',
    '    const v = velocidade ?? b.corpo.linvel();\n    if (sim.largou && sim.bumpers.length)');
}
writeFileSync(arq, texto);
