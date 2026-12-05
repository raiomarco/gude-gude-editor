import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { abertos, git, otimizada, rascunhos, v27 } from './variantes.mjs';

const destino = process.argv[2];
const temp = process.env.F44_TEMP;
const resultados = new Map();
const casos = ['tudo-caro/1000/3/30', 'cima4/1000/3/30', 'cima1/200/5/30', 'portal-e-encontro/200/5/30'];
const fisica = ['fisica.js', 'blocos.js', 'rapier2d-compat-0.14.0.es.js', 'codigo.js', 'desenho.js',
  'bolinhas.js', 'tartaruga.js', 'temas.js', 'versao.js'];

function gravar(registro) {
  appendFileSync(destino, JSON.stringify(registro) + '\n');
}
function materializar(ref) {
  const arvore = git('rev-parse', `${ref}^{tree}`).trim();
  const dir = join(temp, 'fisica', arvore);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    const arquivos = git('ls-tree', '--name-only', arvore).split('\n').filter(nome => fisica.includes(nome));
    const dados = execFileSync('git', ['archive', arvore, '--', ...arquivos], { maxBuffer: 32 * 1024 * 1024 });
    execFileSync('tar', ['-x', '-C', dir], { input: dados });
  }
  return dir;
}
function conferir(arg) {
  return spawnSync(process.execPath, ['bancada/conferir.mjs', ...arg], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
}
function linha(resposta) {
  return { status: resposta.status, stdout: resposta.stdout.trim(), stderr: resposta.stderr.trim() };
}
function carregarBase(base) {
  if (resultados.has(base)) return resultados.get(base);
  const dir = materializar(base);
  const arquivo = join(dir, 'referencia.json');
  const casosDaBase = base.startsWith('6e572f1') ? casos.slice(1, 3) : casos;
  const resposta = conferir(['gravar-extra', dir, arquivo, ...casosDaBase]);
  gravar({ tipo: 'referencia', base, casos: casosDaBase, ...linha(resposta) });
  if (resposta.status !== 0) throw Error(resposta.stderr);
  resultados.set(base, arquivo);
  return arquivo;
}

const nomes = [...abertos, ...rascunhos].map(nome => `pr/${nome}`);
for (const ref of [otimizada, ...nomes, ...(process.env.F44_FIXES || '').split(',').filter(Boolean)]) {
  const alvo = git('rev-parse', ref).trim();
  const base = git('merge-base', v27, alvo).trim();
  const arquivo = carregarBase(base);
  const resposta = conferir(['comparar', materializar(alvo), arquivo]);
  gravar({ tipo: 'fisica', ref, alvo, base, ...linha(resposta) });
}
