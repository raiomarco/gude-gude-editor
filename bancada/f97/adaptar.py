from pathlib import Path
r=Path("bancada295/bancada/rodada-v2.9")
f=Path("f85/prova/f81/3d")
for dir in [r,f]:
 p=dir/"comparar-imagem.mjs"
 s=p.read_text().replace("export async function compararImagem", "async function compararUma")
 s+="""
export async function compararImagem(o) {
  const candidatas = new Map();
  for (const [ref,nomes] of [["base",["botao-caixa","avisos-pares"]],["montagem",["botao-caixa"]],["indice",["avisos-pares"]]]) {
    await compararUma({...o, nomes,
      emitir: dados=>o.emitir({ref,...dados}),
      tomarAbertura: o.tomarAbertura && (()=>o.tomarAbertura(ref)),
      tomar: async id=>{
        if(id==="base")return o.tomar(ref);
        if(!candidatas.has(id))candidatas.set(id,await o.tomar(id));
        return candidatas.get(id);
      }});
    assert.equal(o.bloqueadas.size,0,"Resultado ausente no conjunto da base");
  }
}
"""
 (dir/"comparar-f97.mjs").write_text(s)
s=(r/"pixels-r6b3.mjs").read_text().replace("comparar-imagem.mjs","comparar-f97.mjs")
s=s.replace('const fisica = ["desenho-cache", "diagnostico-testar", "worker-testar-a4"];','const fisica = ["botao-caixa","avisos-pares"];')
s=s.replace('  { cena: "abertura", nomes:', '''  ...["3d","simples"].map(modo=>({cena:"portas",gesto:"densa",nomes:fisica,modo,custo})),
  { cena: "abertura", nomes:''')
s=s.replace('const porta = readFileSync','const densa = readFileSync(process.env.F97_DENSA);\nconst porta = readFileSync').replace('nome === "r5-porta.json" ? porta :','nome === "r5-porta.json" ? porta : nome==="densa.json" ? densa :')
(r/"pixels-f97.mjs").write_text(s)
s=(r/"pagina.mjs").read_text().replace('provarPorta({ modo, worker, intervalo })','provarPorta({ modo, worker, intervalo, gesto })')
i=s.index('export async function provarPorta')
s=s[:i]+s[i:].replace('fetch("r5-porta.json")','fetch(gesto==="densa"?"densa.json":"r5-porta.json")',1)
(r/"pagina.mjs").write_text(s)
s=(f/"medir-r6b3.mjs").read_text().replace("comparar-imagem.mjs","comparar-f97.mjs").replace('const worker = usarWorker && id !== "base";','const worker = usarWorker;')
s=s.replace('tomarAbertura: async () => {\n      const r = await emPagina(browser, "base",','tomarAbertura: async ref => {\n      const r = await emPagina(browser, ref,')
(f/"medir-f97.mjs").write_text(s)
