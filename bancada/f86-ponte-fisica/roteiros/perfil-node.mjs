import fs from "node:fs";
for (const arquivo of process.argv.slice(2)) {
  const { nodes, samples, timeDeltas } = JSON.parse(fs.readFileSync(arquivo));
  const porId = new Map(nodes.map(n => [n.id, n]));
  const pais = new Map(nodes.flatMap(n => (n.children || []).map(c => [c, n.id])));
  const tempos = new Map(), funcoes = new Map();
  let total = 0;
  for (let i = 0; i < samples.length; i++) {
    total += timeDeltas[i];
    const pilha = [];
    for (let id = samples[i]; id; id = pais.get(id)) pilha.push(porId.get(id).callFrame);
    const [no] = pilha, nomes = pilha.map(f => f.functionName);
    const dentro = nomes.includes("passo");
    const categoria = dentro ? (
      nomes.includes("varrerPasRapidas") ? "pás" :
      nomes.includes("step") ? "pipeline" :
      nomes.some(n => n === "velocidadeEm" || n === "posicaoEm" || n === "anguloSemWrapper") ? "leitura" :
      nomes.includes("applyImpulse") ? "impulso" : "outro no passo"
    ) : no.functionName === "(garbage collector)" ? "GC" : "fora do passo";
    tempos.set(categoria, (tempos.get(categoria) || 0) + timeDeltas[i]);
    if (dentro && !["pás", "pipeline"].includes(categoria)) {
      const fn = no.functionName || "(anônimo)";
      funcoes.set(fn, (funcoes.get(fn) || 0) + timeDeltas[i]);
    }
  }
  const ms = Object.fromEntries([...tempos].map(([k,v]) => [k, +(v / 1000).toFixed(2)]));
  const topo = Object.fromEntries([...funcoes].sort((a,b) => b[1]-a[1]).slice(0,24).map(([k,v]) => [k, +(v / 1000).toFixed(2)]));
  console.log(JSON.stringify({ arquivo: arquivo.split("/").at(-1), totalMs: total / 1000, ms, topo }));
}
