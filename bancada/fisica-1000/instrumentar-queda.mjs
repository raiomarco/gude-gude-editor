// Inserir cronômetro apenas em cópia de bancada, depois dos perfis de passo.
import fs from 'node:fs';
const alvo=process.argv[2]; if(!alvo) throw Error('Informe cópia instrumentada');
const arquivo=`${alvo}/fisica.js`;
let s=fs.readFileSync(arquivo,'utf8');
const original='export function derrubarBlocos(sim, ids) {';
if(!s.includes(original)) throw Error('Função de queda ausente');
s=s.replace(original,'function derrubarBlocosF39(sim, ids) {');
s+=`\nconst quedaF39 = {chamadas: 0, ms: 0};
export function derrubarBlocos(sim, ids) {
  const inicio = performance.now();
  try { return derrubarBlocosF39(sim, ids); }
  finally { quedaF39.chamadas++; quedaF39.ms += performance.now() - inicio; }
}
process.on('exit', () => console.error('QUEDA_F39 ' + JSON.stringify(quedaF39)));\n`;
fs.writeFileSync(arquivo,s);
