import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const raiz = process.argv[2];
const base = readFileSync(join(raiz, 'base/fisica.js'), 'utf8');
const trocar = (s, antes, depois) => {
  assert(s.includes(antes), antes);
  return s.replace(antes, depois);
};
function guardarVelocidade(s) {
  s = trocar(s, 'viva: true, chegou: false, tempo: null, parada: 0, lenta: 0 });',
    'viva: true, chegou: false, tempo: null, parada: 0, lenta: 0, velocidadeDoPasso: null });');
  s = trocar(s, '  for (const b of sim.bolinhas) b.corpo.wakeUp();', `  for (const b of sim.bolinhas) {
    b.velocidadeDoPasso = null;
    b.corpo.wakeUp();
  }`);
  s = trocar(s, 'v0 = b.corpo.linvel(); b.vx0 = v0.x;', 'v0 = b.velocidadeDoPasso ?? b.corpo.linvel(); b.vx0 = v0.x;');
  s = trocar(s, '    if (pos && !b.voo && !b.tubo)', '    b.velocidadeDoPasso = null;\n    if (pos && !b.voo && !b.tubo)');
  return trocar(s, '    if (SALTO_DA_PAREDE.ligado && sim.largou) talvezPularAParede(sim, b);', `    if (SALTO_DA_PAREDE.ligado && sim.largou) talvezPularAParede(sim, b);
    // No começo do próximo passo ainda vale a última leitura, se a bolinha
    // ficou no chão e o bumper não mudou a velocidade depois dela.
    if (!b.voo && b.passoDoBumper !== sim.passos) b.velocidadeDoPasso = v;`);
}
function pouparLeiturasEVetores(s) {
  s = trocar(s, 'export function passo(sim) {\n  const { mundo, ajuste: a, pista } = sim;',
    'export function passo(sim) {\n  const { mundo, ajuste: a, pista } = sim;\n  const impulso = sim.impulsoDoPasso ??= { x: 0, y: 0 };');
  s = trocar(s, 'if (dentroDoPoligono(b.x, b.y, t.poligono)) { const kt = t.forca * b.massa * PASSO; b.corpo.applyImpulse({ x: t.dir[0] * kt, y: t.dir[1] * kt }, true); v0 = null; break; }', `if (dentroDoPoligono(b.x, b.y, t.poligono)) {
          const kt = t.forca * b.massa * PASSO;
          impulso.x = t.dir[0] * kt; impulso.y = t.dir[1] * kt;
          b.corpo.applyImpulse(impulso, true); v0 = null; break;
        }`);
  s = trocar(s, '    }    b.corpo.applyImpulse({ x: d.ux * k + ex, y: d.uy * k + ey }, true);',
    '    }\n    impulso.x = d.ux * k + ex; impulso.y = d.uy * k + ey;\n    b.corpo.applyImpulse(impulso, true);');
  s = trocar(s, '        b.corpo.applyImpulse({ x: ux * k, y: uy * k }, true);',
    '        impulso.x = ux * k; impulso.y = uy * k;\n        b.corpo.applyImpulse(impulso, true);');
  s = trocar(s, '    if (b.voo) {\n      if (b.voo.livre)', '    let velocidade = null;\n    if (b.voo) {\n      if (b.voo.livre)');
  s = trocar(s, '            const v0 = b.corpo.linvel();\n            if (v0.x * a.dir[0] + v0.y * a.dir[1] <= 0) continue;',
    '            velocidade ??= b.corpo.linvel();\n            if (velocidade.x * a.dir[0] + velocidade.y * a.dir[1] <= 0) continue;');
  s = trocar(s, '          atravessarPortal(sim, b, a, pista.saidasDePortal[a.saida]);',
    '          atravessarPortal(sim, b, a, pista.saidasDePortal[a.saida], velocidade);');
  s = trocar(s, '        const v0 = b.corpo.linvel();\n        if (v0.x * c.dir[0] + v0.y * c.dir[1] <= 0) continue;',
    '        velocidade ??= b.corpo.linvel();\n        if (velocidade.x * c.dir[0] + velocidade.y * c.dir[1] <= 0) continue;');
  s = trocar(s, '    const v = b.corpo.linvel();\n    if (sim.largou && sim.bumpers.length)',
    '    const v = velocidade ?? b.corpo.linvel();\n    if (sim.largou && sim.bumpers.length)');
  return trocar(s, 'function atravessarPortal(sim, b, a, s) {\n  const v = b.corpo.linvel(), giro',
    'function atravessarPortal(sim, b, a, s, velocidade) {\n  const v = velocidade ?? b.corpo.linvel(), giro');
}
for (const [nome, s] of [ ['cache', guardarVelocidade(base)], ['vetor', pouparLeiturasEVetores(base)],
    ['combinada', guardarVelocidade(pouparLeiturasEVetores(base))] ]) {
  writeFileSync(join(raiz, nome, 'fisica.js'), s);
}
