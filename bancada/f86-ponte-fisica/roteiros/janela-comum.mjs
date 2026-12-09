import fs from "node:fs";
const [arquivo, alvo] = process.argv.slice(2);
const dados = fs.readFileSync(arquivo, "utf8").trim().split("\n").map(JSON.parse)
  .filter(t => t.tipo === "tomada" && t.caso.nome === alvo);
const limite = Math.min(...dados.map(t => t.quadros.at(-1).passo));
for (const tomada of dados) {
  const quadros = tomada.quadros.filter(q => q.passo <= limite);
  const amostras = quadros.slice(1).map((q, i) => q.fim - quadros[i].fim).sort((a, b) => a - b);
  console.log(JSON.stringify({
    ...tomada, quadros: undefined, perfil: tomada.perfil, limite, completou: tomada.quadros.at(-1).passo,
    cortouAteOLimite: tomada.cortes.filter(c => c.passo <= limite).length,
    fps: 1000 * amostras.length / (quadros.at(-1).fim - quadros[0].fim),
    p95: amostras[Math.ceil(amostras.length * .95) - 1],
  }));
}
