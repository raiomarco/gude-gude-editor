import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const pasta = process.env.F34_TEMP;
assert(pasta, 'Informe F34_TEMP com o diretório de trabalho da bancada');
const candidatas = JSON.parse(await readFile(new URL('./candidatas.json', import.meta.url), 'utf8'));
const principal = [{ id: 'otimizado', ref: '96ccda2', casos: ['editor', 'abrir/editor200/200/simples'] }];
for (const pista of ['cima1', 'cima4']) for (const n of [200, 1000]) {
  principal[0].casos.push(`abrir/${pista}/${n}/simples`);
  for (const modo of ['simples', '3d']) principal[0].casos.push(`nativo/${pista}/${n}/${modo}`, `queda/${pista}/${n}/${modo}`);
}
for (const modo of ['simples', '3d']) principal[0].casos.push(`controle/cima4/1000/${modo}`);
const alvos = [{ id: 'original', ref: '0741412' }, ...principal, ...candidatas];
const git = (...args) => execFileSync('git', args, { maxBuffer: 20 * 1024 * 1024 });
for (const alvo of alvos) {
  const destino = join(pasta, 'versoes', alvo.id);
  await mkdir(destino, { recursive: true });
  const tar = git('archive', alvo.sobre || alvo.ref);
  execFileSync('tar', ['-x', '-C', destino], { input: tar });
  for (const arquivo of alvo.arquivos || []) await writeFile(join(destino, arquivo), git('show', `${alvo.ref}:${arquivo}`));
  alvo.commit = git('rev-parse', alvo.ref).toString().trim();
}
await writeFile(join(pasta, 'principal.json'), JSON.stringify(principal));
await writeFile(join(pasta, 'candidatas.json'), JSON.stringify(candidatas));
await writeFile(join(pasta, 'versoes.json'), JSON.stringify(alvos));
